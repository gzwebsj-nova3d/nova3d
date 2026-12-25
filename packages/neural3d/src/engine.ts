import { tensor } from './tensor/Tensor';
import { createTextModel, TextTo3DModel, type TextModelConfig, SlotHeadTextModel } from './models/textModel';
import { ImageTo3DModel, type ImageModelConfig } from './models/imageModel';
import { decodeShapeCode, type ShapeSpec } from './models/shapeSpec';
import { decodeNbw, isNbw, type NbwArchitecture, type NbwTensor } from './weights';
import { encodeText, MAX_TOKENS, keywordColor, keywordScale } from './data/text';
import { resizeRGBA, foregroundColor } from './data/image';
import { IMG_SIZE, IMG_CHANNELS } from './data/constants';
export interface EngineImage {
  width: number;
  height: number;
  rgba: Uint8Array;
}
export interface NeuralEngineInfo {
  architecture: NbwArchitecture | undefined;
  paramCount: number;
  paramNames: string[];
}
function toNumbers(t: NbwTensor): number[] {
  const out = new Array<number>(t.data.length);
  for (let i = 0; i < t.data.length; i++) out[i] = t.data[i];
  return out;
}
function nbwToStateDict(params: Record<string, NbwTensor>): Record<string, { shape: number[]; data: number[] }> {
  const out: Record<string, { shape: number[]; data: number[] }> = {};
  for (const [name, t] of Object.entries(params)) out[name] = { shape: t.shape, data: toNumbers(t) };
  return out;
}
function imageToInput(img: EngineImage): { input: ReturnType<typeof tensor>; rgb: Float64Array } {
  const rgb = resizeRGBA(img, IMG_SIZE);
  const data = new Float64Array(IMG_CHANNELS * IMG_SIZE * IMG_SIZE);
  let hasAlpha = false;
  for (let i = 3; i < img.rgba.length; i += 4) if (img.rgba[i] < 250) { hasAlpha = true; break; }
  for (let y = 0; y < IMG_SIZE; y++) for (let x = 0; x < IMG_SIZE; x++) {
    for (let c = 0; c < 3; c++) {
      let v = rgb[(y * IMG_SIZE + x) * 3 + c];
      if (hasAlpha) {
        const sx = Math.max(0, Math.min(img.width - 1, Math.round((x + 0.5) / IMG_SIZE * img.width)));
        const sy = Math.max(0, Math.min(img.height - 1, Math.round((y + 0.5) / IMG_SIZE * img.height)));
        if (img.rgba[(sy * img.width + sx) * 4 + 3] < 128) v = 0;
      }
      data[c * IMG_SIZE * IMG_SIZE + y * IMG_SIZE + x] = v;
    }
  }
  return { input: tensor(data, [1, IMG_CHANNELS, IMG_SIZE, IMG_SIZE]), rgb };
}
export type WeightsSource = Uint8Array | ArrayBuffer | string;
interface ParsedWeights {
  architecture?: NbwArchitecture;
  params: Record<string, NbwTensor> | null;
  json?: string;
}
function parseWeights(source: WeightsSource): ParsedWeights {
  if (typeof source === 'string') {
    const payload = JSON.parse(source) as { architecture?: NbwArchitecture };
    return { params: null, json: source, architecture: payload.architecture };
  }
  const bytes = source instanceof ArrayBuffer ? new Uint8Array(source) : source;
  if (isNbw(bytes)) {
    const decoded = decodeNbw(bytes);
    return { architecture: decoded.architecture, params: decoded.params };
  }
  const payload = JSON.parse(new TextDecoder().decode(bytes)) as { architecture?: NbwArchitecture };
  return { params: null, json: new TextDecoder().decode(bytes), architecture: payload.architecture };
}
function isNode(): boolean {
  return typeof process !== 'undefined' && typeof (process as unknown as { versions?: { node?: string } }).versions?.node === 'string';
}
function paramStats(params: Record<string, NbwTensor>): { paramCount: number; paramNames: string[] } {
  const names = Object.keys(params);
  return { paramCount: names.reduce((s, n) => s + params[n].data.length, 0), paramNames: names };
}
export class NeuralEngine {
  private textModel: TextTo3DModel | SlotHeadTextModel | null = null;
  private imageModel: ImageTo3DModel | null = null;
  private presenceThreshold: number;
  info: NeuralEngineInfo;
  private constructor(info: NeuralEngineInfo, presenceThreshold = 0.42) {
    this.info = info;
    this.presenceThreshold = presenceThreshold;
  }
  static fromWeights(source: WeightsSource, presenceThreshold = 0.42): NeuralEngine {
    const { architecture, params, json } = parseWeights(source);
    const model = (architecture?.model === 'image' || architecture?.model === 'image-to-3d')
      ? 'image-to-3d'
      : 'text-to-3d';
    if (model === 'image-to-3d') {
      if (!params) throw new Error('NeuralEngine：image-to-3d 需要 NBW 二进制权重或 v2 JSON（含 architecture）');
      if (!json && !params) throw new Error('NeuralEngine：权重为空');
      const m = new ImageTo3DModel((architecture?.config ?? {}) as ImageModelConfig);
      if (params) m.loadStateDict(nbwToStateDict(params));
      else if (json) m.loadStateDict(JSON.parse(json).params);
      m.eval();
      const engine = new NeuralEngine(
        { architecture, ...paramStats(params ?? {}) },
        presenceThreshold
      );
      (engine as unknown as { imageModel: ImageTo3DModel }).imageModel = m;
      return engine;
    }
    const m = createTextModel((architecture?.config ?? {}) as TextModelConfig);
    if (params) {
      m.loadStateDict(nbwToStateDict(params));
    } else if (json) {
      const payload = JSON.parse(json) as { params?: Record<string, { shape: number[]; data: number[] }> };
      if (!payload.params) throw new Error('NeuralEngine：JSON 权重缺少 params 字段');
      m.loadStateDict(payload.params);
    } else {
      throw new Error('NeuralEngine：权重为空');
    }
    m.eval();
    const engine = new NeuralEngine(
      { architecture, ...paramStats(params ?? {}) },
      presenceThreshold
    );
    (engine as unknown as { textModel: TextTo3DModel | SlotHeadTextModel }).textModel = m;
    return engine;
  }
  static async fromUrl(url: string, presenceThreshold = 0.42): Promise<NeuralEngine> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`NeuralEngine：权重下载失败 ${res.status} ${url}`);
    const buf = await res.arrayBuffer();
    return NeuralEngine.fromWeights(new Uint8Array(buf), presenceThreshold);
  }
  static async fromFile(path: string, presenceThreshold = 0.42): Promise<NeuralEngine> {
    if (!isNode()) throw new Error('NeuralEngine.fromFile 仅在 Node 环境可用，浏览器请用 fromUrl/fromWeights');
    const { readFile } = await import('node:fs/promises');
    const buf = await readFile(path);
    return NeuralEngine.fromWeights(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength), presenceThreshold);
  }
  textToSpec(prompt: string): ShapeSpec {
    if (!this.textModel) throw new Error('NeuralEngine：当前引擎不是 text-to-3d 模型');
    const x = tensor(encodeText(prompt), [1, MAX_TOKENS]);
    const out = this.textModel.forward(x);
    const spec = decodeShapeCode(out.data, this.presenceThreshold);
    const color = keywordColor(prompt);
    const scale = keywordScale(prompt);
    for (const part of spec.parts) {
      if (color) part.color = color;
      part.scale = scale;
    }
    return spec;
  }
  imageToSpec(img: EngineImage): ShapeSpec {
    if (!this.imageModel) throw new Error('NeuralEngine：当前引擎不是 image-to-3d 模型');
    const { input, rgb } = imageToInput(img);
    const out = this.imageModel.forward(input);
    const spec = decodeShapeCode(out.data, this.presenceThreshold);
    const fg = foregroundColor(rgb);
    for (const part of spec.parts) part.color = fg;
    return spec;
  }
  static isNbwBytes(bytes: Uint8Array): boolean {
    return isNbw(bytes);
  }
}
