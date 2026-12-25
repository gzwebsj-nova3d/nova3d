import type { FlowParams } from '../params';
import { validateParams } from '../params';
import { assertFinite } from '../numeric';
import { residualLoss } from './residual';
import { createRandom } from './random';
import type { ResponseSample } from './samples';
interface ParamBound {
  readonly key: keyof FlowParams;
  readonly min: number;
  readonly max: number;
}
export const SEARCH_DOMAIN: readonly ParamBound[] = [
  { key: 'lambda1', min: 1e-3, max: 1 - 1e-3 },
  { key: 'lambda2', min: 1e-3, max: 1 - 1e-3 },
  { key: 'alpha', min: 0, max: 4 },
  { key: 'tExp', min: 1e-3, max: 2 },
  { key: 'bExp', min: 0, max: 4 },
  { key: 'beta', min: 1e-3, max: 1 - 1e-3 }
];
export function projectParams(params: FlowParams): FlowParams {
  const out: FlowParams = { ...params };
  for (const bound of SEARCH_DOMAIN) {
    out[bound.key] = Math.min(bound.max, Math.max(bound.min, out[bound.key]));
  }
  return out;
}
export function numericGradient(
  params: FlowParams,
  samples: readonly ResponseSample[],
  h = 1e-4
): FlowParams {
  assertFinite(h, '差分步长 h');
  if (h <= 0) throw new Error('差分步长必须为正');
  const gradient: FlowParams = { ...params };
  for (const bound of SEARCH_DOMAIN) {
    const plus: FlowParams = { ...params };
    const minus: FlowParams = { ...params };
    plus[bound.key] = Math.min(bound.max, params[bound.key] + h);
    minus[bound.key] = Math.max(bound.min, params[bound.key] - h);
    gradient[bound.key] =
      (residualLoss(plus, samples) - residualLoss(minus, samples)) / (plus[bound.key] - minus[bound.key]);
  }
  return gradient;
}
export interface CalibrateOptions {
  epochs: number;
  learningRate: number;
  seed: number;
  validationSplit?: number;
  patience?: number;
  init?: FlowParams;
}
export interface CalibrateEpoch {
  epoch: number;
  trainLoss: number;
  validationLoss: number | null;
}
export interface CalibrateResult {
  params: FlowParams;
  history: CalibrateEpoch[];
  trainLoss: number;
  validationLoss: number | null;
  bestEpoch: number;
}
function cloneParams(p: FlowParams): FlowParams {
  return { ...p };
}
export function calibrateParams(
  samples: readonly ResponseSample[],
  options: CalibrateOptions
): CalibrateResult {
  if (samples.length < 2) throw new Error('标定样本数必须 ≥2');
  if (!Number.isInteger(options.epochs) || options.epochs < 1) throw new Error('epochs 必须是正整数');
  if (!Number.isFinite(options.learningRate) || options.learningRate <= 0) {
    throw new Error('learningRate 必须是正有限数');
  }
  const patience = options.patience ?? 20;
  if (!Number.isInteger(patience) || patience < 0) throw new Error('patience 必须是非负整数');
  const init = projectParams(options.init ?? { lambda1: 0.4, lambda2: 0.6, alpha: 1, tExp: 1, bExp: 1, beta: 0.5 });
  validateParams(init);
  const random = createRandom(options.seed);
  const shuffled = random.shuffle(samples);
  const ratio = options.validationSplit ?? 0.2;
  const valCount = ratio > 0 ? Math.min(shuffled.length - 1, Math.max(1, Math.floor(shuffled.length * ratio))) : 0;
  const train = shuffled.slice(0, shuffled.length - valCount);
  const validation = shuffled.slice(shuffled.length - valCount);
  let params = cloneParams(init);
  const history: CalibrateEpoch[] = [];
  let bestLoss = Infinity;
  let bestEpoch = 1;
  let bestParams = cloneParams(params);
  let stale = 0;
  for (let epoch = 1; epoch <= options.epochs; epoch++) {
    const gradient = numericGradient(params, train);
    for (const bound of SEARCH_DOMAIN) {
      params[bound.key] -= options.learningRate * gradient[bound.key];
    }
    params = projectParams(params);
    const trainLoss = residualLoss(params, train);
    const validationLoss = validation.length > 0 ? residualLoss(params, validation) : null;
    history.push({ epoch, trainLoss, validationLoss });
    const metric = validationLoss ?? trainLoss;
    if (metric < bestLoss - 1e-9) {
      bestLoss = metric;
      bestEpoch = epoch;
      bestParams = cloneParams(params);
      stale = 0;
    } else if (patience > 0 && ++stale >= patience) {
      break;
    }
  }
  validateParams(bestParams);
  return {
    params: bestParams,
    history,
    trainLoss: residualLoss(bestParams, train),
    validationLoss: validation.length > 0 ? residualLoss(bestParams, validation) : null,
    bestEpoch
  };
}
