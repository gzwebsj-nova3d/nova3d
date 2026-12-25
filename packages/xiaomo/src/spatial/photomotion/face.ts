import type { ImageBuf } from './image';
import { cloneImage } from './image';
import { softMask } from './fieldgen';
import { laplacian, pathAdjacency } from '../mpModel';
import { Rng } from '../rng';
export type MotionKind = 'wave' | 'blink' | 'grin' | 'raise' | 'bob';
export interface FacePartSpec {
  k: number;
  kappa: number;
  rho: number;
  amp: number;
  cycles: number;
  kind: MotionKind;
  phaseGrad: number;
}
export const PART_SPECS: Record<string, FacePartSpec> = {
  hair: { k: 10, kappa: 1.6, rho: 0.3, amp: 7, cycles: 3, kind: 'wave', phaseGrad: 1.2 },
  ear_right: { k: 4, kappa: 2, rho: 0.4, amp: 2.5, cycles: 2, kind: 'bob', phaseGrad: 0 },
  ear_left: { k: 4, kappa: 2, rho: 0.4, amp: 2.5, cycles: 2, kind: 'bob', phaseGrad: 0 },
  brow_right: { k: 4, kappa: 2.5, rho: 0.5, amp: 4.5, cycles: 2, kind: 'raise', phaseGrad: 0 },
  brow_left: { k: 4, kappa: 2.5, rho: 0.5, amp: 4.5, cycles: 2, kind: 'raise', phaseGrad: 0 },
  eye_right: { k: 4, kappa: 2.5, rho: 0.5, amp: 5, cycles: 2, kind: 'blink', phaseGrad: 0 },
  eye_left: { k: 4, kappa: 2.5, rho: 0.5, amp: 5, cycles: 2, kind: 'blink', phaseGrad: 0 },
  nose: { k: 3, kappa: 3, rho: 0.6, amp: 2, cycles: 2, kind: 'bob', phaseGrad: 0 },
  mouth: { k: 5, kappa: 2, rho: 0.4, amp: 6, cycles: 3, kind: 'grin', phaseGrad: 0 }
};
export function displacementTable(
  k: number,
  nFrames: number,
  fps: number,
  kappa: number,
  rho: number,
  amp: number,
  cycles: number,
  kind: MotionKind,
  phaseGrad: number,
  seed: number,
  signs?: number[]
): { table: number[][][]; magnitude: number } {
  const rng = new Rng(seed);
  const L = laplacian(pathAdjacency(k), k);
  const period = cycles / (nFrames / fps);
  const phase0 = 2 * Math.PI * rng.random();
  const table: number[][][] = [];
  for (let f = 0; f < nFrames; f++) table.push([]);
  const forcing = (t: number): Float64Array => {
    const U = new Float64Array(2 * k);
    for (let i = 0; i < k; i++) {
      const ph = 2 * Math.PI * period * t + phase0 + phaseGrad * i;
      if (kind === 'wave') {
        U[i * 2] = amp * Math.sin(ph);
        U[i * 2 + 1] = 0.35 * amp * Math.sin(ph + Math.PI / 3);
      } else if (kind === 'blink') {
        U[i * 2 + 1] = amp * Math.pow(Math.max(0, Math.sin(ph)), 6) * (signs ? signs[i] : 1);
      } else if (kind === 'grin') {
        U[i * 2] = amp * Math.pow(Math.max(0, Math.sin(ph)), 6) * (signs ? signs[i] : 1);
      } else if (kind === 'raise') {
        U[i * 2 + 1] = -amp * Math.pow(Math.max(0, Math.sin(ph)), 6);
      } else {
        U[i * 2 + 1] = amp * Math.sin(ph);
      }
    }
    return U;
  };
  const dt = 1 / fps;
  const total = nFrames * 3;                   
  let X = new Float64Array(2 * k);
  const A = new Float64Array(2 * k * 2 * k);
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      const coef = -kappa * L[i * k + j] - (i === j ? rho : 0);
      A[(i * 2) * (2 * k) + (j * 2)] = coef;
      A[(i * 2 + 1) * (2 * k) + (j * 2 + 1)] = coef;
    }
  }
  const matVec = (v: Float64Array): Float64Array => {
    const out = new Float64Array(v.length);
    for (let r = 0; r < v.length; r++) {
      let s = 0;
      for (let c = 0; c < v.length; c++) s += A[r * v.length + c] * v[c];
      out[r] = s;
    }
    return out;
  };
  const addTo = (a: Float64Array, b: Float64Array, s: number): Float64Array => {
    const out = new Float64Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = a[i] + s * b[i];
    return out;
  };
  for (let i = 0; i < total; i++) {
    const t = i / fps;
    const f = (v: Float64Array): Float64Array => addTo(matVec(v), forcing(t), 1);
    const k1 = f(X);
    const k2 = f(addTo(X, k1, dt / 2));
    const k3 = f(addTo(X, k2, dt / 2));
    const k4 = f(addTo(X, k3, dt));
    const next = new Float64Array(X.length);
    for (let j = 0; j < X.length; j++) next[j] = X[j] + (dt / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
    X = next;
    if (i >= total - nFrames) {
      const fi = i - (total - nFrames);
      const nodeDisp: number[][] = [];
      for (let node = 0; node < k; node++) nodeDisp[node] = [X[node * 2], X[node * 2 + 1]];
      table[fi] = nodeDisp;
    }
  }
  let peak = 1e-9;
  for (const frame of table) for (const node of frame) for (const v of node) peak = Math.max(peak, Math.abs(v));
  const scale = amp / peak;
  let magnitude = 0;
  for (let f = 0; f < nFrames; f++) {
    for (let node = 0; node < k; node++) {
      table[f][node][0] = Math.round(table[f][node][0] * scale);
      table[f][node][1] = Math.round(table[f][node][1] * scale);
      magnitude = Math.max(magnitude, Math.abs(table[f][node][0]), Math.abs(table[f][node][1]));
    }
  }
  return { table, magnitude };
}
interface FaceGroup {
  part: string;
  soft: Float64Array;
  assign: Int32Array;
  table: number[][][];
}
export class FaceMotion {
  readonly active: boolean;
  private nFrames: number;
  private fps: number;
  private track: ((t: number) => [number, number]) | null;
  private groups: FaceGroup[] = [];
  constructor(
    img: ImageBuf,
    regions: Record<string, ArrayLike<number>>,
    options: { nFrames?: number; fps?: number; track?: (t: number) => [number, number] } = {}
  ) {
    this.nFrames = options.nFrames ?? 48;
    this.fps = options.fps ?? 14;
    this.track = options.track ?? null;
    this.active = Object.keys(regions).length > 0;
    const { h, w } = img;
    for (const part of Object.keys(regions)) {
      const spec = PART_SPECS[part];
      if (!spec) continue;
      const mask = regions[part];
      const softRaw = softMask(mask, h, w, 3);
      const soft = new Float64Array(h * w);
      for (let i = 0; i < h * w; i++) soft[i] = Math.max(softRaw[i], mask[i] ? 1 : 0);
      const vals: number[] = [];
      for (let i = 0; i < h * w; i++) if (mask[i]) vals.push(spec.kind === 'blink' ? Math.floor(i / w) : i % w);
      const nodes: number[] = [];
      for (let q = 0; q < spec.k; q++) {
        const frac = 0.05 + (0.9 * q) / Math.max(1, spec.k - 1);
        nodes.push(quantile(vals, frac));
      }
      const assign = new Int32Array(h * w).fill(-1);
      for (let i = 0; i < h * w; i++) {
        if (!mask[i]) continue;
        const v = spec.kind === 'blink' ? Math.floor(i / w) : i % w;
        let best = 0;
        let bestD = Infinity;
        for (let j = 0; j < nodes.length; j++) {
          const d = Math.abs(v - nodes[j]);
          if (d < bestD) { bestD = d; best = j; }
        }
        assign[i] = best;
      }
      let signs: number[] | undefined;
      if (spec.kind === 'blink' || spec.kind === 'grin') {
        signs = [];
        for (let j = 0; j < spec.k; j++) signs.push(j < spec.k / 2 ? 1 : -1);
        if (spec.kind === 'grin') signs = signs.map((s) => -s);
      }
      const seed = hashString(part) % 997;
      const { table } = displacementTable(
        spec.k, this.nFrames, this.fps, spec.kappa, spec.rho,
        spec.amp, spec.cycles, spec.kind, spec.phaseGrad, seed, signs
      );
      this.groups.push({ part, soft, assign, table });
    }
  }
  at(frame: ImageBuf, t: number): ImageBuf {
    if (!this.active) return frame;
    const fi = Math.round(t * this.fps) % this.nFrames;
    const [dyf, dxf] = this.track ? this.track(t) : [0, 0];
    const { h, w } = frame;
    let out = cloneImage(frame);
    for (const group of this.groups) {
      const softShifted = new Float64Array(h * w);
      const assignShifted = new Int32Array(h * w);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const sy = Math.max(0, Math.min(h - 1, y + dyf));
          const sx = Math.max(0, Math.min(w - 1, x + dxf));
          softShifted[y * w + x] = group.soft[sy * w + sx];
          assignShifted[y * w + x] = group.assign[sy * w + sx];
        }
      }
      const acc = new Float64Array(frame.data.length);
      const wsum = new Float64Array(h * w);
      for (let i = 0; i < h * w; i++) {
        const s = softShifted[i];
        for (let ch = 0; ch < frame.c; ch++) acc[i * frame.c + ch] = out.data[i * frame.c + ch] * (1 - s);
        wsum[i] = 1 - s;
      }
      for (let j = 0; j < specK(group.part); j++) {
        const [dy, dx] = group.table[fi][j];
        let hasMask = false;
        for (let i = 0; i < h * w; i++) {
          if (assignShifted[i] === j && softShifted[i] >= 0.02) { hasMask = true; break; }
        }
        if (!hasMask) continue;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (assignShifted[i] !== j) continue;
            const m = softShifted[i];
            if (m < 0.02) continue;
            const sy = Math.max(0, Math.min(h - 1, y + dy));
            const sx = Math.max(0, Math.min(w - 1, x + dx));
            for (let ch = 0; ch < frame.c; ch++) {
              acc[i * frame.c + ch] += out.data[(sy * w + sx) * frame.c + ch] * m;
            }
            wsum[i] += m;
          }
        }
      }
      const blended: ImageBuf = { data: new Float64Array(frame.data.length), h, w, c: frame.c };
      for (let i = 0; i < h * w; i++) {
        const denom = Math.max(wsum[i], 1e-12);
        for (let ch = 0; ch < frame.c; ch++) {
          blended.data[i * frame.c + ch] = acc[i * frame.c + ch] / denom;
        }
      }
      out = blended;
    }
    for (let i = 0; i < out.data.length; i++) out.data[i] = Math.max(0, Math.min(1, out.data[i]));
    return out;
  }
}
function specK(part: string): number {
  return PART_SPECS[part]?.k ?? 0;
}
function quantile(sortedValues: number[], q: number): number {
  if (sortedValues.length === 0) return 0;
  const vals = Float64Array.from(sortedValues).sort();
  const pos = (vals.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return vals[lo] + (vals[hi] - vals[lo]) * (pos - lo);
}
function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
