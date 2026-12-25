import { describe, it, expect } from 'vitest';
import { encodeNbw, decodeNbw, isNbw, NBW_MAGIC } from '../src/weights';
import { NeuralEngine } from '../src/engine';
import { TextTo3DModel } from '../src/models/textModel';
import { ImageTo3DModel } from '../src/models/imageModel';
import { seedRng } from '../src/nn';
describe('NBW 权重容器', () => {
  it('往返编码/解码保持参数一致', () => {
    const params = {
      'fc1.weight': { shape: [4, 3], data: [1.5, -2.25, 0, 3.75, 1e-6, 7, 8, 9, 10, 11, 12, 13] },
      'fc1.bias': { shape: [4], data: [0.1, 0.2, 0.3, 0.4] },
      'embed.weight': { shape: [2, 2], data: [100, -100, 0.5, -0.5] },
    };
    const bytes = encodeNbw(params, { model: 'text-to-3d', config: { hidden: 128 } });
    expect(isNbw(bytes)).toBe(true);
    const decoded = decodeNbw(bytes);
    expect(decoded.architecture?.model).toBe('text-to-3d');
    expect(decoded.architecture?.config.hidden).toBe(128);
    expect(Object.keys(decoded.params).sort()).toEqual(['embed.weight', 'fc1.bias', 'fc1.weight']);
    const w = decoded.params['fc1.weight'];
    expect(w.shape).toEqual([4, 3]);
    expect(w.data.length).toBe(12);
    for (let i = 0; i < 12; i++) expect(w.data[i]).toBeCloseTo(params['fc1.weight'].data[i], 5);
  });
  it('空参数与空架构也能往返', () => {
    const bytes = encodeNbw({});
    expect(isNbw(bytes)).toBe(true);
    const d = decodeNbw(bytes);
    expect(Object.keys(d.params).length).toBe(0);
    expect(d.architecture).toBeUndefined();
  });
  it('损坏字节抛错（magic/越界）', () => {
    expect(() => decodeNbw(new Uint8Array(8))).toThrow();
    const bad = new Uint8Array(64);
    new DataView(bad.buffer).setUint32(0, NBW_MAGIC + 1, true);
    expect(() => decodeNbw(bad)).toThrow(/magic/);
    const good = encodeNbw({ w: { shape: [2], data: [1, 2] } });
    const dv = new DataView(good.buffer);
    dv.setUint32(4, 1 << 20, true);
    expect(() => decodeNbw(good)).toThrow(/越界/);
    const good2 = encodeNbw({ w: { shape: [2], data: [1, 2] } });
    const header = JSON.parse(new TextDecoder().decode(good2.subarray(8, 8 + new DataView(good2.buffer).getUint32(4, true))));
    header.params.w.length = 999;
    const hjson = new TextEncoder().encode(JSON.stringify(header));
    const out = new Uint8Array(8 + hjson.length + 8);
    new DataView(out.buffer).setUint32(0, NBW_MAGIC, true);
    new DataView(out.buffer).setUint32(4, hjson.length, true);
    out.set(hjson, 8);
    expect(() => decodeNbw(out)).toThrow(/越界/);
  });
  it('isNbw 对 JSON 字节返回 false', () => {
    const json = new TextEncoder().encode('{"format":"nova3d-neural3d-weights"}');
    expect(isNbw(json)).toBe(false);
  });
  it('Float16 往返：体积减半，误差在半精度容差内', () => {
    const values = [0.5, -1.25, 3.14159, 1e-4, -0.001, 65504, 1e-8, 0, 123.456];
    const params = { w: { shape: [values.length], data: values }, b: { shape: [1], data: [42] } };
    const f32 = encodeNbw(params);
    const f16 = encodeNbw(params, undefined, { float16: true });
    expect(f16.byteLength).toBeLessThan(f32.byteLength);
    const big = new Float32Array(4096).map((_, i) => Math.sin(i * 0.01));
    const bf32 = encodeNbw({ w: { shape: [4096], data: big } });
    const bf16 = encodeNbw({ w: { shape: [4096], data: big } }, undefined, { float16: true });
    expect(bf16.byteLength).toBeLessThan(bf32.byteLength * 0.55);
    expect(bf16.byteLength - bf32.byteLength / 2).toBeGreaterThan(0);
    const d = decodeNbw(f16);
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      const tol = Math.abs(v) > 1e-3 ? Math.abs(v) * 1e-3 + 1e-7 : 1e-6;
      expect(Math.abs(d.params.w.data[i] - v)).toBeLessThanOrEqual(tol);
    }
    expect(d.params.b.data[0]).toBeCloseTo(42, 3);
    seedRng(42);
    const model = new TextTo3DModel({ embedDim: 16, hidden: 48, layers: 2 });
    const engine = NeuralEngine.fromWeights(
      encodeNbw(model.stateDict(), { model: 'text-to-3d', config: { embedDim: 16, hidden: 48, layers: 2 } }, { float16: true })
    );
    expect(engine.info.paramCount).toBeGreaterThan(0);
    expect(engine.textToSpec('一辆红色的汽车').parts.length).toBeGreaterThan(0);
  });
  it('float16 特殊值：Inf/大数溢出与零处理', () => {
    const f32ToF16Bits = (v: number) => {
      const d = decodeNbw(encodeNbw({ w: { shape: [1], data: [v] } }, undefined, { float16: true }));
      return d.params.w.data[0];
    };
    expect(f32ToF16Bits(1e5)).toBe(Infinity);                  
    expect(f32ToF16Bits(-1e5)).toBe(-Infinity);
    expect(f32ToF16Bits(0)).toBe(0);
    expect(f32ToF16Bits(-0)).toBe(-0);
    expect(f32ToF16Bits(NaN)).toBeNaN();
    expect(f32ToF16Bits(Infinity)).toBe(Infinity);
  });
});
describe('NeuralEngine', () => {
  it('NBW 字节加载 text-to-3d 并完成 textToSpec 前向', () => {
    seedRng(42);
    const model = new TextTo3DModel({ embedDim: 16, hidden: 48, layers: 2 });
    const dict = model.stateDict();
    const bytes = encodeNbw(dict, { model: 'text-to-3d', config: { embedDim: 16, hidden: 48, layers: 2 } });
    const engine = NeuralEngine.fromWeights(bytes);
    expect(engine.info.architecture?.model).toBe('text-to-3d');
    expect(engine.info.paramCount).toBeGreaterThan(0);
    const spec = engine.textToSpec('一辆红色的汽车');
    expect(spec.parts.length).toBeGreaterThan(0);
    for (const p of spec.parts) {
      expect(p.scale.every((v) => v > 0)).toBe(true);
    }
  });
  it('旧 JSON 权重也能加载（兼容路径）', () => {
    seedRng(7);
    const model = new TextTo3DModel({ embedDim: 16, hidden: 48, layers: 2 });
    const dict = model.stateDict();
    const payload = {
      format: 'nova3d-neural3d-weights',
      version: 2,
      architecture: { model: 'text-to-3d', config: { embedDim: 16, hidden: 48, layers: 2 } },
      params: dict,
    };
    const engine = NeuralEngine.fromWeights(JSON.stringify(payload));
    const spec = engine.textToSpec('蓝色球体');
    expect(spec.parts.length).toBeGreaterThan(0);
  });
  it('NBW 加载 image-to-3d 并完成 imageToSpec 前向', () => {
    seedRng(9);
    const model = new ImageTo3DModel({ baseChannels: 8, hidden: 64 });
    const dict = model.stateDict();
    const bytes = encodeNbw(dict, { model: 'image-to-3d', config: { baseChannels: 8, hidden: 64 } });
    const engine = NeuralEngine.fromWeights(bytes);
    expect(engine.info.architecture?.model).toBe('image-to-3d');
    const rgba = new Uint8Array(8 * 8 * 4);
    for (let i = 0; i < rgba.length; i += 4) { rgba[i] = 220; rgba[i + 1] = 60; rgba[i + 2] = 40; rgba[i + 3] = 255; }
    const spec = engine.imageToSpec({ width: 8, height: 8, rgba });
    expect(spec.parts.length).toBeGreaterThan(0);
    const p0 = spec.parts[0].color;
    expect(p0[0]).toBeGreaterThan(p0[1]);
  });
  it('模型类型不匹配时报错清晰', () => {
    const bytes = encodeNbw({}, { model: 'image-to-3d', config: {} });
    const engine = NeuralEngine.fromWeights(bytes);
    expect(() => engine.textToSpec('x')).toThrow(/不是 text-to-3d/);
  });
});
