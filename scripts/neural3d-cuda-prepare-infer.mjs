import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  encodeText, decodeShapeCode, keywordColor, keywordScale,
  TextTo3DModel, tensor, MAX_TOKENS, VOCAB_SIZE
} from '../packages/neural3d/dist/esm/index.js';
const PROMPT = process.env.NEURAL3D_PROMPT ?? process.argv[2] ?? '红色的大球';
const WEIGHTS = process.env.NEURAL3D_TEXT_WEIGHTS
  ?? 'packages/neural3d/weights/text.json';
const OUT = 'output/neural3d/cuda_infer.bin';
const META = 'output/neural3d/cuda_infer_meta.json';
const MAGIC = 0x4E335433;        
const payload = JSON.parse(readFileSync(WEIGHTS, 'utf8'));
if (payload.format !== 'nova3d-neural3d-weights') throw new Error('不是 neural3d v2 权重');
const cfg = payload.architecture?.config ?? {};
const embedDim = cfg.embedDim ?? 64;
const hidden = cfg.hidden ?? 256;
const layers = cfg.layers ?? 4;
const tokens = encodeText(PROMPT);
if (tokens.length !== MAX_TOKENS) throw new Error('token 长度错误');
const chunks = [];
const i32 = (v) => { const b = Buffer.alloc(4); b.writeInt32LE(v | 0); chunks.push(b); };
const f32 = (v) => { const b = Buffer.alloc(4); b.writeFloatLE(Number(v)); chunks.push(b); };
const raw = (b) => chunks.push(b);
i32(MAGIC);
i32(embedDim); i32(hidden); i32(layers); i32(VOCAB_SIZE); i32(MAX_TOKENS);
for (const t of tokens) i32(t);
const params = Object.entries(payload.params);
i32(params.length);
for (const [name, p] of params) {
  const nameBuf = Buffer.from(name, 'ascii');
  i32(nameBuf.length); raw(nameBuf);
  i32(p.shape.length);
  for (const d of p.shape) i32(d);
  i32(p.data.length);
  for (const v of p.data) f32(v);
}
mkdirSync(dirname(OUT), { recursive: true });
const bin = Buffer.concat(chunks);
writeFileSync(OUT, bin);
const cpuModel = new TextTo3DModel(cfg);
cpuModel.loadStateDict(payload.params);
cpuModel.eval();
const cpuOut = cpuModel.forward(tensor(tokens, [1, MAX_TOKENS]));
const cpuSpec = decodeShapeCode(cpuOut.data);
const color = keywordColor(PROMPT);
const scale = keywordScale(PROMPT);
for (const part of cpuSpec.parts) {
  if (color) part.color = color;
  part.scale = scale;
}
writeFileSync(META, JSON.stringify({
  prompt: PROMPT, tokens, arch: { embedDim, hidden, layers },
  paramCount: params.length, cpuSpec
}, null, 2));
console.log(`[prepare] prompt=${JSON.stringify(PROMPT)} tokens=${tokens.join(',')}`);
console.log(`[prepare] arch embed=${embedDim} hidden=${hidden} layers=${layers} params=${params.length}`);
console.log(`[prepare] ${OUT} ${(bin.length / 1024 / 1024).toFixed(2)}MB`);
