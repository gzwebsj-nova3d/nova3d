import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
import torch
from datasets import Dataset
from peft import LoraConfig, PeftModel, prepare_model_for_kbit_training
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from trl import SFTConfig, SFTTrainer
def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="QLoRA fine-tuning for Nova3D scene JSON")
    parser.add_argument("--base-model", required=True, help="Hugging Face model ID or local unquantized directory")
    parser.add_argument("--data-dir", type=Path, default=Path(__file__).resolve().parent / "data")
    parser.add_argument("--output-dir", type=Path, default=Path(__file__).resolve().parent / "runs" / "scene-lora")
    parser.add_argument("--merged-output", type=Path, default=None)
    parser.add_argument("--gguf-output", type=Path, default=None)
    parser.add_argument("--llama-cpp-dir", type=Path, default=None)
    parser.add_argument("--quantization", default="Q4_K_M")
    parser.add_argument("--epochs", type=float, default=3.0)
    parser.add_argument("--learning-rate", type=float, default=1e-4)
    parser.add_argument("--max-length", type=int, default=3072)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--skip-merge", action="store_true")
    return parser.parse_args()
def check_runtime() -> torch.dtype:
    if not torch.cuda.is_available():
        raise RuntimeError("QLoRA 微调需要 NVIDIA CUDA 显卡；当前未检测到可用 CUDA。")
    capability = torch.cuda.get_device_capability()
    total_memory = torch.cuda.get_device_properties(0).total_memory
    if capability[0] < 7:
        raise RuntimeError(
            f"当前显卡计算能力 {capability[0]}.{capability[1]} 不受支持；"
            "请使用 GTX 16 系列、RTX 20 系列或更新的 NVIDIA 显卡。"
        )
    if total_memory < 10 * 1024**3:
        raise RuntimeError(
            f"当前显存为 {total_memory / 1024**3:.1f} GB，不足以可靠地训练 7B QLoRA；"
            "建议至少 12 GB，推荐 16 GB 或更多。"
        )
    return torch.bfloat16 if capability[0] >= 8 else torch.float16
def load_rows(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        raise FileNotFoundError(f"缺少训练数据：{path}，请先运行 scripts/build-scene-training-data.mjs")
    rows = []
    with path.open(encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, 1):
            row = json.loads(line)
            required = {"system", "instruction", "output", "category"}
            if set(row) != required:
                raise ValueError(f"{path}:{line_number} 字段必须是 {sorted(required)}")
            if not all(isinstance(value, str) and value.strip() for value in row.values()):
                raise ValueError(f"{path}:{line_number} 包含空值或非字符串")
            json.loads(row["output"])
            rows.append(row)
    return rows
def format_sample(row: dict[str, str]) -> str:
    return (
        f"### Instruction:\n{row['system']}\n\n{row['instruction']}\n\n"
        f"### Response:\n{row['output']}<|endoftext|>"
    )
def export_gguf(merged_dir: Path, output: Path, llama_cpp_dir: Path | None, quantization: str) -> None:
    converter = None
    quantizer = None
    if llama_cpp_dir:
        converter = llama_cpp_dir / "convert_hf_to_gguf.py"
        quantizer = llama_cpp_dir / ("llama-quantize.exe" if os.name == "nt" else "llama-quantize")
    else:
        converter_path = shutil.which("convert_hf_to_gguf.py")
        converter = Path(converter_path) if converter_path else None
        quantizer_path = shutil.which("llama-quantize") or shutil.which("llama-quantize.exe")
        quantizer = Path(quantizer_path) if quantizer_path else None
    if converter is None or not converter.exists() or quantizer is None or not quantizer.exists():
        raise RuntimeError("GGUF 导出需要 llama.cpp 的 convert_hf_to_gguf.py 和 llama-quantize。")
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_name(f"{output.stem}.f16{output.suffix}")
    subprocess.run(
        [sys.executable, str(converter), str(merged_dir), "--outfile", str(temporary), "--outtype", "f16"],
        check=True,
    )
    subprocess.run([str(quantizer), str(temporary), str(output), quantization], check=True)
    temporary.unlink(missing_ok=True)
def main() -> None:
    args = parse_args()
    dtype = check_runtime()
    train_rows = load_rows(args.data_dir / "nova3d-scene-train.jsonl")
    validation_rows = load_rows(args.data_dir / "nova3d-scene-validation.jsonl")
    train_categories = {row["category"] for row in train_rows}
    validation_categories = {row["category"] for row in validation_rows}
    if train_categories & validation_categories:
        raise ValueError("训练集与验证集存在相同类别，请按类别重新切分数据。")
    print(f"训练样本 {len(train_rows)}，验证样本 {len(validation_rows)}，设备 {torch.cuda.get_device_name(0)}")
    tokenizer = AutoTokenizer.from_pretrained(args.base_model, use_fast=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token
    quantization_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=dtype,
    )
    model = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        quantization_config=quantization_config,
        torch_dtype=dtype,
        device_map={"": 0},
    )
    model.config.use_cache = False
    model = prepare_model_for_kbit_training(model, use_gradient_checkpointing=True)
    lora_config = LoraConfig(
        r=16,
        lora_alpha=32,
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    )
    train_dataset = Dataset.from_list([{"text": format_sample(row)} for row in train_rows])
    validation_dataset = Dataset.from_list([{"text": format_sample(row)} for row in validation_rows])
    training_args = SFTConfig(
        output_dir=str(args.output_dir),
        dataset_text_field="text",
        max_length=args.max_length,
        packing=False,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=1,
        per_device_eval_batch_size=1,
        gradient_accumulation_steps=8,
        gradient_checkpointing=True,
        learning_rate=args.learning_rate,
        lr_scheduler_type="cosine",
        warmup_ratio=0.03,
        logging_steps=1,
        save_strategy="epoch",
        eval_strategy="epoch",
        save_total_limit=2,
        bf16=dtype == torch.bfloat16,
        fp16=dtype == torch.float16,
        optim="paged_adamw_8bit",
        report_to=[],
        seed=args.seed,
    )
    trainer = SFTTrainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=validation_dataset,
        peft_config=lora_config,
    )
    trainer.train()
    trainer.save_model(str(args.output_dir))
    tokenizer.save_pretrained(args.output_dir)
    metrics_path = args.output_dir / "training-metrics.json"
    metrics_path.write_text(json.dumps(trainer.state.log_history, indent=2), encoding="utf-8")
    if args.skip_merge:
        print(f"LoRA 适配器已保存到 {args.output_dir}")
        return
    merged_output = args.merged_output or args.output_dir.parent / f"{args.output_dir.name}-merged"
    print(f"正在合并完整权重到 {merged_output}；此步骤需要额外内存。")
    del trainer
    del model
    torch.cuda.empty_cache()
    merge_model = AutoModelForCausalLM.from_pretrained(
        args.base_model,
        torch_dtype=dtype,
        device_map="auto",
    )
    merge_model = PeftModel.from_pretrained(merge_model, args.output_dir)
    merge_model = merge_model.merge_and_unload()
    merge_model.save_pretrained(merged_output, safe_serialization=True)
    tokenizer.save_pretrained(merged_output)
    if args.gguf_output:
        export_gguf(merged_output, args.gguf_output, args.llama_cpp_dir, args.quantization)
        print(f"GGUF 已导出到 {args.gguf_output}")
    print(f"合并模型已保存到 {merged_output}")
if __name__ == "__main__":
    main()
