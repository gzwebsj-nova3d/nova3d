import { describe, expect, it } from 'vitest';
import { dampQ } from '../src/field/damping';
describe('Q 阻尼更新（论文1）', () => {
  it('Q_{t+1} = clamp01(β·Q_int + (1−β)·Q_t)', () => {
    expect(dampQ(0, 1, 0.5)).toBeCloseTo(0.5);
    expect(dampQ(0.2, 0.6, 0.3)).toBeCloseTo(0.3 * 0.6 + 0.7 * 0.2);
  });
  it('恒定 Q_int 下单调收敛到 Q_int', () => {
    let q = 0;
    const target = 0.4;
    for (let i = 0; i < 60; i++) q = dampQ(q, target, 0.2);
    expect(q).toBeCloseTo(target, 5);
  });
  it('β 必须落在 (0,1)', () => {
    expect(() => dampQ(0, 1, 0)).toThrow();
    expect(() => dampQ(0, 1, 1)).toThrow();
  });
  it('输出约束在 [0,1]', () => {
    expect(dampQ(0.9, 0.9, 0.5)).toBeLessThanOrEqual(1);
    expect(dampQ(0, 0, 0.5)).toBe(0);
  });
});
