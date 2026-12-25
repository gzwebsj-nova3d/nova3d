import { describe, it, expect } from 'vitest';
import {
  avalanche,
  hashString,
  canonicalStringify,
  stableFeature,
  featureSeed,
  driftCode,
  hashCoords,
  SparseGrid,
  ShardBalancer,
  tagStats,
  textSimilarity,
  tokenize,
  jaccard,
  recommend,
  type ShardEntity,
  type Recommendable,
  type RouteRule
} from '../src/algorithms';
describe('DeterministicHash', () => {
  it('相同字符串得到相同哈希，不同字符串得到不同哈希', () => {
    expect(hashString('hello')).toBe(hashString('hello'));
    expect(hashString('hello')).not.toBe(hashString('world'));
  });
  it('avalanche 返回无符号 32 位整数', () => {
    const v = avalanche(1);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThanOrEqual(0xffffffff);
  });
  it('canonicalStringify 对键顺序不敏感', () => {
    const a = canonicalStringify({ a: 1, b: { c: 2, d: 3 } });
    const b = canonicalStringify({ b: { d: 3, c: 2 }, a: 1 });
    expect(a).toBe(b);
  });
  it('canonicalStringify 能处理数组/Date/Float32Array', () => {
    expect(canonicalStringify([1, '2', null])).toBe('[1,"2",null]');
    expect(canonicalStringify(new Date(1234))).toContain('1234');
    expect(canonicalStringify(new Float32Array([1, 2]))).toBe('[1,2]');
  });
  it('canonicalStringify 遇到循环引用抛错', () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(() => canonicalStringify(cyclic)).toThrow(/循环引用/);
  });
  it('stableFeature 对同内容不同键序对象给出同一指纹', () => {
    const f1 = stableFeature({ x: 1, y: 2 });
    const f2 = stableFeature({ y: 2, x: 1 });
    expect(f1).toBe(f2);
    expect(f1).toMatch(/^FEA:[0-9A-F]{16}$/);
  });
  it('featureSeed 能从特征码还原种子', () => {
    const f = stableFeature('asset');
    const seed = featureSeed(f);
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThanOrEqual(0xffffffff);
  });
  it('driftCode 确定性且对输入敏感', () => {
    const p = { feature: 'FEA:ABCD', shardId: 'CHANNEL-1', position: [1, 2] as const, timestamp: 100 };
    expect(driftCode(p)).toBe(driftCode(p));
    expect(driftCode(p)).toMatch(/^DRIFT:[0-9A-F]{16}$/);
    expect(driftCode(p)).not.toBe(driftCode({ ...p, timestamp: 101 }));
    expect(driftCode(p)).not.toBe(driftCode({ ...p, position: [1, 3] }));
  });
  it('hashCoords 对坐标确定且不同坐标通常不同', () => {
    expect(hashCoords(3, 4)).toBe(hashCoords(3, 4));
    expect(hashCoords(3, 4)).not.toBe(hashCoords(4, 3));
  });
});
describe('SparseGrid', () => {
  it('set/get/has/delete 基本行为', () => {
    const grid = new SparseGrid<string>();
    expect(grid.size).toBe(0);
    grid.set(0, 0, 'a', 10);
    expect(grid.get(0, 0)?.data).toBe('a');
    expect(grid.has(0, 0)).toBe(true);
    expect(grid.delete(0, 0)).toBe(true);
    expect(grid.delete(0, 0)).toBe(false);
    expect(grid.size).toBe(0);
  });
  it('同坐标覆盖会同步更新分值索引（修复原实现覆盖 bug）', () => {
    const grid = new SparseGrid<number>();
    grid.set(0, 0, 1, 10);
    grid.set(0, 0, 2, 20);
    expect(grid.size).toBe(1);
    expect(grid.queryScore(10, 10)).toEqual([]);
    expect(grid.queryScore(20, 20).map((c) => c.data)).toEqual([2]);
  });
  it('同分值的多个单元不会互相覆盖', () => {
    const grid = new SparseGrid<number>();
    grid.set(0, 0, 1, 5);
    grid.set(0, 1, 2, 5);
    grid.set(1, 0, 3, 5);
    expect(grid.queryScore(5, 5)).toHaveLength(3);
  });
  it('queryRange 是闭区间且支持 filter', () => {
    const grid = new SparseGrid<number>();
    grid.set(0, 0, 1);
    grid.set(1, 1, 2);
    grid.set(5, 5, 3);
    expect(grid.queryRange(0, 0, 1, 1)).toHaveLength(2);
    expect(grid.queryRange(0, 0, 5, 5, (c) => c.data > 1)).toHaveLength(2);
  });
  it('queryTag 按标签筛选，setTags 会更新索引', () => {
    const grid = new SparseGrid<string>();
    grid.set(0, 0, 'a', 0, ['enemy']);
    grid.set(0, 1, 'b', 0, ['friendly']);
    expect(grid.queryTag('enemy').map((c) => c.data)).toEqual(['a']);
    grid.setTags(0, 0, ['friendly']);
    expect(grid.queryTag('enemy')).toEqual([]);
    expect(grid.queryTag('friendly').map((c) => c.data)).toEqual(['b', 'a']);
  });
  it('compress/decompress 往返保留数据', () => {
    const grid = new SparseGrid<number>();
    grid.set(0, 2, 10, 1);
    grid.set(3, 5, 20, 2);
    const compressed = grid.compress();
    expect(compressed.bounds).toEqual([3, 5]);
    const restored = SparseGrid.decompress(compressed);
    expect(restored.size).toBe(2);
    expect(restored.get(3, 5)?.data).toBe(20);
    expect(restored.get(3, 5)?.score).toBe(2);
  });
  it('空网格 compress 的 bounds 是 [-1,-1]', () => {
    expect(new SparseGrid<number>().compress().bounds).toEqual([-1, -1]);
  });
  it('sortByScore 按分值升序', () => {
    const grid = new SparseGrid<number>();
    grid.set(0, 0, 1, 30);
    grid.set(0, 1, 2, 10);
    grid.set(0, 2, 3, 20);
    expect(grid.sortByScore().map((c) => c.data)).toEqual([2, 3, 1]);
  });
});
describe('ShardBalancer', () => {
  const makeEntities = (n: number): ShardEntity<number>[] =>
    Array.from({ length: n }, (_, i) => ({ id: `e${i}`, score: i, data: i }));
  it('build 按分数均匀分片，且空输入也生成分片', () => {
    const balancer = new ShardBalancer<number>({ shardCount: 3, maxPerShard: 3 });
    balancer.build(makeEntities(9));
    expect(balancer.shards).toHaveLength(3);
    expect(balancer.shards.reduce((s, sh) => s + sh.entities.length, 0)).toBe(9);
    expect(balancer.shards[0].role).toBe('primary');
    expect(balancer.shards[1].role).toBe('slave');
    expect(balancer.entityCount).toBe(9);
    const empty = new ShardBalancer<number>({ shardCount: 2 });
    empty.build([]);
    expect(empty.shards).toHaveLength(2);
    expect(empty.stats().total).toBe(0);
  });
  it('scoreRange 反映分片内分数范围', () => {
    const balancer = new ShardBalancer<number>({ shardCount: 2, maxPerShard: 3 });
    balancer.build(makeEntities(6));
    for (const shard of balancer.shards) {
      const scores = shard.entities.map((e) => e.score);
      expect(shard.scoreRange[0]).toBe(Math.min(...scores));
      expect(shard.scoreRange[1]).toBe(Math.max(...scores));
    }
  });
  it('featureOf 稳定，driftOf 对同一实体确定', () => {
    const balancer = new ShardBalancer<number>();
    const e = makeEntities(1)[0];
    const shard = { id: 'CHANNEL-1', role: 'primary' as const, entities: [], scoreRange: [0, 0] as const, loadScore: 0, healthScore: 100 };
    expect(balancer.featureOf(e)).toBe(balancer.featureOf(e));
    expect(balancer.driftOf(e, shard, 7)).toBe(balancer.driftOf(e, shard, 7));
    expect(balancer.driftOf(e, shard, 7)).not.toBe(balancer.driftOf(e, shard, 8));
  });
  it('autoBalance 迁移过载分片实体到低负载从分片', () => {
    const balancer = new ShardBalancer<number>({
      shardCount: 2,
      maxPerShard: 2,
      loadThreshold: 80,
      targetLoad: 60
    });
    balancer.build(makeEntities(4));
    expect(balancer.autoBalance()).toBe(0);
    const b2 = new ShardBalancer<number>({ shardCount: 2, maxPerShard: 2, loadThreshold: 80, targetLoad: 60 });
    const entities = makeEntities(6);
    b2.build(entities);
    b2.shards[0].entities.push(...b2.shards[1].entities);
    b2.shards[1].entities = [];
    const before = b2.shards[0].entities.length;
    expect(before).toBe(6);
    const moved = b2.autoBalance();
    expect(moved).toBeGreaterThan(0);
    expect(b2.shards[0].entities.length).toBeLessThan(before);
    expect(b2.shards[1].entities.length).toBeGreaterThan(0);
  });
  it('锁定实体不会被迁移', () => {
    const balancer = new ShardBalancer<number>({ shardCount: 2, maxPerShard: 2, loadThreshold: 50, targetLoad: 30 });
    const entities = makeEntities(4).map((e) => ({ ...e, locked: true }));
    balancer.build(entities);
    const total = balancer.shards.reduce((s, sh) => s + sh.entities.length, 0);
    balancer.autoBalance();
    expect(balancer.shards.reduce((s, sh) => s + sh.entities.length, 0)).toBe(total);
  });
  it('route 按 opcode 匹配规则，direct/feature 模式生效', () => {
    const balancer = new ShardBalancer<number>();
    const entities = makeEntities(3);
    balancer.build(entities);
    const rules: RouteRule[] = [
      { opcode: 1, mode: 'direct', targetShardId: 'CHANNEL-2', enabled: true },
      { opcode: 2, mode: 'feature', targetFeature: balancer.featureOf(entities[0]), enabled: true },
      { opcode: 3, mode: 'direct', targetShardId: 'NOPE', enabled: true }
    ];
    balancer.registerRoutes(rules);
    expect(balancer.route(1)?.id).toBe('CHANNEL-2');
    expect(balancer.route(2, entities[0])?.id).toBe('CHANNEL-1');
    expect(balancer.route(3)).toBeNull();
    expect(balancer.route(99)).toBeNull();
  });
});
describe('Similarity', () => {
  it('tokenize 支持中英文', () => {
    expect(tokenize('Hello world')).toContain('hello');
    expect(tokenize('机器学习')).toEqual(['机', '器', '学', '习']);
  });
  it('jaccard 边界：空集/相同/不相交', () => {
    expect(jaccard([], [])).toBe(1);
    expect(jaccard(['a', 'b'], ['a', 'b'])).toBe(1);
    expect(jaccard(['a'], ['b'])).toBe(0);
    expect(jaccard(['a', 'b'], ['b', 'c'])).toBeCloseTo(1 / 3);
  });
  it('textSimilarity 对中文有区分度（修复原实现中文失效）', () => {
    expect(textSimilarity('机器学习', '机器学习')).toBe(1);
    expect(textSimilarity('机器学习', '深度学习')).toBeGreaterThan(0);
    expect(textSimilarity('机器学习', '天气晴朗')).toBe(0);
  });
  it('recommend 按分数降序、排除自身、遵守 limit/threshold', () => {
    const source: Recommendable = { id: 'a', tags: ['ai', 'ml'], text: '机器学习 神经网络', importance: 0.9 };
    const candidates: Recommendable[] = [
      { id: 'a', tags: ['ai'], text: '机器学习', importance: 0.9 },
      { id: 'b', tags: ['ai', 'ml'], text: '机器学习 神经网络', importance: 0.8 },
      { id: 'c', tags: ['ai'], text: '深度学习', importance: 0.7 },
      { id: 'd', tags: ['cooking'], text: '红烧肉做法', importance: 0.6 }
    ];
    const result = recommend({ source, candidates, threshold: 0.4, limit: 2 });
    expect(result).toHaveLength(2);
    expect(result[0].item.id).toBe('b');
    expect(result.every((r) => r.item.id !== 'a')).toBe(true);
    expect(result[0].score).toBeGreaterThanOrEqual(result[1].score);
  });
  it('tagStats 统计降序并取 top', () => {
    const items: Recommendable[] = [
      { id: '1', tags: ['ai', 'ml'], text: '', importance: 0 },
      { id: '2', tags: ['ai'], text: '', importance: 0 },
      { id: '3', tags: ['web'], text: '', importance: 0 }
    ];
    const stats = tagStats(items, 1);
    expect(stats.counts[0]).toEqual({ tag: 'ai', count: 2 });
    expect(stats.top).toEqual(['ai']);
  });
});
