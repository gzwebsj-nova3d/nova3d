import { readFileSync } from 'node:fs';
import { tensor } from './tensor/Tensor';
import { createTextModel, TextTo3DModel, type TextModelConfig, SlotHeadTextModel } from './models/textModel';
import { ImageTo3DModel, type ImageModelConfig } from './models/imageModel';
import { decodeShapeCode, type ShapeSpec } from './models/shapeSpec';
import { encodeText, MAX_TOKENS, keywordColor, keywordScale } from './data/text';
import { imageToTensor, foregroundColor } from './data/image';
import { specToGLB } from './geometry/pipeline';
import type { GLBResult } from './geometry/glb';
import {
  refineShapeSpec,
  type DdpdmRefineOptions,
  type DdpdmRefineResult,
} from './geometry/ddpdmField';
import { isNbw, decodeNbw, type NbwArchitecture } from './weights';
import { remoteSpecFromPng, type RemoteVlmOptions } from './remoteVlm';
interface WeightPayload {
  format: string;
  version: number;
  architecture?: { model: string; config: Record<string, number> };
  params: Record<string, { shape: number[]; data: number[] }>;
}
function loadPayload(path: string): WeightPayload {
  const bytes = readFileSync(path);
  if (isNbw(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength))) {
    const decoded = decodeNbw(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    const params: Record<string, { shape: number[]; data: number[] }> = {};
    for (const [name, t] of Object.entries(decoded.params)) {
      params[name] = { shape: t.shape, data: Array.from(t.data) };
    }
    return {
      format: 'nova3d-neural3d-weights',
      version: 2,
      architecture: decoded.architecture as NbwArchitecture | undefined,
      params,
    };
  }
  const payload = JSON.parse(bytes.toString('utf8')) as WeightPayload;
  if (payload.format !== 'nova3d-neural3d-weights') throw new Error(`不是 neural3d 权重文件：${path}`);
  return payload;
}
export interface GenerateOptions {
  textWeights: string;
  imageWeights: string;
  presenceThreshold?: number;
  ddpdm?: DdpdmRefineOptions;
  remoteVlm?: RemoteVlmOptions;
}
export class Neural3DEngine {
  private textModel: TextTo3DModel | SlotHeadTextModel | null = null;
  private imageModel: ImageTo3DModel | null = null;
  private opts: GenerateOptions;
  constructor(opts: GenerateOptions) { this.opts = opts; }
  private getText(): TextTo3DModel | SlotHeadTextModel {
    if (!this.textModel) {
      const payload = loadPayload(this.opts.textWeights);
      const m = createTextModel(payload.architecture?.config as TextModelConfig | undefined);
      m.loadStateDict(payload.params);
      m.eval();
      this.textModel = m;
    }
    return this.textModel;
  }
  private getImage(): ImageTo3DModel {
    if (!this.imageModel) {
      const payload = loadPayload(this.opts.imageWeights);
      const m = new ImageTo3DModel(payload.architecture?.config as ImageModelConfig | undefined);
      m.loadStateDict(payload.params);
      m.eval();
      this.imageModel = m;
    }
    return this.imageModel;
  }
  textToSpec(text: string): ShapeSpec {
    const x = tensor(encodeText(text), [1, MAX_TOKENS]);
    const out = this.getText().forward(x);
    const spec = decodeShapeCode(out.data, this.opts.presenceThreshold);
    const color = keywordColor(text);
    const scale = keywordScale(text);
    for (const part of spec.parts) {
      if (color) part.color = color;
      part.scale = scale;
    }
    return spec;
  }
  imageToSpec(pngBytes: Uint8Array): ShapeSpec {
    const { input, rgb } = imageToTensor(pngBytes);
    const out = this.getImage().forward(input);
    const spec = decodeShapeCode(out.data, this.opts.presenceThreshold);
    const fg = foregroundColor(rgb);
    for (const part of spec.parts) part.color = fg;
    return spec;
  }
  async imageToSpecAuto(pngBytes: Uint8Array): Promise<{ spec: ShapeSpec; source: 'remote' | 'local' }> {
    if (this.opts.remoteVlm) {
      try {
        return { spec: await remoteSpecFromPng(pngBytes, this.opts.remoteVlm), source: 'remote' };
      } catch (err) {
        if (this.opts.remoteVlm.fallback === false) throw err;
      }
    }
    return { spec: this.imageToSpec(pngBytes), source: 'local' };
  }
  textToSpecRefined(text: string): DdpdmRefineResult {
    return refineShapeSpec(this.textToSpec(text), this.opts.ddpdm ?? { enabled: false });
  }
  imageToSpecRefined(pngBytes: Uint8Array): DdpdmRefineResult {
    return refineShapeSpec(this.imageToSpec(pngBytes), this.opts.ddpdm ?? { enabled: false });
  }
  textToGLB(text: string, name?: string): GLBResult {
    return specToGLB(this.textToSpec(text), name ?? 'TextTo3D', this.opts.ddpdm);
  }
  imageToGLB(pngBytes: Uint8Array, name?: string): GLBResult {
    return specToGLB(this.imageToSpec(pngBytes), name ?? 'ImageTo3D', this.opts.ddpdm);
  }
}
