export class VideoRegistry<T> {
  private readonly _items = new Map<string, T>();
  constructor(private readonly _label: string, private readonly _allowReplace = true) {}
  register(key: string, item: T): this {
    if (!key) throw new Error(`[video] ${this._label} 的 key 不能为空`);
    if (this._items.has(key) && !this._allowReplace) {
      throw new Error(`[video] ${this._label} "${key}" 已注册`);
    }
    this._items.set(key, item);
    return this;
  }
  has(key: string): boolean {
    return this._items.has(key);
  }
  get(key: string): T {
    const value = this._items.get(key);
    if (value === undefined) {
      throw new Error(`[video] 未注册的 ${this._label}: "${key}"（可用：${this.keys.join(', ') || '空'}）`);
    }
    return value;
  }
  find(key: string): T | undefined {
    return this._items.get(key);
  }
  get keys(): readonly string[] {
    return Array.from(this._items.keys());
  }
  get size(): number {
    return this._items.size;
  }
  entries(): ReadonlyArray<readonly [string, T]> {
    return Array.from(this._items.entries());
  }
  clear(): void {
    this._items.clear();
  }
}
export function createRegistry<T>(label: string): VideoRegistry<T> {
  return new VideoRegistry<T>(label);
}
