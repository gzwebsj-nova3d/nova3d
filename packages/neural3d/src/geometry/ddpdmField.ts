import type { ShapePart, ShapeSpec } from '../models/shapeSpec';
import type { MeshData } from './primitives';
export const DDPDM_C0 = 0.03241826826;
export const DDPDM_K_DENOM = 0.012759210;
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
export const DEFAULT_PART_DOMAIN_PARAMS: DdpdmParams = {
  sx: 0.018, sy: 0.012, P: 1.2, Pc: 0.5, k: 0.6, eta: 0.02,
  rho: 0.35, alpha: 1, beta: 1, S0: 1, P0: 1, theta: 0,
  fuseRadius: 0.55, fusePerStep: 0, respawn: false, seed: 20261205,
};
export const DEFAULT_SURFACE_PARAMS: DdpdmParams = {
  sx: 0.006, sy: 0.004, P: 1.3, Pc: 0.5, k: 0.5, eta: 0.018,
  rho: 0.4, alpha: 1, beta: 1, S0: 1, P0: 1, theta: 0,
  fuseRadius: 0.02, fusePerStep: 0, respawn: false, seed: 31415926,
};
export interface DdpdmRefineOptions {
  enabled?: boolean;
  steps?: number;
  partDomain?: boolean;
  surfaceField?: boolean;
  detailDensity?: number;
  detailSize?: number;
  amplitude?: number;
  maxParts?: number;
  splitThreshold?: number;
  splitOffset?: number;
  params?: Partial<DdpdmParams>;
}
export interface DdpdmRefineDiagnostics {
  steps: number;
  N0: number;
  N1: number;
  fused: number;
  split: number;
  Vo: number;
  K: number;
  gamma: number;
  GP: DdpdmBit;
  B_OR: DdpdmBit;
  B_AND: DdpdmBit;
  surfaceParticles: number;
  split1?: number;
  split2?: number;
}
export interface DdpdmRefineResult {
  spec: ShapeSpec;
  diagnostics: DdpdmRefineDiagnostics;
}
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number): number => clamp(v, 0, 1);
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
interface NormalizedParams extends Required<DdpdmParams> {}
function normalizeParams(input: DdpdmParams): NormalizedParams {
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
    strictPressureGate: input.strictPressureGate === true,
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
      id: Math.floor(src.id), x: src.x, y: src.y,
      w: src.w === undefined ? 0.5 : clamp01(src.w),
      b: (src.b ? 1 : 0) as DdpdmBit,
    };
  });
  const diag: DdpdmDiagnostics = {
    Ds: 0, Dp: 0, VoStar: p.C0, GP: 0, sampleIndex: -1, ri: 1,
    K: 0, gamma: 0, B_OR: 0, B_AND: list.length > 0 ? 1 : 0,
    fused: 0, split1: 0, split2: list.length, N: list.length,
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
    b: (a.b | b.b) as DdpdmBit,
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
  let mx = 0, my = 0;
  for (const p of particles) { mx += p.x; my += p.y; }
  mx /= particles.length; my /= particles.length;
  const pi = particles[i];
  const dist = Math.hypot(pi.x - mx, pi.y - my);
  return Math.max(1e-6, dist * 0.5 + pi.w);
}
function closestPair(
  particles: readonly DdpdmParticle[], seedRef: { seed: number }, candidates: number
): [number, number, number] | null {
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
  if (n0 === 0) return { ...state, step: state.step + 1, seed: seedRef.seed };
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
    id: pj.id, x: pj.x, y: pj.y,
    w: GP === 1 || !p.strictPressureGate ? clamp01((1 - gamma) * pj.w + gamma * wi) : pj.w,
    b: pj.b,
  }));
  let fused = 0, split1 = 0, split2 = particles.length;
  if (GP === 1) {
    for (const pj of particles) { pj.x += p.sx; pj.y += p.sy; }
    const split = splitDomain(particles, p.theta, p.sx, p.sy);
    split1 = split.V1.length; split2 = split.V2.length;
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
        let maxId = 0;
        for (const q of particles) maxId = Math.max(maxId, q.id);
        particles.push({
          id: maxId + 1,
          x: base.x + Math.cos(ang) * rad,
          y: base.y + Math.sin(ang) * rad,
          w: clamp01(base.w * (0.85 + nextRandom(seedRef) * 0.3)),
          b: base.b,
        });
      }
    }
  }
  const bits = logicalBits(particles);
  return {
    particles, Vo: clamp(Vo, 0, Number.MAX_SAFE_INTEGER), step: state.step + 1, seed: seedRef.seed >>> 0,
    diag: { Ds, Dp, VoStar, GP, sampleIndex: i, ri, K, gamma, ...bits, fused, split1, split2, N: particles.length },
  };
}
function partBit(type: ShapePart['type']): DdpdmBit {
  return type === 'sphere' || type === 'icosphere' || type === 'capsule' ? 0 : 1;
}
function fuseShapeParts(a: ShapePart, b: ShapePart, wa: number, wb: number): ShapePart {
  const sum = wa + wb || 1;
  const t = wa / sum;
  return {
    type: wa >= wb ? a.type : b.type,
    position: [
      a.position[0] * t + b.position[0] * (1 - t),
      a.position[1] * t + b.position[1] * (1 - t),
      a.position[2] * t + b.position[2] * (1 - t),
    ],
    scale: [
      Math.max(a.scale[0], b.scale[0]),
      Math.max(a.scale[1], b.scale[1]),
      Math.max(a.scale[2], b.scale[2]),
    ],
    color: [
      clamp01(a.color[0] * t + b.color[0] * (1 - t)),
      clamp01(a.color[1] * t + b.color[1] * (1 - t)),
      clamp01(a.color[2] * t + b.color[2] * (1 - t)),
    ],
    presence: clamp01((wa + wb) / 2),
  };
}
export function refineShapeSpec(spec: ShapeSpec, options: DdpdmRefineOptions = {}): DdpdmRefineResult {
  const steps = Math.max(0, Math.min(256, Math.floor(options.steps ?? 8)));
  const N0 = spec.parts.length;
  const emptyDiag: DdpdmRefineDiagnostics = {
    steps: 0, N0, N1: N0, fused: 0, split: 0,
    Vo: DDPDM_C0, K: 0, gamma: 0, GP: 0, B_OR: 0, B_AND: 1, surfaceParticles: 0,
  };
  if (!options.enabled || options.partDomain === false || N0 === 0) {
    return { spec: { ...spec, parts: spec.parts.map((p) => ({ ...p })) }, diagnostics: emptyDiag };
  }
  const rawParams: DdpdmParams = {
    ...DEFAULT_PART_DOMAIN_PARAMS,
    ...options.params,
    fusePerStep: 0,                          
    respawn: false,
  };
  const p = normalizeParams(rawParams);
  let state = createDdpdmState(
    spec.parts.map((part, i) => ({
      id: i,
      x: part.position[0],
      y: part.position[2],
      w: clamp01(part.presence ?? 1),
      b: partBit(part.type),
    })),
    rawParams
  );
  for (let s = 0; s < steps; s++) state = stepDdpdm(state, rawParams);
  let particles = state.particles.slice();
  let parts = spec.parts.map((part) => ({ ...part, position: [...part.position] as ShapePart['position'], scale: [...part.scale] as ShapePart['position'], color: [...part.color] as ShapePart['position'] }));
  for (let i = 0; i < parts.length && i < particles.length; i++) {
    parts[i].position[0] = particles[i].x;
    parts[i].position[2] = particles[i].y;
  }
  let fused = 0;
  const maxParts = Math.max(1, Math.floor(options.maxParts ?? 6));
  const maxFuse = Math.max(0, parts.length - 1);
  for (let f = 0; f < maxFuse && parts.length > 1; f++) {
    let bestI = -1, bestJ = -1, bestD = Infinity;
    for (let a = 0; a < particles.length; a++) {
      for (let b = a + 1; b < particles.length; b++) {
        const d = Math.hypot(particles[a].x - particles[b].x, particles[a].y - particles[b].y);
        if (d < bestD) { bestD = d; bestI = a; bestJ = b; }
      }
    }
    if (bestI < 0 || bestD > p.fuseRadius) break;
    const mergedParticle = fuseParticles(particles[bestI], particles[bestJ]);
    const mergedPart = fuseShapeParts(parts[bestI], parts[bestJ], particles[bestI].w, particles[bestJ].w);
    parts = parts.filter((_, idx) => idx !== bestI && idx !== bestJ);
    parts.push(mergedPart);
    particles = particles.filter((_, idx) => idx !== bestI && idx !== bestJ);
    particles.push(mergedParticle);
    fused++;
  }
  let split = 0;
  const splitResult = splitDomain(particles, p.theta, p.sx, p.sy);
  const threshold = options.splitThreshold ?? 0.6;
  const offset = options.splitOffset ?? 0.42;
  const additions: Array<{ part: ShapePart; particle: DdpdmParticle }> = [];
  for (const idx of splitResult.V2) {
    if (parts.length + additions.length >= maxParts) break;
    if (particles[idx].w < threshold) continue;
    const src = parts[idx];
    if (!src) continue;
    const d = splitResult.d[idx] >= 0 ? 1 : -1;
    additions.push({
      part: {
        type: src.type === 'sphere' ? 'icosphere' : src.type,
        position: [src.position[0] + d * offset, src.position[1] + (d > 0 ? offset * 0.5 : -offset * 0.5), src.position[2]],
        scale: [src.scale[0] * 0.55, src.scale[1] * 0.55, src.scale[2] * 0.55],
        color: [clamp01(src.color[0] * 0.85 + 0.12), clamp01(src.color[1] * 0.85 + 0.06), clamp01(src.color[2] * 0.85 + 0.02)],
        presence: clamp01(particles[idx].w * 0.8),
      },
      particle: {
        id: Math.max(...particles.map((q) => q.id), 0) + additions.length + 1,
        x: particles[idx].x + d * offset,
        y: particles[idx].y,
        w: clamp01(particles[idx].w * 0.8),
        b: 0,
      },
    });
    split++;
  }
  for (const add of additions) { parts.push(add.part); particles.push(add.particle); }
  parts.sort((a, b) => (b.presence ?? 0) - (a.presence ?? 0));
  const finalParts = parts.slice(0, maxParts).map((part) => ({
    ...part,
    presence: clamp01(part.presence ?? 1),
  }));
  const bits = logicalBits(particles);
  return {
    spec: { ...spec, parts: finalParts },
    diagnostics: {
      steps, N0, N1: finalParts.length, fused, split,
      Vo: state.Vo, K: state.diag.K, gamma: state.diag.gamma, GP: state.diag.GP,
      B_OR: bits.B_OR, B_AND: bits.B_AND,
      surfaceParticles: 0,
      split1: splitResult.V1.length,
      split2: splitResult.V2.length,
    },
  };
}
function surfaceDirection(type: ShapePart['type'], dir: [number, number, number]): [number, number, number] {
  const [dx, dy, dz] = dir;
  if (type === 'box' || type === 'pyramid' || type === 'wedge') {
    const m = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) || 1;
    return [dx / m, dy / m, dz / m];
  }
  if (type === 'cylinder' || type === 'cone') {
    const m = Math.hypot(dx, dz) || 1;
    return [dx / m, dy * 0.9, dz / m];
  }
  return [dx, dy, dz];
}
function octahedron(
  center: [number, number, number], radius: number, color: [number, number, number],
  pos: number[], nor: number[], col: number[], idx: number[]
): void {
  const base = pos.length / 3;
  const verts: Array<[number, number, number]> = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ];
  for (const v of verts) {
    pos.push(center[0] + v[0] * radius, center[1] + v[1] * radius, center[2] + v[2] * radius);
    nor.push(v[0], v[1], v[2]);
    col.push(color[0], color[1], color[2]);
  }
  const faces = [
    [4, 0, 2], [4, 2, 1], [4, 1, 3], [4, 3, 0],
    [5, 2, 0], [5, 1, 2], [5, 3, 1], [5, 0, 3],
  ];
  for (const [a, b, c] of faces) idx.push(base + a, base + b, base + c);
}
export function surfaceDetailMesh(spec: ShapeSpec, options: DdpdmRefineOptions = {}): MeshData {
  const empty: MeshData = {
    positions: new Float32Array(0), normals: new Float32Array(0),
    indices: new Uint32Array(0), colors: new Float32Array(0),
  };
  if (!options.enabled || options.surfaceField === false || spec.parts.length === 0) return empty;
  const steps = Math.max(0, Math.min(256, Math.floor(options.steps ?? 8)));
  const density = Math.max(4, Math.min(512, Math.floor(options.detailDensity ?? 48)));
  const detailSize = clamp(options.detailSize ?? 0.085, 0.001, 0.5);
  const amplitude = clamp(options.amplitude ?? 0.35, 0, 2);
  const maxParticles = Math.max(16, density * spec.parts.length + 16);
  const rawParams: DdpdmParams = {
    ...DEFAULT_SURFACE_PARAMS,
    ...options.params,
    maxParticles,
    fusePerStep: 0,
    respawn: false,
  };
  const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
  for (let partIndex = 0; partIndex < spec.parts.length; partIndex++) {
    const part = spec.parts[partIndex];
    const initial = Array.from({ length: density }, (_, i) => {
      const u = ((i * 0.61803398875 + partIndex * 0.137) % 1 + 1) % 1;
      const v = ((i * 0.38196601125 + partIndex * 0.271) % 1 + 1) % 1;
      const w = 0.25 + 0.65 * ((((i + 1) * 2654435761) >>> 0) / 4294967296);
      return { id: i, x: u, y: v, w: clamp01(w), b: (i % 4 === 0 ? 1 : 0) as DdpdmBit };
    });
    const params: DdpdmParams = {
      ...rawParams,
      seed: ((rawParams.seed ?? 0) + partIndex * 7919) >>> 0,
    };
    let state = createDdpdmState(initial, params);
    for (let s = 0; s < steps; s++) state = stepDdpdm(state, params);
    for (const particle of state.particles) {
      const u = ((particle.x % 1) + 1) % 1;
      const v = clamp01(particle.y % 1);
      const theta = u * Math.PI * 2;
      const phi = v * Math.PI;
      const dir: [number, number, number] = [
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta),
      ];
      const projected = surfaceDirection(part.type, dir);
      const radial = 1 + (particle.w - 0.5) * amplitude;
      const center: [number, number, number] = [
        part.position[0] + projected[0] * part.scale[0] * radial,
        part.position[1] + projected[1] * part.scale[1] * radial,
        part.position[2] + projected[2] * part.scale[2] * radial,
      ];
      const minScale = Math.min(...part.scale);
      const radius = detailSize * minScale * (0.35 + 0.85 * particle.w);
      const tint: [number, number, number] = particle.b === 1
        ? [1.08, 1.02, 0.92]
        : [0.88, 0.96, 1.06];
      const color: [number, number, number] = [
        clamp01(part.color[0] * tint[0]),
        clamp01(part.color[1] * tint[1]),
        clamp01(part.color[2] * tint[2]),
      ];
      octahedron(center, radius, color, pos, nor, col, idx);
    }
  }
  return {
    positions: Float32Array.from(pos), normals: Float32Array.from(nor),
    indices: Uint32Array.from(idx), colors: Float32Array.from(col),
  };
}
export function refineGeometry(spec: ShapeSpec, options: DdpdmRefineOptions = {}): {
  spec: ShapeSpec;
  diagnostics: DdpdmRefineDiagnostics;
  surface: MeshData;
} {
  const refined = refineShapeSpec(spec, options);
  const surface = surfaceDetailMesh(refined.spec, options);
  const count = surface.positions.length / 3 / 6;
  return {
    spec: refined.spec,
    diagnostics: { ...refined.diagnostics, surfaceParticles: count },
    surface,
  };
}
