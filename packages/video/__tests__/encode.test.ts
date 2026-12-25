import { describe, expect, it } from 'vitest';
import { inflateSync } from 'node:zlib';
import { encodeAvi, encodePng, createImageBuffer, ffmpegCommand, renderRaster } from '@nova3d/video';
function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}
function u32(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
}
function u32le(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
}
describe('编码算子', () => {
  it('PNG 具备完整签名与 chunk', () => {
    const png = encodePng(createImageBuffer(4, 3, [12, 34, 56]));
    expect(ascii(png, 1, 3)).toBe('PNG');
    expect(ascii(png, 12, 4)).toBe('IHDR');
    expect(u32(png, 8)).toBe(13);
    expect(ascii(png, 37, 4)).toBe('IDAT');
    expect(ascii(png, png.length - 8, 4)).toBe('IEND');
    expect(png.length).toBeGreaterThan(60);
    expect(u32(png, 16)).toBe(4);
    expect(u32(png, 20)).toBe(3);
  });
  it('PNG 大端字段与 DEFLATE 流可被 zlib 解码', () => {
    const png = encodePng(createImageBuffer(4, 3, [12, 34, 56]));
    const length = u32(png, 33);
    const idat = png.subarray(41, 41 + length);
    const raw = inflateSync(Buffer.from(idat));
    expect(raw.length).toBe((4 * 4 + 1) * 3);
    expect(raw[1]).toBe(12);
  });
  it('AVI 具备 RIFF/AVI/hdrl/movi/idx1 结构', () => {
    const frames = [createImageBuffer(4, 4, [255, 0, 0]), createImageBuffer(4, 4, [0, 0, 255])];
    const avi = encodeAvi(frames, 12);
    expect(ascii(avi, 0, 4)).toBe('RIFF');
    expect(ascii(avi, 8, 4)).toBe('AVI ');
    const text = ascii(avi, 0, Math.min(avi.length, 2000));
    expect(text).toContain('hdrl');
    expect(text).toContain('strh');
    expect(text).toContain('strf');
    expect(u32le(avi, 4)).toBe(avi.length - 8);
    expect(ascii(avi, avi.length - 40, 4)).toBe('idx1');
  });
  it('拒绝尺寸不一致的帧', () => {
    expect(() => encodeAvi([createImageBuffer(4, 4), createImageBuffer(5, 4)], 12)).toThrow(/尺寸一致/);
    expect(() => encodeAvi([], 12)).toThrow(/至少需要一帧/);
  });
  it('ffmpeg 命令包含 H.264 参数', () => {
    expect(ffmpegCommand('film.avi', 'film.mp4', 24)).toContain('libx264');
  });
  it('软件光栅器输出有效图像', () => {
    const image = renderRaster([
      { shape: 'box', position: [0, 0.5, 0], scale: [1, 1, 1], color: '#ff0000' },
      { shape: 'sphere', position: [1.4, 0.5, -0.4], scale: [1, 1, 1], color: '#00ff00' }
    ], { position: [0, 2, 6], target: [0, 0.8, 0], fov: 50 }, {
      width: 64, height: 36, background: '#1b2238', ambient: 0.4,
      ambientColor: '#ffffff', lights: [{ position: [3, 5, 4], color: '#ffffff', intensity: 1 }]
    });
    expect(image.data.length).toBe(64 * 36 * 4);
    expect(Array.from(image.data).some((value, index) => index % 4 !== 3 && value > 30)).toBe(true);
  });
});
