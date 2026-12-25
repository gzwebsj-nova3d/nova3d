import { describe, expect, it } from 'vitest';
import { calcE, calcK, calcQint } from '../src/field/equations';
import { DEFAULT_PARAMS } from '../src/params';
describe('论文1 核心方程（逐字对应）', () => {
  it('E = (λ₁ + λ₂^(α·t^b/√(∇(K+T)+ε)))²', () => {
    expect(calcE(1, DEFAULT_PARAMS)).toBeCloseTo(1, 6);
    expect(calcE(0, DEFAULT_PARAMS)).toBeCloseTo(0.16, 6);
    expect(calcE(0.25, DEFAULT_PARAMS)).toBeCloseTo((0.4 + 0.36) ** 2, 6);
  });
  it('E 始终落在 [0,1]（clamp01 数值约束）', () => {
    for (const grad of [0, 0.05, 0.5, 1]) {
      const E = calcE(grad, DEFAULT_PARAMS);
      expect(E).toBeGreaterThanOrEqual(0);
      expect(E).toBeLessThanOrEqual(1);
    }
  });
  it('K = √(∇(K+T)+ε)/λ₁', () => {
    expect(calcK(0.04, DEFAULT_PARAMS.lambda1)).toBeCloseTo(0.5, 6);
    expect(calcK(0.81, DEFAULT_PARAMS.lambda1)).toBe(1);
    expect(calcK(0, DEFAULT_PARAMS.lambda1)).toBeCloseTo(Math.sqrt(1e-9) / 0.4, 10);
  });
  it('Q_int = √(Avg(g)+ε)/√(Avg(V)+ε)·E', () => {
    expect(calcQint(0.25, 0.04, 0.16)).toBeCloseTo(0.4, 6);
    expect(calcQint(1, 0.01, 1)).toBe(1);
    expect(calcQint(-1, 0.04, 0.5)).toBe(0);
  });
  it('拒绝非有限输入', () => {
    expect(() => calcE(Number.NaN, DEFAULT_PARAMS)).toThrow();
    expect(() => calcK(Number.POSITIVE_INFINITY, 0.4)).toThrow();
  });
});
