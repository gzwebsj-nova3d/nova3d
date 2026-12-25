import { describe, it, expect } from 'vitest';
import { detectGPUInfo } from '../src/gl/GPUInfo';
import type { GLContext } from '../src/gl/GLContext';
const UNMASKED_VENDOR_WEBGL = 0x9245;
const UNMASKED_RENDERER_WEBGL = 0x9246;
function makeGL(options: {
  vendor?: string;
  renderer?: string;
  unmaskedVendor?: string;
  unmaskedRenderer?: string;
  extError?: boolean;
} = {}): GLContext {
  const params: Record<number, string> = {
    0x1f00: options.vendor ?? 'WebKit',                 
    0x1f01: options.renderer ?? 'WebKit WebGL'            
  };
  if (options.unmaskedVendor !== undefined) params[UNMASKED_VENDOR_WEBGL] = options.unmaskedVendor;
  if (options.unmaskedRenderer !== undefined) params[UNMASKED_RENDERER_WEBGL] = options.unmaskedRenderer;
  const gl = {
    VENDOR: 0x1f00,
    RENDERER: 0x1f01,
    getParameter: (name: number) => params[name] ?? null,
    getExtension: (name: string) => {
      if (name !== 'WEBGL_debug_renderer_info') return null;
      if (options.extError) throw new Error('blocked by privacy mode');
      return options.unmaskedVendor !== undefined || options.unmaskedRenderer !== undefined
        ? { UNMASKED_VENDOR_WEBGL, UNMASKED_RENDERER_WEBGL }
        : null;
    }
  };
  return gl as unknown as GLContext;
}
describe('detectGPUInfo 显卡探测', () => {
  it('读到未遮蔽独显型号时标记 unmasked 且非软件渲染', () => {
    const info = detectGPUInfo(makeGL({
      vendor: 'WebKit',
      renderer: 'WebKit WebGL',
      unmaskedVendor: 'NVIDIA Corporation',
      unmaskedRenderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 Direct3D11 vs_5_0 ps_5_0)'
    }));
    expect(info.vendor).toBe('NVIDIA Corporation');
    expect(info.renderer).toContain('RTX 4080');
    expect(info.unmasked).toBe(true);
    expect(info.software).toBe(false);
    expect(info.kind).toBe('discrete');
  });
  it('识别集显并标记 kind=integrated', () => {
    const info = detectGPUInfo(makeGL({
      vendor: 'WebKit',
      renderer: 'WebKit WebGL',
      unmaskedVendor: 'Google Inc. (Intel)',
      unmaskedRenderer: 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)'
    }));
    expect(info.software).toBe(false);
    expect(info.kind).toBe('integrated');
  });
  it('识别 SwiftShader 软件渲染', () => {
    const info = detectGPUInfo(makeGL({
      unmaskedVendor: 'Google Inc.',
      unmaskedRenderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))'
    }));
    expect(info.software).toBe(true);
    expect(info.unmasked).toBe(true);
    expect(info.kind).toBe('software');
  });
  it('识别 llvmpipe 与 Microsoft Basic Render Driver', () => {
    expect(detectGPUInfo(makeGL({ unmaskedRenderer: 'Mesa llvmpipe (LLVM 15.0)' })).software).toBe(true);
    expect(detectGPUInfo(makeGL({ renderer: 'Microsoft Basic Render Driver' })).software).toBe(true);
  });
  it('扩展不可用/被禁用时降级到泛化值，unmasked=false', () => {
    const info = detectGPUInfo(makeGL({ vendor: 'WebKit', renderer: 'WebKit WebGL' }));
    expect(info.vendor).toBe('WebKit');
    expect(info.renderer).toBe('WebKit WebGL');
    expect(info.unmasked).toBe(false);
    expect(info.software).toBe(false);
  });
  it('读取扩展抛错时安全降级而不崩溃', () => {
    const info = detectGPUInfo(makeGL({
      vendor: 'WebKit',
      renderer: 'WebKit WebGL',
      extError: true,
      unmaskedRenderer: 'should not be used'
    }));
    expect(info.unmasked).toBe(false);
    expect(info.renderer).toBe('WebKit WebGL');
  });
});
