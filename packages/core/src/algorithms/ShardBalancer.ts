import { hashString } from './DeterministicHash';
export type ShardRole = 'primary' | 'slave';
export type RouteMode = 'direct' | 'feature' | 'drift';
export interface ShardEntity<T = unknown> {
  id: string;
  score: number;
  data: T;
  locked?: boolean;
}
export interface Shard<T = unknown> {
  id: string;
  role: ShardRole;
  entities: ShardEntity<T>[];
  scoreRange: readonly [number, number];
  loadScore: number;
  healthScore: number;
}
export interface BalancerConfig {
  shardCount: number;
  maxPerShard: number;
  loadThreshold: number;
  targetLoad: number;
}
export interface RouteRule {
  opcode: number;
  mode: RouteMode;
  targetShardId?: string;
  targetFeature?: string;
  targetDrift?: string;
  enabled: boolean;
}
export const DEFAULT_BALANCER_CONFIG: BalancerConfig = {
  shardCount: 3,
  maxPerShard: 30,
  loadThreshold: 80,
  targetLoad: 60
};
export class ShardBalancer<T = unknown> {
  private _shards: Shard<T>[] = [];
  private _entities: ShardEntity<T>[] = [];
  private readonly _routes: RouteRule[] = [];
  private readonly _config: BalancerConfig;
  private readonly _hash: (id: string) => number;
  constructor(config: Partial<BalancerConfig> = {}, hashFn: (id: string) => number = hashString) {
    this._config = { ...DEFAULT_BALANCER_CONFIG, ...config };
    this._config.shardCount = Math.max(1, Math.floor(this._config.shardCount));
    this._hash = hashFn;
  }
  get config(): Readonly<BalancerConfig> {
    return this._config;
  }
  get shards(): readonly Shard<T>[] {
    return this._shards;
  }
  get entityCount(): number {
    return this._entities.length;
  }
  featureOf(entity: ShardEntity<T>): string {
    const a = this._hash(entity.id) >>> 0;
    const b = this._hash(`${entity.id}:${entity.score}`) >>> 0;
    return a.toString(16).toUpperCase().padStart(8, '0') + b.toString(16).toUpperCase().padStart(8, '0');
  }
  driftOf(entity: ShardEntity<T>, shard: Shard<T>, timestamp = 0): string {
    const h = hashString(
      `${this.featureOf(entity)}|${shard.id}|${timestamp}`,
      0x1a2b3c4d
    );
    return h.toString(16).toUpperCase().padStart(8, '0');
  }
  build(entities: readonly ShardEntity<T>[]): Shard<T>[] {
    this._entities = [...entities];
    const sorted = [...entities].sort((a, b) => a.score - b.score);
    this._shards = Array.from({ length: this._config.shardCount }, (_, i) => ({
      id: `CHANNEL-${i + 1}`,
      role: i === 0 ? ('primary' as const) : ('slave' as const),
      entities: [],
      scoreRange: [Infinity, -Infinity],
      loadScore: 0,
      healthScore: 100
    }));
    if (sorted.length === 0) return this._shards;
    const chunk = Math.ceil(sorted.length / this._config.shardCount);
    for (let i = 0; i < sorted.length; i++) {
      const index = Math.min(Math.floor(i / chunk), this._shards.length - 1);
      const shard = this._shards[index];
      shard.entities.push(sorted[i]);
      const lo = Math.min(shard.scoreRange[0], sorted[i].score);
      const hi = Math.max(shard.scoreRange[1], sorted[i].score);
      shard.scoreRange = [lo, hi];
    }
    this._refreshLoad();
    return this._shards;
  }
  autoBalance(): number {
    this._refreshLoad();
    let moved = 0;
    for (const shard of this._shards) {
      if (shard.loadScore <= this._config.loadThreshold) continue;
      const recipient = this._shards.find(
        (s) => s.role === 'slave' && s !== shard && s.loadScore < this._config.targetLoad
      );
      if (!recipient) continue;
      const index = shard.entities.findIndex((e) => !e.locked);
      if (index < 0) continue;
      const [entity] = shard.entities.splice(index, 1);
      recipient.entities.push(entity);
      moved++;
      this._refreshRanges(shard);
      this._refreshRanges(recipient);
    }
    if (moved > 0) this._refreshLoad();
    return moved;
  }
  registerRoutes(routes: readonly RouteRule[]): this {
    this._routes.length = 0;
    for (const rule of routes) this._routes.push({ ...rule });
    return this;
  }
  route(opcode: number, entity?: ShardEntity<T>): Shard<T> | null {
    const rule = this._routes.find((r) => r.opcode === opcode && r.enabled);
    if (!rule) return null;
    if (rule.mode === 'direct') {
      return rule.targetShardId
        ? this._shards.find((s) => s.id === rule.targetShardId) ?? null
        : null;
    }
    if (!entity) return null;
    if (rule.mode === 'feature' && rule.targetFeature) {
      const shard = this._shards.find((s) =>
        s.entities.some((e) => this.featureOf(e) === rule.targetFeature)
      );
      return shard ?? null;
    }
    if (rule.mode === 'drift' && rule.targetDrift) {
      const shard = this._shards.find((s) =>
        s.entities.some((e) => this.driftOf(e, s) === rule.targetDrift)
      );
      return shard ?? null;
    }
    return null;
  }
  stats(): { total: number; shards: number; maxLoad: number; minLoad: number; locked: number } {
    if (this._shards.length === 0) {
      return { total: 0, shards: 0, maxLoad: 0, minLoad: 0, locked: 0 };
    }
    const loads = this._shards.map((s) => s.loadScore);
    return {
      total: this._entities.length,
      shards: this._shards.length,
      maxLoad: Math.max(...loads),
      minLoad: Math.min(...loads),
      locked: this._entities.filter((e) => e.locked).length
    };
  }
  private _refreshLoad(): void {
    const cap = Math.max(1, this._config.maxPerShard);
    for (const shard of this._shards) {
      shard.loadScore = Math.min(100, (shard.entities.length / cap) * 100);
      this._refreshRanges(shard);
    }
  }
  private _refreshRanges(shard: Shard<T>): void {
    if (shard.entities.length === 0) {
      shard.scoreRange = [Infinity, -Infinity];
      return;
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (const entity of shard.entities) {
      if (entity.score < lo) lo = entity.score;
      if (entity.score > hi) hi = entity.score;
    }
    shard.scoreRange = [lo, hi];
  }
}
