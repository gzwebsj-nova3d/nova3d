import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Tensor, tensor } from './tensor/Tensor';
import * as O from './tensor/ops';
import { Module, seedRng } from './nn';
import { mseLoss } from './nn/loss';
import { Adam } from './nn/optimizer';
import { TextTo3DModel, type TextModelConfig } from './models/textModel';
import { ImageTo3DModel, type ImageModelConfig } from './models/imageModel';
import { CODE_DIM } from './models/shapeSpec';
import { encodeText, MAX_TOKENS } from './data/text';
import { rgbToTensor, downsampleRGB, IMG_SIZE } from './data/image';
import { generateTextDataset, generateImageDataset } from './data/dataset';
import { encodeNbw } from './weights';
export interface TrainOptions {
  epochs?: number;
  batchSize?: number;
  lr?: number;
  seed?: number;
  datasetSize?: number;
  modelConfig?: TextModelConfig | ImageModelConfig;
  resumeFrom?: string;
  onProgress?: (info: { epoch: number; loss: number }) => void;
}
export interface TrainResult {
  epochs: number;
  finalLoss: number;
  firstLoss: number;
  weightPath: string;
  parameters: number;
}
export interface WeightArchitecture {
  model: 'text' | 'image';
  config: TextModelConfig | ImageModelConfig;
}
interface StoredWeight {
  format: string;
  architecture?: WeightArchitecture;
  params: Record<string, { shape: number[]; data: number[] }>;
}
function readWeight(path: string): StoredWeight {
  const payload = JSON.parse(readFileSync(path, 'utf8')) as StoredWeight;
  if (payload.format !== 'nova3d-neural3d-weights') throw new Error(`不是 neural3d 权重：${path}`);
  return payload;
}
function targetBatch(codes: Float64Array[], n: number): Tensor {
  const data = new Float64Array(n * CODE_DIM);
  for (let i = 0; i < n; i++) data.set(codes[i].subarray(0, CODE_DIM), i * CODE_DIM);
  return tensor(data, [n, CODE_DIM]);
}
export function trainTextModel(weightPath: string, opts: TrainOptions = {}): TrainResult {
  const epochs = opts.epochs ?? 60;
  const batchSize = opts.batchSize ?? 8;
  const lr = opts.lr ?? 0.008;
  const seed = opts.seed ?? 0x51a7;
  seedRng(seed);
  const resume = opts.resumeFrom ? readWeight(opts.resumeFrom) : null;
  const model = new TextTo3DModel(resume?.architecture?.config as TextModelConfig | undefined
    ?? opts.modelConfig as TextModelConfig | undefined);
  if (resume) model.loadStateDict(resume.params);
  const data = generateTextDataset(opts.datasetSize ?? 480, seed ^ 0x1234);
  const opt = Adam.fromModule(model, lr);
  let firstLoss = 0, finalLoss = 0;
  for (let ep = 0; ep < epochs; ep++) {
    const order = data.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor((Math.sin(i * 12.9898 + ep * 78.233) * 43758.5453) % 1 * order.length);
      const k = j < 0 ? j + order.length : j;
      [order[i], order[k]] = [order[k], order[i]];
    }
    let totalLoss = 0, batches = 0;
    for (let s = 0; s < data.length; s += batchSize) {
      const idx = order.slice(s, s + batchSize);
      const n = idx.length;
      const tokenData = new Float64Array(n * MAX_TOKENS);
      const codes: Float64Array[] = [];
      for (let b = 0; b < n; b++) {
        tokenData.set(encodeText(data[idx[b]].text), b * MAX_TOKENS);
        codes.push(data[idx[b]].code);
      }
      const x = tensor(tokenData, [n, MAX_TOKENS]);
      const y = targetBatch(codes, n);
      const pred = model.forward(x);
      const loss = mseLoss(pred, y);
      opt.zeroGrad();
      loss.backward();
      opt.step();
      totalLoss += loss.data[0];
      batches++;
    }
    const avg = totalLoss / batches;
    if (ep === 0) firstLoss = avg;
    finalLoss = avg;
    opts.onProgress?.({ epoch: ep + 1, loss: avg });
  }
  const architecture: WeightArchitecture = {
    model: 'text',
    config: { embedDim: model.embedDim, hidden: model.hidden, layers: model.layers }
  };
  saveWeights(model, weightPath, architecture);
  return { epochs, firstLoss, finalLoss, weightPath, parameters: countParameters(model) };
}
export function trainImageModel(weightPath: string, opts: TrainOptions = {}): TrainResult {
  const epochs = opts.epochs ?? 40;
  const batchSize = opts.batchSize ?? 4;
  const lr = opts.lr ?? 0.004;
  const seed = opts.seed ?? 0x1a9e;
  seedRng(seed);
  const resume = opts.resumeFrom ? readWeight(opts.resumeFrom) : null;
  const model = new ImageTo3DModel(resume?.architecture?.config as ImageModelConfig | undefined
    ?? opts.modelConfig as ImageModelConfig | undefined);
  if (resume) model.loadStateDict(resume.params);
  const data = generateImageDataset(opts.datasetSize ?? 320, seed ^ 0x5678);
  const opt = Adam.fromModule(model, lr);
  let firstLoss = 0, finalLoss = 0;
  for (let ep = 0; ep < epochs; ep++) {
    const order = data.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor((Math.sin(i * 12.9898 + ep * 78.233) * 43758.5453) % 1 * order.length);
      const k = j < 0 ? j + order.length : j;
      [order[i], order[k]] = [order[k], order[i]];
    }
    let totalLoss = 0, batches = 0;
    for (let s = 0; s < data.length; s += batchSize) {
      const idx = order.slice(s, s + batchSize);
      const n = idx.length;
      const samples = idx.map((di) => rgbToTensor(downsampleRGB(data[di].rgb, 64, IMG_SIZE), IMG_SIZE));
      const x = samples.length === 1 ? samples[0] : O.concat(samples, 0);
      const y = targetBatch(idx.map((di) => data[di].code), n);
      const pred = model.forward(x);
      const loss = mseLoss(pred, y);
      opt.zeroGrad();
      loss.backward();
      opt.step();
      totalLoss += loss.data[0];
      batches++;
    }
    const avg = totalLoss / batches;
    if (ep === 0) firstLoss = avg;
    finalLoss = avg;
    opts.onProgress?.({ epoch: ep + 1, loss: avg });
  }
  const architecture: WeightArchitecture = {
    model: 'image',
    config: { baseChannels: model.base, hidden: model.hidden }
  };
  saveWeights(model, weightPath, architecture);
  return { epochs, firstLoss, finalLoss, weightPath, parameters: countParameters(model) };
}
function countParameters(model: Module): number {
  let n = 0;
  for (const p of model.parameters()) n += p.param.size;
  return n;
}
function saveWeights(model: Module, path: string, architecture: WeightArchitecture): void {
  mkdirSync(dirname(path), { recursive: true });
  const dict = model.stateDict();
  if (path.toLowerCase().endsWith('.nbw')) {
    const arch = {
      model: architecture.model === 'image' ? 'image-to-3d' : 'text-to-3d',
      config: architecture.config as Record<string, number>,
    };
    writeFileSync(path, encodeNbw(dict, arch), 'binary');
    return;
  }
  const payload = {
    format: 'nova3d-neural3d-weights',
    version: 2,
    createdAt: new Date().toISOString(),
    architecture,
    params: dict,
  };
  writeFileSync(path, JSON.stringify(payload), 'utf8');
}
