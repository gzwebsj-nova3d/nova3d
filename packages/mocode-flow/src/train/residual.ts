import type { FlowParams } from '../params';
import type { ResponseSample } from './samples';
import { calcE, calcQint } from '../field/equations';
import { dampQ } from '../field/damping';
export function squaredResidual(predicted: number, target: number): number {
  return (predicted - target) ** 2;
}
export function residualLoss(params: FlowParams, samples: readonly ResponseSample[]): number {
  if (samples.length === 0) throw new Error('残差损失样本不能为空');
  let q = 0;
  let sum = 0;
  for (const sample of samples) {
    const E = calcE(sample.grad, params);
    const qint = calcQint(sample.avgG, sample.avgV, E);
    q = dampQ(q, qint, params.beta);
    sum += squaredResidual(E, sample.targetE) + squaredResidual(q, sample.targetQ);
  }
  return sum / samples.length;
}
