import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PACKAGE,
  FlowInferenceEngine,
  parsePackage,
  serializePackage
} from '../src/infer/engine';
describe('独立推理引擎', () => {
  it('参数包序列化往返一致，非法包被拒绝', () => {
    const json = serializePackage(DEFAULT_PACKAGE);
    expect(parsePackage(json)).toEqual(DEFAULT_PACKAGE);
    expect(() => parsePackage('{bad json')).toThrow();
    expect(() => parsePackage(JSON.stringify({ ...DEFAULT_PACKAGE, params: { ...DEFAULT_PACKAGE.params, beta: 2 } }))).toThrow();
    expect(() => parsePackage(JSON.stringify({ ...DEFAULT_PACKAGE, gate: 3 }))).toThrow();
  });
  it('确定性回放：两次运行逐字节一致', () => {
    const a = new FlowInferenceEngine().run(20);
    const b = new FlowInferenceEngine().run(20);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('reset 后轨迹与首轮一致', () => {
    const engine = new FlowInferenceEngine();
    const first = engine.run(10);
    engine.reset();
    const second = engine.run(10);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });
  it('接近—接触：门控间歇后建立接触，法向指向立方体一侧', () => {
    const engine = new FlowInferenceEngine();
    const results = engine.run(60);
    const contacted = results.filter((r) => r.contact.count > 0);
    expect(contacted.length).toBeGreaterThan(0);
    expect(results.some((r) => !r.moved)).toBe(true);
    const normal = contacted[0].contact.normal!;
    expect(normal[0]).toBeLessThan(-0.5);
  });
  it('快照—回滚：恢复后继续演算与不回滚完全一致（论文2 标识不变 → 可追溯）', () => {
    const engine = new FlowInferenceEngine();
    engine.run(5);
    const snapshot = engine.snapshot();
    const forward = engine.run(5);
    engine.restore(snapshot);
    const replay = engine.run(5);
    expect(JSON.stringify(replay)).toBe(JSON.stringify(forward));
  });
  it('每步 F = Q ∈ [0,1]，trace 全有限', () => {
    const results = new FlowInferenceEngine().run(15);
    for (const r of results) {
      expect(r.trace.F).toBe(r.trace.q);
      expect(r.trace.F).toBeGreaterThanOrEqual(0);
      expect(r.trace.F).toBeLessThanOrEqual(1);
      expect(Number.isFinite(r.trace.avgE)).toBe(true);
      expect(Number.isFinite(r.trace.avgGrad)).toBe(true);
    }
  });
  it('论域始终有限且 id 唯一（公理1/2）', () => {
    const engine = new FlowInferenceEngine();
    engine.run(40);
    const ids = new Set(engine.domain.particles.map((p) => p.id));
    expect(ids.size).toBe(engine.domain.particles.length);
    expect(ids.size).toBeLessThanOrEqual(1_000_000);
  });
});
