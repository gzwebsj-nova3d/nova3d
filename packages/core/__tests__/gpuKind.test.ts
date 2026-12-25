import { describe, it, expect } from 'vitest';
import { classifyGPU, gpuKindLabel } from '../src/render/gpuKind';
describe('classifyGPU 显卡分类', () => {
  it('识别 NVIDIA 独显（含 ANGLE 型号串）', () => {
    expect(classifyGPU('ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 Direct3D11 vs_5_0 ps_5_0)', 'Google Inc. (NVIDIA)'))
      .toBe('discrete');
    expect(classifyGPU('NVIDIA GeForce GTX 1050 Ti', 'NVIDIA Corporation')).toBe('discrete');
    expect(classifyGPU('Quadro RTX 5000')).toBe('discrete');
  });
  it('识别 AMD 与 Intel Arc 独显', () => {
    expect(classifyGPU('AMD Radeon RX 7800 XT')).toBe('discrete');
    expect(classifyGPU('Radeon Pro WX 7100')).toBe('discrete');
    expect(classifyGPU('Intel(R) Arc(TM) A770 Graphics')).toBe('discrete');
  });
  it('识别 Intel 集成显卡（不被 Intel 厂商名误判为独显）', () => {
    expect(classifyGPU('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)', 'Google Inc. (Intel)'))
      .toBe('integrated');
    expect(classifyGPU('Intel(R) HD Graphics 4000')).toBe('integrated');
    expect(classifyGPU('Intel Iris Xe Graphics')).toBe('integrated');
  });
  it('识别 AMD APU 集显', () => {
    expect(classifyGPU('AMD Radeon Graphics', 'AMD')).toBe('integrated');
    expect(classifyGPU('AMD Radeon(TM) Graphics')).toBe('integrated');
  });
  it('识别软件渲染', () => {
    expect(classifyGPU('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))', 'Google Inc.')).toBe('software');
    expect(classifyGPU('Mesa llvmpipe (LLVM 15.0)')).toBe('software');
    expect(classifyGPU('Microsoft Basic Render Driver')).toBe('software');
  });
  it('型号被隐藏时返回 unknown', () => {
    expect(classifyGPU('WebKit WebGL', 'WebKit')).toBe('unknown');
    expect(classifyGPU('', '')).toBe('unknown');
    expect(classifyGPU('ANGLE (unknown)')).toBe('unknown');
  });
  it('软件渲染优先于厂商特征', () => {
    expect(classifyGPU('SwiftShader NVIDIA compatibility layer', 'Google')).toBe('software');
  });
  it('中文标签映射', () => {
    expect(gpuKindLabel('discrete')).toBe('独立显卡');
    expect(gpuKindLabel('integrated')).toBe('集成显卡');
    expect(gpuKindLabel('software')).toBe('软件渲染');
    expect(gpuKindLabel('unknown')).toBe('未知显卡');
  });
});
