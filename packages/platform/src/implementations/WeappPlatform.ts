import type {
  PlatformCanvas,
  PlatformKind,
  PlatformScreen,
  PointerListener,
  TouchEventPayload,
  TouchListener
} from '@nova3d/core';
import { BasePlatform } from './BasePlatform';
export class WeappPlatform extends BasePlatform {
  readonly kind: PlatformKind = 'weapp';
  private _wx: any;
  private _canvasCache: PlatformCanvas | null = null;
  private _rafId = 0;
  constructor(wxApi?: any) {
    super();
    this._wx = wxApi ?? (typeof wx !== 'undefined' ? wx : undefined);
    if (!this._wx) {
      throw new Error('[Nova3D] 未检测到 wx 全局对象，无法初始化微信小程序平台');
    }
    this._bindLifecycle();
  }
  get userAgent(): string {
    const info = this._wx.getSystemInfoSync?.() ?? {};
    return `weapp ${info.platform ?? ''} ${info.system ?? ''} SDK ${info.SDKVersion ?? ''}`;
  }
  private _bindLifecycle(): void {
    if (typeof this._wx.onHide === 'function') {
      this._wx.onHide(() => this._emitVisibility(false));
    }
    if (typeof this._wx.onShow === 'function') {
      this._wx.onShow(() => this._emitVisibility(true));
    }
  }
  getCanvas(options: { canvasId?: string; width?: number; height?: number } = {}): PlatformCanvas {
    if (this._canvasCache) return this._canvasCache;
    const canvasId = options.canvasId ?? 'gameCanvas';
    const width = options.width ?? this.getScreen().width;
    const height = options.height ?? this.getScreen().height;
    const node = this._wx.createSelectorQuery
      ? null
      : null;
    const canvas: PlatformCanvas = {
      native: node,
      width,
      height,
      setStyleSize(cssWidth: number, cssHeight: number) {
        canvas.width = Math.floor(cssWidth);
        canvas.height = Math.floor(cssHeight);
      }
    };
    this._canvasCache = canvas;
    this._canvasId = canvasId;
    return canvas;
  }
  private _canvasId = 'gameCanvas';
  async resolveCanvas(): Promise<PlatformCanvas> {
    const canvas = this.getCanvas({ canvasId: this._canvasId });
    if (canvas.native) return canvas;
    const node = await new Promise<any>((resolve, reject) => {
      this._wx
        .createSelectorQuery()
        .select(`#${this._canvasId}`)
        .fields({ node: true, size: true })
        .exec((res: any[]) => {
          const first = res?.[0];
          if (!first || !first.node) {
            reject(new Error(`[Nova3D] 找不到 canvas 节点 #${this._canvasId}`));
            return;
          }
          resolve(first);
        });
    });
    const screen = this.getScreen();
    const dpr = screen.pixelRatio;
    node.node.width = Math.floor(node.width * dpr);
    node.node.height = Math.floor(node.height * dpr);
    canvas.native = node.node;
    canvas.width = node.node.width;
    canvas.height = node.node.height;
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
    const native = this._canvasCache?.native;
    if (native && typeof native.requestAnimationFrame === 'function') {
      this._rafId = native.requestAnimationFrame(cb);
      return this._rafId;
    }
    this._rafId = setTimeout(() => cb(this.now()), 16) as unknown as number;
    return this._rafId;
  }
  cancelAnimationFrame(handle: number): void {
    const native = this._canvasCache?.native;
    if (native && typeof native.cancelAnimationFrame === 'function') {
      native.cancelAnimationFrame(handle);
      return;
    }
    clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
  }
  override addTouchListener(canvas: PlatformCanvas, listener: TouchListener): () => void {
    const native = canvas.native;
    if (!native || typeof native.addEventListener !== 'function') {
      return () => {};
    }
    const normalize = (e: any, type: TouchEventPayload['type']): TouchEventPayload => {
      const map = (list: any[]) =>
        (list ?? []).map((t: any, i: number) => ({
          id: t.identifier ?? i,
          x: t.x ?? 0,
          y: t.y ?? 0
        }));
      return {
        type,
        touches: map(e.touches),
        changedTouches: map(e.changedTouches),
        raw: e
      };
    };
    const handlers: Array<[string, (e: any) => void]> = [
      ['touchstart', (e) => listener(normalize(e, 'touchstart'))],
      ['touchmove', (e) => listener(normalize(e, 'touchmove'))],
      ['touchend', (e) => listener(normalize(e, 'touchend'))],
      ['touchcancel', (e) => listener(normalize(e, 'touchcancel'))]
    ];
    for (const [name, fn] of handlers) native.addEventListener(name, fn);
    return () => {
      for (const [name, fn] of handlers) native.removeEventListener(name, fn);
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
    if (!native || typeof native.createImage !== 'function') {
      return Promise.reject(new Error('[Nova3D] 当前 canvas 不支持 createImage'));
    }
    return new Promise((resolve, reject) => {
      const img = native.createImage();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`[Nova3D] 图片加载失败: ${url}`));
      img.src = url;
    });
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