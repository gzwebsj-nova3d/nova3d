import { describe, it, expect, vi } from 'vitest';
import { NullPlatform } from '@nova3d/platform';
import type { IRenderer } from '@nova3d/core';
import { Engine } from '../src/control/Engine';
function makeDisposableRenderer(): IRenderer {
  return {
    backendName: 'FakeBackend',
    initialized: true,
    capabilities: {
      glVersion: 0,
      maxTextureSize: 0,
      maxVertexAttributes: 0,
      floatTextures: false,
      vertexArrayObjects: false,
      instancing: false,
      uint32Indices: false
    },
    stats: { drawCalls: 0, triangles: 0, culled: 0, gpuObjects: 0, frameTimeMs: 0 },
    init: () => true,
    resize: () => {},
    render: () => {},
    disposeGeometry: () => {},
    disposeMaterial: () => {},
    disposeAll: vi.fn(),
    setScissor: () => {}
  };
}
describe('Engine 生命周期', () => {
  it('dispose 事件在 events.clear() 之前发出，订阅者能收到', () => {
    const engine = new Engine({
      platform: new NullPlatform(),
      rendererFactory: makeDisposableRenderer
    });
    const listener = vi.fn();
    engine.events.on('dispose', listener);
    engine.dispose();
    expect(listener).toHaveBeenCalledTimes(1);
  });
  it('dispose 事件发出时 world 与 renderer 仍可用', () => {
    const renderer = makeDisposableRenderer();
    const engine = new Engine({
      platform: new NullPlatform(),
      rendererFactory: () => renderer
    });
    const snapshot = vi.fn(() => {
      expect(engine.world.root).toBeDefined();
      expect(engine.renderer).toBe(renderer);
      expect(renderer.disposeAll).not.toHaveBeenCalled();
    });
    engine.events.on('dispose', snapshot);
    engine.dispose();
    expect(snapshot).toHaveBeenCalledTimes(1);
    expect(renderer.disposeAll).toHaveBeenCalledTimes(1);
  });
  it('dispose 幂等：重复调用不重复发事件', () => {
    const engine = new Engine({
      platform: new NullPlatform(),
      rendererFactory: makeDisposableRenderer
    });
    const listener = vi.fn();
    engine.events.on('dispose', listener);
    engine.dispose();
    engine.dispose();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
