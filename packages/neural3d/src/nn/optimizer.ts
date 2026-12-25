import { Tensor } from '../tensor/Tensor';
import { Module } from './Module';
export interface Optimizer {
  step(): void;
  zeroGrad(): void;
}
interface ParamState {
  p: Tensor;
  m: Float64Array;
  v: Float64Array;
}
export class SGD implements Optimizer {
  private states: ParamState[];
  private lr: number;
  private momentum: number;
  private weightDecay: number;
  private t = 0;
  constructor(params: Array<{ param: Tensor }>, lr = 0.01, momentum = 0.9, weightDecay = 0) {
    this.lr = lr;
    this.momentum = momentum;
    this.weightDecay = weightDecay;
    this.states = params.filter(({ param }) => param.requiresGrad).map(({ param }) => ({
      p: param, m: new Float64Array(param.size), v: new Float64Array(param.size),
    }));
  }
  static fromModule(m: Module, lr = 0.01, momentum = 0.9, weightDecay = 0): SGD {
    return new SGD(m.parameters(), lr, momentum, weightDecay);
  }
  zeroGrad(): void { for (const s of this.states) s.p.zeroGrad(); }
  step(): void {
    this.t++;
    for (const s of this.states) {
      const g = s.p.grad;
      if (!g) continue;
      for (let i = 0; i < s.p.size; i++) {
        let grad = g[i];
        if (this.weightDecay) grad += this.weightDecay * s.p.data[i];
        if (this.momentum > 0) {
          s.m[i] = this.momentum * s.m[i] + grad;
          grad = s.m[i];
        }
        s.p.data[i] -= this.lr * grad;
      }
    }
  }
}
export class Adam implements Optimizer {
  private states: ParamState[];
  private lr: number;
  private beta1: number;
  private beta2: number;
  private eps: number;
  private weightDecay: number;
  private t = 0;
  constructor(params: Array<{ param: Tensor }>, lr = 0.001, beta1 = 0.9, beta2 = 0.999, eps = 1e-8, weightDecay = 0) {
    this.lr = lr; this.beta1 = beta1; this.beta2 = beta2; this.eps = eps; this.weightDecay = weightDecay;
    this.states = params.filter(({ param }) => param.requiresGrad).map(({ param }) => ({
      p: param, m: new Float64Array(param.size), v: new Float64Array(param.size),
    }));
  }
  static fromModule(m: Module, lr = 0.001, beta1 = 0.9, beta2 = 0.999, eps = 1e-8, weightDecay = 0): Adam {
    return new Adam(m.parameters(), lr, beta1, beta2, eps, weightDecay);
  }
  zeroGrad(): void { for (const s of this.states) s.p.zeroGrad(); }
  step(): void {
    this.t++;
    const bc1 = 1 - Math.pow(this.beta1, this.t);
    const bc2 = 1 - Math.pow(this.beta2, this.t);
    for (const s of this.states) {
      const g = s.p.grad;
      if (!g) continue;
      for (let i = 0; i < s.p.size; i++) {
        let grad = g[i];
        if (this.weightDecay) grad += this.weightDecay * s.p.data[i];
        s.m[i] = this.beta1 * s.m[i] + (1 - this.beta1) * grad;
        s.v[i] = this.beta2 * s.v[i] + (1 - this.beta2) * grad * grad;
        const mh = s.m[i] / bc1;
        const vh = s.v[i] / bc2;
        s.p.data[i] -= this.lr * mh / (Math.sqrt(vh) + this.eps);
      }
    }
  }
}
