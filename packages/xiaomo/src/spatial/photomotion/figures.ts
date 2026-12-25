import type { ImageBuf } from './image';
import { cloneImage } from './image';
import type { FrameEffect } from './effects';
import { softMask } from './fieldgen';
import * as fields from '../fields';
import * as graphs from '../graphs';
import * as ops from '../ops';
export function figureOffset(
  swayPx = 2,
  swayHz = 0.22,
  bobPx = 1,
  bobHz = 1.1,
  seed = 0
): (t: number) => [number, number] {
  const p1 = 2 * Math.PI * ((seed * 0.618) % 1);
  const p2 = 2 * Math.PI * ((seed * 0.382) % 1);
  return (t: number): [number, number] => {
    const dx = Math.round(swayPx * Math.cos(2 * Math.PI * swayHz * t + p1));
    const dy = Math.round(bobPx * Math.sin(2 * Math.PI * bobHz * t + p2));
    return [dy, dx];
  };
}
export function figureMotion(
  img: ImageBuf,
  mask: ArrayLike<number>,
  options: {
    swayPx?: number;
    swayHz?: number;
    bobPx?: number;
    bobHz?: number;
    seed?: number;
    featherSteps?: number;
    inpaintSteps?: number;
    mu?: number;
  } = {}
): FrameEffect {
  const {
    swayPx = 2,
    swayHz = 0.22,
    bobPx = 1,
    bobHz = 1.1,
    seed = 0,
    featherSteps = 6,
    inpaintSteps = 250,
    mu = 20
  } = options;
  const { h, w, c } = img;
  const hard = new Uint8Array(h * w);
  let coverage = 0;
  for (let i = 0; i < h * w; i++) {
    hard[i] = mask[i] > 0.5 ? 1 : 0;
    coverage += hard[i];
  }
  if (coverage / (h * w) < 1e-4) return (frame: ImageBuf) => frame;
  const softRaw = softMask(hard, h, w, featherSteps);
  let softMax = 0;
  for (let i = 0; i < h * w; i++) softMax = Math.max(softMax, softRaw[i]);
  const denom = Math.max(softMax, 1e-12);
  const soft = new Float64Array(h * w);
  for (let i = 0; i < h * w; i++) soft[i] = Math.max(0, Math.min(1, softRaw[i] / denom));
  const known = new Uint8Array(h * w);
  for (let i = 0; i < h * w; i++) known[i] = hard[i] ? 0 : 1;
  const X = fields.imageToField(img.data, h, w, c);
  const edges = graphs.gridEdges(h, w, 4);
  const bgField = ops.inpaint(X, edges, known, inpaintSteps, 1, mu);
  const bg = fields.fieldToImage(bgField, h, w);
  const off = figureOffset(swayPx, swayHz, bobPx, bobHz, seed);
  return (frame: ImageBuf, t: number): ImageBuf => {
    const [dy, dx] = off(t);
    if (dx === 0 && dy === 0) return frame;
    const out = cloneImage(frame);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const sy = Math.max(0, Math.min(h - 1, y + dy));
        const sx = Math.max(0, Math.min(w - 1, x + dx));
        const ms = soft[y * w + x];
        for (let ch = 0; ch < frame.c; ch++) {
          const bgv = bg.data[(y * w + x) * bg.channels + Math.min(ch, bg.channels - 1)];
          const psv = frame.data[(sy * w + sx) * frame.c + ch];
          out.data[(y * w + x) * frame.c + ch] = bgv * (1 - ms) + psv * ms;
        }
      }
    }
    return out;
  };
}
