import { describe, expect, it } from 'vitest';
import { calibrateParams, numericGradient, projectParams, SEARCH_DOMAIN } from '../src/train/calibrate';
import { generateSamples } from '../src/train/samples';
import { residualLoss } from '../src/train/residual';
import { DEFAULT_PARAMS, validateParams } from '../src/params';
describe('超参数自动回归标定（论文1 §11 后续工作1）', () => {
  const samples = generateSamples(240, 20261212);
  it('projectParams 把参数投影回搜索域', () => {
    const projected = projectParams({ lambda1: 2, lambda2: -1, alpha: 9, tExp: 0, bExp: -3, beta: 5 });
    for (const bound of SEARCH_DOMAIN) {
      expect(projected[bound.key]).toBeGreaterThanOrEqual(bound.min);
      expect(projected[bound.key]).toBeLessThanOrEqual(bound.max);
    }
    validateParams(projected);
  });
  it('numericGradient 给出有限梯度', () => {
    const gradient = numericGradient(DEFAULT_PARAMS, samples.slice(0, 40));
    for (const bound of SEARCH_DOMAIN) {
      expect(Number.isFinite(gradient[bound.key])).toBe(true);
    }
  });
  it('残差损失随标定下降', () => {
    const result = calibrateParams(samples, {
      epochs: 80,
      learningRate: 0.1,
      seed: 7,
      validationSplit: 0.2,
      patience: 30
    });
    const initialLoss = residualLoss(DEFAULT_PARAMS, samples);
    const finalLoss = residualLoss(result.params, samples);
    expect(finalLoss).toBeLessThan(initialLoss);
    expect(result.history.length).toBeGreaterThan(1);
    expect(result.history.length).toBeLessThanOrEqual(80);
    expect(result.bestEpoch).toBeGreaterThanOrEqual(1);
    validateParams(result.params);
  });
  it('确定性：同种子同结果', () => {
    const options = { epochs: 20, learningRate: 0.1, seed: 11, validationSplit: 0.2, patience: 10 };
    const a = calibrateParams(samples, options);
    const b = calibrateParams(samples, options);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('拒绝非法选项', () => {
    expect(() => calibrateParams(samples, { epochs: 0, learningRate: 0.1, seed: 1 })).toThrow();
    expect(() => calibrateParams(samples, { epochs: 10, learningRate: -1, seed: 1 })).toThrow();
    expect(() => calibrateParams([], { epochs: 10, learningRate: 0.1, seed: 1 })).toThrow();
  });
});
