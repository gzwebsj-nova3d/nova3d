"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // examples/web/src/nodeStubs.ts
  var nodeStubs_exports = {};
  __export(nodeStubs_exports, {
    deflateSync: () => deflateSync,
    inflateSync: () => inflateSync,
    readFile: () => readFile
  });
  function inflateSync(_bytes) {
    throw new Error("node:zlib \u5728\u6D4F\u89C8\u5668\u4E0D\u53EF\u7528\uFF1A\u8BF7\u6539\u7528 createImageBitmap \u89E3\u7801\u56FE\u7247");
  }
  function deflateSync(_bytes) {
    throw new Error("node:zlib \u5728\u6D4F\u89C8\u5668\u4E0D\u53EF\u7528");
  }
  async function readFile() {
    throw new Error("node:fs/promises \u5728\u6D4F\u89C8\u5668\u4E0D\u53EF\u7528\uFF1A\u8BF7\u7528 NeuralEngine.fromUrl/fromWeights");
  }
  var init_nodeStubs = __esm({
    "examples/web/src/nodeStubs.ts"() {
    }
  });

  // packages/neural3d/src/tensor/Tensor.ts
  var _nextId = 1;
  function prod(shape) {
    let n = 1;
    for (const d of shape) {
      if (!Number.isInteger(d) || d < 0) throw new Error(`\u975E\u6CD5\u7EF4\u5EA6 ${d}`);
      n *= d;
    }
    return n;
  }
  var Tensor = class _Tensor {
    constructor(data, shape, opts = {}) {
      this.grad = null;
      this._backward = null;
      this._parents = [];
      this._visited = false;
      var _a;
      const n = prod(shape);
      const arr = data instanceof Float64Array ? data : Float64Array.from(data);
      if (arr.length !== n) {
        throw new Error(`Tensor \u6570\u636E\u957F\u5EA6 ${arr.length} \u4E0E shape [${shape}] \u671F\u671B ${n} \u4E0D\u4E00\u81F4`);
      }
      this.id = _nextId++;
      this.data = arr;
      this.shape = shape.slice();
      this.requiresGrad = (_a = opts.requiresGrad) != null ? _a : false;
      this.name = opts.name;
    }
    get size() {
      return this.data.length;
    }
    get ndim() {
      return this.shape.length;
    }
    get isScalar() {
      return this.shape.length === 0;
    }
    value(index = []) {
      if (index.length !== this.shape.length) {
        throw new Error(`\u7D22\u5F15\u7EF4\u5EA6 ${index.length} \u4E0E\u5F20\u91CF\u7EF4\u5EA6 ${this.shape.length} \u4E0D\u7B26`);
      }
      let off = 0;
      for (let i = 0; i < index.length; i++) {
        if (index[i] < 0 || index[i] >= this.shape[i]) throw new Error(`\u7D22\u5F15\u8D8A\u754C\uFF1A${index[i]} \u8D85\u51FA ${this.shape[i]}`);
        off = off * this.shape[i] + index[i];
      }
      return this.data[off];
    }
    assign(indices, values) {
      if (indices.length !== values.length) throw new Error("assign indices/values \u957F\u5EA6\u4E0D\u4E00\u81F4");
      for (let k = 0; k < indices.length; k++) this.data[indices[k]] = values[k];
    }
    zeroGrad() {
      if (this.grad) this.grad.fill(0);
      else this.grad = new Float64Array(this.size);
    }
    detach() {
      return new _Tensor(this.data, this.shape, { requiresGrad: false, name: this.name ? `${this.name}#detached` : void 0 });
    }
    clone() {
      return new _Tensor(Float64Array.from(this.data), this.shape, { requiresGrad: this.requiresGrad, name: this.name });
    }
    toString() {
      const vals = Array.from(this.data.slice(0, 12)).map((v) => Number(v.toFixed(4)));
      const tail = this.size > 12 ? ", \u2026" : "";
      return `Tensor([${this.shape.join(",")}]) [${vals.join(", ")}${tail}]`;
    }
    backward(upstream) {
      if (!this.requiresGrad) throw new Error("backward() \u53EA\u80FD\u5BF9 requiresGrad=true \u7684\u5F20\u91CF\u8C03\u7528");
      let seed;
      if (upstream instanceof _Tensor) {
        if (!sameShapeLoose(upstream.shape, this.shape)) throw new Error(`\u4E0A\u6E38\u68AF\u5EA6\u5F62\u72B6 [${upstream.shape}] \u4E0E [${this.shape}] \u4E0D\u7B26`);
        seed = Float64Array.from(upstream.data);
      } else if (upstream) {
        if (upstream.length !== this.size) throw new Error(`\u4E0A\u6E38\u68AF\u5EA6\u957F\u5EA6 ${upstream.length} \u4E0E ${this.size} \u4E0D\u7B26`);
        seed = Float64Array.from(upstream);
      } else {
        seed = new Float64Array(this.size).fill(1);
      }
      if (!this.grad) this.grad = new Float64Array(this.size);
      for (let i = 0; i < this.size; i++) this.grad[i] += seed[i];
      const order = [];
      const stack = [{ t: this, expanded: false }];
      while (stack.length) {
        const top = stack[stack.length - 1];
        if (!top.expanded) {
          top.expanded = true;
          if (top.t._visited) {
            stack.pop();
            continue;
          }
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
  };
  function sameShapeLoose(a, b) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }
  function tensor(data, shape, opts) {
    return new Tensor(data, shape, opts);
  }
  function zeros(shape, opts) {
    return new Tensor(new Float64Array(prod(shape)), shape, opts);
  }
  function uniform(shape, rng2, scale = 1, opts) {
    const t = zeros(shape, opts);
    for (let i = 0; i < t.size; i++) t.data[i] = (rng2() * 2 - 1) * scale;
    return t;
  }

  // packages/neural3d/src/tensor/ops.ts
  function prod2(shape) {
    let n = 1;
    for (const d of shape) n *= d;
    return n;
  }
  function needGrad(...ts) {
    return ts.some((t) => t.requiresGrad);
  }
  function ensureGrad(t) {
    if (!t.grad) t.grad = new Float64Array(t.size);
    return t.grad;
  }
  function offsets(shape, full) {
    const n = prod2(full);
    const pad = full.length - shape.length;
    const out = new Array(n);
    const fullIdx = new Array(full.length);
    for (let f = 0; f < n; f++) {
      let rem = f;
      for (let i = full.length - 1; i >= 0; i--) {
        fullIdx[i] = rem % full[i];
        rem = Math.floor(rem / full[i]);
      }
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
  function broadcastShape(a, b) {
    var _a, _b;
    const n = Math.max(a.length, b.length);
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const av = (_a = a[a.length - n + i]) != null ? _a : 1;
      const bv = (_b = b[b.length - n + i]) != null ? _b : 1;
      if (av === bv) out[i] = av;
      else if (av === 1) out[i] = bv;
      else if (bv === 1) out[i] = av;
      else return null;
    }
    return out;
  }
  function binary(a, b, kind) {
    if (!(a instanceof Tensor) || !(b instanceof Tensor)) throw new Error(`${kind} \u53C2\u6570\u5FC5\u987B\u662F Tensor`);
    const full = broadcastShape(a.shape, b.shape);
    if (!full) throw new Error(`${kind} \u5F62\u72B6\u4E0D\u53EF\u5E7F\u64AD\uFF1A[${a.shape}] vs [${b.shape}]`);
    const data = new Float64Array(prod2(full));
    const oa = offsets(a.shape, full);
    const ob = offsets(b.shape, full);
    for (let i = 0; i < data.length; i++) {
      const av = a.data[oa[i]];
      const bv = b.data[ob[i]];
      switch (kind) {
        case "add":
          data[i] = av + bv;
          break;
        case "sub":
          data[i] = av - bv;
          break;
        case "mul":
          data[i] = av * bv;
          break;
        case "div":
          if (bv === 0) throw new Error(`${kind} \u9664\u96F6`);
          data[i] = av / bv;
          break;
      }
    }
    const out = tensor(data, full, { requiresGrad: needGrad(a, b), name: `${kind}` });
    if (out.requiresGrad) {
      out._parents = [a, b];
      out._backward = () => {
        const g = out.grad;
        if (a.requiresGrad) {
          const ga = ensureGrad(a);
          for (let i = 0; i < g.length; i++) {
            const bv = b.data[ob[i]];
            let local = 1;
            if (kind === "mul") local = bv;
            else if (kind === "div") local = 1 / bv;
            else if (kind === "sub") local = 1;
            ga[oa[i]] += g[i] * local;
          }
        }
        if (b.requiresGrad) {
          const gb = ensureGrad(b);
          for (let i = 0; i < g.length; i++) {
            const av = a.data[oa[i]];
            const bv = b.data[ob[i]];
            let local = 1;
            if (kind === "add") local = 1;
            else if (kind === "sub") local = -1;
            else if (kind === "mul") local = av;
            else if (kind === "div") local = -av / (bv * bv);
            gb[ob[i]] += g[i] * local;
          }
        }
      };
    }
    return out;
  }
  function add(a, b) {
    return binary(a, typeof b === "number" ? tensor([b], []) : b, "add");
  }
  function unary(a, fwd, bwd, name) {
    const data = new Float64Array(a.size);
    for (let i = 0; i < a.size; i++) data[i] = fwd(a.data[i]);
    const out = tensor(data, a.shape, { requiresGrad: a.requiresGrad, name });
    if (out.requiresGrad) {
      out._parents = [a];
      out._backward = () => {
        const g = out.grad;
        const ga = ensureGrad(a);
        for (let i = 0; i < a.size; i++) ga[i] += g[i] * bwd(a.data[i], data[i]);
      };
    }
    return out;
  }
  function relu(a) {
    return unary(a, (x) => Math.max(0, x), (x) => x > 0 ? 1 : 0, "relu");
  }
  function reshape(a, shape) {
    const n = prod2(shape);
    if (n !== a.size) throw new Error(`reshape [${a.shape}] -> [${shape}] \u5143\u7D20\u6570\u4E0D\u4E00\u81F4 ${a.size} vs ${n}`);
    const out = tensor(a.data, shape, { requiresGrad: a.requiresGrad, name: "reshape" });
    out._parents = a.requiresGrad ? [a] : [];
    if (out.requiresGrad) out._backward = () => {
      const g = out.grad;
      const ga = ensureGrad(a);
      for (let i = 0; i < g.length; i++) ga[i] += g[i];
    };
    return out;
  }
  function transpose2d(a) {
    if (a.ndim !== 2) throw new Error("transpose2d \u9700\u8981 2 \u7EF4\u5F20\u91CF");
    const [r, c] = a.shape;
    const data = new Float64Array(a.size);
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) data[j * r + i] = a.data[i * c + j];
    const out = tensor(data, [c, r], { requiresGrad: a.requiresGrad, name: "transpose" });
    if (out.requiresGrad) {
      out._parents = [a];
      out._backward = () => {
        const g = out.grad;
        const ga = ensureGrad(a);
        for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) ga[i * c + j] += g[j * r + i];
      };
    }
    return out;
  }
  function matmul(a, b) {
    if (a.ndim !== 2 || b.ndim !== 2) throw new Error("matmul \u4EC5\u652F\u6301 2 \u7EF4\u5F20\u91CF");
    const [m, k] = a.shape;
    const [k2, n] = b.shape;
    if (k !== k2) throw new Error(`matmul \u5F62\u72B6\u4E0D\u5339\u914D [${a.shape}] x [${b.shape}]`);
    const data = new Float64Array(m * n);
    for (let i = 0; i < m; i++) {
      for (let t = 0; t < k; t++) {
        const av = a.data[i * k + t];
        if (av === 0) continue;
        for (let j = 0; j < n; j++) data[i * n + j] += av * b.data[t * n + j];
      }
    }
    const out = tensor(data, [m, n], { requiresGrad: needGrad(a, b), name: "matmul" });
    if (out.requiresGrad) {
      out._parents = [a, b];
      out._backward = () => {
        const g = out.grad;
        if (a.requiresGrad) {
          const ga = ensureGrad(a);
          for (let i = 0; i < m; i++) for (let t = 0; t < k; t++) {
            let s = 0;
            for (let j = 0; j < n; j++) s += g[i * n + j] * b.data[t * n + j];
            ga[i * k + t] += s;
          }
        }
        if (b.requiresGrad) {
          const gb = ensureGrad(b);
          for (let t = 0; t < k; t++) for (let j = 0; j < n; j++) {
            let s = 0;
            for (let i = 0; i < m; i++) s += a.data[i * k + t] * g[i * n + j];
            gb[t * n + j] += s;
          }
        }
      };
    }
    return out;
  }
  function embedding(indices, table) {
    if (indices.ndim !== 1 && indices.ndim !== 2 || table.ndim !== 2) {
      throw new Error("embedding \u9700\u8981 indices[1D|2D] \u4E0E table[2D]");
    }
    const dim = table.shape[1];
    const outShape = [...indices.shape, dim];
    const data = new Float64Array(indices.size * dim);
    for (let i = 0; i < indices.size; i++) {
      const idx = Math.round(indices.data[i]);
      if (idx < 0 || idx >= table.shape[0]) throw new Error(`embedding \u7D22\u5F15\u8D8A\u754C ${idx}`);
      for (let d = 0; d < dim; d++) data[i * dim + d] = table.data[idx * dim + d];
    }
    const out = tensor(data, outShape, { requiresGrad: table.requiresGrad, name: "embedding" });
    if (out.requiresGrad) {
      out._parents = [table];
      out._backward = () => {
        const g = out.grad;
        const gt = ensureGrad(table);
        for (let i = 0; i < indices.size; i++) {
          const idx = Math.round(indices.data[i]);
          for (let d = 0; d < dim; d++) gt[idx * dim + d] += g[i * dim + d];
        }
      };
    }
    return out;
  }
  function concat(list, axis = 0) {
    if (list.length < 2) throw new Error("concat \u81F3\u5C11\u9700\u8981 2 \u4E2A\u5F20\u91CF");
    if (axis < 0) axis += list[0].ndim;
    const ndim = list[0].ndim;
    const outShape = list[0].shape.slice();
    outShape[axis] = 0;
    for (const t of list) {
      if (t.ndim !== ndim) throw new Error("concat \u7EF4\u5EA6\u4E0D\u4E00\u81F4");
      for (let i = 0; i < ndim; i++) if (i !== axis && t.shape[i] !== list[0].shape[i]) throw new Error("concat \u975E\u62FC\u63A5\u8F74\u5F62\u72B6\u4E0D\u4E00\u81F4");
      outShape[axis] += t.shape[axis];
    }
    const out = zeros(outShape, { requiresGrad: list.some((t) => t.requiresGrad), name: "concat" });
    let offset = 0;
    const slices = [];
    for (const t of list) {
      const before = prod2(t.shape.slice(0, axis));
      const chunk = prod2(t.shape.slice(axis));
      for (let b = 0; b < before; b++) {
        for (let c = 0; c < chunk; c++) {
          const oi = (b * outShape[axis] + offset + Math.floor(c / prod2(t.shape.slice(axis + 1)))) * prod2(outShape.slice(axis + 1)) + c % prod2(t.shape.slice(axis + 1));
          out.data[oi] = t.data[b * chunk + c];
        }
      }
      slices.push(offset);
      offset += t.shape[axis];
    }
    if (out.requiresGrad) {
      out._parents = list.filter((t) => t.requiresGrad);
      out._backward = () => {
        const g = out.grad;
        let off2 = 0;
        for (const t of list) {
          if (t.requiresGrad) {
            const gt = ensureGrad(t);
            const before = prod2(t.shape.slice(0, axis));
            const chunk = prod2(t.shape.slice(axis));
            const inner = prod2(t.shape.slice(axis + 1));
            for (let b = 0; b < before; b++) for (let c = 0; c < chunk; c++) {
              const oi = (b * outShape[axis] + off2 + Math.floor(c / inner)) * prod2(outShape.slice(axis + 1)) + c % inner;
              gt[b * chunk + c] += g[oi];
            }
          }
          off2 += t.shape[axis];
        }
      };
    }
    return out;
  }
  function conv2d(x, w, bias, stride = 1, pad = 0) {
    const [ic, h, width] = x.shape;
    const [oc, icw, kh, kw] = w.shape;
    if (ic !== icw) throw new Error(`conv2d \u8F93\u5165\u901A\u9053 ${ic} \u4E0E\u6743\u91CD\u901A\u9053 ${icw} \u4E0D\u7B26`);
    const oh = Math.floor((h + 2 * pad - kh) / stride) + 1;
    const ow = Math.floor((width + 2 * pad - kw) / stride) + 1;
    if (oh <= 0 || ow <= 0) throw new Error("conv2d \u8F93\u51FA\u5C3A\u5BF8\u975E\u6CD5");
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
    const parents = [x, w, ...bias ? [bias] : []].filter((t) => t.requiresGrad);
    const out = tensor(data, [oc, oh, ow], { requiresGrad: parents.length > 0, name: "conv2d" });
    if (out.requiresGrad) {
      out._parents = parents;
      out._backward = () => {
        const g = out.grad;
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
  function maxpool2d(x, k = 2, stride = 2) {
    const [c, h, w] = x.shape;
    const oh = Math.floor((h - k) / stride) + 1;
    const ow = Math.floor((w - k) / stride) + 1;
    if (oh <= 0 || ow <= 0) throw new Error("maxpool2d \u8F93\u51FA\u5C3A\u5BF8\u975E\u6CD5");
    const data = new Float64Array(c * oh * ow);
    const argmax = new Int32Array(c * oh * ow);
    for (let ch = 0; ch < c; ch++) for (let y = 0; y < oh; y++) for (let xx = 0; xx < ow; xx++) {
      let best = -Infinity, bi = 0;
      for (let ky = 0; ky < k; ky++) for (let kx = 0; kx < k; kx++) {
        const iy = y * stride + ky, ix = xx * stride + kx;
        const v = x.data[ch * h * w + iy * w + ix];
        if (v > best) {
          best = v;
          bi = iy * w + ix;
        }
      }
      const oi = ch * oh * ow + y * ow + xx;
      data[oi] = best;
      argmax[oi] = bi;
    }
    const out = tensor(data, [c, oh, ow], { requiresGrad: x.requiresGrad, name: "maxpool2d" });
    if (out.requiresGrad) {
      out._parents = [x];
      out._backward = () => {
        const g = out.grad;
        const gx = ensureGrad(x);
        for (let ch = 0; ch < c; ch++) for (let y = 0; y < oh; y++) for (let xx = 0; xx < ow; xx++) {
          const oi = ch * oh * ow + y * ow + xx;
          gx[ch * h * w + argmax[oi]] += g[oi];
        }
      };
    }
    return out;
  }

  // packages/neural3d/src/nn/Module.ts
  var _rngState = 49734321;
  function rng() {
    _rngState ^= _rngState << 13;
    _rngState ^= _rngState >>> 17;
    _rngState ^= _rngState << 5;
    return (_rngState >>> 0) % 1e6 / 1e6;
  }
  function seedRng(seed) {
    _rngState = seed | 0 || 49734321;
  }
  var Module = class {
    constructor() {
      this._params = /* @__PURE__ */ new Map();
      this._children = /* @__PURE__ */ new Map();
      this.training = true;
      this._prefix = "";
    }
    register(name, p) {
      this._params.set(name, p);
      return p;
    }
    add(name, m) {
      this._children.set(name, m);
      return m;
    }
    forward(_x) {
      throw new Error(`${this.constructor.name} \u672A\u5B9E\u73B0 forward`);
    }
    __call__(x) {
      return this.forward(x);
    }
    parameters() {
      const out = [];
      for (const [name, p] of this._params) out.push({ name: this._prefix + name, param: p });
      for (const [name, child] of this._children) {
        child._prefix = this._prefix + name + ".";
        out.push(...child.parameters());
      }
      return out;
    }
    stateDict() {
      const out = {};
      for (const { name, param } of this.parameters()) {
        out[name] = { shape: param.shape.slice(), data: Array.from(param.data) };
      }
      return out;
    }
    loadStateDict(dict) {
      var _a;
      const params = new Map(this.parameters().map((p) => [p.name, p.param]));
      for (const [name, entry] of Object.entries(dict)) {
        const p = params.get(name);
        if (!p) throw new Error(`\u6743\u91CD\u5305\u542B\u672A\u77E5\u53C2\u6570 ${name}`);
        if (!Array.isArray(entry.data) || entry.data.length !== p.size) {
          throw new Error(`\u6743\u91CD ${name} \u957F\u5EA6 ${(_a = entry.data) == null ? void 0 : _a.length} \u4E0E\u53C2\u6570 ${p.size} \u4E0D\u7B26`);
        }
        for (let i = 0; i < p.size; i++) p.data[i] = entry.data[i];
      }
    }
    zeroGrad() {
      for (const { param } of this.parameters()) param.zeroGrad();
    }
    train() {
      this.training = true;
      for (const m of this._children.values()) m.train();
    }
    eval() {
      this.training = false;
      for (const m of this._children.values()) m.eval();
    }
  };
  function xavier(shape) {
    const fanIn = shape.length >= 2 ? shape[1] : shape[0];
    const fanOut = shape.length >= 2 ? shape[0] : shape[0];
    return uniform(shape, rng, Math.sqrt(6 / (fanIn + fanOut)), { requiresGrad: true });
  }
  function he(shape) {
    const fanIn = shape.length >= 2 ? shape[1] : shape[0];
    return uniform(shape, rng, Math.sqrt(2 / fanIn), { requiresGrad: true });
  }
  function paramZeros(shape) {
    return zeros(shape, { requiresGrad: true });
  }

  // packages/neural3d/src/nn/layers.ts
  var Linear = class extends Module {
    constructor(inFeatures, outFeatures, useBias = true) {
      super();
      this.inFeatures = inFeatures;
      this.outFeatures = outFeatures;
      this.W = this.register("W", xavier([outFeatures, inFeatures]));
      this.b = this.register("b", useBias ? paramZeros([outFeatures]) : zeros([outFeatures]));
      if (!useBias) this.b.requiresGrad = false;
    }
    forward(x) {
      const y = matmul(x, transpose2d(this.W));
      return add(y, reshape(this.b, [1, this.outFeatures]));
    }
  };
  var Embedding = class extends Module {
    constructor(numEmbeddings, embeddingDim) {
      super();
      this.numEmbeddings = numEmbeddings;
      this.embeddingDim = embeddingDim;
      this.weight = this.register("weight", zeros([numEmbeddings, embeddingDim], { requiresGrad: true }));
      for (let i = 0; i < this.weight.size; i++) this.weight.data[i] = (rng() * 2 - 1) * 0.1;
    }
    forward(x) {
      return embedding(x, this.weight);
    }
  };
  var ReLU = class extends Module {
    forward(x) {
      return relu(x);
    }
  };
  var Conv2D = class extends Module {
    constructor(inChannels, outChannels, kernel, stride = 1, pad = 0, useBias = true) {
      super();
      this.outChannels = outChannels;
      this.stride = stride;
      this.pad = pad;
      this.W = this.register("W", he([outChannels, inChannels, kernel, kernel]));
      this.b = this.register("b", useBias ? paramZeros([outChannels]) : zeros([outChannels]));
      if (!useBias) this.b.requiresGrad = false;
    }
    forward(x) {
      if (x.ndim !== 4) throw new Error("Conv2D \u8F93\u5165\u5FC5\u987B\u662F [B,C,H,W]");
      const [b, , h, w] = x.shape;
      const kh = this.W.shape[2], kw = this.W.shape[3];
      const oh = Math.floor((h + 2 * this.pad - kh) / this.stride) + 1;
      const ow = Math.floor((w + 2 * this.pad - kw) / this.stride) + 1;
      const inputs = [];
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
      const outs = [];
      for (const xi of inputs) {
        let o = conv2d(xi, this.W, this.b.requiresGrad ? this.b : void 0, this.stride, this.pad);
        outs.push(reshape(o, [1, this.outChannels * oh * ow]));
      }
      let y = outs[0];
      for (let i = 1; i < outs.length; i++) y = concat([y, outs[i]], 0);
      return reshape(y, [b, this.outChannels, oh, ow]);
    }
  };
  var MaxPool2D = class extends Module {
    constructor(k = 2, stride = 2) {
      super();
      this.k = k;
      this.stride = stride;
    }
    forward(x) {
      if (x.ndim !== 4) throw new Error("MaxPool2D \u8F93\u5165\u5FC5\u987B\u662F [B,C,H,W]");
      const [b, c, h, w] = x.shape;
      const oh = Math.floor((h - this.k) / this.stride) + 1;
      const ow = Math.floor((w - this.k) / this.stride) + 1;
      const outs = [];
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
        const o = maxpool2d(xi, this.k, this.stride);
        outs.push(reshape(o, [1, c * oh * ow]));
      }
      let y = outs[0];
      for (let i = 1; i < outs.length; i++) y = concat([y, outs[i]], 0);
      return reshape(y, [b, c, oh, ow]);
    }
  };

  // packages/neural3d/src/data/text.ts
  var VOCAB = [
    "<pad>",
    "<unk>",
    "sphere",
    "ball",
    "\u7403",
    "\u7403\u4F53",
    "\u5706\u7403",
    "box",
    "cube",
    "\u7ACB\u65B9\u4F53",
    "\u65B9\u5757",
    "\u76D2\u5B50",
    "icosphere",
    "\u4E8C\u5341\u9762\u4F53",
    "capsule",
    "\u80F6\u56CA",
    "cylinder",
    "\u5706\u67F1",
    "\u5706\u67F1\u4F53",
    "cone",
    "\u5706\u9525",
    "pyramid",
    "\u91D1\u5B57\u5854",
    "wedge",
    "\u6954\u5F62",
    "torus",
    "ring",
    "\u5706\u73AF",
    "\u73AF",
    "ribbon",
    "\u5E26",
    "\u98D8\u5E26",
    "red",
    "\u7EA2",
    "\u7EA2\u8272",
    "\u8D64",
    "blue",
    "\u84DD",
    "\u84DD\u8272",
    "green",
    "\u7EFF",
    "\u7EFF\u8272",
    "yellow",
    "\u9EC4",
    "\u9EC4\u8272",
    "black",
    "\u9ED1",
    "\u9ED1\u8272",
    "white",
    "\u767D",
    "\u767D\u8272",
    "purple",
    "\u7D2B",
    "\u7D2B\u8272",
    "orange",
    "\u6A59",
    "\u6A59\u8272",
    "big",
    "large",
    "\u5927",
    "\u5DE8\u5927",
    "small",
    "tiny",
    "\u5C0F",
    "\u8FF7\u4F60",
    "tall",
    "\u9AD8",
    "\u4FEE\u957F",
    "wide",
    "\u5BBD",
    "a",
    "an",
    "the",
    "one",
    "\u4E00\u4E2A",
    "\u4E00\u53EA",
    "\u7684",
    "model",
    "object",
    "3d",
    "shape",
    "\u6A21\u578B",
    "\u7269\u4F53"
  ];
  var TOKEN_TO_ID = new Map(VOCAB.map((t, i) => [t, i]));
  var VOCAB_SIZE = VOCAB.length;
  var MAX_TOKENS = 12;
  function graphemes(text) {
    const seg = Intl.Segmenter;
    if (seg) {
      const s = new seg("zh", { granularity: "grapheme" });
      return Array.from(s.segment(text)).map((x) => x.segment);
    }
    return Array.from(text);
  }
  function tokenize(text) {
    var _a;
    const lower = text.toLowerCase().replace(/[\s,，。.!！?？_\-—"'“”]/g, "");
    const chars = graphemes(lower);
    const ids = [];
    let i = 0;
    const byLen = VOCAB.map((w, id) => ({ w, id })).filter((x) => x.w.length > 1).sort((a, b) => b.w.length - a.w.length);
    while (i < chars.length) {
      let matched = false;
      for (const { w, id } of byLen) {
        const wchars = graphemes(w);
        if (i + wchars.length <= chars.length && wchars.every((c, k) => c === chars[i + k])) {
          ids.push(id);
          i += wchars.length;
          matched = true;
          break;
        }
      }
      if (!matched) {
        ids.push((_a = TOKEN_TO_ID.get(chars[i])) != null ? _a : 1);
        i++;
      }
    }
    return ids.length ? ids : [1];
  }
  function encodeText(text) {
    const ids = tokenize(text).slice(0, MAX_TOKENS);
    const out = new Array(MAX_TOKENS).fill(0);
    for (let i = 0; i < ids.length; i++) out[i] = ids[i];
    return out;
  }
  function keywordColor(text) {
    const lower = text.toLowerCase();
    const rules = [
      [/红|red|赤/, [0.9, 0.15, 0.12]],
      [/蓝|blue/, [0.12, 0.4, 0.92]],
      [/绿|green/, [0.15, 0.78, 0.3]],
      [/黄|yellow/, [0.95, 0.85, 0.12]],
      [/黑|black/, [0.08, 0.08, 0.1]],
      [/白|white/, [0.95, 0.95, 0.95]],
      [/紫|purple/, [0.6, 0.25, 0.85]],
      [/橙|orange/, [0.98, 0.55, 0.1]]
    ];
    for (const [re, color] of rules) if (re.test(lower)) return color;
    return null;
  }
  function keywordScale(text) {
    const lower = text.toLowerCase();
    if (/巨大|big|large|大/.test(lower)) return [2.2, 2.2, 2.2];
    if (/迷你|小|small|tiny/.test(lower)) return [0.6, 0.6, 0.6];
    if (/修长|高|tall/.test(lower)) return [0.8, 2.4, 0.8];
    if (/宽|wide/.test(lower)) return [2.4, 0.8, 1.2];
    return [1.2, 1.2, 1.2];
  }

  // packages/neural3d/src/models/shapeSpec.ts
  var SHAPE_TYPES = [
    "box",
    "sphere",
    "icosphere",
    "capsule",
    "cylinder",
    "cone",
    "pyramid",
    "wedge",
    "torus",
    "ribbon"
  ];
  var MAX_PARTS = 3;
  var TYPE_DIM = SHAPE_TYPES.length;
  var PART_DIM = TYPE_DIM + 3 + 3 + 3 + 1;
  var CODE_DIM = MAX_PARTS * PART_DIM;
  function sigmoid2(x) {
    return 1 / (1 + Math.exp(-x));
  }
  function tanh2(x) {
    return Math.tanh(x);
  }
  function decodeShapeCode(code, presenceThreshold = 0.42) {
    if (code.length < CODE_DIM) throw new Error(`\u5F62\u72B6\u7801\u957F\u5EA6 ${code.length} < ${CODE_DIM}`);
    const parts = [];
    for (let p = 0; p < MAX_PARTS; p++) {
      const base = p * PART_DIM;
      let best = 0, bestLogit = -Infinity;
      for (let t = 0; t < TYPE_DIM; t++) {
        const v = code[base + t];
        if (v > bestLogit) {
          bestLogit = v;
          best = t;
        }
      }
      const presence = sigmoid2(code[base + 19]);
      const part = {
        type: SHAPE_TYPES[best],
        position: [tanh2(code[base + 10]) * 2, tanh2(code[base + 11]) * 1.5, tanh2(code[base + 12]) * 2],
        scale: [
          Math.max(0.12, sigmoid2(code[base + 13]) * 3),
          Math.max(0.12, sigmoid2(code[base + 14]) * 3),
          Math.max(0.12, sigmoid2(code[base + 15]) * 3)
        ],
        color: [sigmoid2(code[base + 16]), sigmoid2(code[base + 17]), sigmoid2(code[base + 18])],
        presence
      };
      if (presence >= presenceThreshold) parts.push(part);
    }
    if (parts.length === 0) {
      const base = 0;
      let best = 0, bestLogit = -Infinity;
      for (let t = 0; t < TYPE_DIM; t++) if (code[base + t] > bestLogit) {
        bestLogit = code[base + t];
        best = t;
      }
      parts.push({
        type: SHAPE_TYPES[best],
        position: [tanh2(code[base + 10]) * 2, tanh2(code[base + 11]) * 1.5, tanh2(code[base + 12]) * 2],
        scale: [
          Math.max(0.12, sigmoid2(code[base + 13]) * 3),
          Math.max(0.12, sigmoid2(code[base + 14]) * 3),
          Math.max(0.12, sigmoid2(code[base + 15]) * 3)
        ],
        color: [sigmoid2(code[base + 16]), sigmoid2(code[base + 17]), sigmoid2(code[base + 18])],
        presence: 1
      });
    }
    return { parts };
  }

  // packages/neural3d/src/models/textModel.ts
  var TextTo3DModel = class extends Module {
    constructor(cfg = {}) {
      var _a, _b, _c;
      super();
      this.extra = [];
      this.extraActs = [];
      seedRng(1369948382);
      this.embedDim = (_a = cfg.embedDim) != null ? _a : 32;
      this.hidden = (_b = cfg.hidden) != null ? _b : 128;
      this.layers = Math.max(2, Math.floor((_c = cfg.layers) != null ? _c : 2));
      this.embed = this.add("embed", new Embedding(VOCAB_SIZE, this.embedDim));
      this.fc1 = this.add("fc1", new Linear(MAX_TOKENS * this.embedDim, this.hidden));
      this.act1 = this.add("act1", new ReLU());
      this.fc2 = this.add("fc2", new Linear(this.hidden, this.hidden));
      this.act2 = this.add("act2", new ReLU());
      for (let i = 0; i < this.layers - 2; i++) {
        this.extra.push(this.add(`fcx${i}`, new Linear(this.hidden, this.hidden)));
        this.extraActs.push(this.add(`actx${i}`, new ReLU()));
      }
      this.fc3 = this.add("fc3", new Linear(this.hidden, CODE_DIM));
    }
    forward(tokenIds) {
      const embedded = this.embed.forward(tokenIds);
      const b = embedded.shape[0];
      const flat = reshape(embedded, [b, embedded.size / b]);
      let h = this.act1.forward(this.fc1.forward(flat));
      h = this.act2.forward(this.fc2.forward(h));
      for (let i = 0; i < this.extra.length; i++) h = this.extraActs[i].forward(this.extra[i].forward(h));
      return this.fc3.forward(h);
    }
  };
  var SlotHead = class extends Module {
    constructor(inDim, hidden) {
      super();
      this.fc1 = this.add("fc1", new Linear(inDim, hidden));
      this.act = this.add("act", new ReLU());
      this.fc2 = this.add("fc2", new Linear(hidden, CODE_DIM / MAX_PARTS));
    }
    forward(x) {
      return this.fc2.forward(this.act.forward(this.fc1.forward(x)));
    }
  };
  var SlotHeadTextModel = class extends Module {
    constructor(cfg = {}) {
      var _a, _b, _c;
      super();
      this.extra = [];
      this.extraActs = [];
      this.heads = [];
      seedRng(1369948382);
      this.embedDim = (_a = cfg.embedDim) != null ? _a : 32;
      this.hidden = (_b = cfg.hidden) != null ? _b : 128;
      this.layers = Math.max(2, Math.floor((_c = cfg.layers) != null ? _c : 2));
      this.embed = this.add("embed", new Embedding(VOCAB_SIZE, this.embedDim));
      this.fc1 = this.add("fc1", new Linear(MAX_TOKENS * this.embedDim, this.hidden));
      this.act1 = this.add("act1", new ReLU());
      this.fc2 = this.add("fc2", new Linear(this.hidden, this.hidden));
      this.act2 = this.add("act2", new ReLU());
      for (let i = 0; i < this.layers - 2; i++) {
        this.extra.push(this.add(`fcx${i}`, new Linear(this.hidden, this.hidden)));
        this.extraActs.push(this.add(`actx${i}`, new ReLU()));
      }
      for (let k = 0; k < MAX_PARTS; k++) {
        this.heads.push(this.add(`head${k}`, new SlotHead(2 * this.embedDim + this.hidden, this.hidden)));
      }
    }
    forward(tokenIds) {
      const embedded = this.embed.forward(tokenIds);
      const b = embedded.shape[0];
      const flat = reshape(embedded, [b, embedded.size / b]);
      let h = this.act1.forward(this.fc1.forward(flat));
      h = this.act2.forward(this.fc2.forward(h));
      for (let i = 0; i < this.extra.length; i++) h = this.extraActs[i].forward(this.extra[i].forward(h));
      const tok = tokenIds.data;
      const outs = [];
      for (let k = 0; k < this.heads.length; k++) {
        const ids0 = new Float64Array(b);
        const ids1 = new Float64Array(b);
        for (let i = 0; i < b; i++) {
          ids0[i] = tok[i * MAX_TOKENS + 2 * k];
          ids1[i] = tok[i * MAX_TOKENS + 2 * k + 1];
        }
        const e0 = reshape(embedding(tensor(ids0, [b, 1]), this.embed.weight), [b, this.embedDim]);
        const e1 = reshape(embedding(tensor(ids1, [b, 1]), this.embed.weight), [b, this.embedDim]);
        outs.push(this.heads[k].forward(concat([e0, e1, h], 1)));
      }
      return concat(outs, 1);
    }
  };
  function createTextModel(cfg) {
    return (cfg == null ? void 0 : cfg.slotHeads) ? new SlotHeadTextModel(cfg) : new TextTo3DModel(cfg);
  }

  // packages/neural3d/src/data/constants.ts
  var IMG_SIZE = 32;
  var IMG_CHANNELS = 3;

  // packages/neural3d/src/models/imageModel.ts
  var ImageTo3DModel = class extends Module {
    constructor(cfg = {}) {
      var _a, _b;
      super();
      seedRng(1744402);
      this.base = (_a = cfg.baseChannels) != null ? _a : 16;
      this.hidden = (_b = cfg.hidden) != null ? _b : 128;
      this.conv1 = this.add("conv1", new Conv2D(3, this.base, 3, 1, 1));
      this.r1 = this.add("r1", new ReLU());
      this.pool = this.add("pool", new MaxPool2D(2, 2));
      this.conv2 = this.add("conv2", new Conv2D(this.base, this.base * 2, 3, 1, 1));
      this.r2 = this.add("r2", new ReLU());
      this.conv3 = this.add("conv3", new Conv2D(this.base * 2, this.base * 4, 3, 1, 1));
      this.r3 = this.add("r3", new ReLU());
      const finalSize = Math.floor(IMG_SIZE / 4);
      const flatDim = this.base * 4 * finalSize * finalSize;
      this.fc1 = this.add("fc1", new Linear(flatDim, this.hidden));
      this.r4 = this.add("r4", new ReLU());
      this.fc2 = this.add("fc2", new Linear(this.hidden, CODE_DIM));
    }
    forward(x) {
      let h = this.pool.forward(this.r1.forward(this.conv1.forward(x)));
      h = this.pool.forward(this.r2.forward(this.conv2.forward(h)));
      h = this.r3.forward(this.conv3.forward(h));
      const b = h.shape[0];
      const flat = reshape(h, [b, h.size / b]);
      return this.fc2.forward(this.r4.forward(this.fc1.forward(flat)));
    }
  };

  // packages/neural3d/src/weights.ts
  var NBW_MAGIC = 827802190;
  var NBW_FORMAT = "nova3d-neural3d-weights-bin";
  var NBW_VERSION = 1;
  function f16BitsToFloat32(h) {
    const sign = h >>> 15 & 1;
    const exp = h >>> 10 & 31;
    const frac = h & 1023;
    let f32;
    if (exp === 0) f32 = frac * 2 ** -24;
    else if (exp === 31) f32 = frac ? NaN : Infinity;
    else f32 = (1 + frac / 1024) * 2 ** (exp - 15);
    return sign ? -f32 : f32;
  }
  function decodeNbw(bytes) {
    var _a;
    if (bytes.length < 12) throw new Error("NBW\uFF1A\u6587\u4EF6\u8FC7\u5C0F\uFF0C\u4E0D\u662F\u6709\u6548\u7684\u4E8C\u8FDB\u5236\u6743\u91CD");
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const magic = dv.getUint32(0, true);
    if (magic !== NBW_MAGIC) throw new Error("NBW\uFF1Amagic \u4E0D\u5339\u914D\uFF0C\u4E0D\u662F .nbw \u6743\u91CD\u6587\u4EF6");
    const headerLen = dv.getUint32(4, true);
    if (8 + headerLen > bytes.length) throw new Error("NBW\uFF1Aheader \u957F\u5EA6\u8D8A\u754C");
    let header;
    try {
      header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + headerLen)));
    } catch (e) {
      throw new Error(`NBW\uFF1Aheader JSON \u89E3\u6790\u5931\u8D25\uFF1A${String(e)}`);
    }
    if (header.format !== NBW_FORMAT) throw new Error(`NBW\uFF1Aformat \u4E0D\u5339\u914D\uFF1A${header.format}`);
    if (header.version !== NBW_VERSION) throw new Error(`NBW\uFF1A\u4E0D\u652F\u6301\u7684\u7248\u672C ${header.version}`);
    const payloadBase = 8 + headerLen;
    const encoding = (_a = header.encoding) != null ? _a : "f32";
    const bytesPerElement = encoding === "f16" ? 2 : 4;
    const payloadLen = Math.floor((bytes.byteLength - payloadBase) / bytesPerElement);
    let params;
    if (encoding === "f16") {
      params = {};
      for (const [name, entry] of Object.entries(header.params)) {
        if (entry.offset + entry.length > payloadLen) {
          throw new Error(`NBW\uFF1A\u53C2\u6570 ${name} \u8F7D\u8377\u8D8A\u754C\uFF08${entry.offset}+${entry.length} > ${payloadLen}\uFF09`);
        }
        const data = new Float32Array(entry.length);
        const base = payloadBase + entry.offset * 2;
        for (let i = 0; i < entry.length; i++) data[i] = f16BitsToFloat32(dv.getUint16(base + i * 2, true));
        params[name] = { shape: entry.shape, data };
      }
      return { architecture: header.architecture, params };
    }
    let payloadF32;
    if (payloadLen > 0) {
      payloadF32 = payloadBase % 4 === bytes.byteOffset % 4 ? new Float32Array(bytes.buffer, bytes.byteOffset + payloadBase, payloadLen) : Float32Array.from({ length: payloadLen }, (_, i) => dv.getFloat32(payloadBase + i * 4, true));
    } else {
      payloadF32 = new Float32Array(0);
    }
    params = {};
    for (const [name, entry] of Object.entries(header.params)) {
      if (entry.offset + entry.length > payloadF32.length) {
        throw new Error(`NBW\uFF1A\u53C2\u6570 ${name} \u8F7D\u8377\u8D8A\u754C\uFF08${entry.offset}+${entry.length} > ${payloadF32.length}\uFF09`);
      }
      params[name] = {
        shape: entry.shape,
        data: payloadF32.slice(entry.offset, entry.offset + entry.length)
      };
    }
    return { architecture: header.architecture, params };
  }
  function isNbw(bytes) {
    if (bytes.length < 8) return false;
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true) === NBW_MAGIC;
  }

  // packages/neural3d/src/data/image.ts
  function resizeRGBA(img, size = IMG_SIZE) {
    const out = new Float64Array(size * size * 3);
    const { width: w, height: h, rgba } = img;
    for (let y = 0; y < size; y++) {
      const sy = (y + 0.5) / size * h - 0.5;
      const y0 = Math.max(0, Math.min(h - 1, Math.floor(sy)));
      const y1 = Math.max(0, Math.min(h - 1, y0 + 1));
      const fy = Math.max(0, Math.min(1, sy - y0));
      for (let x = 0; x < size; x++) {
        const sx = (x + 0.5) / size * w - 0.5;
        const x0 = Math.max(0, Math.min(w - 1, Math.floor(sx)));
        const x1 = Math.max(0, Math.min(w - 1, x0 + 1));
        const fx = Math.max(0, Math.min(1, sx - x0));
        for (let c = 0; c < 3; c++) {
          const a = rgba[(y0 * w + x0) * 4 + c], b = rgba[(y0 * w + x1) * 4 + c];
          const cc = rgba[(y1 * w + x0) * 4 + c], d = rgba[(y1 * w + x1) * 4 + c];
          const top = a + (b - a) * fx, bot = cc + (d - cc) * fx;
          out[(y * size + x) * 3 + c] = (top + (bot - top) * fy) / 255;
        }
      }
    }
    return out;
  }
  function foregroundColor(rgb) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < rgb.length; i += 3) {
      const lum = 0.3 * rgb[i] + 0.59 * rgb[i + 1] + 0.11 * rgb[i + 2];
      if (lum > 0.12) {
        r += rgb[i];
        g += rgb[i + 1];
        b += rgb[i + 2];
        n++;
      }
    }
    if (!n) return [0.6, 0.6, 0.6];
    return [r / n, g / n, b / n];
  }

  // packages/neural3d/src/engine.ts
  function toNumbers(t) {
    const out = new Array(t.data.length);
    for (let i = 0; i < t.data.length; i++) out[i] = t.data[i];
    return out;
  }
  function nbwToStateDict(params) {
    const out = {};
    for (const [name, t] of Object.entries(params)) out[name] = { shape: t.shape, data: toNumbers(t) };
    return out;
  }
  function imageToInput(img) {
    const rgb = resizeRGBA(img, IMG_SIZE);
    const data = new Float64Array(IMG_CHANNELS * IMG_SIZE * IMG_SIZE);
    let hasAlpha = false;
    for (let i = 3; i < img.rgba.length; i += 4) if (img.rgba[i] < 250) {
      hasAlpha = true;
      break;
    }
    for (let y = 0; y < IMG_SIZE; y++) for (let x = 0; x < IMG_SIZE; x++) {
      for (let c = 0; c < 3; c++) {
        let v = rgb[(y * IMG_SIZE + x) * 3 + c];
        if (hasAlpha) {
          const sx = Math.max(0, Math.min(img.width - 1, Math.round((x + 0.5) / IMG_SIZE * img.width)));
          const sy = Math.max(0, Math.min(img.height - 1, Math.round((y + 0.5) / IMG_SIZE * img.height)));
          if (img.rgba[(sy * img.width + sx) * 4 + 3] < 128) v = 0;
        }
        data[c * IMG_SIZE * IMG_SIZE + y * IMG_SIZE + x] = v;
      }
    }
    return { input: tensor(data, [1, IMG_CHANNELS, IMG_SIZE, IMG_SIZE]), rgb };
  }
  function parseWeights(source) {
    if (typeof source === "string") {
      const payload2 = JSON.parse(source);
      return { params: null, json: source, architecture: payload2.architecture };
    }
    const bytes = source instanceof ArrayBuffer ? new Uint8Array(source) : source;
    if (isNbw(bytes)) {
      const decoded = decodeNbw(bytes);
      return { architecture: decoded.architecture, params: decoded.params };
    }
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    return { params: null, json: new TextDecoder().decode(bytes), architecture: payload.architecture };
  }
  function isNode() {
    var _a;
    return typeof process !== "undefined" && typeof ((_a = process.versions) == null ? void 0 : _a.node) === "string";
  }
  function paramStats(params) {
    const names = Object.keys(params);
    return { paramCount: names.reduce((s, n) => s + params[n].data.length, 0), paramNames: names };
  }
  var NeuralEngine = class _NeuralEngine {
    constructor(info, presenceThreshold = 0.42) {
      this.textModel = null;
      this.imageModel = null;
      this.info = info;
      this.presenceThreshold = presenceThreshold;
    }
    static fromWeights(source, presenceThreshold = 0.42) {
      var _a, _b;
      const { architecture, params, json } = parseWeights(source);
      const model = (architecture == null ? void 0 : architecture.model) === "image" || (architecture == null ? void 0 : architecture.model) === "image-to-3d" ? "image-to-3d" : "text-to-3d";
      if (model === "image-to-3d") {
        if (!params) throw new Error("NeuralEngine\uFF1Aimage-to-3d \u9700\u8981 NBW \u4E8C\u8FDB\u5236\u6743\u91CD\u6216 v2 JSON\uFF08\u542B architecture\uFF09");
        if (!json && !params) throw new Error("NeuralEngine\uFF1A\u6743\u91CD\u4E3A\u7A7A");
        const m2 = new ImageTo3DModel((_a = architecture == null ? void 0 : architecture.config) != null ? _a : {});
        if (params) m2.loadStateDict(nbwToStateDict(params));
        else if (json) m2.loadStateDict(JSON.parse(json).params);
        m2.eval();
        const engine2 = new _NeuralEngine(
          { architecture, ...paramStats(params != null ? params : {}) },
          presenceThreshold
        );
        engine2.imageModel = m2;
        return engine2;
      }
      const m = createTextModel((_b = architecture == null ? void 0 : architecture.config) != null ? _b : {});
      if (params) {
        m.loadStateDict(nbwToStateDict(params));
      } else if (json) {
        const payload = JSON.parse(json);
        if (!payload.params) throw new Error("NeuralEngine\uFF1AJSON \u6743\u91CD\u7F3A\u5C11 params \u5B57\u6BB5");
        m.loadStateDict(payload.params);
      } else {
        throw new Error("NeuralEngine\uFF1A\u6743\u91CD\u4E3A\u7A7A");
      }
      m.eval();
      const engine = new _NeuralEngine(
        { architecture, ...paramStats(params != null ? params : {}) },
        presenceThreshold
      );
      engine.textModel = m;
      return engine;
    }
    static async fromUrl(url, presenceThreshold = 0.42) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`NeuralEngine\uFF1A\u6743\u91CD\u4E0B\u8F7D\u5931\u8D25 ${res.status} ${url}`);
      const buf = await res.arrayBuffer();
      return _NeuralEngine.fromWeights(new Uint8Array(buf), presenceThreshold);
    }
    static async fromFile(path, presenceThreshold = 0.42) {
      if (!isNode()) throw new Error("NeuralEngine.fromFile \u4EC5\u5728 Node \u73AF\u5883\u53EF\u7528\uFF0C\u6D4F\u89C8\u5668\u8BF7\u7528 fromUrl/fromWeights");
      const { readFile: readFile2 } = await Promise.resolve().then(() => (init_nodeStubs(), nodeStubs_exports));
      const buf = await readFile2(path);
      return _NeuralEngine.fromWeights(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength), presenceThreshold);
    }
    textToSpec(prompt) {
      if (!this.textModel) throw new Error("NeuralEngine\uFF1A\u5F53\u524D\u5F15\u64CE\u4E0D\u662F text-to-3d \u6A21\u578B");
      const x = tensor(encodeText(prompt), [1, MAX_TOKENS]);
      const out = this.textModel.forward(x);
      const spec = decodeShapeCode(out.data, this.presenceThreshold);
      const color = keywordColor(prompt);
      const scale = keywordScale(prompt);
      for (const part of spec.parts) {
        if (color) part.color = color;
        part.scale = scale;
      }
      return spec;
    }
    imageToSpec(img) {
      if (!this.imageModel) throw new Error("NeuralEngine\uFF1A\u5F53\u524D\u5F15\u64CE\u4E0D\u662F image-to-3d \u6A21\u578B");
      const { input, rgb } = imageToInput(img);
      const out = this.imageModel.forward(input);
      const spec = decodeShapeCode(out.data, this.presenceThreshold);
      const fg = foregroundColor(rgb);
      for (const part of spec.parts) part.color = fg;
      return spec;
    }
    static isNbwBytes(bytes) {
      return isNbw(bytes);
    }
  };

  // packages/neural3d/src/geometry/ddpdmField.ts
  var DDPDM_C0 = 0.03241826826;
  var DDPDM_K_DENOM = 0.01275921;
  var DEFAULT_PART_DOMAIN_PARAMS = {
    sx: 0.018,
    sy: 0.012,
    P: 1.2,
    Pc: 0.5,
    k: 0.6,
    eta: 0.02,
    rho: 0.35,
    alpha: 1,
    beta: 1,
    S0: 1,
    P0: 1,
    theta: 0,
    fuseRadius: 0.55,
    fusePerStep: 0,
    respawn: false,
    seed: 20261205
  };
  var DEFAULT_SURFACE_PARAMS = {
    sx: 6e-3,
    sy: 4e-3,
    P: 1.3,
    Pc: 0.5,
    k: 0.5,
    eta: 0.018,
    rho: 0.4,
    alpha: 1,
    beta: 1,
    S0: 1,
    P0: 1,
    theta: 0,
    fuseRadius: 0.02,
    fusePerStep: 0,
    respawn: false,
    seed: 31415926
  };
  var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  var clamp01 = (v) => clamp(v, 0, 1);
  var finite = (v) => typeof v === "number" && Number.isFinite(v);
  function normalizeParams(input) {
    const num = (v, name) => {
      if (!finite(v)) throw new Error(`DDPDM: \u53C2\u6570 ${name} \u5FC5\u987B\u662F\u6709\u9650\u6570\u503C`);
      return v;
    };
    const sx = num(input.sx, "sx");
    const sy = num(input.sy, "sy");
    const P = num(input.P, "P");
    const Pc = num(input.Pc, "Pc");
    const k = num(input.k, "k");
    const eta = num(input.eta, "eta");
    const rho = num(input.rho, "rho");
    const alpha = num(input.alpha, "alpha");
    const beta = num(input.beta, "beta");
    const S0 = num(input.S0, "S0");
    const P0 = num(input.P0, "P0");
    const theta = num(input.theta, "theta");
    const C0 = input.C0 === void 0 ? DDPDM_C0 : num(input.C0, "C0");
    const maxParticles = input.maxParticles === void 0 ? 8192 : Math.floor(num(input.maxParticles, "maxParticles"));
    const fuseRadius = input.fuseRadius === void 0 ? 1e-3 : num(input.fuseRadius, "fuseRadius");
    const fusePerStep = input.fusePerStep === void 0 ? 1 : Math.max(0, Math.floor(num(input.fusePerStep, "fusePerStep")));
    const targetCount = input.targetCount === void 0 ? 0 : Math.max(0, Math.floor(num(input.targetCount, "targetCount")));
    if (S0 <= 0) throw new Error("DDPDM: S0 \u5FC5\u987B > 0");
    if (P0 <= 0) throw new Error("DDPDM: P0 \u5FC5\u987B > 0");
    if (rho <= 0 || rho > 1) throw new Error("DDPDM: \u03C1 \u5FC5\u987B \u2208 (0,1]");
    if (alpha < 0 || beta < 0) throw new Error("DDPDM: \u03B1\u3001\u03B2 \u5FC5\u987B \u2265 0");
    if (k < 0 || eta < 0) throw new Error("DDPDM: k\u3001\u03B7 \u5FC5\u987B \u2265 0");
    if (fuseRadius < 0) throw new Error("DDPDM: fuseRadius \u5FC5\u987B \u2265 0");
    if (maxParticles < 1) throw new Error("DDPDM: maxParticles \u5FC5\u987B \u2265 1");
    return {
      sx,
      sy,
      P,
      Pc,
      k,
      eta,
      rho,
      alpha,
      beta,
      S0,
      P0,
      theta,
      C0,
      maxParticles,
      fuseRadius,
      fusePerStep,
      respawn: input.respawn !== false,
      targetCount,
      seed: input.seed === void 0 ? 2654435769 : Math.floor(num(input.seed, "seed")),
      strictPressureGate: input.strictPressureGate === true
    };
  }
  function nextRandom(state) {
    state.seed = Math.imul(state.seed, 1664525) + 1013904223 >>> 0;
    return state.seed / 4294967296;
  }
  function createDdpdmState(particles, params) {
    const p = normalizeParams(params);
    if (!Array.isArray(particles)) throw new Error("DDPDM: particles \u5FC5\u987B\u662F\u6570\u7EC4");
    if (particles.length > p.maxParticles) throw new Error(`DDPDM: \u7C92\u5B50\u6570 ${particles.length} \u8D85\u8FC7 N_max=${p.maxParticles}`);
    const seedRef = { seed: p.seed >>> 0 };
    const list = particles.map((src, i) => {
      if (!finite(src.id) || !finite(src.x) || !finite(src.y)) {
        throw new Error(`DDPDM: \u7C92\u5B50 ${i} \u7684 id/x/y \u5FC5\u987B\u662F\u6709\u9650\u6570\u503C`);
      }
      if (src.w !== void 0 && (!finite(src.w) || src.w < 0 || src.w > 1)) {
        throw new Error(`DDPDM: \u7C92\u5B50 ${i} \u7684 w \u5FC5\u987B \u2208 [0,1]`);
      }
      return {
        id: Math.floor(src.id),
        x: src.x,
        y: src.y,
        w: src.w === void 0 ? 0.5 : clamp01(src.w),
        b: src.b ? 1 : 0
      };
    });
    const diag = {
      Ds: 0,
      Dp: 0,
      VoStar: p.C0,
      GP: 0,
      sampleIndex: -1,
      ri: 1,
      K: 0,
      gamma: 0,
      B_OR: 0,
      B_AND: list.length > 0 ? 1 : 0,
      fused: 0,
      split1: 0,
      split2: list.length,
      N: list.length
    };
    return { particles: list, Vo: p.C0, step: 0, seed: seedRef.seed, diag };
  }
  function logicalBits(particles) {
    let or = 0;
    let and = 1;
    for (const p of particles) {
      or = or | p.b;
      and = and & p.b;
    }
    return { B_OR: or, B_AND: and };
  }
  function fuseParticles(a, b) {
    return {
      id: Math.max(a.id, b.id) + 1,
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      w: clamp01((a.w + b.w) / 2),
      b: a.b | b.b
    };
  }
  function splitDomain(particles, theta, sx, sy) {
    const n = particles.length;
    if (n === 0) return { V1: [], V2: [], d: [] };
    let mx = 0, my = 0;
    for (const p of particles) {
      mx += p.x;
      my += p.y;
    }
    mx /= n;
    my /= n;
    const V1 = [];
    const V2 = [];
    const d = new Array(n);
    for (let i = 0; i < n; i++) {
      const p = particles[i];
      d[i] = (p.x - mx) * sx + (p.y - my) * sy;
      (d[i] < theta ? V1 : V2).push(i);
    }
    return { V1, V2, d };
  }
  function sampleRadius(particles, i) {
    let mx = 0, my = 0;
    for (const p of particles) {
      mx += p.x;
      my += p.y;
    }
    mx /= particles.length;
    my /= particles.length;
    const pi = particles[i];
    const dist = Math.hypot(pi.x - mx, pi.y - my);
    return Math.max(1e-6, dist * 0.5 + pi.w);
  }
  function closestPair(particles, seedRef, candidates) {
    const n = particles.length;
    if (n < 2) return null;
    let bestI = -1, bestJ = -1, bestD = Infinity;
    const tries = Math.min(candidates, n * 8);
    for (let t = 0; t < tries; t++) {
      const i = Math.floor(nextRandom(seedRef) * n) % n;
      const j = Math.floor(nextRandom(seedRef) * n) % n;
      if (i === j) continue;
      const a = particles[i], b = particles[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < bestD) {
        bestD = d;
        bestI = i;
        bestJ = j;
      }
    }
    return bestI < 0 ? null : [bestI, bestJ, bestD];
  }
  function stepDdpdm(state, params) {
    const p = normalizeParams(params);
    const source = state.particles;
    const n0 = source.length;
    const seedRef = { seed: state.seed >>> 0 };
    if (n0 === 0) return { ...state, step: state.step + 1, seed: seedRef.seed };
    const Ds = Math.hypot(p.sx, p.sy) / p.S0;
    const Dp = Math.max(p.P - p.Pc, 0) / p.P0;
    const VoStar = p.C0 + p.alpha * Ds + p.beta * Dp;
    const GP = p.P > p.Pc ? 1 : 0;
    const Vo = GP === 1 ? (1 - p.rho) * state.Vo + p.rho * VoStar : state.Vo;
    const i = Math.floor(nextRandom(seedRef) * n0) % n0;
    const wi = clamp01(source[i].w);
    const ri = sampleRadius(source, i);
    const K = Math.max(0, p.k * Vo * wi / (DDPDM_K_DENOM * ri));
    const gamma = clamp(1 - Math.exp(-p.eta * K), 0, 1 - Number.EPSILON);
    const particles = source.map((pj) => ({
      id: pj.id,
      x: pj.x,
      y: pj.y,
      w: GP === 1 || !p.strictPressureGate ? clamp01((1 - gamma) * pj.w + gamma * wi) : pj.w,
      b: pj.b
    }));
    let fused = 0, split1 = 0, split2 = particles.length;
    if (GP === 1) {
      for (const pj of particles) {
        pj.x += p.sx;
        pj.y += p.sy;
      }
      const split = splitDomain(particles, p.theta, p.sx, p.sy);
      split1 = split.V1.length;
      split2 = split.V2.length;
      for (const idx of split.V1) particles[idx].b = 0;
      for (const idx of split.V2) particles[idx].b = 1;
      for (let f = 0; f < p.fusePerStep && particles.length > 2; f++) {
        const pair = closestPair(particles, seedRef, 24);
        if (!pair || pair[2] > p.fuseRadius) break;
        const [a, b] = pair;
        const merged = fuseParticles(particles[a], particles[b]);
        particles.splice(Math.max(a, b), 1);
        particles.splice(Math.min(a, b), 1, merged);
        fused++;
      }
      const target = p.targetCount > 0 ? p.targetCount : n0;
      if (p.respawn && particles.length < target && particles.length < p.maxParticles) {
        const need = Math.min(target - particles.length, p.maxParticles - particles.length);
        for (let r = 0; r < need; r++) {
          const base = particles[Math.floor(nextRandom(seedRef) * particles.length) % particles.length];
          const ang = nextRandom(seedRef) * Math.PI * 2;
          const rad = Math.max(p.fuseRadius * 2, 1e-3) * (0.5 + nextRandom(seedRef));
          let maxId = 0;
          for (const q of particles) maxId = Math.max(maxId, q.id);
          particles.push({
            id: maxId + 1,
            x: base.x + Math.cos(ang) * rad,
            y: base.y + Math.sin(ang) * rad,
            w: clamp01(base.w * (0.85 + nextRandom(seedRef) * 0.3)),
            b: base.b
          });
        }
      }
    }
    const bits = logicalBits(particles);
    return {
      particles,
      Vo: clamp(Vo, 0, Number.MAX_SAFE_INTEGER),
      step: state.step + 1,
      seed: seedRef.seed >>> 0,
      diag: { Ds, Dp, VoStar, GP, sampleIndex: i, ri, K, gamma, ...bits, fused, split1, split2, N: particles.length }
    };
  }
  function partBit(type) {
    return type === "sphere" || type === "icosphere" || type === "capsule" ? 0 : 1;
  }
  function fuseShapeParts(a, b, wa, wb) {
    const sum = wa + wb || 1;
    const t = wa / sum;
    return {
      type: wa >= wb ? a.type : b.type,
      position: [
        a.position[0] * t + b.position[0] * (1 - t),
        a.position[1] * t + b.position[1] * (1 - t),
        a.position[2] * t + b.position[2] * (1 - t)
      ],
      scale: [
        Math.max(a.scale[0], b.scale[0]),
        Math.max(a.scale[1], b.scale[1]),
        Math.max(a.scale[2], b.scale[2])
      ],
      color: [
        clamp01(a.color[0] * t + b.color[0] * (1 - t)),
        clamp01(a.color[1] * t + b.color[1] * (1 - t)),
        clamp01(a.color[2] * t + b.color[2] * (1 - t))
      ],
      presence: clamp01((wa + wb) / 2)
    };
  }
  function refineShapeSpec(spec, options = {}) {
    var _a, _b, _c, _d;
    const steps = Math.max(0, Math.min(256, Math.floor((_a = options.steps) != null ? _a : 8)));
    const N0 = spec.parts.length;
    const emptyDiag = {
      steps: 0,
      N0,
      N1: N0,
      fused: 0,
      split: 0,
      Vo: DDPDM_C0,
      K: 0,
      gamma: 0,
      GP: 0,
      B_OR: 0,
      B_AND: 1,
      surfaceParticles: 0
    };
    if (!options.enabled || options.partDomain === false || N0 === 0) {
      return { spec: { ...spec, parts: spec.parts.map((p2) => ({ ...p2 })) }, diagnostics: emptyDiag };
    }
    const rawParams = {
      ...DEFAULT_PART_DOMAIN_PARAMS,
      ...options.params,
      fusePerStep: 0,
      respawn: false
    };
    const p = normalizeParams(rawParams);
    let state = createDdpdmState(
      spec.parts.map((part, i) => {
        var _a2;
        return {
          id: i,
          x: part.position[0],
          y: part.position[2],
          w: clamp01((_a2 = part.presence) != null ? _a2 : 1),
          b: partBit(part.type)
        };
      }),
      rawParams
    );
    for (let s = 0; s < steps; s++) state = stepDdpdm(state, rawParams);
    let particles = state.particles.slice();
    let parts = spec.parts.map((part) => ({ ...part, position: [...part.position], scale: [...part.scale], color: [...part.color] }));
    for (let i = 0; i < parts.length && i < particles.length; i++) {
      parts[i].position[0] = particles[i].x;
      parts[i].position[2] = particles[i].y;
    }
    let fused = 0;
    const maxParts = Math.max(1, Math.floor((_b = options.maxParts) != null ? _b : 6));
    const maxFuse = Math.max(0, parts.length - 1);
    for (let f = 0; f < maxFuse && parts.length > 1; f++) {
      let bestI = -1, bestJ = -1, bestD = Infinity;
      for (let a = 0; a < particles.length; a++) {
        for (let b = a + 1; b < particles.length; b++) {
          const d = Math.hypot(particles[a].x - particles[b].x, particles[a].y - particles[b].y);
          if (d < bestD) {
            bestD = d;
            bestI = a;
            bestJ = b;
          }
        }
      }
      if (bestI < 0 || bestD > p.fuseRadius) break;
      const mergedParticle = fuseParticles(particles[bestI], particles[bestJ]);
      const mergedPart = fuseShapeParts(parts[bestI], parts[bestJ], particles[bestI].w, particles[bestJ].w);
      parts = parts.filter((_, idx) => idx !== bestI && idx !== bestJ);
      parts.push(mergedPart);
      particles = particles.filter((_, idx) => idx !== bestI && idx !== bestJ);
      particles.push(mergedParticle);
      fused++;
    }
    let split = 0;
    const splitResult = splitDomain(particles, p.theta, p.sx, p.sy);
    const threshold = (_c = options.splitThreshold) != null ? _c : 0.6;
    const offset = (_d = options.splitOffset) != null ? _d : 0.42;
    const additions = [];
    for (const idx of splitResult.V2) {
      if (parts.length + additions.length >= maxParts) break;
      if (particles[idx].w < threshold) continue;
      const src = parts[idx];
      if (!src) continue;
      const d = splitResult.d[idx] >= 0 ? 1 : -1;
      additions.push({
        part: {
          type: src.type === "sphere" ? "icosphere" : src.type,
          position: [src.position[0] + d * offset, src.position[1] + (d > 0 ? offset * 0.5 : -offset * 0.5), src.position[2]],
          scale: [src.scale[0] * 0.55, src.scale[1] * 0.55, src.scale[2] * 0.55],
          color: [clamp01(src.color[0] * 0.85 + 0.12), clamp01(src.color[1] * 0.85 + 0.06), clamp01(src.color[2] * 0.85 + 0.02)],
          presence: clamp01(particles[idx].w * 0.8)
        },
        particle: {
          id: Math.max(...particles.map((q) => q.id), 0) + additions.length + 1,
          x: particles[idx].x + d * offset,
          y: particles[idx].y,
          w: clamp01(particles[idx].w * 0.8),
          b: 0
        }
      });
      split++;
    }
    for (const add2 of additions) {
      parts.push(add2.part);
      particles.push(add2.particle);
    }
    parts.sort((a, b) => {
      var _a2, _b2;
      return ((_a2 = b.presence) != null ? _a2 : 0) - ((_b2 = a.presence) != null ? _b2 : 0);
    });
    const finalParts = parts.slice(0, maxParts).map((part) => {
      var _a2;
      return {
        ...part,
        presence: clamp01((_a2 = part.presence) != null ? _a2 : 1)
      };
    });
    const bits = logicalBits(particles);
    return {
      spec: { ...spec, parts: finalParts },
      diagnostics: {
        steps,
        N0,
        N1: finalParts.length,
        fused,
        split,
        Vo: state.Vo,
        K: state.diag.K,
        gamma: state.diag.gamma,
        GP: state.diag.GP,
        B_OR: bits.B_OR,
        B_AND: bits.B_AND,
        surfaceParticles: 0,
        split1: splitResult.V1.length,
        split2: splitResult.V2.length
      }
    };
  }
  function surfaceDirection(type, dir) {
    const [dx, dy, dz] = dir;
    if (type === "box" || type === "pyramid" || type === "wedge") {
      const m = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) || 1;
      return [dx / m, dy / m, dz / m];
    }
    if (type === "cylinder" || type === "cone") {
      const m = Math.hypot(dx, dz) || 1;
      return [dx / m, dy * 0.9, dz / m];
    }
    return [dx, dy, dz];
  }
  function octahedron(center, radius, color, pos, nor, col, idx) {
    const base = pos.length / 3;
    const verts = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1]
    ];
    for (const v of verts) {
      pos.push(center[0] + v[0] * radius, center[1] + v[1] * radius, center[2] + v[2] * radius);
      nor.push(v[0], v[1], v[2]);
      col.push(color[0], color[1], color[2]);
    }
    const faces = [
      [4, 0, 2],
      [4, 2, 1],
      [4, 1, 3],
      [4, 3, 0],
      [5, 2, 0],
      [5, 1, 2],
      [5, 3, 1],
      [5, 0, 3]
    ];
    for (const [a, b, c] of faces) idx.push(base + a, base + b, base + c);
  }
  function surfaceDetailMesh(spec, options = {}) {
    var _a, _b, _c, _d, _e;
    const empty = {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      indices: new Uint32Array(0),
      colors: new Float32Array(0)
    };
    if (!options.enabled || options.surfaceField === false || spec.parts.length === 0) return empty;
    const steps = Math.max(0, Math.min(256, Math.floor((_a = options.steps) != null ? _a : 8)));
    const density = Math.max(4, Math.min(512, Math.floor((_b = options.detailDensity) != null ? _b : 48)));
    const detailSize = clamp((_c = options.detailSize) != null ? _c : 0.085, 1e-3, 0.5);
    const amplitude = clamp((_d = options.amplitude) != null ? _d : 0.35, 0, 2);
    const maxParticles = Math.max(16, density * spec.parts.length + 16);
    const rawParams = {
      ...DEFAULT_SURFACE_PARAMS,
      ...options.params,
      maxParticles,
      fusePerStep: 0,
      respawn: false
    };
    const pos = [], nor = [], col = [], idx = [];
    for (let partIndex = 0; partIndex < spec.parts.length; partIndex++) {
      const part = spec.parts[partIndex];
      const initial = Array.from({ length: density }, (_, i) => {
        const u = ((i * 0.61803398875 + partIndex * 0.137) % 1 + 1) % 1;
        const v = ((i * 0.38196601125 + partIndex * 0.271) % 1 + 1) % 1;
        const w = 0.25 + 0.65 * (((i + 1) * 2654435761 >>> 0) / 4294967296);
        return { id: i, x: u, y: v, w: clamp01(w), b: i % 4 === 0 ? 1 : 0 };
      });
      const params = {
        ...rawParams,
        seed: ((_e = rawParams.seed) != null ? _e : 0) + partIndex * 7919 >>> 0
      };
      let state = createDdpdmState(initial, params);
      for (let s = 0; s < steps; s++) state = stepDdpdm(state, params);
      for (const particle of state.particles) {
        const u = (particle.x % 1 + 1) % 1;
        const v = clamp01(particle.y % 1);
        const theta = u * Math.PI * 2;
        const phi = v * Math.PI;
        const dir = [
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        ];
        const projected = surfaceDirection(part.type, dir);
        const radial = 1 + (particle.w - 0.5) * amplitude;
        const center = [
          part.position[0] + projected[0] * part.scale[0] * radial,
          part.position[1] + projected[1] * part.scale[1] * radial,
          part.position[2] + projected[2] * part.scale[2] * radial
        ];
        const minScale = Math.min(...part.scale);
        const radius = detailSize * minScale * (0.35 + 0.85 * particle.w);
        const tint = particle.b === 1 ? [1.08, 1.02, 0.92] : [0.88, 0.96, 1.06];
        const color = [
          clamp01(part.color[0] * tint[0]),
          clamp01(part.color[1] * tint[1]),
          clamp01(part.color[2] * tint[2])
        ];
        octahedron(center, radius, color, pos, nor, col, idx);
      }
    }
    return {
      positions: Float32Array.from(pos),
      normals: Float32Array.from(nor),
      indices: Uint32Array.from(idx),
      colors: Float32Array.from(col)
    };
  }
  function refineGeometry(spec, options = {}) {
    const refined = refineShapeSpec(spec, options);
    const surface = surfaceDetailMesh(refined.spec, options);
    const count = surface.positions.length / 3 / 6;
    return {
      spec: refined.spec,
      diagnostics: { ...refined.diagnostics, surfaceParticles: count },
      surface
    };
  }

  // packages/neural3d/src/workers/ddpdmClient.ts
  var import_meta = {};
  var DdpdmWorkerClient = class {
    constructor(worker) {
      this.worker = null;
      this.nextId = 1;
      this.pending = /* @__PURE__ */ new Map();
      this.worker = worker;
      if (worker) {
        worker.onmessage = (ev) => {
          const msg = ev.data;
          const entry = this.pending.get(msg.id);
          if (!entry) return;
          this.pending.delete(msg.id);
          if (msg.type === "done") entry.resolve({ spec: msg.spec, diagnostics: msg.diagnostics });
          else entry.reject(new Error(`DDPDM worker\uFF1A${msg.message}`));
        };
        worker.onerror = (ev) => {
          var _a;
          const err = new Error(`DDPDM worker \u5F02\u5E38\uFF1A${(_a = ev.message) != null ? _a : "unknown"}`);
          for (const [, p] of this.pending) p.reject(err);
          this.pending.clear();
        };
      }
    }
    get isWorker() {
      return this.worker !== null;
    }
    refine(spec, options) {
      if (!this.worker) {
        try {
          return Promise.resolve(refineShapeSpec(spec, options));
        } catch (err) {
          return Promise.reject(err instanceof Error ? err : new Error(String(err)));
        }
      }
      const id = this.nextId++;
      return new Promise((resolve, reject) => {
        this.pending.set(id, { resolve, reject });
        this.worker.postMessage({ type: "refine", id, spec, options });
      });
    }
    dispose() {
      var _a;
      (_a = this.worker) == null ? void 0 : _a.terminate();
      this.worker = null;
      this.pending.clear();
    }
  };
  function supportsWorker() {
    return typeof Worker !== "undefined";
  }
  async function createDdpdmWorker(workerUrl, module) {
    if (!supportsWorker()) return new DdpdmWorkerClient(null);
    try {
      const url = workerUrl != null ? workerUrl : new URL("./ddpdmWorker.ts", import_meta.url);
      const isModule = module != null ? module : typeof url === "string" ? !url.endsWith(".js") : url.pathname.endsWith(".ts");
      const worker = new Worker(url, { type: isModule ? "module" : "classic" });
      await Promise.resolve();
      return new DdpdmWorkerClient(worker);
    } catch (e) {
      return new DdpdmWorkerClient(null);
    }
  }

  // packages/neural3d/src/geometry/primitives.ts
  function builder() {
    return { pos: [], nor: [], idx: [], col: [] };
  }
  function vertex(b, x, y, z, nx, ny, nz, color) {
    const i = b.pos.length / 3;
    b.pos.push(x, y, z);
    b.nor.push(nx, ny, nz);
    b.col.push(color[0], color[1], color[2]);
    return i;
  }
  function tri(b, a, c, d) {
    b.idx.push(a, c, d);
  }
  function quad(b, a, c, d, e) {
    tri(b, a, c, d);
    tri(b, a, d, e);
  }
  function done(b) {
    return {
      positions: Float32Array.from(b.pos),
      normals: Float32Array.from(b.nor),
      indices: Uint32Array.from(b.idx),
      colors: Float32Array.from(b.col)
    };
  }
  function norm(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function box(color) {
    const b = builder();
    const faces = [
      { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
      { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
      { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
      { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
      { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
      { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] }
    ];
    for (const f of faces) {
      const base = b.pos.length / 3;
      const corners = [
        [-1, -1, 1],
        [1, -1, 1],
        [1, 1, 1],
        [-1, 1, 1]
      ];
      for (const [cu, cv] of corners) {
        const x = (f.u[0] * cu + f.v[0] * cv + f.n[0]) * 0.5;
        const y = (f.u[1] * cu + f.v[1] * cv + f.n[1]) * 0.5;
        const z = (f.u[2] * cu + f.v[2] * cv + f.n[2]) * 0.5;
        vertex(b, x, y, z, f.n[0], f.n[1], f.n[2], color);
      }
      quad(b, base, base + 1, base + 2, base + 3);
    }
    return done(b);
  }
  function sphere(color, seg = 32, rings = 20) {
    const b = builder();
    const grid = [];
    for (let r = 0; r <= rings; r++) {
      const theta = Math.PI * r / rings;
      const row = [];
      for (let s = 0; s <= seg; s++) {
        const phi = 2 * Math.PI * s / seg;
        const nx = Math.sin(theta) * Math.cos(phi);
        const ny = Math.cos(theta);
        const nz = Math.sin(theta) * Math.sin(phi);
        row.push(vertex(b, nx * 0.5, ny * 0.5, nz * 0.5, nx, ny, nz, color));
      }
      grid.push(row);
    }
    for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
      quad(b, grid[r][s], grid[r][s + 1], grid[r + 1][s + 1], grid[r + 1][s]);
    }
    return done(b);
  }
  function icosphere(color, subdiv = 2) {
    const t = (1 + Math.sqrt(5)) / 2;
    let verts = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1]
    ].map(norm);
    let faces = [
      [0, 11, 5],
      [0, 5, 1],
      [0, 1, 7],
      [0, 7, 10],
      [0, 10, 11],
      [1, 5, 9],
      [5, 11, 4],
      [11, 10, 2],
      [10, 7, 6],
      [7, 1, 8],
      [3, 9, 4],
      [3, 4, 2],
      [3, 2, 6],
      [3, 6, 8],
      [3, 8, 9],
      [4, 9, 5],
      [2, 4, 11],
      [6, 2, 10],
      [8, 6, 7],
      [9, 8, 1]
    ];
    const midCache = /* @__PURE__ */ new Map();
    const midpoint = (a, c) => {
      const key = a < c ? `${a}_${c}` : `${c}_${a}`;
      const hit = midCache.get(key);
      if (hit !== void 0) return hit;
      const va = verts[a], vc = verts[c];
      const m = norm([(va[0] + vc[0]) / 2, (va[1] + vc[1]) / 2, (va[2] + vc[2]) / 2]);
      const idx = verts.push(m) - 1;
      midCache.set(key, idx);
      return idx;
    };
    for (let it = 0; it < subdiv; it++) {
      const next = [];
      for (const [a, c, d] of faces) {
        const ab = midpoint(a, c), bc = midpoint(c, d), ca = midpoint(d, a);
        next.push([a, ab, ca], [c, bc, ab], [d, ca, bc], [ab, bc, ca]);
      }
      faces = next;
    }
    const b = builder();
    const ids = verts.map((v) => vertex(b, v[0] * 0.5, v[1] * 0.5, v[2] * 0.5, v[0], v[1], v[2], color));
    for (const [a, c, d] of faces) tri(b, ids[a], ids[c], ids[d]);
    return done(b);
  }
  function cylinder(color, seg = 32, topR = 0.5, botR = 0.5, height = 1) {
    const b = builder();
    const bottom = [], top = [];
    for (let s = 0; s <= seg; s++) {
      const phi = 2 * Math.PI * s / seg;
      const cx = Math.cos(phi), cz = Math.sin(phi);
      bottom.push(vertex(b, cx * botR, -height / 2, cz * botR, cx, 0, cz, color));
      top.push(vertex(b, cx * topR, height / 2, cz * topR, cx, 0, cz, color));
    }
    for (let s = 0; s < seg; s++) quad(b, bottom[s], bottom[s + 1], top[s + 1], top[s]);
    const tc = vertex(b, 0, height / 2, 0, 0, 1, 0, color);
    for (let s = 0; s < seg; s++) tri(b, tc, top[s], top[s + 1]);
    const bc = vertex(b, 0, -height / 2, 0, 0, -1, 0, color);
    for (let s = 0; s < seg; s++) tri(b, bc, bottom[s + 1], bottom[s]);
    return done(b);
  }
  function cone(color) {
    return cylinder(color, 16, 0, 0.5, 1);
  }
  function capsule(color) {
    const b = builder();
    const body = cylinder(color, 16, 0.35, 0.35, 0.5);
    appendMesh(b, body, [0, 0, 0]);
    const top = sphere(color, 16, 6);
    appendMesh(b, scaleMesh(top, [0.7, 0.7, 0.7]), [0, 0.25, 0]);
    const bot = sphere(color, 16, 6);
    appendMesh(b, scaleMesh(bot, [0.7, 0.7, 0.7]), [0, -0.25, 0]);
    return done(b);
  }
  function pyramid(color) {
    const b = builder();
    const base = [
      vertex(b, -0.5, -0.5, -0.5, 0, -1, 0, color),
      vertex(b, 0.5, -0.5, -0.5, 0, -1, 0, color),
      vertex(b, 0.5, -0.5, 0.5, 0, -1, 0, color),
      vertex(b, -0.5, -0.5, 0.5, 0, -1, 0, color)
    ];
    quad(b, base[0], base[1], base[2], base[3]);
    const apex = vertex(b, 0, 0.6, 0, 0, 1, 0, color);
    for (let i = 0; i < 4; i++) {
      const p0 = base[i], p1 = base[(i + 1) % 4];
      tri(b, p0, p1, apex);
    }
    return done(b);
  }
  function wedge(color) {
    const b = builder();
    const v = [
      vertex(b, -0.5, -0.5, -0.5, 0, -1, 0, color),
      vertex(b, 0.5, -0.5, -0.5, 0, -1, 0, color),
      vertex(b, 0.5, -0.5, 0.5, 0, -1, 0, color),
      vertex(b, -0.5, -0.5, 0.5, 0, -1, 0, color),
      vertex(b, -0.5, 0.5, -0.5, 0, 0, -1, color),
      vertex(b, 0.5, -0.5, -0.5, 0, 0, -1, color)
    ];
    quad(b, v[0], v[1], v[2], v[3]);
    tri(b, v[0], v[4], v[5]);
    tri(b, v[0], v[5], v[1]);
    tri(b, v[4], v[3], v[2]);
    tri(b, v[4], v[2], v[5]);
    return done(b);
  }
  function torus(color, seg = 48, tubeSeg = 24, R = 0.35, r = 0.14) {
    const b = builder();
    const grid = [];
    for (let i = 0; i <= seg; i++) {
      const u = 2 * Math.PI * i / seg;
      const row = [];
      for (let j = 0; j <= tubeSeg; j++) {
        const v = 2 * Math.PI * j / tubeSeg;
        const nx = Math.cos(u) * Math.cos(v), ny = Math.sin(v), nz = Math.sin(u) * Math.cos(v);
        row.push(vertex(b, (R + r * Math.cos(v)) * Math.cos(u) * 2, r * Math.sin(v) * 2, (R + r * Math.cos(v)) * Math.sin(u) * 2, nx, ny, nz, color));
      }
      grid.push(row);
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < tubeSeg; j++) {
      quad(b, grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
    }
    return done(b);
  }
  function ribbon(color, waves = 8) {
    const b = builder();
    const grid = [];
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t - 0.5;
      const z = Math.sin(t * Math.PI * waves) * 0.15;
      const y = Math.cos(t * Math.PI * waves) * 0.05;
      const row = [];
      row.push(vertex(b, x, y, z - 0.15, 0, 1, 0, color));
      row.push(vertex(b, x, y, z + 0.15, 0, 1, 0, color));
      grid.push(row);
    }
    for (let i = 0; i < steps; i++) quad(b, grid[i][0], grid[i + 1][0], grid[i + 1][1], grid[i][1]);
    return done(b);
  }
  function scaleMesh(m, s) {
    const p = new Float32Array(m.positions.length);
    for (let i = 0; i < m.positions.length; i += 3) {
      p[i] = m.positions[i] * s[0];
      p[i + 1] = m.positions[i + 1] * s[1];
      p[i + 2] = m.positions[i + 2] * s[2];
    }
    return { ...m, positions: p };
  }
  function appendMesh(b, m, offset) {
    const base = b.pos.length / 3;
    for (let i = 0; i < m.positions.length; i += 3) {
      vertex(
        b,
        m.positions[i] + offset[0],
        m.positions[i + 1] + offset[1],
        m.positions[i + 2] + offset[2],
        m.normals[i],
        m.normals[i + 1],
        m.normals[i + 2],
        [m.colors[i], m.colors[i + 1], m.colors[i + 2]]
      );
    }
    for (let i = 0; i < m.indices.length; i++) b.idx.push(base + m.indices[i]);
  }
  function generatePrimitive(type, color) {
    switch (type) {
      case "box":
        return box(color);
      case "sphere":
        return sphere(color);
      case "icosphere":
        return icosphere(color, 1);
      case "capsule":
        return capsule(color);
      case "cylinder":
        return cylinder(color);
      case "cone":
        return cone(color);
      case "pyramid":
        return pyramid(color);
      case "wedge":
        return wedge(color);
      case "torus":
        return torus(color);
      case "ribbon":
        return ribbon(color);
      default:
        return box(color);
    }
  }
  function transformMesh(m, position, scale) {
    const p = new Float32Array(m.positions.length);
    for (let i = 0; i < m.positions.length; i += 3) {
      p[i] = m.positions[i] * scale[0] + position[0];
      p[i + 1] = m.positions[i + 1] * scale[1] + position[1];
      p[i + 2] = m.positions[i + 2] * scale[2] + position[2];
    }
    return { ...m, positions: p };
  }
  function mergeMeshes(meshes) {
    const pos = [], nor = [], idx = [], col = [];
    for (const m of meshes) {
      const base = pos.length / 3;
      for (let i = 0; i < m.positions.length; i++) {
        pos.push(m.positions[i]);
        nor.push(m.normals[i]);
        col.push(m.colors[i]);
      }
      for (let i = 0; i < m.indices.length; i++) idx.push(base + m.indices[i]);
    }
    return {
      positions: Float32Array.from(pos),
      normals: Float32Array.from(nor),
      indices: Uint32Array.from(idx),
      colors: Float32Array.from(col)
    };
  }

  // packages/neural3d/src/geometry/glb.ts
  function align4(n) {
    return n + 3 & ~3;
  }
  function f32Bytes(arr) {
    const out = new Uint8Array(arr.length * 4);
    const dv = new DataView(out.buffer);
    for (let i = 0; i < arr.length; i++) dv.setFloat32(i * 4, arr[i], true);
    return out;
  }
  function u32Bytes(arr) {
    const out = new Uint8Array(arr.length * 4);
    const dv = new DataView(out.buffer);
    for (let i = 0; i < arr.length; i++) dv.setUint32(i * 4, arr[i], true);
    return out;
  }
  function encodeGLB(mesh, name = "Neural3D") {
    const vertexCount = mesh.positions.length / 3;
    const triangleCount = mesh.indices.length / 3;
    const posBytes = f32Bytes(mesh.positions);
    const norBytes = f32Bytes(mesh.normals);
    const srgbToLinear = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.2);
    const linearColors = new Float32Array(mesh.colors.length);
    for (let i = 0; i < mesh.colors.length; i++) linearColors[i] = srgbToLinear(mesh.colors[i]);
    const colBytes = f32Bytes(linearColors);
    const idxBytes = u32Bytes(mesh.indices);
    const bin = new Uint8Array(posBytes.length + norBytes.length + colBytes.length + idxBytes.length);
    let off = 0;
    bin.set(posBytes, off);
    const posOff = off;
    off += posBytes.length;
    bin.set(norBytes, off);
    const norOff = off;
    off += norBytes.length;
    bin.set(colBytes, off);
    const colOff = off;
    off += colBytes.length;
    bin.set(idxBytes, off);
    const idxOff = off;
    off += idxBytes.length;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < mesh.positions.length; i += 3) {
      for (let c = 0; c < 3; c++) {
        min[c] = Math.min(min[c], mesh.positions[i + c]);
        max[c] = Math.max(max[c], mesh.positions[i + c]);
      }
    }
    const gltf = {
      asset: { version: "2.0", generator: `Nova3D-Neural3D (self-developed inference engine)` },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0, name }],
      meshes: [{
        name,
        primitives: [{
          attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 },
          indices: 3,
          material: 0
        }]
      }],
      materials: [{
        name: `${name}-mat`,
        pbrMetallicRoughness: {
          baseColorFactor: [1, 1, 1, 1],
          metallicFactor: 0,
          roughnessFactor: 0.85
        },
        doubleSided: true
      }],
      buffers: [{ byteLength: bin.length }],
      bufferViews: [
        { buffer: 0, byteOffset: posOff, byteLength: posBytes.length, target: 34962 },
        { buffer: 0, byteOffset: norOff, byteLength: norBytes.length, target: 34962 },
        { buffer: 0, byteOffset: colOff, byteLength: colBytes.length, target: 34962 },
        { buffer: 0, byteOffset: idxOff, byteLength: idxBytes.length, target: 34963 }
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: vertexCount, type: "VEC3", min, max },
        { bufferView: 1, componentType: 5126, count: vertexCount, type: "VEC3" },
        { bufferView: 2, componentType: 5126, count: vertexCount, type: "VEC3" },
        { bufferView: 3, componentType: 5125, count: mesh.indices.length, type: "SCALAR" }
      ]
    };
    const jsonBytes = new TextEncoder().encode(JSON.stringify(gltf));
    const jsonPadded = new Uint8Array(align4(jsonBytes.length));
    jsonPadded.set(jsonBytes);
    jsonPadded.fill(32, jsonBytes.length);
    const binPadded = new Uint8Array(align4(bin.length));
    binPadded.set(bin);
    const total = 12 + 8 + jsonPadded.length + 8 + binPadded.length;
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, 1179937895, true);
    dv.setUint32(4, 2, true);
    dv.setUint32(8, total, true);
    dv.setUint32(12, jsonPadded.length, true);
    dv.setUint32(16, 1313821514, true);
    out.set(jsonPadded, 20);
    const binChunkOff = 20 + jsonPadded.length;
    dv.setUint32(binChunkOff, binPadded.length, true);
    dv.setUint32(binChunkOff + 4, 5130562, true);
    out.set(binPadded, binChunkOff + 8);
    return { bytes: out, triangles: triangleCount, vertices: vertexCount };
  }

  // packages/neural3d/src/geometry/pipeline.ts
  function specToMesh(spec, refine) {
    const refined = (refine == null ? void 0 : refine.enabled) ? refineGeometry(spec, refine) : null;
    const target = refined ? refined.spec : spec;
    const meshes = [];
    for (const part of target.parts) {
      const primitive = generatePrimitive(part.type, part.color);
      meshes.push(transformMesh(primitive, part.position, part.scale));
    }
    const base = mergeMeshes(meshes);
    if (refined && refined.surface.positions.length > 0) {
      return mergeMeshes([base, refined.surface]);
    }
    return base;
  }
  function specToGLB(spec, name = "Neural3D", refine) {
    return encodeGLB(specToMesh(spec, refine), name);
  }

  // examples/web/src/neural-demo.ts
  var $ = (id) => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`\u7F3A\u5143\u7D20 #${id}`);
    return el;
  };
  function log(msg) {
    const box2 = $("log");
    const line = document.createElement("div");
    line.textContent = `[${(/* @__PURE__ */ new Date()).toLocaleTimeString()}] ${msg}`;
    box2.appendChild(line);
    box2.scrollTop = box2.scrollHeight;
  }
  function setBusy(b) {
    $("generate").disabled = b;
    $("generate-image").disabled = b;
  }
  function renderPreview(canvas, spec) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = "#14161c";
    ctx.fillRect(0, 0, W, H);
    const angle = performance.now() / 2e3 % (Math.PI * 2);
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    const project = (x, y, z) => {
      const rx = x * cosA - z * sinA;
      const rz = x * sinA + z * cosA;
      const depth = 4 + rz;
      const f = 320 / depth;
      return [W / 2 + rx * f, H / 2 - y * f, depth];
    };
    for (const part of spec.parts) {
      const [sx, sy, sz] = part.scale;
      const [px, py, pz] = part.position;
      const corners = [];
      for (const dx of [-sx, sx]) for (const dy of [-sy, sy]) for (const dz of [-sz, sz]) {
        corners.push({ x: px + dx, y: py + dy, z: pz + dz });
      }
      const edges = [
        [0, 1],
        [1, 3],
        [3, 2],
        [2, 0],
        [4, 5],
        [5, 7],
        [7, 6],
        [6, 4],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7]
      ];
      const proj = corners.map((c2) => project(c2.x, c2.y, c2.z));
      const [r, g, b] = part.color;
      ctx.strokeStyle = `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},0.85)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const [a, bb] of edges) {
        ctx.moveTo(proj[a][0], proj[a][1]);
        ctx.lineTo(proj[bb][0], proj[bb][1]);
      }
      ctx.stroke();
      const c = project(px, py, pz);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillRect(c[0] - 2, c[1] - 2, 4, 4);
    }
  }
  async function decodeImageFile(file) {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas 2d \u4E0A\u4E0B\u6587\u4E0D\u53EF\u7528");
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    bitmap.close();
    return { width: data.width, height: data.height, rgba: new Uint8Array(data.data.buffer) };
  }
  var textEngine = null;
  var imageEngine = null;
  var ddpdm = null;
  var currentSpec = null;
  var previewAnim = 0;
  function startPreview() {
    if (previewAnim) return;
    const canvas = $("preview");
    const tick = () => {
      if (currentSpec) renderPreview(canvas, currentSpec);
      previewAnim = requestAnimationFrame(tick);
    };
    tick();
  }
  async function generate(spec, useDdpdm, label) {
    setBusy(true);
    try {
      let finalSpec = spec;
      let diag = "";
      if (useDdpdm && ddpdm) {
        const t0 = performance.now();
        const refined = await ddpdm.refine(spec, { enabled: true, steps: 8, surfaceField: true });
        finalSpec = refined.spec;
        diag = `DDPDM(worker)\uFF1Asteps=${refined.diagnostics.steps} N0=${refined.diagnostics.N0} N1=${refined.diagnostics.N1} fused=${refined.diagnostics.fused} split=${refined.diagnostics.split} \u7528\u65F6 ${(performance.now() - t0).toFixed(0)}ms`;
      }
      currentSpec = finalSpec;
      startPreview();
      const glb = specToGLB(finalSpec, label);
      const blob = new Blob([glb.bytes.slice().buffer], { type: "model/gltf-binary" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `neural3d-${label}.glb`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5e3);
      log(`${label} \u5B8C\u6210\uFF1A\u90E8\u4EF6 ${finalSpec.parts.length}\uFF0CGLB ${glb.triangles} \u4E09\u89D2\u5F62 ${(glb.bytes.length / 1024).toFixed(0)}KB \u5DF2\u4E0B\u8F7D${diag ? "\uFF1B" + diag : ""}`);
    } catch (err) {
      log(`\u751F\u6210\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }
  async function loadEngineFromUrl(url) {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return NeuralEngine.fromWeights(new Uint8Array(buf));
  }
  async function loadDefaultWeights() {
    for (const [url, slot] of [["/neural3d/text.f16.nbw", "text"], ["/neural3d/text.nbw", "text"]]) {
      if (textEngine) break;
      try {
        textEngine = await loadEngineFromUrl(url);
        if (textEngine) log(`\u6587\u751F3D \u6743\u91CD\u52A0\u8F7D\u6210\u529F\uFF1A${url}\uFF08${textEngine.info.paramCount.toLocaleString()} \u53C2\u6570\uFF09`);
      } catch (e) {
      }
    }
    try {
      imageEngine = await loadEngineFromUrl("/neural3d/image.nbw");
      if (imageEngine) log(`\u56FE\u751F3D \u6743\u91CD\u52A0\u8F7D\u6210\u529F\uFF1A/neural3d/image.nbw\uFF08${imageEngine.info.paramCount.toLocaleString()} \u53C2\u6570\uFF09`);
    } catch (err) {
      log(`\u56FE\u751F3D \u6743\u91CD\u4E0D\u53EF\u7528\uFF08/neural3d/image.nbw\uFF09\uFF1A${err instanceof Error ? err.message : String(err)}`);
      $("generate-image").disabled = true;
    }
  }
  async function loadWeightsFromFile(file) {
    var _a, _b;
    const buf = await file.arrayBuffer();
    const engine = NeuralEngine.fromWeights(new Uint8Array(buf));
    const model = (_b = (_a = engine.info.architecture) == null ? void 0 : _a.model) != null ? _b : "text-to-3d";
    if (model === "image-to-3d") {
      imageEngine = engine;
      log(`\u5DF2\u4ECE\u6587\u4EF6\u52A0\u8F7D\u56FE\u751F3D\u6743\u91CD\uFF1A${file.name}`);
      $("generate-image").disabled = false;
    } else {
      textEngine = engine;
      log(`\u5DF2\u4ECE\u6587\u4EF6\u52A0\u8F7D\u6587\u751F3D\u6743\u91CD\uFF1A${file.name}`);
    }
  }
  async function init() {
    log("Neural3D \u6D4F\u89C8\u5668 Demo \u542F\u52A8");
    ddpdm = await createDdpdmWorker("/neural3d/ddpdmWorker.js");
    log(`DDPDM \u7EC6\u5316\u8FD0\u884C\u5728 ${ddpdm.isWorker ? "Web Worker" : "\u4E3B\u7EBF\u7A0B\uFF08\u56DE\u9000\uFF09"}`);
    $("generate").addEventListener("click", () => {
      if (!textEngine) {
        log("\u6587\u751F3D \u6743\u91CD\u5C1A\u672A\u52A0\u8F7D");
        return;
      }
      const prompt = $("prompt").value.trim() || "\u4E00\u8F86\u7EA2\u8272\u7684\u5C0F\u6C7D\u8F66";
      const spec = textEngine.textToSpec(prompt);
      log(`\u6587\u751F3D\uFF1A'${prompt}' \u2192 ${spec.parts.length} \u90E8\u4EF6`);
      void generate(spec, $("ddpdm-on").checked, "text3d");
    });
    $("generate-image").addEventListener("click", () => {
      var _a;
      if (!imageEngine) {
        log("\u56FE\u751F3D \u6743\u91CD\u5C1A\u672A\u52A0\u8F7D");
        return;
      }
      const file = (_a = $("image-file").files) == null ? void 0 : _a[0];
      if (!file) {
        log("\u8BF7\u5148\u9009\u62E9\u4E00\u5F20\u56FE\u7247\uFF08PNG\uFF09");
        return;
      }
      void (async () => {
        try {
          const rgba = await decodeImageFile(file);
          const spec = imageEngine.imageToSpec(rgba);
          log(`\u56FE\u751F3D\uFF1A${file.name} \u2192 ${spec.parts.length} \u90E8\u4EF6`);
          await generate(spec, $("ddpdm-on").checked, "image3d");
        } catch (err) {
          log(`\u56FE\u7247\u89E3\u7801\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
        }
      })();
    });
    $("weights-file").addEventListener("change", () => {
      var _a;
      const f = (_a = $("weights-file").files) == null ? void 0 : _a[0];
      if (f) void loadWeightsFromFile(f);
    });
    await loadDefaultWeights();
    if (!textEngine) log("\u9ED8\u8BA4\u6587\u751F3D\u6743\u91CD\u4E0D\u53EF\u7528\uFF0C\u8BF7\u7528\u300C\u4E0A\u4F20\u6743\u91CD\u300D\u52A0\u8F7D .nbw \u6216 .json");
  }
  void init();
})();
//# sourceMappingURL=neural-demo.js.map
