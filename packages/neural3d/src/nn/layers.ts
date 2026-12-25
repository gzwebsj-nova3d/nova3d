import { Tensor, tensor, zeros } from '../tensor/Tensor';
import * as O from '../tensor/ops';
import { Module, xavier, he, paramZeros, rng } from './Module';
export class Linear extends Module {
  readonly inFeatures: number;
  readonly outFeatures: number;
  W: Tensor;
  b: Tensor;
  constructor(inFeatures: number, outFeatures: number, useBias = true) {
    super();
    this.inFeatures = inFeatures;
    this.outFeatures = outFeatures;
    this.W = this.register('W', xavier([outFeatures, inFeatures]));
    this.b = this.register('b', useBias ? paramZeros([outFeatures]) : zeros([outFeatures]));
    if (!useBias) this.b.requiresGrad = false;
  }
  override forward(x: Tensor): Tensor {
    const y = O.matmul(x, O.transpose2d(this.W));
    return O.add(y, O.reshape(this.b, [1, this.outFeatures]));
  }
}
export class Embedding extends Module {
  readonly numEmbeddings: number;
  readonly embeddingDim: number;
  weight: Tensor;
  constructor(numEmbeddings: number, embeddingDim: number) {
    super();
    this.numEmbeddings = numEmbeddings;
    this.embeddingDim = embeddingDim;
    this.weight = this.register('weight', zeros([numEmbeddings, embeddingDim], { requiresGrad: true }));
    for (let i = 0; i < this.weight.size; i++) this.weight.data[i] = (rng() * 2 - 1) * 0.1;
  }
  override forward(x: Tensor): Tensor { return O.embedding(x, this.weight); }
}
export class ReLU extends Module {
  override forward(x: Tensor): Tensor { return O.relu(x); }
}
export class Tanh extends Module {
  override forward(x: Tensor): Tensor { return O.tanh(x); }
}
export class Sigmoid extends Module {
  override forward(x: Tensor): Tensor { return O.sigmoid(x); }
}
export class Flatten extends Module {
  override forward(x: Tensor): Tensor {
    const b = x.shape[0];
    return O.reshape(x, [b, x.size / b]);
  }
}
export class Conv2D extends Module {
  readonly outChannels: number;
  W: Tensor; b: Tensor;
  stride: number; pad: number;
  constructor(inChannels: number, outChannels: number, kernel: number, stride = 1, pad = 0, useBias = true) {
    super();
    this.outChannels = outChannels;
    this.stride = stride;
    this.pad = pad;
    this.W = this.register('W', he([outChannels, inChannels, kernel, kernel]));
    this.b = this.register('b', useBias ? paramZeros([outChannels]) : zeros([outChannels]));
    if (!useBias) this.b.requiresGrad = false;
  }
  override forward(x: Tensor): Tensor {
    if (x.ndim !== 4) throw new Error('Conv2D 输入必须是 [B,C,H,W]');
    const [b, , h, w] = x.shape;
    const kh = this.W.shape[2], kw = this.W.shape[3];
    const oh = Math.floor((h + 2 * this.pad - kh) / this.stride) + 1;
    const ow = Math.floor((w + 2 * this.pad - kw) / this.stride) + 1;
    const inputs: Tensor[] = [];
    const sampleSize = x.shape[1] * h * w;
    for (let i = 0; i < b; i++) {
      const xi = tensor(x.data.slice(i * sampleSize, (i + 1) * sampleSize), [x.shape[1], h, w], { requiresGrad: x.requiresGrad });
      if (x.requiresGrad) {
        xi._parents = [x];
        const off = i * sampleSize;
        xi._backward = () => {
          if (!xi.grad) return;
          if (!x.grad) x.grad = new Float64Array(x.size);
          const pg = x.grad;
          for (let k = 0; k < xi.grad.length; k++) pg[off + k] += xi.grad[k];
        };
      }
      inputs.push(xi);
    }
    const outs: Tensor[] = [];
    for (const xi of inputs) {
      let o = O.conv2d(xi, this.W, this.b.requiresGrad ? this.b : undefined, this.stride, this.pad);
      outs.push(O.reshape(o, [1, this.outChannels * oh * ow]));
    }
    let y = outs[0];
    for (let i = 1; i < outs.length; i++) y = O.concat([y, outs[i]], 0);
    return O.reshape(y, [b, this.outChannels, oh, ow]);
  }
}
export class MaxPool2D extends Module {
  k: number; stride: number;
  constructor(k = 2, stride = 2) { super(); this.k = k; this.stride = stride; }
  override forward(x: Tensor): Tensor {
    if (x.ndim !== 4) throw new Error('MaxPool2D 输入必须是 [B,C,H,W]');
    const [b, c, h, w] = x.shape;
    const oh = Math.floor((h - this.k) / this.stride) + 1;
    const ow = Math.floor((w - this.k) / this.stride) + 1;
    const outs: Tensor[] = [];
    for (let i = 0; i < b; i++) {
      const xi = tensor(x.data.slice(i * c * h * w, (i + 1) * c * h * w), [c, h, w], { requiresGrad: x.requiresGrad });
      if (x.requiresGrad) {
        xi._parents = [x];
        const off = i * c * h * w;
        xi._backward = () => {
          if (!xi.grad) return;
          if (!x.grad) x.grad = new Float64Array(x.size);
          const pg = x.grad;
          for (let k = 0; k < xi.grad.length; k++) pg[off + k] += xi.grad[k];
        };
      }
      const o = O.maxpool2d(xi, this.k, this.stride);
      outs.push(O.reshape(o, [1, c * oh * ow]));
    }
    let y = outs[0];
    for (let i = 1; i < outs.length; i++) y = O.concat([y, outs[i]], 0);
    return O.reshape(y, [b, c, oh, ow]);
  }
}
export class Sequential extends Module {
  layers: Module[];
  constructor(...layers: Module[]) {
    super();
    this.layers = layers;
    layers.forEach((l, i) => this.add(String(i), l));
  }
  override forward(x: Tensor): Tensor {
    let y = x;
    for (const layer of this.layers) y = layer.forward(y);
    return y;
  }
}
