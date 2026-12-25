export type DType =
  | 'float32'
  | 'float64'
  | 'float16'
  | 'int64'
  | 'uint64'
  | 'int32'
  | 'uint32'
  | 'int16'
  | 'uint16'
  | 'int8'
  | 'uint8'
  | 'bool';
export type TensorData =
  | Float32Array
  | Float64Array
  | Int8Array
  | Int16Array
  | Int32Array
  | Uint8Array
  | Uint16Array
  | Uint32Array
  | BigInt64Array
  | BigUint64Array;
export const OnnxDataType = {
  FLOAT: 1,
  UINT8: 2,
  INT8: 3,
  UINT16: 4,
  INT16: 5,
  INT32: 6,
  INT64: 7,
  STRING: 8,
  BOOL: 9,
  FLOAT16: 10,
  DOUBLE: 11,
  UINT32: 12,
  UINT64: 13,
} as const;
export function onnxDataTypeToDType(v: number): DType {
  switch (v) {
    case OnnxDataType.FLOAT: return 'float32';
    case OnnxDataType.DOUBLE: return 'float64';
    case OnnxDataType.FLOAT16: return 'float16';
    case OnnxDataType.INT32: return 'int32';
    case OnnxDataType.INT64: return 'int64';
    case OnnxDataType.UINT32: return 'uint32';
    case OnnxDataType.UINT64: return 'uint64';
    case OnnxDataType.INT16: return 'int16';
    case OnnxDataType.UINT16: return 'uint16';
    case OnnxDataType.INT8: return 'int8';
    case OnnxDataType.UINT8: return 'uint8';
    case OnnxDataType.BOOL: return 'bool';
    default:
      throw new Error(`暂不支持的 ONNX 数据类型：${v}（string/bfloat16/复数等未实现）`);
  }
}
export function dtypeSize(dtype: DType): number {
  switch (dtype) {
    case 'float64': return 8;
    case 'int64': case 'uint64': return 8;
    case 'float32': case 'int32': case 'uint32': return 4;
    case 'float16': case 'int16': case 'uint16': return 2;
    case 'int8': case 'uint8': case 'bool': return 1;
  }
}
export function allocate(dtype: DType, length: number): TensorData {
  switch (dtype) {
    case 'float32': return new Float32Array(length);
    case 'float64': return new Float64Array(length);
    case 'float16': return new Float32Array(length);                   
    case 'int64': return new BigInt64Array(length);
    case 'uint64': return new BigUint64Array(length);
    case 'int32': return new Int32Array(length);
    case 'uint32': return new Uint32Array(length);
    case 'int16': return new Int16Array(length);
    case 'uint16': return new Uint16Array(length);
    case 'int8': return new Int8Array(length);
    case 'uint8': return new Uint8Array(length);
    case 'bool': return new Uint8Array(length);
  }
}
export function readNumber(data: TensorData, i: number): number {
  const v = (data as ArrayLike<unknown>)[i];
  return typeof v === 'bigint' ? Number(v) : (v as number);
}
export function writeNumber(data: TensorData, i: number, v: number): void {
  switch (dtypeOf(data)) {
    case 'int64': (data as BigInt64Array)[i] = BigInt(Math.trunc(v)); return;
    case 'uint64': (data as BigUint64Array)[i] = BigInt(Math.trunc(v)); return;
    default: (data as Float64Array)[i] = v; return;
  }
}
function dtypeOf(data: TensorData): DType {
  if (data instanceof Float32Array) return 'float32';
  if (data instanceof Float64Array) return 'float64';
  if (data instanceof BigInt64Array) return 'int64';
  if (data instanceof BigUint64Array) return 'uint64';
  if (data instanceof Int32Array) return 'int32';
  if (data instanceof Uint32Array) return 'uint32';
  if (data instanceof Int16Array) return 'int16';
  if (data instanceof Uint16Array) return 'uint16';
  if (data instanceof Int8Array) return 'int8';
  if (data instanceof Uint8Array) return 'bool';                            
  throw new Error('未知存储类型');
}
export function float32ToHalf(v: number): number {
  const f32 = new Float32Array(1);
  const u32 = new Uint32Array(f32.buffer);
  f32[0] = v;
  const x = u32[0];
  const sign = (x >>> 16) & 0x8000;
  let exp = ((x >>> 23) & 0xff) - 127 + 15;
  const frac = x & 0x7fffff;
  if (((x >>> 23) & 0xff) === 0xff) {
    return sign | 0x7c00 | (frac !== 0 ? 0x200 | (frac >>> 13) : 0);
  }
  if (exp >= 0x1f) return sign | 0x7c00;            
  if (exp <= 0) {
    if (exp < -10) return sign;
    const f = frac | 0x800000;
    const shifted = f >>> (1 - exp);
    return sign | (shifted >>> 13);
  }
  const half = sign | (exp << 10) | (frac >>> 13);
  const rem = frac & 0x1fff;
  if (rem > 0x1000 || (rem === 0x1000 && (half & 1))) return half + 1;
  return half;
}
export function halfToFloat32(h: number): number {
  const sign = (h & 0x8000) !== 0 ? -1 : 1;
  const exp = (h >>> 10) & 0x1f;
  const frac = h & 0x3ff;
  if (exp === 0) return sign * Math.pow(2, -14) * (frac / 1024);
  if (exp === 0x1f) return frac === 0 ? sign * Infinity : NaN;
  return sign * Math.pow(2, exp - 15) * (1 + frac / 1024);
}
export function decodeFloat16(bytes: Uint8Array): Float32Array {
  const n = Math.floor(bytes.length / 2);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = halfToFloat32(bytes[i * 2] | (bytes[i * 2 + 1] << 8));
  }
  return out;
}
export function encodeFloat16(values: ArrayLike<number>): Uint8Array {
  const out = new Uint8Array(values.length * 2);
  for (let i = 0; i < values.length; i++) {
    const h = float32ToHalf(values[i]);
    out[i * 2] = h & 0xff;
    out[i * 2 + 1] = (h >>> 8) & 0xff;
  }
  return out;
}
