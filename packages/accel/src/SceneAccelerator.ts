import type { Geometry, GeometryCache } from '@nova3d/core';
import type { SceneSpec } from '@nova3d/engine';
import { KAUPropagator, type KAUStateSnapshot } from './operators/KAU';
import { TieredCache, type TieredCacheStats } from './cache/TieredCache';
export class AcceleratedGeometryCache implements GeometryCache {
  private readonly _cache: TieredCache<string, Geometry>;
  private readonly _kau: KAUPropagator;
  constructor(options: {
    maxEntries?: number;
    kau?: KAUPropagator;
  } = {}) {
    this._cache = new TieredCache<string, Geometry>({ maxEntries: options.maxEntries ?? 256 });
    this._kau = options.kau ?? new KAUPropagator({ maxLayers: 8, maxSkew: 3 });
  }
  get(key: string): Geometry | undefined {
    const value = this._cache.get(key);
    const layer = this._layerOf(key);
    this._kau.propagate(layer, { cacheHit: value !== undefined });
    return value;
  }
  set(key: string, geometry: Geometry): void {
    const hot = this._kau.prefetchDepth > 0 && this._kau.hitRate > 0.5;
    this._cache.set(key, geometry, { weight: hot ? 3 : 1 });
    if (hot) this._cache.promote(key, 1);
  }
  stats(): TieredCacheStats {
    return this._cache.stats();
  }
  kauSnapshot(): KAUStateSnapshot {
    return this._kau.snapshot();
  }
  get prefetchDepth(): number {
    return this._kau.prefetchDepth;
  }
  private _layerOf(key: string): number {
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    return hash % this._kau.maxLayers;
  }
}
interface ParsedSpec {
  spec: SceneSpec;
  fingerprint: string;
}
export interface AccelerationReport {
  geometryCacheHits: number;
  geometryBuilds: number;
  specCacheHits: number;
  kau: KAUStateSnapshot;
  cache: TieredCacheStats;
}
export class SceneAccelerator {
  readonly geometryCache = new AcceleratedGeometryCache();
  private readonly _specCache = new TieredCache<string, ParsedSpec>({ maxEntries: 64 });
  private _stats = { geometryCacheHits: 0, geometryBuilds: 0 };
  buildOptions(): { geometryCache: GeometryCache; stats: { geometryCacheHits: number; geometryBuilds: number } } {
    this._stats.geometryCacheHits = 0;
    this._stats.geometryBuilds = 0;
    return { geometryCache: this.geometryCache, stats: this._stats };
  }
  rememberSpec(fingerprint: string, spec: SceneSpec): void {
    this._specCache.set(fingerprint, { spec, fingerprint });
  }
  recallSpec(fingerprint: string): SceneSpec | undefined {
    return this._specCache.get(fingerprint)?.spec;
  }
  report(): AccelerationReport {
    return {
      geometryCacheHits: this._stats.geometryCacheHits,
      geometryBuilds: this._stats.geometryBuilds,
      specCacheHits: this._specCache.stats().hits,
      kau: this.geometryCache.kauSnapshot(),
      cache: this.geometryCache.stats()
    };
  }
}
