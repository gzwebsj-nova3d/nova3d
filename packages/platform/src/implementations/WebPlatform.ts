import type {
  PlatformCanvas,
  PlatformKind,
  PlatformScreen,
  PointerEventPayload,
  PointerListener
} from '@nova3d/core';
import { BasePlatform } from './BasePlatform';
export class WebPlatform extends BasePlatform {
  readonly kind: PlatformKind = 'web';
  get userAgent(): string {
    return typeof navigator !== 'undefined' ? navigator.userAgent : 'web';
  }
  getCanvas(options: { canvasId?: string; width?: number; height?: number } = {}): PlatformCanvas {
    let el: HTMLCanvasElement | null = null;
    if (options.canvasId) {
      el = document.getElementById(options.canvasId) as HTMLCanvasElement | null;
      if (!el) {
        throw new Error(`[Nova3D] 找不到 id 为 "${options.canvasId}" 的 canvas`);
      }
    } else {
      el = document.querySelector('canvas');
      if (!el) {
        el = document.createElement('canvas');
        document.body.appendChild(el);
      }
    }
    if (options.width) el.width = options.width;
    if (options.height) el.height = options.height;
    const canvasEl = el;
    return {
      native: canvasEl,
      get width() {
        return canvasEl.width;
      },
      set width(v: number) {
        canvasEl.width = v;
      },
      get height() {
        return canvasEl.height;
      },
      set height(v: number) {
        canvasEl.height = v;
      },
      setStyleSize(cssWidth: number, cssHeight: number) {
        canvasEl.style.width = `${cssWidth}px`;
        canvasEl.style.height = `${cssHeight}px`;
      }
    };
  }
  getScreen(): PlatformScreen {
    if (typeof window === 'undefined') {
      return { width: 800, height: 600, pixelRatio: 1 };
    }
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth || document.documentElement.clientWidth || 800;
    const height = window.innerHeight || document.documentElement.clientHeight || 600;
    const vv = (window as any).visualViewport;
    const safeArea = vv
      ? { top: 0, bottom: 0, left: 0, right: 0 }
      : undefined;
    return { width, height, pixelRatio: dpr, safeArea };
  }
  requestAnimationFrame(cb: (timestamp: number) => void): number {
    if (typeof requestAnimationFrame === 'function') {
      return requestAnimationFrame(cb);
    }
    return setTimeout(() => cb(this.now()), 16) as unknown as number;
  }
  cancelAnimationFrame(handle: number): void {
    if (typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(handle);
    } else {
      clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
    }
  }
  override addPointerListener(canvas: PlatformCanvas, listener: PointerListener): () => void {
    const el = canvas.native as HTMLElement;
    if (!el) return () => {};
    let dragging = false;
    const toPayload = (e: PointerEvent | MouseEvent, type: PointerEventPayload['type']): PointerEventPayload => {
      const rect = el.getBoundingClientRect();
      return {
        type,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        button: (e as MouseEvent).button ?? 0,
        raw: e
      };
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      el.setPointerCapture?.(e.pointerId);
      listener(toPayload(e, 'pointerdown'));
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) {
        listener(toPayload(e, 'pointermove'));
        return;
      }
      listener(toPayload(e, 'pointermove'));
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.releasePointerCapture?.(e.pointerId);
      listener(toPayload(e, 'pointerup'));
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      listener({
        type: 'pointermove',
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        button: 0,
        raw: e
      });
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('wheel', onWheel);
    };
  }
  override addKeyListener(listener: (type: 'down' | 'up', code: string) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const down = (e: KeyboardEvent) => listener('down', e.code);
    const up = (e: KeyboardEvent) => listener('up', e.code);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }
  override onVisibilityChange(listener: (visible: boolean) => void): () => void {
    const off = super.onVisibilityChange(listener);
    if (typeof document === 'undefined') return off;
    const handler = () => this._emitVisibility(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', handler);
    return () => {
      off();
      document.removeEventListener('visibilitychange', handler);
    };
  }
  async loadText(url: string): Promise<string> {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`[Nova3D] 资源加载失败 (${res.status}): ${url}`);
    }
    return res.text();
  }
  async loadArrayBuffer(url: string): Promise<ArrayBuffer> {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`[Nova3D] 资源加载失败 (${res.status}): ${url}`);
    }
    return res.arrayBuffer();
  }
  loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`[Nova3D] 图片加载失败: ${url}`));
      img.src = url;
    });
  }
}