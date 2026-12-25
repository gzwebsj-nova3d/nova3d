import { parseModel, type OnnxModel, type OnnxValueInfo } from './onnx/proto';
import { GraphExecutor } from './graph';
import { Tensor } from './tensor/Tensor';
import { allocate, type DType, type TensorData } from './tensor/dtype';
import { supportedOps } from './ops';
export type TensorLike = Tensor | { data: ArrayLike<number | bigint>; dims: number[]; dtype?: DType };
export class InferenceSession {
  private readonly model: OnnxModel;
  private readonly executor: GraphExecutor;
  private readonly initializers = new Map<string, Tensor>();
  private constructor(model: OnnxModel) {
    this.model = model;
    for (const t of model.graph.initializers.values()) {
      this.initializers.set(t.name, new Tensor(t.data, t.dims, { dtype: t.dtype, name: t.name }));
    }
    this.executor = new GraphExecutor(model.graph, this.initializers);
  }
  static fromBytes(bytes: Uint8Array | ArrayBuffer): InferenceSession {
    const model = parseModel(bytes);
    return new InferenceSession(model);
  }
  static async fromUrl(url: string, init?: RequestInit): Promise<InferenceSession> {
    const res = await fetch(url, init);
    if (!res.ok) throw new Error(`加载 ONNX 模型失败：HTTP ${res.status}（${url}）`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    return InferenceSession.fromBytes(bytes);
  }
  get inputNames(): string[] {
    return this.model.graph.inputs
      .map((v) => v.name)
      .filter((name) => !this.model.graph.initializers.has(name));
  }
  get outputNames(): string[] {
    return this.model.graph.outputs.map((v) => v.name);
  }
  get inputInfos(): OnnxValueInfo[] {
    return this.model.graph.inputs.filter((v) => !this.model.graph.initializers.has(v.name));
  }
  get outputInfos(): OnnxValueInfo[] {
    return this.model.graph.outputs;
  }
  get irVersion(): number {
    return this.model.irVersion;
  }
  get opsets(): Array<{ domain: string; version: number }> {
    return this.model.opsets;
  }
  get producerName(): string | undefined {
    return this.model.producerName;
  }
  static get supportedOps(): string[] {
    return supportedOps();
  }
  run(feeds: Record<string, TensorLike>): Record<string, Tensor> {
    const feedMap = new Map<string, Tensor>();
    for (const [name, like] of Object.entries(feeds)) {
      feedMap.set(name, normalizeFeed(name, like));
    }
    for (const name of this.inputNames) {
      if (!feedMap.has(name)) {
        throw new Error(`缺少模型输入 '${name}'（需要：${this.inputNames.join(', ')}）`);
      }
    }
    const { outputs } = this.executor.run(feedMap);
    const result: Record<string, Tensor> = {};
    for (const [name, t] of outputs) result[name] = t;
    return result;
  }
}
function normalizeFeed(_name: string, like: TensorLike): Tensor {
  if (like instanceof Tensor) return like;
  const { data, dims, dtype } = like;
  if (data instanceof Float32Array || data instanceof Float64Array || data instanceof Int32Array ||
      data instanceof Uint32Array || data instanceof Int16Array || data instanceof Uint16Array ||
      data instanceof Int8Array || data instanceof Uint8Array || data instanceof BigInt64Array ||
      data instanceof BigUint64Array) {
    return new Tensor(data as TensorData, dims, { dtype });
  }
  return Tensor.fromArray(data, dims, dtype ?? 'float32');
}
export function feedDtype(info: OnnxValueInfo): DType {
  return info.type.dtype;
}
export function zerosFeed(info: OnnxValueInfo): Tensor {
  if (!info.type.dims || info.type.dims.some((d) => typeof d !== 'number')) {
    throw new Error(`输入 '${info.name}' 存在符号/未知维度，无法自动创建零张量`);
  }
  const dims = info.type.dims as number[];
  return new Tensor(allocate(info.type.dtype, dims.reduce((a, b) => a * b, 1)), dims, { dtype: info.type.dtype });
}
