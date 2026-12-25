import { readFileSync } from 'node:fs';
import { Neural3DEngine, rasterizeSpec, encodePNG } from '../packages/neural3d/dist/esm/index.js';
const TYPES = ['box', 'sphere', 'icosphere', 'capsule', 'cylinder', 'cone', 'pyramid', 'wedge', 'torus', 'ribbon'];
const PROMPTS = ['红色的大球', 'blue cube', '黄色的圆环', '修长的蓝色圆柱', '绿色的小方块'];
function countParams(path) {
  const p = JSON.parse(readFileSync(path, 'utf8'));
  let n = 0;
  for (const v of Object.values(p.params)) n += v.shape.reduce((a, b) => a * b, 1);
  return { n, version: p.version ?? 1, arch: p.architecture ?? null };
}
function toPNG(rgb64) {
  const size = 32;
  const rgba = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sy = Math.floor(y * 64 / size), sx = Math.floor(x * 64 / size);
    const si = (sy * 64 + sx) * 3, di = (y * size + x) * 4;
    rgba[di] = Math.round(rgb64[si] * 255);
    rgba[di + 1] = Math.round(rgb64[si + 1] * 255);
    rgba[di + 2] = Math.round(rgb64[si + 2] * 255);
    rgba[di + 3] = 255;
  }
  return encodePNG(size, size, rgba);
}
const SETS = [
  { name: '旧权重 (embed32/hidden128, base16/hidden128)', text: 'packages/neural3d/weights/legacy/text.json', image: 'packages/neural3d/weights/legacy/image.json' },
  { name: '大模型 (embed64/hidden256/layers4, base20/hidden256)', text: 'packages/neural3d/weights/text-large2.json', image: 'packages/neural3d/weights/image-large.json' }
];
for (const set of SETS) {
  const tp = countParams(set.text), ip = countParams(set.image);
  console.log(`\n=== ${set.name} ===`);
  console.log(`参数量：文生3D ${tp.n.toLocaleString()}（v${tp.version}），图生3D ${ip.n.toLocaleString()}（v${ip.version}）`);
  console.log(`架构：${JSON.stringify(tp.arch?.config ?? {})} / ${JSON.stringify(ip.arch?.config ?? {})}`);
  const engine = new Neural3DEngine({ textWeights: set.text, imageWeights: set.image });
  console.log('文生3D：');
  for (const prompt of PROMPTS) {
    const spec = engine.textToSpec(prompt);
    const parts = spec.parts.map((p) => {
      const color = p.color.map((v) => v.toFixed(2)).join(',');
      return `${p.type}[${color}](${p.scale.map((v) => v.toFixed(1)).join(',')})`;
    }).join(' ');
    console.log(`  ${prompt.padEnd(12)} → ${parts || '(空)'}`);
  }
  let ok = 0;
  console.log('图生3D（10 种形状）：');
  for (const type of TYPES) {
    const spec = { parts: [{ type, position: [0, 0, 0], scale: [2.2, 2.2, 2.2], color: [0.9, 0.15, 0.12], presence: 1 }] };
    const png = toPNG(rasterizeSpec(spec, 64));
    const out = engine.imageToSpec(png).parts.map((p) => p.type).join(',');
    const hit = out === type;
    if (hit) ok++;
    console.log(`  ${type.padEnd(10)} → ${out.padEnd(22)} ${hit ? '✓' : (type === 'sphere' && out === 'icosphere' || type === 'icosphere' && out === 'sphere') ? '~视觉同类' : '✗'}`);
  }
  console.log(`图像识别准确率：${ok}/10（严格）`);
}
