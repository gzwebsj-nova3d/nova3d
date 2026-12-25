export interface CacheStatsSnapshot {
  hits: number;
  misses: number;
  diskOps: number;
  hitRate: number;
}
class CacheStats {
  hits = 0;
  misses = 0;
  diskOps = 0;
  get hitRate(): number {
    const total = this.hits + this.misses;
    return total > 0 ? this.hits / total : 0;
  }
  snapshot(): CacheStatsSnapshot {
    return { hits: this.hits, misses: this.misses, diskOps: this.diskOps, hitRate: this.hitRate };
  }
}
export interface KAUOptions {
  maxLayers?: number;
  maxSkew?: number;
  missThreshold?: number;
  cost?: Partial<CostModel>;
}
export interface CostModel {
  hit: number;
  miss: number;
  disk: number;
  depthUnit: number;
}
export interface PropagateOptions {
  targetDepth?: number;
  diskOperation?: boolean;
  cacheHit?: boolean;
  diskSlow?: boolean;
}
export interface PropagateResult {
  hit: boolean;
  direction: 'front' | 'back';
  estimatedTime: number;
  layer: number;
}
export interface KAUStateSnapshot {
  dFront: number;
  dBack: number;
  skew: number;
  skewClampCount: number;
  diskOps: number;
  cache: CacheStatsSnapshot;
  layerStates: Record<number, { direction: 'front' | 'back'; dFront: number; dBack: number }>;
}
const DEFAULT_COST: CostModel = { hit: 0.001, miss: 0.01, disk: 0.1, depthUnit: 4 };
function assertInt(name: string, value: number, min: number): void {
  if (!Number.isInteger(value) || value < min) {
    throw new RangeError(`${name} must be an integer >= ${min}`);
  }
}
export class KAUPropagator {
  readonly maxLayers: number;
  readonly maxSkew: number;
  readonly missThreshold: number;
  readonly cost: CostModel;
  dFront = 0;
  dBack = 0;
  skewClampCount = 0;
  private readonly _cache = new CacheStats();
  private readonly _layerStats = new Map<number, CacheStats>();
  private readonly _layerStates = new Map<number, { direction: 'front' | 'back'; dFront: number; dBack: number }>();
  constructor(options: KAUOptions = {}) {
    this.maxLayers = options.maxLayers ?? 8;
    this.maxSkew = options.maxSkew ?? 3;
    this.missThreshold = options.missThreshold ?? 0.5;
    this.cost = { ...DEFAULT_COST, ...(options.cost ?? {}) };
    assertInt('maxLayers', this.maxLayers, 1);
    assertInt('maxSkew', this.maxSkew, 0);
    if (this.missThreshold < 0 || this.missThreshold > 1) {
      throw new RangeError('missThreshold must be within [0, 1]');
    }
  }
  hitRateOf(layer: number): number {
    return this._layerStats.get(layer)?.hitRate ?? 0;
  }
  hitRateOfLayers(layers: readonly number[]): number {
    let hits = 0;
    let total = 0;
    for (const layer of layers) {
      const stats = this._layerStats.get(layer);
      if (!stats) continue;
      hits += stats.hits;
      total += stats.hits + stats.misses;
    }
    return total > 0 ? hits / total : 0;
  }
  get hitRate(): number {
    return this._cache.hitRate;
  }
  get diskOps(): number {
    return this._cache.diskOps;
  }
  propagate(layer: number, opts: PropagateOptions = {}): PropagateResult {
    if (!Number.isInteger(layer) || layer < 0 || layer >= this.maxLayers) {
      throw new RangeError(`layer must be an integer in [0, ${this.maxLayers - 1}]`);
    }
    const targetDepth = opts.targetDepth ?? Math.min(4, this.maxLayers);
    assertInt('targetDepth', targetDepth, 1);
    const diskOperation = opts.diskOperation ?? false;
    const diskSlow = opts.diskSlow ?? false;
    if (diskSlow && !diskOperation) {
      throw new Error('diskSlow requires diskOperation=true');
    }
    if (opts.cacheHit !== undefined && typeof opts.cacheHit !== 'boolean') {
      throw new TypeError('cacheHit must be a boolean when provided');
    }
    const direction: 'front' | 'back' = layer < targetDepth ? 'front' : 'back';
    const hit = opts.cacheHit ?? (this.hitRateOf(layer) >= this.missThreshold);
    if (hit) this._cache.hits++;
    else this._cache.misses++;
    let layerStats = this._layerStats.get(layer);
    if (!layerStats) {
      layerStats = new CacheStats();
      this._layerStats.set(layer, layerStats);
    }
    if (hit) layerStats.hits++;
    else layerStats.misses++;
    if (!hit && this.hitRateOfLayers([layer]) < this.missThreshold) {
      this.dFront++;
      this.dBack++;
      this.clamp();
    }
    if (diskOperation) this._cache.diskOps++;
    if (diskSlow) {
      this.dFront++;
      this.clamp();
    }
    const unit = this.cost.depthUnit;
    const estimatedTime = diskOperation
      ? this.cost.disk * unit
      : hit
        ? this.cost.hit * unit
        : this.cost.miss * unit;
    this._layerStates.set(layer, { direction, dFront: this.dFront, dBack: this.dBack });
    return { hit, direction, estimatedTime, layer };
  }
  clamp(): void {
    this.dFront = Math.max(0, Math.min(this.maxLayers - 1, this.dFront));
    this.dBack = Math.max(0, Math.min(this.maxLayers - 1, this.dBack));
    if (Math.abs(this.dFront - this.dBack) > this.maxSkew) {
      if (this.dFront > this.dBack) this.dFront = this.dBack + this.maxSkew;
      else this.dBack = this.dFront + this.maxSkew;
      this.skewClampCount++;
    }
  }
  get prefetchDepth(): number {
    return this.dFront;
  }
  get evictDepth(): number {
    return this.dBack;
  }
  snapshot(): KAUStateSnapshot {
    const layerStates: KAUStateSnapshot['layerStates'] = {};
    for (const [layer, state] of this._layerStates) {
      layerStates[layer] = { ...state };
    }
    return {
      dFront: this.dFront,
      dBack: this.dBack,
      skew: Math.abs(this.dFront - this.dBack),
      skewClampCount: this.skewClampCount,
      diskOps: this.diskOps,
      cache: this._cache.snapshot(),
      layerStates
    };
  }
  static restore(snapshot: KAUStateSnapshot, options?: KAUOptions): KAUPropagator {
    const p = new KAUPropagator(options);
    p.dFront = snapshot.dFront;
    p.dBack = snapshot.dBack;
    p.skewClampCount = snapshot.skewClampCount;
    return p;
  }
}
