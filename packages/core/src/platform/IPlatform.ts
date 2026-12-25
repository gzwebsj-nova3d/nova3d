export type PlatformKind = 'web' | 'weapp' | 'minigame' | 'alipay' | 'tt' | 'node' | 'unknown';
export interface PlatformCanvas {
  native: any;
  width: number;
  height: number;
  setStyleSize?(cssWidth: number, cssHeight: number): void;
}
export interface TouchPoint {
  id: number;
  x: number;
  y: number;
}
export interface TouchEventPayload {
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel';
  touches: TouchPoint[];
  changedTouches: TouchPoint[];
  raw?: any;
}
export interface PointerEventPayload {
  type: 'pointerdown' | 'pointermove' | 'pointerup';
  x: number;
  y: number;
  button: number;
  raw?: any;
}
export type TouchListener = (e: TouchEventPayload) => void;
export type PointerListener = (e: PointerEventPayload) => void;
export interface PlatformScreen {
  width: number;
  height: number;
  pixelRatio: number;
  safeArea?: { top: number; bottom: number; left: number; right: number };
}
export interface IPlatform {
  readonly kind: PlatformKind;
  readonly userAgent: string;
  getCanvas(options?: { canvasId?: string; width?: number; height?: number }): PlatformCanvas;
  getScreen(): PlatformScreen;
  requestAnimationFrame(cb: (timestamp: number) => void): number;
  cancelAnimationFrame(handle: number): void;
  addTouchListener(canvas: PlatformCanvas, listener: TouchListener): () => void;
  addPointerListener(canvas: PlatformCanvas, listener: PointerListener): () => void;
  addKeyListener(listener: (type: 'down' | 'up', code: string) => void): () => void;
  loadText(url: string): Promise<string>;
  loadArrayBuffer(url: string): Promise<ArrayBuffer>;
  loadImage(url: string): Promise<PlatformCanvas | any>;
  onVisibilityChange(listener: (visible: boolean) => void): () => void;
  log(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
  now(): number;
}
export class PlatformRegistry {
  private static _current: IPlatform | null = null;
  static set(platform: IPlatform): void {
    PlatformRegistry._current = platform;
  }
  static get(): IPlatform {
    if (!PlatformRegistry._current) {
      throw new Error('[Nova3D] 平台未初始化，请先调用 PlatformRegistry.set() 或使用 createPlatform()');
    }
    return PlatformRegistry._current;
  }
  static has(): boolean {
    return PlatformRegistry._current !== null;
  }
  static clear(): void {
    PlatformRegistry._current = null;
  }
}