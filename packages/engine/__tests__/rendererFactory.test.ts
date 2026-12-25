import { describe, it, expect, vi } from 'vitest';
import { NullPlatform } from '@nova3d/platform';
import { Camera, CameraNode, type IRenderer, type RenderStats } from '@nova3d/core';
import { Engine } from '../src/control/Engine';
function makeFakeRenderer() {
  const render = vi.fn();
  const init = vi.fn(() => true);
  const renderer: IRenderer = {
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
    stats: { drawCalls: 0, triangles: 0, culled: 0 } as RenderStats,
    init,
    resize: vi.fn(),
    render,
    disposeGeometry: vi.fn(),
    disposeMaterial: vi.fn(),
    disposeAll: vi.fn(),
    setScissor: vi.fn()
  };
  return { renderer, render, init };
}
describe('渲染器工厂注入', () => {
  it('未注入时默认创建 WebGL 后端', () => {
    const engine = new Engine({ platform: new NullPlatform() });
    expect(engine.renderer.backendName).toMatch(/webgl/i);
  });
  it('注入的工厂决定 engine.renderer 实例，且只调用一次', () => {
    const { renderer } = makeFakeRenderer();
    const factory = vi.fn(() => renderer);
    const engine = new Engine({ platform: new NullPlatform(), rendererFactory: factory });
    expect(engine.renderer).toBe(renderer);
    expect(factory).toHaveBeenCalledTimes(1);
  });
  it('注入的假 renderer 在帧渲染中被调用', () => {
    const { renderer, render } = makeFakeRenderer();
    const engine = new Engine({ platform: new NullPlatform(), rendererFactory: () => renderer });
    const cameraNode = new CameraNode(new Camera('Test').setPerspective(50, 0.1, 100), 'TestCamera');
    engine.world.setMainCamera(cameraNode);
    (engine as unknown as { _render(): void })._render();
    expect(render).toHaveBeenCalledTimes(1);
    expect(render.mock.calls[0][0].camera).toBe(cameraNode.camera);
  });
  it('工厂只构造实例，init 由引擎统一调用（无双重初始化）', async () => {
    const { renderer, init } = makeFakeRenderer();
    const engine = new Engine({ platform: new NullPlatform(), rendererFactory: () => renderer });
    expect(init).not.toHaveBeenCalled();
    await engine.init().catch(() => undefined);
    expect(init).toHaveBeenCalledTimes(1);
  });
});
