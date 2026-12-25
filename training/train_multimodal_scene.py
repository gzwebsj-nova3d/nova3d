#!/usr/bin/env python3
"""
多模态动态场景训练：参考图片 + 指令 -> 动态场景 JSON（含物体动画与镜头运镜）。

数据由 scripts/build-multimodal-scene-data.mjs 生成：
  training/data/nova3d-multimodal-{train,validation}.jsonl
每条样本包含 image（图片相对路径）、instruction、output（动态场景 JSON）、
category、license、author 等字段。

⚠️ 算力要求（重要）：
  多模态大模型（Qwen2.5-VL-7B）的 LoRA 微调需要大显存。
  本机 GTX 1050 Ti 4GB 无法训练；请在具备 >= 16GB 显存的机器上，或云端 GPU 运行。
  仅「数据准备 + 动态场景推理链路」可在本机完成（见 scripts/scene-server.mjs 的 /api/image-to-scene）。

依赖：
  pip install -r training/requirements-multimodal.txt

用法：
  python training/train_multimodal_scene.py \
    --base-model Qwen/Qwen2.5-VL-7B-Instruct \
    --output-dir training/runs/multimodal-lora
"""
from __future__ import annotations
import argparse
import json
import sys
from pathlib import Path
import torch
from datasets import Dataset
from peft import LoraConfig, prepare_model_for_kbit_training
from transformers import (
    AutoProcessor,
    BitsAndBytesConfig,
    Qwen2_5_VLForConditionalGeneration,
)
from trl import SFTConfig, SFTTrainer
ROOT = Path(__file__).resolve().parent.parent
SYSTEM_PROMPT = (
    "You convert a reference image into a compact, recognizable, ANIMATED 3D diorama JSON. "
    "Match the visible subject part by part with attached, proportionate objects. "
    "Assign each object animation static|float|spin|orbit and choose cameraMotion "
    "static|orbit|dolly|crane|sway so the scene feels alive. "
    "Return only one minified JSON object, no markdown or explanation."
)
def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Qwen2.5-VL LoRA: image -> animated scene JSON")
    parser.add_argument("--base-model", required=True, help="HF model id or local Qwen2.5-VL dir")
    parser.add_argument("--data-dir", type=Path, default=ROOT / "training" / "data")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "training" / "runs" / "multimodal-lora")
    parser.add_argument("--epochs", type=float, default=3.0)
    parser.add_argument("--learning-rate", type=float, default=1e-4)
    parser.add_argument("--max-length", type=int, default=4096)
    parser.add_argument("--batch-size", type=int, default=1)
    parser.add_argument("--gradient-accumulation", type=int, default=8)
    parser.add_argument("--seed", type=int, default=42)
    return parser.parse_args()
def check_runtime() -> torch.dtype:
    if not torch.cuda.is_available():
        raise RuntimeError("多模态 LoRA 训练需要 NVIDIA CUDA；当前未检测到 CUDA 设备。")
    total = torch.cuda.get_device_properties(0).total_memory
    if total < 14 * 1024**3:
        raise RuntimeError(
            f"当前显存 {total / 1024**3:.1f} GB，不足以训练 Qwen2.5-VL-7B LoRA；"
            "请改用 >= 16GB 显存的显卡或云端 GPU。本机 4GB 仅可做数据准备。"
        )
    capability = torch.cuda.get_device_capability()
    return torch.bfloat16 if capability[0] >= 8 else torch.float16
def load_rows(path: Path, data_dir: Path) -> list[dict[str, str]]:
    if not path.exists():
        raise FileNotFoundError(f"缺少数据：{path}，请先运行 node scripts/build-multimodal-scene-data.mjs")
    rows = []
    with path.open(encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, 1):
            row = json.loads(line)
            for field in ("image", "instruction", "output", "category"):
                if not row.get(field):
                    raise ValueError(f"{path}:{line_number} 缺少字段 {field}")
            image_path = (data_dir / row["image"]).resolve()
            if not image_path.is_file():
                raise FileNotFoundError(f"{path}:{line_number} 图片不存在：{image_path}")
            scene = json.loads(row["output"])
            if "objects" not in scene:
                raise ValueError(f"{path}:{line_number} output 缺少 objects")
            rows.append({
                "image_path": str(image_path),
                "instruction": row["instruction"],
                "output": row["output"],
                "category": row["category"],
            })
    return rows
def build_dataset(rows: list[dict[str, str]]) -> Dataset:
    """每条样本组装成 Qwen-VL chat 格式：图片 + 指令 -> 动态场景 JSON。"""
    records = []
    for row in rows:
        messages = [
            {"role": "system", "content": [{"type": "text", "text": SYSTEM_PROMPT}]},
            {
                "role": "user",
                "content": [
                    {"type": "image", "image": row["image_path"]},
                    {"type": "text", "text": row["instruction"]},
                ],
            },
            {"role": "assistant", "content": [{"type": "text", "text": row["output"]}]},
        ]
        records.append({"messages": messages})
    return Dataset.from_list(records)
def main() -> None:
    args = parse_args()
    dtype = check_runtime()
    train_rows = load_rows(args.data_dir / "nova3d-multimodal-train.jsonl", args.data_dir)
    valid_rows = load_rows(args.data_dir / "nova3d-multimodal-validation.jsonl", args.data_dir)
    train_categories = {row["category"] for row in train_rows}
    valid_categories = {row["category"] for row in valid_rows}
    if train_categories & valid_categories:
        raise ValueError("训练集与验证集存在相同类别，请调整数据构建的 --val-ratio 或类别切分。")
    print(f"训练样本 {len(train_rows)}，验证样本 {len(valid_rows)}，设备 {torch.cuda.get_device_name(0)}")
    processor = AutoProcessor.from_pretrained(args.base_model)
    if processor.tokenizer.pad_token is None:
        processor.tokenizer.pad_token = processor.tokenizer.eos_token
    quantization_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=dtype,
    )
    model = Qwen2_5_VLForConditionalGeneration.from_pretrained(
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
    def collate(features):
        texts = [
            processor.apply_chat_template(feature["messages"], tokenize=False, add_generation_prompt=False)
            for feature in features
        ]
        images = [
            feature["messages"][1]["content"][0]["image"] for feature in features
        ]
        batch = processor(text=texts, images=images, return_tensors="pt", padding=True)
        labels = batch["input_ids"].clone()
        labels[labels == processor.tokenizer.pad_token_id] = -100
        batch["labels"] = labels
        return batch
    training_args = SFTConfig(
        output_dir=str(args.output_dir),
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        gradient_accumulation_steps=args.gradient_accumulation,
        gradient_checkpointing=True,
        num_train_epochs=args.epochs,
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
        max_length=args.max_length,
        remove_unused_columns=False,
    )
    trainer = SFTTrainer(
        model=model,
        args=training_args,
        train_dataset=build_dataset(train_rows),
        eval_dataset=build_dataset(valid_rows),
        peft_config=lora_config,
        data_collator=collate,
        processing_class=processor,
    )
    trainer.train()
    trainer.save_model(str(args.output_dir))
    processor.save_pretrained(str(args.output_dir))
    metrics = args.output_dir / "training-metrics.json"
    metrics.write_text(json.dumps(trainer.state.log_history, indent=2), encoding="utf-8")
    print(f"训练完成，LoRA 权重与处理器已保存到 {args.output_dir}")
if __name__ == "__main__":
    try:
        main()
    except Exception as error:                
        print(f"训练失败：{error}", file=sys.stderr)
        sys.exit(1)
