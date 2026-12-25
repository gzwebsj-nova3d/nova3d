import type { ImageBuf } from './image';
import { cloneImage } from './image';
import { softMask, smoothNoise } from './fieldgen';
import { Rng } from '../rng';
export type FrameEffect = (frame: ImageBuf, t: number) => ImageBuf;
interface Drop {
  x: number;
  y: number;
  v: number;
  wind: number;
  len: number;
  a: number;
}
export class Rain {
  readonly h: number;
  readonly w: number;
  readonly n: number;
  private drops: Drop[];
  private readonly color: [number, number, number];
  private rng: Rng;
  constructor(
    h: number,
    w: number,
    options: {
      nDrops?: number;
      speed?: [number, number];
      wind?: [number, number];
      length?: [number, number];
      color?: [number, number, number];
      alpha?: number;
      seed?: number;
    } = {}
  ) {
    const {
      nDrops = 420,
      speed = [420, 680],
      wind = [-90, -30],
      length = [14, 34],
      color = [0.72, 0.82, 1],
      alpha = 0.5,
      seed = 0
    } = options;
    this.h = h;
    this.w = w;
    this.n = nDrops;
    this.color = color;
    this.rng = new Rng(seed);
    this.drops = [];
    for (let i = 0; i < nDrops; i++) {
      this.drops.push({
        x: this.rng.random() * w,
        y: this.rng.random() * h,
        v: this.rng.uniform(speed[0], speed[1]),
        wind: this.rng.uniform(wind[0], wind[1]),
        len: this.rng.uniform(length[0], length[1]),
        a: this.rng.uniform(0.35, 1) * alpha
      });
    }
  }
  step(frame: ImageBuf, dt: number): ImageBuf {
    const { h, w } = this;
    const overlay = new Float64Array(h * w * 3);
    const m = 7;
    for (let d = 0; d < this.drops.length; d++) {
      const drop = this.drops[d];
      drop.y += drop.v * dt;
      drop.x += drop.wind * dt;
      if (drop.y > h + 30 || drop.x < -30) {
        drop.y = this.rng.uniform(-40, -5);
        drop.x = this.rng.uniform(0, w);
      }
      for (let k = 0; k < m; k++) {
        const tt = k / (m - 1);
        const px = Math.round(drop.x + drop.wind * 0.1 * tt);
        const py = Math.round(drop.y - drop.len * tt);
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const fade = Math.sqrt(1 - tt);
        const contrib = drop.a * fade;
        const base = (py * w + px) * 3;
        overlay[base] += contrib * this.color[0];
        overlay[base + 1] += contrib * this.color[1];
        overlay[base + 2] += contrib * this.color[2];
      }
    }
    const out = cloneImage(frame);
    for (let i = 0; i < out.data.length; i++) out.data[i] = Math.max(0, Math.min(1, frame.data[i] + overlay[i]));
    return out;
  }
  at(frame: ImageBuf, t: number): ImageBuf {
    return this.step(frame, t <= 0 ? 1 / 14 : 0);                            
  }
}
export function neonFlickerField(
  img: ImageBuf,
  seed = 1,
  amp = 0.3,
  lumPercentile = 88
): FrameEffect {
  const { h, w, c } = img;
  const lum = new Float64Array(h * w);
  for (let p = 0; p < h * w; p++) {
    let mx = 0;
    for (let ch = 0; ch < c; ch++) mx = Math.max(mx, img.data[p * c + ch]);
    lum[p] = mx;
  }
  const sorted = Float64Array.from(lum).sort();
  const thr = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * lumPercentile / 100))];
  const core = new Float64Array(h * w);
  for (let p = 0; p < h * w; p++) core[p] = lum[p] >= thr ? 1 : 0;
  const soft = softMask(core, h, w, 8);
  const phase = smoothNoise(h, w, seed, 30);
  const modBase = new Float64Array(h * w);
  for (let p = 0; p < h * w; p++) modBase[p] = 1 - amp * soft[p];
  return (frame: ImageBuf, t: number): ImageBuf => {
    const out = cloneImage(frame);
    for (let p = 0; p < h * w; p++) {
      const s = 0.55 + 0.45 * Math.sin(2 * Math.PI * t + 2 * Math.PI * phase[p]);
      const mod = modBase[p] + amp * soft[p] * s;
      for (let ch = 0; ch < frame.c; ch++) {
        out.data[p * frame.c + ch] = frame.data[p * frame.c + ch] * mod;
      }
    }
    return out;
  };
}
export function wetReflection(
  horizonRatio = 0.68,
  strength = 0.28,
  waveAmp = 2.5,
  speed = 2.2
): FrameEffect {
  return (frame: ImageBuf, t: number): ImageBuf => {
    const { h, w, c } = frame;
    const hy = Math.floor(h * horizonRatio);
    const below = h - hy;
    const out = cloneImage(frame);
    for (let r = 0; r < below; r++) {
      const dy = Math.round(waveAmp * Math.sin(r * 0.35 + 2 * Math.PI * speed * t));
      for (let x = 0; x < w; x++) {
        const sx = Math.max(0, Math.min(w - 1, x - dy));
        const srcY = hy - 1 - r;
        if (srcY < 0) continue;
        for (let ch = 0; ch < c; ch++) {
          const dst = (hy + r) * w * c + x * c + ch;
          const src = srcY * w * c + sx * c + ch;
          out.data[dst] = frame.data[dst] * (1 - strength) + frame.data[src] * strength;
        }
      }
    }
    return out;
  };
}
export function driftingFog(
  h: number,
  w: number,
  seed = 3,
  alpha = 0.1,
  drift = 6,
  steps = 40
): FrameEffect {
  const n1 = smoothNoise(h, w, seed, steps);
  const n2 = smoothNoise(h, w, seed + 7, steps);
  const tint = [0.62, 0.66, 0.78];
  return (frame: ImageBuf, t: number): ImageBuf => {
    const s1 = Math.round(drift * t) % w;
    const s2 = Math.round(drift * 1.7 * t + 5) % w;
    const out = cloneImage(frame);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const f1 = n1[y * w + ((x - s1 + w) % w)];
        const f2 = n2[y * w + ((x - s2 + w) % w)];
        const fog = 0.6 * f1 + 0.4 * f2;
        const p = (y * w + x) * frame.c;
        for (let ch = 0; ch < frame.c; ch++) {
          out.data[p + ch] = frame.data[p + ch] * (1 - alpha * fog) + alpha * fog * tint[ch];
        }
      }
    }
    return out;
  };
}
export function cameraDrift(
  h: number,
  w: number,
  margin = 8,
  spanPx = 4,
  period = 8
): FrameEffect {
  const H = h - 2 * margin;
  const W = w - 2 * margin;
  return (frame: ImageBuf, t: number): ImageBuf => {
    const dx = Math.round(spanPx * Math.sin(2 * Math.PI * t / period));
    const dy = Math.round(spanPx * 0.5 * Math.cos(2 * Math.PI * t / period));
    const x0 = margin + Math.max(-spanPx, Math.min(spanPx, dx));
    const y0 = margin + Math.max(-spanPx, Math.min(spanPx, dy));
    const out = imageBufSize(H, W, frame.c);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const src = ((y0 + y) * w + (x0 + x)) * frame.c;
        const dst = (y * W + x) * frame.c;
        for (let ch = 0; ch < frame.c; ch++) out.data[dst + ch] = frame.data[src + ch];
      }
    }
    return out;
  };
}
function imageBufSize(h: number, w: number, c: number): ImageBuf {
  return { data: new Float64Array(h * w * c), h, w, c };
}
