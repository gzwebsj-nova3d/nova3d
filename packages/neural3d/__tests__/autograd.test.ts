import { describe, it, expect } from 'vitest';
import { Tensor, tensor } from '../src/tensor/Tensor';
import * as O from '../src/tensor/ops';
import { Conv2D } from '../src/nn/layers';
function gradCheck(f: (xs: Tensor[]) => Tensor, xs: Tensor[], h = 1e-5, tol = 1e-4): void {
  const out = f(xs);
  out.backward();
  for (let xi = 0; xi < xs.length; xi++) {
    const x = xs[xi];
    for (let i = 0; i < x.size; i++) {
      const orig = x.data[i];
      x.data[i] = orig + h; const yp = f(xs).data[0];
      x.data[i] = orig - h; const ym = f(xs).data[0];
      x.data[i] = orig;
      const numeric = (yp - ym) / (2 * h);
      const analytic = x.grad![i];
      expect(Math.abs(analytic - numeric)).toBeLessThan(tol * Math.max(1, Math.abs(numeric)));
    }
  }
}
describe('autograd 数值梯度校验', () => {
  it('二元逐元素算子', () => {
    gradCheck(
      ([a, b]) => O.sum(O.mul(O.add(a, b), O.sub(a, b))),
      [tensor([1, 2, 3, 4], [2, 2], { requiresGrad: true }), tensor([0.5, -1, 2, 3], [2, 2], { requiresGrad: true })],
    );
  });
  it('matmul + bias + tanh', () => {
    gradCheck(
      ([x, w, b]) => O.sum(O.tanh(O.add(O.matmul(x, w), b))),
      [
        tensor([0.1, 0.4, -0.2, 0.7], [2, 2], { requiresGrad: true }),
        tensor([0.3, -0.5, 0.8, 0.2], [2, 2], { requiresGrad: true }),
        tensor([0.1, -0.1], [1, 2], { requiresGrad: true }),
      ],
    );
  });
  it('softmax + cross entropy 形态', () => {
    gradCheck(
      ([logits]) => O.sum(O.log(O.softmax(logits, 1))),
      [tensor([0.2, 0.5, -0.3, 0.9, 0.1, 0.4], [2, 3], { requiresGrad: true })],
    );
  });
  it('conv2d 前向+反向', () => {
    gradCheck(
      ([x, w]) => O.sum(O.conv2d(x, w)),
      [
        tensor([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, -0.1, 0.2, 0.0], [1, 3, 3], { requiresGrad: true }),
        tensor([0.3, -0.2, 0.1, 0.4, 0.2, -0.5, 0.6, 0.1, 0.2], [1, 1, 3, 3], { requiresGrad: true }),
      ],
    );
  });
  it('maxpool2d 反向', () => {
    gradCheck(
      ([x]) => O.sum(O.maxpool2d(x, 2, 2)),
      [tensor([1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 3, 3], { requiresGrad: true })],
      1e-5, 1e-3,
    );
  });
});
describe('批尺寸梯度校验', () => {
  it('Conv2D 层批梯度 = 两个单样本梯度之和', () => {
    const xb = tensor([0.1,0.2,0.3,0.4,0.5,0.6,-0.1,0.2,0.0, 0.2,0.0,-0.2,0.4,0.1,0.3,0.0,0.6,-0.3], [2,1,3,3], { requiresGrad: true });
    const layer = new Conv2D(1,1,3,1,1);
    const out = O.sum(layer.forward(xb));
    out.backward();
    const x0 = tensor([0.1,0.2,0.3,0.4,0.5,0.6,-0.1,0.2,0.0],[1,1,3,3],{requiresGrad:true});
    const x1 = tensor([0.2,0.0,-0.2,0.4,0.1,0.3,0.0,0.6,-0.3],[1,1,3,3],{requiresGrad:true});
    O.sum(layer.forward(x0)).backward();
    O.sum(layer.forward(x1)).backward();
    for (let i=0;i<9;i++) expect(Math.abs(xb.grad![i]-x0.grad![i])).toBeLessThan(1e-9);
    for (let i=0;i<9;i++) expect(Math.abs(xb.grad![9+i]-x1.grad![i])).toBeLessThan(1e-9);
  });
});
