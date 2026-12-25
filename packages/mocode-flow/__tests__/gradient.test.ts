import { describe, expect, it } from 'vitest';
import { createParticle } from '../src/particle';
import { computeGradients } from '../src/field/gradient';
describe('∇(K+T) 离散梯度（实现选择：邻域加权有限差分）', () => {
  it('线性场给出均匀梯度 |ΔU|/Δx', () => {
    const particles = [0, 1, 2, 3, 4].map((i) =>
      createParticle({ id: i, x: [i * 0.5, 0, 0], t: i * 0.1 })
    );
    const gradients = computeGradients(particles, 0.36);
    for (const value of gradients.values()) {
      expect(value).toBeCloseTo(0.2, 5);
    }
  });
  it('均匀场梯度为 0，孤立粒子梯度为 0', () => {
    const uniform = [0, 1, 2].map((i) => createParticle({ id: i, x: [i * 0.5, 0, 0], t: 0.5 }));
    const g1 = computeGradients(uniform, 0.36);
    expect([...g1.values()]).toEqual([0, 0, 0]);
    const lone = computeGradients([createParticle({ id: 0, x: [0, 0, 0], t: 1 })], 0.36);
    expect(lone.get(0)).toBe(0);
  });
  it('结果始终落在 [0,1]', () => {
    const sharp = [
      createParticle({ id: 0, x: [0, 0, 0], t: 0 }),
      createParticle({ id: 1, x: [0.01, 0, 0], t: 1 })
    ];
    const gradients = computeGradients(sharp, 0.36);
    for (const value of gradients.values()) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });
});
