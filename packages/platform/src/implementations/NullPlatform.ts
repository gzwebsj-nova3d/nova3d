import type { PlatformCanvas, PlatformKind, PlatformScreen } from '@nova3d/core';
import { BasePlatform } from './BasePlatform';
export class NullPlatform extends BasePlatform {
  readonly kind: PlatformKind = 'node';
  readonly userAgent = 'nova3d-headless';
  private _canvas: PlatformCanvas = {
    native: null,
    width: 800,
    height: 600,
    setStyleSize(w: number, h: number) {
      this.width = w;
      this.height = h;
    }
  };
  getCanvas(options: { width?: number; height?: number } = {}): PlatformCanvas {
    if (options.width) this._canvas.width = options.width;
    if (options.height) this._canvas.height = options.height;
    return this._canvas;
  }
  getScreen(): PlatformScreen {
    return { width: this._canvas.width, height: this._canvas.height, pixelRatio: 1 };
  }
  requestAnimationFrame(cb: (timestamp: number) => void): number {
    return setTimeout(() => cb(this.now()), 16) as unknown as number;
  }
  cancelAnimationFrame(handle: number): void {
    clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
  }
  async loadText(url: string): Promise<string> {
    throw new Error(`[Nova3D] Headless 平台不支持资源加载: ${url}`);
  }
  async loadArrayBuffer(url: string): Promise<ArrayBuffer> {
    throw new Error(`[Nova3D] Headless 平台不支持资源加载: ${url}`);
  }
  async loadImage(url: string): Promise<any> {
    throw new Error(`[Nova3D] Headless 平台不支持资源加载: ${url}`);
  }
  override log(): void {
  }
  override warn(): void {}
  override error(...args: unknown[]): void {
    console.error('[Nova3D]', ...args);
  }
}