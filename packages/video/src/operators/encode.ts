import type { ImageBuffer } from './image';
class ByteWriter {
  private readonly chunks: Uint8Array[] = [];
  length = 0;
  private push(data: Uint8Array): this {
    this.chunks.push(data);
    this.length += data.length;
    return this;
  }
  u8(value: number): this {
    return this.push(new Uint8Array([value & 255]));
  }
  u16(value: number): this {
    return this.push(new Uint8Array([value & 255, (value >>> 8) & 255]));
  }
  i16(value: number): this {
    return this.u16(value < 0 ? value + 65536 : value);
  }
  u32(value: number): this {
    const v = value >>> 0;
    return this.push(new Uint8Array([v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]));
  }
  u32be(value: number): this {
    const v = value >>> 0;
    return this.push(new Uint8Array([(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]));
  }
  i32(value: number): this {
    return this.u32(value < 0 ? value + 4294967296 : value);
  }
  ascii(text: string): this {
    return this.push(new TextEncoder().encode(text));
  }
  bytes(data: Uint8Array): this {
    return this.push(data);
  }
  concat(): Uint8Array {
    const out = new Uint8Array(this.length);
    let offset = 0;
    for (const chunk of this.chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }
}
function chunk(id: string, payload: Uint8Array): Uint8Array {
  const writer = new ByteWriter();
  writer.ascii(id).u32(payload.length).bytes(payload);
  if (payload.length % 2 === 1) writer.u8(0);
  return writer.concat();
}
function listChunk(type: string, payload: Uint8Array): Uint8Array {
  const body = new ByteWriter();
  body.ascii(type).bytes(payload);
  return chunk('LIST', body.concat());
}
function riffChunk(type: string, payload: Uint8Array): Uint8Array {
  const body = new ByteWriter();
  body.ascii(type).bytes(payload);
  const writer = new ByteWriter();
  writer.ascii('RIFF').u32(body.length).bytes(body.concat());
  return writer.concat();
}
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function adler32(data: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (const byte of data) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}
function pngChunk(type: string, payload: Uint8Array): Uint8Array {
  const writer = new ByteWriter();
  writer.u32be(payload.length).ascii(type).bytes(payload);
  const body = writer.concat();
  const tail = new ByteWriter();
  tail.bytes(body).u32be(crc32(body));
  return tail.concat();
}
export function encodePng(image: ImageBuffer): Uint8Array {
  const width = image.width;
  const height = image.height;
  const stride = width * 4 + 1;
  const raw = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;                
    raw.set(image.data.subarray(y * width * 4, (y + 1) * width * 4), y * stride + 1);
  }
  const zlib = new ByteWriter();
  zlib.u8(0x78).u8(0x01);
  const BLOCK = 65535;
  for (let offset = 0; offset < raw.length; offset += BLOCK) {
    const slice = raw.subarray(offset, Math.min(offset + BLOCK, raw.length));
    zlib.u8(offset + BLOCK >= raw.length ? 1 : 0);
    zlib.u16(slice.length).u16((~slice.length) & 0xffff).bytes(slice);
  }
  zlib.u32be(adler32(raw));
  const ihdr = new ByteWriter();
  ihdr.u32be(width).u32be(height).u8(8).u8(6).u8(0).u8(0).u8(0);
  const writer = new ByteWriter();
  writer.bytes(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]));
  writer.bytes(pngChunk('IHDR', ihdr.concat()));
  writer.bytes(pngChunk('IDAT', zlib.concat()));
  writer.bytes(pngChunk('IEND', new Uint8Array(0)));
  return writer.concat();
}
function rgbaToBgrBottomUp(image: ImageBuffer): Uint8Array {
  const out = new Uint8Array(image.width * image.height * 3);
  let offset = 0;
  for (let y = image.height - 1; y >= 0; y--) {
    for (let x = 0; x < image.width; x++) {
      const index = (y * image.width + x) * 4;
      out[offset++] = image.data[index];
      out[offset++] = image.data[index + 1];
      out[offset++] = image.data[index + 2];
    }
  }
  return out;
}
export function encodeAvi(frames: readonly ImageBuffer[], fps: number): Uint8Array {
  if (frames.length === 0) throw new Error('[video] AVI 至少需要一帧');
  const width = frames[0].width;
  const height = frames[0].height;
  for (const frame of frames) {
    if (frame.width !== width || frame.height !== height) {
      throw new Error('[video] AVI 要求所有帧尺寸一致');
    }
  }
  const rate = Math.max(1, Math.round(fps));
  const frameBytes = width * height * 3;
  const avih = new ByteWriter();
  avih.u32(Math.round(1000000 / rate));
  avih.u32(frameBytes * rate);
  avih.u32(0);
  avih.u32(0x10);
  avih.u32(frames.length);
  avih.u32(0);
  avih.u32(1);
  avih.u32(frameBytes);
  avih.u32(width).u32(height);
  for (let i = 0; i < 4; i++) avih.u32(0);
  const strh = new ByteWriter();
  strh.ascii('vids').ascii('DIB ');
  strh.u32(0).u16(0).u16(0);
  strh.u32(0);
  strh.u32(1).u32(rate);
  strh.u32(0).u32(frames.length);
  strh.u32(frameBytes).u32(0xffffffff).u32(0);
  strh.i16(0).i16(0).i16(width).i16(height);
  const strf = new ByteWriter();
  strf.u32(40).i32(width).i32(height).u16(1).u16(24);
  strf.u32(0).u32(frameBytes).i32(0).i32(0).u32(0).u32(0);
  const strl = listChunk('strl', new ByteWriter()
    .bytes(chunk('strh', strh.concat()))
    .bytes(chunk('strf', strf.concat()))
    .concat());
  const hdrl = listChunk('hdrl', new ByteWriter()
    .bytes(chunk('avih', avih.concat()))
    .bytes(strl)
    .concat());
  const moviBody = new ByteWriter();
  const index = new ByteWriter();
  for (const frame of frames) {
    const bytes = chunk('00dc', rgbaToBgrBottomUp(frame));
    index.ascii('00dc').u32(0x10).u32(moviBody.length + 4).u32(bytes.length);
    moviBody.bytes(bytes);
  }
  const movi = listChunk('movi', moviBody.concat());
  const avi = new ByteWriter();
  avi.bytes(hdrl).bytes(movi).bytes(chunk('idx1', index.concat()));
  return riffChunk('AVI ', avi.concat());
}
export function ffmpegCommand(input: string, output: string, fps: number): string {
  return `ffmpeg -y -i "${input}" -c:v libx264 -pix_fmt yuv420p -r ${Math.max(1, Math.round(fps))} -movflags +faststart "${output}"`;
}
