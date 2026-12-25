import { allocate, readNumber, writeNumber, type DType, type TensorData } from './dtype';
export type Shape = readonly number[];
function dtypeFromData(data: TensorData): DType {
  if (data instanceof Float32Array) return 'float32';
  if (data instanceof Float64Array) return 'float64';
  if (data instanceof BigInt64Array) return 'int64';
  if (data instanceof BigUint64Array) return 'uint64';
  if (data instanceof Int32Array) return 'int32';
  if (data instanceof Uint32Array) return 'uint32';
  if (data instanceof Int16Array) return 'int16';
  if (data instanceof Uint16Array) return 'uint16';
  if (data instanceof Int8Array) return 'int8';
  if (data instanceof Uint8Array) return 'uint8';
  throw new Error('未知张量存储类型');
}
export function prod(dims: Shape): number {
  let n = 1;
  for (const d of dims) {
    if (!Number.isInteger(d) || d < 0) throw new Error(`非法维度 ${d}`);
    n *= d;
  }
  return n;
}
export function stridesOf(dims: Shape): number[] {
  const s = new Array<number>(dims.length);
  let acc = 1;
  for (let i = dims.length - 1; i >= 0; i--) {
    s[i] = acc;
    acc *= dims[i];
  }
  return s;
}
export function broadcastShape(a: Shape, b: Shape): number[] | null {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const av = a[a.length - n + i] ?? 1;
    const bv = b[b.length - n + i] ?? 1;
    if (av === bv) out[i] = av;
    else if (av === 1) out[i] = bv;
    else if (bv === 1) out[i] = av;
    else return null;
  }
  return out;
}
export interface TensorInit {
  dtype?: DType;
  name?: string;
}
export class Tensor {
  readonly data: TensorData;
  readonly dims: number[];
  readonly dtype: DType;
  name?: string;
  constructor(data: TensorData, dims: Shape, opts?: TensorInit) {
    const n = prod(dims);
    if (data.length !== n) {
      throw new Error(`Tensor 数据长度 ${data.length} 与 shape [${dims.join(',')}] 期望 ${n} 不一致`);
    }
    this.data = data;
    this.dims = Array.from(dims);
    const want = opts?.dtype;
    const got = dtypeFromData(data);
    if (want && want !== got) {
      const compatible =
        (want === 'bool' && got === 'uint8') || (want === 'uint8' && got === 'bool') ||
        (want === 'float16' && got === 'float32') || (want === 'float32' && got === 'float16');
      if (!compatible) throw new Error(`存储类型与 dtype ${want} 不符（实际 ${got}）`);
    }
    this.dtype = want ?? (got === 'uint8' ? 'uint8' : got);
    this.name = opts?.name;
  }
  static fromArray(values: ArrayLike<number | bigint>, dims: Shape, dtype: DType, opts?: TensorInit): Tensor {
    const data = allocate(dtype, prod(dims));
    for (let i = 0; i < data.length; i++) {
      const v = values[i];
      if (typeof v === 'bigint') {
        if (data instanceof BigInt64Array) data[i] = v;
        else if (data instanceof BigUint64Array) data[i] = v;
        else (data as Float64Array)[i] = Number(v);
      } else {
        writeNumber(data, i, v);
      }
    }
    return new Tensor(data, dims, opts);
  }
  static zeros(dims: Shape, dtype: DType = 'float32', opts?: TensorInit): Tensor {
    return new Tensor(allocate(dtype, prod(dims)), dims, opts);
  }
  get size(): number { return this.data.length; }
  get ndim(): number { return this.dims.length; }
  get strides(): number[] { return stridesOf(this.dims); }
  get(index: readonly number[]): number {
    if (index.length !== this.dims.length) throw new Error(`索引维度 ${index.length} 与张量维度 ${this.dims.length} 不符`);
    let off = 0;
    for (let i = 0; i < index.length; i++) {
      const idx = index[i] < 0 ? index[i] + this.dims[i] : index[i];
      if (idx < 0 || idx >= this.dims[i]) throw new Error(`索引越界：${index[i]} 超出 ${this.dims[i]}`);
      off = off * this.dims[i] + idx;
    }
    return readNumber(this.data, off);
  }
  hasFinite(): boolean {
    for (let i = 0; i < this.data.length; i++) {
      const v = readNumber(this.data, i);
      if (Number.isNaN(v) || !Number.isFinite(v)) return false;
    }
    return true;
  }
  private view(dims: number[]): Tensor {
    return new Tensor(this.data, dims, { dtype: this.dtype, name: this.name });
  }
  reshape(newDims: readonly number[]): Tensor {
    let unknown = -1;
    for (let i = 0; i < newDims.length; i++) {
      const d = newDims[i];
      if (d === -1) {
        if (unknown !== -1) throw new Error('reshape 最多允许一个 -1');
        unknown = i;
      } else if (d !== 0 && (!Number.isInteger(d) || d < 0)) {
        throw new Error(`reshape 维度非法：${d}`);
      }
    }
    const resolved = newDims.slice();
    const known = resolved.reduce((acc, d, i) => {
      if (i === unknown) return acc;
      if (d === 0) { resolved[i] = this.dims[i] ?? 1; return acc * resolved[i]; }
      return acc * d;
    }, 1);
    if (unknown !== -1) {
      if (known === 0 || this.size % known !== 0) throw new Error(`reshape 无法推导 -1：size=${this.size}, 已知积=${known}`);
      resolved[unknown] = this.size / known;
    }
    if (prod(resolved) !== this.size) {
      throw new Error(`reshape 尺寸不匹配：[${this.dims.join(',')}](${this.size}) → [${newDims.join(',')}]`);
    }
    return this.view(resolved);
  }
  transpose(perm?: readonly number[]): Tensor {
    const p = perm ? Array.from(perm) : this.dims.map((_, i) => this.dims.length - 1 - i);
    if (p.length !== this.dims.length) throw new Error(`perm 长度 ${p.length} 与维度 ${this.dims.length} 不符`);
    const seen = new Set<number>();
    for (const d of p) {
      const dd = d < 0 ? d + this.dims.length : d;
      if (dd < 0 || dd >= this.dims.length || seen.has(dd)) throw new Error(`perm 非法：[${p.join(',')}]`);
      seen.add(dd);
    }
    const outDims = p.map((d) => this.dims[d]);
    const out = allocate(this.dtype, this.size);
    const srcStrides = stridesOf(this.dims);
    const index = new Array<number>(outDims.length).fill(0);
    for (let flat = 0; flat < this.size; flat++) {
      let src = 0;
      for (let i = 0; i < p.length; i++) src += index[i] * srcStrides[p[i]];
      out[flat] = this.data[src];
      for (let i = outDims.length - 1; i >= 0; i--) {
        if (++index[i] < outDims[i]) break;
        index[i] = 0;
      }
    }
    return new Tensor(out, outDims, { dtype: this.dtype, name: this.name });
  }
  toFloat32Array(): Float32Array {
    const out = new Float32Array(this.size);
    for (let i = 0; i < this.size; i++) out[i] = readNumber(this.data, i);
    return out;
  }
  toNumberArray(): number[] {
    const out = new Array<number>(this.size);
    for (let i = 0; i < this.size; i++) out[i] = readNumber(this.data, i);
    return out;
  }
  clone(): Tensor {
    const data = allocate(this.dtype, this.size);
    const src = this.data as unknown as ArrayLike<number>;
    const dst = data as unknown as { [i: number]: number };
    for (let i = 0; i < this.size; i++) dst[i] = src[i];
    return new Tensor(data, this.dims, { dtype: this.dtype, name: this.name });
  }
  toString(): string {
    const head = Array.from(this.data.slice(0, 8) as unknown as ArrayLike<unknown>).map(String);
    const tail = this.size > 8 ? ', …' : '';
    return `Tensor<${this.dtype}>[${this.dims.join(',')}] [${head.join(', ')}${tail}]`;
  }
}
