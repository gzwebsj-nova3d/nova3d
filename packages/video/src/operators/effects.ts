import type { EffectInstance } from '../model/types';
import { createRegistry, type VideoRegistry } from '../factory/registry';
import { blendPixel, cloneImage, type ImageBuffer } from './image';
import { clamp, hash01 } from './time';
export interface EffectContext {
  image: ImageBuffer;
  frame: number;
  duration: number;
  fps: number;
  intensity: number;
  params: Record<string, number | string>;
  seed: number;
}
export type EffectOperator = (context: EffectContext) => void;
export const effectOperators: VideoRegistry<EffectOperator> = createRegistry<EffectOperator>('特效算子');
function progress(ctx: EffectContext): number {
  return clamp(ctx.frame / Math.max(1, ctx.duration), 0, 1);
}
effectOperators
  .register('fadeIn', (ctx) => {
    const amount = 1 - (1 - progress(ctx)) * clamp(ctx.intensity, 0, 1);
    applyGain(ctx.image, amount);
  })
  .register('fadeOut', (ctx) => {
    const amount = 1 - progress(ctx) * clamp(ctx.intensity, 0, 1);
    applyGain(ctx.image, amount);
  })
  .register('flash', (ctx) => {
    const t = progress(ctx);
    const alpha = Math.max(0, 1 - t * 3) * clamp(ctx.intensity, 0, 1);
    applyWhite(ctx.image, alpha);
  })
  .register('vignette', (ctx) => {
    const strength = clamp(ctx.intensity, 0, 1) * (0.5 + 0.5 * progress(ctx));
    const cx = ctx.image.width * 0.5;
    const cy = ctx.image.height * 0.5;
    const max = Math.hypot(cx, cy);
    for (let y = 0; y < ctx.image.height; y++) {
      for (let x = 0; x < ctx.image.width; x++) {
        const d = Math.hypot(x - cx, y - cy) / max;
        const gain = 1 - Math.pow(clamp((d - 0.45) / 0.55, 0, 1), 1.6) * strength;
        const index = (y * ctx.image.width + x) * 4;
        ctx.image.data[index] *= gain;
        ctx.image.data[index + 1] *= gain;
        ctx.image.data[index + 2] *= gain;
      }
    }
  })
  .register('grain', (ctx) => {
    const amount = clamp(ctx.intensity, 0, 1) * 42;
    for (let y = 0; y < ctx.image.height; y++) {
      for (let x = 0; x < ctx.image.width; x++) {
        const noise = (hash01((y * ctx.image.width + x) * 7 + ctx.frame * 131 + ctx.seed) - 0.5) * amount;
        const index = (y * ctx.image.width + x) * 4;
        ctx.image.data[index] += noise;
        ctx.image.data[index + 1] += noise;
        ctx.image.data[index + 2] += noise;
      }
    }
  })
  .register('colorGrade', (ctx) => {
    const contrast = Number(ctx.params.contrast ?? 1.08);
    const saturation = Number(ctx.params.saturation ?? 1.05);
    const temperature = Number(ctx.params.temperature ?? 0);
    for (let i = 0; i < ctx.image.data.length; i += 4) {
      const r = ctx.image.data[i];
      const g = ctx.image.data[i + 1];
      const b = ctx.image.data[i + 2];
      const gray = r * 0.299 + g * 0.587 + b * 0.114;
      ctx.image.data[i] = (gray + (r - gray) * saturation) * contrast + temperature;
      ctx.image.data[i + 1] = (gray + (g - gray) * saturation) * contrast;
      ctx.image.data[i + 2] = (gray + (b - gray) * saturation) * contrast - temperature;
    }
  })
  .register('shake', (ctx) => {
    const amount = clamp(ctx.intensity, 0, 1) * 8;
    const dx = Math.round((hash01(ctx.frame * 19 + ctx.seed) - 0.5) * amount);
    const dy = Math.round((hash01(ctx.frame * 37 + ctx.seed) - 0.5) * amount);
    if (dx === 0 && dy === 0) return;
    const source = cloneImage(ctx.image);
    for (let y = 0; y < ctx.image.height; y++) {
      for (let x = 0; x < ctx.image.width; x++) {
        const sx = x - dx;
        const sy = y - dy;
        if (sx < 0 || sy < 0 || sx >= ctx.image.width || sy >= ctx.image.height) continue;
        const from = (sy * ctx.image.width + sx) * 4;
        const to = (y * ctx.image.width + x) * 4;
        ctx.image.data[to] = source.data[from];
        ctx.image.data[to + 1] = source.data[from + 1];
        ctx.image.data[to + 2] = source.data[from + 2];
      }
    }
  })
  .register('iris', (ctx) => {
    const t = progress(ctx);
    const radius = Math.hypot(ctx.image.width, ctx.image.height) * 0.55 * (0.12 + t * 0.88);
    const cx = ctx.image.width * 0.5;
    const cy = ctx.image.height * 0.5;
    for (let y = 0; y < ctx.image.height; y++) {
      for (let x = 0; x < ctx.image.width; x++) {
        if (Math.hypot(x - cx, y - cy) > radius) blendPixel(ctx.image, x, y, 0, 0, 0, clamp(ctx.intensity, 0, 1));
      }
    }
  })
  .register('blur', (ctx) => {
    const source = cloneImage(ctx.image);
    const radius = Math.max(1, Math.round(clamp(ctx.intensity, 0, 1) * 3));
    const { width, height } = ctx.image;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let r = 0, g = 0, b = 0, count = 0;
        for (let oy = -radius; oy <= radius; oy++) {
          for (let ox = -radius; ox <= radius; ox++) {
            const px = x + ox;
            const py = y + oy;
            if (px < 0 || py < 0 || px >= width || py >= height) continue;
            const index = (py * width + px) * 4;
            r += source.data[index];
            g += source.data[index + 1];
            b += source.data[index + 2];
            count++;
          }
        }
        const index = (y * width + x) * 4;
        ctx.image.data[index] = r / count;
        ctx.image.data[index + 1] = g / count;
        ctx.image.data[index + 2] = b / count;
      }
    }
  });
function applyGain(image: ImageBuffer, gain: number): void {
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] *= gain;
    image.data[i + 1] *= gain;
    image.data[i + 2] *= gain;
  }
}
function applyWhite(image: ImageBuffer, alpha: number): void {
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] += (255 - image.data[i]) * alpha;
    image.data[i + 1] += (255 - image.data[i + 1]) * alpha;
    image.data[i + 2] += (255 - image.data[i + 2]) * alpha;
  }
}
export function applyEffects(
  effects: readonly EffectInstance[],
  projectFrame: number,
  fps: number,
  image: ImageBuffer,
  seed = 1
): string[] {
  const warnings: string[] = [];
  for (const effect of effects) {
    const local = projectFrame - effect.start;
    if (local < 0 || local > effect.duration) continue;
    const operator = effectOperators.find(effect.type);
    if (!operator) {
      warnings.push(`未知特效算子: ${effect.type}`);
      continue;
    }
    operator({
      image,
      frame: local,
      duration: effect.duration,
      fps,
      intensity: effect.intensity,
      params: effect.params ?? {},
      seed: seed + effect.start
    });
  }
  return warnings;
}
