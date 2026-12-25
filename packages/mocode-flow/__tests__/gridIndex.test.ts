import { describe, expect, it } from 'vitest';
import { createParticle, type FlowParticle } from '../src/particle';
import { collisionPairs, neighborhoodPairs } from '../src/operators/query';
import { gridCollisionPairs, gridNeighborhoodPairs } from '../src/operators/gridIndex';
import { createRandom } from '../src/train/random';
import type { Vec3 } from '../src/vec';
function scattered(count: number, seed: number): FlowParticle[] {
  const random = createRandom(seed);
  const out: FlowParticle[] = [];
  for (let i = 0; i < count; i++) {
    out.push(
      createParticle({
        id: i,
        tags: ['p'],
        x: [random.range(-3, 3), random.range(-3, 3), random.range(-3, 3)] as Vec3
      })
    );
  }
  return out;
}
describe('均匀网格索引等价性（论文2 复杂度优化）', () => {
  it('gridNeighborhoodPairs 与暴力邻域逐对一致', () => {
    const particles = scattered(80, 42);
    for (const r0Sq of [0.05, 0.3, 1.0, 2.5]) {
      const brute = neighborhoodPairs(particles, r0Sq);
      const grid = gridNeighborhoodPairs(particles, r0Sq);
      expect(grid).toEqual(brute);
    }
  });
  it('gridCollisionPairs 与暴力碰撞逐对一致', () => {
    const a = scattered(40, 7);
    const b = scattered(50, 9);
    for (const epsSq of [0.02, 0.2, 1.0]) {
      expect(gridCollisionPairs(a, b, epsSq)).toEqual(collisionPairs(a, b, epsSq));
    }
  });
});
