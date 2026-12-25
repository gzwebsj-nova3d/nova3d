import type { FlowParticle } from '../particle';
import { cloneParticle } from '../particle';
import type { Vec3 } from '../vec';
import { vdot, vnormSq, vsub, vscale } from '../vec';
import { assertFinite } from '../numeric';
import type { ParticleOp } from './compose';
function sortedPair(a: number, b: number): [number, number] {
  return a < b ? [a, b] : [b, a];
}
export function neighborhoodPairs(
  particles: readonly FlowParticle[],
  r0Sq: number
): Array<[number, number]> {
  assertFinite(r0Sq, '邻域阈值 r0');
  if (r0Sq <= 0) throw new Error(`邻域平方阈值 r0 必须为正，实际 ${r0Sq}`);
  const sorted = [...particles].sort((p, q) => p.id - q.id);
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      if (vnormSq(vsub(sorted[i].x, sorted[j].x)) < r0Sq) {
        pairs.push(sortedPair(sorted[i].id, sorted[j].id));
      }
    }
  }
  return pairs;
}
export function neighborhoodOf(
  particles: readonly FlowParticle[],
  center: Vec3,
  centerId: number,
  r0Sq: number
): FlowParticle[] {
  assertFinite(r0Sq, '邻域阈值 r0');
  if (r0Sq <= 0) throw new Error(`邻域平方阈值 r0 必须为正，实际 ${r0Sq}`);
  return particles
    .filter((p) => p.id !== centerId && vnormSq(vsub(p.x, center)) < r0Sq)
    .sort((a, b) => a.id - b.id);
}
export function collisionPairs(
  a: readonly FlowParticle[],
  b: readonly FlowParticle[],
  epsSq: number
): Array<[number, number]> {
  assertFinite(epsSq, '碰撞阈值 ε');
  if (epsSq <= 0) throw new Error(`碰撞平方阈值 ε 必须为正，实际 ${epsSq}`);
  const pairs: Array<[number, number]> = [];
  const sortedA = [...a].sort((p, q) => p.id - q.id);
  const sortedB = [...b].sort((p, q) => p.id - q.id);
  for (const p of sortedA) {
    for (const q of sortedB) {
      if (p.id === q.id) continue;
      if (vnormSq(vsub(p.x, q.x)) < epsSq) pairs.push([p.id, q.id]);
    }
  }
  return pairs;
}
export function projectPlaneOp(n: Vec3, b: number): ParticleOp {
  const nn = vdot(n, n);
  if (!(nn > 0)) throw new Error('Π_π 要求平面法向量非零');
  assertFinite(b, '平面常数 b');
  return (input: readonly FlowParticle[]) =>
    input.map((p) => {
      const c = cloneParticle(p);
      const factor = (vdot(n, p.x) - b) / nn;
      c.x = vsub(p.x, vscale(n, factor));
      return c;
    });
}
