export const NBW_MAGIC = 0x3157_424e;               
export const NBW_FORMAT = 'nova3d-neural3d-weights-bin';
export const NBW_VERSION = 1;
export type NbwEncoding = 'f32' | 'f16';
export function float32ToF16Bits(v: number): number {
  const dv = new DataView(new ArrayBuffer(4));
  dv.setFloat32(0, v);
  const f32 = dv.getUint32(0);
  const sign = (f32 >>> 31) & 1;
  const exp = (f32 >>> 23) & 0xff;
  const frac = f32 & 0x7f_ffff;
  if (exp === 0xff) return (sign << 15) | 0x7c00 | (frac ? 0x200 : 0);                      
  const e = exp - 127 + 15;
  if (e >= 0x1f) return (sign << 15) | 0x7c00;            
  if (e <= 0) {
    if (e < -10) return sign << 15;
    const sub = (frac | 0x80_0000) >>> (1 - e + 13);
    return (sign << 15) | sub;
  }
  let mant = frac >>> 13;
  const rest = frac & 0x1f_ff;
  if (rest > 0x1000 || (rest === 0x1000 && (mant & 1))) mant++;
  if (mant > 0x3ff) return (sign << 15) | ((e + 1) << 10);
  return (sign << 15) | (e << 10) | mant;
}
export function f16BitsToFloat32(h: number): number {
  const sign = (h >>> 15) & 1;
  const exp = (h >>> 10) & 0x1f;
  const frac = h & 0x3ff;
  let f32: number;
  if (exp === 0) f32 = frac * 2 ** -24;                  
  else if (exp === 0x1f) f32 = frac ? NaN : Infinity;
  else f32 = (1 + frac / 1024) * 2 ** (exp - 15);
  return sign ? -f32 : f32;
}
export interface NbwArchitecture {
  model: string;
  config: Record<string, number>;
}
export interface NbwParamEntry {
  shape: number[];
  offset: number;
  length: number;
}
export interface NbwHeader {
  format: typeof NBW_FORMAT;
  version: number;
  encoding?: NbwEncoding;
  architecture?: NbwArchitecture;
  params: Record<string, NbwParamEntry>;
}
export interface NbwTensor {
  shape: number[];
  data: Float32Array;
}
export interface NbwDecoded {
  architecture?: NbwArchitecture;
  params: Record<string, NbwTensor>;
}
export interface NbwEncodeOptions {
  float16?: boolean;
}
export function encodeNbw(
  params: Record<string, { shape: number[]; data: ArrayLike<number> }>,
  architecture?: NbwArchitecture,
  options?: NbwEncodeOptions
): Uint8Array {
  const f16 = options?.float16 === true;
  const names = Object.keys(params).sort();
  const entries: Record<string, NbwParamEntry> = {};
  const chunks: Uint8Array[] = [];
  let cursor = 0;        
  for (const name of names) {
    const { shape, data } = params[name];
    let chunk: Uint8Array;
    if (f16) {
      chunk = new Uint8Array(data.length * 2);
      const dv = new DataView(chunk.buffer);
      for (let i = 0; i < data.length; i++) dv.setUint16(i * 2, float32ToF16Bits(data[i]), true);
    } else {
      const chunk32 = new Float32Array(data.length);
      for (let i = 0; i < data.length; i++) chunk32[i] = data[i];
      chunk = new Uint8Array(chunk32.buffer, chunk32.byteOffset, chunk32.byteLength);
    }
    entries[name] = {
      shape: shape.slice(),
      offset: f16 ? cursor / 2 : cursor / 4,
      length: data.length,
    };
    chunks.push(chunk);
    cursor += chunk.byteLength;
  }
  const header: NbwHeader = {
    format: NBW_FORMAT,
    version: NBW_VERSION,
    ...(f16 ? { encoding: 'f16' as const } : {}),
    architecture,
    params: entries,
  };
  const headerBytes = new TextEncoder().encode(JSON.stringify(header));
  const total = 8 + headerBytes.length + cursor;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, NBW_MAGIC, true);
  dv.setUint32(4, headerBytes.length, true);
  out.set(headerBytes, 8);
  let off = 8 + headerBytes.length;
  for (const chunk of chunks) out.set(chunk, off), (off += chunk.byteLength);
  return out;
}
export function decodeNbw(bytes: Uint8Array): NbwDecoded {
  if (bytes.length < 12) throw new Error('NBW：文件过小，不是有效的二进制权重');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = dv.getUint32(0, true);
  if (magic !== NBW_MAGIC) throw new Error('NBW：magic 不匹配，不是 .nbw 权重文件');
  const headerLen = dv.getUint32(4, true);
  if (8 + headerLen > bytes.length) throw new Error('NBW：header 长度越界');
  let header: NbwHeader;
  try {
    header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + headerLen))) as NbwHeader;
  } catch (e) {
    throw new Error(`NBW：header JSON 解析失败：${String(e)}`);
  }
  if (header.format !== NBW_FORMAT) throw new Error(`NBW：format 不匹配：${header.format}`);
  if (header.version !== NBW_VERSION) throw new Error(`NBW：不支持的版本 ${header.version}`);
  const payloadBase = 8 + headerLen;
  const encoding: NbwEncoding = header.encoding ?? 'f32';
  const bytesPerElement = encoding === 'f16' ? 2 : 4;
  const payloadLen = Math.floor((bytes.byteLength - payloadBase) / bytesPerElement);
  let params: Record<string, NbwTensor>;
  if (encoding === 'f16') {
    params = {};
    for (const [name, entry] of Object.entries(header.params)) {
      if (entry.offset + entry.length > payloadLen) {
        throw new Error(`NBW：参数 ${name} 载荷越界（${entry.offset}+${entry.length} > ${payloadLen}）`);
      }
      const data = new Float32Array(entry.length);
      const base = payloadBase + entry.offset * 2;
      for (let i = 0; i < entry.length; i++) data[i] = f16BitsToFloat32(dv.getUint16(base + i * 2, true));
      params[name] = { shape: entry.shape, data };
    }
    return { architecture: header.architecture, params };
  }
  let payloadF32: Float32Array;
  if (payloadLen > 0) {
    payloadF32 = (payloadBase % 4 === (bytes.byteOffset % 4))
      ? new Float32Array(bytes.buffer, bytes.byteOffset + payloadBase, payloadLen)
      : Float32Array.from({ length: payloadLen }, (_, i) => dv.getFloat32(payloadBase + i * 4, true));
  } else {
    payloadF32 = new Float32Array(0);
  }
  params = {};
  for (const [name, entry] of Object.entries(header.params)) {
    if (entry.offset + entry.length > payloadF32.length) {
      throw new Error(`NBW：参数 ${name} 载荷越界（${entry.offset}+${entry.length} > ${payloadF32.length}）`);
    }
    params[name] = {
      shape: entry.shape,
      data: payloadF32.slice(entry.offset, entry.offset + entry.length),
    };
  }
  return { architecture: header.architecture, params };
}
export function isNbw(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true) === NBW_MAGIC;
}
