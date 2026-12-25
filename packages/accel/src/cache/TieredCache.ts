export interface CacheEntry<V> {
  value: V;
  createdAt: number;
  accessedAt: number;
  hits: number;
  weight: number;
  size: number;
}
export interface TieredCacheOptions {
  maxEntries?: number;
  ttlMs?: number;
  sizeOf?: (value: unknown) => number;
  maxSize?: number;
  now?: () => number;
}
export interface TieredCacheStats {
  hits: number;
  misses: number;
  evictions: number;
  expirations: number;
  hitRate: number;
  entries: number;
  size: number;
}
interface InternalEntry<V> extends CacheEntry<V> {
  expiresAt: number;
}
export class TieredCache<K, V> {
  private readonly _map = new Map<K, InternalEntry<V>>();
  private readonly _maxEntries: number;
  private readonly _ttlMs: number;
  private readonly _sizeOf: (value: unknown) => number;
  private readonly _maxSize: number;
  private readonly _now: () => number;
  private _hits = 0;
  private _misses = 0;
  private _evictions = 0;
  private _expirations = 0;
  private _size = 0;
  constructor(options: TieredCacheOptions = {}) {
    this._maxEntries = Math.max(1, options.maxEntries ?? 256);
    this._ttlMs = Math.max(0, options.ttlMs ?? 0);
    this._sizeOf = options.sizeOf ?? (() => 1);
    this._maxSize = Math.max(0, options.maxSize ?? 0);
    this._now = options.now ?? (() => Date.now());
  }
  get size(): number {
    return this._map.size;
  }
  get totalSize(): number {
    return this._size;
  }
  get(key: K): V | undefined {
    const entry = this._map.get(key);
    if (!entry) {
      this._misses++;
      return undefined;
    }
    const now = this._now();
    if (entry.expiresAt > 0 && now >= entry.expiresAt) {
      this._delete(key);
      this._expirations++;
      this._misses++;
      return undefined;
    }
    this._hits++;
    entry.hits++;
    entry.accessedAt = now;
    entry.weight = Math.min(16, entry.weight + 1);
    return entry.value;
  }
  has(key: K): boolean {
    const entry = this._map.get(key);
    if (!entry) return false;
    if (entry.expiresAt > 0 && this._now() >= entry.expiresAt) {
      this._delete(key);
      this._expirations++;
      return false;
    }
    return true;
  }
  set(key: K, value: V, options: { ttlMs?: number; weight?: number } = {}): void {
    const now = this._now();
    const size = Math.max(0, this._sizeOf(value));
    const ttl = options.ttlMs ?? this._ttlMs;
    const entry: InternalEntry<V> = {
      value,
      createdAt: now,
      accessedAt: now,
      hits: 0,
      weight: Math.max(0, options.weight ?? 1),
      size,
      expiresAt: ttl > 0 ? now + ttl : 0
    };
    if (this._map.has(key)) this._delete(key);
    this._map.set(key, entry);
    this._size += size;
    this._evictIfNeeded();
  }
  getOrCompute(key: K, compute: () => V, options: { ttlMs?: number; weight?: number } = {}): V {
    const hit = this.get(key);
    if (hit !== undefined) return hit;
    const value = compute();
    this.set(key, value, options);
    return value;
  }
  delete(key: K): boolean {
    return this._delete(key);
  }
  clear(): void {
    this._map.clear();
    this._size = 0;
  }
  promote(key: K, delta = 1): boolean {
    const entry = this._map.get(key);
    if (!entry) return false;
    entry.weight = Math.min(32, entry.weight + delta);
    return true;
  }
  stats(): TieredCacheStats {
    const total = this._hits + this._misses;
    return {
      hits: this._hits,
      misses: this._misses,
      evictions: this._evictions,
      expirations: this._expirations,
      hitRate: total > 0 ? this._hits / total : 0,
      entries: this._map.size,
      size: this._size
    };
  }
  coldest(limit = 10): K[] {
    return [...this._map.entries()]
      .sort((a, b) => a[1].weight - b[1].weight || a[1].accessedAt - b[1].accessedAt)
      .slice(0, limit)
      .map(([key]) => key);
  }
  private _delete(key: K): boolean {
    const entry = this._map.get(key);
    if (!entry) return false;
    this._map.delete(key);
    this._size -= entry.size;
    return true;
  }
  private _evictIfNeeded(): void {
    const now = this._now();
    for (const [key, entry] of this._map) {
      if (entry.expiresAt > 0 && now >= entry.expiresAt) {
        this._delete(key);
        this._expirations++;
      }
    }
    while (this._map.size > this._maxEntries) {
      const victim = this._pickVictim();
      if (victim === undefined) break;
      this._delete(victim);
      this._evictions++;
    }
    while (this._maxSize > 0 && this._size > this._maxSize && this._map.size > 1) {
      const victim = this._pickVictim();
      if (victim === undefined) break;
      this._delete(victim);
      this._evictions++;
    }
  }
  private _pickVictim(): K | undefined {
    let victim: K | undefined;
    let worst = Infinity;
    let worstTime = Infinity;
    for (const [key, entry] of this._map) {
      const score = entry.weight;
      if (score < worst || (score === worst && entry.accessedAt < worstTime)) {
        victim = key;
        worst = score;
        worstTime = entry.accessedAt;
      }
    }
    return victim;
  }
}
