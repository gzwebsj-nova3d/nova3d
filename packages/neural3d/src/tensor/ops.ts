import { Tensor, tensor, zeros, type Shape } from './Tensor';
function prod(shape: readonly number[]): number {
  let n = 1;
  for (const d of shape) n *= d;
  return n;
}
function needGrad(...ts: Tensor[]): boolean {
  return ts.some((t) => t.requiresGrad);
}
function ensureGrad(t: Tensor): Float64Array {
  if (!t.grad) t.grad = new Float64Array(t.size);
  return t.grad;
}
function offsets(shape: readonly number[], full: readonly number[]): number[] {
  const n = prod(full);
  const pad = full.length - shape.length;
  const out = new Array<number>(n);
  const fullIdx = new Array<number>(full.length);
  for (let f = 0; f < n; f++) {
    let rem = f;
    for (let i = full.length - 1; i >= 0; i--) { fullIdx[i] = rem % full[i]; rem = Math.floor(rem / full[i]); }
    let off = 0;
    for (let i = 0; i < full.length; i++) {
      const si = i - pad;
      const dim = si < 0 ? 1 : shape[si];
      const iv = si < 0 ? 0 : fullIdx[i];
      off = off * full[i] + (dim === 1 ? 0 : iv);
    }
    out[f] = off;
  }
  return out;
}
function broadcastShape(a: readonly number[], b: readonly number[]): number[] | null {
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
type BinaryKind = 'add' | 'sub' | 'mul' | 'div';
function binary(a: Tensor, b: Tensor, kind: BinaryKind): Tensor {
  if (!(a instanceof Tensor) || !(b instanceof Tensor)) throw new Error(`${kind} 参数必须是 Tensor`);
  const full = broadcastShape(a.shape, b.shape);
  if (!full) throw new Error(`${kind} 形状不可广播：[${a.shape}] vs [${b.shape}]`);
  const data = new Float64Array(prod(full));
  const oa = offsets(a.shape, full);
  const ob = offsets(b.shape, full);
  for (let i = 0; i < data.length; i++) {
    const av = a.data[oa[i]];
    const bv = b.data[ob[i]];
    switch (kind) {
      case 'add': data[i] = av + bv; break;
      case 'sub': data[i] = av - bv; break;
      case 'mul': data[i] = av * bv; break;
      case 'div':
        if (bv === 0) throw new Error(`${kind} 除零`);
        data[i] = av / bv;
        break;
    }
  }
  const out = tensor(data, full, { requiresGrad: needGrad(a, b), name: `${kind}` });
  if (out.requiresGrad) {
    out._parents = [a, b];
    out._backward = () => {
      const g = out.grad!;
      if (a.requiresGrad) {
        const ga = ensureGrad(a);
        for (let i = 0; i < g.length; i++) {
          const bv = b.data[ob[i]];
          let local = 1;
          if (kind === 'mul') local = bv;
          else if (kind === 'div') local = 1 / bv;
          else if (kind === 'sub') local = 1;
          ga[oa[i]] += g[i] * local;
        }
      }
      if (b.requiresGrad) {
        const gb = ensureGrad(b);
        for (let i = 0; i < g.length; i++) {
          const av = a.data[oa[i]];
          const bv = b.data[ob[i]];
          let local = 1;
          if (kind === 'add') local = 1;
          else if (kind === 'sub') local = -1;
          else if (kind === 'mul') local = av;
          else if (kind === 'div') local = -av / (bv * bv);
          gb[ob[i]] += g[i] * local;
        }
      }
    };
  }
  return out;
}
export function add(a: Tensor, b: Tensor | number): Tensor {
  return binary(a, typeof b === 'number' ? tensor([b], []) : b, 'add');
}
export function sub(a: Tensor, b: Tensor | number): Tensor {
  return binary(a, typeof b === 'number' ? tensor([b], []) : b, 'sub');
}
export function mul(a: Tensor, b: Tensor | number): Tensor {
  return binary(a, typeof b === 'number' ? tensor([b], []) : b, 'mul');
}
export function div(a: Tensor, b: Tensor | number): Tensor {
  return binary(a, typeof b === 'number' ? tensor([b], []) : b, 'div');
}
export function neg(a: Tensor): Tensor { return mul(a, -1); }
function unary(a: Tensor, fwd: (x: number) => number, bwd: (x: number, y: number) => number, name: string): Tensor {
  const data = new Float64Array(a.size);
  for (let i = 0; i < a.size; i++) data[i] = fwd(a.data[i]);
  const out = tensor(data, a.shape, { requiresGrad: a.requiresGrad, name });
  if (out.requiresGrad) {
    out._parents = [a];
    out._backward = () => {
      const g = out.grad!;
      const ga = ensureGrad(a);
      for (let i = 0; i < a.size; i++) ga[i] += g[i] * bwd(a.data[i], data[i]);
    };
  }
  return out;
}
export function relu(a: Tensor): Tensor {
  return unary(a, (x) => Math.max(0, x), (x) => (x > 0 ? 1 : 0), 'relu');
}
export function sigmoid(a: Tensor): Tensor {
  return unary(a, (x) => 1 / (1 + Math.exp(-x)), (_x, y) => y * (1 - y), 'sigmoid');
}
export function tanh(a: Tensor): Tensor {
  return unary(a, (x) => Math.tanh(x), (_x, y) => 1 - y * y, 'tanh');
}
export function exp(a: Tensor): Tensor {
  return unary(a, (x) => Math.exp(x), (_x, y) => y, 'exp');
}
export function log(a: Tensor): Tensor {
  return unary(a, (x) => Math.log(Math.max(1e-12, x)), (x) => 1 / Math.max(1e-12, x), 'log');
}
export function softmax(a: Tensor, axis = a.ndim - 1): Tensor {
  if (axis < 0) axis += a.ndim;
  const shape = a.shape;
  const outer = prod(shape.slice(0, axis));
  const dim = shape[axis];
  const inner = prod(shape.slice(axis + 1));
  const stride = dim * inner;
  const data = new Float64Array(a.size);
  for (let o = 0; o < outer; o++) {
    for (let i = 0; i < inner; i++) {
      const base = o * stride + i;
      let max = -Infinity;
      for (let d = 0; d < dim; d++) max = Math.max(max, a.data[base + d * inner]);
      let sum = 0;
      for (let d = 0; d < dim; d++) { const e = Math.exp(a.data[base + d * inner] - max); data[base + d * inner] = e; sum += e; }
      for (let d = 0; d < dim; d++) data[base + d * inner] /= sum;
    }
  }
  const out = tensor(data, shape, { requiresGrad: a.requiresGrad, name: 'softmax' });
  if (out.requiresGrad) {
    out._parents = [a];
    out._backward = () => {
      const g = out.grad!;
      const ga = ensureGrad(a);
      for (let o = 0; o < outer; o++) {
        for (let i = 0; i < inner; i++) {
          const base = o * stride + i;
          let dot = 0;
          for (let d = 0; d < dim; d++) dot += g[base + d * inner] * data[base + d * inner];
          for (let d = 0; d < dim; d++) {
            const y = data[base + d * inner];
            ga[base + d * inner] += y * (g[base + d * inner] - dot);
          }
        }
      }
    };
  }
  return out;
}
export function reshape(a: Tensor, shape: Shape): Tensor {
  const n = prod(shape);
  if (n !== a.size) throw new Error(`reshape [${a.shape}] -> [${shape}] 元素数不一致 ${a.size} vs ${n}`);
  const out = tensor(a.data, shape, { requiresGrad: a.requiresGrad, name: 'reshape' });
  out._parents = a.requiresGrad ? [a] : [];
  if (out.requiresGrad) out._backward = () => { const g = out.grad!; const ga = ensureGrad(a); for (let i = 0; i < g.length; i++) ga[i] += g[i]; };
  return out;
}
export function flatten(a: Tensor): Tensor { return reshape(a, [a.size]); }
export function transpose2d(a: Tensor): Tensor {
  if (a.ndim !== 2) throw new Error('transpose2d 需要 2 维张量');
  const [r, c] = a.shape;
  const data = new Float64Array(a.size);
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) data[j * r + i] = a.data[i * c + j];
  const out = tensor(data, [c, r], { requiresGrad: a.requiresGrad, name: 'transpose' });
  if (out.requiresGrad) {
    out._parents = [a];
    out._backward = () => { const g = out.grad!; const ga = ensureGrad(a); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) ga[i * c + j] += g[j * r + i]; };
  }
  return out;
}
export function matmul(a: Tensor, b: Tensor): Tensor {
  if (a.ndim !== 2 || b.ndim !== 2) throw new Error('matmul 仅支持 2 维张量');
  const [m, k] = a.shape;
  const [k2, n] = b.shape;
  if (k !== k2) throw new Error(`matmul 形状不匹配 [${a.shape}] x [${b.shape}]`);
  const data = new Float64Array(m * n);
  for (let i = 0; i < m; i++) {
    for (let t = 0; t < k; t++) {
      const av = a.data[i * k + t];
      if (av === 0) continue;
      for (let j = 0; j < n; j++) data[i * n + j] += av * b.data[t * n + j];
    }
  }
  const out = tensor(data, [m, n], { requiresGrad: needGrad(a, b), name: 'matmul' });
  if (out.requiresGrad) {
    out._parents = [a, b];
    out._backward = () => {
      const g = out.grad!;
      if (a.requiresGrad) {
        const ga = ensureGrad(a);
        for (let i = 0; i < m; i++) for (let t = 0; t < k; t++) {
          let s = 0; for (let j = 0; j < n; j++) s += g[i * n + j] * b.data[t * n + j];
          ga[i * k + t] += s;
        }
      }
      if (b.requiresGrad) {
        const gb = ensureGrad(b);
        for (let t = 0; t < k; t++) for (let j = 0; j < n; j++) {
          let s = 0; for (let i = 0; i < m; i++) s += a.data[i * k + t] * g[i * n + j];
          gb[t * n + j] += s;
        }
      }
    };
  }
  return out;
}
export function sum(a: Tensor, axis?: number, keepDims = false): Tensor {
  const axes = axis === undefined ? a.shape.map((_, i) => i) : [axis < 0 ? axis + a.ndim : axis];
  const outShape: number[] = [];
  for (let i = 0; i < a.ndim; i++) {
    if (axes.includes(i)) { if (keepDims) outShape.push(1); }
    else outShape.push(a.shape[i]);
  }
  const out = zeros(outShape, { requiresGrad: a.requiresGrad, name: 'sum' });
  const full = a.shape;
  for (let f = 0; f < a.size; f++) {
    const idx: number[] = [];
    let rem = f;
    for (let i = a.ndim - 1; i >= 0; i--) { idx[i] = rem % full[i]; rem = Math.floor(rem / full[i]); }
    const oi: number[] = [];
    for (let i = 0; i < a.ndim; i++) {
      if (axes.includes(i)) { if (keepDims) oi.push(0); }
      else oi.push(idx[i]);
    }
    let off = 0;
    for (let i = 0; i < outShape.length; i++) off = off * (outShape[i] || 1) + (oi[i] || 0);
    out.data[off] += a.data[f];
  }
  if (out.requiresGrad) {
    out._parents = [a];
    out._backward = () => {
      const g = out.grad!;
      const ga = ensureGrad(a);
      for (let f = 0; f < a.size; f++) {
        const idx: number[] = [];
        let rem = f;
        for (let i = a.ndim - 1; i >= 0; i--) { idx[i] = rem % full[i]; rem = Math.floor(rem / full[i]); }
        const oi: number[] = [];
        for (let i = 0; i < a.ndim; i++) {
          if (axes.includes(i)) { if (keepDims) oi.push(0); }
          else oi.push(idx[i]);
        }
        let off = 0;
        for (let i = 0; i < outShape.length; i++) off = off * (outShape[i] || 1) + (oi[i] || 0);
        ga[f] += g[off];
      }
    };
  }
  return out;
}
export function mean(a: Tensor, axis?: number, keepDims = false): Tensor {
  const axes = axis === undefined ? a.shape.map((_, i) => i) : [axis < 0 ? axis + a.ndim : axis];
  let n = 1; for (const ax of axes) n *= a.shape[ax];
  return mul(sum(a, axis, keepDims), 1 / n);
}
export function embedding(indices: Tensor, table: Tensor): Tensor {
  if ((indices.ndim !== 1 && indices.ndim !== 2) || table.ndim !== 2) {
    throw new Error('embedding 需要 indices[1D|2D] 与 table[2D]');
  }
  const dim = table.shape[1];
  const outShape = [...indices.shape, dim];
  const data = new Float64Array(indices.size * dim);
  for (let i = 0; i < indices.size; i++) {
    const idx = Math.round(indices.data[i]);
    if (idx < 0 || idx >= table.shape[0]) throw new Error(`embedding 索引越界 ${idx}`);
    for (let d = 0; d < dim; d++) data[i * dim + d] = table.data[idx * dim + d];
  }
  const out = tensor(data, outShape, { requiresGrad: table.requiresGrad, name: 'embedding' });
  if (out.requiresGrad) {
    out._parents = [table];
    out._backward = () => {
      const g = out.grad!;
      const gt = ensureGrad(table);
      for (let i = 0; i < indices.size; i++) {
        const idx = Math.round(indices.data[i]);
        for (let d = 0; d < dim; d++) gt[idx * dim + d] += g[i * dim + d];
      }
    };
  }
  return out;
}
export function concat(list: Tensor[], axis = 0): Tensor {
  if (list.length < 2) throw new Error('concat 至少需要 2 个张量');
  if (axis < 0) axis += list[0].ndim;
  const ndim = list[0].ndim;
  const outShape = list[0].shape.slice();
  outShape[axis] = 0;
  for (const t of list) {
    if (t.ndim !== ndim) throw new Error('concat 维度不一致');
    for (let i = 0; i < ndim; i++) if (i !== axis && t.shape[i] !== list[0].shape[i]) throw new Error('concat 非拼接轴形状不一致');
    outShape[axis] += t.shape[axis];
  }
  const out = zeros(outShape, { requiresGrad: list.some((t) => t.requiresGrad), name: 'concat' });
  let offset = 0;
  const slices: number[] = [];
  for (const t of list) {
    const before = prod(t.shape.slice(0, axis));
    const chunk = prod(t.shape.slice(axis));
    for (let b = 0; b < before; b++) {
      for (let c = 0; c < chunk; c++) {
        const oi = (b * (outShape[axis]) + offset + Math.floor(c / prod(t.shape.slice(axis + 1)))) * prod(outShape.slice(axis + 1)) + (c % prod(t.shape.slice(axis + 1)));
        out.data[oi] = t.data[b * chunk + c];
      }
    }
    slices.push(offset);
    offset += t.shape[axis];
  }
  if (out.requiresGrad) {
    out._parents = list.filter((t) => t.requiresGrad);
    out._backward = () => {
      const g = out.grad!;
      let off2 = 0;
      for (const t of list) {
        if (t.requiresGrad) {
          const gt = ensureGrad(t);
          const before = prod(t.shape.slice(0, axis));
          const chunk = prod(t.shape.slice(axis));
          const inner = prod(t.shape.slice(axis + 1));
          for (let b = 0; b < before; b++) for (let c = 0; c < chunk; c++) {
            const oi = (b * outShape[axis] + off2 + Math.floor(c / inner)) * prod(outShape.slice(axis + 1)) + (c % inner);
            gt[b * chunk + c] += g[oi];
          }
        }
        off2 += t.shape[axis];
      }
    };
  }
  return out;
}
export function conv2d(x: Tensor, w: Tensor, bias?: Tensor, stride = 1, pad = 0): Tensor {
  const [ic, h, width] = x.shape;
  const [oc, icw, kh, kw] = w.shape;
  if (ic !== icw) throw new Error(`conv2d 输入通道 ${ic} 与权重通道 ${icw} 不符`);
  const oh = Math.floor((h + 2 * pad - kh) / stride) + 1;
  const ow = Math.floor((width + 2 * pad - kw) / stride) + 1;
  if (oh <= 0 || ow <= 0) throw new Error('conv2d 输出尺寸非法');
  const data = new Float64Array(oc * oh * ow);
  for (let o = 0; o < oc; o++) {
    for (let y = 0; y < oh; y++) {
      for (let xx = 0; xx < ow; xx++) {
        let s = bias ? bias.data[o] : 0;
        for (let c = 0; c < ic; c++) {
          for (let ky = 0; ky < kh; ky++) {
            for (let kx = 0; kx < kw; kx++) {
              const iy = y * stride + ky - pad;
              const ix = xx * stride + kx - pad;
              if (iy < 0 || iy >= h || ix < 0 || ix >= width) continue;
              s += x.data[c * h * width + iy * width + ix] * w.data[o * ic * kh * kw + c * kh * kw + ky * kw + kx];
            }
          }
        }
        data[o * oh * ow + y * ow + xx] = s;
      }
    }
  }
  const parents = [x, w, ...(bias ? [bias] : [])].filter((t) => t.requiresGrad);
  const out = tensor(data, [oc, oh, ow], { requiresGrad: parents.length > 0, name: 'conv2d' });
  if (out.requiresGrad) {
    out._parents = parents;
    out._backward = () => {
      const g = out.grad!;
      const gx = x.requiresGrad ? ensureGrad(x) : null;
      const gw = w.requiresGrad ? ensureGrad(w) : null;
      const gb = bias && bias.requiresGrad ? ensureGrad(bias) : null;
      for (let o = 0; o < oc; o++) {
        for (let y = 0; y < oh; y++) {
          for (let xx = 0; xx < ow; xx++) {
            const grad = g[o * oh * ow + y * ow + xx];
            if (gb) gb[o] += grad;
            for (let c = 0; c < ic; c++) {
              for (let ky = 0; ky < kh; ky++) {
                for (let kx = 0; kx < kw; kx++) {
                  const iy = y * stride + ky - pad;
                  const ix = xx * stride + kx - pad;
                  if (iy < 0 || iy >= h || ix < 0 || ix >= width) continue;
                  const wi = o * ic * kh * kw + c * kh * kw + ky * kw + kx;
                  if (gw) gw[wi] += grad * x.data[c * h * width + iy * width + ix];
                  if (gx) gx[c * h * width + iy * width + ix] += grad * w.data[wi];
                }
              }
            }
          }
        }
      }
    };
  }
  return out;
}
export function maxpool2d(x: Tensor, k = 2, stride = 2): Tensor {
  const [c, h, w] = x.shape;
  const oh = Math.floor((h - k) / stride) + 1;
  const ow = Math.floor((w - k) / stride) + 1;
  if (oh <= 0 || ow <= 0) throw new Error('maxpool2d 输出尺寸非法');
  const data = new Float64Array(c * oh * ow);
  const argmax = new Int32Array(c * oh * ow);
  for (let ch = 0; ch < c; ch++) for (let y = 0; y < oh; y++) for (let xx = 0; xx < ow; xx++) {
    let best = -Infinity, bi = 0;
    for (let ky = 0; ky < k; ky++) for (let kx = 0; kx < k; kx++) {
      const iy = y * stride + ky, ix = xx * stride + kx;
      const v = x.data[ch * h * w + iy * w + ix];
      if (v > best) { best = v; bi = iy * w + ix; }
    }
    const oi = ch * oh * ow + y * ow + xx;
    data[oi] = best; argmax[oi] = bi;
  }
  const out = tensor(data, [c, oh, ow], { requiresGrad: x.requiresGrad, name: 'maxpool2d' });
  if (out.requiresGrad) {
    out._parents = [x];
    out._backward = () => {
      const g = out.grad!; const gx = ensureGrad(x);
      for (let ch = 0; ch < c; ch++) for (let y = 0; y < oh; y++) for (let xx = 0; xx < ow; xx++) {
        const oi = ch * oh * ow + y * ow + xx;
        gx[ch * h * w + argmax[oi]] += g[oi];
      }
    };
  }
  return out;
}
export type { Shape } from './Tensor';
