import { Tensor, tensor } from '../tensor/Tensor';
import { decodePNG, type DecodedPNG } from './png';
import { IMG_SIZE, IMG_CHANNELS } from './constants';
export { IMG_SIZE, IMG_CHANNELS } from './constants';
export function resizeRGBA(img: DecodedPNG, size = IMG_SIZE): Float64Array {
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
function foregroundMask(img: DecodedPNG): boolean {
  for (let i = 3; i < img.rgba.length; i += 4) if (img.rgba[i] < 250) return true;
  return false;
}
export function imageToTensor(bytes: Uint8Array): { input: Tensor; rgb: Float64Array; size: number } {
  const img = decodePNG(bytes);
  const rgb = resizeRGBA(img, IMG_SIZE);
  const data = new Float64Array(IMG_CHANNELS * IMG_SIZE * IMG_SIZE);
  const hasAlpha = foregroundMask(img);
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
  return { input: tensor(data, [1, IMG_CHANNELS, IMG_SIZE, IMG_SIZE]), rgb, size: IMG_SIZE };
}
export function downsampleRGB(rgb: Float64Array, size: number, target: number): Float64Array {
  if (size === target) return rgb;
  const out = new Float64Array(target * target * 3);
  for (let y = 0; y < target; y++) for (let x = 0; x < target; x++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0, n = 0;
      const y0 = Math.floor(y * size / target), y1 = Math.max(y0 + 1, Math.floor((y + 1) * size / target));
      const x0 = Math.floor(x * size / target), x1 = Math.max(x0 + 1, Math.floor((x + 1) * size / target));
      for (let sy = y0; sy < y1; sy++) for (let sx = x0; sx < x1; sx++) { sum += rgb[(sy * size + sx) * 3 + c]; n++; }
      out[(y * target + x) * 3 + c] = sum / n;
    }
  }
  return out;
}
export function rgbToTensor(rgb: Float64Array, size = IMG_SIZE): Tensor {
  const data = new Float64Array(3 * size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let c = 0; c < 3; c++) {
    data[c * size * size + y * size + x] = rgb[(y * size + x) * 3 + c];
  }
  return tensor(data, [1, 3, size, size]);
}
export function foregroundColor(rgb: Float64Array): [number, number, number] {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < rgb.length; i += 3) {
    const lum = 0.3 * rgb[i] + 0.59 * rgb[i + 1] + 0.11 * rgb[i + 2];
    if (lum > 0.12) { r += rgb[i]; g += rgb[i + 1]; b += rgb[i + 2]; n++; }
  }
  if (!n) return [0.6, 0.6, 0.6];
  return [r / n, g / n, b / n];
}
