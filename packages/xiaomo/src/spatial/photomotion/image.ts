export interface ImageBuf {
  data: Float64Array;
  h: number;
  w: number;
  c: number;
}
export function imageBuf(data: ArrayLike<number>, h: number, w: number, c = 3): ImageBuf {
  return { data: Float64Array.from(data), h, w, c };
}
export function imageZeros(h: number, w: number, c = 3): ImageBuf {
  return { data: new Float64Array(h * w * c), h, w, c };
}
export function cloneImage(img: ImageBuf): ImageBuf {
  return { data: new Float64Array(img.data), h: img.h, w: img.w, c: img.c };
}
export function normalizeImage(data: ArrayLike<number>, h: number, w: number, c = 3): ImageBuf {
  let maxVal = 0;
  for (let i = 0; i < data.length; i++) if (data[i] > maxVal) maxVal = data[i];
  const scale = maxVal > 1 + 1e-9 ? 1 / 255 : 1;
  const out = imageZeros(h, w, c);
  for (let i = 0; i < out.data.length; i++) out.data[i] = data[i] * scale;
  return out;
}
export function toUint8(img: ImageBuf): Uint8ClampedArray {
  const out = new Uint8ClampedArray(img.data.length);
  for (let i = 0; i < img.data.length; i++) out[i] = Math.round(Math.max(0, Math.min(1, img.data[i])) * 255);
  return out;
}
export function grayscale(data: ArrayLike<number>, h: number, w: number): ImageBuf {
  return normalizeImage(data, h, w, 1);
}
export function sample2D(grid: Float64Array, h: number, w: number, y: number, x: number): number {
  const yy = Math.max(0, Math.min(h - 1, y));
  const xx = Math.max(0, Math.min(w - 1, x));
  const y0 = Math.floor(yy);
  const x0 = Math.floor(xx);
  const y1 = Math.min(h - 1, y0 + 1);
  const x1 = Math.min(w - 1, x0 + 1);
  const fy = yy - y0;
  const fx = xx - x0;
  const a = grid[y0 * w + x0] * (1 - fx) + grid[y0 * w + x1] * fx;
  const b = grid[y1 * w + x0] * (1 - fx) + grid[y1 * w + x1] * fx;
  return a * (1 - fy) + b * fy;
}
