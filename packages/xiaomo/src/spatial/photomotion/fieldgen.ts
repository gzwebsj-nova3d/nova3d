import { field } from '../field';
import { gridEdges } from '../graphs';
import { smooth } from '../ops';
import { Rng } from '../rng';
export function smoothNoise(h: number, w: number, seed = 0, steps = 30): Float64Array {
  const rng = new Rng(seed);
  const X = field(h * w, 1);
  for (let i = 0; i < h * w; i++) X.data[i] = rng.random();
  const Y = smooth(X, gridEdges(h, w, 4), steps, 1);
  let mn = Infinity;
  let mx = -Infinity;
  for (let i = 0; i < h * w; i++) {
    const v = Y.data[i];
    if (v < mn) mn = v;
    if (v > mx) mx = v;
  }
  const denom = Math.max(mx, 1e-12);
  const out = new Float64Array(h * w);
  for (let i = 0; i < h * w; i++) out[i] = (Y.data[i] - mn) / denom;
  return out;
}
export function softMask(mask: ArrayLike<number>, h: number, w: number, steps = 8): Float64Array {
  const X = field(h * w, 1);
  for (let i = 0; i < h * w; i++) X.data[i] = mask[i] ? 1 : 0;
  const Y = smooth(X, gridEdges(h, w, 4), steps, 1);
  let mx = 0;
  for (let i = 0; i < h * w; i++) {
    if (mask[i]) mx = Math.max(mx, Y.data[i]);
  }
  const denom = Math.max(mx, 1e-12);
  const out = new Float64Array(h * w);
  for (let i = 0; i < h * w; i++) out[i] = Math.max(0, Math.min(1, Y.data[i] / denom));
  return out;
}
