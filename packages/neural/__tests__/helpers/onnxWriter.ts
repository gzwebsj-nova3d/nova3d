import { float32ToHalf } from '../../src/tensor/dtype';
export function varint(n: number | bigint): number[] {
  let v = BigInt(n);
  const out: number[] = [];
  do {
    let b = Number(v & 0x7fn);
    v >>= 7n;
    if (v > 0n) b |= 0x80;
    out.push(b);
  } while (v > 0n);
  return out;
}
function key(field: number, wireType: number): number[] {
  return varint((field << 3) | wireType);
}
export function bytes(...chunks: Array<number[] | Uint8Array>): Uint8Array {
  const parts = chunks.map((c) => Array.from(c));
  return new Uint8Array(parts.flat());
}
export function vi(field: number, value: number | bigint): number[] {
  return [...key(field, 0), ...varint(value)];
}
export function str(field: number, s: string): number[] {
  const utf8 = new TextEncoder().encode(s);
  return [...key(field, 2), ...varint(utf8.length), ...utf8];
}
export function msg(field: number, body: Uint8Array | number[]): number[] {
  return [...key(field, 2), ...varint(body.length), ...Array.from(body)];
}
export function packedInt64(field: number, values: Array<number | bigint>): number[] {
  const body = bytes(...values.map((v) => {
    let b = BigInt(v);
    if (b < 0n) b += 2n ** 64n;
    return varint(b);
  }));
  return msg(field, body);
}
export function packedFloat32(field: number, values: ArrayLike<number>): number[] {
  const body = new Uint8Array(values.length * 4);
  const view = new DataView(body.buffer);
  for (let i = 0; i < values.length; i++) view.setFloat32(i * 4, values[i], true);
  return msg(field, body);
}
export interface TensorSpec {
  name: string;
  dims: number[];
  dtype?: 'float32' | 'int64' | 'int32' | 'double' | 'float16';
  data: ArrayLike<number>;
}
export function tensorProto(spec: Omit<TensorSpec, 'dtype'> & { dtype?: 'float32' | 'int32' | 'double' | 'float16' }): Uint8Array {
  const parts: number[] = [];
  parts.push(...msg(1, bytes(...spec.dims.map((d) => varint(d)))));
  const dtypeMap = { float32: 1, int32: 6, double: 11, float16: 10 };
  parts.push(...vi(2, dtypeMap[spec.dtype ?? 'float32']));
  parts.push(...str(10, spec.name));
  if (spec.dtype === 'double') {
    parts.push(...msg(12, (() => {
      const b = new Uint8Array(spec.data.length * 8);
      const v = new DataView(b.buffer);
      for (let i = 0; i < spec.data.length; i++) v.setFloat64(i * 8, spec.data[i], true);
      return b;
    })()));
    return bytes(parts);
  }
  if (spec.dtype === 'float16') {
    const halfs: number[] = [];
    for (let i = 0; i < spec.data.length; i++) halfs.push(float32ToHalf(spec.data[i]));
    const b = new Uint8Array(halfs.length * 2);
    for (let i = 0; i < halfs.length; i++) {
      b[i * 2] = halfs[i] & 0xff;
      b[i * 2 + 1] = (halfs[i] >> 8) & 0xff;
    }
    parts.push(...msg(11, b));
    return bytes(parts);
  }
  if (spec.dtype === 'int32') {
    parts.push(...msg(11, (() => {
      const b = new Uint8Array(spec.data.length * 4);
      const v = new DataView(b.buffer);
      for (let i = 0; i < spec.data.length; i++) v.setInt32(i * 4, spec.data[i], true);
      return b;
    })()));
    return bytes(parts);
  }
  parts.push(...msg(11, (() => {
    const b = new Uint8Array(spec.data.length * 4);
    const v = new DataView(b.buffer);
    for (let i = 0; i < spec.data.length; i++) v.setFloat32(i * 4, spec.data[i], true);
    return b;
  })()));
  return bytes(parts);
}
export function int64TensorProto(name: string, dims: number[], data: ArrayLike<number>): Uint8Array {
  const parts: number[] = [];
  parts.push(...msg(1, bytes(...dims.map((d) => varint(d)))));
  parts.push(...vi(2, 7));
  parts.push(...str(10, name));
  parts.push(...msg(7, bytes(...Array.from(data).map((v) => {
    let b = BigInt(v);
    if (b < 0n) b += 2n ** 64n;
    return varint(b);
  }))));
  return bytes(parts);
}
export function valueInfo(name: string, elemType: number, dims: Array<number | string>): Uint8Array {
  const tensorParts: number[] = [...vi(1, elemType)];
  const dimMsgs = dims.map((d) => typeof d === 'number' ? msg(1, vi(1, d)) : msg(1, str(2, d)));
  tensorParts.push(...msg(2, bytes(...dimMsgs)));
  return bytes(str(1, name), msg(2, msg(1, bytes(tensorParts))));
}
export interface NodeSpec {
  opType: string;
  name?: string;
  inputs: string[];
  outputs: string[];
  attrs?: Array<Uint8Array>;
}
export const attr = {
  int: (name: string, v: number): Uint8Array => bytes(str(1, name), vi(3, v)),
  ints: (name: string, v: number[]): Uint8Array => bytes(str(1, name), msg(8, bytes(...v.map((x) => varint(x))))),
  float: (name: string, v: number): Uint8Array => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setFloat32(0, v, true);
    return bytes(str(1, name), key(2, 5), b);
  },
  tensor: (name: string, t: Uint8Array): Uint8Array => bytes(str(1, name), msg(5, t)),
};
export function node(spec: NodeSpec): Uint8Array {
  const parts: number[] = [];
  for (const i of spec.inputs) parts.push(...str(1, i));
  for (const o of spec.outputs) parts.push(...str(2, o));
  if (spec.name) parts.push(...str(3, spec.name));
  parts.push(...str(4, spec.opType));
  for (const a of spec.attrs ?? []) parts.push(...msg(5, a));
  return bytes(parts);
}
export interface GraphSpec {
  nodes: Uint8Array[];
  name?: string;
  initializers?: Uint8Array[];
  inputs?: Uint8Array[];
  outputs?: Uint8Array[];
}
export function graphProto(spec: Omit<GraphSpec, 'nodes'> & { nodes?: Uint8Array[] }): Uint8Array {
  const parts: number[] = [];
  for (const n of spec.nodes ?? []) parts.push(...msg(1, n));
  if (spec.name) parts.push(...str(2, spec.name));
  for (const t of spec.initializers ?? []) parts.push(...msg(3, t));
  for (const v of spec.inputs ?? []) parts.push(...msg(5, v));
  for (const v of spec.outputs ?? []) parts.push(...msg(6, v));
  return bytes(parts);
}
export function modelProto(graph: Uint8Array, opset = 17): Uint8Array {
  const opsetMsg = bytes(str(1, ''), vi(2, opset));
  return bytes(vi(1, 9), msg(2, opsetMsg), str(3, 'nova3d-neural-tests'), msg(8, graph));
}
