import type { Tensor } from '../tensor/Tensor';
import { zeros, uniform } from '../tensor/Tensor';
export type Parameter = Tensor;
let _rngState = 0x2f6e2b1;
export function rng(): number {
  _rngState ^= _rngState << 13;
  _rngState ^= _rngState >>> 17;
  _rngState ^= _rngState << 5;
  return ((_rngState >>> 0) % 1_000_000) / 1_000_000;
}
export function seedRng(seed: number): void {
  _rngState = (seed | 0) || 0x2f6e2b1;
}
export class Module {
  private _params = new Map<string, Parameter>();
  private _children = new Map<string, Module>();
  training = true;
  private _prefix = '';
  protected register(name: string, p: Parameter): Parameter {
    this._params.set(name, p);
    return p;
  }
  protected add(name: string, m: Module): Module {
    this._children.set(name, m);
    return m;
  }
  forward(_x: Tensor): Tensor { throw new Error(`${this.constructor.name} 未实现 forward`); }
  __call__(x: Tensor): Tensor { return this.forward(x); }
  parameters(): Array<{ name: string; param: Parameter }> {
    const out: Array<{ name: string; param: Parameter }> = [];
    for (const [name, p] of this._params) out.push({ name: this._prefix + name, param: p });
    for (const [name, child] of this._children) {
      child._prefix = this._prefix + name + '.';
      out.push(...child.parameters());
    }
    return out;
  }
  stateDict(): Record<string, { shape: number[]; data: number[] }> {
    const out: Record<string, { shape: number[]; data: number[] }> = {};
    for (const { name, param } of this.parameters()) {
      out[name] = { shape: param.shape.slice(), data: Array.from(param.data) };
    }
    return out;
  }
  loadStateDict(dict: Record<string, { shape: number[]; data: number[] }>): void {
    const params = new Map(this.parameters().map((p) => [p.name, p.param]));
    for (const [name, entry] of Object.entries(dict)) {
      const p = params.get(name);
      if (!p) throw new Error(`权重包含未知参数 ${name}`);
      if (!Array.isArray(entry.data) || entry.data.length !== p.size) {
        throw new Error(`权重 ${name} 长度 ${entry.data?.length} 与参数 ${p.size} 不符`);
      }
      for (let i = 0; i < p.size; i++) p.data[i] = entry.data[i];
    }
  }
  zeroGrad(): void { for (const { param } of this.parameters()) param.zeroGrad(); }
  train(): void { this.training = true; for (const m of this._children.values()) m.train(); }
  eval(): void { this.training = false; for (const m of this._children.values()) m.eval(); }
}
export function xavier(shape: number[]): Tensor {
  const fanIn = shape.length >= 2 ? shape[1] : shape[0];
  const fanOut = shape.length >= 2 ? shape[0] : shape[0];
  return uniform(shape, rng, Math.sqrt(6 / (fanIn + fanOut)), { requiresGrad: true });
}
export function he(shape: number[]): Tensor {
  const fanIn = shape.length >= 2 ? shape[1] : shape[0];
  return uniform(shape, rng, Math.sqrt(2 / fanIn), { requiresGrad: true });
}
export function paramZeros(shape: number[]): Tensor {
  return zeros(shape, { requiresGrad: true });
}
