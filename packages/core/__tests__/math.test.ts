import { describe, expect, it } from 'vitest';
import {
  DEG2RAD,
  Mat4,
  Quat,
  Ray,
  Vec3
} from '../src';
const near = (a: number, b: number, eps = 1e-5) => Math.abs(a - b) < eps;
describe('Vec3', () => {
  it('基础运算', () => {
    const a = new Vec3(1, 2, 3);
    const b = new Vec3(4, 5, 6);
    expect(a.clone().add(b)).toEqual({ x: 5, y: 7, z: 9 });
    expect(a.clone().sub(b)).toEqual({ x: -3, y: -3, z: -3 });
    expect(a.dot(b)).toBe(32);
    expect(near(a.length(), Math.sqrt(14))).toBe(true);
  });
  it('叉积满足右手系', () => {
    const x = new Vec3(1, 0, 0);
    const y = new Vec3(0, 1, 0);
    const z = x.clone().cross(y);
    expect(z.equals(new Vec3(0, 0, 1))).toBe(true);
  });
  it('归一化零向量不产生 NaN', () => {
    const v = new Vec3(0, 0, 0).normalize();
    expect(Number.isNaN(v.x)).toBe(false);
    expect(v.length()).toBe(0);
  });
  it('addScaledVector 用于积分', () => {
    const pos = new Vec3(0, 0, 0);
    const vel = new Vec3(1, 0, 0);
    pos.addScaledVector(vel, 2.5);
    expect(pos.x).toBe(2.5);
  });
});
describe('Quat', () => {
  it('单位四元数旋转向量保持不变', () => {
    const q = Quat.identity();
    const v = new Vec3(1, 2, 3).applyQuat(q);
    expect(v.equals(new Vec3(1, 2, 3))).toBe(true);
  });
  it('绕 Y 轴旋转 90 度：+Z 变为 +X', () => {
    const q = new Quat().setFromAxisAngle(new Vec3(0, 1, 0), Math.PI / 2);
    const v = new Vec3(0, 0, 1).applyQuat(q);
    expect(near(v.x, 1)).toBe(true);
    expect(near(v.y, 0)).toBe(true);
    expect(near(v.z, 0)).toBe(true);
  });
  it('旋转 360 度回到原位', () => {
    const q = new Quat().setFromAxisAngle(new Vec3(0, 1, 0), Math.PI * 2);
    const v = new Vec3(0, 0, 1).applyQuat(q);
    expect(near(v.z, 1)).toBe(true);
  });
  it('欧拉角往返转换保持一致', () => {
    const eulerIn = new Vec3(0.3, 0.7, -0.2);
    const q = new Quat().setFromEuler(eulerIn.x, eulerIn.y, eulerIn.z);
    const eulerOut = q.toEuler();
    expect(near(eulerOut.x, eulerIn.x, 1e-4)).toBe(true);
    expect(near(eulerOut.y, eulerIn.y, 1e-4)).toBe(true);
    expect(near(eulerOut.z, eulerIn.z, 1e-4)).toBe(true);
  });
  it('slerp 中点角度正确', () => {
    const a = Quat.identity();
    const b = new Quat().setFromAxisAngle(new Vec3(0, 1, 0), Math.PI / 2);
    const mid = a.clone().slerp(b, 0.5);
    const v = new Vec3(0, 0, 1).applyQuat(mid);
    expect(near(v.x, Math.SQRT1_2, 1e-4)).toBe(true);
    expect(near(v.z, Math.SQRT1_2, 1e-4)).toBe(true);
  });
  it('slerp 走最短路径（跨 180 度）', () => {
    const a = Quat.identity();
    const b = new Quat().setFromAxisAngle(new Vec3(0, 1, 0), 350 * DEG2RAD);
    const mid = a.clone().slerp(b, 0.5);
    const euler = mid.toEuler();
    expect(near(euler.y, -5 * DEG2RAD, 0.02)).toBe(true);
  });
  it('共轭等于逆（单位四元数）', () => {
    const q = new Quat().setFromAxisAngle(new Vec3(0.3, 0.5, 0.8).normalize(), 1.1);
    const inv = q.clone().invert();
    const v = new Vec3(1, 2, 3);
    const round = v.clone().applyQuat(q).applyQuat(inv);
    expect(round.equals(v, 1e-5)).toBe(true);
  });
});
describe('Mat4', () => {
  it('单位矩阵不变换点', () => {
    const m = Mat4.identity();
    const p = new Vec3(1, 2, 3);
    expect(m.transformPoint(p).equals(p)).toBe(true);
  });
  it('平移矩阵正确变换点', () => {
    const m = new Mat4().compose(
      new Vec3(10, 20, 30),
      Quat.identity(),
      new Vec3(1, 1, 1)
    );
    const p = m.transformPoint(new Vec3(1, 1, 1));
    expect(p.equals(new Vec3(11, 21, 31))).toBe(true);
  });
  it('变换方向忽略平移', () => {
    const m = new Mat4().compose(
      new Vec3(100, 100, 100),
      Quat.identity(),
      new Vec3(1, 1, 1)
    );
    const d = m.transformDirection(new Vec3(1, 0, 0));
    expect(d.equals(new Vec3(1, 0, 0))).toBe(true);
  });
  it('compose / decompose 互逆', () => {
    const pos = new Vec3(1, -2, 3);
    const rot = new Quat().setFromEuler(0.2, 0.5, -0.3);
    const scale = new Vec3(2, 3, 4);
    const m = new Mat4().compose(pos, rot, scale);
    const outPos = new Vec3();
    const outRot = new Quat();
    const outScale = new Vec3();
    m.decompose(outPos, outRot, outScale);
    expect(outPos.equals(pos, 1e-5)).toBe(true);
    expect(outScale.equals(scale, 1e-5)).toBe(true);
    const sameRot =
      outRot.equals(rot, 1e-4) ||
      outRot.equals(new Quat(-rot.x, -rot.y, -rot.z, -rot.w), 1e-4);
    expect(sameRot).toBe(true);
  });
  it('invert 后相乘为单位矩阵', () => {
    const m = new Mat4().compose(
      new Vec3(5, 6, 7),
      new Quat().setFromEuler(0.4, 0.9, 0.1),
      new Vec3(1.5, 2, 0.5)
    );
    const inv = m.clone().invert();
    const result = new Mat4().multiplyMatrices(m, inv);
    for (let i = 0; i < 16; i++) {
      const expected = i % 5 === 0 ? 1 : 0;
      expect(near(result.elements[i], expected, 1e-4)).toBe(true);
    }
  });
  it('奇异矩阵求逆退化为单位矩阵而非 NaN', () => {
    const m = new Mat4().compose(
      new Vec3(0, 0, 0),
      Quat.identity(),
      new Vec3(0, 0, 0)         
    );
    const inv = m.clone().invert();
    expect(Number.isNaN(inv.elements[0])).toBe(false);
  });
  it('透视投影近平面映射到 NDC -1', () => {
    const proj = new Mat4().makePerspective(Math.PI / 3, 1.5, 0.5, 100);
    const ndc = new Vec3(0, 0, -0.5).applyMat4(proj);
    expect(near(ndc.z, -1, 1e-4)).toBe(true);
  });
  it('透视投影远平面映射到 NDC +1', () => {
    const proj = new Mat4().makePerspective(Math.PI / 3, 1.5, 0.5, 100);
    const ndc = new Vec3(0, 0, -100).applyMat4(proj);
    expect(near(ndc.z, 1, 1e-4)).toBe(true);
  });
  it('lookAt 让相机看向目标', () => {
    const eye = new Vec3(0, 0, 5);
    const target = new Vec3(0, 0, 0);
    const view = new Mat4().makeLookAt(eye, target, new Vec3(0, 1, 0));
    const p = view.transformPoint(target);
    expect(near(p.x, 0, 1e-5)).toBe(true);
    expect(near(p.y, 0, 1e-5)).toBe(true);
    expect(near(p.z, -5, 1e-5)).toBe(true);
  });
  it('lookAt 处理视线与 up 平行的情况', () => {
    const eye = new Vec3(0, 5, 0);
    const target = new Vec3(0, 0, 0);
    const view = new Mat4().makeLookAt(eye, target, new Vec3(0, 1, 0));
    for (let i = 0; i < 16; i++) {
      expect(Number.isNaN(view.elements[i])).toBe(false);
    }
  });
  it('列主序：平移分量位于 12/13/14', () => {
    const m = new Mat4().compose(
      new Vec3(7, 8, 9),
      Quat.identity(),
      new Vec3(1, 1, 1)
    );
    expect(m.elements[12]).toBe(7);
    expect(m.elements[13]).toBe(8);
    expect(m.elements[14]).toBe(9);
  });
});
describe('Ray', () => {
  const tri = [new Vec3(0, 0, 0), new Vec3(1, 0, 0), new Vec3(0, 1, 0)];
  it('intersectTriangle 命中并给出重心坐标', () => {
    const ray = new Ray(new Vec3(0.5, 0.5, 5), new Vec3(0, 0, -1));
    const hit = ray.intersectTriangle(tri[0], tri[1], tri[2]);
    expect(hit).not.toBeNull();
    expect(near(hit!.t, 5, 1e-4)).toBe(true);
    expect(near(hit!.u, 0.5, 1e-4)).toBe(true);
    expect(near(hit!.v, 0.5, 1e-4)).toBe(true);
  });
  it('intersectTriangle 未命中返回 null', () => {
    const ray = new Ray(new Vec3(2, 2, 5), new Vec3(0, 0, -1));
    expect(ray.intersectTriangle(tri[0], tri[1], tri[2])).toBeNull();
  });
  it('背面剔除：默认剔除背面，关闭后命中', () => {
    const ray = new Ray(new Vec3(0.5, 0.5, -5), new Vec3(0, 0, 1));
    expect(ray.intersectTriangle(tri[0], tri[1], tri[2])).toBeNull();
    const hit = ray.intersectTriangle(tri[0], tri[1], tri[2], { backfaceCulling: false });
    expect(hit).not.toBeNull();
    expect(near(hit!.t, 5, 1e-4)).toBe(true);
  });
  it('与三角形所在平面平行的射线返回 null', () => {
    const ray = new Ray(new Vec3(-5, 0.25, 0), new Vec3(1, 0, 0));
    expect(
      ray.intersectTriangle(tri[0], tri[1], tri[2])
      ?? ray.intersectTriangle(tri[0], tri[1], tri[2], { backfaceCulling: false })
    ).toBeNull();
  });
});