import { describe, it, expect } from 'vitest';
import { TieredCache } from '../src/cache/TieredCache';
describe('TieredCache', () => {
  it('命中与未命中统计', () => {
    const cache = new TieredCache<string, number>();
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
    expect(cache.get('missing')).toBeUndefined();
    const stats = cache.stats();
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
    expect(stats.hitRate).toBe(0.5);
  });
  it('getOrCompute 只计算一次', () => {
    const cache = new TieredCache<string, number>();
    let calls = 0;
    const compute = () => { calls++; return 42; };
    expect(cache.getOrCompute('x', compute)).toBe(42);
    expect(cache.getOrCompute('x', compute)).toBe(42);
    expect(calls).toBe(1);
  });
  it('TTL 过期后失效', () => {
    let now = 1000;
    const cache = new TieredCache<string, number>({ now: () => now, ttlMs: 100 });
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
    now += 101;
    expect(cache.get('a')).toBeUndefined();
    expect(cache.stats().expirations).toBe(1);
  });
  it('条目数超限时淘汰最冷条目', () => {
    const cache = new TieredCache<string, number>({ maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.get('a');                  
    cache.set('c', 3);                
    expect(cache.has('a')).toBe(true);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('c')).toBe(true);
    expect(cache.stats().evictions).toBeGreaterThan(0);
  });
  it('promote 提升抗性', () => {
    const cache = new TieredCache<string, number>({ maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.promote('b', 5);
    cache.set('c', 3);
    expect(cache.has('b')).toBe(true);
    expect(cache.has('a')).toBe(false);
  });
  it('按大小限制淘汰', () => {
    const cache = new TieredCache<string, string>({
      maxEntries: 10,
      maxSize: 5,
      sizeOf: (v) => (v as string).length
    });
    cache.set('a', '123');
    cache.set('b', '456');
    cache.set('c', '789');
    expect(cache.totalSize).toBeLessThanOrEqual(5);
    expect(cache.size).toBeLessThan(3);
  });
  it('clear 与 delete', () => {
    const cache = new TieredCache<string, number>();
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.delete('a')).toBe(true);
    expect(cache.delete('a')).toBe(false);
    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.totalSize).toBe(0);
  });
});
