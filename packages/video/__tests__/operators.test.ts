import { describe, expect, it } from 'vitest';
import {
  applyEffects, createImageBuffer, linearBlockingSolver, deriveBlockingKeys,
  makeLightingRig, solveCamera, colorToRgb, easing
} from '@nova3d/video';
describe('视频算子', () => {
  it('走位关键帧线性插值与端点钳制', () => {
    const keys = deriveBlockingKeys(10, 20, 0, 1, true);
    const start = linearBlockingSolver.solve(keys, -100);
    const middle = linearBlockingSolver.solve(keys, 19);
    const end = linearBlockingSolver.solve(keys, 1000);
    expect(start.position).toEqual(keys[0].position);
    expect(end.position).toEqual(keys[keys.length - 1].position);
    expect(middle.position[2]).toBeLessThan(start.position[2]);
    expect(middle.pose).toBe('act');
  });
  it('镜头关键帧与运镜可叠加', () => {
    const rig = {
      position: [0, 2, 7] as [number, number, number],
      target: [0, 1, 0] as [number, number, number],
      fov: 48,
      roll: 0,
      motion: 'orbit' as const,
      motionSpeed: 1,
      keyframes: [
        { frame: 0, position: [0, 2, 7] as [number, number, number], target: [0, 1, 0] as [number, number, number] },
        { frame: 60, position: [0, 3, 5] as [number, number, number], target: [0, 1, 0] as [number, number, number] }
      ]
    };
    const a = solveCamera(rig, 0, 24);
    const b = solveCamera(rig, 30, 24);
    expect(a.position).toEqual([0, 2, 7]);
    expect(b.position[0]).not.toBe(0);
    expect(b.position[1]).toBeGreaterThan(2);
  });
  it('灯光预设包含主光/辅光/轮廓光', () => {
    const rig = makeLightingRig('night');
    expect(rig.key.id).toBe('night-key');
    expect(rig.fill?.type).toBe('fill');
    expect(rig.rim?.type).toBe('rim');
    expect(easing('easeInOut', 0.5)).toBe(0.5);
    expect(colorToRgb('#fff')).toEqual([255, 255, 255]);
  });
  it('特效算子按帧生效且不越界', () => {
    const image = createImageBuffer(8, 8, [100, 100, 100]);
    applyEffects([{ id: 'f', type: 'fadeIn', start: 0, duration: 10, intensity: 1 }], 0, 24, image);
    expect(image.data[0]).toBe(0);
    const full = createImageBuffer(8, 8, [100, 100, 100]);
    applyEffects([{ id: 'f', type: 'fadeIn', start: 0, duration: 10, intensity: 1 }], 10, 24, full);
    expect(full.data[0]).toBe(100);
    expect(applyEffects([{ id: 'x', type: 'bad' as never, start: 0, duration: 1, intensity: 1 }], 0, 24, image)[0]).toContain('未知特效');
  });
  it('色彩与工具函数稳定', () => {
    expect(colorToRgb('无效颜色')).toEqual([255, 255, 255]);
    expect(easing('step', 0.99)).toBe(0);
    expect(easing('step', 1)).toBe(1);
  });
});
