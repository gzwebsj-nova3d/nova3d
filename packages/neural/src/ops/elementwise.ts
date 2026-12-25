import { Tensor, broadcastShape, prod } from '../tensor/Tensor';
import { allocate, readNumber, writeNumber } from '../tensor/dtype';
export function isNumericDtype(t: Tensor): boolean {
  return t.dtype !== 'bool';
}
export function binaryOp(a: Tensor, b: Tensor, f: (x: number, y: number) => number, opName: string): Tensor {
  if (!isNumericDtype(a) || !isNumericDtype(b)) {
    throw new Error(`${opName} 不支持 bool 输入，请先 Cast`);
  }
  const outDims = broadcastShape(a.dims, b.dims);
  if (!outDims) {
    throw new Error(`${opName} 广播失败：[${a.dims.join(',')}] 与 [${b.dims.join(',')}] 不兼容`);
  }
  const outDtype = promote(a.dtype, b.dtype);
  const out = allocate(outDtype, prod(outDims));
  const aStrides = stridesWithBroadcast(a.dims, outDims);
  const bStrides = stridesWithBroadcast(b.dims, outDims);
  const index = new Array<number>(outDims.length).fill(0);
  const n = prod(outDims);
  for (let flat = 0; flat < n; flat++) {
    let aOff = 0;
    let bOff = 0;
    for (let i = 0; i < outDims.length; i++) {
      aOff += index[i] * aStrides[i];
      bOff += index[i] * bStrides[i];
    }
    writeNumber(out, flat, f(readNumber(a.data, aOff), readNumber(b.data, bOff)));
    for (let i = outDims.length - 1; i >= 0; i--) {
      if (++index[i] < outDims[i]) break;
      index[i] = 0;
    }
  }
  return new Tensor(out, outDims, { dtype: outDtype });
}
const dtypeRank: Record<string, number> = {
  float64: 8, float32: 6, float16: 5,
  int64: 4, uint64: 3, int32: 2, uint32: 2, int16: 1, uint16: 1, int8: 1, uint8: 1, bool: 0,
};
export function promote(a: Tensor['dtype'], b: Tensor['dtype']): Tensor['dtype'] {
  const ra = dtypeRank[a] ?? 0;
  const rb = dtypeRank[b] ?? 0;
  if (ra > rb) return a;
  if (rb > ra) return b;
  return a;
}
function stridesWithBroadcast(dims: readonly number[], outDims: readonly number[]): number[] {
  const pad = outDims.length - dims.length;
  const full = new Array<number>(outDims.length);
  let acc = 1;
  for (let i = dims.length - 1; i >= 0; i--) {
    full[pad + i] = dims[i] === 1 ? 0 : acc;
    acc *= dims[i];
  }
  for (let i = 0; i < pad; i++) full[i] = 0;
  return full;
}
export function unaryOp(x: Tensor, f: (v: number) => number): Tensor {
  const out = allocate(x.dtype, x.size);
  for (let i = 0; i < x.size; i++) writeNumber(out, i, f(readNumber(x.data, i)));
  return new Tensor(out, x.dims, { dtype: x.dtype });
}
export const add = (a: Tensor, b: Tensor) => binaryOp(a, b, (x, y) => x + y, 'Add');
export const sub = (a: Tensor, b: Tensor) => binaryOp(a, b, (x, y) => x - y, 'Sub');
export const mul = (a: Tensor, b: Tensor) => binaryOp(a, b, (x, y) => x * y, 'Mul');
export const div = (a: Tensor, b: Tensor) => binaryOp(a, b, (x, y) => {
  if (y === 0) throw new Error('Div 除零');
  return x / y;
}, 'Div');
export const pow = (a: Tensor, b: Tensor) => binaryOp(a, b, (x, y) => Math.pow(x, y), 'Pow');
export const min = (a: Tensor, b: Tensor) => binaryOp(a, b, Math.min, 'Min');
export const max = (a: Tensor, b: Tensor) => binaryOp(a, b, Math.max, 'Max');
export const relu = (x: Tensor) => unaryOp(x, (v) => (v > 0 ? v : 0));
export const sigmoid = (x: Tensor) => unaryOp(x, (v) => 1 / (1 + Math.exp(-v)));
export const tanh = (x: Tensor) => unaryOp(x, Math.tanh);
export const exp = (x: Tensor) => unaryOp(x, Math.exp);
export const log = (x: Tensor) => unaryOp(x, Math.log);
export const sqrt = (x: Tensor) => unaryOp(x, Math.sqrt);
export const neg = (x: Tensor) => unaryOp(x, (v) => -v);
export const abs = (x: Tensor) => unaryOp(x, Math.abs);
export const floor = (x: Tensor) => unaryOp(x, Math.floor);
export const ceil = (x: Tensor) => unaryOp(x, Math.ceil);
export function leakyRelu(x: Tensor, alpha: number): Tensor {
  return unaryOp(x, (v) => (v > 0 ? v : alpha * v));
}
