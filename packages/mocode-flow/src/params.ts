import { assertFinite } from './numeric';
export interface FlowParams {
  lambda1: number;
  lambda2: number;
  alpha: number;
  tExp: number;
  bExp: number;
  beta: number;
}
export interface TopologyThresholds {
  minWeight: number;
  collinearEps: number;
  overlapDistSq: number;
  addGradient: number;
  mergeDistSq: number;
  densityDistSq: number;
}
export function validateParams(p: FlowParams): void {
  for (const key of ['lambda1', 'lambda2', 'alpha', 'tExp', 'bExp', 'beta'] as const) {
    assertFinite(p[key], `参数 ${key}`);
  }
  if (p.lambda1 <= 0 || p.lambda1 >= 1) throw new Error(`lambda1 必须落在开区间 (0,1)，实际 ${p.lambda1}`);
  if (p.lambda2 <= 0 || p.lambda2 >= 1) throw new Error(`lambda2 必须落在开区间 (0,1)，实际 ${p.lambda2}`);
  if (p.beta <= 0 || p.beta >= 1) throw new Error(`beta 必须落在开区间 (0,1)，实际 ${p.beta}`);
  if (p.alpha < 0) throw new Error(`alpha 必须非负，实际 ${p.alpha}`);
  if (p.tExp <= 0) throw new Error(`tExp 必须为正（t^b 要求底数 t>0），实际 ${p.tExp}`);
  if (p.bExp < 0) throw new Error(`bExp 必须非负，实际 ${p.bExp}`);
}
export function validateThresholds(t: TopologyThresholds): void {
  for (const key of ['minWeight', 'collinearEps', 'overlapDistSq', 'addGradient', 'mergeDistSq', 'densityDistSq'] as const) {
    assertFinite(t[key], `阈值 ${key}`);
    if (t[key] < 0) throw new Error(`阈值 ${key} 必须非负，实际 ${t[key]}`);
  }
  if (t.mergeDistSq <= 0) throw new Error('mergeDistSq 必须为正');
  if (t.densityDistSq <= t.mergeDistSq) throw new Error('densityDistSq 必须大于 mergeDistSq，否则重聚合与密度判定互相矛盾');
}
export const DEFAULT_PARAMS: FlowParams = {
  lambda1: 0.4,
  lambda2: 0.6,
  alpha: 1,
  tExp: 1,
  bExp: 1,
  beta: 0.5
};
export const DEFAULT_THRESHOLDS: TopologyThresholds = {
  minWeight: 0.05,
  collinearEps: 1e-6,
  overlapDistSq: 1e-8,
  addGradient: 0.8,
  mergeDistSq: 0.01,
  densityDistSq: 0.4
};
