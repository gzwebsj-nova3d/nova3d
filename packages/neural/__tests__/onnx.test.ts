import { describe, it, expect } from 'vitest';
import { InferenceSession, Tensor, supportedOps, asInt64 } from '../src/index';
import { ProtoReader } from '../src/onnx/reader';
import {
  attr, graphProto, int64TensorProto, modelProto, node, packedFloat32,
  packedInt64, tensorProto, valueInfo, varint, str,
} from './helpers/onnxWriter';
const FLOAT = 1;                  
describe('ProtoReader', () => {
  it('varint / zigzag / float 解码', () => {
    const r = new ProtoReader(new Uint8Array([0x96, 0x01]));       
    expect(r.varint()).toBe(150);
    const r2 = new ProtoReader(new Uint8Array([0x03]));               
    expect(r2.zigzag()).toBe(-2);
    const f = new Uint8Array(4);
    new DataView(f.buffer).setFloat32(0, 3.5, true);
    const r3 = new ProtoReader(f);
    expect(r3.float()).toBe(3.5);
  });
  it('负 int64 补码解码', () => {
    expect(Number(asInt64(BigInt('0xFFFFFFFFFFFFFFFF')))).toBe(-1);
    expect(Number(asInt64(5n))).toBe(5);
  });
});
describe('Tensor 基础', () => {
  it('reshape 支持 0 / -1', () => {
    const t = Tensor.fromArray([1, 2, 3, 4, 5, 6], [2, 3], 'float32');
    expect(t.reshape([-1]).dims).toEqual([6]);
    expect(t.reshape([3, -1]).dims).toEqual([3, 2]);
    expect(t.reshape([0, 0]).dims).toEqual([2, 3]);            
    expect(() => t.reshape([-1, -1])).toThrow();
    expect(() => t.reshape([4, 4])).toThrow();
  });
  it('transpose 逆序默认与指定 perm', () => {
    const t = Tensor.fromArray([1, 2, 3, 4, 5, 6], [2, 3], 'float32');
    const t2 = t.transpose();         
    expect(t2.dims).toEqual([3, 2]);
    expect(t2.get([0, 0])).toBe(1);
    expect(t2.get([1, 0])).toBe(2);
    expect(t2.get([0, 1])).toBe(4);
    const t3 = t.transpose([1, 0]);
    expect(t3.get([2, 1])).toBe(6);
  });
  it('int64 存取', () => {
    const t = Tensor.fromArray([1, -2, 300000000000], [3], 'int64');
    expect(t.get([0])).toBe(1);
    expect(t.get([1])).toBe(-2);
    expect(t.get([2])).toBe(300000000000);
  });
});
describe('Gemm 模型（端到端）', () => {
  const model = buildGemmModel();
  it('解析出正确的输入输出元信息', () => {
    const session = InferenceSession.fromBytes(model);
    expect(session.inputNames).toEqual(['X']);
    expect(session.outputNames).toEqual(['Y']);
    expect(session.inputInfos[0].type.dims).toEqual([2, 3]);
    expect(session.producerName).toBe('nova3d-neural-tests');
    expect(session.opsets[0].version).toBe(17);
  });
  it('Y = X @ W^T + B 数值正确', () => {
    const session = InferenceSession.fromBytes(model);
    const x = Tensor.fromArray([1, 2, 3, 4, 5, 6], [2, 3], 'float32');
    const out = session.run({ X: x });
    const y = out['Y'];
    expect(y.dims).toEqual([2, 2]);
    expect(y.get([0, 0])).toBeCloseTo(5);
    expect(y.get([0, 1])).toBeCloseTo(7);
    expect(y.get([1, 0])).toBeCloseTo(11);
    expect(y.get([1, 1])).toBeCloseTo(13);
  });
  it('支持 {data, dims} 宽松 feed', () => {
    const session = InferenceSession.fromBytes(model);
    const out = session.run({ X: { data: [1, 2, 3, 4, 5, 6], dims: [2, 3] } });
    expect(out['Y'].get([1, 1])).toBeCloseTo(13);
  });
  it('缺少输入时报错', () => {
    const session = InferenceSession.fromBytes(model);
    expect(() => session.run({})).toThrow(/缺少模型输入 'X'/);
  });
});
describe('CNN 模型（Conv + MaxPool + Relu + Flatten + Gemm + Softmax）', () => {
  const model = buildCnnModel();
  it('全链路数值与概率和', () => {
    const session = InferenceSession.fromBytes(model);
    const x = Tensor.fromArray([1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 1, 3, 3], 'float32');
    const out = session.run({ X: x });
    const y = out['Y'];
    expect(y.dims).toEqual([1, 1]);
    expect(y.get([0, 0])).toBeCloseTo(1, 5);
  });
});
describe('ConvTranspose + LeakyRelu', () => {
  const model = buildDeconvModel();
  it('散射式转置卷积结果正确', () => {
    const session = InferenceSession.fromBytes(model);
    const x = Tensor.fromArray([1, -2, -3, 4], [1, 1, 2, 2], 'float32');
    const out = session.run({ X: x })['D'];
    expect(out.dims).toEqual([1, 1, 3, 3]);
    const expected = [1, -2, 0, -3, 5, -2, 0, -3, 4];
    expected.forEach((v, i) => expect(out.get([0, 0, Math.floor(i / 3), i % 3])).toBeCloseTo(v));
  });
  it('LeakyRelu 负值按 alpha 缩放', () => {
    const session = InferenceSession.fromBytes(model);
    const x = Tensor.fromArray([1, -2, -3, 4], [1, 1, 2, 2], 'float32');
    const out = session.run({ X: x })['Y2'];
    const expected = [1, -0.2, 0, -0.3, 5, -0.2, 0, -0.3, 4];
    expected.forEach((v, i) => expect(out.get([0, 0, Math.floor(i / 3), i % 3])).toBeCloseTo(v));
  });
});
describe('形状类算子（多输出图）', () => {
  const model = buildShapeOpsModel();
  it('Reshape / Transpose / Concat / Slice / Gather / Shape / Unsqueeze', () => {
    const session = InferenceSession.fromBytes(model);
    const x = Tensor.fromArray([1, 2, 3, 4, 5, 6], [2, 3], 'float32');
    const out = session.run({ X: x });
    expect(out['R'].dims).toEqual([6]);                               
    expect(out['T'].dims).toEqual([3, 2]);                           
    expect(out['T'].get([0, 1])).toBe(4);
    expect(out['C'].dims).toEqual([4, 3]);                            
    expect(out['C'].get([2, 0])).toBe(1);
    expect(out['S'].dims).toEqual([1, 3]);                              
    expect(out['S'].get([0, 2])).toBe(6);
    expect(out['G'].get([0, 0])).toBe(4);                                        
    expect(out['Sh'].dtype).toBe('int64');                    
    expect(out['Sh'].toNumberArray()).toEqual([2, 3]);
    expect(out['Sh32'].dtype).toBe('int32');                 
    expect(out['Sh32'].toNumberArray()).toEqual([2, 3]);
    expect(out['US'].dims).toEqual([1, 1, 1, 3]);                 
  });
  it('Reduce / ArgMax / ConstantOfShape / Range', () => {
    const session = InferenceSession.fromBytes(model);
    const x = Tensor.fromArray([1, 2, 3, 4, 5, 6], [2, 3], 'float32');
    const out = session.run({ X: x });
    expect(out['RM'].dims).toEqual([2, 1]);                                        
    expect(out['RM'].get([1, 0])).toBeCloseTo(5);
    expect(out['RS'].dims).toEqual([3]);                                             
    expect(out['RS'].get([2])).toBeCloseTo(9);
    expect(out['AM'].dims).toEqual([1, 3]);                           
    expect(out['AM'].get([0, 2])).toBe(1);
    expect(out['COS'].dims).toEqual([2, 2]);                               
    expect(out['COS'].get([1, 1])).toBe(0);
    expect(out['RG'].toNumberArray()).toEqual([0, 2, 4]);         
  });
});
describe('float16 初始化器解析', () => {
  it('半精度 raw_data 解码为 float32', () => {
    const t = tensorProto({ name: 'h', dims: [3], dtype: 'float16', data: [1, -2, 0.5] });
    const g = graphProto({ initializers: [t], outputs: [valueInfo('h', 10, [3])] });
    const session = InferenceSession.fromBytes(modelProto(g));
    const out = session.run({})['h'];
    expect(out.dtype).toBe('float16');
    expect(out.get([0])).toBeCloseTo(1);
    expect(out.get([1])).toBeCloseTo(-2);
    expect(out.get([2])).toBeCloseTo(0.5);
  });
});
describe('健壮性', () => {
  it('未实现算子给出可诊断错误', () => {
    const g = graphProto({
      nodes: [node({ opType: 'FooBar', inputs: [], outputs: ['Z'] })],
      outputs: [valueInfo('Z', FLOAT, [1])],
    });
    const session = InferenceSession.fromBytes(modelProto(g));
    expect(() => session.run({})).toThrow(/未实现的算子：FooBar/);
  });
  it('非 ONNX 字节流报错', () => {
    expect(() => InferenceSession.fromBytes(new Uint8Array([1, 2, 3, 4, 5]))).toThrow();
  });
  it('supportedOps 覆盖常用算子', () => {
    const ops = supportedOps();
    for (const op of ['Add', 'Conv', 'MatMul', 'Gemm', 'MaxPool', 'Softmax', 'Reshape', 'Transpose']) {
      expect(ops).toContain(op);
    }
  });
});
function buildGemmModel(): Uint8Array {
  const g = graphProto({
    name: 'gemm-test',
    nodes: [
      node({
        opType: 'Gemm',
        name: 'gemm0',
        inputs: ['X', 'W', 'B'],
        outputs: ['Y'],
        attrs: [attr.int('transB', 1)],
      }),
    ],
    initializers: [
      tensorProto({ name: 'W', dims: [2, 3], data: [1, 0, 1, 0, 1, 1] }),
      tensorProto({ name: 'B', dims: [2], data: [1, 2] }),
    ],
    inputs: [valueInfo('X', FLOAT, [2, 3])],
    outputs: [valueInfo('Y', FLOAT, [2, 2])],
  });
  return modelProto(g);
}
function buildCnnModel(): Uint8Array {
  const convW = tensorProto({ name: 'conv.W', dims: [1, 1, 2, 2], data: new Array(4).fill(1) });
  const convB = tensorProto({ name: 'conv.b', dims: [1], data: [0] });
  const wg = tensorProto({ name: 'fc.W', dims: [1, 1], data: [1] });
  const bg = tensorProto({ name: 'fc.b', dims: [1], data: [0] });
  const g = graphProto({
    name: 'cnn-test',
    nodes: [
      node({ opType: 'Conv', name: 'conv', inputs: ['X', 'conv.W', 'conv.b'], outputs: ['C1'] }),
      node({
        opType: 'MaxPool', name: 'pool', inputs: ['C1'], outputs: ['P1'],
        attrs: [attr.ints('kernel_shape', [2, 2]), attr.ints('strides', [2, 2])],
      }),
      node({ opType: 'Relu', name: 'relu', inputs: ['P1'], outputs: ['R1'] }),
      node({ opType: 'Flatten', name: 'flat', inputs: ['R1'], outputs: ['F1'], attrs: [attr.int('axis', 1)] }),
      node({ opType: 'Gemm', name: 'fc', inputs: ['F1', 'fc.W', 'fc.b'], outputs: ['G1'], attrs: [attr.int('transB', 1)] }),
      node({ opType: 'Softmax', name: 'sm', inputs: ['G1'], outputs: ['Y'], attrs: [attr.int('axis', 1)] }),
    ],
    initializers: [convW, convB, wg, bg],
    inputs: [valueInfo('X', FLOAT, [1, 1, 3, 3])],
    outputs: [valueInfo('Y', FLOAT, [1, 1])],
  });
  return modelProto(g);
}
function buildDeconvModel(): Uint8Array {
  const g = graphProto({
    name: 'deconv-test',
    nodes: [
      node({ opType: 'ConvTranspose', name: 'deconv', inputs: ['X', 'W'], outputs: ['D'] }),
      node({ opType: 'LeakyRelu', name: 'lrelu', inputs: ['D'], outputs: ['Y2'], attrs: [attr.float('alpha', 0.1)] }),
    ],
    initializers: [
      tensorProto({ name: 'W', dims: [1, 1, 2, 2], data: [1, 0, 0, 1] }),
    ],
    inputs: [valueInfo('X', FLOAT, [1, 1, 2, 2])],
    outputs: [valueInfo('D', FLOAT, [1, 1, 3, 3]), valueInfo('Y2', FLOAT, [1, 1, 3, 3])],
  });
  return modelProto(g);
}
function buildShapeOpsModel(): Uint8Array {
  const shape6 = int64TensorProto('shape6', [1], [6]);
  const starts = int64TensorProto('starts', [1], [1]);
  const ends = int64TensorProto('ends', [1], [3]);
  const axes0 = int64TensorProto('axes0', [1], [0]);
  const axes1 = int64TensorProto('axes1', [1], [1]);
  const axes02 = int64TensorProto('axes02', [2], [0, 2]);
  const idx = int64TensorProto('idx', [2], [1, 0]);
  const dims22 = int64TensorProto('dims22', [2], [2, 2]);
  const rStart = tensorProto({ name: 'r.start', dims: [1], data: [0] });
  const rLimit = tensorProto({ name: 'r.limit', dims: [1], data: [5] });
  const rDelta = tensorProto({ name: 'r.delta', dims: [1], data: [2] });
  const g = graphProto({
    name: 'shape-ops-test',
    nodes: [
      node({ opType: 'Reshape', name: 'reshape', inputs: ['X', 'shape6'], outputs: ['R'] }),
      node({ opType: 'Transpose', name: 'transpose', inputs: ['X'], outputs: ['T'] }),
      node({ opType: 'Concat', name: 'concat', inputs: ['X', 'X'], outputs: ['C'], attrs: [attr.int('axis', 0)] }),
      node({ opType: 'Slice', name: 'slice', inputs: ['X', 'starts', 'ends', 'axes0'], outputs: ['S'] }),
      node({ opType: 'Gather', name: 'gather', inputs: ['X', 'idx'], outputs: ['G'], attrs: [attr.int('axis', 0)] }),
      node({ opType: 'Shape', name: 'shape', inputs: ['X'], outputs: ['Sh'] }),
      node({ opType: 'Cast', name: 'cast', inputs: ['Sh'], outputs: ['Sh32'], attrs: [attr.int('to', 6)] }),
      node({ opType: 'Unsqueeze', name: 'unsqueeze', inputs: ['S', 'axes02'], outputs: ['US'] }),
      node({ opType: 'ReduceMean', name: 'rmean', inputs: ['X', 'axes1'], outputs: ['RM'], attrs: [attr.int('keepdims', 1)] }),
      node({ opType: 'ReduceSum', name: 'rsum', inputs: ['X', 'axes0'], outputs: ['RS'], attrs: [attr.int('keepdims', 0)] }),
      node({ opType: 'ArgMax', name: 'argmax', inputs: ['X'], outputs: ['AM'], attrs: [attr.int('axis', 0)] }),
      node({ opType: 'ConstantOfShape', name: 'cos', inputs: ['dims22'], outputs: ['COS'] }),
      node({ opType: 'Range', name: 'range', inputs: ['r.start', 'r.limit', 'r.delta'], outputs: ['RG'] }),
    ],
    initializers: [shape6, starts, ends, axes0, axes1, axes02, idx, dims22, rStart, rLimit, rDelta],
    inputs: [valueInfo('X', FLOAT, [2, 3])],
    outputs: [
      valueInfo('R', FLOAT, [6]),
      valueInfo('T', FLOAT, [3, 2]),
      valueInfo('C', FLOAT, [4, 3]),
      valueInfo('S', FLOAT, [1, 3]),
      valueInfo('G', FLOAT, [2, 3]),
      valueInfo('Sh', 7, [2]),
      valueInfo('Sh32', 6, [2]),
      valueInfo('US', FLOAT, [1, 1, 1, 3]),
      valueInfo('RM', FLOAT, [2, 1]),
      valueInfo('RS', FLOAT, [3]),
      valueInfo('AM', 7, [1, 3]),
      valueInfo('COS', FLOAT, [2, 2]),
      valueInfo('RG', FLOAT, [3]),
    ],
  });
  return modelProto(g);
}
describe('onnxWriter 编码器自检', () => {
  it('packed float32 → ProtoReader.packedFloats 往返', () => {
    const encoded = packedFloat32(4, [1.5, -2.25]);
    const r = new ProtoReader(new Uint8Array(encoded));
    const { field, wireType } = r.tag();
    expect(field).toBe(4);
    expect(r.packedFloats(wireType)).toEqual([1.5, -2.25]);
  });
  it('packed int64（含负数）→ ProtoReader.packedVarintsBig 往返', () => {
    const encoded = packedInt64(7, [1, -2, 12345678901234]);
    const r = new ProtoReader(new Uint8Array(encoded));
    const { field, wireType } = r.tag();
    expect(field).toBe(7);
    const vals = r.packedVarintsBig(wireType);
    expect(vals[0]).toBe(1n);
    expect(vals[1]).toBe(BigInt('18446744073709551614'));                  
    expect(vals[2]).toBe(12345678901234n);
  });
  it('string 字段往返', () => {
    const r = new ProtoReader(new Uint8Array(str(10, 'nova3d')));
    const { field } = r.tag();
    expect(field).toBe(10);
    expect(r.string()).toBe('nova3d');
  });
  it('varint 边界值', () => {
    const r = new ProtoReader(new Uint8Array(varint(2 ** 48)));
    expect(r.varint()).toBe(2 ** 48);
  });
});
