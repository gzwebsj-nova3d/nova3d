import type { Vec3Tuple } from '../model/types';
export type EasingName = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'step' | 'sine';
export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
export function secToFrames(seconds: number, fps: number): number {
  return Math.max(0, Math.round(seconds * Math.max(1, fps)));
}
export function framesToSec(frames: number, fps: number): number {
  return frames / Math.max(1, fps);
}
export function easing(name: EasingName | string | undefined, t: number): number {
  const x = clamp(t, 0, 1);
  switch (name) {
    case 'easeIn': return x * x;
    case 'easeOut': return 1 - (1 - x) * (1 - x);
    case 'easeInOut': return x * x * (3 - 2 * x);
    case 'step': return x >= 1 ? 1 : 0;
    case 'sine': return 0.5 - Math.cos(Math.PI * x) * 0.5;
    default: return x;
  }
}
export function mixVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
export function mixAngle(a: number, b: number, t: number): number {
  let delta = ((b - a + 180) % 360 + 360) % 360 - 180;
  return a + delta * t;
}
export function hash01(seed: number): number {
  let value = seed | 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value ^= value >>> 16;
  return (value >>> 0) / 4294967296;
}
export function stableHash(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
export function colorToRgb(color: string): [number, number, number] {
  const clean = color.replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((char) => char + char).join('')
    : clean;
  const value = Number.parseInt(full, 16);
  if (!Number.isFinite(value) || full.length !== 6) return [255, 255, 255];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}
