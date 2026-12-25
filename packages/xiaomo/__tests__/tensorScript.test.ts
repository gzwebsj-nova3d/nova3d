import { describe, expect, it } from 'vitest';
import { buildTensorScript, parseTensorOutput } from '../src/operators/tensorScript';
describe('xiaomo tensor bridge', () => {
  it('generates a matmul script with stable input names', () => {
    const script = buildTensorScript({
      op: 'matmul',
      inputs: [
        [[1, 2], [3, 4]],
        [[5, 6], [7, 8]]
      ]
    });
    expect(script.source).toContain('tensor([[1,2],[3,4]])');
    expect(script.source).toContain('nd_matmul(__nova_input_0, __nova_input_1)');
    expect(script.source).toContain('tensor_to_array(__nova_output)');
    expect(script.inputShape).toEqual([2, 2]);
    expect(script.inputElements).toBe(4);
  });
  it('passes axis, padding, stride and kernel parameters to Mo builtins', () => {
    expect(buildTensorScript({ op: 'sum', inputs: [[[1, 2]]], axis: 0 }).source)
      .toContain('nd_sum(__nova_input_0, 0)');
    expect(buildTensorScript({
      op: 'conv2d',
      inputs: [[[[[1]]]], [[[[2]]]]],
      padding: [1, 2],
      stride: [2, 3]
    }).source).toContain('nd_conv2d(__nova_input_0, __nova_input_1, 1, 2, 2, 3)');
    expect(buildTensorScript({
      op: 'maxpool2d',
      inputs: [[[[[1, 2], [3, 4]]]]],
      kernel: [2, 2]
    }).source).toContain('nd_maxpool2d(__nova_input_0, 2, 2, 0, 0, 2, 2)');
  });
  it('requires NCHW tensors for convolution and pooling', () => {
    expect(() => buildTensorScript({
      op: 'conv2d',
      inputs: [[[[1, 2], [3, 4]]], [[[[1, 1], [1, 1]]]]]
    })).toThrow('4 维 NCHW');
    expect(() => buildTensorScript({
      op: 'maxpool2d',
      inputs: [[[1, 2], [3, 4]]],
      kernel: [2, 2]
    })).toThrow('4 维 NCHW');
  });
  it('rejects ragged and non-finite tensors before launching xiaomo', () => {
    expect(() => buildTensorScript({ op: 'relu', inputs: [[[1], [2, 3]]] }))
      .toThrow('规则的 N 维矩形结构');
    expect(() => buildTensorScript({ op: 'relu', inputs: [[Number.NaN]] }))
      .toThrow('有限数值');
  });
  it('validates reshape element counts', () => {
    expect(() => buildTensorScript({ op: 'reshape', inputs: [[[1, 2, 3, 4]]], shape: [2, 3] }))
      .toThrow('元素数量必须一致');
  });
  it('parses the last numeric output line', () => {
    expect(parseTensorOutput('log line\n[19, 22]\n')).toEqual([19, 22]);
    expect(parseTensorOutput('3.5\n')).toBe(3.5);
  });
  it('rejects malformed output', () => {
    expect(() => parseTensorOutput('no tensor here')).toThrow('无法解析');
    expect(() => parseTensorOutput('[1, null]')).toThrow('无法解析');
  });
});
