export type DdpdmBit = 0 | 1;
export interface DdpdmParticle {
  id: number;
  x: number;
  y: number;
  w: number;
  b: DdpdmBit;
}
export interface DdpdmParams {
  sx: number;
  sy: number;
  P: number;
  Pc: number;
  k: number;
  eta: number;
  rho: number;
  alpha: number;
  beta: number;
  S0: number;
  P0: number;
  theta: number;
  C0?: number;
  maxParticles?: number;
  fuseRadius?: number;
  fusePerStep?: number;
  respawn?: boolean;
  targetCount?: number;
  seed?: number;
  strictPressureGate?: boolean;
}
export interface DdpdmDiagnostics {
  Ds: number;
  Dp: number;
  VoStar: number;
  GP: DdpdmBit;
  sampleIndex: number;
  ri: number;
  K: number;
  gamma: number;
  B_OR: DdpdmBit;
  B_AND: DdpdmBit;
  fused: number;
  split1: number;
  split2: number;
  N: number;
}
export interface DdpdmState {
  particles: DdpdmParticle[];
  Vo: number;
  step: number;
  seed: number;
  diag: DdpdmDiagnostics;
}
export interface DdpdmFrame {
  step: number;
  Vo: number;
  K: number;
  gamma: number;
  N: number;
  B_OR: DdpdmBit;
  B_AND: DdpdmBit;
  split1: number;
  split2: number;
  fused: number;
  GP: DdpdmBit;
  positions: number[];
  weights: number[];
  bits: number[];
}
export const DDPDM_C0 = 0.03241826826;
export const DDPDM_K_DENOM = 0.012759210;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number): number => clamp(v, 0, 1);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function normalizeParams(input: DdpdmParams): Required<DdpdmParams> {
  const num = (v: unknown, name: string): number => {
    if (!finite(v)) throw new Error(`DDPDM: 参数 ${name} 必须是有限数值`);
    return v as number;
  };
  const sx = num(input.sx, 'sx');
  const sy = num(input.sy, 'sy');
  const P = num(input.P, 'P');
  const Pc = num(input.Pc, 'Pc');
  const k = num(input.k, 'k');
  const eta = num(input.eta, 'eta');
  const rho = num(input.rho, 'rho');
  const alpha = num(input.alpha, 'alpha');
  const beta = num(input.beta, 'beta');
  const S0 = num(input.S0, 'S0');
  const P0 = num(input.P0, 'P0');
  const theta = num(input.theta, 'theta');
  const C0 = input.C0 === undefined ? DDPDM_C0 : num(input.C0, 'C0');
  const maxParticles = input.maxParticles === undefined ? 8192 : Math.floor(num(input.maxParticles, 'maxParticles'));
  const fuseRadius = input.fuseRadius === undefined ? 1e-3 : num(input.fuseRadius, 'fuseRadius');
  const fusePerStep = input.fusePerStep === undefined ? 1 : Math.max(0, Math.floor(num(input.fusePerStep, 'fusePerStep')));
  const targetCount = input.targetCount === undefined ? 0 : Math.max(0, Math.floor(num(input.targetCount, 'targetCount')));
  if (S0 <= 0) throw new Error('DDPDM: S0 必须 > 0');
  if (P0 <= 0) throw new Error('DDPDM: P0 必须 > 0');
  if (rho <= 0 || rho > 1) throw new Error('DDPDM: ρ 必须 ∈ (0,1]');
  if (alpha < 0 || beta < 0) throw new Error('DDPDM: α、β 必须 ≥ 0');
  if (k < 0 || eta < 0) throw new Error('DDPDM: k、η 必须 ≥ 0');
  if (fuseRadius < 0) throw new Error('DDPDM: fuseRadius 必须 ≥ 0');
  if (maxParticles < 1) throw new Error('DDPDM: maxParticles 必须 ≥ 1');
  return {
    sx, sy, P, Pc, k, eta, rho, alpha, beta, S0, P0, theta, C0,
    maxParticles, fuseRadius, fusePerStep,
    respawn: input.respawn !== false,
    targetCount,
    seed: input.seed === undefined ? 0x9e3779b9 : Math.floor(num(input.seed, 'seed')),
    strictPressureGate: input.strictPressureGate === true
  };
}
function nextRandom(state: { seed: number }): number {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
export function createDdpdmState(
  particles: Array<Omit<DdpdmParticle, 'w' | 'b'> & { w?: number; b?: number }>,
  params: DdpdmParams
): DdpdmState {
  const p = normalizeParams(params);
  if (!Array.isArray(particles)) throw new Error('DDPDM: particles 必须是数组');
  if (particles.length > p.maxParticles) throw new Error(`DDPDM: 粒子数 ${particles.length} 超过 N_max=${p.maxParticles}`);
  const seedRef = { seed: p.seed >>> 0 };
  const list: DdpdmParticle[] = particles.map((src, i) => {
    if (!finite(src.id) || !finite(src.x) || !finite(src.y)) {
      throw new Error(`DDPDM: 粒子 ${i} 的 id/x/y 必须是有限数值`);
    }
    if (src.w !== undefined && (!finite(src.w) || src.w < 0 || src.w > 1)) {
      throw new Error(`DDPDM: 粒子 ${i} 的 w 必须 ∈ [0,1]`);
    }
    return {
      id: Math.floor(src.id),
      x: src.x,
      y: src.y,
      w: src.w === undefined ? 0.5 : clamp01(src.w),
      b: (src.b ? 1 : 0) as DdpdmBit
    };
  });
  const diag: DdpdmDiagnostics = {
    Ds: 0, Dp: 0, VoStar: p.C0, GP: 0, sampleIndex: -1, ri: 1,
    K: 0, gamma: 0, B_OR: 0, B_AND: list.length > 0 ? 1 : 0,
    fused: 0, split1: 0, split2: list.length, N: list.length
  };
  return { particles: list, Vo: p.C0, step: 0, seed: seedRef.seed, diag };
}
export function logicalBits(particles: readonly DdpdmParticle[]): { B_OR: DdpdmBit; B_AND: DdpdmBit } {
  let or: DdpdmBit = 0;
  let and: DdpdmBit = 1;
  for (const p of particles) {
    or = (or | p.b) as DdpdmBit;
    and = (and & p.b) as DdpdmBit;
  }
  return { B_OR: or, B_AND: and };
}
export function fuseParticles(a: DdpdmParticle, b: DdpdmParticle): DdpdmParticle {
  return {
    id: Math.max(a.id, b.id) + 1,
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    w: clamp01((a.w + b.w) / 2),
    b: (a.b | b.b) as DdpdmBit
  };
}
export function splitDomain(
  particles: readonly DdpdmParticle[], theta: number, sx: number, sy: number
): { V1: number[]; V2: number[]; d: number[] } {
  const n = particles.length;
  if (n === 0) return { V1: [], V2: [], d: [] };
  let mx = 0, my = 0;
  for (const p of particles) { mx += p.x; my += p.y; }
  mx /= n; my /= n;
  const V1: number[] = [];
  const V2: number[] = [];
  const d: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const p = particles[i];
    d[i] = (p.x - mx) * sx + (p.y - my) * sy;
    (d[i] < theta ? V1 : V2).push(i);
  }
  return { V1, V2, d };
}
function sampleRadius(particles: readonly DdpdmParticle[], i: number): number {
  const n = particles.length;
  let mx = 0, my = 0;
  for (const p of particles) { mx += p.x; my += p.y; }
  mx /= n; my /= n;
  const pi = particles[i];
  const dist = Math.hypot(pi.x - mx, pi.y - my);
  return Math.max(1e-6, dist * 0.5 + pi.w);
}
function closestPair(particles: readonly DdpdmParticle[], seedRef: { seed: number }, candidates: number): [number, number, number] | null {
  const n = particles.length;
  if (n < 2) return null;
  let bestI = -1, bestJ = -1, bestD = Infinity;
  const tries = Math.min(candidates, n * 8);
  for (let t = 0; t < tries; t++) {
    const i = Math.floor(nextRandom(seedRef) * n) % n;
    const j = Math.floor(nextRandom(seedRef) * n) % n;
    if (i === j) continue;
    const a = particles[i], b = particles[j];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < bestD) { bestD = d; bestI = i; bestJ = j; }
  }
  return bestI < 0 ? null : [bestI, bestJ, bestD];
}
export function stepDdpdm(state: DdpdmState, params: DdpdmParams): DdpdmState {
  const p = normalizeParams(params);
  const source = state.particles;
  const n0 = source.length;
  const seedRef: { seed: number } = { seed: state.seed >>> 0 };
  if (n0 === 0) {
    return { ...state, step: state.step + 1, seed: seedRef.seed };
  }
  const Ds = Math.hypot(p.sx, p.sy) / p.S0;
  const Dp = Math.max(p.P - p.Pc, 0) / p.P0;
  const VoStar = p.C0 + p.alpha * Ds + p.beta * Dp;
  const GP: DdpdmBit = p.P > p.Pc ? 1 : 0;
  const Vo = GP === 1 ? (1 - p.rho) * state.Vo + p.rho * VoStar : state.Vo;
  const i = Math.floor(nextRandom(seedRef) * n0) % n0;
  const wi = clamp01(source[i].w);
  const ri = sampleRadius(source, i);       
  const K = Math.max(0, (p.k * Vo * wi) / (DDPDM_K_DENOM * ri));
  const gamma = clamp(1 - Math.exp(-p.eta * K), 0, 1 - Number.EPSILON);             
  const particles: DdpdmParticle[] = source.map((pj) => ({
    id: pj.id,
    x: pj.x,
    y: pj.y,
    w: GP === 1 || !p.strictPressureGate
      ? clamp01((1 - gamma) * pj.w + gamma * wi)
      : pj.w,
    b: pj.b
  }));
  let fused = 0;
  let split1 = 0;
  let split2 = particles.length;
  if (GP === 1) {
    for (const pj of particles) {
      pj.x += p.sx;
      pj.y += p.sy;
    }
    const split = splitDomain(particles, p.theta, p.sx, p.sy);
    split1 = split.V1.length;
    split2 = split.V2.length;
    for (const idx of split.V1) particles[idx].b = 0;
    for (const idx of split.V2) particles[idx].b = 1;
    for (let f = 0; f < p.fusePerStep && particles.length > 2; f++) {
      const pair = closestPair(particles, seedRef, 24);
      if (!pair || pair[2] > p.fuseRadius) break;
      const [a, b] = pair;
      const merged = fuseParticles(particles[a], particles[b]);
      particles.splice(Math.max(a, b), 1);
      particles.splice(Math.min(a, b), 1, merged);
      fused++;
    }
    const target = p.targetCount > 0 ? p.targetCount : n0;
    if (p.respawn && particles.length < target && particles.length < p.maxParticles) {
      const need = Math.min(target - particles.length, p.maxParticles - particles.length);
      for (let r = 0; r < need; r++) {
        const base = particles[Math.floor(nextRandom(seedRef) * particles.length) % particles.length];
        const ang = nextRandom(seedRef) * Math.PI * 2;
        const rad = Math.max(p.fuseRadius * 2, 1e-3) * (0.5 + nextRandom(seedRef));
        particles.push({
          id: Math.max(...particles.map((q) => q.id)) + 1,
          x: base.x + Math.cos(ang) * rad,
          y: base.y + Math.sin(ang) * rad,
          w: clamp01(base.w * (0.85 + nextRandom(seedRef) * 0.3)),
          b: base.b
        });
      }
    }
  }
  const bits = logicalBits(particles);
  return {
    particles,
    Vo: clamp(Vo, 0, Number.MAX_SAFE_INTEGER),
    step: state.step + 1,
    seed: seedRef.seed >>> 0,
    diag: { Ds, Dp, VoStar, GP, sampleIndex: i, ri, K, gamma, ...bits, fused, split1, split2, N: particles.length }
  };
}
export function runDdpdm(
  initial: Array<Omit<DdpdmParticle, 'w' | 'b'> & { w?: number; b?: number }>,
  params: DdpdmParams,
  steps: number,
  options: { snapshotEvery?: number } = {}
): { frames: DdpdmFrame[]; final: DdpdmState } {
  const count = Math.max(0, Math.min(2000, Math.floor(steps)));
  const every = Math.max(1, Math.floor(options.snapshotEvery ?? Math.max(1, Math.floor(count / 24))));
  let state = createDdpdmState(initial, params);
  const frames: DdpdmFrame[] = [];
  const push = (): void => {
    const positions: number[] = [];
    const weights: number[] = [];
    const bits: number[] = [];
    for (const p of state.particles) {
      positions.push(p.x, p.y, p.w);
      weights.push(p.w);
      bits.push(p.b);
    }
    frames.push({
      step: state.step, Vo: state.Vo, K: state.diag.K, gamma: state.diag.gamma,
      N: state.particles.length, B_OR: state.diag.B_OR, B_AND: state.diag.B_AND,
      split1: state.diag.split1, split2: state.diag.split2, fused: state.diag.fused,
      GP: state.diag.GP, positions, weights, bits
    });
  };
  push();
  for (let s = 0; s < count; s++) {
    state = stepDdpdm(state, params);
    if ((s + 1) % every === 0 || s === count - 1) push();
  }
  return { frames, final: state };
}
