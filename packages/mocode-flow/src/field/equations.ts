import type { FlowParams } from '../params';
import { clamp01, EPS, safeSqrt } from '../numeric';
import { assertFinite } from '../numeric';
export function calcE(grad: number, params: FlowParams): number {
  assertFinite(grad, '梯度 ∇(K+T)');
  const root = safeSqrt(grad + EPS);
  const exponent = (params.alpha * Math.pow(params.tExp, params.bExp)) / root;
  const base = params.lambda1 + Math.pow(params.lambda2, exponent);
  return clamp01(base * base);
}
export function calcK(grad: number, lambda1: number): number {
  assertFinite(grad, '梯度 ∇(K+T)');
  return clamp01(safeSqrt(grad + EPS) / lambda1);
}
export function calcQint(avgG: number, avgV: number, E: number): number {
  assertFinite(avgG, 'Avg(g)');
  assertFinite(avgV, 'Avg(V)');
  const numerator = safeSqrt(avgG + EPS);
  const denominator = safeSqrt(avgV + EPS);
  return clamp01((numerator / denominator) * E);
}
