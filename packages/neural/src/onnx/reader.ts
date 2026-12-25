export const enum WireType {
  Varint = 0,
  Fixed64 = 1,
  LengthDelimited = 2,
  Fixed32 = 5,
}
export interface Tag {
  field: number;
  wireType: WireType;
}
const TWO_POW_63 = 2n ** 63n;
const TWO_POW_64 = 2n ** 64n;
export function asInt64(v: bigint): bigint {
  return v >= TWO_POW_63 ? v - TWO_POW_64 : v;
}
export class ProtoReader {
  private readonly view: DataView;
  private readonly bytes: Uint8Array;
  pos = 0;
  constructor(buffer: ArrayBuffer | Uint8Array) {
    this.bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    this.view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
  }
  get length(): number { return this.bytes.length; }
  get eof(): boolean { return this.pos >= this.bytes.length; }
  varintBig(): bigint {
    let result = 0n;
    let shift = 0n;
    for (;;) {
      const b = this.bytes[this.pos++];
      if (b === undefined) throw new Error('protobuf 数据被截断（varint）');
      result |= BigInt(b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7n;
      if (shift > 63n) throw new Error('varint 超过 64 位');
    }
    return result;
  }
  varint(): number {
    return Number(this.varintBig());
  }
  zigzag(): number {
    const v = this.varint();
    return (v >>> 1) ^ -(v & 1);
  }
  tag(): Tag {
    const t = this.varint();
    const field = t >>> 3;
    const wireType = (t & 7) as WireType;
    if (field === 0) throw new Error('protobuf field number 为 0，数据损坏');
    return { field, wireType };
  }
  fixed32(): number { const v = this.view.getUint32(this.pos, true); this.pos += 4; return v; }
  float(): number { const v = this.view.getFloat32(this.pos, true); this.pos += 4; return v; }
  fixed64(): number {
    const lo = this.view.getUint32(this.pos, true);
    const hi = this.view.getUint32(this.pos + 4, true);
    this.pos += 8;
    return lo + hi * 4294967296;
  }
  double(): number { const v = this.view.getFloat64(this.pos, true); this.pos += 8; return v; }
  bytesField(): Uint8Array {
    const len = this.varint();
    const end = this.pos + len;
    if (end > this.bytes.length) throw new Error('protobuf 数据被截断（length-delimited）');
    const out = this.bytes.subarray(this.pos, end);
    this.pos = end;
    return out;
  }
  string(): string {
    return new TextDecoder('utf-8').decode(this.bytesField());
  }
  message(): ProtoReader {
    return new ProtoReader(this.bytesField());
  }
  skip(wireType: WireType): void {
    switch (wireType) {
      case WireType.Varint: this.varint(); return;
      case WireType.Fixed64: this.pos += 8; return;
      case WireType.LengthDelimited: this.bytesField(); return;
      case WireType.Fixed32: this.pos += 4; return;
      default: throw new Error(`未知 wire type ${wireType}，无法跳过`);
    }
  }
  packedVarints(wire: WireType): number[] {
    if (wire !== WireType.LengthDelimited) return [this.varint()];
    const sub = this.message();
    const out: number[] = [];
    while (!sub.eof) out.push(sub.varint());
    return out;
  }
  packedVarintsBig(wire: WireType): bigint[] {
    if (wire !== WireType.LengthDelimited) return [this.varintBig()];
    const sub = this.message();
    const out: bigint[] = [];
    while (!sub.eof) out.push(sub.varintBig());
    return out;
  }
  packedFloats(wire: WireType): number[] {
    if (wire !== WireType.LengthDelimited) return [this.float()];
    const sub = this.message();
    const out: number[] = [];
    while (!sub.eof) out.push(sub.float());
    return out;
  }
  packedDoubles(wire: WireType): number[] {
    if (wire !== WireType.LengthDelimited) return [this.double()];
    const sub = this.message();
    const out: number[] = [];
    while (!sub.eof) out.push(sub.double());
    return out;
  }
}
