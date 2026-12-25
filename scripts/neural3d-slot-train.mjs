import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  createTextModel, decodeShapeCode, encodeText, MAX_TOKENS, tensor,
  generateTextDataset, generateHardTextDataset,
  Adam, mseLoss,
} from '../packages/neural3d/dist/esm/index.js';
const ROOT = process.cwd();
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const num = (k, d) => Number(arg(k, d));
const weightPath = resolve(ROOT, arg('--weights', 'packages/neural3d/weights/text-cuda-f4.json'));
const outPath = resolve(ROOT, arg('--out', 'packages/neural3d/weights/text-slot.json'));
const datasetSize = num('--dataset', 1536);
const epochs = num('--epochs', 400);
const batchSize = num('--batch', 16);
const lrHeads = num('--lr-heads', 0.002);
const lrTrunk = num('--lr-trunk', 0.0003);
const freezeTrunk = !process.argv.includes('--no-freeze-trunk');
const evalEvery = num('--eval-every', 4);
const patience = num('--patience', 15);                      
const seed = num('--seed', 0x51a7);
const payload = JSON.parse(readFileSync(weightPath, 'utf8'));
if (payload.format !== 'nova3d-neural3d-weights') throw new Error('不是 neural3d 权重');
const cfg = payload.architecture.config;
const trunkDict = Object.fromEntries(Object.entries(payload.params).filter(([k]) => !k.startsWith('fc3.')));
const model = createTextModel({ ...cfg, slotHeads: true });
model.loadStateDict(trunkDict);
const allParams = model.parameters();
if (freezeTrunk) {
  for (const { name, param } of allParams) if (!name.startsWith('head')) param.requiresGrad = false;
}
const headParams = allParams.filter(({ name }) => name.startsWith('head'));
const optHeads = new Adam(headParams, lrHeads);
const optTrunk = freezeTrunk ? null : new Adam(allParams.filter(({ name }) => !name.startsWith('head')), lrTrunk);
console.error(`[slot-train] trunk=${freezeTrunk ? 'frozen' : `lr=${lrTrunk}`} heads=${headParams.length}组 lr=${lrHeads} 数据=mix3w(${datasetSize}) batch=${batchSize}`);
const dataSeed = (seed ^ 0x1234) | 0;
const pool = generateHardTextDataset(datasetSize * 3, dataSeed);
const h2 = pool.filter((s) => s.spec.parts.length === 2).slice(0, Math.floor(datasetSize / 4));
const h3 = pool.filter((s) => s.spec.parts.length === 3).slice(0, datasetSize - h2.length - Math.floor((datasetSize - h2.length) / 2));
const data = [
  ...generateTextDataset(datasetSize - h2.length - h3.length, (dataSeed + 7) | 0),
  ...h2,
  ...h3,
];
console.error(`[slot-train] easy=${datasetSize - h2.length - h3.length} h2=${h2.length} h3=${h3.length}`);
const hardVal = generateHardTextDataset(300, 0xFACE);
const singleVal = generateTextDataset(200, 0xBEEF);
function predict(text) {
  return decodeShapeCode(model.forward(tensor(encodeText(text), [1, MAX_TOKENS])).data, 0.42);
}
function evaluate() {
  model.eval();
  const params = model.parameters();
  const savedFlags = params.map(({ param }) => param.requiresGrad);
  for (const { param } of params) param.requiresGrad = false;
  let cnt = 0, slot = 0, slotN = 0, setHit = 0;
  const byParts = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
  const slot3Idx = [0, 0, 0], slot3N = [0, 0, 0];
  for (const s of hardVal) {
    const pred = predict(s.text).parts;
    const truth = s.spec.parts;
    if (pred.length === truth.length) cnt++;
    const b = byParts[truth.length] ??= [0, 0];
    for (let i = 0; i < Math.min(pred.length, truth.length); i++) {
      slotN++; b[1]++;
      if (pred[i].type === truth[i].type) { slot++; b[0]++; if (truth.length === 3) slot3Idx[i]++; }
      if (truth.length === 3) slot3N[i]++;
    }
    if (pred.map((x) => x.type).sort().join(',') === truth.map((x) => x.type).sort().join(',')) setHit++;
  }
  let hit = 0;
  for (const s of singleVal) {
    const p = predict(s.text).parts[0];
    if (p && p.type === s.spec.parts[0].type) hit++;
  }
  params.forEach(({ param }, i) => { param.requiresGrad = savedFlags[i]; });
  model.train();
  return {
    cnt: cnt / hardVal.length,
    slot: slot / slotN,
    slot1: byParts[1][0] / byParts[1][1],
    slot2n: byParts[2][0] / byParts[2][1],
    slot3: byParts[3][0] / byParts[3][1],
    slot3i: slot3Idx.map((v, i) => v / slot3N[i]),
    set: setHit / hardVal.length,
    single: hit / singleVal.length,
  };
}
const pct = (x) => (100 * x).toFixed(1) + '%';
let best = -1, bestEpoch = -1;                             
let bestSaved = -1, bestSavedSingle = -1, bestSavedEpoch = -1;                                        
let evalsSinceImprove = 0;
let firstLoss = 0;
let savedOnce = false;
function saveWeights() {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify({
    format: 'nova3d-neural3d-weights',
    version: 2,
    createdAt: new Date().toISOString(),
    architecture: { model: 'text', config: { ...cfg, slotHeads: true } },
    params: model.stateDict(),
  }));
}
for (let ep = 0; ep < epochs; ep++) {
  const t0 = Date.now();
  const order = data.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor((Math.sin(i * 12.9898 + ep * 78.233) * 43758.5453) % 1 * order.length);
    const k = j < 0 ? j + order.length : j;
    [order[i], order[k]] = [order[k], order[i]];
  }
  let totalLoss = 0, batches = 0;
  for (let s = 0; s < data.length; s += batchSize) {
    const idx = order.slice(s, s + batchSize);
    const n = idx.length;
    const tokenData = new Float64Array(n * MAX_TOKENS);
    const target = new Float64Array(n * 60);
    for (let b = 0; b < n; b++) {
      tokenData.set(encodeText(data[idx[b]].text), b * MAX_TOKENS);
      target.set(data[idx[b]].code.subarray(0, 60), b * 60);
    }
    const x = tensor(tokenData, [n, MAX_TOKENS]);
    const y = tensor(target, [n, 60]);
    const pred = model.forward(x);
    const loss = mseLoss(pred, y);
    optHeads.zeroGrad();
    optTrunk?.zeroGrad();
    loss.backward();
    optHeads.step();
    optTrunk?.step();
    totalLoss += loss.data[0];
    batches++;
  }
  const avg = totalLoss / batches;
  if (ep === 0) firstLoss = avg;
  const evalNow = (ep + 1) % evalEvery === 0 || ep === epochs - 1;
  if (!evalNow) {
    console.error(`[ep ${ep + 1}] loss=${avg.toFixed(5)} (${Date.now() - t0}ms)`);
    continue;
  }
  const m = evaluate();
  const score = m.slot3;                  
  if (score > best) { best = score; bestEpoch = ep + 1; }
  const improved = m.single >= 0.98 &&
    (score > bestSaved + 1e-9 || (score > bestSaved - 1e-9 && m.single > bestSavedSingle + 1e-9));
  if (improved) { bestSaved = score; bestSavedSingle = m.single; bestSavedEpoch = ep + 1; savedOnce = true; evalsSinceImprove = 0; saveWeights(); }
  else evalsSinceImprove++;
  console.error(`[ep ${ep + 1}] loss=${avg.toFixed(5)} | 部件数 ${pct(m.cnt)} 槽位 ${pct(m.slot)} (1件 ${pct(m.slot1)} 2件 ${pct(m.slot2n)} 3件 ${pct(m.slot3)} | 槽位索引 [${m.slot3i.map(pct).join(' ')}]) 集合 ${pct(m.set)} 单件 ${pct(m.single)} | best3件=${pct(best)}@${bestEpoch} saved=${pct(bestSaved)}@${bestSavedEpoch}(单件 ${pct(bestSavedSingle)})${improved ? ' ★' : ''} (${Date.now() - t0}ms)`);
  if (evalsSinceImprove >= patience) {
    console.error(`[slot-train] 早停：${patience} 次 eval 无落盘提升，best 3件=${pct(best)}@ep${bestEpoch}`);
    break;
  }
}
if (!savedOnce) {
  console.error('[slot-train] 警告：无快照达标单件守卫，保存最终状态兜底');
  saveWeights();
}
console.error(`[slot-train] 完成 firstLoss=${firstLoss.toFixed(5)} best3件=${pct(best)}@ep${bestEpoch} saved=${pct(bestSaved)}@${bestSavedEpoch}(单件 ${pct(bestSavedSingle)}) → ${outPath}`);
