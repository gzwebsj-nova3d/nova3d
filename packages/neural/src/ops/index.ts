import { Tensor } from '../tensor/Tensor';
import type { OnnxNode } from '../onnx/proto';
import {
  add, sub, mul, div, pow, min, max,
  relu, sigmoid, tanh, exp, log, sqrt, neg, abs, floor, ceil, leakyRelu,
} from './elementwise';
import { matMul, gemm, conv, convTranspose, maxPool, averagePool, globalPool, type ConvAttrs, type PoolAttrs } from './matmul';
import {
  reshape, transpose, concat, flatten, squeeze, unsqueeze, slice, gather, shape, expand,
  identity, cast, constant, constantOfShape, range, reduceOp, argMax, argMin,
  softmax, logSoftmax, batchNorm, type ConstantAttrs, type ReduceOptions,
} from './shape';
import { onnxDataTypeToDType } from '../tensor/dtype';
export type OpImpl = (node: OnnxNode, inputs: Tensor[]) => Tensor[];
function attrI(node: OnnxNode, name: string, fallback: number): number;
function attrI(node: OnnxNode, name: string, fallback: null): number | null;
function attrI(node: OnnxNode, name: string, fallback: number | null): number | null {
  const a = node.attributes.find((x) => x.name === name);
  return a?.i ?? fallback;
}
function attrInts(node: OnnxNode, name: string, fallback: number[] | null): number[] | null {
  const a = node.attributes.find((x) => x.name === name);
  if (a?.ints) return [...a.ints];
  return fallback;
}
function attrF(node: OnnxNode, name: string, fallback: number): number {
  const a = node.attributes.find((x) => x.name === name);
  return a?.f ?? fallback;
}
function needInput(inputs: Tensor[], index: number, op: string, name = 'required'): Tensor {
  const t = inputs[index];
  if (!t) throw new Error(`${op} 缺少第 ${index} 个输入（${name}）`);
  return t;
}
function requireShapeTensor(t: Tensor, op: string, which: string): Tensor {
  if (t.dtype !== 'int64' && t.dtype !== 'int32') {
    throw new Error(`${op} 的 ${which} 需要整数张量，得到 ${t.dtype}`);
  }
  return t;
}
function intArray(t: Tensor, op: string, which: string): number[] {
  requireShapeTensor(t, op, which);
  return t.toNumberArray();
}
function poolAttrs(node: OnnxNode): PoolAttrs {
  const kernelShape = attrInts(node, 'kernel_shape', null);
  if (!kernelShape) throw new Error(`${node.opType} 缺少 kernel_shape 属性`);
  return {
    kernelShape,
    strides: attrInts(node, 'strides', [1, 1])!,
    pads: attrInts(node, 'pads', [0, 0, 0, 0])!,
    ceilMode: attrI(node, 'ceil_mode', 0) === 1,
    countIncludePad: attrI(node, 'count_include_pad', 1) === 1,
  };
}
function convAttrs(node: OnnxNode): ConvAttrs {
  return {
    kernelShape: attrInts(node, 'kernel_shape', null),
    strides: attrInts(node, 'strides', [1, 1])!,
    pads: attrInts(node, 'pads', [0, 0, 0, 0])!,
    dilations: attrInts(node, 'dilations', [1, 1])!,
    group: attrI(node, 'group', 1),
  };
}
function reduceOptions(node: OnnxNode, inputs: Tensor[]): ReduceOptions {
  const axesInput = inputs[1];
  const axes = axesInput
    ? intArray(axesInput, node.opType, 'axes')
    : attrInts(node, 'axes', null);
  return {
    axes,
    keepdims: attrI(node, 'keepdims', 1) === 1,
    noopWithEmptyAxes: attrI(node, 'noop_with_empty_axes', 0) === 1,
  };
}
function constantAttrs(node: OnnxNode): ConstantAttrs {
  const t = node.attributes.find((x) => x.name === 'value');
  return {
    value: t?.t ? { dims: t.t.dims, dtype: t.t.dtype, data: t.t.data } : undefined,
    valueFloat: node.attributes.find((x) => x.name === 'value_float')?.f,
    valueFloats: node.attributes.find((x) => x.name === 'value_floats')?.floats,
    valueInt: node.attributes.find((x) => x.name === 'value_int')?.i,
    valueInts: node.attributes.find((x) => x.name === 'value_ints')?.ints,
  };
}
export const OPS: Record<string, OpImpl> = {
  Add: (_n, i) => [add(needInput(i, 0, 'Add'), needInput(i, 1, 'Add'))],
  Sub: (_n, i) => [sub(needInput(i, 0, 'Sub'), needInput(i, 1, 'Sub'))],
  Mul: (_n, i) => [mul(needInput(i, 0, 'Mul'), needInput(i, 1, 'Mul'))],
  Div: (_n, i) => [div(needInput(i, 0, 'Div'), needInput(i, 1, 'Div'))],
  Pow: (_n, i) => [pow(needInput(i, 0, 'Pow'), needInput(i, 1, 'Pow'))],
  Min: (_n, i) => [min(needInput(i, 0, 'Min'), needInput(i, 1, 'Min'))],
  Max: (_n, i) => [max(needInput(i, 0, 'Max'), needInput(i, 1, 'Max'))],
  Relu: (_n, i) => [relu(needInput(i, 0, 'Relu'))],
  Sigmoid: (_n, i) => [sigmoid(needInput(i, 0, 'Sigmoid'))],
  Tanh: (_n, i) => [tanh(needInput(i, 0, 'Tanh'))],
  Exp: (_n, i) => [exp(needInput(i, 0, 'Exp'))],
  Log: (_n, i) => [log(needInput(i, 0, 'Log'))],
  Sqrt: (_n, i) => [sqrt(needInput(i, 0, 'Sqrt'))],
  Neg: (_n, i) => [neg(needInput(i, 0, 'Neg'))],
  Abs: (_n, i) => [abs(needInput(i, 0, 'Abs'))],
  Floor: (_n, i) => [floor(needInput(i, 0, 'Floor'))],
  Ceil: (_n, i) => [ceil(needInput(i, 0, 'Ceil'))],
  LeakyRelu: (n, i) => [leakyRelu(needInput(i, 0, 'LeakyRelu'), attrF(n, 'alpha', 0.01))],
  MatMul: (_n, i) => [matMul(needInput(i, 0, 'A'), needInput(i, 1, 'B'))],
  Gemm: (n, i) => [gemm(
    needInput(i, 0, 'A'),
    needInput(i, 1, 'B'),
    i[2] ?? null,
    {
      alpha: attrF(n, 'alpha', 1),
      beta: attrF(n, 'beta', 1),
      transA: attrI(n, 'transA', 0) === 1,
      transB: attrI(n, 'transB', 0) === 1,
    },
  )],
  Conv: (n, i) => {
    const attrs = convAttrs(n);
    if (attrs.kernelShape === null) {
      attrs.kernelShape = needInput(i, 1, 'W').dims.slice(2);
    }
    return [conv(needInput(i, 0, 'X'), needInput(i, 1, 'W'), i[2] ?? null, attrs)];
  },
  ConvTranspose: (n, i) => {
    const attrs = convAttrs(n);
    if (attrs.kernelShape === null) {
      attrs.kernelShape = needInput(i, 1, 'W').dims.slice(2);
    }
    const outputPadding = attrInts(n, 'output_padding', [0, 0])!;
    return [convTranspose(needInput(i, 0, 'X'), needInput(i, 1, 'W'), i[2] ?? null, attrs, outputPadding)];
  },
  MaxPool: (n, i) => [maxPool(needInput(i, 0, 'X'), poolAttrs(n))],
  AveragePool: (n, i) => [averagePool(needInput(i, 0, 'X'), poolAttrs(n))],
  GlobalAveragePool: (_n, i) => [globalPool(needInput(i, 0, 'X'), 'avg')],
  GlobalMaxPool: (_n, i) => [globalPool(needInput(i, 0, 'X'), 'max')],
  Softmax: (n, i) => [softmax(needInput(i, 0, 'X'), attrI(n, 'axis', -1))],
  LogSoftmax: (n, i) => [logSoftmax(needInput(i, 0, 'X'), attrI(n, 'axis', -1))],
  BatchNormalization: (n, i) => [batchNorm(
    needInput(i, 0, 'X'),
    needInput(i, 1, 'scale'),
    needInput(i, 2, 'B'),
    needInput(i, 3, 'mean'),
    needInput(i, 4, 'var'),
    attrF(n, 'epsilon', 1e-5),
  )],
  Reshape: (_n, i) => [reshape(needInput(i, 0, 'X'), requireShapeTensor(needInput(i, 1, 'shape'), 'Reshape', 'shape'))],
  Transpose: (n, i) => [transpose(needInput(i, 0, 'X'), attrInts(n, 'perm', null) ?? undefined)],
  Concat: (n, i) => [concat(i.filter(Boolean), attrI(n, 'axis', 1))],
  Flatten: (n, i) => [flatten(needInput(i, 0, 'X'), attrI(n, 'axis', 1))],
  Squeeze: (n, i) => {
    const axesInput = i[1];
    return [squeeze(needInput(i, 0, 'X'), axesInput ? intArray(axesInput, 'Squeeze', 'axes') : attrInts(n, 'axes', null))];
  },
  Unsqueeze: (n, i) => {
    const axesInput = i[1];
    return [unsqueeze(needInput(i, 0, 'X'), axesInput ? intArray(axesInput, 'Unsqueeze', 'axes') : (attrInts(n, 'axes', null) ?? []))];
  },
  Slice: (n, i) => {
    const x = needInput(i, 0, 'X');
    if (i.length >= 3) {
      const starts = intArray(needInput(i, 1, 'starts'), 'Slice', 'starts');
      const ends = intArray(needInput(i, 2, 'ends'), 'Slice', 'ends');
      const axes = i[3] ? intArray(i[3], 'Slice', 'axes') : null;
      const steps = i[4] ? intArray(i[4], 'Slice', 'steps') : null;
      return [slice(x, starts, ends, axes, steps)];
    }
    const starts = attrInts(n, 'starts', null);
    const ends = attrInts(n, 'ends', null);
    const axes = attrInts(n, 'axes', null);
    if (starts === null || ends === null) throw new Error('Slice 缺少 starts/ends');
    return [slice(x, starts, ends, axes, null)];
  },
  Gather: (n, i) => [gather(
    needInput(i, 0, 'X'),
    requireShapeTensor(needInput(i, 1, 'indices'), 'Gather', 'indices'),
    attrI(n, 'axis', 0),
  )],
  Shape: (_n, i) => {
    const start = i[1] ? intArray(i[1], 'Shape', 'start')[0] : null;
    const end = i[2] ? intArray(i[2], 'Shape', 'end')[0] : null;
    return [shape(needInput(i, 0, 'X'), start, end)];
  },
  Expand: (_n, i) => [expand(needInput(i, 0, 'X'), requireShapeTensor(needInput(i, 1, 'shape'), 'Expand', 'shape'))],
  Identity: (_n, i) => [identity(needInput(i, 0, 'X'))],
  Cast: (n, i) => [cast(needInput(i, 0, 'X'), onnxDataTypeToDType(attrI(n, 'to', 1)))],
  Constant: (n) => [constant(constantAttrs(n))],
  ConstantOfShape: (n, i) => {
    const v = n.attributes.find((x) => x.name === 'value');
    return [constantOfShape(
      requireShapeTensor(needInput(i, 0, 'shape'), 'ConstantOfShape', 'shape'),
      v?.t ? { dims: v.t.dims, dtype: v.t.dtype, data: v.t.data } : undefined,
    )];
  },
  Range: (_n, i) => [range(needInput(i, 0, 'start'), needInput(i, 1, 'limit'), needInput(i, 2, 'delta'))],
  ReduceSum: (n, i) => [reduceOp(needInput(i, 0, 'X'), reduceOptions(n, i), 'sum')],
  ReduceMean: (n, i) => [reduceOp(needInput(i, 0, 'X'), reduceOptions(n, i), 'mean')],
  ReduceMax: (n, i) => [reduceOp(needInput(i, 0, 'X'), reduceOptions(n, i), 'max')],
  ReduceMin: (n, i) => [reduceOp(needInput(i, 0, 'X'), reduceOptions(n, i), 'min')],
  ArgMax: (n, i) => [argMax(needInput(i, 0, 'X'), attrI(n, 'axis', 0), attrI(n, 'keepdims', 1) === 1, attrI(n, 'select_last_index', 0) === 1)],
  ArgMin: (n, i) => [argMin(needInput(i, 0, 'X'), attrI(n, 'axis', 0), attrI(n, 'keepdims', 1) === 1, attrI(n, 'select_last_index', 0) === 1)],
};
export function supportedOps(): string[] {
  return Object.keys(OPS).sort();
}
