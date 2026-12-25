import { describe, it, expect } from 'vitest';
import { KAUPropagator } from '../src/operators/KAU';
describe('KAUPropagator', () => {
  it('命中时深度不变', () => {
    const kau = new KAUPropagator();
    for (let i = 0; i < 10; i++) kau.propagate(0, { cacheHit: true });
    expect(kau.dFront).toBe(0);
    expect(kau.dBack).toBe(0);
    expect(kau.hitRate).toBe(1);
  });
  it('未命中时前后对称加深', () => {
    const kau = new KAUPropagator({ maxLayers: 8, maxSkew: 3 });
    kau.propagate(1, { cacheHit: false });
    expect(kau.dFront).toBe(kau.dBack);
    expect(kau.dFront).toBe(1);
  });
  it('落盘慢只加前推，随后钳制 skew', () => {
    const kau = new KAUPropagator({ maxLayers: 8, maxSkew: 2 });
    for (let i = 0; i < 2; i++) kau.propagate(1, { cacheHit: false });
    const before = kau.snapshot();
    kau.propagate(1, { cacheHit: true, diskOperation: true, diskSlow: true });
    const after = kau.snapshot();
    expect(after.skew).toBeLessThanOrEqual(2);
    expect(after.diskOps).toBe(before.diskOps + 1);
    expect(after.skewClampCount).toBeGreaterThanOrEqual(before.skewClampCount);
  });
  it('深度钳制在 [0, maxLayers-1]', () => {
    const kau = new KAUPropagator({ maxLayers: 5, maxSkew: 10 });
    for (let i = 0; i < 100; i++) kau.propagate(i % 5, { cacheHit: false });
    const s = kau.snapshot();
    expect(s.dFront).toBeLessThanOrEqual(4);
    expect(s.dBack).toBeLessThanOrEqual(4);
  });
  it('分层命中率独立统计', () => {
    const kau = new KAUPropagator();
    kau.propagate(0, { cacheHit: true });
    kau.propagate(0, { cacheHit: true });
    kau.propagate(1, { cacheHit: false });
    expect(kau.hitRateOf(0)).toBe(1);
    expect(kau.hitRateOf(1)).toBe(0);
    expect(kau.hitRateOfLayers([0, 1])).toBeCloseTo(2 / 3);
  });
  it('耗时估计按命中/未命中/落盘递增', () => {
    const kau = new KAUPropagator();
    const hit = kau.propagate(0, { cacheHit: true }).estimatedTime;
    const miss = kau.propagate(1, { cacheHit: false }).estimatedTime;
    const disk = kau.propagate(2, { cacheHit: true, diskOperation: true }).estimatedTime;
    expect(hit).toBeLessThan(miss);
    expect(miss).toBeLessThan(disk);
  });
  it('非法参数抛错', () => {
    expect(() => new KAUPropagator({ maxLayers: 0 })).toThrow(RangeError);
    expect(() => new KAUPropagator({ maxSkew: -1 })).toThrow(RangeError);
    const kau = new KAUPropagator();
    expect(() => kau.propagate(99)).toThrow(RangeError);
    expect(() => kau.propagate(0, { diskSlow: true })).toThrow();
  });
  it('快照可恢复', () => {
    const kau = new KAUPropagator();
    kau.propagate(0, { cacheHit: false });
    kau.propagate(1, { cacheHit: false });
    const snapshot = kau.snapshot();
    const restored = KAUPropagator.restore(snapshot);
    expect(restored.dFront).toBe(snapshot.dFront);
    expect(restored.dBack).toBe(snapshot.dBack);
  });
  it('无数据时命中率为 0', () => {
    const kau = new KAUPropagator();
    expect(kau.hitRateOfLayers([0, 1, 2])).toBe(0);
  });
});
