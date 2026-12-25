import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { TextTo3DModel } from '../packages/neural3d/dist/esm/index.js';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const num = (k, d) => Number(arg(k, d));
const out = resolve(arg('--out', 'packages/neural3d/weights/text-init-big.json'));
const embedDim = num('--embed', 64);
const hidden = num('--hidden', 512);
const layers = num('--layers', 6);
const model = new TextTo3DModel({ embedDim, hidden, layers });
const payload = {
  format: 'nova3d-neural3d-weights',
  version: 2,
  createdAt: new Date().toISOString(),
  architecture: { model: 'text', config: { embedDim, hidden, layers } },
  params: model.stateDict(),
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(payload), 'utf8');
let total = 0;
for (const e of Object.values(payload.params)) total += e.data.length;
console.error(`[init] embed=${embedDim} hidden=${hidden} layers=${layers} 参数量=${total.toLocaleString()} → ${out}`);
