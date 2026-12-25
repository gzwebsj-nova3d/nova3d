let _nextId = 1;
export type Shape = number[];
export interface TensorOptions {
  requiresGrad?: boolean;
  name?: string;
}
function prod(shape: readonly number[]): number {
  let n = 1;
  for (const d of shape) {
    if (!Number.isInteger(d) || d < 0) throw new Error(`非法维度 ${d}`);
    n *= d;
  }
  return n;
}
export function broadcastShape(a: readonly number[], b: readonly number[]): number[] | null {
  const n = Math.max(a.length, b.length);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const av = a[a.length - n + i] ?? 1;
    const bv = b[b.length - n + i] ?? 1;
    if (av === bv) out[i] = av;
    else if (av === 1) out[i] = bv;
    else if (bv === 1) out[i] = av;
    else return null;
  }
  return out;
}
function offsetFor(index: readonly number[], shape: readonly number[], fullShape: readonly number[]): number {
  const pad = fullShape.length - shape.length;
  let off = 0;
  for (let i = 0; i < fullShape.length; i++) {
    const si = i - pad;
    const dim = si < 0 ? 1 : shape[si];
    const idx = si < 0 ? 0 : index[si];
    off = off * fullShape[i] + (dim === 1 ? 0 : idx);
  }
  return off;
}
export class Tensor {
  readonly id: number;
  data: Float64Array;
  shape: Shape;
  requiresGrad: boolean;
  grad: Float64Array | null = null;
  name?: string;
  _backward: (() => void) | null = null;
  _parents: Tensor[] = [];
  _visited = false;
  constructor(data: ArrayLike<number>, shape: Shape, opts: TensorOptions = {}) {
    const n = prod(shape);
    const arr = data instanceof Float64Array ? data : Float64Array.from(data);
    if (arr.length !== n) {
      throw new Error(`Tensor 数据长度 ${arr.length} 与 shape [${shape}] 期望 ${n} 不一致`);
    }
    this.id = _nextId++;
    this.data = arr;
    this.shape = shape.slice();
    this.requiresGrad = opts.requiresGrad ?? false;
    this.name = opts.name;
  }
  get size(): number { return this.data.length; }
  get ndim(): number { return this.shape.length; }
  get isScalar(): boolean { return this.shape.length === 0; }
  value(index: number[] = []): number {
    if (index.length !== this.shape.length) {
      throw new Error(`索引维度 ${index.length} 与张量维度 ${this.shape.length} 不符`);
    }
    let off = 0;
    for (let i = 0; i < index.length; i++) {
      if (index[i] < 0 || index[i] >= this.shape[i]) throw new Error(`索引越界：${index[i]} 超出 ${this.shape[i]}`);
      off = off * this.shape[i] + index[i];
    }
    return this.data[off];
  }
  assign(indices: number[], values: ArrayLike<number>): void {
    if (indices.length !== values.length) throw new Error('assign indices/values 长度不一致');
    for (let k = 0; k < indices.length; k++) this.data[indices[k]] = values[k];
  }
  zeroGrad(): void {
    if (this.grad) this.grad.fill(0);
    else this.grad = new Float64Array(this.size);
  }
  detach(): Tensor {
    return new Tensor(this.data, this.shape, { requiresGrad: false, name: this.name ? `${this.name}#detached` : undefined });
  }
  clone(): Tensor {
    return new Tensor(Float64Array.from(this.data), this.shape, { requiresGrad: this.requiresGrad, name: this.name });
  }
  toString(): string {
    const vals = Array.from(this.data.slice(0, 12)).map((v) => Number(v.toFixed(4)));
    const tail = this.size > 12 ? ', …' : '';
    return `Tensor([${this.shape.join(',')}]) [${vals.join(', ')}${tail}]`;
  }
  backward(upstream?: Tensor | Float64Array): void {
    if (!this.requiresGrad) throw new Error('backward() 只能对 requiresGrad=true 的张量调用');
    let seed: Float64Array;
    if (upstream instanceof Tensor) {
      if (!sameShapeLoose(upstream.shape, this.shape)) throw new Error(`上游梯度形状 [${upstream.shape}] 与 [${this.shape}] 不符`);
      seed = Float64Array.from(upstream.data);
    } else if (upstream) {
      if (upstream.length !== this.size) throw new Error(`上游梯度长度 ${upstream.length} 与 ${this.size} 不符`);
      seed = Float64Array.from(upstream);
    } else {
      seed = new Float64Array(this.size).fill(1);
    }
    if (!this.grad) this.grad = new Float64Array(this.size);
    for (let i = 0; i < this.size; i++) this.grad[i] += seed[i];
    const order: Tensor[] = [];
    const stack: Array<{ t: Tensor; expanded: boolean }> = [{ t: this, expanded: false }];
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (!top.expanded) {
        top.expanded = true;
        if (top.t._visited) { stack.pop(); continue; }
        top.t._visited = true;
        for (const p of top.t._parents) {
          if (p.requiresGrad) stack.push({ t: p, expanded: false });
        }
      } else {
        order.push(top.t);
        stack.pop();
      }
    }
    order.reverse();
    for (const t of order) {
      if (t._backward) t._backward();
    }
    for (const t of order) t._visited = false;
    this._visited = false;
  }
}
function sameShapeLoose(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
export function tensor(data: ArrayLike<number>, shape: Shape, opts?: TensorOptions): Tensor {
  return new Tensor(data, shape, opts);
}
export function scalar(v: number, opts?: TensorOptions): Tensor {
  return new Tensor([v], [], opts);
}
export function zeros(shape: Shape, opts?: TensorOptions): Tensor {
  return new Tensor(new Float64Array(prod(shape)), shape, opts);
}
export function ones(shape: Shape, opts?: TensorOptions): Tensor {
  return new Tensor(new Float64Array(prod(shape)).fill(1), shape, opts);
}
export function uniform(shape: Shape, rng: () => number, scale = 1, opts?: TensorOptions): Tensor {
  const t = zeros(shape, opts);
  for (let i = 0; i < t.size; i++) t.data[i] = (rng() * 2 - 1) * scale;
  return t;
}
export function flatIndices(shape: readonly number[]): number[][] {
  const n = prod(shape);
  const out: number[][] = [];
  for (let flat = 0; flat < n; flat++) {
    const idx = new Array<number>(shape.length);
    let rem = flat;
    for (let i = shape.length - 1; i >= 0; i--) {
      idx[i] = rem % shape[i];
      rem = Math.floor(rem / shape[i]);
    }
    out.push(idx);
  }
  return out;
}
export function unflatten(flat: number, shape: readonly number[]): number[] {
  const idx = new Array<number>(shape.length);
  let rem = flat;
  for (let i = shape.length - 1; i >= 0; i--) {
    idx[i] = rem % shape[i];
    rem = Math.floor(rem / shape[i]);
  }
  return idx;
}
export { prod, offsetFor };
