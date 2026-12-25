import { Color } from '../packages/core/src/math/Color.js';
import { createRandom } from './lib/random.js';
import { Linear, Sequential, Tanh } from '../packages/neural3d/src/nn/layers.js';
import { Module } from '../packages/neural3d/src/nn/Module.js';
import { tensor, type Tensor } from '../packages/neural3d/src/tensor/Tensor.js';
export const COLOR_IN = 6;
export const MOTION_IN = 5;
export const CONC_IN = 7;
export const FEATURE_DIM = COLOR_IN + MOTION_IN + CONC_IN;
export const COLOR_OUT = 3;
export const MOTION_OUT = 2;
export const CONC_OUT = 2;
export const WORKER_CAP = 16;
export type TaskName = 'color' | 'motion' | 'conc';
export interface Sample {
  x: number[];
  y: number[];
}
export interface Dataset {
  color: Sample[];
  motion: Sample[];
  conc: Sample[];
}
export interface TaskMetrics {
  exactRate: number;
  mae: number;
}
export const COLOR_TOLERANCE = 0.03;
export const MOTION_TOLERANCE = 0.05;
export const CONC_WORKER_SLACK = 1;
export interface JointArch {
  width: number;
  depth: number;
}
const SRGB_TO_XYZ: readonly (readonly number[])[] = [
  [0.4124, 0.3576, 0.1805],
  [0.2126, 0.7152, 0.0722],
  [0.0193, 0.1192, 0.9505]
];
export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function colorTruth(rgb: readonly number[], op: number): number[] {
  const color = new Color(rgb[0], rgb[1], rgb[2]);
  const r = color.r, g = color.g, b = color.b;
  if (op === 0) {
    const lin = [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
    return SRGB_TO_XYZ.map((row) => row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]);
  }
  if (op === 1) {
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const cb = (b - y) / 1.8556;
    const cr = (r - y) / 1.5748;
    return [y, cb, cr];
  }
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
}
function motionTruth(theta: number, v: readonly number[], p: readonly number[]): number[] {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [c * v[0] - s * v[1] + p[0], s * v[0] + c * v[1] + p[1]];
}
const SIZE_CHOICES = [64, 128, 256, 512, 1024, 2048];
export function concCost(m: number, n: number, k: number, a: number, b: number, c: number, p: number): number {
  const flops = 2 * m * n * k;
  return flops / p
    + a * 8e6 * p
    + b * 1e6 * (1024 / (m + n + k)) * p * p
    + c * 4e5 * (k / 1024) * p;
}
export function concTruth(m: number, n: number, k: number, a: number, b: number, c: number): { best: number; speedup: number } {
  let best = 1;
  let bestCost = concCost(m, n, k, a, b, c, 1);
  for (let p = 2; p <= WORKER_CAP; p++) {
    const cost = concCost(m, n, k, a, b, c, p);
    if (cost < bestCost - 1e-9) {
      bestCost = cost;
      best = p;
    }
  }
  const serial = concCost(m, n, k, a, b, c, 1);
  return { best, speedup: serial / bestCost };
}
export function generateDataset(seed: number, count: number): Dataset {
  const rng = createRandom(seed);
  const color: Sample[] = [];
  const motion: Sample[] = [];
  const conc: Sample[] = [];
  for (let i = 0; i < count; i++) {
    const rgb = [rng.next(), rng.next(), rng.next()];
    const op = rng.int(3);
    const onehot = [0, 0, 0];
    onehot[op] = 1;
    const x = new Array(FEATURE_DIM).fill(0);
    for (let j = 0; j < COLOR_IN; j++) x[j] = j < 3 ? rgb[j] : onehot[j - 3];
    color.push({ x, y: colorTruth(rgb, op) });
  }
  for (let i = 0; i < count; i++) {
    const theta = (rng.next() * 2 - 1) * Math.PI;
    const v = [rng.next() * 1.6 - 0.8, rng.next() * 1.6 - 0.8];
    const p = [rng.next() * 1.6 - 0.8, rng.next() * 1.6 - 0.8];
    const fields = [theta, ...v, ...p];
    const x = new Array(FEATURE_DIM).fill(0);
    for (let j = 0; j < MOTION_IN; j++) x[COLOR_IN + j] = fields[j];
    motion.push({ x, y: motionTruth(theta, v, p) });
  }
  for (let i = 0; i < count; i++) {
    const m = SIZE_CHOICES[rng.int(SIZE_CHOICES.length)];
    const n = SIZE_CHOICES[rng.int(SIZE_CHOICES.length)];
    const k = SIZE_CHOICES[rng.int(SIZE_CHOICES.length)];
    const a = 0.05 + rng.next() * 0.95;
    const b = 0.05 + rng.next() * 0.95;
    const c = 0.05 + rng.next() * 0.95;
    const { best, speedup } = concTruth(m, n, k, a, b, c);
    const fields = [
      Math.log2(m) / 10, Math.log2(n) / 10, Math.log2(k) / 10,
      a, b, c,
      n / (m + n + k)
    ];
    const x = new Array(FEATURE_DIM).fill(0);
    for (let j = 0; j < CONC_IN; j++) x[COLOR_IN + MOTION_IN + j] = fields[j];
    conc.push({ x, y: [best / WORKER_CAP, Math.min(speedup, WORKER_CAP) / WORKER_CAP] });
  }
  return { color, motion, conc };
}
function meanAbsError(preds: readonly (readonly number[])[], truths: readonly (readonly number[])[]): number {
  let total = 0;
  let n = 0;
  for (let i = 0; i < preds.length; i++) {
    for (let j = 0; j < preds[i].length; j++) {
      total += Math.abs(preds[i][j] - truths[i][j]);
      n++;
    }
  }
  return n > 0 ? total / n : 0;
}
export function evalColor(preds: readonly (readonly number[])[], truths: readonly (readonly number[])[]): TaskMetrics {
  let exact = 0;
  for (let i = 0; i < preds.length; i++) {
    const err = Math.max(
      Math.abs(preds[i][0] - truths[i][0]),
      Math.abs(preds[i][1] - truths[i][1]),
      Math.abs(preds[i][2] - truths[i][2])
    );
    if (err < COLOR_TOLERANCE) exact++;
  }
  return { exactRate: preds.length > 0 ? exact / preds.length : 0, mae: meanAbsError(preds, truths) };
}
export function evalMotion(preds: readonly (readonly number[])[], truths: readonly (readonly number[])[]): TaskMetrics {
  let exact = 0;
  for (let i = 0; i < preds.length; i++) {
    const err = Math.hypot(preds[i][0] - truths[i][0], preds[i][1] - truths[i][1]);
    if (err < MOTION_TOLERANCE) exact++;
  }
  return { exactRate: preds.length > 0 ? exact / preds.length : 0, mae: meanAbsError(preds, truths) };
}
export function evalConc(preds: readonly (readonly number[])[], truths: readonly (readonly number[])[]): TaskMetrics {
  let exact = 0;
  for (let i = 0; i < preds.length; i++) {
    const predWorkers = Math.max(1, Math.min(WORKER_CAP, Math.round(preds[i][0] * WORKER_CAP)));
    const trueWorkers = Math.max(1, Math.min(WORKER_CAP, Math.round(truths[i][0] * WORKER_CAP)));
    if (Math.abs(predWorkers - trueWorkers) <= CONC_WORKER_SLACK) exact++;
  }
  return { exactRate: preds.length > 0 ? exact / preds.length : 0, mae: meanAbsError(preds, truths) };
}
export function compositeScore(color: TaskMetrics, motion: TaskMetrics, conc: TaskMetrics): number {
  return (color.exactRate + motion.exactRate + conc.exactRate) / 3;
}
export class JointModel extends Module {
  readonly arch: JointArch;
  readonly trunk: Sequential;
  readonly colorHead: Linear;
  readonly motionHead: Linear;
  readonly concHead: Linear;
  constructor(arch: JointArch) {
    super();
    this.arch = { width: arch.width, depth: arch.depth };
    const layers: Array<Linear | Tanh> = [];
    let dim = FEATURE_DIM;
    for (let i = 0; i < arch.depth; i++) {
      layers.push(new Linear(dim, arch.width), new Tanh());
      dim = arch.width;
    }
    this.trunk = new Sequential(...layers);
    this.add('trunk', this.trunk);
    this.colorHead = this.add('colorHead', new Linear(dim, COLOR_OUT)) as Linear;
    this.motionHead = this.add('motionHead', new Linear(dim, MOTION_OUT)) as Linear;
    this.concHead = this.add('concHead', new Linear(dim, CONC_OUT)) as Linear;
  }
  private headForward(head: Linear, x: Tensor): Tensor {
    return head.forward(this.trunk.forward(x));
  }
  forwardColor(x: Tensor): Tensor { return this.headForward(this.colorHead, x); }
  forwardMotion(x: Tensor): Tensor { return this.headForward(this.motionHead, x); }
  forwardConc(x: Tensor): Tensor { return this.headForward(this.concHead, x); }
  forwardTask(task: TaskName, x: Tensor): Tensor {
    if (task === 'color') return this.forwardColor(x);
    if (task === 'motion') return this.forwardMotion(x);
    return this.forwardConc(x);
  }
}
export function buildJointModel(arch: JointArch): JointModel {
  return new JointModel(arch);
}
export function samplesToTensor(samples: readonly Sample[]): Tensor {
  const data = new Float64Array(samples.length * FEATURE_DIM);
  for (let i = 0; i < samples.length; i++) {
    if (samples[i].x.length !== FEATURE_DIM) {
      throw new Error(`样本输入维度 ${samples[i].x.length} 应为 ${FEATURE_DIM}`);
    }
    for (let j = 0; j < FEATURE_DIM; j++) data[i * FEATURE_DIM + j] = samples[i].x[j];
  }
  return tensor(data, [samples.length, FEATURE_DIM]);
}
export function targetsToTensor(samples: readonly Sample[], outputDim: number): Tensor {
  const data = new Float64Array(samples.length * outputDim);
  for (let i = 0; i < samples.length; i++) {
    if (samples[i].y.length !== outputDim) {
      throw new Error(`样本输出维度 ${samples[i].y.length} 应为 ${outputDim}`);
    }
    for (let j = 0; j < outputDim; j++) data[i * outputDim + j] = samples[i].y[j];
  }
  return tensor(data, [samples.length, outputDim]);
}
