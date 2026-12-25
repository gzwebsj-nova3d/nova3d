import { rasterizeSpec, encodePNG } from '../packages/neural3d/dist/esm/index.js';
import fs from 'node:fs';
import path from 'node:path';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const N_TRAIN = +arg('train', 1200), N_VAL = +arg('val', 100);
const SIZE = +arg('size', 448);
const OUT = arg('out', 'D:/ft-data');
const SEED = +arg('seed', 20261212);
const ONLY = arg('only', '');
const BG_GRAY = 0.85;                      
const USER_PROMPT = '识别图片中的物体，输出 nova3d ShapeSpec JSON：{"parts":[{"type":"box|sphere|icosphere|capsule|cylinder|cone|pyramid|wedge|torus|ribbon","position":[x,y,z],"scale":[x,y,z],"color":[r,g,b]}]}，1~3个部件，数值保留2位小数，只输出JSON。';
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r2 = (v) => { const s = (Math.round(v * 100) / 100).toFixed(2); return s === '-0.00' ? '0.00' : s; };
const rr = (rand, a, b) => a + rand() * (b - a);
const TYPE_W = [
  ['box', 13], ['sphere', 13], ['cylinder', 12], ['capsule', 12], ['cone', 10],
  ['icosphere', 8], ['pyramid', 8], ['wedge', 8], ['torus', 9], ['ribbon', 7],
];
function pickType(rand) {
  let tot = 0; for (const [, w] of TYPE_W) tot += w;
  let x = rand() * tot;
  for (const [t, w] of TYPE_W) { if ((x -= w) < 0) return t; }
  return 'box';
}
function hsv2rgb(h, s, v) {
  const c = v * s, hp = h / 60, xx = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) [r, g, b] = [c, xx, 0]; else if (hp < 2) [r, g, b] = [xx, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, xx]; else if (hp < 4) [r, g, b] = [0, xx, c];
  else if (hp < 5) [r, g, b] = [xx, 0, c]; else [r, g, b] = [c, 0, xx];
  const m = v - c; return [r + m, g + m, b + m];
}
function partColor(rand) {
  const gray = rand() < 0.18;
  return hsv2rgb(rr(rand, 0, 360), gray ? rr(rand, 0, 0.06) : rr(rand, 0.15, 1), rr(rand, 0.25, 0.95));
}
function partScale(rand, type) {
  const s = rr(rand, 0.38, 0.92);
  let sc;
  if (type === 'capsule' || type === 'cylinder' || type === 'cone' || type === 'pyramid')
    sc = [s * rr(rand, 0.45, 0.7), s * rr(rand, 0.95, 1.55), s * rr(rand, 0.45, 0.7)];
  else if (type === 'box' || type === 'wedge')
    sc = [s * rr(rand, 0.8, 1.25), s * rr(rand, 0.8, 1.25), s * rr(rand, 0.8, 1.25)];
  else if (type === 'ribbon')
    sc = [s * rr(rand, 0.8, 1.3), s * rr(rand, 0.45, 0.9), s * rr(rand, 0.5, 1.0)];
  else sc = [s * rr(rand, 0.9, 1.1), s * rr(rand, 0.9, 1.1), s * rr(rand, 0.9, 1.1)];                          
  return sc.map(v => Math.max(0.15, v));
}
function sampleSpec(rand) {
  const roll = rand();
  const n = roll < 0.25 ? 1 : roll < 0.7 ? 2 : 3;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const type = pickType(rand);
    const scale = partScale(rand, type);
    const color = partColor(rand);
    parts.push({ type, scale, color, pos: null });
  }
  const free = rand() < 0.4;
  const jr = (amp) => rr(rand, -amp, amp);
  if (!free) {
    if (n === 1) parts[0].pos = [jr(0.45), jr(0.4), jr(0.45)];
    else if (n === 2) {
      const sep = 0.72 + rand() * 0.5;
      parts[0].pos = [-sep + jr(0.22), jr(0.3), jr(0.35)];
      parts[1].pos = [sep + jr(0.22), jr(0.3), jr(0.35)];
    } else {
      const lay = [[-1.0, 0.45], [1.0, 0.32], [0, -0.85]];
      parts.forEach((p, i) => { p.pos = [lay[i][0] + jr(0.3), lay[i][1] + jr(0.28), jr(0.4)]; });
    }
  } else {
    const rad = (p) => 0.5 * Math.max(...p.scale) + 0.18;
    for (const p of parts) {
      let ok = false;
      for (let t = 0; t < 60; t++) {
        const pos = [rr(rand, -1.45, 1.45), rr(rand, -1.05, 1.05), rr(rand, -0.9, 0.9)];
        ok = parts.every(q => q === p || !q.pos ||
          Math.hypot(pos[0] - q.pos[0], pos[1] - q.pos[1]) >= 0.6 * (rad(p) + rad(q)));
        if (ok) { p.pos = pos; break; }
      }
      if (!ok) p.pos = [rr(rand, -0.8, 0.8), rr(rand, -0.8, 0.8), rr(rand, -0.6, 0.6)];      
    }
  }
  for (const p of parts) {
    const ext = 0.5 * Math.max(...p.scale);
    p.pos[0] = Math.max(-2.0, Math.min(2.0, p.pos[0]));
    p.pos[1] = Math.max(-1.45, Math.min(1.45, p.pos[1]));
    if (Math.abs(p.pos[0]) + ext > 2.05) p.pos[0] = Math.sign(p.pos[0] || 1) * (2.05 - ext);
  }
  parts.sort((a, b) => a.pos[0] - b.pos[0] || b.pos[1] - a.pos[1]);
  return parts.map(p => ({
    type: p.type,
    position: p.pos.map(v => Math.round(v * 100) / 100),
    scale: p.scale.map(v => Math.round(v * 100) / 100),
    color: p.color.map(v => Math.round(v * 100) / 100),
  }));
}
const targetJson = (parts) => '{"parts":[' + parts.map(p =>
  `{"type":"${p.type}","position":[${p.position.map(r2).join(',')}],"scale":[${p.scale.map(r2).join(',')}],"color":[${p.color.map(r2).join(',')}]}`
).join(',') + ']}';
function makeBg(rand, size) {
  const kind = rand();
  const rgb = new Float64Array(size * size * 3);
  const setAll = (fn) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const [r, g, b] = fn(x / (size - 1), y / (size - 1)); const i = (y * size + x) * 3; rgb[i] = r; rgb[i + 1] = g; rgb[i + 2] = b; } };
  if (kind < 0.35) { const c = hsv2rgb(rr(rand, 0, 360), rr(rand, 0, 0.3), rr(rand, 0.55, 0.92)); setAll(() => c); }
  else if (kind < 0.68) {
    const c1 = hsv2rgb(rr(rand, 0, 360), rr(rand, 0.05, 0.4), rr(rand, 0.45, 0.85));
    const c2 = hsv2rgb(rr(rand, 0, 360), rr(rand, 0.05, 0.4), rr(rand, 0.45, 0.9));
    const vert = rand() < 0.7;
    setAll((u, v) => { const t = vert ? v : u; return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t]; });
  } else if (kind < 0.85) {
    const c = hsv2rgb(rr(rand, 0, 360), rr(rand, 0, 0.3), rr(rand, 0.5, 0.85));
    setAll((u, v) => { const d = 1 - 0.35 * Math.hypot(u - 0.5, v - 0.5) / 0.71; return [c[0] * d, c[1] * d, c[2] * d]; });
  } else {
    const G = 6, grid = [];
    for (let i = 0; i < (G + 1) * (G + 1); i++) grid.push(rand());
    const at = (gx, gy) => grid[Math.min(G, gy) * (G + 1) + Math.min(G, gx)];
    const base = hsv2rgb(rr(rand, 0, 360), rr(rand, 0, 0.3), rr(rand, 0.5, 0.9));
    setAll((u, v) => {
      const gx = u * G, gy = v * G, x0 = Math.floor(gx), y0 = Math.floor(gy);
      const fx = gx - x0, fy = gy - y0;
      const n = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
      const k = 1 + 0.16 * (n - 0.5);
      return [base[0] * k, base[1] * k, base[2] * k];
    });
  }
  return rgb;
}
function boxBlur(src, size) {
  const out = new Float64Array(src.length);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    for (let c = 0; c < 3; c++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        s += src[(yy * size + xx) * 3 + c]; n++;
      }
      out[(y * size + x) * 3 + c] = s / n;
    }
  }
  return out;
}
function augment(rand, fg, mask, size) {
  const bg = makeBg(rand, size);
  const img = new Float64Array(size * size * 3);
  for (let i = 0; i < size * size; i++) {
    const m = mask[i * 3] !== BG_GRAY || mask[i * 3 + 1] !== BG_GRAY || mask[i * 3 + 2] !== BG_GRAY;
    for (let c = 0; c < 3; c++) img[i * 3 + c] = m ? fg[i * 3 + c] : bg[i * 3 + c];
  }
  const a = rr(rand, -0.16, 0.16), b = rr(rand, -0.16, 0.16);
  const expo = rr(rand, 0.82, 1.12);
  const tr = rr(rand, 0.94, 1.06), tb = rr(rand, 0.94, 1.06);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const f = expo * (1 + a * (x / (size - 1) * 2 - 1) + b * (y / (size - 1) * 2 - 1));
    const i = (y * size + x) * 3;
    img[i] *= f * tr; img[i + 1] *= f; img[i + 2] *= f * tb;
  }
  if (rand() < 0.15) { const bl = boxBlur(img, size); img.set(bl); }
  const noisy = rand() < 0.45;
  const sigma = noisy ? rr(rand, 1.5, 9) / 255 : 0;
  const rgba = new Uint8Array(size * size * 4);
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = rand(); while (v === 0) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  for (let p = 0; p < size * size; p++) {
    for (let c = 0; c < 3; c++) {
      const val = Math.max(0, Math.min(1, img[p * 3 + c] + (sigma ? gauss() * sigma : 0)));
      rgba[p * 4 + c] = Math.round(val * 255);
    }
    rgba[p * 4 + 3] = 255;
  }
  return rgba;
}
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'train'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'val'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'preview'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'prompt.txt'), USER_PROMPT, 'utf8');
function run(split, count) {
  const metaPath = path.join(OUT, split, 'meta.jsonl');
  const done = new Set();
  if (fs.existsSync(metaPath)) {
    for (const line of fs.readFileSync(metaPath, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try { done.add(JSON.parse(line).file); } catch {             }
    }
  }
  const meta = fs.createWriteStream(metaPath, { flags: 'a' });
  let made = 0, skipped = 0;
  const t0 = Date.now();
  for (let i = 0; i < count; i++) {
    const file = `${split}_${String(i).padStart(5, '0')}.png`;
    const rand = mulberry32((SEED * 2654435761 + i * 97531 + (split === 'train' ? 0 : 777)) | 0);
    const parts = sampleSpec(rand);
    const pngPath = path.join(OUT, split, file);
    if (!fs.existsSync(pngPath)) {
      const spec = { parts: parts.map(p => ({ ...p, presence: 1 })) };
      const fg = rasterizeSpec(spec, SIZE);
      const maskSpec = { parts: parts.map(p => ({ ...p, color: [0.003, 0.997, 0.003], presence: 1 })) };
      const mask = rasterizeSpec(maskSpec, SIZE);
      const rgba = augment(rand, fg, mask, SIZE);
      fs.writeFileSync(pngPath, Buffer.from(encodePNG(SIZE, SIZE, rgba)));
    } else skipped++;
    meta.write(JSON.stringify({ file, n: parts.length, target: targetJson(parts) }) + '\n');
    made++;
    if (i % 50 === 49 || i === count - 1) {
      console.log(`[${split}] ${made}/${count} (skip ${skipped}) ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
  meta.end();
}
function preview() {
  for (let i = 0; i < 12; i++) {
    const rand = mulberry32((SEED * 7 + i * 131) | 0);
    const parts = sampleSpec(rand);
    const spec = { parts: parts.map(p => ({ ...p, presence: 1 })) };
    const fg = rasterizeSpec(spec, 224);
    const mask = rasterizeSpec({ parts: parts.map(p => ({ ...p, color: [0.003, 0.997, 0.003], presence: 1 })) }, 224);
    const rgba = augment(rand, fg, mask, 224);
    fs.writeFileSync(path.join(OUT, 'preview', `prev_${String(i).padStart(2, '0')}.png`), Buffer.from(encodePNG(224, 224, rgba)));
  }
  console.log('preview done');
}
if (ONLY !== 'val') run('train', N_TRAIN);
if (ONLY !== 'train') run('val', N_VAL);
if (arg('preview', '1') !== '0') preview();
console.log('ALL DONE', OUT);
