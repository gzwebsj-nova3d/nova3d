export type TensorValue = number | readonly TensorValue[];
export type TensorOp =
  | 'add'
  | 'sub'
  | 'mul'
  | 'div'
  | 'matmul'
  | 'relu'
  | 'tanh'
  | 'sigmoid'
  | 'exp'
  | 'log'
  | 'abs'
  | 'sqrt'
  | 'softmax'
  | 'sum'
  | 'mean'
  | 'min'
  | 'max'
  | 'transpose'
  | 'reshape'
  | 'conv2d'
  | 'maxpool2d';
export interface TensorRequest {
  op: TensorOp;
  inputs: readonly TensorValue[];
  shape?: readonly number[];
  axis?: number;
  padding?: readonly [number, number];
  stride?: readonly [number, number];
  kernel?: readonly [number, number];
}
export interface XiaomoCallOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  maxBufferBytes?: number;
  signal?: AbortSignal;
}
export interface XiaomoCommandResult {
  command: string;
  args: string[];
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  elapsedMs: number;
}
export interface XiaomoTensorResult extends XiaomoCommandResult {
  data: TensorValue;
}
export interface XiaomoInferenceResult extends XiaomoCommandResult {
  outputs: string[];
}
