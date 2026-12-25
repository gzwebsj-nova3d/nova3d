import type { Edges, EdgeWeights, Field } from './types';
function mirrorEdges(from: number[], to: number[]): Edges {
  const n = from.length;
  const mf = new Int32Array(n * 2);
  const mt = new Int32Array(n * 2);
  for (let k = 0; k < n; k++) {
    mf[k] = from[k];
    mt[k] = to[k];
    mf[n + k] = to[k];
    mt[n + k] = from[k];
  }
  return { from: mf, to: mt, count: n * 2 };
}
export function gridEdges(h: number, w: number, connectivity = 4): Edges {
  const id = (r: number, c: number) => r * w + c;
  const from: number[] = [];
  const to: number[] = [];
  for (let r = 0; r < h - 1; r++) {
    for (let c = 0; c < w; c++) {
      from.push(id(r, c));
      to.push(id(r + 1, c));
    }
  }
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w - 1; c++) {
      from.push(id(r, c));
      to.push(id(r, c + 1));
    }
  }
  if (connectivity === 8) {
    for (let r = 0; r < h - 1; r++) {
      for (let c = 0; c < w - 1; c++) {
        from.push(id(r, c));
        to.push(id(r + 1, c + 1));
      }
    }
    for (let r = 0; r < h - 1; r++) {
      for (let c = 1; c < w; c++) {
        from.push(id(r, c));
        to.push(id(r + 1, c - 1));
      }
    }
  }
  return mirrorEdges(from, to);
}
export function spatiotemporalEdges(h: number, w: number, T: number, connectivity = 4): Edges {
  const spatial = gridEdges(h, w, connectivity);
  const hw = h * w;
  const from: number[] = [];
  const to: number[] = [];
  for (let t = 0; t < T; t++) {
    for (let k = 0; k < spatial.count; k++) {
      from.push(spatial.from[k] + t * hw);
      to.push(spatial.to[k] + t * hw);
    }
  }
  if (T > 1) {
    for (let t = 0; t < T - 1; t++) {
      for (let q = 0; q < hw; q++) {
        from.push(q + t * hw);
        to.push(q + (t + 1) * hw);
      }
    }
    for (let t = 0; t < T - 1; t++) {
      for (let q = 0; q < hw; q++) {
        from.push(q + (t + 1) * hw);
        to.push(q + t * hw);
      }
    }
  }
  return { from: Int32Array.from(from), to: Int32Array.from(to), count: from.length };
}
export function nSpatialEdges(h: number, w: number, T: number, connectivity = 4): number {
  const base = h * (w - 1) + (h - 1) * w;
  const perFrame = 2 * base * (connectivity === 8 ? 2 : 1);
  return T * perFrame;
}
export function knnGraph(points: Field, k = 12): Edges {
  if (points.cols < 3) throw new Error('knnGraph: 点场必须至少 3 列');
  const N = points.rows;
  const kk = Math.max(1, Math.min(k | 0, N - 1));
  if (kk < 1) return { from: new Int32Array(0), to: new Int32Array(0), count: 0 };
  const pairSet = new Set<number>();
  const encode = (a: number, b: number) => a * N + b;
  const chunk = Math.max(1, Math.floor(4e6 / Math.max(N, 1)));
  for (let s = 0; s < N; s += chunk) {
    const end = Math.min(s + chunk, N);
    const rows = end - s;
    for (let r = 0; r < rows; r++) {
      const i = s + r;
      const px = points.data[i * 3];
      const py = points.data[i * 3 + 1];
      const pz = points.data[i * 3 + 2];
      const d2 = new Float64Array(N);
      for (let j = 0; j < N; j++) {
        const dx = px - points.data[j * 3];
        const dy = py - points.data[j * 3 + 1];
        const dz = pz - points.data[j * 3 + 2];
        d2[j] = dx * dx + dy * dy + dz * dz;
      }
      const limit = Math.min(kk + 1, N);
      const best = new Int32Array(limit);
      const bestD = new Float64Array(limit).fill(Infinity);
      for (let j = 0; j < N; j++) {
        const d = d2[j];
        let pos = limit;
        for (let p = limit - 1; p >= 0; p--) {
          if (bestD[p] > d) pos = p;
          else break;
        }
        if (pos < limit) {
          for (let p = limit - 1; p > pos; p--) {
            bestD[p] = bestD[p - 1];
            best[p] = best[p - 1];
          }
          bestD[pos] = d;
          best[pos] = j;
        }
      }
      let added = 0;
      for (let p = 0; p < limit && added < kk; p++) {
        const j = best[p];
        if (j === i) continue;
        const a = Math.min(i, j);
        const b = Math.max(i, j);
        pairSet.add(encode(a, b));
        added++;
      }
    }
  }
  const from: number[] = [];
  const to: number[] = [];
  for (const code of pairSet) {
    const a = Math.floor(code / N);
    const b = code - a * N;
    from.push(a);
    to.push(b);
  }
  return mirrorEdges(from, to);
}
export function laplacianApply(X: Field, edges: Edges, weights?: EdgeWeights): Field {
  const N = X.rows;
  const n = X.cols;
  const w = weights ?? null;
  const deg = new Float64Array(N);
  for (let k = 0; k < edges.count; k++) {
    const weight = w ? w[k] : 1;
    deg[edges.from[k]] += weight;
  }
  const out = fieldLike(X);
  const acc = new Float64Array(N);
  for (let c = 0; c < n; c++) {
    acc.fill(0);
    for (let k = 0; k < edges.count; k++) {
      const i = edges.from[k];
      const j = edges.to[k];
      const weight = w ? w[k] : 1;
      acc[i] += X.data[j * n + c] * weight;
    }
    for (let i = 0; i < N; i++) {
      out.data[i * n + c] = deg[i] * X.data[i * n + c] - acc[i];
    }
  }
  return out;
}
function fieldLike(X: Field): Field {
  return { data: new Float64Array(X.data.length), rows: X.rows, cols: X.cols };
}
export function denseLaplacian(edges: Edges, N: number, weights?: EdgeWeights): Float64Array {
  const L = new Float64Array(N * N);
  const w = weights ?? null;
  for (let k = 0; k < edges.count; k++) {
    const i = edges.from[k];
    const j = edges.to[k];
    const weight = w ? w[k] : 1;
    L[i * N + j] += weight;
  }
  const out = new Float64Array(N * N);
  for (let i = 0; i < N; i++) {
    let rowSum = 0;
    for (let j = 0; j < N; j++) rowSum += L[i * N + j];
    for (let j = 0; j < N; j++) {
      out[i * N + j] = (i === j ? rowSum : 0) - L[i * N + j];
    }
  }
  return out;
}
