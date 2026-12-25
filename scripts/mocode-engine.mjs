import { openSync, readSync, closeSync } from 'node:fs';
const F32 = 4;
const HEADER_READ = 2 * 1024 * 1024;
class GgufReader {
  constructor(buffer) {
    this.buf = buffer;
    this.pos = 0;
  }
  raw(n) {
    if (this.pos + n > this.buf.length) throw new Error('GGUF 头部截断');
    const b = this.buf.subarray(this.pos, this.pos + n);
    this.pos += n;
    return b;
  }
  u32() { const b = this.raw(4); return b.readUInt32LE(0); }
  u64() { const b = this.raw(8); return Number(b.readBigUInt64LE(0)); }
  string() { return this.raw(Number(this.u64())).toString('utf8'); }
  value(vt) {
    if (vt === 8) return this.string();
    if (vt === 9) {
      const et = this.u32();
      const n = this.u64();
      if (et === 8) return Array.from({ length: n }, () => this.string());
      const sizes = { 0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8 };
      const sz = sizes[et];
      if (!sz) throw new Error(`未知数组元素类型 ${et}`);
      const b = this.raw(n * sz);
      const out = new Array(n);
      for (let i = 0; i < n; i++) {
        out[i] = et === 6 ? b.readFloatLE(i * sz)
          : et === 12 ? b.readDoubleLE(i * sz)
          : et === 5 || et === 11 ? b.readInt32LE(i * sz)
          : et >= 10 ? Number(b.readBigUInt64LE(i * sz))
          : et === 2 || et === 3 ? b.readInt16LE(i * sz)
          : b.readUInt8(i * sz);
      }
      return out;
    }
    const b = this.raw(vt === 6 ? 4 : vt === 12 ? 8 : 4);
    return vt === 6 ? b.readFloatLE(0) : b.readUInt32LE(0);
  }
}
function sliceF32(buf, start, len) {
  return new Float32Array(buf.buffer, buf.byteOffset + start * F32, len);
}
export class MocodeEngine {
  constructor(modelPath) {
    this.path = modelPath;
    this.fd = openSync(modelPath, 'r');
    const head = Buffer.alloc(HEADER_READ);
    const got = readSync(this.fd, head, 0, HEADER_READ, 0);
    const r = new GgufReader(head.subarray(0, got));
    const magic = r.raw(4).toString('ascii');
    if (magic !== 'GGUF') throw new Error(`不是 GGUF 文件: ${magic}`);
    const version = r.u32();
    if (version !== 3) throw new Error(`仅支持 GGUF v3，当前 ${version}`);
    const tensorCount = r.u64();
    const metaCount = r.u64();
    this.meta = {};
    for (let i = 0; i < metaCount; i++) {
      const key = r.string();
      this.meta[key] = r.value(r.u32());
    }
    this.tensors = new Map();
    for (let i = 0; i < tensorCount; i++) {
      const name = r.string();
      const nd = r.u32();
      const dims = Array.from({ length: nd }, () => r.u64());
      r.u32();                   
      const off = r.u64();
      this.tensors.set(name, { dims, off, n: dims.reduce((a, b) => a * b, 1) });
    }
    this.dataStart = (r.pos + 31) & ~31;
    this.vocab = this.meta['model.vocab'];
    this.v2i = new Map();
    for (let i = 0; i < this.vocab.length; i++) this.v2i.set(this.vocab[i], i);
    this.submodels = {};
    for (const key of ['deepseek', 'disclaw', 'intent', 'math', 'muice', 'qiaojie', 'wikitext']) {
      const p = `submodel.${key}`;
      if (!(`${p}.labels` in this.meta)) continue;
      this.submodels[key] = {
        labels: this.meta[`${p}.labels`] || [],
        task: this.meta[`${p}.task`] || '',
        name: this.meta[`${p}.name`] || key
      };
    }
    this.cache = new Map();
    this.embRowBuf = Buffer.alloc(F32 * 1024);
    this.tokenizer = 'greedy';
    this.pooling = 'mean';
  }
  close() { if (this.fd != null) { closeSync(this.fd); this.fd = null; } }
  t(name) {
    const info = this.tensors.get(name);
    if (!info) throw new Error(`张量不存在: ${name}`);
    return info;
  }
  load(name) {
    if (this.cache.has(name)) return this.cache.get(name);
    const t = this.t(name);
    const buf = Buffer.alloc(t.n * F32);
    let read = 0;
    while (read < buf.length) {
      read += readSync(this.fd, buf, read, buf.length - read, this.dataStart + t.off + read);
    }
    const arr = new Float32Array(buf.buffer, buf.byteOffset, t.n);
    this.cache.set(name, arr);
    return arr;
  }
  embRow(prefix, tokenId) {
    const t = this.t(`${prefix}embedding.weight`);
    const cols = t.dims[1];
    const offset = this.dataStart + t.off + tokenId * cols * F32;
    const n = readSync(this.fd, this.embRowBuf, 0, cols * F32, offset);
    if (n !== cols * F32) throw new Error(`embedding 行读取不完整: ${n}/${cols * F32}`);
    return new Float32Array(this.embRowBuf.buffer, this.embRowBuf.byteOffset, cols);
  }
  tokenize(text) {
    const ids = [2];         
    if (this.tokenizer === 'char') {
      for (const ch of text) ids.push(this.v2i.get(ch) ?? 1);
      return ids;
    }
    if (this.tokenizer === 'whitespace') {
      const parts = text.match(/[\u4e00-\u9fff]|[A-Za-z]+|[0-9]+|\S/g) || [];
      for (const part of parts) {
        const direct = this.v2i.get(part);
        if (direct !== undefined) { ids.push(direct); continue; }
        for (const ch of part) ids.push(this.v2i.get(ch) ?? 1);
      }
      return ids;
    }
    const chars = Array.from(text);
    let i = 0;
    while (i < chars.length) {
      let found = false;
      for (let L = Math.min(6, chars.length - i); L > 0; L--) {
        const sub = chars.slice(i, i + L).join('');
        const v = this.v2i.get(sub);
        if (v !== undefined) { ids.push(v); i += L; found = true; break; }
      }
      if (!found) { ids.push(1); i++; }
    }
    return ids;
  }
  matvec(W, b, x) {
    const outDim = W.length / x.length;
    const out = new Float64Array(outDim);
    for (let r = 0; r < outDim; r++) {
      const base = r * x.length;
      let s = b[r];
      for (let c = 0; c < x.length; c++) s += W[base + c] * x[c];
      out[r] = s;
    }
    return out;
  }
  batchnorm(x, W, b, rm, rv, relu) {
    const out = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++) {
      let v = (x[i] - rm[i]) / Math.sqrt(rv[i] + 1e-5) * W[i] + b[i];
      if (relu && v < 0) v = 0;
      out[i] = v;
    }
    return out;
  }
  pool(rows, mode) {
    const dim = rows[0].length;
    if (mode === 'cls') return Float64Array.from(rows[0]);
    const out = new Float64Array(dim);
    if (mode === 'max') out.fill(-Infinity);
    for (const row of rows) {
      for (let d = 0; d < dim; d++) {
        if (mode === 'mean') out[d] += row[d];
        else if (row[d] > out[d]) out[d] = row[d];
      }
    }
    if (mode === 'mean') for (let d = 0; d < dim; d++) out[d] /= rows.length;
    return out;
  }
  classify(key, text, options = {}) {
    const tokenizer = options.tokenizer || this.tokenizer;
    const pooling = options.pooling || this.pooling;
    if (!this.submodels[key]) throw new Error(`未知子模型 ${key}；可用: ${Object.keys(this.submodels).join(', ')}`);
    const p = `${key}.`;
    const savedTokenizer = this.tokenizer;
    this.tokenizer = tokenizer;
    const ids = this.tokenize(text);
    this.tokenizer = savedTokenizer;
    const rows = ids.map((id) => this.embRow(p, id));
    let x = this.pool(rows, pooling);
    for (const li of [0, 4, 8]) {
      x = this.matvec(this.load(`${p}mlp.${li}.weight`), this.load(`${p}mlp.${li}.bias`), x);
      const ni = li + 1;
      x = this.batchnorm(x,
        this.load(`${p}mlp.${ni}.weight`), this.load(`${p}mlp.${ni}.bias`),
        this.load(`${p}mlp.${ni}.running_mean`), this.load(`${p}mlp.${ni}.running_var`), li !== 8);
    }
    const logits = this.matvec(this.load(`${p}classifier.weight`), this.load(`${p}classifier.bias`), x);
    const maxLogit = Math.max(...logits);
    const exps = Array.from(logits, (v) => Math.exp(v - maxLogit));
    const sum = exps.reduce((a, b) => a + b, 0);
    const probs = exps.map((v) => v / sum);
    const labels = this.submodels[key].labels;
    const ranked = probs.map((v, i) => ({ label: labels[i] || String(i), score: v }))
      .sort((a, b) => b.score - a.score);
    return {
      key,
      task: this.submodels[key].task,
      tokens: ids.length,
      top: ranked[0],
      results: ranked
    };
  }
}
export default MocodeEngine;
