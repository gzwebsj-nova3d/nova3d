export type Listener<T = unknown> = (payload: T) => void;
import { createSubscription, type Subscription } from './Subscription';
export class EventBus<Events extends object = Record<string, unknown>> {
  private _map = new Map<keyof Events, Set<Listener<any>>>();
  on<K extends keyof Events>(type: K, listener: Listener<Events[K]>): Subscription {
    let set = this._map.get(type);
    if (!set) {
      set = new Set();
      this._map.set(type, set);
    }
    set.add(listener);
    return createSubscription(() => this.off(type, listener));
  }
  once<K extends keyof Events>(type: K, listener: Listener<Events[K]>): Subscription {
    const subscription = this.on(type, (payload) => {
      subscription.dispose();
      listener(payload);
    });
    return subscription;
  }
  off<K extends keyof Events>(type: K, listener: Listener<Events[K]>): void {
    this._map.get(type)?.delete(listener);
  }
  emit<K extends keyof Events>(type: K, payload: Events[K]): void {
    const set = this._map.get(type);
    if (!set || set.size === 0) return;
    for (const fn of Array.from(set)) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[Nova3D] 事件 "${String(type)}" 的监听器抛出异常`, err);
      }
    }
  }
  clear(): void {
    this._map.clear();
  }
}