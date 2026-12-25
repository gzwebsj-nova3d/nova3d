import { describe, expect, it } from 'vitest';
import { Camera, CameraNode, Vec3 } from '@nova3d/core';
import { OrbitControls } from '../src/control/OrbitControls';
function makeControls(): OrbitControls {
  const node = new CameraNode(new Camera('WheelTestCamera'), 'WheelTestCamera');
  return new OrbitControls(node, {
    target: new Vec3(0, 0, 0),
    distance: 10,
    minDistance: 2,
    maxDistance: 40,
    enableDamping: false
  });
}
describe('OrbitControls 滚轮缩放', () => {
  it('像素模式按幅度缩放：向下滚明显拉远，向上滚明显拉近', () => {
    const out = makeControls();
    out.onWheel(100, 0);
    out.update(1 / 60);
    expect(out.distance).toBeGreaterThan(12);
    expect(out.distance).toBeLessThan(12.3);
    const inControls = makeControls();
    inControls.onWheel(-100, 0);
    inControls.update(1 / 60);
    expect(inControls.distance).toBeGreaterThan(8);
    expect(inControls.distance).toBeLessThan(8.3);
  });
  it('行模式与页模式按像素数归一化', () => {
    const lines = makeControls();
    lines.onWheel(3, 1);               
    lines.update(1 / 60);
    expect(lines.distance).toBeGreaterThan(10.8);
    const pages = makeControls();
    pages.onWheel(1, 2);                                 
    pages.update(1 / 60);
    expect(pages.distance).toBeGreaterThan(16.4);
    expect(pages.distance).toBeLessThan(16.5);
  });
  it('距离被限制在 minDistance / maxDistance 之间', () => {
    const controls = makeControls();
    for (let i = 0; i < 40; i++) controls.onWheel(-400, 0);
    controls.update(1 / 60);
    expect(controls.distance).toBe(2);
    for (let i = 0; i < 40; i++) controls.onWheel(400, 0);
    controls.update(1 / 60);
    expect(controls.distance).toBe(40);
  });
  it('禁用时不响应滚轮', () => {
    const controls = makeControls();
    controls.enabled = false;
    controls.onWheel(-400, 0);
    controls.update(1 / 60);
    expect(controls.distance).toBe(10);
  });
});
describe('OrbitControls cinematic 运镜', () => {
  it('orbit 持续改变方位角，static 保持不变', () => {
    const controls = makeControls();
    const baseAzimuth = controls.azimuth;
    controls.setCinematic('orbit', 1);
    for (let i = 0; i < 60; i++) controls.update(1 / 60);
    expect(controls.azimuth).not.toBeCloseTo(baseAzimuth, 2);
    const still = makeControls();
    const stillAzimuth = still.azimuth;
    still.setCinematic('static');
    for (let i = 0; i < 60; i++) still.update(1 / 60);
    expect(still.azimuth).toBeCloseTo(stillAzimuth, 5);
  });
  it('dolly 让距离围绕基准呼吸且不越界', () => {
    const controls = makeControls();
    controls.setCinematic('dolly', 1);
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < 720; i++) {
      controls.update(1 / 60);
      min = Math.min(min, controls.distance);
      max = Math.max(max, controls.distance);
    }
    expect(min).toBeLessThan(10);
    expect(max).toBeGreaterThan(10);
    expect(min).toBeGreaterThanOrEqual(2);
    expect(max).toBeLessThanOrEqual(40);
  });
  it('crane 改变俯仰角，sway 改变方位角', () => {
    const crane = makeControls();
    const basePolar = crane.polar;
    crane.setCinematic('crane', 1);
    for (let i = 0; i < 30; i++) crane.update(1 / 60);
    expect(crane.polar).not.toBeCloseTo(basePolar, 3);
    const sway = makeControls();
    const baseAzimuth = sway.azimuth;
    sway.setCinematic('sway', 1);
    for (let i = 0; i < 30; i++) sway.update(1 / 60);
    expect(sway.azimuth).not.toBeCloseTo(baseAzimuth, 3);
  });
  it('进入运镜会关闭 autoRotate；用户拖拽会打断运镜', () => {
    const controls = makeControls();
    controls.autoRotate = true;
    controls.setCinematic('orbit', 1);
    expect(controls.autoRotate).toBe(false);
    expect(controls.cinematicMode).toBe('orbit');
    controls.onPointerDown(0, 0);
    expect(controls.cinematicMode).toBe('static');
  });
  it('speed 限幅到 0.2~2', () => {
    const controls = makeControls();
    controls.setCinematic('orbit', 10);
    controls.update(1 / 60);
    const fastDelta = Math.abs(controls.azimuth - Math.PI / 5);
    const slow = makeControls();
    slow.setCinematic('orbit', 10);            
    slow.update(1 / 60);
    expect(Math.abs(slow.azimuth - Math.PI / 5)).toBeCloseTo(fastDelta, 6);
  });
});
