import { Geometry } from '../render/Geometry';
import { Material } from '../render/Material';
import { EventBus } from '../utils/EventBus';
export interface AssetEvents {
  progress: { loaded: number; total: number; url: string };
  error: { url: string; error: unknown };
  complete: { loaded: number; total: number };
}
type Loader<T> = (url: string) => Promise<T>;
export class AssetManager {
  readonly events = new EventBus<AssetEvents>();
  private _cache = new Map<string, unknown>();
  private _refCount = new Map<string, number>();
  private _pending = new Map<string, Promise<unknown>>();
  private _loaders: {
    text: Loader<string>;
    arrayBuffer: Loader<ArrayBuffer>;
    image: Loader<any>;
  } | null = null;
  setLoaders(loaders: { text: Loader<string>; arrayBuffer: Loader<ArrayBuffer>; image: Loader<any> }): void {
    this._loaders = loaders;
  }
  private _requireLoaders() {
    if (!this._loaders) {
      throw new Error('[Nova3D] AssetManager 未注入 loader，请先调用 setLoaders()');
    }
    return this._loaders;
  }
  private async _load<T>(url: string, loader: Loader<T>): Promise<T> {
    const cached = this._cache.get(url);
    if (cached !== undefined) {
      this._refCount.set(url, (this._refCount.get(url) ?? 0) + 1);
      return cached as T;
    }
    const pending = this._pending.get(url);
    if (pending) {
      const result = (await pending) as T;
      this._refCount.set(url, (this._refCount.get(url) ?? 0) + 1);
      return result;
    }
    const promise = loader(url)
      .then((result) => {
        this._cache.set(url, result);
        this._refCount.set(url, 1);
        this._pending.delete(url);
        return result;
      })
      .catch((err) => {
        this._pending.delete(url);
        this.events.emit('error', { url, error: err });
        throw err;
      });
    this._pending.set(url, promise);
    return promise;
  }
  loadText(url: string): Promise<string> {
    return this._load(url, this._requireLoaders().text);
  }
  loadArrayBuffer(url: string): Promise<ArrayBuffer> {
    return this._load(url, this._requireLoaders().arrayBuffer);
  }
  loadImage(url: string): Promise<any> {
    return this._load(url, this._requireLoaders().image);
  }
  async loadJSON<T = unknown>(url: string): Promise<T> {
    const text = await this.loadText(url);
    try {
      return JSON.parse(text) as T;
    } catch (err) {
      this.events.emit('error', { url, error: err });
      throw new Error(`[Nova3D] JSON 解析失败: ${url}`);
    }
  }
  async loadAll(
    requests: Array<{ url: string; type: 'text' | 'json' | 'arrayBuffer' | 'image' }>,
    options: {
      onProgress?: (loaded: number, total: number, url: string) => void;
      failFast?: boolean;
    } = {}
  ): Promise<unknown[]> {
    const total = requests.length;
    let loaded = 0;
    const results: unknown[] = new Array(total);
    const tasks = requests.map(async (req, index) => {
      try {
        let result: unknown;
        switch (req.type) {
          case 'text': result = await this.loadText(req.url); break;
          case 'json': result = await this.loadJSON(req.url); break;
          case 'arrayBuffer': result = await this.loadArrayBuffer(req.url); break;
          case 'image': result = await this.loadImage(req.url); break;
        }
        results[index] = result;
      } catch (err) {
        if (options.failFast) throw err;
        results[index] = null;
      } finally {
        loaded++;
        this.events.emit('progress', { loaded, total, url: req.url });
        options.onProgress?.(loaded, total, req.url);
      }
    });
    await Promise.all(tasks);
    this.events.emit('complete', { loaded, total });
    return results;
  }
  register<T>(key: string, asset: T): T {
    this._cache.set(key, asset);
    this._refCount.set(key, (this._refCount.get(key) ?? 0) + 1);
    return asset;
  }
  get<T>(key: string): T | undefined {
    return this._cache.get(key) as T | undefined;
  }
  has(key: string): boolean {
    return this._cache.has(key);
  }
  release(key: string): void {
    const count = this._refCount.get(key);
    if (count === undefined) return;
    if (count > 1) {
      this._refCount.set(key, count - 1);
      return;
    }
    const asset = this._cache.get(key);
    this._cache.delete(key);
    this._refCount.delete(key);
    if (asset instanceof Geometry) {
      asset.markDirty();
    } else if (asset instanceof Material) {
      asset.markDirty();
    }
  }
  clear(): void {
    this._cache.clear();
    this._refCount.clear();
    this._pending.clear();
  }
  get size(): number {
    return this._cache.size;
  }
}