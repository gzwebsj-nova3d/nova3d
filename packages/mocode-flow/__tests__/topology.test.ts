import { describe, expect, it } from 'vitest';
import { createDomain } from '../src/domain';
import { createParticle, type FlowParticle } from '../src/particle';
import { DEFAULT_THRESHOLDS } from '../src/params';
import { applyTopology } from '../src/operators/topology';
function pool(count: number): FlowParticle[] {
  return Array.from({ length: count }, (_, i) =>
    createParticle({ id: 900_000 + i, tags: ['pool'], x: [0, 0, 0], weight: 0.5 })
  );
}
describe('拓扑演算三算子（论文1 §7）', () => {
  it('消除：权重过低的粒子连同边与面被移除', () => {
    const domain = createDomain(
      [
        createParticle({ id: 1, x: [0, 0, 0], weight: 0.01 }),
        createParticle({ id: 2, x: [0.5, 0, 0] }),
        createParticle({ id: 3, x: [0.5, 0.5, 0] }),
        createParticle({ id: 4, x: [0, 0.5, 0] })
      ],
      [{ a: 1, b: 2 }]
    );
    const { faces, report } = applyTopology(domain, [[1, 2, 3, 4]], new Map(), pool(2), DEFAULT_THRESHOLDS);
    expect(report.removed).toContain(1);
    expect(domain.particles.map((p) => p.id)).not.toContain(1);
    expect(domain.edges.length).toBe(0);
    expect(faces).toEqual([[2, 3, 4]]);
  });
  it('消除：退化（重复顶点）与共线面被移除', () => {
    const domain = createDomain(
      [
        createParticle({ id: 1, x: [0, 0, 0] }),
        createParticle({ id: 2, x: [1, 0, 0] }),
        createParticle({ id: 3, x: [2, 0, 0] })
      ],
      []
    );
    const thresholds = { ...DEFAULT_THRESHOLDS, densityDistSq: 9, mergeDistSq: 0.0001 };
    const { faces, report } = applyTopology(
      domain,
      [
        [1, 2, 1],             
        [1, 2, 3]      
      ],
      new Map(),
      pool(0),
      thresholds
    );
    expect(faces).toEqual([]);
    expect(report.facesAfter).toBe(0);
  });
  it('追加：密度不足的粒子从有限池取新顶点并连边', () => {
    const domain = createDomain([createParticle({ id: 1, x: [0, 0, 0] })], []);
    const { report } = applyTopology(domain, [], new Map(), pool(2), DEFAULT_THRESHOLDS);
    expect(report.added).toEqual([900_000]);
    expect(domain.particles.length).toBe(2);
    expect(domain.edges).toEqual([{ a: 1, b: 900_000 }]);
    expect(domain.particles[1].x[0]).toBeCloseTo(Math.sqrt(DEFAULT_THRESHOLDS.densityDistSq) / 2);
  });
  it('追加：池耗尽后不再追加（有限性公理）', () => {
    const isolated = [1, 2, 3].map((id) => createParticle({ id, x: [id * 10, 0, 0] }));
    const domain = createDomain(isolated, []);
    const { report } = applyTopology(domain, [], new Map(), pool(2), DEFAULT_THRESHOLDS);
    expect(report.added.length).toBe(2);
    expect(domain.particles.length).toBe(5);
  });
  it('重聚合：临近粒子按权重加权重心合并', () => {
    const domain = createDomain(
      [
        createParticle({ id: 1, x: [0, 0, 0], weight: 0.4 }),
        createParticle({ id: 2, x: [0.05, 0, 0], weight: 0.6 })
      ],
      [{ a: 1, b: 2 }]
    );
    const { report } = applyTopology(domain, [], new Map(), pool(0), DEFAULT_THRESHOLDS);
    expect(report.merged).toEqual([{ kept: 2, absorbed: 1 }]);
    expect(domain.particles.length).toBe(1);
    const kept = domain.particles[0];
    expect(kept.x[0]).toBeCloseTo(0.03, 10);
    expect(kept.weight).toBeCloseTo(1);
    expect(domain.edges.length).toBe(0);
  });
  it('重聚合：面片引用被重映射并去重', () => {
    const domain = createDomain(
      [
        createParticle({ id: 1, x: [0, 0, 0], weight: 0.4 }),
        createParticle({ id: 2, x: [0.05, 0, 0], weight: 0.6 }),
        createParticle({ id: 3, x: [0.5, 0.5, 0] }),
        createParticle({ id: 4, x: [0, 0.5, 0] })
      ],
      []
    );
    const { faces } = applyTopology(domain, [[1, 3, 4]], new Map(), pool(0), DEFAULT_THRESHOLDS);
    expect(faces).toEqual([[2, 3, 4]]);
  });
});
