import type { Engine } from '../control/Engine';
import { createEngine } from '../control/Engine';
import { installXiaomoVmm } from '../control/xiaomoVmm';
import type { Subscription, RendererFactory } from '@nova3d/core';
import { MiniGamePlatform, createMiniGamePlatform } from '@nova3d/platform';
export interface MiniGameBridgeStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  backend: string;
  glVersion: number;
}
export interface MiniGameBridgeOptions {
  wxApi?: any;
  platform?: MiniGamePlatform;
  maxPixelRatio?: number;
  antialias?: boolean;
  onReady?: (engine: Engine) => void | Promise<void>;
  rendererFactory?: RendererFactory;
}
export class MiniGameBridge {
  readonly engine: Engine;
  readonly platform: MiniGamePlatform;
  private _disposed = false;
  constructor(options: MiniGameBridgeOptions = {}) {
    installXiaomoVmm();
    this.platform = options.platform ?? createMiniGamePlatform(options.wxApi);
    this.engine = createEngine({
      platform: this.platform,
      antialias: options.antialias ?? true,
      maxPixelRatio: options.maxPixelRatio ?? 2,
      autoStart: false,
      rendererFactory: options.rendererFactory
    });
    this._onReady = options.onReady;
  }
  private _onReady?: (engine: Engine) => void | Promise<void>;
  async init(): Promise<this> {
    await this.engine.init();
    if (this._onReady) await this._onReady(this.engine);
    return this;
  }
  start(): void {
    this.engine.start();
  }
  stop(): void {
    this.engine.stop();
  }
  pause(): void {
    this.engine.pause();
  }
  resume(): void {
    this.engine.resume();
  }
  resize(): void {
    this.engine.resize();
  }
  onTouch(listener: (e: any) => void): Subscription {
    return this.engine.onTouch.on(listener);
  }
  onUpdate(cb: (dt: number, elapsed: number) => void): () => void {
    return this.engine.onUpdate(cb);
  }
  getStats(): MiniGameBridgeStats | null {
    if (this._disposed) return null;
    const s = this.engine.stats;
    return {
      fps: Math.round(this.engine.clock.fps),
      drawCalls: s.drawCalls,
      triangles: s.triangles,
      backend: this.engine.renderer.backendName,
      glVersion: this.engine.renderer.capabilities.glVersion
    };
  }
  dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    this.engine.dispose();
  }
}
export function createMiniGameBridge(options: MiniGameBridgeOptions = {}): MiniGameBridge {
  return new MiniGameBridge(options);
}
