import {
  graphs, ops, fields,
  runDdpdm,
  type Field, type EvolveStep, type Edges,
  type DdpdmParams, type DdpdmFrame
} from '@nova3d/xiaomo/spatial';
export type SpatialOperator = 'denoise' | 'smooth' | 'inpaint' | 'edges';
export interface SpatialParams {
  kappa?: number;
  mu?: number;
  steps?: number;
}
export interface SpatialFrame {
  step: number;
  energy: number;
  maxDelta: number;
  grid: number[];
}
export interface SpatialRunResult {
  ok: boolean;
  operator: SpatialOperator;
  steps: number;
  h: number;
  w: number;
  frames: SpatialFrame[];
  error?: string;
}
export interface ComparisonItem {
  operator: SpatialOperator;
  grid: number[];
  energy: number;
  psnr: number | null;
}
export interface PointCloudResult {
  ok: boolean;
  edges: number;
  mode: 'smooth' | 'denoise';
  before: number[];
  after: number[];
  pairs: number[];
  N: number;
  error?: string;
}
export interface DdpdmRunResult {
  ok: boolean;
  steps: number;
  frames: DdpdmFrame[];
  finalVo: number;
  finalN: number;
  error?: string;
}
export interface SpatialBridge {
  available: boolean;
  operators: SpatialOperator[];
  runFieldDemo: (operator: SpatialOperator, h: number, w: number, steps: number, params?: SpatialParams) => SpatialRunResult;
  runComparison: (h: number, w: number, steps: number, params?: SpatialParams) => { ok: boolean; items: ComparisonItem[]; error?: string };
  runPointCloud: (mode: 'smooth' | 'denoise', steps?: number, k?: number) => PointCloudResult;
  runDDPDM: (params?: Partial<DdpdmParams>, steps?: number, count?: number) => DdpdmRunResult;
  particleStats: () => unknown;
}
function makeScene(h: number, w: number): { clean: Float64Array; noisy: Float64Array; known: Uint8Array } {
  const clean = new Float64Array(h * w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0.25 + 0.35 * (y / h);
      const cx = w * 0.6;
      const cy = h * 0.4;
      const r = Math.min(h, w) * 0.22;
      if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) v += 0.45;
      clean[y * w + x] = Math.max(0, Math.min(1, v));
    }
  }
  const noisy = new Float64Array(h * w);
  for (let i = 0; i < h * w; i++) {
    const n = pseudoNoise(i);
    noisy[i] = Math.max(0, Math.min(1, clean[i] + n * 0.22));
  }
  const known = new Uint8Array(h * w).fill(1);
  const y0 = Math.floor(h * 0.35), y1 = Math.floor(h * 0.65);
  const x0 = Math.floor(w * 0.3), x1 = Math.floor(w * 0.7);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) known[y * w + x] = 0;
  }
  return { clean, noisy, known };
}
function pseudoNoise(i: number): number {
  let x = (i * 1103515245 + 12345) & 0x7fffffff;
  x = (x ^ (x >>> 13)) & 0x7fffffff;
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  return ((x % 2000) / 1000) - 1;
}
function gridToArray(X: Field): number[] {
  const out = new Array<number>(X.rows);
  for (let i = 0; i < X.rows; i++) out[i] = Math.max(0, Math.min(1, X.data[i]));
  return out;
}
function clampParams(params: SpatialParams | undefined): { kappa: number; mu: number; steps: number } {
  const p = params ?? {};
  const kappa = Number.isFinite(p.kappa) ? Math.max(0.05, Math.min(10, p.kappa!)) : 1;
  const mu = Number.isFinite(p.mu) ? Math.max(0, Math.min(50, p.mu!)) : 2;
  const steps = Number.isFinite(p.steps) ? Math.max(1, Math.min(300, Math.floor(p.steps!))) : 60;
  return { kappa, mu, steps };
}
function safeDemoDt(h: number, w: number, kappa: number, mu: number): number {
  const maxDeg = 4;          
  const byDiff = (0.6 * 2.7) / Math.max(kappa * 2 * maxDeg, 1e-12);
  const byAnchor = mu > 0 ? 0.9 / (mu + 1e-9) : Infinity;
  return Math.min(byDiff, byAnchor, 0.25);
}
function runFieldDemo(
  operator: SpatialOperator,
  h: number,
  w: number,
  steps: number,
  params?: SpatialParams
): SpatialRunResult {
  h = Math.max(8, Math.min(64, Math.floor(h)));
  w = Math.max(8, Math.min(64, Math.floor(w)));
  const cp = clampParams({ ...params, steps: params?.steps ?? steps });
  steps = cp.steps;
  try {
    const { clean, noisy, known } = makeScene(h, w);
    const X0 = fields.imageToField(noisy, h, w, 1);
    const edges = graphs.gridEdges(h, w, 4);
    const frames: SpatialFrame[] = [];
    const sampleEvery = Math.max(1, Math.floor(steps / 24));
    const demoDt = safeDemoDt(h, w, cp.kappa, cp.mu);
    let result: Field;
    let energy = 0;
    if (operator === 'edges') {
      const O = ops.edgeResponse(fields.imageToField(clean, h, w, 1), edges, cp.kappa, 1, 1, 1);
      result = O;
      frames.push({ step: 0, energy: 0, maxDelta: 0, grid: gridToArray(O) });
    } else if (operator === 'denoise') {
      const res = ops.evolve(X0, edges, {
        steps, kappa: cp.kappa, mu: cp.mu, anchor: X0, dt: demoDt,
        observer: (info: EvolveStep) => {
          energy = info.energy;
          if (info.snapshot && ((info.step + 1) % sampleEvery === 0 || info.step === steps - 1)) {
            frames.push({ step: info.step + 1, energy: info.energy, maxDelta: info.maxDelta, grid: gridToArray(info.snapshot) });
          }
        },
        snapshotEvery: sampleEvery
      });
      result = res.X;
    } else if (operator === 'smooth') {
      const res = ops.evolve(X0, edges, {
        steps, kappa: cp.kappa, mu: 0, dt: demoDt,
        observer: (info: EvolveStep) => {
          energy = info.energy;
          if (info.snapshot && ((info.step + 1) % sampleEvery === 0 || info.step === steps - 1)) {
            frames.push({ step: info.step + 1, energy: info.energy, maxDelta: info.maxDelta, grid: gridToArray(info.snapshot) });
          }
        },
        snapshotEvery: sampleEvery
      });
      result = res.X;
    } else {
      const res = ops.evolve(X0, edges, {
        steps, kappa: cp.kappa, mu: cp.mu, anchor: X0, mask: known, pin: true, dt: demoDt,
        observer: (info: EvolveStep) => {
          energy = info.energy;
          if (info.snapshot && ((info.step + 1) % sampleEvery === 0 || info.step === steps - 1)) {
            frames.push({ step: info.step + 1, energy: info.energy, maxDelta: info.maxDelta, grid: gridToArray(info.snapshot) });
          }
        },
        snapshotEvery: sampleEvery
      });
      result = res.X;
    }
    if (frames.length === 0) frames.push({ step: steps, energy, maxDelta: 0, grid: gridToArray(result) });
    return { ok: true, operator, steps, h, w, frames };
  } catch (error) {
    return {
      ok: false, operator, steps, h, w, frames: [],
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
function runComparison(
  h: number, w: number, steps: number, params?: SpatialParams
): { ok: boolean; items: ComparisonItem[]; error?: string } {
  h = Math.max(8, Math.min(48, Math.floor(h)));
  w = Math.max(8, Math.min(48, Math.floor(w)));
  const cp = clampParams(params);
  try {
    const { clean, noisy, known } = makeScene(h, w);
    const X0 = fields.imageToField(noisy, h, w, 1);
    const edges = graphs.gridEdges(h, w, 4);
    const demoDt = safeDemoDt(h, w, cp.kappa, cp.mu);
    const opsList: SpatialOperator[] = ['denoise', 'smooth', 'inpaint', 'edges'];
    const items: ComparisonItem[] = [];
    for (const op of opsList) {
      let out: Field;
      if (op === 'denoise') out = ops.denoise(X0, edges, cp.steps, cp.kappa, cp.mu, { dt: demoDt });
      else if (op === 'smooth') out = ops.smooth(X0, edges, cp.steps, cp.kappa, { dt: demoDt });
      else if (op === 'inpaint') out = ops.inpaint(X0, edges, known, cp.steps, cp.kappa, cp.mu, { dt: demoDt });
      else out = ops.edgeResponse(fields.imageToField(clean, h, w, 1), edges, cp.kappa, 1, 1, 1);
      let e = 0;
      for (let i = 0; i < out.data.length; i++) e += out.data[i] * out.data[i];
      e /= out.data.length;
      items.push({
        operator: op,
        grid: gridToArray(out),
        energy: e,
        psnr: op === 'edges' ? null : fields.psnr(clean, out.data)
      });
    }
    return { ok: true, items };
  } catch (error) {
    return { ok: false, items: [], error: error instanceof Error ? error.message : String(error) };
  }
}
function runPointCloud(mode: 'smooth' | 'denoise', steps = 30, k = 6): PointCloudResult {
  steps = Math.max(1, Math.min(200, Math.floor(steps)));
  k = Math.max(2, Math.min(16, Math.floor(k)));
  try {
    const N = 120;
    const before = new Float64Array(N * 3);
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2 * 3;
      const p = Math.PI * (((i % 17) + 0.5) / 17) - Math.PI / 2;
      const r = 1 + (pseudoNoise(i + 7) * 0.12);
      before[i * 3] = r * Math.cos(p) * Math.cos(t);
      before[i * 3 + 1] = r * Math.sin(p);
      before[i * 3 + 2] = r * Math.cos(p) * Math.sin(t);
    }
    const pts: Field = { data: before, rows: N, cols: 3 };
    const edges: Edges = graphs.knnGraph(pts, k);
    const out = mode === 'denoise' ? ops.denoisePoints(pts, edges, steps, 1, 0.6) : ops.smoothPoints(pts, edges, steps, 1);
    const pairs: number[] = [];
    for (let e = 0; e < edges.count / 2; e++) {
      pairs.push(edges.from[e], edges.to[e]);
    }
    return {
      ok: true, edges: edges.count / 2, mode, N,
      before: Array.from(before), after: Array.from(out.data), pairs
    };
  } catch (error) {
    return {
      ok: false, edges: 0, mode, N: 0, before: [], after: [], pairs: [],
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
const DDPDM_DEFAULTS: DdpdmParams = {
  sx: 0.012, sy: 0.006, P: 1.2, Pc: 0.5,
  k: 1.2, eta: 0.02, rho: 0.35, alpha: 1, beta: 1,
  S0: 1, P0: 1, theta: 0, seed: 0x5eed1234,
  maxParticles: 1024, fuseRadius: 0.06, fusePerStep: 1,
  targetCount: 0, respawn: false
};
function runDdpdmDemo(params?: Partial<DdpdmParams>, steps = 40, count = 120): DdpdmRunResult {
  const stepCount = Math.max(1, Math.min(500, Math.floor(steps)));
  const n = Math.max(8, Math.min(512, Math.floor(count)));
  const cfg: DdpdmParams = { ...DDPDM_DEFAULTS, ...(params ?? {}) };
  try {
    const initial = Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2;
      const ring = 1 + (((i * 17) % 13) / 26);
      return {
        id: i,
        x: Math.cos(t) * ring,
        y: Math.sin(t) * ring,
        w: 0.3 + ((i * 7) % 10) / 15,
        b: (i % 4 === 0 ? 1 : 0) as 0 | 1
      };
    });
    const result = runDdpdm(initial, cfg, stepCount, { snapshotEvery: Math.max(1, Math.floor(stepCount / 20)) });
    return {
      ok: true,
      steps: stepCount,
      frames: result.frames,
      finalVo: result.final.Vo,
      finalN: result.final.particles.length
    };
  } catch (error) {
    return { ok: false, steps: stepCount, frames: [], finalVo: 0, finalN: 0,
      error: error instanceof Error ? error.message : String(error) };
  }
}
export function installSpatialBridge(getParticleStats: () => unknown): void {
  const bridge: SpatialBridge = {
    available: true,
    operators: ['denoise', 'smooth', 'inpaint', 'edges'],
    runFieldDemo,
    runComparison,
    runPointCloud,
    runDDPDM: runDdpdmDemo,
    particleStats: getParticleStats
  };
  (window as unknown as Record<string, unknown>).__novaSpatial = bridge;
}
