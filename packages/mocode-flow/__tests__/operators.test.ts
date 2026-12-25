import { describe, expect, it } from 'vitest';
import { createParticle, type FlowParticle } from '../src/particle';
import { assertClosure, composeOps } from '../src/operators/compose';
import { rotateOp, scaleOp, translateOp } from '../src/operators/rigid';
import { collisionPairs, neighborhoodPairs, projectPlaneOp } from '../src/operators/query';
import { skeletonOp, validateBinding } from '../src/operators/skeleton';
import { rotationY } from '../src/vec';
import type { Mat3, Vec3 } from '../src/vec';
function particle(id: number, x: Vec3): FlowParticle {
  return createParticle({ id, tags: ['t'], x });
}
describe('刚体算子 S/ℛ/K_s（论文2）', () => {
  const input = [particle(1, [1, 2, 3]), particle(2, [0, 0, 0])];
  it('S_Δr 平移只改坐标', () => {
    const out = translateOp([1.5, 0, -1])(input);
    expect(out[0].x).toEqual([2.5, 2, 2]);
    assertClosure(input, out);
  });
  it('ℛ_R 绕原点旋转，R 必须属于 SO(3)', () => {
    const out = rotateOp(rotationY(Math.PI / 2))(input);
    expect(out[0].x[0]).toBeCloseTo(3);
    expect(out[0].x[2]).toBeCloseTo(-1);
    assertClosure(input, out);
    expect(() => rotateOp([2, 0, 0, 0, 2, 0, 0, 0, 2] as Mat3)).toThrow();
  });
  it('K_s 缩放要求 s>0', () => {
    const out = scaleOp(2)(input);
    expect(out[0].x).toEqual([2, 4, 6]);
    expect(() => scaleOp(0)).toThrow();
    expect(() => scaleOp(-1)).toThrow();
  });
});
describe('邻域 N 与碰撞 C_ε（论文2，平方阈值）', () => {
  const line = [particle(10, [0, 0, 0]), particle(11, [0.5, 0, 0]), particle(12, [2, 0, 0])];
  it('N_r0 使用平方距离判据', () => {
    expect(neighborhoodPairs(line, 0.36)).toEqual([[10, 11]]);
    expect(neighborhoodPairs(line, 4.1)).toEqual([
      [10, 11],
      [10, 12],
      [11, 12]
    ]);
    expect(() => neighborhoodPairs(line, 0)).toThrow();
  });
  it('C_ε 为两集合间容差判定', () => {
    const a = [particle(1, [0, 0, 0])];
    const b = [particle(1, [0, 0, 0]), particle(2, [0.2, 0, 0]), particle(3, [1, 0, 0])];
    expect(collisionPairs(a, b, 0.09)).toEqual([[1, 2]]);
  });
});
describe('投影 Π_π（论文2）', () => {
  it('x′ = x − ((n·x−b)/(n·n))·n', () => {
    const input = [particle(1, [1, 2, 3])];
    const out = projectPlaneOp([0, 1, 0], 0)(input);
    expect(out[0].x).toEqual([1, 0, 3]);
    assertClosure(input, out);
    expect(() => projectPlaneOp([0, 0, 0], 1)).toThrow();
  });
});
describe('骨架算子 ℬ（论文2）', () => {
  const bone = createParticle({ id: 1, tags: ['bone'], x: [1, 0, 0] });
  const skin = createParticle({ id: 2, tags: ['skin'], x: [9, 9, 9] });
  const binding = {
    bones: [{ boneId: 1, rotation: rotationY(Math.PI / 2) }],
    skins: [{ skinId: 2, weights: [{ boneId: 1, w: 1 }] }]
  };
  it('蒙皮位置 = 骨骼变换位置的加权和（Σw=1）', () => {
    const out = skeletonOp([bone, skin], binding);
    const byId = new Map(out.map((p) => [p.id, p]));
    expect(byId.get(1)!.x[0]).toBeCloseTo(0);
    expect(byId.get(1)!.x[2]).toBeCloseTo(-1);
    expect(byId.get(2)!.x[0]).toBeCloseTo(0);
    expect(byId.get(2)!.x[2]).toBeCloseTo(-1);
    assertClosure([bone, skin], out);
  });
  it('拒绝权重和 ≠ 1 的绑定', () => {
    expect(() =>
      validateBinding([bone, skin], {
        bones: binding.bones,
        skins: [{ skinId: 2, weights: [{ boneId: 1, w: 0.5 }] }]
      })
    ).toThrow();
  });
});
describe('复合算子（论文2 ℱ = Π∘ℛ∘S）', () => {
  it('按序执行且一般不满足交换律', () => {
    const input = [particle(1, [1, 0, 0])];
    const s = translateOp([0, 0, 1]);
    const r = rotateOp(rotationY(Math.PI / 2));
    const first = composeOps(s, r)(input);
    const second = composeOps(r, s)(input);
    expect(first[0].x[0]).toBeCloseTo(1);
    expect(first[0].x[2]).toBeCloseTo(-1);
    expect(second[0].x[0]).toBeCloseTo(0);
    expect(second[0].x[2]).toBeCloseTo(0);
    assertClosure(input, first);
    assertClosure(input, second);
  });
});
