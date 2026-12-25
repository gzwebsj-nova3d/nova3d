import { describe, expect, it } from 'vitest';
import { createDomain } from '../src/domain';
import { createParticle } from '../src/particle';
import { DEFAULT_PARAMS, DEFAULT_THRESHOLDS } from '../src/params';
import { createLoopState, loopStep } from '../src/field/loop';
function squareDomain() {
  const particles = [
    createParticle({ id: 0, x: [0, 0, 0], t: 0 }),
    createParticle({ id: 1, x: [0.5, 0, 0], t: 0.3 }),
    createParticle({ id: 2, x: [0.5, 0.5, 0], t: 0.6 }),
    createParticle({ id: 3, x: [0, 0.5, 0], t: 0.9 })
  ];
  return createDomain(particles, []);
}
describe('闭环演算（论文1 §9）', () => {
  it('每步输出有限的 E/K/Q/F 且场量落在 [0,1]', () => {
    const domain = squareDomain();
    let state = createLoopState();
    let faces = [[0, 1, 2, 3]];
    for (let i = 0; i < 5; i++) {
      const r = loopStep(
        { domain, faces, pool: [], params: DEFAULT_PARAMS, thresholds: DEFAULT_THRESHOLDS, r0Sq: 1.0 },
        state
      );
      faces = r.faces;
      state = r.state;
      for (const key of ['avgGrad', 'avgE', 'avgK', 'avgG', 'avgV', 'qint', 'q', 'F'] as const) {
        expect(Number.isFinite(r.trace[key])).toBe(true);
      }
      expect(r.trace.F).toBeGreaterThanOrEqual(0);
      expect(r.trace.F).toBeLessThanOrEqual(1);
    }
    expect(state.step).toBe(5);
  });
  it('确定性：同一初始状态两次演算逐字段一致', () => {
    const runOnce = () => {
      const domain = squareDomain();
      let state = createLoopState();
      let faces = [[0, 1, 2, 3]];
      const traces = [];
      for (let i = 0; i < 4; i++) {
        const r = loopStep(
          { domain, faces, pool: [], params: DEFAULT_PARAMS, thresholds: DEFAULT_THRESHOLDS, r0Sq: 1.0 },
          state
        );
        faces = r.faces;
        state = r.state;
        traces.push(r.trace);
      }
      return JSON.stringify(traces);
    };
    expect(runOnce()).toBe(runOnce());
  });
  it('K 场反哺：粒子 k 被回写为 calcK 值', () => {
    const domain = squareDomain();
    loopStep(
      { domain, faces: [[0, 1, 2, 3]], pool: [], params: DEFAULT_PARAMS, thresholds: DEFAULT_THRESHOLDS, r0Sq: 1.0 },
      createLoopState()
    );
    for (const p of domain.particles) {
      expect(p.k).toBeGreaterThanOrEqual(0);
      expect(p.k).toBeLessThanOrEqual(1);
    }
  });
  it('拒绝非法参数', () => {
    const domain = squareDomain();
    expect(() =>
      loopStep(
        {
          domain,
          faces: [],
          pool: [],
          params: { ...DEFAULT_PARAMS, beta: 1.5 },
          thresholds: DEFAULT_THRESHOLDS,
          r0Sq: 1.0
        },
        createLoopState()
      )
    ).toThrow();
  });
});
