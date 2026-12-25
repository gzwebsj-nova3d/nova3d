import { Tensor, tensor } from '../tensor/Tensor';
import * as O from '../tensor/ops';
export function mseLoss(pred: Tensor, target: Tensor): Tensor {
  if (pred.size !== target.size) throw new Error(`MSE 尺寸不一致 ${pred.size} vs ${target.size}`);
  const diff = O.sub(pred, O.reshape(target, pred.shape));
  return O.mean(O.mul(diff, diff));
}
export function crossEntropyLoss(logits: Tensor, target: Tensor): Tensor {
  if (logits.ndim !== 2) throw new Error('crossEntropy 需要 logits [B, C]');
  const [b, c] = logits.shape;
  if (target.size !== b) throw new Error(`crossEntropy target 长度 ${target.size} 与 batch ${b} 不符`);
  const logp = O.log(O.softmax(logits, 1));
  let total = 0;
  const targets: number[] = [];
  for (let i = 0; i < b; i++) {
    const t = Math.round(target.data[i]);
    if (t < 0 || t >= c) throw new Error(`类别索引越界 ${t}`);
    targets.push(t);
    total += -logp.data[i * c + t];
  }
  const out = tensor([total / b], [], { requiresGrad: logp.requiresGrad, name: 'crossEntropy' });
  if (logp.requiresGrad) {
    out._parents = [logp];
    out._backward = () => {
      const g = out.grad![0] / b;
      const lp = logp.grad!;
      for (let i = 0; i < b; i++) lp[i * c + targets[i]] += -g;
    };
  }
  return out;
}
export function bceWithLogitsLoss(logits: Tensor, target: Tensor): Tensor {
  if (logits.size !== target.size) throw new Error('BCE 尺寸不一致');
  let total = 0;
  for (let i = 0; i < logits.size; i++) {
    const x = logits.data[i];
    const t = target.data[i];
    total += Math.max(x, 0) - x * t + Math.log(1 + Math.exp(-Math.abs(x)));
  }
  const out = tensor([total / logits.size], [], { requiresGrad: logits.requiresGrad, name: 'bce' });
  if (logits.requiresGrad) {
    out._parents = [logits];
    out._backward = () => {
      const g = out.grad![0] / logits.size;
      const gl = logits.grad!;
      for (let i = 0; i < logits.size; i++) {
        const x = logits.data[i];
        const t = target.data[i];
        gl[i] += g * (1 / (1 + Math.exp(-x)) - t);
      }
    };
  }
  return out;
}
