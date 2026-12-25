import type { FlowDomain } from '../domain';
import type { FlowParticle } from '../particle';
import type { FlowParams, TopologyThresholds } from '../params';
import { validateParams, validateThresholds } from '../params';
import { mean, assertFinite } from '../numeric';
import { vnorm } from '../vec';
import { computeGradients } from './gradient';
import { calcE, calcK, calcQint } from './equations';
import { dampQ } from './damping';
import { applyTopology, type TopologyReport } from '../operators/topology';
export interface LoopState {
  q: number;
  step: number;
}
export interface LoopTrace {
  step: number;
  avgGrad: number;
  avgE: number;
  avgK: number;
  avgG: number;
  avgV: number;
  qint: number;
  q: number;
  F: number;
  topology: TopologyReport;
}
export interface LoopInput {
  domain: FlowDomain;
  faces: number[][];
  pool: FlowParticle[];
  params: FlowParams;
  thresholds: TopologyThresholds;
  r0Sq: number;
}
export function createLoopState(): LoopState {
  return { q: 0, step: 0 };
}
export function loopStep(input: LoopInput, state: LoopState): { faces: number[][]; state: LoopState; trace: LoopTrace } {
  validateParams(input.params);
  validateThresholds(input.thresholds);
  assertFinite(input.r0Sq, 'r0');
  if (input.r0Sq <= 0) throw new Error('r0Sq 必须为正');
  const { domain, params, thresholds } = input;
  const gradients = computeGradients(domain.particles, input.r0Sq);
  const eValues: number[] = [];
  const kValues: number[] = [];
  for (const p of domain.particles) {
    const grad = gradients.get(p.id) ?? 0;
    p.k = calcK(grad, params.lambda1);
    eValues.push(calcE(grad, params));
    kValues.push(p.k);
  }
  const avgG = mean([...gradients.values()]);
  const avgV = mean(domain.particles.map((p) => vnorm(p.v)));
  const avgE = mean(eValues);
  const avgK = mean(kValues);
  const qint = calcQint(avgG, avgV, avgE);
  const q = dampQ(state.q, qint, params.beta);
  const F = q;
  const { faces, report } = applyTopology(domain, input.faces, gradients, input.pool, thresholds);
  return {
    faces,
    state: { q, step: state.step + 1 },
    trace: {
      step: state.step + 1,
      avgGrad: mean([...gradients.values()]),
      avgE,
      avgK,
      avgG,
      avgV,
      qint,
      q,
      F,
      topology: report
    }
  };
}
