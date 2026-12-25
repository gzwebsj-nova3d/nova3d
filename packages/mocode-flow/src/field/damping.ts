import { clamp01 } from '../numeric';
import { assertFinite } from '../numeric';
export function dampQ(prevQ: number, qint: number, beta: number): number {
  assertFinite(prevQ, 'Q_t');
  assertFinite(qint, 'Q_int');
  assertFinite(beta, 'β');
  if (beta <= 0 || beta >= 1) throw new Error(`阻尼系数 β 必须落在 (0,1)，实际 ${beta}`);
  return clamp01(beta * qint + (1 - beta) * prevQ);
}
