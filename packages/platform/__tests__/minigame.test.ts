import { describe, it, expect, vi } from 'vitest';
import { MiniGamePlatform } from '../src/implementations/MiniGamePlatform';
import { createMiniGamePlatform, createPlatform } from '../src/factory/createPlatform';
function fakeWx(overrides: Record<string, any> = {}) {
  const nativeCanvas = { width: 0, height: 0, createImage: () => ({}) };
  let canvasCalls = 0;
  const wx: any = {
    createCanvas: () => {
      canvasCalls++;
      return { ...nativeCanvas };
    },
    getSystemInfoSync: () => ({
      platform: 'devtools',
      system: 'iOS 16',
      SDKVersion: '2.25.0',
      windowWidth: 375,
      windowHeight: 667,
      pixelRatio: 2,
      safeArea: { top: 44, bottom: 640, left: 0, right: 375 }
    }),
    onHide: vi.fn(),
    onShow: vi.fn(),
    onTouchStart: vi.fn(),
    onTouchMove: vi.fn(),
    onTouchEnd: vi.fn(),
    onTouchCancel: vi.fn(),
    offTouchStart: vi.fn(),
    offTouchMove: vi.fn(),
    offTouchEnd: vi.fn(),
    offTouchCancel: vi.fn(),
    request: vi.fn(),
    createImage: () => ({})
  };
  Object.assign(wx, overrides);
  return { wx, getCanvasCalls: () => canvasCalls, nativeCanvas };
}
describe('MiniGamePlatform', () => {
  it('kind 为 minigame，userAgent 含平台信息', () => {
    const { wx } = fakeWx();
    const p = createMiniGamePlatform(wx);
    expect(p.kind).toBe('minigame');
    expect(p.userAgent).toContain('minigame');
    expect(p.userAgent).toContain('2.25.0');
  });
  it('缺少 createCanvas 时明确报错（区分小程序页面）', () => {
    const { wx } = fakeWx({ createCanvas: undefined });
    expect(() => new MiniGamePlatform(wx)).toThrow(/createCanvas/);
  });
  it('getCanvas 同步创建并缓存主画布，尺寸代理到 native', () => {
    const { wx, getCanvasCalls } = fakeWx();
    const p = createMiniGamePlatform(wx);
    const c1 = p.getCanvas();
    const c2 = p.getCanvas({ canvasId: 'other' });
    expect(c1).toBe(c2);
    expect(getCanvasCalls()).toBe(1);
    expect(c1.width).toBe(375);
    expect(c1.height).toBe(667);
    c1.width = 800;
    expect((c1.native as any).width).toBe(800);
  });
  it('getScreen 解析尺寸与胶囊安全区', () => {
    const { wx } = fakeWx();
    const p = createMiniGamePlatform(wx);
    const s = p.getScreen();
    expect(s.width).toBe(375);
    expect(s.pixelRatio).toBe(2);
    expect(s.safeArea?.top).toBe(44);
    expect(s.safeArea?.bottom).toBe(27);
  });
  it('触摸事件注册在全局 wx，坐标为 clientX/clientY，取消时调用 off', () => {
    const { wx } = fakeWx();
    const p = createMiniGamePlatform(wx);
    const canvas = p.getCanvas();
    const seen: any[] = [];
    const off = p.addTouchListener(canvas, (e) => seen.push(e));
    expect(wx.onTouchStart).toHaveBeenCalledTimes(1);
    expect(wx.onTouchMove).toHaveBeenCalledTimes(1);
    const startCb = wx.onTouchStart.mock.calls[0][0];
    startCb({ touches: [{ identifier: 7, clientX: 120, clientY: 240 }], changedTouches: [] });
    expect(seen[0].type).toBe('touchstart');
    expect(seen[0].touches[0]).toEqual({ id: 7, x: 120, y: 240 });
    off();
    expect(wx.offTouchStart).toHaveBeenCalledWith(startCb);
  });
  it('生命周期 onHide/onShow 转发可见性', () => {
    const { wx } = fakeWx();
    const p = createMiniGamePlatform(wx);
    const states: boolean[] = [];
    p.onVisibilityChange((v) => states.push(v));
    wx.onHide.mock.calls[0][0]();
    wx.onShow.mock.calls[0][0]();
    expect(states).toEqual([false, true]);
  });
  it('loadText 远程资源走 wx.request，2xx 成功', async () => {
    const { wx } = fakeWx();
    wx.request.mockImplementation((o: any) => o.success({ statusCode: 200, data: 'hello' }));
    const p = createMiniGamePlatform(wx);
    await expect(p.loadText('https://x/scene.json')).resolves.toBe('hello');
  });
  it('loadText 非 2xx 拒绝', async () => {
    const { wx } = fakeWx();
    wx.request.mockImplementation((o: any) => o.success({ statusCode: 404, data: '' }));
    const p = createMiniGamePlatform(wx);
    await expect(p.loadText('https://x/missing.json')).rejects.toThrow(/404/);
  });
  it('createPlatform 显式 force minigame 走小游戏实现', () => {
    const { wx } = fakeWx();
    const p = createPlatform({ force: 'minigame', wxApi: wx });
    expect(p).toBeInstanceOf(MiniGamePlatform);
  });
});
describe('detectPlatformKind 小游戏探测', () => {
  it('有 wx.createCanvas 且无 document 判定为 minigame', async () => {
    const g = globalThis as any;
    const prevWx = g.wx;
    const { wx } = fakeWx();
    g.wx = wx;
    try {
      const { detectPlatformKind } = await import('../src/factory/createPlatform');
      expect(detectPlatformKind()).toBe('minigame');
    } finally {
      if (prevWx === undefined) delete g.wx;
      else g.wx = prevWx;
    }
  });
});
