import { deflateSync, inflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
export interface DecodedImage {
  width: number;
  height: number;
  channels: number;
  data: Buffer;
}
function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}
export function decodePNG(buffer: Buffer): DecodedImage {
  if (buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new Error('[PNG] 不是合法的 PNG 文件');
  }
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idat: Buffer[] = [];
  while (pos < buffer.length) {
    const len = buffer.readUInt32BE(pos);
    const type = buffer.toString('ascii', pos + 4, pos + 8);
    const data = buffer.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      if (data[12] !== 0) throw new Error('[PNG] 暂不支持隔行扫描');
    } else if (type === 'IDAT') {
      idat.push(Buffer.from(data));
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  if (bitDepth !== 8) {
    throw new Error(`[PNG] 仅支持 8 位深度，当前 ${bitDepth}`);
  }
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : 1;
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = channels;
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);
  let rp = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[rp++];
    const row = raw.subarray(rp, rp + stride);
    rp += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = (x >= bpp && y > 0) ? out[(y - 1) * stride + x - bpp] : 0;
      const v = row[x];
      let val: number;
      switch (filter) {
        case 0: val = v; break;
        case 1: val = v + a; break;
        case 2: val = v + b; break;
        case 3: val = v + ((a + b) >> 1); break;
        case 4: val = v + paeth(a, b, c); break;
        default: throw new Error(`[PNG] 未知 filter: ${filter}`);
      }
      cur[x] = val & 0xff;
    }
  }
  return { width, height, channels, data: out };
}
export interface PixelStats {
  minLuminance: number;
  maxLuminance: number;
  avgLuminance: number;
  nonBackgroundRatio: number;
  contrast: number;
  centerLuminance: number;
  warmPixels: number;
  coolPixels: number;
  neutralPixels: number;
}
export function analyzePixels(img: DecodedImage, backgroundThreshold = 30): PixelStats {
  const { width, height, channels, data } = img;
  let minL = 255, maxL = 0, sumL = 0, count = 0, nonBg = 0;
  let warm = 0, cool = 0, neutral = 0;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const i = (y * width + x) * channels;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      minL = Math.min(minL, l);
      maxL = Math.max(maxL, l);
      sumL += l;
      count++;
      if (l > backgroundThreshold) {
        nonBg++;
        if (r > b + 20) warm++;
        else if (b > r + 20) cool++;
        else neutral++;
      }
    }
  }
  const x0 = Math.floor(width * 0.3), x1 = Math.floor(width * 0.7);
  const y0 = Math.floor(height * 0.3), y1 = Math.floor(height * 0.7);
  let centerSum = 0, centerCount = 0;
  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const i = (y * width + x) * channels;
      centerSum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      centerCount++;
    }
  }
  return {
    minLuminance: minL,
    maxLuminance: maxL,
    avgLuminance: sumL / count,
    nonBackgroundRatio: nonBg / count,
    contrast: maxL - minL,
    centerLuminance: centerCount > 0 ? centerSum / centerCount : 0,
    warmPixels: warm,
    coolPixels: cool,
    neutralPixels: neutral
  };
}
export function saveScreenshot(base64: string, path: string): void {
  const dir = dirname(path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path, Buffer.from(base64, 'base64'));
}
export function imageToAscii(img: DecodedImage, cols = 96, rows = 34): string {
  const { width, height, channels, data } = img;
  const ramp = ' .:-=+*#%@';
  const cellW = width / cols;
  const cellH = height / rows;
  const lines: string[] = [];
  for (let r = 0; r < rows; r++) {
    let line = '';
    for (let c = 0; c < cols; c++) {
      let sum = 0, n = 0;
      const sx = Math.floor(c * cellW), ex = Math.min(width, Math.ceil((c + 1) * cellW));
      const sy = Math.floor(r * cellH), ey = Math.min(height, Math.ceil((r + 1) * cellH));
      for (let y = sy; y < ey; y++) {
        for (let x = sx; x < ex; x++) {
          const i = (y * width + x) * channels;
          sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          n++;
        }
      }
      const lum = n > 0 ? sum / n : 0;
      const boosted = Math.min(255, Math.pow(lum / 255, 0.45) * 255);
      line += ramp[Math.min(ramp.length - 1, Math.floor((boosted / 255) * (ramp.length - 1)))];
    }
    lines.push(line);
  }
  return lines.join('\n');
}
export function encodeSolidPNG(width: number, height: number, rgba: [number, number, number, number]): Buffer {
  const chunk = (type: string, data: Buffer): Buffer => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = crc32(body);
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc, 4 + body.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const row = Buffer.alloc(width * 4);
  for (let x = 0; x < width; x++) {
    row[x * 4] = rgba[0];
    row[x * 4 + 1] = rgba[1];
    row[x * 4 + 2] = rgba[2];
    row[x * 4 + 3] = rgba[3];
  }
  const raw = Buffer.concat(Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), row])));
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}
function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}