import type { Vec3 } from './vec';
import { assertFinite, clamp01 } from './numeric';
export interface FlowParticle {
  readonly id: number;
  readonly tags: readonly string[];
  x: Vec3;
  v: Vec3;
  active: boolean;
  weight: number;
  binary: 0 | 1;
  k: number;
  t: number;
}
export interface FlowParticleInit {
  id: number;
  tags?: readonly string[];
  x: Vec3;
  v?: Vec3;
  active?: boolean;
  weight?: number;
  binary?: 0 | 1;
  k?: number;
  t?: number;
}
export function createParticle(init: FlowParticleInit): FlowParticle {
  if (!Number.isInteger(init.id) || init.id < 0) {
    throw new Error(`粒子 id 必须是非负整数，实际得到 ${init.id}`);
  }
  for (const [axis, value] of init.x.entries()) {
    assertFinite(value, `粒子 ${init.id} 坐标分量 ${axis}`);
  }
  return {
    id: init.id,
    tags: Object.freeze([...(init.tags ?? [])]),
    x: [...init.x] as Vec3,
    v: [...(init.v ?? [0, 0, 0])] as Vec3,
    active: init.active ?? true,
    weight: clamp01(init.weight ?? 1),
    binary: init.binary ?? 0,
    k: clamp01(init.k ?? 0),
    t: clamp01(init.t ?? 0)
  };
}
export function cloneParticle(p: FlowParticle): FlowParticle {
  return {
    id: p.id,
    tags: p.tags,
    x: [...p.x] as Vec3,
    v: [...p.v] as Vec3,
    active: p.active,
    weight: p.weight,
    binary: p.binary,
    k: p.k,
    t: p.t
  };
}
