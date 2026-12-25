import type {
  IPlatform,
  PlatformCanvas,
  PlatformKind,
  PlatformScreen,
  PointerEventPayload,
  PointerListener,
  TouchEventPayload,
  TouchListener
} from '@nova3d/core';
export abstract class BasePlatform implements IPlatform {
  abstract readonly kind: PlatformKind;
  abstract readonly userAgent: string;
  protected _visibilityListeners = new Set<(visible: boolean) => void>();
  abstract getCanvas(options?: { canvasId?: string; width?: number; height?: number }): PlatformCanvas;
  abstract getScreen(): PlatformScreen;
  abstract requestAnimationFrame(cb: (timestamp: number) => void): number;
  abstract cancelAnimationFrame(handle: number): void;
  abstract loadText(url: string): Promise<string>;
  abstract loadArrayBuffer(url: string): Promise<ArrayBuffer>;
  abstract loadImage(url: string): Promise<any>;
  addTouchListener(canvas: PlatformCanvas, listener: TouchListener): () => void {
    const native = canvas.native as any;
    if (!native || typeof native.addEventListener !== 'function') {
      return () => {};
    }
    const normalize = (e: any, type: TouchEventPayload['type']): TouchEventPayload => {
      const rect = typeof native.getBoundingClientRect === 'function'
        ? native.getBoundingClientRect()
        : { left: 0, top: 0 };
      const map = (list: any): Array<{ id: number; x: number; y: number }> => {
        const out: Array<{ id: number; x: number; y: number }> = [];
        if (!list) return out;
        for (let i = 0; i < list.length; i++) {
          const t = list[i];
          out.push({
            id: t.identifier ?? t.id ?? i,
            x: (t.clientX ?? t.pageX ?? 0) - rect.left,
            y: (t.clientY ?? t.pageY ?? 0) - rect.top
          });
        }
        return out;
      };
      return {
        type,
        touches: map(e.touches),
        changedTouches: map(e.changedTouches),
        raw: e
      };
    };
    const handlers: Array<[string, (e: any) => void]> = [
      ['touchstart', (e) => { e.preventDefault?.(); listener(normalize(e, 'touchstart')); }],
      ['touchmove', (e) => { e.preventDefault?.(); listener(normalize(e, 'touchmove')); }],
      ['touchend', (e) => { e.preventDefault?.(); listener(normalize(e, 'touchend')); }],
      ['touchcancel', (e) => listener(normalize(e, 'touchcancel'))]
    ];
    for (const [name, fn] of handlers) {
      native.addEventListener(name, fn, { passive: false });
    }
    return () => {
      for (const [name, fn] of handlers) {
        native.removeEventListener(name, fn);
      }
    };
  }
  addPointerListener(canvas: PlatformCanvas, listener: PointerListener): () => void {
    const native = canvas.native as any;
    if (!native || typeof native.addEventListener !== 'function') {
      return () => {};
    }
    const toPayload = (e: any, type: PointerEventPayload['type']): PointerEventPayload => {
      const rect = typeof native.getBoundingClientRect === 'function'
        ? native.getBoundingClientRect()
        : { left: 0, top: 0 };
      return {
        type,
        x: (e.clientX ?? 0) - rect.left,
        y: (e.clientY ?? 0) - rect.top,
        button: e.button ?? 0,
        raw: e
      };
    };
    const down = (e: any) => listener(toPayload(e, 'pointerdown'));
    const move = (e: any) => listener(toPayload(e, 'pointermove'));
    const up = (e: any) => listener(toPayload(e, 'pointerup'));
    native.addEventListener('pointerdown', down);
    native.addEventListener('pointermove', move);
    native.addEventListener('pointerup', up);
    native.addEventListener('pointercancel', up);
    return () => {
      native.removeEventListener('pointerdown', down);
      native.removeEventListener('pointermove', move);
      native.removeEventListener('pointerup', up);
      native.removeEventListener('pointercancel', up);
    };
  }
  addKeyListener(_listener: (type: 'down' | 'up', code: string) => void): () => void {
    return () => {};
  }
  onVisibilityChange(listener: (visible: boolean) => void): () => void {
    this._visibilityListeners.add(listener);
    return () => this._visibilityListeners.delete(listener);
  }
  protected _emitVisibility(visible: boolean): void {
    for (const fn of this._visibilityListeners) fn(visible);
  }
  log(...args: unknown[]): void {
    console.log('[Nova3D]', ...args);
  }
  warn(...args: unknown[]): void {
    console.warn('[Nova3D]', ...args);
  }
  error(...args: unknown[]): void {
    console.error('[Nova3D]', ...args);
  }
  now(): number {
    return typeof performance !== 'undefined' && performance.now
      ? performance.now()
      : Date.now();
  }
}