import type { FlowDomain } from '../domain';
import { cloneDomain, findParticle } from '../domain';
import type { FlowParticle } from '../particle';
import { cloneParticle } from '../particle';
import type { FlowParams, TopologyThresholds } from '../params';
import { validateParams, validateThresholds, DEFAULT_PARAMS, DEFAULT_THRESHOLDS } from '../params';
import { assertFinite, mean } from '../numeric';
import type { Mat3, Vec3 } from '../vec';
import { rotationY, vnorm } from '../vec';
import type { ParticleOp } from '../operators/compose';
import { composeOps } from '../operators/compose';
import { translateOp, rotateOp } from '../operators/rigid';
import { gridCollisionPairs } from '../operators/gridIndex';
import { createLoopState, loopStep, type LoopState, type LoopTrace } from '../field/loop';
import { buildScenario, PAPER_SCENARIO, type ScenarioConfig, type ScenarioSetup } from './scenario';
export interface ParamPackage {
  readonly version: 1;
  readonly params: FlowParams;
  readonly thresholds: TopologyThresholds;
  readonly r0Sq: number;
  readonly gate: number;
  readonly source: 'trained' | 'default';
}
export const DEFAULT_PACKAGE: ParamPackage = {
  version: 1,
  params: DEFAULT_PARAMS,
  thresholds: DEFAULT_THRESHOLDS,
  r0Sq: PAPER_SCENARIO.r0Sq,
  gate: 0.1,
  source: 'default'
};
export function serializePackage(pkg: ParamPackage): string {
  validatePackage(pkg);
  return JSON.stringify(pkg, null, 2);
}
export function validatePackage(pkg: ParamPackage): void {
  if (pkg.version !== 1) throw new Error(`参数包版本不支持：${String(pkg.version)}`);
  validateParams(pkg.params);
  validateThresholds(pkg.thresholds);
  assertFinite(pkg.r0Sq, 'r0Sq');
  if (pkg.r0Sq <= 0) throw new Error('r0Sq 必须为正');
  assertFinite(pkg.gate, 'gate');
  if (pkg.gate < 0 || pkg.gate > 1) throw new Error(`gate 必须落在 [0,1]，实际 ${pkg.gate}`);
  if (pkg.source !== 'trained' && pkg.source !== 'default') throw new Error('参数包 source 必须是 trained 或 default');
}
export function parsePackage(json: string): ParamPackage {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error('参数包不是合法 JSON');
  }
  if (typeof raw !== 'object' || raw === null) throw new Error('参数包必须是 JSON 对象');
  const pkg = raw as ParamPackage;
  if (typeof pkg.params !== 'object' || pkg.params === null) throw new Error('参数包缺少 params');
  if (typeof pkg.thresholds !== 'object' || pkg.thresholds === null) throw new Error('参数包缺少 thresholds');
  validatePackage(pkg);
  return {
    version: 1,
    params: { ...pkg.params },
    thresholds: { ...pkg.thresholds },
    r0Sq: pkg.r0Sq,
    gate: pkg.gate,
    source: pkg.source
  };
}
export interface ContactEstimate {
  count: number;
  normal: Vec3 | null;
}
export interface EngineStepResult {
  trace: LoopTrace;
  moved: boolean;
  contact: ContactEstimate;
}
export interface EngineSnapshot {
  domain: FlowDomain;
  faces: number[][];
  pool: FlowParticle[];
  state: LoopState;
}
function rotateAroundCentroid(rotation: Mat3, particles: readonly FlowParticle[]): FlowParticle[] {
  const c: Vec3 = [
    mean(particles.map((p) => p.x[0])),
    mean(particles.map((p) => p.x[1])),
    mean(particles.map((p) => p.x[2]))
  ];
  return composeOps(translateOp([-c[0], -c[1], -c[2]]), rotateOp(rotation), translateOp(c))(particles);
}
export class FlowInferenceEngine {
  private readonly pkg: ParamPackage;
  private readonly config: ScenarioConfig;
  private setup: ScenarioSetup;
  private faces: number[][];
  private state: LoopState;
  constructor(pkg: ParamPackage = DEFAULT_PACKAGE, config: ScenarioConfig = PAPER_SCENARIO) {
    validatePackage(pkg);
    this.pkg = { ...pkg, params: { ...pkg.params }, thresholds: { ...pkg.thresholds } };
    this.config = { ...config, approachDelta: [...config.approachDelta] as Vec3 };
    this.setup = buildScenario(this.config);
    this.faces = this.setup.faces.map((f) => [...f]);
    this.state = createLoopState();
  }
  get domain(): FlowDomain {
    return this.setup.domain;
  }
  get currentFaces(): number[][] {
    return this.faces;
  }
  get currentState(): LoopState {
    return { ...this.state };
  }
  reset(): void {
    this.setup = buildScenario(this.config);
    this.faces = this.setup.faces.map((f) => [...f]);
    this.state = createLoopState();
  }
  private subsetParticles(ids: readonly number[]): FlowParticle[] {
    return ids
      .map((id) => findParticle(this.setup.domain, id))
      .filter((p): p is FlowParticle => p !== undefined);
  }
  private applyToSubset(ids: readonly number[], op: ParticleOp): void {
    const moved = op(this.subsetParticles(ids));
    for (const q of moved) {
      const p = findParticle(this.setup.domain, q.id);
      if (p) p.x = q.x;
    }
  }
  estimateContact(): ContactEstimate {
    const pairs = gridCollisionPairs(
      this.subsetParticles(this.setup.agentIds),
      this.subsetParticles(this.setup.cubeIds),
      this.config.epsSq
    );
    if (pairs.length === 0) return { count: 0, normal: null };
    let acc: Vec3 = [0, 0, 0];
    for (const [agentId, cubeId] of pairs) {
      const a = findParticle(this.setup.domain, agentId)!;
      const c = findParticle(this.setup.domain, cubeId)!;
      const dir: Vec3 = [c.x[0] - a.x[0], c.x[1] - a.x[1], c.x[2] - a.x[2]];
      const len = vnorm(dir);
      if (len > 1e-12) acc = [acc[0] + dir[0] / len, acc[1] + dir[1] / len, acc[2] + dir[2] / len];
    }
    const norm = vnorm(acc);
    return { count: pairs.length, normal: norm > 1e-12 ? [acc[0] / norm, acc[1] / norm, acc[2] / norm] : null };
  }
  step(): EngineStepResult {
    const r = loopStep(
      {
        domain: this.setup.domain,
        faces: this.faces,
        pool: this.setup.pool,
        params: this.pkg.params,
        thresholds: this.pkg.thresholds,
        r0Sq: this.pkg.r0Sq
      },
      this.state
    );
    this.faces = r.faces;
    this.state = r.state;
    const alreadyContact = this.estimateContact().count > 0;
    const moved = r.trace.F >= this.pkg.gate && !alreadyContact;
    if (moved) {
      this.applyToSubset(this.setup.cubeIds, translateOp(this.config.approachDelta));
      this.applyToSubset(this.setup.agentIds, (input) => rotateAroundCentroid(rotationY(this.config.spinAngle), input));
    }
    const contact = this.estimateContact();
    return { trace: r.trace, moved, contact };
  }
  run(steps: number): EngineStepResult[] {
    if (!Number.isInteger(steps) || steps < 1) throw new Error('steps 必须是正整数');
    const results: EngineStepResult[] = [];
    for (let i = 0; i < steps; i++) results.push(this.step());
    return results;
  }
  snapshot(): EngineSnapshot {
    return {
      domain: cloneDomain(this.setup.domain),
      faces: this.faces.map((f) => [...f]),
      pool: this.setup.pool.map(cloneParticle),
      state: { ...this.state }
    };
  }
  restore(snap: EngineSnapshot): void {
    this.setup = {
      ...this.setup,
      domain: cloneDomain(snap.domain),
      faces: snap.faces.map((f) => [...f]),
      pool: snap.pool.map(cloneParticle)
    };
    this.faces = snap.faces.map((f) => [...f]);
    this.state = { ...snap.state };
  }
}
