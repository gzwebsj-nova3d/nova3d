export { EPS, assertFinite, clamp01, safeSqrt, mean } from './numeric';
export type { Vec3, Mat3 } from './vec';
export {
  IDENTITY3,
  vadd,
  vsub,
  vscale,
  vdot,
  vcross,
  vnormSq,
  vnorm,
  mat3mul,
  mat3apply,
  mat3det,
  isRotation,
  rotationX,
  rotationY,
  rotationZ
} from './vec';
export type { FlowParticle, FlowParticleInit } from './particle';
export { createParticle, cloneParticle } from './particle';
export type { FlowDomain, FlowEdge } from './domain';
export { MAX_PARTICLES, createDomain, validateDomain, findParticle, adjacencyDegrees, cloneDomain } from './domain';
export type { FlowParams, TopologyThresholds } from './params';
export { validateParams, validateThresholds, DEFAULT_PARAMS, DEFAULT_THRESHOLDS } from './params';
export type { ParticleOp } from './operators/compose';
export { composeOps, assertClosure } from './operators/compose';
export { translateOp, rotateOp, scaleOp } from './operators/rigid';
export { neighborhoodPairs, neighborhoodOf, collisionPairs, projectPlaneOp } from './operators/query';
export type { BoneRotation, SkinBinding, SkeletonBinding } from './operators/skeleton';
export { validateBinding, skeletonOp } from './operators/skeleton';
export { SpatialGrid, gridNeighborhoodPairs, gridCollisionPairs } from './operators/gridIndex';
export type { TopologyReport, TopologyOutcome } from './operators/topology';
export { applyTopology, averageGradient } from './operators/topology';
export { computeGradients } from './field/gradient';
export { calcE, calcK, calcQint } from './field/equations';
export { dampQ } from './field/damping';
export type { LoopState, LoopTrace, LoopInput } from './field/loop';
export { createLoopState, loopStep } from './field/loop';
export type { RandomSource } from './train/random';
export { createRandom } from './train/random';
export type { ResponseSample } from './train/samples';
export { teacherE, teacherQ, generateSamples } from './train/samples';
export { squaredResidual, residualLoss } from './train/residual';
export type { CalibrateOptions, CalibrateEpoch, CalibrateResult } from './train/calibrate';
export { SEARCH_DOMAIN, projectParams, numericGradient, calibrateParams } from './train/calibrate';
export type { ScenarioConfig, ScenarioSetup } from './infer/scenario';
export { PAPER_SCENARIO, buildScenario } from './infer/scenario';
export type { ParamPackage, ContactEstimate, EngineStepResult, EngineSnapshot } from './infer/engine';
export { DEFAULT_PACKAGE, serializePackage, parsePackage, validatePackage, FlowInferenceEngine } from './infer/engine';
