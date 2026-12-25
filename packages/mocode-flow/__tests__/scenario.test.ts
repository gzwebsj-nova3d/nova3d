import { describe, expect, it } from 'vitest';
import { buildScenario, PAPER_SCENARIO } from '../src/infer/scenario';
import { validateDomain } from '../src/domain';
import { validateBinding } from '../src/operators/skeleton';
describe('接近—接触场景（论文2 §5）', () => {
  const setup = buildScenario(PAPER_SCENARIO);
  it('立方体 6×6×6 = 216 粒子', () => {
    expect(setup.cubeIds.length).toBe(216);
  });
  it('智能体 = 14 骨骼 + 308 体表，且与立方体不相交', () => {
    const bones = setup.domain.particles.filter((p) => p.tags.includes('bone'));
    const skins = setup.domain.particles.filter((p) => p.tags.includes('skin'));
    expect(bones.length).toBe(14);
    expect(skins.length).toBe(308);
    expect(setup.agentIds.length).toBe(322);
    const overlap = new Set(setup.agentIds);
    for (const id of setup.cubeIds) expect(overlap.has(id)).toBe(false);
  });
  it('论域满足有限性与标识唯一（公理1/2）', () => {
    expect(() => validateDomain(setup.domain)).not.toThrow();
    const ids = new Set(setup.domain.particles.map((p) => p.id));
    expect(ids.size).toBe(setup.domain.particles.length);
  });
  it('骨架绑定合法（Σw=1，骨骼/体表不相交）', () => {
    expect(() => validateBinding(setup.domain.particles, setup.binding)).not.toThrow();
  });
  it('六个四边形面片均非退化', () => {
    expect(setup.faces.length).toBe(6);
    for (const face of setup.faces) expect(new Set(face).size).toBe(4);
  });
  it('粒子池预分配且 id 不与论域冲突', () => {
    expect(setup.pool.length).toBe(PAPER_SCENARIO.poolSize);
    const domainIds = new Set(setup.domain.particles.map((p) => p.id));
    for (const p of setup.pool) expect(domainIds.has(p.id)).toBe(false);
  });
});
