import type { ImageBuf } from './image';
import { cloneImage } from './image';
import type { FrameEffect } from './effects';
import { Rain } from './effects';
export type Effect = FrameEffect | Rain;
export class Animator {
  readonly img: ImageBuf;
  readonly effects: Effect[] = [];
  constructor(img: ImageBuf) {
    this.img = cloneImage(img);
  }
  add(effect: Effect): this {
    this.effects.push(effect);
    return this;
  }
  render(nFrames = 48, fps = 14): ImageBuf[] {
    const dt = 1 / fps;
    const frames: ImageBuf[] = [];
    for (let k = 0; k < nFrames; k++) {
      const t = k * dt;
      let f = this.img;
      for (let e = 0; e < this.effects.length; e++) {
        const fx = this.effects[e];
        f = fx instanceof Rain
          ? fx.step(f, dt)
          : (fx as FrameEffect)(f, t);
      }
      const out = cloneImage(f);
      for (let i = 0; i < out.data.length; i++) out.data[i] = Math.max(0, Math.min(1, out.data[i]));
      frames.push(out);
    }
    return frames;
  }
  contactSheet(frames: ImageBuf[], cols = 4): ImageBuf {
    const count = Math.min(cols * 2, frames.length);
    const sel: ImageBuf[] = [];
    for (let i = 0; i < count; i++) {
      const index = count === 1 ? 0 : Math.round((i * (frames.length - 1)) / (count - 1));
      sel.push(frames[index]);
    }
    const h = sel[0].h;
    const w = sel[0].w;
    const gap = 4;
    const outH = 2 * h + 8;
    const outW = cols * w + (cols - 1) * gap;
    const out: ImageBuf = { data: new Float64Array(outW * outH * 3).fill(1), h: outH, w: outW, c: 3 };
    for (let j = 0; j < sel.length; j++) {
      const r = Math.floor(j / cols);
      const c = j % cols;
      const y0 = r * (h + gap);
      const x0 = c * (w + gap);
      const f = sel[j];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          for (let ch = 0; ch < 3; ch++) {
            out.data[(y0 + y) * outW * 3 + (x0 + x) * 3 + ch] =
              f.data[(y * w + x) * f.c + Math.min(ch, f.c - 1)];
          }
        }
      }
    }
    return out;
  }
}
export function loopPeriod(nFrames: number, fps: number): number {
  return nFrames / fps;
}
