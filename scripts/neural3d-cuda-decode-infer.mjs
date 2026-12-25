import { readFileSync, writeFileSync } from 'node:fs';
import {
  decodeShapeCode, keywordColor, keywordScale, SHAPE_TYPES, specToGLB
} from '../packages/neural3d/dist/esm/index.js';
const OUT = 'output/neural3d/cuda_infer_out.bin';
const META = 'output/neural3d/cuda_infer_meta.json';
const raw = readFileSync(OUT);
if (raw.readInt32LE(0) !== 0x4E335434) throw new Error('GPU 输出 magic 错误');
if (raw.length < 4 + 60 * 4) throw new Error('GPU 输出长度不足');
const code = Float32Array.from({ length: 60 }, (_, i) => raw.readFloatLE(4 + i * 4));
const meta = JSON.parse(readFileSync(META, 'utf8'));
const color = keywordColor(meta.prompt);
const scale = keywordScale(meta.prompt);
const spec = decodeShapeCode(code);
for (const part of spec.parts) {
  if (color) part.color = color;
  part.scale = scale;
}
function fmt(s) {
  return s.parts.map((p) => `${SHAPE_TYPES[p.type] ?? p.type}[${p.color.map((v) => v.toFixed(2)).join(',')}](${p.scale.map((v) => v.toFixed(1)).join(',')})`).join(' · ');
}
const cpu = meta.cpuSpec;
const match = spec.parts.length === cpu.parts.length && spec.parts.every((p, i) =>
  p.type === cpu.parts[i].type &&
  p.color.every((v, j) => Math.abs(v - cpu.parts[i].color[j]) < 0.05) &&
  p.scale.every((v, j) => Math.abs(v - cpu.parts[i].scale[j]) < 0.05)
);
console.log(`[GPU] ${fmt(spec)}`);
console.log(`[CPU] ${fmt(cpu)}`);
console.log(match ? '[compare] GPU 与 CPU 结果一致 ✓' : '[compare] GPU 与 CPU 结果不同 ✗');
const result = { prompt: meta.prompt, tokens: meta.tokens, gpuSpec: spec, cpuSpec: cpu, match };
writeFileSync('output/neural3d/cuda_infer_result.json', JSON.stringify(result, null, 2));
const glb = specToGLB(spec, 'Neural3D-CUDA-GPU');
writeFileSync('output/neural3d/cuda_infer.glb', Buffer.from(glb.bytes));
console.log(`[export] output/neural3d/cuda_infer_result.json / cuda_infer.glb (${glb.triangles} 面)`);
process.exit(match ? 0 : 1);
