import { Tensor, prod, broadcastShape } from '../tensor/Tensor';
import { allocate, readNumber, writeNumber, dtypeSize, float32ToHalf, halfToFloat32, type DType, type TensorData } from '../tensor/dtype';
export function reshape(x: Tensor, shapeTensor: Tensor): Tensor {
  const dims = toNumberArray(shapeTensor);
  return x.reshape(dims);
}
export function flatten(x: Tensor, axis: number): Tensor {
  const ax = normalizeAxis(axis, x.ndim);
  const outer = prod(x.dims.slice(0, ax));
  const inner = prod(x.dims.slice(ax));
  return x.reshape([outer, inner]);
}
export function transpose(x: Tensor, perm?: number[]): Tensor {
  return x.transpose(perm);
}
export function concat(inputs: Tensor[], axis: number): Tensor {
  if (inputs.length === 0) throw new Error('Concat 需要至少一个输入');
  const ax = normalizeAxis(axis, inputs[0].ndim);
  const dims = inputs[0].dims.slice();
  for (const t of inputs.slice(1)) {
    if (t.ndim !== inputs[0].ndim) throw new Error('Concat 输入维度不一致');
    for (let i = 0; i < t.ndim; i++) {
      if (i === ax) continue;
      if (t.dims[i] !== dims[i]) throw new Error(`Concat 非拼接维不匹配：dim ${i} ${t.dims[i]} vs ${dims[i]}`);
    }
  }
  dims[ax] = inputs.reduce((s, t) => s + t.dims[ax], 0);
  const out = allocate(inputs[0].dtype, prod(dims));
  const outer = prod(dims.slice(0, ax));
  const inner = prod(dims.slice(ax + 1));
  let axisOffset = 0;
  for (const t of inputs) {
    const count = t.dims[ax];
    for (let o = 0; o < outer; o++) {
      for (let a = 0; a < count; a++) {
        const srcStart = (o * count + a) * inner;
        const dstStart = (o * dims[ax] + axisOffset + a) * inner;
        copyInto(out, dstStart, t.data, srcStart, inner);
      }
    }
    axisOffset += count;
  }
  return new Tensor(out, dims, { dtype: inputs[0].dtype });
}
function copyInto(dst: TensorDataForCopy, dstOff: number, src: TensorDataForCopy, srcOff: number, count: number): void {
  for (let i = 0; i < count; i++) dst[dstOff + i] = src[srcOff + i] as never;
}
type TensorDataForCopy = Parameters<typeof writeNumber>[0];
export function squeeze(x: Tensor, axes: number[] | null): Tensor {
  const dims = x.dims.slice();
  const targets = axes ? axes.map((a) => normalizeAxis(a, x.ndim)) : dims.map((_, i) => i);
  const squeezeSet = new Set<number>(targets);
  const out: number[] = [];
  for (let i = 0; i < dims.length; i++) {
    if (squeezeSet.has(i)) {
      if (dims[i] !== 1) throw new Error(`Squeeze 仅能压掉尺寸 1 的维：dim ${i} = ${dims[i]}`);
    } else {
      out.push(dims[i]);
    }
  }
  return x.reshape(out);
}
export function unsqueeze(x: Tensor, axes: number[]): Tensor {
  const rank = x.ndim + axes.length;
  const set = new Set<number>(axes.map((a) => normalizeAxis(a, rank)));
  if (set.size !== axes.length) throw new Error('Unsqueeze axes 重复');
  const out: number[] = [];
  let src = 0;
  for (let i = 0; i < rank; i++) {
    if (set.has(i)) out.push(1);
    else out.push(x.dims[src++]);
  }
  return x.reshape(out);
}
export function slice(
  x: Tensor,
  starts: number[], ends: number[],
  axesIn: number[] | null, steps: number[] | null,
): Tensor {
  const rank = x.ndim;
  const axes = (axesIn ?? x.dims.map((_, i) => i)).map((a) => normalizeAxis(a, rank));
  const st = steps ?? axes.map(() => 1);
  if (st.some((s) => s <= 0)) throw new Error('Slice step 必须为正（负步长未实现）');
  const startArr = new Array<number>(rank).fill(0);
  const countArr = new Array<number>(rank).fill(0);
  const stepArr = new Array<number>(rank).fill(1);
  for (let k = 0; k < axes.length; k++) {
    const ax = axes[k];
    let s = starts[k];
    let e = ends[k];
    if (s < 0) s += x.dims[ax];
    if (e < 0) e += x.dims[ax];
    s = Math.max(0, Math.min(s, x.dims[ax]));
    e = Math.max(0, Math.min(e, x.dims[ax]));
    if (e < s) e = s;
    startArr[ax] = s;
    countArr[ax] = Math.ceil((e - s) / st[k]);
    stepArr[ax] = st[k];
  }
  for (let i = 0; i < rank; i++) if (axes.indexOf(i) === -1) countArr[i] = x.dims[i];
  const outDims = countArr.slice();
  const out = allocate(x.dtype, prod(outDims));
  const outStrides = x.strides;
  const index = new Array<number>(rank).fill(0);
  const n = prod(outDims);
  for (let flat = 0; flat < n; flat++) {
    let srcOff = 0;
    for (let i = 0; i < rank; i++) srcOff += (startArr[i] + index[i] * stepArr[i]) * outStrides[i];
    copyInto(out, flat, x.data, srcOff, 1);
    for (let i = rank - 1; i >= 0; i--) {
      if (++index[i] < outDims[i]) break;
      index[i] = 0;
    }
  }
  return new Tensor(out, outDims, { dtype: x.dtype });
}
export function gather(x: Tensor, indices: Tensor, axis: number): Tensor {
  const ax = normalizeAxis(axis, x.ndim);
  const idx = toNumberArray(indices);
  const dims = x.dims.slice();
  const axisSize = dims[ax];
  dims.splice(ax, 1, ...indices.dims);
  const out = allocate(x.dtype, prod(dims));
  const outer = prod(x.dims.slice(0, ax));
  const inner = prod(x.dims.slice(ax + 1));
  for (let o = 0; o < outer; o++) {
    for (let k = 0; k < idx.length; k++) {
      let i = idx[k];
      if (i < 0) i += axisSize;
      if (i < 0 || i >= axisSize) throw new Error(`Gather 索引越界：${idx[k]} 超出 ${axisSize}`);
      const dst = (o * idx.length + k) * inner;
      const src = (o * axisSize + i) * inner;
      copyInto(out, dst, x.data, src, inner);
    }
  }
  return new Tensor(out, dims, { dtype: x.dtype });
}
export function shape(x: Tensor, start: number | null, end: number | null): Tensor {
  let dims = Array.from(x.dims);
  if (start !== null) {
    let s = start < 0 ? start + dims.length : start;
    let e = end === null ? dims.length : (end < 0 ? end + dims.length : end);
    s = Math.max(0, Math.min(s, dims.length));
    e = Math.max(0, Math.min(e, dims.length));
    dims = dims.slice(s, e);
  }
  return Tensor.fromArray(dims, [dims.length], 'int64');
}
export function expand(x: Tensor, shapeTensor: Tensor): Tensor {
  const target = toNumberArray(shapeTensor).map((d) => (d === -1 ? 1 : d));
  const outDims = broadcastShape(x.dims, target);
  if (!outDims) throw new Error(`Expand 无法广播 [${x.dims}] → [${target}]`);
  const out = allocate(x.dtype, prod(outDims));
  const pad = outDims.length - x.dims.length;
  const srcStrides: number[] = new Array(outDims.length);
  let acc = 1;
  for (let i = x.dims.length - 1; i >= 0; i--) {
    srcStrides[pad + i] = x.dims[i] === 1 ? 0 : acc;
    acc *= x.dims[i];
  }
  for (let i = 0; i < pad; i++) srcStrides[i] = 0;
  const index = new Array<number>(outDims.length).fill(0);
  const n = prod(outDims);
  for (let flat = 0; flat < n; flat++) {
    let srcOff = 0;
    for (let i = 0; i < outDims.length; i++) srcOff += index[i] * srcStrides[i];
    copyInto(out, flat, x.data, srcOff, 1);
    for (let i = outDims.length - 1; i >= 0; i--) {
      if (++index[i] < outDims[i]) break;
      index[i] = 0;
    }
  }
  return new Tensor(out, outDims, { dtype: x.dtype });
}
export function identity(x: Tensor): Tensor {
  return x.clone();
}
export function cast(x: Tensor, toDtype: DType): Tensor {
  const out = allocate(toDtype, x.size);
  for (let i = 0; i < x.size; i++) writeNumber(out, i, readNumber(x.data, i));
  return new Tensor(out, x.dims, { dtype: toDtype });
}
export interface ConstantAttrs {
  value?: { dims: number[]; dtype: DType; data: TensorData };
  valueFloat?: number;
  valueFloats?: number[];
  valueInt?: number;
  valueInts?: number[];
}
export function constant(attrs: ConstantAttrs): Tensor {
  if (attrs.value) return new Tensor(attrs.value.data, attrs.value.dims, { dtype: attrs.value.dtype });
  if (attrs.valueFloat !== undefined) return Tensor.fromArray([attrs.valueFloat], [], 'float32');
  if (attrs.valueFloats) return Tensor.fromArray(attrs.valueFloats, [attrs.valueFloats.length], 'float32');
  if (attrs.valueInt !== undefined) return Tensor.fromArray([attrs.valueInt], [], 'int64');
  if (attrs.valueInts) return Tensor.fromArray(attrs.valueInts, [attrs.valueInts.length], 'int64');
  throw new Error('Constant 缺少 value 类属性');
}
export function constantOfShape(shapeTensor: Tensor, value?: { dims: number[]; dtype: DType; data: TensorData }): Tensor {
  const dims = toNumberArray(shapeTensor);
  const dtype = value?.dtype ?? 'float32';
  const fill = value ? readNumber(value.data, 0) : 0;
  const out = allocate(dtype, prod(dims));
  if (fill !== 0) {
    for (let i = 0; i < out.length; i++) writeNumber(out, i, fill);
  }
  return new Tensor(out, dims, { dtype });
}
export function range(start: Tensor, limit: Tensor, delta: Tensor): Tensor {
  const s = readNumber(start.data, 0);
  const e = readNumber(limit.data, 0);
  const d = readNumber(delta.data, 0);
  if (d === 0) throw new Error('Range delta 不能为 0');
  const n = Math.max(0, Math.ceil((e - s) / d));
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(s + i * d);
  return Tensor.fromArray(out, [n], start.dtype);
}
export interface ReduceOptions {
  axes: number[] | null;
  keepdims: boolean;
  noopWithEmptyAxes: boolean;
}
export function reduceOp(x: Tensor, opts: ReduceOptions, reducer: 'sum' | 'mean' | 'max' | 'min'): Tensor {
  let axes = opts.axes ?? x.dims.map((_, i) => i);
  if (opts.noopWithEmptyAxes && opts.axes === null) return x.clone();
  axes = axes.map((a) => normalizeAxis(a, x.ndim)).sort((a, b) => a - b);
  if (axes.length === 0) axes = x.dims.map((_, i) => i);
  const outDims = x.dims.filter((_, i) => !axes.includes(i));
  if (opts.keepdims) {
    for (const a of axes) outDims.splice(a, 0, 1);
  }
  const out = allocate(x.dtype, prod(outDims));
  const xStrides = x.strides;
  const reducedAxes = axes.slice();
  const reducedStrides = reducedAxes.map((a) => xStrides[a]);
  const reducedSizes = reducedAxes.map((a) => x.dims[a]);
  const reducedTotal = reducedSizes.reduce((a, b) => a * b, 1);
  const flatOut = new Array<number>(Math.max(outDims.length, 1)).fill(0);
  const n = prod(outDims) || 1;
  for (let oi = 0; oi < n; oi++) {
    let base = 0;
    let k = 0;
    for (let i = 0; i < x.ndim; i++) {
      if (axes.includes(i)) continue;
      base += flatOut[k++] * xStrides[i];
    }
    let acc = reducer === 'max' ? -Infinity : reducer === 'min' ? Infinity : 0;
    const rIndex = new Array<number>(reducedAxes.length).fill(0);
    for (let ri = 0; ri < reducedTotal; ri++) {
      let off = base;
      for (let d = 0; d < reducedAxes.length; d++) off += rIndex[d] * reducedStrides[d];
      const v = readNumber(x.data, off);
      if (reducer === 'sum' || reducer === 'mean') acc += v;
      else if (reducer === 'max') acc = Math.max(acc, v);
      else acc = Math.min(acc, v);
      for (let d = reducedAxes.length - 1; d >= 0; d--) {
        if (++rIndex[d] < reducedSizes[d]) break;
        rIndex[d] = 0;
      }
    }
    if (reducer === 'mean') acc /= reducedTotal;
    writeNumber(out, oi, acc);
    for (let i = outDims.length - 1; i >= 0; i--) {
      if (++flatOut[i] < outDims[i]) break;
      flatOut[i] = 0;
    }
  }
  return new Tensor(out, outDims, { dtype: x.dtype });
}
export function argMax(x: Tensor, axis: number, keepdims: boolean, selectLast: boolean): Tensor {
  return argReduce(x, axis, keepdims, selectLast, true);
}
export function argMin(x: Tensor, axis: number, keepdims: boolean, selectLast: boolean): Tensor {
  return argReduce(x, axis, keepdims, selectLast, false);
}
function argReduce(x: Tensor, axisIn: number, keepdims: boolean, selectLast: boolean, isMax: boolean): Tensor {
  const ax = normalizeAxis(axisIn, x.ndim);
  const dims = x.dims;
  const outer = prod(dims.slice(0, ax));
  const axisSize = dims[ax];
  const inner = prod(dims.slice(ax + 1));
  const outDims = keepdims ? dims.map((d, i) => (i === ax ? 1 : d)) : dims.filter((_, i) => i !== ax);
  const out = allocate('int64', prod(outDims) || 1);
  for (let o = 0; o < outer; o++) {
    for (let inx = 0; inx < inner; inx++) {
      let best = 0;
      let bestV = readNumber(x.data, (o * axisSize) * inner + inx);
      for (let a = 1; a < axisSize; a++) {
        const v = readNumber(x.data, (o * axisSize + a) * inner + inx);
        if (isMax ? (selectLast ? v >= bestV : v > bestV) : (selectLast ? v <= bestV : v < bestV)) {
          bestV = v;
          best = a;
        }
      }
      writeNumber(out, o * inner + inx, best);
    }
  }
  return new Tensor(out, outDims.length === 0 ? [] : outDims, { dtype: 'int64' });
}
export function softmax(x: Tensor, axis: number): Tensor {
  const ax = normalizeAxis(axis, x.ndim);
  const out = allocate(x.dtype, x.size);
  const outer = prod(x.dims.slice(0, ax));
  const inner = prod(x.dims.slice(ax + 1));
  const count = x.dims[ax];
  for (let o = 0; o < outer; o++) {
    for (let i = 0; i < inner; i++) {
      let maxV = -Infinity;
      for (let k = 0; k < count; k++) {
        const v = readNumber(x.data, (o * count + k) * inner + i);
        if (v > maxV) maxV = v;
      }
      let sum = 0;
      for (let k = 0; k < count; k++) {
        const off = (o * count + k) * inner + i;
        const e = Math.exp(readNumber(x.data, off) - maxV);
        writeNumber(out, off, e);
        sum += e;
      }
      for (let k = 0; k < count; k++) {
        const off = (o * count + k) * inner + i;
        writeNumber(out, off, readNumber(out, off) / sum);
      }
    }
  }
  return new Tensor(out, x.dims, { dtype: x.dtype });
}
export function logSoftmax(x: Tensor, axis: number): Tensor {
  const sm = softmax(x, axis);
  const out = allocate(x.dtype, x.size);
  for (let i = 0; i < x.size; i++) writeNumber(out, i, Math.log(Math.max(readNumber(sm.data, i), 1e-30)));
  return new Tensor(out, x.dims, { dtype: x.dtype });
}
export function batchNorm(
  x: Tensor, scale: Tensor, bias: Tensor, mean: Tensor, variance: Tensor, epsilon: number,
): Tensor {
  if (x.ndim < 2) throw new Error('BatchNorm 需要 ≥2D 输入');
  const c = x.dims[1];
  const spatial = prod(x.dims.slice(2)) || 1;
  const batch = prod(x.dims.slice(0, 1)) || 1;
  const out = allocate(x.dtype, x.size);
  for (let n = 0; n < batch; n++) {
    for (let ch = 0; ch < c; ch++) {
      const m = readNumber(mean.data, ch);
      const v = readNumber(variance.data, ch);
      const s = readNumber(scale.data, ch);
      const b = readNumber(bias.data, ch);
      const inv = 1 / Math.sqrt(v + epsilon);
      for (let p = 0; p < spatial; p++) {
        const off = (n * c + ch) * spatial + p;
        writeNumber(out, off, s * (readNumber(x.data, off) - m) * inv + b);
      }
    }
  }
  return new Tensor(out, x.dims, { dtype: x.dtype });
}
export function normalizeAxis(axis: number, rank: number): number {
  const a = axis < 0 ? axis + rank : axis;
  if (a < 0 || a >= rank) throw new Error(`axis ${axis} 越界（rank=${rank}）`);
  return a;
}
export function toNumberArray(t: Tensor): number[] {
  return t.toNumberArray();
}
export function dtypeBytes(d: DType): number {
  return dtypeSize(d);
}
export { float32ToHalf, halfToFloat32 };
