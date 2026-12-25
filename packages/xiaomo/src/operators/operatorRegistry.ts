import type { TensorOp, TensorRequest } from './types';
const MAX_RANK = 16;
export interface TensorInfo {
  shape: number[];
  elements: number;
}
export interface TensorBuildContext {
  request: TensorRequest;
  refs: readonly string[];
  inputInfo: readonly TensorInfo[];
  requireInputs(count: number): void;
  requireTensorInput(index: number): void;
  integer(value: number, name: string, min?: number, max?: number): number;
  pair(
    value: readonly [number, number] | undefined,
    name: string,
    fallback: readonly [number, number],
    min: number
  ): [number, number];
}
export type TensorExpressionBuilder = (ctx: TensorBuildContext) => string;
export class OperatorRegistry {
  private readonly _builders = new Map<TensorOp, TensorExpressionBuilder>();
  register(op: TensorOp, builder: TensorExpressionBuilder): this {
    this._builders.set(op, builder);
    return this;
  }
  get(op: TensorOp): TensorExpressionBuilder | undefined {
    return this._builders.get(op);
  }
  has(op: TensorOp): boolean {
    return this._builders.has(op);
  }
  get operators(): readonly TensorOp[] {
    return Array.from(this._builders.keys());
  }
  build(op: TensorOp, ctx: TensorBuildContext): string {
    const builder = this._builders.get(op);
    if (!builder) throw new Error(`不支持的张量算子: ${String(op)}`);
    return builder(ctx);
  }
}
const unary = (fn: string): TensorExpressionBuilder => (ctx) => {
  ctx.requireInputs(1);
  ctx.requireTensorInput(0);
  return `${fn}(${ctx.refs[0]})`;
};
const axis = (fn: string): TensorExpressionBuilder => (ctx) => {
  ctx.requireInputs(1);
  ctx.requireTensorInput(0);
  const value = ctx.integer(ctx.request.axis ?? -1, 'axis');
  return `${fn}(${ctx.refs[0]}, ${value})`;
};
const binary = (fn: string, tensorsOnly = false): TensorExpressionBuilder => (ctx) => {
  ctx.requireInputs(2);
  if (tensorsOnly) {
    ctx.requireTensorInput(0);
    ctx.requireTensorInput(1);
  }
  return `${fn}(${ctx.refs[0]}, ${ctx.refs[1]})`;
};
export const tensorOperatorRegistry = new OperatorRegistry()
  .register('relu', unary('nd_relu'))
  .register('tanh', unary('nd_tanh'))
  .register('sigmoid', unary('nd_sigmoid'))
  .register('exp', unary('nd_exp'))
  .register('log', unary('nd_log'))
  .register('abs', unary('nd_abs'))
  .register('sqrt', unary('nd_sqrt'))
  .register('softmax', axis('nd_softmax'))
  .register('sum', axis('nd_sum'))
  .register('mean', axis('nd_mean'))
  .register('min', axis('nd_min'))
  .register('max', axis('nd_max'))
  .register('add', binary('nd_add'))
  .register('sub', binary('nd_sub'))
  .register('mul', binary('nd_mul'))
  .register('div', binary('nd_div'))
  .register('matmul', binary('nd_matmul', true))
  .register('transpose', (ctx) => {
    ctx.requireInputs(1);
    ctx.requireTensorInput(0);
    return `nd_transpose(${ctx.refs[0]})`;
  })
  .register('reshape', (ctx) => {
    ctx.requireInputs(1);
    ctx.requireTensorInput(0);
    const shape = ctx.request.shape;
    if (!shape || shape.length === 0 || shape.length > MAX_RANK) {
      throw new Error('reshape 的 shape 必须包含 1..16 个维度');
    }
    const dims = shape.map((dim, index) => ctx.integer(dim, `shape[${index}]`, 0));
    const outputElements = dims.reduce((total, dim) => total * dim, 1);
    if (outputElements !== ctx.inputInfo[0].elements) {
      throw new Error('reshape 前后的元素数量必须一致');
    }
    return `nd_reshape(${ctx.refs[0]}, [${dims.join(',')}])`;
  })
  .register('conv2d', (ctx) => {
    ctx.requireInputs(2);
    ctx.requireTensorInput(0);
    ctx.requireTensorInput(1);
    if (ctx.inputInfo[0].shape.length !== 4 || ctx.inputInfo[1].shape.length !== 4) {
      throw new Error('conv2d 的输入和卷积核必须为 4 维 NCHW 张量');
    }
    const padding = ctx.pair(ctx.request.padding, 'padding', [0, 0], 0);
    const stride = ctx.pair(ctx.request.stride, 'stride', [1, 1], 1);
    return `nd_conv2d(${ctx.refs[0]}, ${ctx.refs[1]}, ${padding[0]}, ${padding[1]}, ${stride[0]}, ${stride[1]})`;
  })
  .register('maxpool2d', (ctx) => {
    ctx.requireInputs(1);
    ctx.requireTensorInput(0);
    if (ctx.inputInfo[0].shape.length !== 4) {
      throw new Error('maxpool2d 的输入必须为 4 维 NCHW 张量');
    }
    const kernel = ctx.pair(ctx.request.kernel, 'kernel', [1, 1], 1);
    const padding = ctx.pair(ctx.request.padding, 'padding', [0, 0], 0);
    const stride = ctx.pair(ctx.request.stride, 'stride', kernel, 1);
    return `nd_maxpool2d(${ctx.refs[0]}, ${kernel[0]}, ${kernel[1]}, ${padding[0]}, ${padding[1]}, ${stride[0]}, ${stride[1]})`;
  });
