import { writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  encodeText, VOCAB_SIZE, MAX_TOKENS, generateTextDataset, generateHardTextDataset,
} from '../packages/neural3d/dist/esm/index.js';
const ROOT = process.cwd();
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const num = (k, d) => Number(arg(k, d));
const weightPath = resolve(ROOT, arg('--weights', 'packages/neural3d/weights/text.json'));
const outJson = resolve(ROOT, arg('--out', 'output/neural3d/cuda_train_data.json'));
const datasetSize = num('--dataset', 1536);
const epochs = num('--epochs', 150);
const batchSize = num('--batch', 8);
const lr = num('--lr', 0.001);
const seed = num('--seed', 0x51a7);
const payload = JSON.parse(readFileSync(weightPath, 'utf8'));
if (payload.format !== 'nova3d-neural3d-weights') throw new Error('不是 neural3d 权重');
const arch = payload.architecture;
if (!arch || arch.model !== 'text') throw new Error('权重架构不是 text');
const cfg = arch.config;
const hard = process.argv.includes('--hard');
const mix = process.argv.includes('--mix');
const hard3 = process.argv.includes('--hard3');
const mix3 = process.argv.includes('--mix3');
const mix3w = process.argv.includes('--mix3w');
const gen = hard || mix || hard3 || mix3 || mix3w ? generateHardTextDataset : generateTextDataset;
let data;
if (hard3) {
  data = gen(datasetSize * 4, (seed ^ 0x1234) | 0).filter((s) => s.spec.parts.length === 3).slice(0, datasetSize);
} else if (mix3w) {
  const pool = gen(datasetSize * 3, (seed ^ 0x1234) | 0);
  const h2 = pool.filter((s) => s.spec.parts.length === 2).slice(0, Math.floor(datasetSize / 4));
  const h3 = pool.filter((s) => s.spec.parts.length === 3).slice(0, datasetSize - h2.length - Math.floor((datasetSize - h2.length) / 2));
  data = [
    ...generateTextDataset(datasetSize - h2.length - h3.length, ((seed ^ 0x1234) + 7) | 0),
    ...h2,
    ...h3,
  ];
} else if (mix3) {
  const quarter = Math.floor(datasetSize / 4);
  const pool = gen(datasetSize * 4, (seed ^ 0x1234) | 0);
  data = [
    ...generateTextDataset(quarter, ((seed ^ 0x1234) + 7) | 0),
    ...pool.filter((s) => s.spec.parts.length === 1).slice(0, quarter),
    ...pool.filter((s) => s.spec.parts.length === 2).slice(0, quarter),
    ...pool.filter((s) => s.spec.parts.length === 3).slice(0, datasetSize - 3 * quarter),
  ];
} else {
  data = gen(mix ? Math.floor(datasetSize / 2) : datasetSize, (seed ^ 0x1234) | 0);
  if (mix) data = generateTextDataset(datasetSize - data.length, ((seed ^ 0x1234) + 7) | 0).concat(data);
}
const samples = data.map((s) => ({
  ids: encodeText(s.text),
  code: Array.from(s.code),
}));
const params = Object.entries(payload.params).map(([name, e]) => ({
  name, shape: e.shape, data: e.data,
}));
const out = {
  model: 'text',
  embedDim: cfg.embedDim ?? 64,
  hidden: cfg.hidden ?? 256,
  layers: cfg.layers ?? 4,
  vocabSize: VOCAB_SIZE,
  maxTokens: MAX_TOKENS,
  epochs, batchSize, lr, seed,
  samples,
  params,
};
writeFileSync(outJson, JSON.stringify(out));
console.error(`[prepare] ${hard3 ? 'hard3 纯3件' : mix3w ? 'mix3w 3件加权 easy/h2/h3=1/4·1/4·1/2' : mix3 ? 'mix3 四等份 easy/1件/2件/3件' : mix ? 'mix easy+hard' : hard ? 'hard 多部件' : 'single'} 样本 ${samples.length} 参数 ${params.length} → ${outJson}`);
console.error(`[prepare] 架构 embed=${out.embedDim} hidden=${out.hidden} layers=${out.layers}`);
