import type { Field } from './types';
import { field } from './field';
export function imageToField(img: ArrayLike<number>, h: number, w: number, channels: number): Field {
  let c = channels;
  if (c === 4) c = 3;            
  if (c !== 1 && c !== 3) throw new Error(`imageToField: 不支持的通道数 ${channels}`);
  const X = field(h * w, c);
  let maxVal = 0;
  for (let i = 0; i < img.length; i++) if (img[i] > maxVal) maxVal = img[i];
  const scale = maxVal > 1 + 1e-9 ? 1 / 255 : 1;
  for (let p = 0; p < h * w; p++) {
    for (let ch = 0; ch < c; ch++) {
      const src = channels === 4 ? p * 4 + ch : p * c + ch;
      X.data[p * c + ch] = img[src] * scale;
    }
  }
  return X;
}
export function fieldToImage(X: Field, h: number, w: number): { data: Float64Array; h: number; w: number; channels: number } {
  const c = X.cols;
  const data = new Float64Array(h * w * c);
  for (let i = 0; i < data.length; i++) {
    const v = X.data[i];
    data[i] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
  return { data, h, w, channels: c };
}
export function videoToField(frames: ArrayLike<number>, T: number, h: number, w: number, c: number): Field {
  return fieldFromFlat(frames, T * h * w, c);
}
export function fieldToVideo(X: Field, h: number, w: number, T: number): { data: Float64Array; T: number; h: number; w: number; channels: number } {
  const c = X.cols;
  const data = new Float64Array(X.data.length);
  for (let i = 0; i < data.length; i++) {
    const v = X.data[i];
    data[i] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
  return { data, T, h, w, channels: c };
}
export function pointsToField(points: ArrayLike<number>, N: number): Field {
  return fieldFromFlat(points, N, 3);
}
function fieldFromFlat(data: ArrayLike<number>, rows: number, cols: number): Field {
  const out = field(rows, cols);
  const n = Math.min(rows * cols, data.length);
  for (let i = 0; i < n; i++) out.data[i] = data[i];
  return out;
}
export function psnr(a: ArrayLike<number>, b: ArrayLike<number>, dataRange = 1): number {
  const n = Math.min(a.length, b.length);
  let mse = 0;
  for (let i = 0; i < n; i++) {
    const d = a[i] - b[i];
    mse += d * d;
  }
  mse /= Math.max(n, 1);
  if (mse === 0) return Infinity;
  return 10 * Math.log10((dataRange * dataRange) / mse);
}
