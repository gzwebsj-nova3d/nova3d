import type {
  PlatformCanvas,
  PlatformKind,
  PlatformScreen,
  PointerListener,
  TouchEventPayload,
  TouchListener
} from '@nova3d/core';
import { BasePlatform } from './BasePlatform';
export class MiniGamePlatform extends BasePlatform {
  readonly kind: PlatformKind = 'minigame';
  private _wx: any;
  private _canvasCache: PlatformCanvas | null = null;
  private _rafFallback = false;
  constructor(wxApi?: any) {
    super();
    this._wx = wxApi ?? (typeof wx !== 'undefined' ? wx : undefined);
    if (!this._wx) {
      throw new Error('[Nova3D] 未检测到 wx 全局对象，无法初始化微信小游戏平台');
    }
    if (typeof this._wx.createCanvas !== 'function') {
      throw new Error('[Nova3D] 当前 wx 环境不提供 createCanvas，请确认运行在小游戏而非小程序页面');
    }
    this._bindLifecycle();
  }
  get userAgent(): string {
    const info = this._wx.getSystemInfoSync?.() ?? {};
    return `minigame ${info.platform ?? ''} ${info.system ?? ''} SDK ${info.SDKVersion ?? ''}`;
  }
  private _bindLifecycle(): void {
    if (typeof this._wx.onHide === 'function') {
      this._wx.onHide(() => this._emitVisibility(false));
    }
    if (typeof this._wx.onShow === 'function') {
      this._wx.onShow(() => this._emitVisibility(true));
    }
  }
  getCanvas(_options: { canvasId?: string; width?: number; height?: number } = {}): PlatformCanvas {
    if (this._canvasCache) return this._canvasCache;
    const native = this._wx.createCanvas();
    if (!native) {
      throw new Error('[Nova3D] wx.createCanvas() 未返回画布对象');
    }
    const screen = this.getScreen();
    if (native.width === undefined || native.width === 0) native.width = screen.width;
    if (native.height === undefined || native.height === 0) native.height = screen.height;
    const canvas: PlatformCanvas = {
      native,
      get width() {
        return native.width;
      },
      set width(v: number) {
        native.width = v;
      },
      get height() {
        return native.height;
      },
      set height(v: number) {
        native.height = v;
      },
      setStyleSize(cssWidth: number, cssHeight: number) {
        native.width = Math.floor(cssWidth);
        native.height = Math.floor(cssHeight);
      }
    };
    this._canvasCache = canvas;
    return canvas;
  }
  getScreen(): PlatformScreen {
    const info = this._wx.getSystemInfoSync?.() ?? {};
    const width = info.windowWidth ?? info.screenWidth ?? 375;
    const height = info.windowHeight ?? info.screenHeight ?? 667;
    const pixelRatio = info.pixelRatio ?? 1;
    let safeArea: PlatformScreen['safeArea'];
    if (info.safeArea) {
      safeArea = {
        top: info.safeArea.top ?? 0,
        bottom: height - (info.safeArea.bottom ?? height),
        left: info.safeArea.left ?? 0,
        right: width - (info.safeArea.right ?? width)
      };
    }
    return { width, height, pixelRatio, safeArea };
  }
  requestAnimationFrame(cb: (timestamp: number) => void): number {
    const g: any = typeof globalThis !== 'undefined' ? globalThis : {};
    if (typeof g.requestAnimationFrame === 'function') {
      this._rafFallback = false;
      return g.requestAnimationFrame(cb);
    }
    this._rafFallback = true;
    return setTimeout(() => cb(this.now()), 16) as unknown as number;
  }
  cancelAnimationFrame(handle: number): void {
    if (this._rafFallback) {
      clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
      return;
    }
    const g: any = typeof globalThis !== 'undefined' ? globalThis : {};
    if (typeof g.cancelAnimationFrame === 'function') {
      g.cancelAnimationFrame(handle);
    } else {
      clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
    }
  }
  override addTouchListener(_canvas: PlatformCanvas, listener: TouchListener): () => void {
    const normalize = (e: any, type: TouchEventPayload['type']): TouchEventPayload => {
      const map = (list: any[]) =>
        (list ?? []).map((t: any, i: number) => ({
          id: t.identifier ?? t.id ?? i,
          x: t.clientX ?? t.x ?? 0,
          y: t.clientY ?? t.y ?? 0
        }));
      return {
        type,
        touches: map(e.touches),
        changedTouches: map(e.changedTouches),
        raw: e
      };
    };
    const handlers: Array<[string, string, (e: any) => void]> = [
      ['onTouchStart', 'offTouchStart', (e) => listener(normalize(e, 'touchstart'))],
      ['onTouchMove', 'offTouchMove', (e) => listener(normalize(e, 'touchmove'))],
      ['onTouchEnd', 'offTouchEnd', (e) => listener(normalize(e, 'touchend'))],
      ['onTouchCancel', 'offTouchCancel', (e) => listener(normalize(e, 'touchcancel'))]
    ];
    const bound: Array<[string, (e: any) => void]> = [];
    for (const [onName, , fn] of handlers) {
      if (typeof this._wx[onName] === 'function') {
        this._wx[onName](fn);
        bound.push([onName, fn]);
      }
    }
    return () => {
      for (const [onName, fn] of bound) {
        const offName = `off${onName.slice(2)}`;
        if (typeof this._wx[offName] === 'function') this._wx[offName](fn);
      }
    };
  }
  override addPointerListener(_canvas: PlatformCanvas, _listener: PointerListener): () => void {
    return () => {};
  }
  async loadText(url: string): Promise<string> {
    if (this._isLocal(url)) {
      return this._readLocalFile(url, 'utf8') as Promise<string>;
    }
    return new Promise((resolve, reject) => {
      this._wx.request({
        url,
        method: 'GET',
        responseType: 'text',
        success: (res: any) => {
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data);
          else reject(new Error(`[Nova3D] 请求失败 (${res.statusCode}): ${url}`));
        },
        fail: (err: any) => reject(new Error(`[Nova3D] 请求失败: ${url} ${JSON.stringify(err)}`))
      });
    });
  }
  async loadArrayBuffer(url: string): Promise<ArrayBuffer> {
    if (this._isLocal(url)) {
      return this._readLocalFile(url, 'binary') as Promise<ArrayBuffer>;
    }
    return new Promise((resolve, reject) => {
      this._wx.request({
        url,
        method: 'GET',
        responseType: 'arraybuffer',
        success: (res: any) => {
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data);
          else reject(new Error(`[Nova3D] 请求失败 (${res.statusCode}): ${url}`));
        },
        fail: (err: any) => reject(new Error(`[Nova3D] 请求失败: ${url} ${JSON.stringify(err)}`))
      });
    });
  }
  loadImage(url: string): Promise<any> {
    const native = this._canvasCache?.native;
    if (native && typeof native.createImage === 'function') {
      return new Promise((resolve, reject) => {
        const img = native.createImage();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`[Nova3D] 图片加载失败: ${url}`));
        img.src = url;
      });
    }
    if (typeof this._wx.createImage === 'function') {
      return new Promise((resolve, reject) => {
        const img = this._wx.createImage();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`[Nova3D] 图片加载失败: ${url}`));
        img.src = url;
      });
    }
    return Promise.reject(new Error('[Nova3D] 当前环境不支持 createImage'));
  }
  private _isLocal(url: string): boolean {
    return url.startsWith('/') || url.startsWith('./') || url.startsWith('../') || url.startsWith('assets/');
  }
  private _readLocalFile(url: string, encoding: 'utf8' | 'binary'): Promise<string | ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const fs = this._wx.getFileSystemManager?.();
      if (!fs) {
        reject(new Error('[Nova3D] 当前环境不支持文件系统读取'));
        return;
      }
      const path = url.replace(/^\.\//, '');
      fs.readFile({
        filePath: path,
        encoding: encoding === 'utf8' ? 'utf8' : undefined,
        success: (res: any) => resolve(res.data),
        fail: (err: any) => reject(new Error(`[Nova3D] 读取本地文件失败: ${path} ${JSON.stringify(err)}`))
      });
    });
  }
  override log(...args: unknown[]): void {
    console.log('[Nova3D]', ...args);
  }
}
