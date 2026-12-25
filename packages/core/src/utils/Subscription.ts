export interface IDisposable {
  dispose(): void;
}
export interface Subscription extends IDisposable {
  (): void;
  readonly disposed: boolean;
}
export function createSubscription(unsubscribe: () => void): Subscription {
  let disposed = false;
  const subscription = function (): void {
    if (disposed) return;
    disposed = true;
    unsubscribe();
  } as Subscription;
  subscription.dispose = subscription;
  Object.defineProperty(subscription, 'disposed', { get: () => disposed, enumerable: true });
  return subscription;
}
export function noopSubscription(): Subscription {
  return createSubscription(() => {});
}
export class CompositeDisposable implements IDisposable {
  private readonly _items = new Set<IDisposable>();
  private _disposed = false;
  get disposed(): boolean {
    return this._disposed;
  }
  get size(): number {
    return this._items.size;
  }
  add(item: IDisposable | (() => void)): Subscription {
    let disposable: IDisposable;
    if (typeof item === 'function' && typeof (item as Subscription).dispose !== 'function') {
      disposable = createSubscription(item as () => void);
    } else {
      disposable = item as IDisposable;
    }
    if (this._disposed) {
      disposable.dispose();
      return noopSubscription();
    }
    this._items.add(disposable);
    return createSubscription(() => this._items.delete(disposable));
  }
  remove(item: IDisposable): void {
    this._items.delete(item);
  }
  clear(): void {
    for (const item of this._items) {
      try {
        item.dispose();
      } catch (err) {
        console.error('[Nova3D] 释放订阅时抛出异常', err);
      }
    }
    this._items.clear();
  }
  dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    this.clear();
  }
}
export type ChannelListener<TArgs extends unknown[]> = (...args: TArgs) => void;
export class EventChannel<TArgs extends unknown[] = [unknown]> implements IDisposable {
  private readonly _listeners = new Set<ChannelListener<TArgs>>();
  get size(): number {
    return this._listeners.size;
  }
  push(listener: ChannelListener<TArgs>): Subscription {
    return this.on(listener);
  }
  on(listener: ChannelListener<TArgs>): Subscription {
    this._listeners.add(listener);
    return createSubscription(() => this._listeners.delete(listener));
  }
  once(listener: ChannelListener<TArgs>): Subscription {
    const subscription = this.on((...args) => {
      subscription.dispose();
      listener(...args);
    });
    return subscription;
  }
  emit(...args: TArgs): void {
    for (const fn of Array.from(this._listeners)) {
      try {
        fn(...args);
      } catch (err) {
        console.error('[Nova3D] 事件监听器抛出异常', err);
      }
    }
  }
  clear(): void {
    this._listeners.clear();
  }
  dispose(): void {
    this.clear();
  }
}
