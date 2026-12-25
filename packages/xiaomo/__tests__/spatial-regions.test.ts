import { describe, it, expect } from 'vitest';
import {
  boxToMask,
  boxToEllipseMask,
  regionsToFaceMasks,
  regionsToFigureMask,
  PhotoAnimator,
  type RegionDetection
} from '../src/spatial/photomotion/regions';
import { PART_SPECS } from '../src/spatial/photomotion/face';
import { imageZeros } from '../src/spatial/photomotion/image';
function count(mask: ArrayLike<number>): number {
  let n = 0;
  for (let i = 0; i < mask.length; i++) if (mask[i]) n++;
  return n;
}
describe('regions: 归一化框 → 像素掩膜', () => {
  it('矩形框覆盖正确像素范围（左上原点）', () => {
    const m = boxToMask([0, 0, 0.5, 0.5], 10, 10);
    expect(count(m)).toBe(25);
    expect(m[0]).toBe(1);               
    expect(m[4 * 10 + 4]).toBe(1);         
    expect(m[5]).toBe(0);                  
    expect(m[5 * 10 + 0]).toBe(0);
  });
  it('反序坐标与越界自动夹取', () => {
    const a = boxToMask([0.8, 0.8, 0.2, 0.2], 10, 10);
    const b = boxToMask([0.2, 0.2, 0.8, 0.8], 10, 10);
    expect(Array.from(a)).toEqual(Array.from(b));
    const c = boxToMask([-0.5, -0.5, 1.5, 1.5], 10, 10);
    expect(count(c)).toBe(100);
  });
  it('椭圆掩膜面积小于矩形且居中', () => {
    const box: [number, number, number, number] = [0.2, 0.2, 0.8, 0.8];
    const rect = boxToMask(box, 20, 20);
    const ell = boxToEllipseMask(box, 20, 20);
    expect(count(ell)).toBeLessThan(count(rect));
    expect(ell[10 * 20 + 10]).toBe(1);      
    expect(ell[4 * 20 + 4]).toBe(0);       
  });
  it('face 掩膜只保留受支持的部位，person 被忽略', () => {
    const det: RegionDetection = {
      width: 10, height: 10, source: 'test',
      regions: [
        { part: 'person', box: [0, 0, 1, 1] },
        { part: 'eye_left', box: [0.3, 0.3, 0.5, 0.5] },
        { part: 'unknown_part', box: [0, 0, 1, 1] }
      ]
    };
    const masks = regionsToFaceMasks(det, 10, 10, PART_SPECS);
    expect(Object.keys(masks)).toEqual(['eye_left']);
    expect(count(masks.eye_left)).toBeGreaterThan(0);
  });
  it('figure 掩膜识别 person/figure/body', () => {
    const det: RegionDetection = {
      width: 10, height: 10,
      regions: [{ part: 'figure', box: [0.1, 0.1, 0.9, 0.9] }]
    };
    const mask = regionsToFigureMask(det, 10, 10);
    expect(mask).not.toBeNull();
    expect(count(mask!)).toBe(64);                             
  });
});
describe('PhotoAnimator: 真实图片 + 检测框逐帧动画', () => {
  const det: RegionDetection = {
    width: 24, height: 24, source: 'test',
    regions: [
      { part: 'person', box: [0.15, 0.1, 0.85, 0.95] },
      { part: 'eye_left', box: [0.35, 0.4, 0.45, 0.46] },
      { part: 'eye_right', box: [0.55, 0.4, 0.65, 0.46] },
      { part: 'mouth', box: [0.42, 0.62, 0.58, 0.70] }
    ]
  };
  it('构造后面部与人物动画均激活', () => {
    const img = imageZeros(24, 24, 3);
    const anim = new PhotoAnimator(img, det, { nFrames: 12, fps: 12 });
    const s = anim.stats();
    expect(s.faceActive).toBe(true);
    expect(s.figureActive).toBe(true);
    expect(s.faceParts).toContain('eye_left');
    expect(s.faceParts).toContain('mouth');
    expect(s.nFrames).toBe(12);
  });
  it('逐帧渲染产生有限像素且帧号推进', () => {
    const img = imageZeros(24, 24, 3);
    for (let i = 0; i < img.h * img.w; i++) {
      img.data[i * 3] = (i % 24) / 24;
      img.data[i * 3 + 1] = Math.floor(i / 24) / 24;
      img.data[i * 3 + 2] = 0.5;
    }
    const anim = new PhotoAnimator(img, det, { nFrames: 12, fps: 12 });
    const f0 = anim.at(0);
    const f6 = anim.at(6);
    expect(f0.data.length).toBe(24 * 24 * 3);
    expect(Array.from(f0.data).every(Number.isFinite)).toBe(true);
    expect(Array.from(f6.data).every(Number.isFinite)).toBe(true);
    expect(anim.stats().frame).toBe(6);
    let diff = 0;
    for (let i = 0; i < f0.data.length; i++) diff += Math.abs(f0.data[i] - f6.data[i]);
    expect(diff).toBeGreaterThan(0);
  });
  it('无人物框时 figure 未激活，面部仍可工作', () => {
    const img = imageZeros(24, 24, 3);
    const detNoPerson: RegionDetection = {
      width: 24, height: 24,
      regions: [{ part: 'mouth', box: [0.4, 0.6, 0.6, 0.7] }]
    };
    const anim = new PhotoAnimator(img, detNoPerson, { nFrames: 8, fps: 8 });
    const s = anim.stats();
    expect(s.figureActive).toBe(false);
    expect(s.faceActive).toBe(true);
  });
});
