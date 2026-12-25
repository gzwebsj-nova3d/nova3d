import { describe, expect, it } from 'vitest';
import { clamp01, EPS, mean, safeSqrt } from '../src/numeric';
describe('数值约束（论文1）', () => {
  it('clamp01 将场量约束到 [0,1]', () => {
    expect(clamp01(-3)).toBe(0);
    expect(clamp01(0)).toBe(0);
    expect(clamp01(0.42)).toBe(0.42);
    expect(clamp01(1)).toBe(1);
    expect(clamp01(7)).toBe(1);
  });
  it('clamp01 拒绝非有限值', () => {
    expect(() => clamp01(Number.NaN)).toThrow();
    expect(() => clamp01(Number.POSITIVE_INFINITY)).toThrow();
  });
  it('safeSqrt 对负数返回 0', () => {
    expect(safeSqrt(-1)).toBe(0);
    expect(safeSqrt(0)).toBe(0);
    expect(safeSqrt(4)).toBeCloseTo(2);
  });
  it('mean 与空集约定', () => {
    expect(mean([])).toBe(0);
    expect(mean([1, 2, 3])).toBeCloseTo(2);
    expect(() => mean([1, Number.NaN])).toThrow();
  });
  it('ε = 1e-9', () => {
    expect(EPS).toBe(1e-9);
  });
});
