export interface Field {
  readonly data: Float64Array;
  readonly rows: number;
  readonly cols: number;
}
export interface Edges {
  readonly from: Int32Array;
  readonly to: Int32Array;
  readonly count: number;
}
export type EdgeWeights = Float64Array;
export interface EvolveStep {
  step: number;
  maxDelta: number;
  energy: number;
  mean: number[];
  snapshot?: Field;
}
export type EvolveObserver = (info: EvolveStep) => boolean | void;
export interface EvolveResult {
  X: Field;
  Xdot: Field;
  O: Field;
  steps: number;
  aborted: boolean;
}
