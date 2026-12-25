import { describe, it, expect, vi } from 'vitest';
import type { IRenderer, RenderStats } from '@nova3d/core';
import { MiniGamePlatform } from '@nova3d/platform';
import { createMiniGameBridge } from '../src/bridge/MiniGameBridge';
function fakeWx() {
  return {
    createCanvas: () => ({ width: 0, height: 0 }),
    getSystemInfoSync: () => ({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 }),
    onHide: vi.fn(),
    onShow: vi.fn(),
    onTouchStart: vi.fn(),
    onTouchMove: vi.fn(),
    onTouchEnd: vi.fn(),
    onTouchCancel: vi.fn()
  };
}
function makeFakeRenderer(): IRenderer {
  return {
    backendName: 'FakeMiniGameBackend',
    initialized: true,
    capabilities: {
      glVersion: 2,
      maxTextureSize: 2048,
      maxVertexAttributes: 8,
      floatTextures: false,
      vertexArrayObjects: true,
      instancing: true,
      uint32Indices: false
    },
    stats: { drawCalls: 0, triangles: 0, culled: 0 } as RenderStats,
    init: () => true,
    resize: vi.fn(),
    render: vi.fn(),
    disposeGeometry: vi.fn(),
    disposeMaterial: vi.fn(),
    disposeAll: vi.fn(),
    setScissor: vi.fn()
  };
}
describe('MiniGameBridge 对接门面', () => {
  it('创建 MiniGamePlatform 并注入引擎，无需全局 wx', async () => {
    const wx = fakeWx();
    const bridge = createMiniGameBridge({
      wxApi: wx,
      rendererFactory: () => makeFakeRenderer()
    });
    expect(bridge.platform).toBeInstanceOf(MiniGamePlatform);
    expect(bridge.platform.kind).toBe('minigame');
    await bridge.init();
    expect(bridge.engine.stats).toBeDefined();
    bridge.dispose();
  });
  it('onReady 回调在 init 时执行，可装配场景', async () => {
    const wx = fakeWx();
    const onReady = vi.fn();
    const bridge = createMiniGameBridge({
      wxApi: wx,
      rendererFactory: () => makeFakeRenderer(),
      onReady
    });
    await bridge.init();
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledWith(bridge.engine);
    bridge.dispose();
  });
  it('onTouch 订阅链路可用，getStats 返回统计', async () => {
    const wx = fakeWx();
    const bridge = createMiniGameBridge({
      wxApi: wx,
      rendererFactory: () => makeFakeRenderer()
    });
    await bridge.init();
    const seen: any[] = [];
    const sub = bridge.onTouch((e) => seen.push(e));
    bridge.engine.onTouch.emit({ type: 'touchstart', touches: [], changedTouches: [] });
    expect(seen).toHaveLength(1);
    sub.dispose();
    const stats = bridge.getStats();
    expect(stats).not.toBeNull();
    expect(stats?.backend).toBe('FakeMiniGameBackend');
    expect(stats?.glVersion).toBe(2);
    bridge.dispose();
  });
  it('dispose 后 getStats 返回 null，重复 dispose 安全', async () => {
    const wx = fakeWx();
    const bridge = createMiniGameBridge({
      wxApi: wx,
      rendererFactory: () => makeFakeRenderer()
    });
    await bridge.init();
    bridge.dispose();
    expect(bridge.getStats()).toBeNull();
    expect(() => bridge.dispose()).not.toThrow();
  });
});
