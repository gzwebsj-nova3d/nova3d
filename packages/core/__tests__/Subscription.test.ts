import { describe, it, expect, vi } from 'vitest';
import { EventBus } from '../src/utils/EventBus';
import { Node } from '../src/scene/Node';
import {
  CompositeDisposable,
  EventChannel,
  createSubscription,
  type Subscription
} from '../src/utils/Subscription';
describe('Subscription', () => {
  it('同时支持函数式取消与 .dispose()，且幂等', () => {
    const unsubscribe = vi.fn();
    const sub = createSubscription(unsubscribe);
    sub();
    sub.dispose();
    sub();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(sub.disposed).toBe(true);
  });
  it('CompositeDisposable 批量释放，单个失败不影响其余', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const composite = new CompositeDisposable();
    const a = vi.fn();
    const b = vi.fn(() => {
      throw new Error('boom');
    });
    const c = vi.fn();
    composite.add(a);
    composite.add(b);
    composite.add(c);
    expect(composite.size).toBe(3);
    composite.dispose();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    expect(c).toHaveBeenCalledTimes(1);
    expect(composite.disposed).toBe(true);
    expect(composite.size).toBe(0);
    const d = vi.fn();
    composite.add(d);
    expect(d).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});
describe('EventChannel', () => {
  it('兼容 .push() 旧写法并提供 .on()/dispose() 新契约', () => {
    const channel = new EventChannel<[number]>();
    const legacy = vi.fn();
    const modern = vi.fn();
    channel.push(legacy);
    const sub: Subscription = channel.on(modern);
    channel.emit(7);
    expect(legacy).toHaveBeenCalledWith(7);
    expect(modern).toHaveBeenCalledWith(7);
    sub.dispose();
    channel.emit(8);
    expect(legacy).toHaveBeenCalledTimes(2);
    expect(modern).toHaveBeenCalledTimes(1);
  });
  it('once 只触发一次；监听器异常被隔离', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const channel = new EventChannel<[string]>();
    const once = vi.fn();
    const after = vi.fn();
    channel.once(once);
    channel.on(() => {
      throw new Error('bad listener');
    });
    channel.on(after);
    channel.emit('a');
    channel.emit('b');
    expect(once).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});
describe('统一契约在既有事件源上的落地', () => {
  it('EventBus.on 返回 Subscription 且幂等', () => {
    const bus = new EventBus<{ ping: number }>();
    const listener = vi.fn();
    const sub = bus.on('ping', listener);
    bus.emit('ping', 1);
    sub.dispose();
    bus.emit('ping', 2);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(sub.disposed).toBe(true);
  });
  it('Node.on 返回 Subscription 且 emit 隔离异常', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const node = new Node('Test');
    const bad = vi.fn(() => {
      throw new Error('boom');
    });
    const good = vi.fn();
    const sub = node.on('enabled', bad);
    node.on('enabled', good);
    node.emit({ type: 'enabled', target: node });
    expect(good).toHaveBeenCalledTimes(1);
    expect(sub.disposed).toBe(false);
    sub.dispose();
    node.emit({ type: 'enabled', target: node });
    expect(bad).toHaveBeenCalledTimes(1);
    expect(good).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});
