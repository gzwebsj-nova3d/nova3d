import type { Edges, Field } from './types';
function fieldLike(X: Field): Field {
  return { data: new Float64Array(X.data.length), rows: X.rows, cols: X.cols };
}
function accumulateLaplacian(X: Field, edges: Edges, out: Float64Array): Float64Array {
  const N = X.rows, n = X.cols;
  const deg = new Float64Array(N);
  for (let k = 0; k < edges.count; k++) deg[edges.from[k]] += 1;
  for (let k = 0; k < edges.count; k++) {
    const i = edges.from[k], j = edges.to[k];
    const di = Math.max(deg[i], 1);
    for (let c = 0; c < n; c++) out[i * n + c] += (X.data[j * n + c] - X.data[i * n + c]) / di;
  }
  return deg;
}
export function edgeMidpointStep(X: Field, edges: Edges, alpha = 0.35): Field {
  const delta = new Float64Array(X.data.length);
  accumulateLaplacian(X, edges, delta);
  const out = fieldLike(X);
  for (let i = 0; i < X.data.length; i++) out.data[i] = X.data[i] + alpha * delta[i];
  return out;
}
export function taubinStep(X: Field, edges: Edges, lambda = 0.35, mu = 0.4): Field {
  const d1 = new Float64Array(X.data.length);
  accumulateLaplacian(X, edges, d1);
  const shrunk = fieldLike(X);
  for (let i = 0; i < X.data.length; i++) shrunk.data[i] = X.data[i] + lambda * d1[i];
  const d2 = new Float64Array(X.data.length);
  accumulateLaplacian(shrunk, edges, d2);
  const out = fieldLike(shrunk);
  for (let i = 0; i < X.data.length; i++) out.data[i] = shrunk.data[i] - mu * d2[i];
  return out;
}
export type SymAxis = 0 | 1 | 2;
export interface SymmetryPlane {
  axis: SymAxis;
  center: [number, number, number];
  error: number;
}
function mirrorPoint(p: Float64Array | number[], i: number, axis: SymAxis, center: number[]): [number, number, number] {
  const n = 3;
  const x = p[i * n], y = p[i * n + 1], z = p[i * n + 2];
  if (axis === 0) return [2 * center[0] - x, y, z];
  if (axis === 1) return [x, 2 * center[1] - y, z];
  return [x, y, 2 * center[2] - z];
}
function centroid(X: Field): [number, number, number] {
  const n = X.cols;
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < X.rows; i++) {
    cx += X.data[i * n]; cy += X.data[i * n + 1]; cz += X.data[i * n + 2];
  }
  const inv = 1 / Math.max(1, X.rows);
  return [cx * inv, cy * inv, cz * inv];
}
function nearestIndex(X: Field, target: [number, number, number], exclude = -1): number {
  const n = X.cols;
  let best = -1, bestD = Infinity;
  for (let i = 0; i < X.rows; i++) {
    if (i === exclude) continue;
    const dx = X.data[i * n] - target[0];
    const dy = X.data[i * n + 1] - target[1];
    const dz = X.data[i * n + 2] - target[2];
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}
export function detectSymmetryAxis(X: Field, candidates: SymAxis[] = [0, 1, 2]): SymmetryPlane {
  const center = centroid(X);
  let best: SymmetryPlane = { axis: 0, center, error: Infinity };
  for (const axis of candidates) {
    let sum = 0;
    for (let i = 0; i < X.rows; i++) {
      const m = mirrorPoint(X.data, i, axis, center);
      const j = nearestIndex(X, m);
      const dx = X.data[j * 3] - m[0];
      const dy = X.data[j * 3 + 1] - m[1];
      const dz = X.data[j * 3 + 2] - m[2];
      sum += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    const error = sum / Math.max(1, X.rows);
    if (error < best.error) best = { axis, center: [...center] as [number, number, number], error };
  }
  return best;
}
export function mirrorPairs(X: Field, plane: SymmetryPlane): Int32Array {
  const pairs = new Int32Array(X.rows);
  for (let i = 0; i < X.rows; i++) {
    const m = mirrorPoint(X.data, i, plane.axis, plane.center);
    pairs[i] = nearestIndex(X, m);
  }
  return pairs;
}
export function symmetryStep(X: Field, pairs: Int32Array, plane: SymmetryPlane, strength = 0.3): Field {
  const out = fieldLike(X);
  out.data.set(X.data);
  for (let i = 0; i < X.rows; i++) {
    const j = pairs[i];
    if (j < 0 || j === i) continue;
    const target = mirrorPoint(X.data, j, plane.axis, plane.center);
    for (let c = 0; c < 3; c++) {
      const idx = i * 3 + c;
      out.data[idx] += strength * (target[c] - X.data[idx]);
    }
  }
  return out;
}
export function symmetryError(X: Field, plane: SymmetryPlane): number {
  let sum = 0;
  for (let i = 0; i < X.rows; i++) {
    const m = mirrorPoint(X.data, i, plane.axis, plane.center);
    const j = nearestIndex(X, m);
    const dx = X.data[j * 3] - m[0], dy = X.data[j * 3 + 1] - m[1], dz = X.data[j * 3 + 2] - m[2];
    sum += Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  return sum / Math.max(1, X.rows);
}
