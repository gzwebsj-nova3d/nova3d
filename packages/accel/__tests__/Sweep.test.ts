import { describe, it, expect } from 'vitest';
import {
  validateSpec,
  expandGrid,
  createStages,
  refinementCandidates,
  shuffled,
  configHash,
  bestOf,
  type SweepConfig
} from '../src/operators/Sweep';
describe('Sweep', () => {
  it('校验并规范化规格', () => {
    const spec = validateSpec({ fixed: { ngl: 40 }, grid: { batch: [64, 128] } });
    expect(spec.fixed.ngl).toBe(40);
    expect(spec.grid.batch).toEqual([64, 128]);
    expect(spec.fixed.batch).toBeUndefined();                 
    expect(spec.samples).toBe(5);
  });
  it('拒绝非法参数', () => {
    expect(() => validateSpec({ fixed: { ngl: 100 } })).toThrow(RangeError);
    expect(() => validateSpec({ grid: { cacheType: ['bad'] } })).toThrow(RangeError);
    expect(() => validateSpec({ grid: { batch: [] } })).toThrow(TypeError);
    expect(() => validateSpec({ grid: { unknown: [1] } as unknown as Partial<Record<keyof SweepConfig, unknown[]>> })).toThrow();
  });
  it('交叉字段校验 ubatch <= batch', () => {
    expect(() => validateSpec({ fixed: { batch: 64, ubatch: 128 } })).toThrow(RangeError);
  });
  it('展开全量网格并去重', () => {
    const configs = expandGrid({ grid: { ngl: [10, 20], cacheType: ['f16'] } });
    expect(configs).toHaveLength(2);
    expect(configs[0].ngl).toBe(10);
    expect(configs[1].ngl).toBe(20);
    const dup = expandGrid({ grid: { ngl: [10, 10] } });
    expect(dup).toHaveLength(1);
  });
  it('两阶段：粗网格 + 延后候选', () => {
    const spec = {
      grid: { ngl: [0, 25, 50, 75, 99], batch: [64, 128, 256], cacheType: ['f16' as const, 'q8_0' as const] }
    };
    const all = expandGrid(spec);
    expect(all.length).toBe(30);
    const { coarse, deferred } = createStages(spec, 8);
    expect(coarse.length).toBeLessThanOrEqual(8);
    expect(coarse.length).toBeGreaterThanOrEqual(3);
    expect(deferred[0].length).toBeGreaterThan(0);
    const hashes = new Set([...coarse, ...deferred[0]].map(configHash));
    expect(hashes.size).toBe(all.length);
  });
  it('小网格不分阶段', () => {
    const { coarse, deferred } = createStages({ grid: { ngl: [10, 20] } });
    expect(coarse).toHaveLength(2);
    expect(deferred).toHaveLength(0);
  });
  it('精修候选围绕最优取邻近值', () => {
    const spec = { grid: { ngl: [10, 20, 30, 40], batch: [64, 128] } };
    const best: SweepConfig = { ...validateSpec({}).fixed, ngl: 20, batch: 128 };
    const candidates = refinementCandidates(spec, best, [], 10);
    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.some((c) => c.ngl === 10 || c.ngl === 30)).toBe(true);
    expect(candidates.every((c) => c.ngl !== 20 || c.batch !== 128)).toBe(true);
  });
  it('排除已测配置', () => {
    const spec = { grid: { ngl: [10, 20, 30] } };
    const best: SweepConfig = { ...validateSpec({}).fixed, ngl: 20 };
    const hash10 = configHash({ ...best, ngl: 10 });
    const candidates = refinementCandidates(spec, best, [hash10], 10);
    expect(candidates.some((c) => c.ngl === 10)).toBe(false);
  });
  it('种子洗牌可复现', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(shuffled(items, 42)).toEqual(shuffled(items, 42));
    expect(shuffled(items, 42)).not.toEqual(items);
  });
  it('评分与最优选择', () => {
    const measurements = [
      { config: validateSpec({}).fixed, decodeTokensPerSecond: 50, ttftSeconds: 2 },
      { config: validateSpec({}).fixed, decodeTokensPerSecond: 60, ttftSeconds: 0.5 }
    ];
    expect(bestOf(measurements)?.decodeTokensPerSecond).toBe(60);
    expect(bestOf([])).toBeNull();
  });
});
