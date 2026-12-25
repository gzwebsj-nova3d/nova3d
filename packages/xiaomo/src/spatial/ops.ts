import type { Edges, EdgeWeights, EvolveObserver, EvolveResult, Field } from './types';
import { cloneField, energy, field, meanByChannel, rowNorm } from './field';
import { laplacianApply, nSpatialEdges } from './graphs';
export interface EvolveOptions {
  steps?: number;
  kappa?: number;
  mu?: number;
  anchor?: Field | null;
  mask?: Uint8Array | null;
  dt?: number;
  c0?: number;
  c1?: number;
  T0?: number;
  weights?: EdgeWeights | null;
  pin?: boolean;
  weightFn?: ((X: Field) => EdgeWeights) | null;
  observer?: EvolveObserver | null;
  snapshotEvery?: number;
}
export function stableDt(edges: Edges, kappa = 1, safety = 0.6): number {
  let maxNode = 0;
  for (let k = 0; k < edges.count; k++) {
    if (edges.from[k] > maxNode) maxNode = edges.from[k];
  }
  const deg = new Int32Array(maxNode + 1);
  for (let k = 0; k < edges.count; k++) deg[edges.from[k]]++;
  let maxDeg = 0;
  for (let i = 0; i <= maxNode; i++) if (deg[i] > maxDeg) maxDeg = deg[i];
  return (safety * 2.7) / Math.max(kappa * 2 * maxDeg, 1e-12);
}
function scaledAdd(X: Field, k: Field, scale: number): Field {
  const out = field(X.rows, X.cols);
  for (let i = 0; i < X.data.length; i++) out.data[i] = X.data[i] + scale * k.data[i];
  return out;
}
function derivative(
  X: Field,
  edges: Edges,
  weights: EdgeWeights | null,
  kappa: number,
  mu: number,
  mask: Uint8Array | null,
  anchor: Field | null,
  weightFn: ((X: Field) => EdgeWeights) | null
): Field {
  const w = weightFn ? weightFn(X) : weights;
  const out = laplacianApply(X, edges, w ?? undefined);
  for (let i = 0; i < out.data.length; i++) out.data[i] *= -kappa;
  if (mu > 0 && anchor) {
    const n = X.cols;
    for (let i = 0; i < X.rows; i++) {
      const masked = mask ? mask[i] !== 0 : true;
      if (!masked) continue;
      for (let c = 0; c < n; c++) {
        const p = i * n + c;
        out.data[p] += mu * (anchor.data[p] - X.data[p]);
      }
    }
  }
  return out;
}
export function evolve(X0: Field, edges: Edges, options: EvolveOptions = {}): EvolveResult {
  const {
    kappa = 1,
    mu = 0,
    anchor = null,
    dt: dtOpt = null,
    c0 = 1,
    c1 = 0,
    T0 = 1,
    weights = null,
    pin = false,
    weightFn = null,
    observer = null,
    snapshotEvery = 0
  } = options;
  const steps = Math.max(0, Math.floor(options.steps ?? 50));
  const mask = options.mask ?? null;
  const dt = dtOpt ?? stableDt(edges, kappa);
  let X = cloneField(X0);
  let executed = 0;
  let aborted = false;
  for (let step = 0; step < steps; step++) {
    const f = (XX: Field) => derivative(XX, edges, weights, kappa, mu, mask, anchor, weightFn);
    const k1 = f(X);
    const k2 = f(scaledAdd(X, k1, dt / 2));
    const k3 = f(scaledAdd(X, k2, dt / 2));
    const k4 = f(scaledAdd(X, k3, dt));
    let maxDelta = 0;
    for (let i = 0; i < X.data.length; i++) {
      const d = (dt / 6) * (k1.data[i] + 2 * k2.data[i] + 2 * k3.data[i] + k4.data[i]);
      X.data[i] += d;
      const ad = Math.abs(d);
      if (ad > maxDelta) maxDelta = ad;
    }
    if (pin && mask && anchor) {
      for (let i = 0; i < X.rows; i++) {
        if (mask[i]) {
          for (let c = 0; c < X.cols; c++) X.data[i * X.cols + c] = anchor.data[i * X.cols + c];
        }
      }
    }
    executed = step + 1;
    if (observer) {
      const takeSnapshot = snapshotEvery > 0 && (step + 1) % snapshotEvery === 0;
      const cont = observer({
        step,
        maxDelta,
        energy: energy(X),
        mean: meanByChannel(X),
        snapshot: takeSnapshot ? cloneField(X) : undefined
      });
      if (cont === false) {
        aborted = true;
        break;
      }
    }
  }
  const Xdot = derivative(X, edges, weights, kappa, mu, mask, anchor, weightFn);
  const O = field(X.rows, X.cols);
  for (let i = 0; i < X.data.length; i++) {
    O.data[i] = c0 * X.data[i] + c1 * T0 * Xdot.data[i];
  }
  return { X, Xdot, O, steps: executed, aborted };
}
export function smooth(X: Field, edges: Edges, steps = 100, kappa = 1, extra: EvolveOptions = {}): Field {
  return evolve(X, edges, { ...extra, steps, kappa, mu: 0 }).X;
}
export function denoise(X0: Field, edges: Edges, steps = 60, kappa = 1, mu = 2, extra: EvolveOptions = {}): Field {
  return evolve(X0, edges, { ...extra, steps, kappa, mu, anchor: X0 }).X;
}
export function inpaint(
  X0: Field,
  edges: Edges,
  knownMask: Uint8Array,
  steps = 200,
  kappa = 1,
  mu = 20,
  extra: EvolveOptions = {}
): Field {
  return evolve(X0, edges, { ...extra, steps, kappa, mu, anchor: X0, mask: knownMask, pin: true }).X;
}
export function edgeResponse(X0: Field, edges: Edges, kappa = 1, c1 = 1, T0 = 1, steps = 1, extra: EvolveOptions = {}): Field {
  return evolve(X0, edges, { ...extra, steps, kappa, mu: 0, c0: 0, c1, T0 }).O;
}
export function edgeMagnitude(X0: Field, edges: Edges, extra: EvolveOptions = {}): Float64Array {
  return rowNorm(edgeResponse(X0, edges, 1, 1, 1, 1, extra));
}
export function smoothPoints(points: Field, edges: Edges, steps = 30, kappa = 1, extra: EvolveOptions = {}): Field {
  return evolve(points, edges, { ...extra, steps, kappa, mu: 0 }).X;
}
export function denoisePoints(points: Field, edges: Edges, steps = 30, kappa = 1, mu = 1, extra: EvolveOptions = {}): Field {
  return evolve(points, edges, { ...extra, steps, kappa, mu, anchor: points }).X;
}
export function makeTemporalWeightFn(
  edges: Edges,
  nSpatial: number,
  sigma = 0.3
): (X: Field) => EdgeWeights {
  return (X: Field): EdgeWeights => {
    const w = new Float64Array(edges.count);
    w.fill(1);
    const n = X.cols;
    for (let k = nSpatial; k < edges.count; k++) {
      const i = edges.from[k];
      const j = edges.to[k];
      let d2 = 0;
      for (let c = 0; c < n; c++) {
        const d = X.data[i * n + c] - X.data[j * n + c];
        d2 += d * d;
      }
      w[k] = Math.exp(-d2 / (sigma * sigma));
    }
    return w;
  };
}
export { nSpatialEdges };
export function denoiseVideo(
  X: Field,
  stEdges: Edges,
  nSpatial: number,
  steps = 30,
  kappa = 1,
  mu = 1,
  sigma = 0.3,
  extra: EvolveOptions = {}
): Field {
  return evolve(X, stEdges, {
    ...extra,
    steps,
    kappa,
    mu,
    anchor: X,
    weightFn: makeTemporalWeightFn(stEdges, nSpatial, sigma)
  }).X;
}
