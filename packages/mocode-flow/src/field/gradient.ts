import type { FlowParticle } from '../particle';
import { vnorm, vnormSq, vsub } from '../vec';
import { clamp01 } from '../numeric';
import { SpatialGrid } from '../operators/gridIndex';
export function computeGradients(
  particles: readonly FlowParticle[],
  r0Sq: number
): Map<number, number> {
  const gradients = new Map<number, number>();
  if (particles.length === 0) return gradients;
  const grid = new SpatialGrid(particles, Math.sqrt(r0Sq));
  const sorted = [...particles].sort((a, b) => a.id - b.id);
  for (const p of sorted) {
    const up = p.k + p.t;
    let weighted = 0;
    let weightSum = 0;
    for (const q of grid.candidates(p.x, r0Sq)) {
      if (q.id === p.id) continue;
      const distSq = vnormSq(vsub(q.x, p.x));
      if (distSq >= r0Sq) continue;
      const w = q.weight;
      if (w <= 0) continue;
      const diff = Math.abs(q.k + q.t - up);
      weighted += (w * diff) / (vnorm(vsub(q.x, p.x)) + 1e-9);
      weightSum += w;
    }
    gradients.set(p.id, weightSum > 0 ? clamp01(weighted / weightSum) : 0);
  }
  return gradients;
}
