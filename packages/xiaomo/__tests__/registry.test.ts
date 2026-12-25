import { describe, it, expect } from 'vitest';
import { OperatorRegistry, tensorOperatorRegistry } from '../src/operators/operatorRegistry';
import { templateRegistry } from '../src/business/templateRegistry';
import { buildTensorScript } from '../src/operators/tensorScript';
import type { TensorOp, TensorRequest } from '../src/operators/types';
const UNARY: TensorOp[] = ['relu', 'tanh', 'sigmoid', 'exp', 'log', 'abs', 'sqrt'];
const AXIS: TensorOp[] = ['softmax', 'sum', 'mean', 'min', 'max'];
const BINARY: TensorOp[] = ['add', 'sub', 'mul', 'div', 'matmul'];
const FN: Record<TensorOp, string> = {
  relu: 'nd_relu', tanh: 'nd_tanh', sigmoid: 'nd_sigmoid', exp: 'nd_exp',
  log: 'nd_log', abs: 'nd_abs', sqrt: 'nd_sqrt',
  softmax: 'nd_softmax', sum: 'nd_sum', mean: 'nd_mean', min: 'nd_min', max: 'nd_max',
  add: 'nd_add', sub: 'nd_sub', mul: 'nd_mul', div: 'nd_div', matmul: 'nd_matmul',
  transpose: 'nd_transpose', reshape: 'nd_reshape', conv2d: 'nd_conv2d', maxpool2d: 'nd_maxpool2d'
};
function requestFor(op: TensorOp): TensorRequest {
  const matrix = [[1, 2], [3, 4]];
  const volume = [[[[1]]]];
  if (UNARY.includes(op) || AXIS.includes(op)) return { op, inputs: [matrix], axis: 0 };
  if (BINARY.includes(op)) return { op, inputs: [matrix, matrix] };
  if (op === 'transpose') return { op, inputs: [matrix] };
  if (op === 'reshape') return { op, inputs: [matrix], shape: [4] };
  if (op === 'conv2d') return { op, inputs: [volume, volume] };
  return { op, inputs: [volume], kernel: [1, 1] };
}
describe('tensorOperatorRegistry', () => {
  it('注册了全部 21 个内置算子，无重复', () => {
    const ops = tensorOperatorRegistry.operators;
    expect(ops).toHaveLength(21);
    expect(new Set(ops).size).toBe(21);
    for (const op of ops) expect(tensorOperatorRegistry.has(op)).toBe(true);
  });
  it('每个算子都能编译出对应的 .mo 表达式', () => {
    for (const op of tensorOperatorRegistry.operators) {
      const script = buildTensorScript(requestFor(op));
      expect(script.source, `${op} 应生成 ${FN[op]}`).toContain(`${FN[op]}(`);
    }
  });
  it('注册表可扩展：自定义实例互不影响', () => {
    const custom = new OperatorRegistry();
    expect(custom.has('add')).toBe(false);
    custom.register('add', (ctx) => `custom_add(${ctx.refs.join(',')})`);
    expect(custom.has('add')).toBe(true);
    expect(custom.operators).toEqual(['add']);
    expect(tensorOperatorRegistry.operators).toHaveLength(21);
  });
  it('非法输入仍由算子校验器拦截', () => {
    expect(() => buildTensorScript({ op: 'relu', inputs: [[[1], [2, 3]]] })).toThrow('矩形');
    expect(() => buildTensorScript({ op: 'reshape', inputs: [[1, 2]], shape: [3] })).toThrow('元素数量');
  });
});
describe('templateRegistry', () => {
  it('注册了 22 个模板', () => {
    expect(templateRegistry.size).toBe(22);
    expect(new Set(templateRegistry.names).size).toBe(22);
  });
  it('关键词匹配与优先级符合原实现', () => {
    expect(templateRegistry.match('坦克')).toBe('tank');
    expect(templateRegistry.match('TANK')).toBe('tank');
    expect(templateRegistry.match('living room')).toBe('livingroom');
    expect(templateRegistry.match('城市街景')).toBe('street');
    expect(templateRegistry.match('不存在的模板')).toBeNull();
  });
});
