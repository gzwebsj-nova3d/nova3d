import { SHAPE_TYPES, type ShapeSpec, type ShapePart, encodeShapeSpec, type ShapeType } from '../models/shapeSpec';
import { keywordColor, keywordShapeType } from './text';
import { generatePrimitive, transformMesh, type MeshData } from '../geometry/primitives';
export interface TextSample { text: string; spec: ShapeSpec; code: Float64Array; }
export interface ImageSample { rgb: Float64Array; spec: ShapeSpec; code: Float64Array; }
const COLORS: Array<{ words: string[]; rgb: [number, number, number] }> = [
  { words: ['红色', '红', 'red'], rgb: [0.9, 0.15, 0.12] },
  { words: ['蓝色', '蓝', 'blue'], rgb: [0.12, 0.4, 0.92] },
  { words: ['绿色', '绿', 'green'], rgb: [0.15, 0.78, 0.3] },
  { words: ['黄色', '黄', 'yellow'], rgb: [0.95, 0.85, 0.12] },
  { words: ['黑色', '黑', 'black'], rgb: [0.08, 0.08, 0.1] },
  { words: ['白色', '白', 'white'], rgb: [0.95, 0.95, 0.95] },
  { words: ['紫色', '紫', 'purple'], rgb: [0.6, 0.25, 0.85] },
  { words: ['橙色', '橙', 'orange'], rgb: [0.98, 0.55, 0.1] },
];
const SHAPE_WORDS: Record<ShapeType, string[]> = {
  box: ['立方体', '方块', 'box', 'cube'],
  sphere: ['球体', '球', 'sphere', 'ball'],
  icosphere: ['二十面体', 'icosphere'],
  capsule: ['胶囊', 'capsule'],
  cylinder: ['圆柱体', '圆柱', 'cylinder'],
  cone: ['圆锥', 'cone'],
  pyramid: ['金字塔', 'pyramid'],
  wedge: ['楔形', 'wedge'],
  torus: ['圆环', '环', 'torus', 'ring'],
  ribbon: ['飘带', '带', 'ribbon'],
};
const SIZE_WORDS: Array<{ words: string[]; scale: [number, number, number] }> = [
  { words: ['大的', '巨大', 'big', 'large'], scale: [2.2, 2.2, 2.2] },
  { words: ['小的', '迷你', '小', 'small'], scale: [0.6, 0.6, 0.6] },
  { words: ['修长的', '高', 'tall'], scale: [0.8, 2.4, 0.8] },
  { words: ['宽的', '宽', 'wide'], scale: [2.4, 0.8, 1.2] },
  { words: ['', '一个', '一只', 'a', 'the'], scale: [1.2, 1.2, 1.2] },
];
function norm3(v: [number, number, number]): [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function makeRng(seed: number): () => number {
  let s = seed | 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1_000_000) / 1_000_000; };
}
export function generateTextDataset(count = 480, seed = 0x7e): TextSample[] {
  const rand = makeRng(seed);
  const out: TextSample[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < count && guard++ < count * 20) {
    const type = SHAPE_TYPES[Math.floor(rand() * SHAPE_TYPES.length)];
    const color = COLORS[Math.floor(rand() * COLORS.length)];
    const size = SIZE_WORDS[Math.floor(rand() * SIZE_WORDS.length)];
    const shapeWord = SHAPE_WORDS[type][Math.floor(rand() * SHAPE_WORDS[type].length)];
    const colorWord = color.words[Math.floor(rand() * color.words.length)];
    const sizeWord = size.words[Math.floor(rand() * size.words.length)];
    const chinese = rand() > 0.45;
    const text = chinese
      ? `${sizeWord}${colorWord}${shapeWord}`
      : `a ${colorWord} ${sizeWord} ${shapeWord}`.replace(/\s+/g, ' ').trim();
    if (seen.has(text)) continue;
    seen.add(text);
    const parsedType = keywordShapeType(text) ?? type;
    const parsedColor = keywordColor(text) ?? color.rgb;
    const parsedScale = size.scale;
    const part: ShapePart = {
      type: parsedType,
      position: [0, 0, 0],
      scale: parsedScale,
      color: parsedColor,
      presence: 1,
    };
    const spec: ShapeSpec = { parts: [part], source: 'text' };
    out.push({ text, spec, code: encodeShapeSpec(spec) });
  }
  return out;
}
const HARD_SHAPE_WORDS: Array<{ type: ShapeType; zh: string; en: string }> = [
  { type: 'box', zh: '方块', en: 'box' },
  { type: 'sphere', zh: '球', en: 'ball' },
  { type: 'icosphere', zh: '二十面体', en: 'icosphere' },
  { type: 'capsule', zh: '胶囊', en: 'capsule' },
  { type: 'cylinder', zh: '圆柱', en: 'cylinder' },
  { type: 'cone', zh: '圆锥', en: 'cone' },
  { type: 'pyramid', zh: '金字塔', en: 'pyramid' },
  { type: 'wedge', zh: '楔形', en: 'wedge' },
  { type: 'torus', zh: '环', en: 'ring' },
  { type: 'ribbon', zh: '带', en: 'ribbon' },
];
const HARD_COLOR_WORDS: Array<{ zh: string; en: string; rgb: [number, number, number] }> = [
  { zh: '红', en: 'red', rgb: [0.9, 0.15, 0.12] },
  { zh: '蓝', en: 'blue', rgb: [0.12, 0.4, 0.92] },
  { zh: '绿', en: 'green', rgb: [0.15, 0.78, 0.3] },
  { zh: '黄', en: 'yellow', rgb: [0.95, 0.85, 0.12] },
  { zh: '黑', en: 'black', rgb: [0.08, 0.08, 0.1] },
  { zh: '白', en: 'white', rgb: [0.95, 0.95, 0.95] },
  { zh: '紫', en: 'purple', rgb: [0.6, 0.25, 0.85] },
  { zh: '橙', en: 'orange', rgb: [0.98, 0.55, 0.1] },
];
const HARD_SLOTS: Array<[number, number, number]> = [[-1.2, 0, 0], [1.2, 0, 0], [0, 1.2, 0]];
export function generateHardTextDataset(count = 1536, seed = 0x51a7): TextSample[] {
  const rand = makeRng(seed);
  const out: TextSample[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const roll = rand();
    const n = roll < 0.35 ? 1 : roll < 0.7 ? 2 : 3;
    const shapePool = [...HARD_SHAPE_WORDS];
    const colorPool = [...HARD_COLOR_WORDS];
    const parts: ShapePart[] = [];
    let text = '';
    const english = rand() > 0.5;
    for (let i = 0; i < n; i++) {
      const si = Math.floor(rand() * shapePool.length);
      const ci = Math.floor(rand() * colorPool.length);
      const shape = shapePool.splice(si, 1)[0];
      const color = colorPool.splice(ci, 1)[0];
      text += english ? `${color.en} ${shape.en} ` : `${color.zh}${shape.zh}`;
      parts.push({
        type: shape.type,
        position: [...HARD_SLOTS[i]] as [number, number, number],
        scale: [1.2, 1.2, 1.2],
        color: color.rgb,
        presence: 1,
      });
    }
    text = text.trim();
    if (seen.has(text)) continue;
    seen.add(text);
    const spec: ShapeSpec = { parts, source: 'text' };
    out.push({ text, spec, code: encodeShapeSpec(spec) });
  }
  return out;
}
export function rasterizeSpec(spec: ShapeSpec, size = 64): Float64Array {
  const rgb = new Float64Array(size * size * 3);
  for (let i = 0; i < rgb.length; i += 3) { rgb[i] = 0.85; rgb[i + 1] = 0.85; rgb[i + 2] = 0.85; }
  const zbuf = new Float64Array(size * size).fill(-Infinity);
  for (const part of spec.parts) {
    const mesh: MeshData = transformMesh(generatePrimitive(part.type, part.color), part.position, part.scale);
    const span = 4.2;
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const i0 = mesh.indices[t], i1 = mesh.indices[t + 1], i2 = mesh.indices[t + 2];
      const p: Array<[number, number, number, number, number, number, number, number, number]> = [];
      for (const vi of [i0, i1, i2]) {
        const x = mesh.positions[vi * 3], y = mesh.positions[vi * 3 + 1], z = mesh.positions[vi * 3 + 2];
        const sx = (x / span + 0.5) * size;
        const sy = (0.5 - y / span) * size;
        p.push([
          sx, sy, z,
          mesh.colors[vi * 3], mesh.colors[vi * 3 + 1], mesh.colors[vi * 3 + 2],
          mesh.normals[vi * 3], mesh.normals[vi * 3 + 1], mesh.normals[vi * 3 + 2],
        ]);
      }
      const minX = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0])));
      const maxX = Math.min(size - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0])));
      const minY = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1])));
      const maxY = Math.min(size - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1])));
      const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]);
      if (Math.abs(area) < 1e-9) continue;
      for (let py = minY; py <= maxY; py++) for (let px = minX; px <= maxX; px++) {
        const cx = px + 0.5, cy = py + 0.5;
        const w0 = ((p[1][0] - cx) * (p[2][1] - cy) - (p[1][1] - cy) * (p[2][0] - cx)) / area;
        const w1 = ((p[2][0] - cx) * (p[0][1] - cy) - (p[2][1] - cy) * (p[0][0] - cx)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;
        const z = w0 * p[0][2] + w1 * p[1][2] + w2 * p[2][2];
        const di = py * size + px;
        if (z <= zbuf[di]) continue;
        zbuf[di] = z;
        let nx = w0 * p[0][6] + w1 * p[1][6] + w2 * p[2][6];
        let ny = w0 * p[0][7] + w1 * p[1][7] + w2 * p[2][7];
        let nz = w0 * p[0][8] + w1 * p[1][8] + w2 * p[2][8];
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        const L = norm3([0.45, 0.8, 0.55]);
        const diffuse = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
        const shade = 0.22 + 0.78 * diffuse;
        rgb[di * 3] = Math.min(1, (w0 * p[0][3] + w1 * p[1][3] + w2 * p[2][3]) * shade);
        rgb[di * 3 + 1] = Math.min(1, (w0 * p[0][4] + w1 * p[1][4] + w2 * p[2][4]) * shade);
        rgb[di * 3 + 2] = Math.min(1, (w0 * p[0][5] + w1 * p[1][5] + w2 * p[2][5]) * shade);
      }
    }
  }
  return rgb;
}
export function generateImageDataset(count = 480, seed = 0x9c): ImageSample[] {
  const rand = makeRng(seed);
  const out: ImageSample[] = [];
  for (let i = 0; i < count; i++) {
    const type = SHAPE_TYPES[Math.floor(rand() * SHAPE_TYPES.length)];
    const color = COLORS[Math.floor(rand() * COLORS.length)];
    const size = SIZE_WORDS[Math.floor(rand() * SIZE_WORDS.length)];
    const part: ShapePart = {
      type,
      position: [0, 0, 0],
      scale: size.scale,
      color: color.rgb,
      presence: 1,
    };
    const spec: ShapeSpec = { parts: [part], source: 'image' };
    out.push({ rgb: rasterizeSpec(spec, 64), spec, code: encodeShapeSpec(spec) });
  }
  return out;
}
