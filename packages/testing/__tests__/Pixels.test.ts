import { describe, expect, it } from 'vitest';
import {
  decodePNG,
  encodeSolidPNG,
  analyzePixels,
  imageToAscii
} from '../src/analysis/Pixels';
describe('PNG 编解码', () => {
  it('生成并解码 1x1 PNG', () => {
    const png = encodeSolidPNG(1, 1, [255, 0, 0, 255]);
    const img = decodePNG(png);
    expect(img.width).toBe(1);
    expect(img.height).toBe(1);
    expect(img.channels).toBe(4);
    expect(img.data[0]).toBe(255);
    expect(img.data[1]).toBe(0);
    expect(img.data[2]).toBe(0);
  });
  it('生成并解码 4x3 白色 PNG', () => {
    const png = encodeSolidPNG(4, 3, [255, 255, 255, 255]);
    const img = decodePNG(png);
    expect(img.width).toBe(4);
    expect(img.height).toBe(3);
    for (let i = 0; i < img.data.length; i += 4) {
      expect(img.data[i]).toBe(255);
      expect(img.data[i + 1]).toBe(255);
      expect(img.data[i + 2]).toBe(255);
    }
  });
  it('拒绝非 PNG 数据', () => {
    expect(() => decodePNG(Buffer.from('not a png'))).toThrow();
  });
  it('拒绝隔行 PNG（IHDR interlace 位非 0）', () => {
    const png = Buffer.from(encodeSolidPNG(1, 1, [0, 0, 0, 255]));
    png[28] = 1;
    expect(() => decodePNG(png)).toThrow(/隔行/);
  });
});
describe('像素分析', () => {
  it('纯黑图片：对比度为 0，非背景比例 0', () => {
    const img = decodePNG(encodeSolidPNG(16, 16, [0, 0, 0, 255]));
    const stats = analyzePixels(img, 30);
    expect(stats.contrast).toBe(0);
    expect(stats.nonBackgroundRatio).toBe(0);
    expect(stats.centerLuminance).toBe(0);
  });
  it('纯白图片：全像素视为前景', () => {
    const img = decodePNG(encodeSolidPNG(16, 16, [255, 255, 255, 255]));
    const stats = analyzePixels(img, 30);
    expect(stats.nonBackgroundRatio).toBe(1);
    expect(stats.maxLuminance).toBe(255);
    expect(stats.centerLuminance).toBe(255);
  });
  it('返回亮度范围与平均值', () => {
    const img = decodePNG(encodeSolidPNG(8, 8, [100, 150, 200, 255]));
    const stats = analyzePixels(img);
    const expected = 0.299 * 100 + 0.587 * 150 + 0.114 * 200;
    expect(Math.abs(stats.avgLuminance - expected)).toBeLessThan(0.001);
    expect(Math.abs(stats.minLuminance - expected)).toBeLessThan(0.001);
    expect(Math.abs(stats.maxLuminance - expected)).toBeLessThan(0.001);
  });
  it('能区分暖色与冷色', () => {
    const warmImg = decodePNG(encodeSolidPNG(8, 8, [255, 100, 50, 255]));
    const coolImg = decodePNG(encodeSolidPNG(8, 8, [50, 100, 255, 255]));
    expect(analyzePixels(warmImg).warmPixels).toBeGreaterThan(0);
    expect(analyzePixels(coolImg).coolPixels).toBeGreaterThan(0);
  });
  it('阈值可调：亮度 20 的像素在不同阈值下归类不同', () => {
    const img = decodePNG(encodeSolidPNG(8, 8, [20, 20, 20, 255]));
    expect(analyzePixels(img, 30).nonBackgroundRatio).toBe(0);
    expect(analyzePixels(img, 10).nonBackgroundRatio).toBe(1);
  });
});
describe('ASCII 可视化', () => {
  it('输出行数与指定行数一致', () => {
    const img = decodePNG(encodeSolidPNG(64, 64, [30, 30, 30, 255]));
    const ascii = imageToAscii(img, 20, 10);
    const lines = ascii.split('\n');
    expect(lines).toHaveLength(10);
    for (const line of lines) {
      expect(line.length).toBeGreaterThan(0);
    }
  });
  it('亮图与暗图产生不同字符', () => {
    const dark = decodePNG(encodeSolidPNG(32, 32, [10, 10, 10, 255]));
    const bright = decodePNG(encodeSolidPNG(32, 32, [250, 250, 250, 255]));
    const darkAscii = imageToAscii(dark, 16, 8);
    const brightAscii = imageToAscii(bright, 16, 8);
    expect(darkAscii).not.toBe(brightAscii);
    const ramp = ' .:-=+*#%@';
    expect(ramp.indexOf(brightAscii[0])).toBeGreaterThanOrEqual(ramp.length - 3);
    expect(ramp.indexOf(darkAscii[0])).toBeLessThan(ramp.length - 3);
  });
});