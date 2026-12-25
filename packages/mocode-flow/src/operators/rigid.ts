import type { FlowParticle } from '../particle';
import { cloneParticle } from '../particle';
import type { Mat3, Vec3 } from '../vec';
import { isRotation, mat3apply, vadd, vscale } from '../vec';
import { assertFinite } from '../numeric';
import type { ParticleOp } from './compose';
export function translateOp(delta: Vec3): ParticleOp {
  for (const [i, value] of delta.entries()) assertFinite(value, `平移分量 Δr[${i}]`);
  return (input: readonly FlowParticle[]) =>
    input.map((p) => {
      const c = cloneParticle(p);
      c.x = vadd(p.x, delta);
      return c;
    });
}
export function rotateOp(rotation: Mat3): ParticleOp {
  if (!isRotation(rotation)) {
    throw new Error('ℛ_R 要求旋转矩阵满足 RᵀR = I 且 det(R) = 1');
  }
  return (input: readonly FlowParticle[]) =>
    input.map((p) => {
      const c = cloneParticle(p);
      c.x = mat3apply(rotation, p.x);
      return c;
    });
}
export function scaleOp(s: number): ParticleOp {
  assertFinite(s, '缩放系数 s');
  if (s <= 0) throw new Error(`K_s 要求 s > 0，实际 ${s}`);
  return (input: readonly FlowParticle[]) =>
    input.map((p) => {
      const c = cloneParticle(p);
      c.x = vscale(p.x, s);
      return c;
    });
}
