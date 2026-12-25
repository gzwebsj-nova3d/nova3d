import { createSubscription, type Subscription } from '@nova3d/core';
export interface CDPMessage {
  id?: number;
  method?: string;
  params?: any;
  result?: any;
  error?: { code: number; message: string };
}
export type CDPEventListener = (params: any) => void;
export interface CDPOptions {
  timeout?: number;
}
export class CDPClient {
  private _ws: WebSocket;
  private _id = 0;
  private _pending = new Map<number, {
    resolve: (v: any) => void;
    reject: (e: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }>();
  private _listeners = new Map<string, Set<CDPEventListener>>();
  private _timeout: number;
  private _closed = false;
  private constructor(ws: WebSocket, options: CDPOptions = {}) {
    this._ws = ws;
    this._timeout = options.timeout ?? 30000;
    ws.addEventListener('message', (ev) => this._onMessage(ev));
    ws.addEventListener('close', () => this._onClose());
    ws.addEventListener('error', () => this._onClose());
  }
  static async connect(wsUrl: string, options: CDPOptions = {}): Promise<CDPClient> {
    const ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`[CDP] 连接超时: ${wsUrl}`));
      }, options.timeout ?? 30000);
      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
      ws.addEventListener('error', () => {
        clearTimeout(timer);
        reject(new Error(`[CDP] 连接失败: ${wsUrl}`));
      }, { once: true });
    });
    return new CDPClient(ws, options);
  }
  send<T = any>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    if (this._closed) {
      return Promise.reject(new Error('[CDP] 客户端已关闭'));
    }
    const id = ++this._id;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this._pending.delete(id);
        reject(new Error(`[CDP] 命令超时: ${method}`));
      }, this._timeout);
      this._pending.set(id, { resolve, reject, timer });
      this._ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(event: string, listener: CDPEventListener): Subscription {
    let set = this._listeners.get(event);
    if (!set) {
      set = new Set();
      this._listeners.set(event, set);
    }
    set.add(listener);
    return createSubscription(() => set!.delete(listener));
  }
  once(event: string, listener: CDPEventListener): Subscription {
    const subscription = this.on(event, (params) => {
      subscription.dispose();
      listener(params);
    });
    return subscription;
  }
  private _onMessage(ev: MessageEvent): void {
    let msg: CDPMessage;
    try {
      msg = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
    } catch {
      return;
    }
    if (msg.id !== undefined && this._pending.has(msg.id)) {
      const entry = this._pending.get(msg.id)!;
      this._pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (msg.error) {
        entry.reject(new Error(`[CDP] ${msg.error.message} (${msg.error.code})`));
      } else {
        entry.resolve(msg.result);
      }
      return;
    }
    if (msg.method) {
      const set = this._listeners.get(msg.method);
      if (set) {
        for (const fn of Array.from(set)) {
          try {
            fn(msg.params);
          } catch (err) {
            console.error(`[CDP] 事件 ${msg.method} 的监听器异常`, err);
          }
        }
      }
    }
  }
  private _onClose(): void {
    if (this._closed) return;
    this._closed = true;
    for (const [, entry] of this._pending) {
      clearTimeout(entry.timer);
      entry.reject(new Error('[CDP] 连接已关闭'));
    }
    this._pending.clear();
    this._listeners.clear();
  }
  get closed(): boolean {
    return this._closed;
  }
  close(): void {
    if (this._closed) return;
    this._onClose();
    this._ws.close();
  }
}