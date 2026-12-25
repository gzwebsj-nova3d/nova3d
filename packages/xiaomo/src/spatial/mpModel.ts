import type { Field } from './types';
import { field, cloneField } from './field';
import { Rng } from './rng';
export type Adjacency = Float64Array;           
export function laplacian(adj: Adjacency, N: number): Adjacency {
  const L = new Float64Array(N * N);
  for (let i = 0; i < N; i++) {
    let rowSum = 0;
    for (let j = 0; j < N; j++) rowSum += adj[i * N + j];
    for (let j = 0; j < N; j++) {
      L[i * N + j] = (i === j ? rowSum : 0) - adj[i * N + j];
    }
  }
  return L;
}
export function ringAdjacency(N: number): Adjacency {
  const A = new Float64Array(N * N);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    A[i * N + j] = 1;
    A[j * N + i] = 1;
  }
  return A;
}
export function pathAdjacency(N: number): Adjacency {
  const A = new Float64Array(N * N);
  for (let i = 0; i < N - 1; i++) {
    A[i * N + (i + 1)] = 1;
    A[(i + 1) * N + i] = 1;
  }
  return A;
}
export function completeAdjacency(N: number): Adjacency {
  const A = new Float64Array(N * N).fill(1);
  for (let i = 0; i < N; i++) A[i * N + i] = 0;
  return A;
}
export function randomConnectedAdjacency(N: number, p = 0.4, seed = 0): Adjacency {
  const rng = new Rng(seed);
  while (true) {
    const A = new Float64Array(N * N);
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        if (rng.random() < p) {
          A[i * N + j] = 1;
          A[j * N + i] = 1;
        }
      }
    }
    const seen = new Uint8Array(N);
    const stack = [0];
    seen[0] = 1;
    let count = 1;
    while (stack.length) {
      const v = stack.pop()!;
      for (let w = 0; w < N; w++) {
        if (A[v * N + w] && !seen[w]) {
          seen[w] = 1;
          count++;
          stack.push(w);
        }
      }
    }
    if (count === N) return A;
  }
}
export interface SwarmModelOptions {
  rho?: number;
  kappa?: number;
  Lambda?: Float64Array | null;
  M?: number;
  c0?: number;
  c1?: number;
  T0?: number;
}
export class SwarmModel {
  readonly N: number;
  readonly n: number;
  readonly L: Adjacency;
  readonly rho: number;
  readonly kappa: number;
  readonly c0: number;
  readonly c1: number;
  readonly T0: number;
  readonly Lambda: Float64Array;       
  readonly M: number;
  constructor(N: number, n: number, L: Adjacency, options: SwarmModelOptions = {}) {
    this.N = N | 0;
    this.n = n | 0;
    if (L.length !== N * N) throw new Error(`SwarmModel: L 必须是 ${N}x${N}，得到 ${L.length} 个元素`);
    this.L = L;
    this.rho = options.rho ?? 0.5;
    this.kappa = options.kappa ?? 1;
    this.c0 = options.c0 ?? 1;
    this.c1 = options.c1 ?? 0.5;
    this.T0 = options.T0 ?? 0.2;
    if (options.Lambda) {
      this.M = options.M ?? Math.round(options.Lambda.length / N);
      this.Lambda = options.Lambda;
      if (this.Lambda.length !== this.M * N) {
        throw new Error(`SwarmModel: Lambda 必须是 MxN=${this.M}x${N}`);
      }
    } else {
      this.M = 1;
      this.Lambda = new Float64Array(N).fill(1 / N);
    }
  }
  deriv(X: Field, U?: ArrayLike<number> | null): Field {
    const N = this.N;
    const n = this.n;
    const out = field(N, n);
    for (let i = 0; i < N; i++) {
      for (let c = 0; c < n; c++) {
        let lap = 0;
        for (let j = 0; j < N; j++) {
          lap += this.L[i * N + j] * X.data[j * n + c];
        }
        let v = -this.rho * X.data[i * n + c] - this.kappa * lap;
        if (U) v += U[i * n + c] ?? 0;
        out.data[i * n + c] = v;
      }
    }
    return out;
  }
  output(X: Field, U?: ArrayLike<number> | null, Xdot?: Field | null): Field {
    const D = Xdot ?? this.deriv(X, U);
    const out = field(this.M, this.n);
    for (let m = 0; m < this.M; m++) {
      for (let c = 0; c < this.n; c++) {
        let sum = 0;
        for (let i = 0; i < this.N; i++) {
          sum += this.Lambda[m * this.N + i] * (this.c0 * X.data[i * this.n + c] + this.c1 * this.T0 * D.data[i * this.n + c]);
        }
        out.data[m * this.n + c] = sum;
      }
    }
    return out;
  }
  steadyState(U: ArrayLike<number>): { Xss: Field; Oss: Field } {
    const N = this.N;
    const n = this.n;
    const dim = N * n;
    const A = new Float64Array(dim * dim);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const coef = -this.kappa * this.L[i * N + j] - (i === j ? this.rho : 0);
        for (let c = 0; c < n; c++) {
          A[(i * n + c) * dim + (j * n + c)] = coef;
        }
      }
    }
    const M = new Float64Array(dim * dim);
    const b = new Float64Array(dim);
    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) M[r * dim + c] = -A[r * dim + c];
      b[r] = U[r] ?? 0;
    }
    gaussianSolve(M, b, dim);
    const Xss = field(N, n);
    Xss.data.set(b);
    const Oss = this.output(Xss, null, field(N, n));
    return { Xss, Oss };
  }
}
function gaussianSolve(M: Float64Array, b: Float64Array, dim: number): void {
  for (let col = 0; col < dim; col++) {
    let pivot = col;
    for (let r = col + 1; r < dim; r++) {
      if (Math.abs(M[r * dim + col]) > Math.abs(M[pivot * dim + col])) pivot = r;
    }
    if (pivot !== col) {
      for (let c = 0; c < dim; c++) {
        const t = M[col * dim + c];
        M[col * dim + c] = M[pivot * dim + c];
        M[pivot * dim + c] = t;
      }
      const tb = b[col];
      b[col] = b[pivot];
      b[pivot] = tb;
    }
    const pv = M[col * dim + col];
    if (Math.abs(pv) < 1e-15) continue;
    for (let r = col + 1; r < dim; r++) {
      const factor = M[r * dim + col] / pv;
      if (factor === 0) continue;
      for (let c = col; c < dim; c++) M[r * dim + c] -= factor * M[col * dim + c];
      b[r] -= factor * b[col];
    }
  }
  for (let r = dim - 1; r >= 0; r--) {
    let sum = b[r];
    for (let c = r + 1; c < dim; c++) sum -= M[r * dim + c] * b[c];
    const pv = M[r * dim + r];
    b[r] = Math.abs(pv) < 1e-15 ? 0 : sum / pv;
  }
}
export interface Trajectory {
  t: Float64Array;                
  X: Field[];                       
  O: Field[];                       
  model: SwarmModel;
}
export function rk4Step(model: SwarmModel, X: Field, t: number, dt: number, uFunc: (t: number) => ArrayLike<number>): Field {
  const f = (tt: number, XX: Field) => model.deriv(XX, uFunc(tt));
  const k1 = f(t, X);
  const k2 = f(t + dt / 2, addScaled(X, k1, dt / 2));
  const k3 = f(t + dt / 2, addScaled(X, k2, dt / 2));
  const k4 = f(t + dt, addScaled(X, k3, dt));
  return addScaled4(X, k1, k2, k3, k4, dt / 6);
}
function addScaled(X: Field, k: Field, s: number): Field {
  const out = cloneField(X);
  for (let i = 0; i < out.data.length; i++) out.data[i] += s * k.data[i];
  return out;
}
function addScaled4(X: Field, k1: Field, k2: Field, k3: Field, k4: Field, s: number): Field {
  const out = cloneField(X);
  for (let i = 0; i < out.data.length; i++) {
    out.data[i] += s * (k1.data[i] + 2 * k2.data[i] + 2 * k3.data[i] + k4.data[i]);
  }
  return out;
}
export function simulate(
  model: SwarmModel,
  X0: Field,
  uFunc: ((t: number) => ArrayLike<number>) | null,
  T = 10,
  dt = 0.01
): Trajectory {
  const u = uFunc ?? (() => new Float64Array(model.N * model.n));
  const steps = Math.round(T / dt);
  let X = cloneField(X0);
  const tHist = new Float64Array(steps + 1);
  const XHist: Field[] = [cloneField(X)];
  const OHist: Field[] = [model.output(X, u(0))];
  for (let k = 0; k < steps; k++) {
    const t = k * dt;
    X = rk4Step(model, X, t, dt, u);
    tHist[k + 1] = (k + 1) * dt;
    XHist.push(cloneField(X));
    OHist.push(model.output(X, u(t + dt)));
  }
  return { t: tHist, X: XHist, O: OHist, model };
}
