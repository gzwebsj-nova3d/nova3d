import type { FlowParticle } from '../particle';
import { cloneParticle } from '../particle';
import type { Mat3 } from '../vec';
import { isRotation, mat3apply, vadd, vscale } from '../vec';
import { assertFinite } from '../numeric';
export interface BoneRotation {
  readonly boneId: number;
  readonly rotation: Mat3;
}
export interface SkinBinding {
  readonly skinId: number;
  readonly weights: ReadonlyArray<{ readonly boneId: number; readonly w: number }>;
}
export interface SkeletonBinding {
  readonly bones: readonly BoneRotation[];
  readonly skins: readonly SkinBinding[];
}
const WEIGHT_TOL = 1e-9;
export function validateBinding(
  particles: readonly FlowParticle[],
  binding: SkeletonBinding
): void {
  const byId = new Map(particles.map((p) => [p.id, p]));
  const boneIds = new Set<number>();
  for (const bone of binding.bones) {
    if (boneIds.has(bone.boneId)) throw new Error(`骨骼 id ${bone.boneId} 重复绑定`);
    boneIds.add(bone.boneId);
    if (!byId.has(bone.boneId)) throw new Error(`骨骼 id ${bone.boneId} 不在论域中`);
    if (!isRotation(bone.rotation)) throw new Error(`骨骼 ${bone.boneId} 的 R_i 不满足 SO(3)`);
  }
  const skinIds = new Set<number>();
  for (const skin of binding.skins) {
    if (skinIds.has(skin.skinId)) throw new Error(`蒙皮 id ${skin.skinId} 重复绑定`);
    skinIds.add(skin.skinId);
    if (boneIds.has(skin.skinId)) throw new Error(`粒子 ${skin.skinId} 同时是骨骼与蒙皮`);
    if (!byId.has(skin.skinId)) throw new Error(`蒙皮 id ${skin.skinId} 不在论域中`);
    if (skin.weights.length === 0) throw new Error(`蒙皮 ${skin.skinId} 权重为空`);
    let sum = 0;
    for (const { boneId, w } of skin.weights) {
      assertFinite(w, `蒙皮 ${skin.skinId} 对骨骼 ${boneId} 的权重`);
      if (w < 0) throw new Error(`蒙皮 ${skin.skinId} 权重不能为负`);
      if (!boneIds.has(boneId)) throw new Error(`蒙皮 ${skin.skinId} 引用未绑定的骨骼 ${boneId}`);
      sum += w;
    }
    if (Math.abs(sum - 1) > WEIGHT_TOL) {
      throw new Error(`蒙皮 ${skin.skinId} 权重和 ${sum} ≠ 1（ℬ 要求 Σw_ij = 1）`);
    }
  }
}
export function skeletonOp(
  particles: readonly FlowParticle[],
  binding: SkeletonBinding
): FlowParticle[] {
  validateBinding(particles, binding);
  const byId = new Map(particles.map((p) => [p.id, p]));
  const boneTarget = new Map<number, FlowParticle>();
  for (const bone of binding.bones) boneTarget.set(bone.boneId, byId.get(bone.boneId)!);
  const moved = new Map<number, FlowParticle>();
  for (const bone of binding.bones) {
    const c = cloneParticle(boneTarget.get(bone.boneId)!);
    c.x = mat3apply(bone.rotation, boneTarget.get(bone.boneId)!.x);
    moved.set(bone.boneId, c);
  }
  for (const skin of binding.skins) {
    const c = cloneParticle(byId.get(skin.skinId)!);
    let acc = vadd([0, 0, 0], vscale([0, 0, 0], 0));
    for (const { boneId, w } of skin.weights) {
      acc = vadd(acc, vscale(moved.get(boneId)!.x, w));
    }
    c.x = acc;
    moved.set(skin.skinId, c);
  }
  return particles.map((p) => moved.get(p.id) ?? cloneParticle(p));
}
