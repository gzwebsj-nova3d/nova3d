import { Tensor, broadcastShape, prod } from '../tensor/Tensor';
import { allocate, readNumber, writeNumber } from '../tensor/dtype';
import { promote } from './elementwise';
export function matMul(a: Tensor, b: Tensor): Tensor {
  if (a.ndim < 2 || b.ndim < 2) {
    return matMulLowRank(a, b);
  }
  const m = a.dims[a.ndim - 2];
  const ka = a.dims[a.ndim - 1];
  const kb = b.dims[b.ndim - 2];
  const n = b.dims[b.ndim - 1];
  if (ka !== kb) throw new Error(`MatMul 内维不匹配：${ka} vs ${kb}`);
  const aBatch = a.dims.slice(0, a.ndim - 2);
  const bBatch = b.dims.slice(0, b.ndim - 2);
  const outBatch = broadcastShape(aBatch, bBatch);
  if (!outBatch) throw new Error(`MatMul 批量维广播失败：[${aBatch}] vs [${bBatch}]`);
  const outDims = [...outBatch, m, n];
  const out = allocate(promote(a.dtype, b.dtype), prod(outDims));
  const outBatchCount = prod(outBatch) || 1;
  const aStrides = batchStrides(aBatch, outBatch, m * ka);
  const bStrides = batchStrides(bBatch, outBatch, kb * n);
  const aIdx = new Array<number>(outBatch.length).fill(0);
  const bIdx = new Array<number>(outBatch.length).fill(0);
  for (let bi = 0; bi < outBatchCount; bi++) {
    let aBase = 0;
    let bBase = 0;
    for (let i = 0; i < outBatch.length; i++) {
      aBase += aIdx[i] * aStrides[i];
      bBase += bIdx[i] * bStrides[i];
    }
    gemmInto(out, bi * m * n, a, aBase, b, bBase, m, ka, n);
    for (let i = outBatch.length - 1; i >= 0; i--) {
      if (++aIdx[i] < outBatch[i]) break;
      aIdx[i] = 0;
    }
    for (let i = outBatch.length - 1; i >= 0; i--) {
      if (++bIdx[i] < outBatch[i]) break;
      bIdx[i] = 0;
    }
  }
  return new Tensor(out, outDims, { dtype: promote(a.dtype, b.dtype) });
}
function batchStrides(batch: readonly number[], outBatch: readonly number[], matrixSize: number): number[] {
  const pad = outBatch.length - batch.length;
  const s = new Array<number>(outBatch.length);
  let acc = matrixSize;
  for (let i = outBatch.length - 1; i >= 0; i--) {
    const dim = batch[i - pad];
    if (dim === undefined) { s[i] = 0; acc = 0; continue; }
    s[i] = dim === 1 ? 0 : acc;
    acc *= dim;
  }
  return s;
}
function matMulLowRank(a: Tensor, b: Tensor): Tensor {
  if (a.ndim === 1 && b.ndim === 1) {
    if (a.size !== b.size) throw new Error(`MatMul 内维不匹配：${a.size} vs ${b.size}`);
    let s = 0;
    for (let i = 0; i < a.size; i++) s += readNumber(a.data, i) * readNumber(b.data, i);
    const out = allocate(promote(a.dtype, b.dtype), 1);
    writeNumber(out, 0, s);
    return new Tensor(out, [], { dtype: promote(a.dtype, b.dtype) });
  }
  if (a.ndim === 1 && b.ndim === 2) {
    const k = a.size;
    const n = b.dims[1];
    if (b.dims[0] !== k) throw new Error(`MatMul 内维不匹配：${k} vs ${b.dims[0]}`);
    const out = allocate(promote(a.dtype, b.dtype), n);
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = 0; i < k; i++) s += readNumber(a.data, i) * readNumber(b.data, i * n + j);
      writeNumber(out, j, s);
    }
    return new Tensor(out, [n], { dtype: promote(a.dtype, b.dtype) });
  }
  if (a.ndim === 2 && b.ndim === 1) {
    const m = a.dims[0];
    const k = a.dims[1];
    if (b.size !== k) throw new Error(`MatMul 内维不匹配：${k} vs ${b.size}`);
    const out = allocate(promote(a.dtype, b.dtype), m);
    for (let i = 0; i < m; i++) {
      let s = 0;
      for (let j = 0; j < k; j++) s += readNumber(a.data, i * k + j) * readNumber(b.data, j);
      writeNumber(out, i, s);
    }
    return new Tensor(out, [m], { dtype: promote(a.dtype, b.dtype) });
  }
  throw new Error(`MatMul 不支持形状 [${a.dims.join(',')}] × [${b.dims.join(',')}]`);
}
function gemmInto(
  out: TensorDataForWrite, outOffset: number,
  a: Tensor, aOffset: number, b: Tensor, bOffset: number,
  m: number, k: number, n: number,
): void {
  for (let i = 0; i < m; i++) {
    const aRow = aOffset + i * k;
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let p = 0; p < k; p++) {
        s += readNumber(a.data, aRow + p) * readNumber(b.data, bOffset + p * n + j);
      }
      writeNumber(out, outOffset + i * n + j, s);
    }
  }
}
type TensorDataForWrite = Parameters<typeof writeNumber>[0];
export function gemm(a: Tensor, b: Tensor, c: Tensor | null, opts: { alpha: number; beta: number; transA: boolean; transB: boolean }): Tensor {
  if (a.ndim !== 2 || b.ndim !== 2) throw new Error(`Gemm 仅支持二维输入：[${a.dims}] × [${b.dims}]`);
  const A = opts.transA ? a.transpose([1, 0]) : a;
  const B = opts.transB ? b.transpose([1, 0]) : b;
  const m = A.dims[0];
  const k = A.dims[1];
  if (B.dims[0] !== k) throw new Error(`Gemm 内维不匹配：${k} vs ${B.dims[0]}`);
  const n = B.dims[1];
  const out = allocate(promote(a.dtype, b.dtype), m * n);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let p = 0; p < k; p++) {
        s += readNumber(A.data, i * k + p) * readNumber(B.data, p * n + j);
      }
      writeNumber(out, i * n + j, s * opts.alpha);
    }
  }
  let y = new Tensor(out, [m, n], { dtype: promote(a.dtype, b.dtype) });
  if (c && opts.beta !== 0) {
    const scaled = mulScalar(c, opts.beta);
    y = addTensor(y, scaled);
  }
  return y;
}
function mulScalar(x: Tensor, s: number): Tensor {
  const out = allocate(x.dtype, x.size);
  for (let i = 0; i < x.size; i++) writeNumber(out, i, readNumber(x.data, i) * s);
  return new Tensor(out, x.dims, { dtype: x.dtype });
}
function addTensor(a: Tensor, b: Tensor): Tensor {
  const dims = broadcastShape(a.dims, b.dims);
  if (!dims) throw new Error('Gemm C 广播失败');
  const out = allocate(a.dtype, prod(dims));
  const [m, n] = a.dims;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      const bOff = b.dims.length === 1 ? j % b.dims[0] : i * n + j;
      writeNumber(out, i * n + j, readNumber(a.data, i * n + j) + readNumber(b.data, bOff));
    }
  }
  return new Tensor(out, dims, { dtype: a.dtype });
}
export interface ConvAttrs {
  kernelShape: number[] | null;
  strides: number[];
  pads: number[];
  dilations: number[];
  group: number;
}
export function conv(x: Tensor, w: Tensor, b: Tensor | null, attrs: ConvAttrs): Tensor {
  if (x.ndim !== 4) throw new Error(`Conv 仅支持 4D NCHW 输入，得到 ${x.ndim}D [${x.dims}]`);
  const [n, cIn, h, wIn] = x.dims;
  const [cOut, cInG, kH, kW] = w.dims;
  if (cOut % attrs.group !== 0 || cIn !== cInG * attrs.group) {
    throw new Error(`Conv group 配置不匹配：C_in=${cIn}, C_out=${cOut}, group=${attrs.group}`);
  }
  const { strides, dilations } = attrs;
  const pads = normalizePads(attrs.pads, 4);
  const oH = Math.floor((h + pads[0] + pads[2] - dilations[0] * (kH - 1) - 1) / strides[0]) + 1;
  const oW = Math.floor((wIn + pads[1] + pads[3] - dilations[1] * (kW - 1) - 1) / strides[1]) + 1;
  const cOutG = cOut / attrs.group;
  const out = allocate(x.dtype, n * cOut * oH * oW);
  const oDims = [n, cOut, oH, oW];
  for (let ni = 0; ni < n; ni++) {
    for (let g = 0; g < attrs.group; g++) {
      for (let mo = 0; mo < cOutG; mo++) {
        const oc = g * cOutG + mo;
        for (let oh = 0; oh < oH; oh++) {
          for (let ow = 0; ow < oW; ow++) {
            let s = 0;
            for (let ci = 0; ci < cInG; ci++) {
              const ic = g * cInG + ci;
              for (let kh = 0; kh < kH; kh++) {
                const ih = oh * strides[0] - pads[0] + kh * dilations[0];
                if (ih < 0 || ih >= h) continue;
                for (let kw = 0; kw < kW; kw++) {
                  const iw = ow * strides[1] - pads[1] + kw * dilations[1];
                  if (iw < 0 || iw >= wIn) continue;
                  const xv = readNumber(x.data, ((ni * cIn + ic) * h + ih) * wIn + iw);
                  const wv = readNumber(w.data, ((oc * cInG + ci) * kH + kh) * kW + kw);
                  s += xv * wv;
                }
              }
            }
            if (b) s += readNumber(b.data, oc);
            writeNumber(out, ((ni * cOut + oc) * oH + oh) * oW + ow, s);
          }
        }
      }
    }
  }
  return new Tensor(out, oDims, { dtype: x.dtype });
}
export function convTranspose(x: Tensor, w: Tensor, b: Tensor | null, attrs: ConvAttrs, outputPadding: number[]): Tensor {
  if (x.ndim !== 4) throw new Error(`ConvTranspose 仅支持 4D NCHW 输入，得到 ${x.ndim}D`);
  const [n, cIn, h, wIn] = x.dims;
  const [cOut, cInG, kH, kW] = w.dims;
  if (cIn !== cInG * attrs.group) throw new Error(`ConvTranspose group 不匹配：C_in=${cIn}, W.C=${cOut}, group=${attrs.group}`);
  const { strides, dilations } = attrs;
  const pads = normalizePads(attrs.pads, 4);
  const cOutG = cOut / attrs.group;
  const oH = strides[0] * (h - 1) + dilations[0] * (kH - 1) + 1 - pads[0] - pads[2] + outputPadding[0];
  const oW = strides[1] * (wIn - 1) + dilations[1] * (kW - 1) + 1 - pads[1] - pads[3] + outputPadding[1];
  const out = allocate(x.dtype, n * cOut * oH * oW);
  const oDims = [n, cOut, oH, oW];
  for (let ni = 0; ni < n; ni++) {
    for (let g = 0; g < attrs.group; g++) {
      for (let ci = 0; ci < cInG; ci++) {
        const ic = g * cInG + ci;
        for (let ih = 0; ih < h; ih++) {
          for (let iw = 0; iw < wIn; iw++) {
            const xv = readNumber(x.data, ((ni * cIn + ic) * h + ih) * wIn + iw);
            if (xv === 0) continue;
            for (let mo = 0; mo < cOutG; mo++) {
              const oc = g * cOutG + mo;
              for (let kh = 0; kh < kH; kh++) {
                const oh = ih * strides[0] - pads[0] + kh * dilations[0];
                if (oh < 0 || oh >= oH) continue;
                for (let kw = 0; kw < kW; kw++) {
                  const ow = iw * strides[1] - pads[1] + kw * dilations[1];
                  if (ow < 0 || ow >= oW) continue;
                  const wv = readNumber(w.data, ((oc * cInG + ci) * kH + kh) * kW + kw);
                  const off = ((ni * cOut + oc) * oH + oh) * oW + ow;
                  writeNumber(out, off, readNumber(out, off) + xv * wv);
                }
              }
            }
          }
        }
      }
    }
  }
  if (b) {
    for (let ni = 0; ni < n; ni++) {
      for (let oc = 0; oc < cOut; oc++) {
        const bias = readNumber(b.data, oc);
        for (let oh = 0; oh < oH; oh++) {
          for (let ow = 0; ow < oW; ow++) {
            const off = ((ni * cOut + oc) * oH + oh) * oW + ow;
            writeNumber(out, off, readNumber(out, off) + bias);
          }
        }
      }
    }
  }
  return new Tensor(out, oDims, { dtype: x.dtype });
}
export interface PoolAttrs {
  kernelShape: number[];
  strides: number[];
  pads: number[];
  ceilMode: boolean;
  countIncludePad: boolean;
}
export function maxPool(x: Tensor, attrs: PoolAttrs): Tensor {
  return pool2d(x, attrs, Math.max);
}
export function averagePool(x: Tensor, attrs: PoolAttrs): Tensor {
  return pool2d(x, attrs, null);
}
function pool2d(x: Tensor, attrs: PoolAttrs, reducer: ((acc: number, v: number) => number) | null): Tensor {
  if (x.ndim !== 4) throw new Error(`池化仅支持 4D NCHW 输入，得到 ${x.ndim}D`);
  const [n, c, h, w] = x.dims;
  const [kH, kW] = attrs.kernelShape;
  const { strides } = attrs;
  const pads = normalizePads(attrs.pads, 4);
  const oH = attrs.ceilMode
    ? Math.ceil((h + pads[0] + pads[2] - kH) / strides[0]) + 1
    : Math.floor((h + pads[0] + pads[2] - kH) / strides[0]) + 1;
  const oW = attrs.ceilMode
    ? Math.ceil((w + pads[1] + pads[3] - kW) / strides[1]) + 1
    : Math.floor((w + pads[1] + pads[3] - kW) / strides[1]) + 1;
  const out = allocate(x.dtype, n * c * oH * oW);
  const oDims = [n, c, oH, oW];
  for (let ni = 0; ni < n; ni++) {
    for (let ci = 0; ci < c; ci++) {
      for (let oh = 0; oh < oH; oh++) {
        for (let ow = 0; ow < oW; ow++) {
          let acc = reducer === null ? 0 : -Infinity;
          let count = 0;
          const hStart = oh * strides[0] - pads[0];
          const wStart = ow * strides[1] - pads[1];
          const hEnd = Math.min(hStart + kH, h);
          const wEnd = Math.min(wStart + kW, w);
          for (let ih = Math.max(hStart, 0); ih < hEnd; ih++) {
            for (let iw = Math.max(wStart, 0); iw < wEnd; iw++) {
              const v = readNumber(x.data, ((ni * c + ci) * h + ih) * w + iw);
              if (reducer === null) { acc += v; count++; }
              else acc = reducer(acc, v);
            }
          }
          let result: number;
          if (reducer === null) {
            const denom = attrs.countIncludePad ? kH * kW : count;
            result = count === 0 ? 0 : acc / denom;
          } else {
            result = acc;
          }
          writeNumber(out, ((ni * c + ci) * oH + oh) * oW + ow, result);
        }
      }
    }
  }
  return new Tensor(out, oDims, { dtype: x.dtype });
}
export function globalPool(x: Tensor, mode: 'avg' | 'max'): Tensor {
  if (x.ndim < 3) throw new Error(`全局池化需要 ≥3D 输入，得到 [${x.dims}]`);
  const batch = x.dims.slice(0, x.ndim - 2);
  const h = x.dims[x.ndim - 2];
  const w = x.dims[x.ndim - 1];
  const spatial = h * w;
  const channels = prod(x.dims) / (prod(batch) * spatial);
  const out = allocate(x.dtype, prod(batch) * channels);
  const oDims = [...batch, channels, 1, 1];
  const total = prod(batch) * channels;
  for (let i = 0; i < total; i++) {
    let acc = mode === 'avg' ? 0 : -Infinity;
    for (let s = 0; s < spatial; s++) {
      const v = readNumber(x.data, i * spatial + s);
      if (mode === 'avg') acc += v;
      else acc = Math.max(acc, v);
    }
    writeNumber(out, i, mode === 'avg' ? acc / spatial : acc);
  }
  return new Tensor(out, oDims, { dtype: x.dtype });
}
function normalizePads(pads: number[], spatialDims: number): number[] {
  if (pads.length === spatialDims) return [...pads, ...pads];
  if (pads.length === 2 * spatialDims) return pads;
  throw new Error(`pads 长度 ${pads.length} 与空间维数 ${spatialDims} 不匹配`);
}
