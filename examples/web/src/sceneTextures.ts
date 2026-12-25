import type { GeneratedSceneObject } from '@nova3d/xiaomo';
interface BackendTexture {
  fromData(
    data: Uint8Array | Uint8ClampedArray,
    width: number,
    height: number,
    options?: { wrap?: 'repeat' | 'clamp' | 'mirror'; filter?: 'linear' | 'nearest' | 'mipmap' }
  ): unknown;
}
export interface SceneTextureRenderer {
  createTexture(): BackendTexture;
}
export type SceneTextureKind = 'wood' | 'marble' | 'fabric' | 'brushed' | 'foliage' | 'ground';
const TEX_SIZE = 256;
function hash2(ix: number, iy: number, seed: number): number {
  let h = ((ix | 0) * 374761393 + (iy | 0) * 668265263 + seed * 2246822519) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = (h * 1274126177) | 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967295;
}
function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}
function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}
function tileableNoise(x: number, y: number, period: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const wrap = (n: number, p: number): number => ((n % p) + p) % p;
  const a = hash2(wrap(ix, period), wrap(iy, period), seed);
  const b = hash2(wrap(ix + 1, period), wrap(iy, period), seed);
  const c = hash2(wrap(ix, period), wrap(iy + 1, period), seed);
  const d = hash2(wrap(ix + 1, period), wrap(iy + 1, period), seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function tileableFbm(x: number, y: number, period: number, seed: number, octaves: number): number {
  let value = 0;
  let amplitude = 0.5;
  let total = 0;
  let scale = 1;
  for (let octave = 0; octave < octaves; octave++) {
    value += tileableNoise(x * scale, y * scale, period * scale, seed + octave * 131) * amplitude;
    total += amplitude;
    scale *= 2;
    amplitude *= 0.5;
  }
  return value / total;
}
function buildWood(u: number, v: number): number {
  const warp = tileableFbm(u * 3, v * 1.5, 3, 17, 3);
  const stripe = 0.5 + 0.5 * Math.sin((v * 6 + warp * 0.9) * Math.PI * 2);
  const grain = tileableFbm(u * 4, v * 44, 8, 53, 3);
  let value = 0.88 + (stripe - 0.5) * 0.15 + (grain - 0.5) * 0.13;
  const d = (v * 2) % 1;
  const seam = clamp01(Math.min(d, 1 - d) / 0.014);
  value *= 0.74 + 0.26 * seam;
  return value;
}
function buildMarble(u: number, v: number): number {
  const turb = tileableFbm(u * 4, v * 4, 4, 91, 5);
  const vein = Math.pow(Math.abs(Math.sin((u * 1.6 + turb * 2.4) * Math.PI * 2)), 0.55);
  const mottle = tileableFbm(u * 9, v * 9, 8, 37, 3);
  let value = 0.96 - (1 - vein) * 0.24 + (mottle - 0.5) * 0.09;
  return value;
}
function buildFabric(u: number, v: number): number {
  const cellU = Math.floor(u * 12);
  const cellV = Math.floor(v * 12);
  const thread = (cellU + cellV) % 2 === 0
    ? Math.sin(((u * 12 - cellU) * 0.85 + cellV) * Math.PI * 2)
    : Math.sin(((v * 12 - cellV) * 0.85 + cellU) * Math.PI * 2);
  const fuzz = tileableFbm(u * 34, v * 34, 16, 77, 2);
  return 0.92 + thread * 0.07 + (fuzz - 0.5) * 0.1;
}
function buildBrushed(u: number, v: number): number {
  const streak = tileableFbm(u * 56, v * 2.4, 16, 29, 3);
  const blotch = tileableFbm(u * 5, v * 5, 4, 61, 2);
  return 0.95 + (streak - 0.5) * 0.13 + (blotch - 0.5) * 0.05;
}
function buildFoliage(u: number, v: number): number {
  const patch = tileableFbm(u * 6, v * 6, 6, 43, 4);
  const px = Math.floor(u * TEX_SIZE);
  const py = Math.floor(v * TEX_SIZE);
  const speck = hash2(px, py, 7);
  let value = 0.9 + (patch - 0.5) * 0.34;
  if (speck < 0.09) value -= 0.26;
  if (speck > 0.965) value += 0.1;
  return value;
}
function buildGround(u: number, v: number): number {
  const mottle = tileableFbm(u * 7, v * 7, 7, 67, 4);
  const px = Math.floor(u * TEX_SIZE);
  const py = Math.floor(v * TEX_SIZE);
  const speck = hash2(px, py, 23);
  let value = 0.96 + (mottle - 0.5) * 0.11;
  if (speck < 0.04) value -= 0.12;
  if (speck > 0.98) value += 0.06;
  return value;
}
const BUILDERS: Record<SceneTextureKind, (u: number, v: number) => number> = {
  wood: buildWood,
  marble: buildMarble,
  fabric: buildFabric,
  brushed: buildBrushed,
  foliage: buildFoliage,
  ground: buildGround
};
function buildTextureData(kind: SceneTextureKind): Uint8Array {
  const data = new Uint8Array(TEX_SIZE * TEX_SIZE * 4);
  const builder = BUILDERS[kind];
  let index = 0;
  for (let py = 0; py < TEX_SIZE; py++) {
    for (let px = 0; px < TEX_SIZE; px++) {
      const value = clamp01(builder((px + 0.5) / TEX_SIZE, (py + 0.5) / TEX_SIZE));
      const byte = Math.round(value * 255);
      data[index] = byte;
      data[index + 1] = byte;
      data[index + 2] = byte;
      data[index + 3] = 255;
      index += 4;
    }
  }
  return data;
}
const textureCache = new Map<SceneTextureKind, BackendTexture>();
export function getSceneTexture(renderer: SceneTextureRenderer, kind: SceneTextureKind): unknown {
  let texture = textureCache.get(kind);
  if (!texture) {
    texture = renderer.createTexture().fromData(buildTextureData(kind), TEX_SIZE, TEX_SIZE, {
      wrap: 'repeat',
      filter: 'mipmap'
    }) as BackendTexture;
    textureCache.set(kind, texture);
  }
  return texture;
}
function colorToHsl(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  const r = ((value >> 16) & 255) / 255;
  const g = ((value >> 8) & 255) / 255;
  const b = (value & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const range = max - min;
  const s = l > 0.5 ? range / (2 - max - min) : range / (max + min);
  let h: number;
  if (max === r) h = ((g - b) / range + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / range + 2) * 60;
  else h = ((r - g) / range + 4) * 60;
  return [h, s, l];
}
export function classifySceneMaterial(object: GeneratedSceneObject): SceneTextureKind | null {
  if (object.emissive !== '#000000') return null;
  if (object.metallic >= 0.55) return 'brushed';
  const [h, s, l] = colorToHsl(object.color);
  if (h >= 10 && h <= 48 && s >= 0.2 && l <= 0.68) return 'wood';
  if (h >= 70 && h <= 170 && s >= 0.25) return 'foliage';
  if (object.roughness >= 0.78) return 'fabric';
  if (object.roughness <= 0.45 && s <= 0.24 && l >= 0.55) return 'marble';
  return null;
}
export function sceneTextureTiling(kind: SceneTextureKind, scale: [number, number, number]): number {
  const extent = Math.max(scale[0], scale[2]);
  const metersPerTile = kind === 'wood' ? 1.4 : kind === 'marble' ? 1.6 : kind === 'fabric' ? 0.7 : kind === 'ground' ? 3.5 : 1.1;
  return Math.min(8, Math.max(1, Math.round(extent / metersPerTile)));
}
