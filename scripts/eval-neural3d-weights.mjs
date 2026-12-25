import { readFileSync } from 'node:fs';
import {
  createTextModel, decodeShapeCode, encodeText, MAX_TOKENS, tensor,
  generateTextDataset, generateHardTextDataset,
} from '../packages/neural3d/dist/esm/index.js';
function loadPredictor(path) {
  const p = JSON.parse(readFileSync(path, 'utf8'));
  const m = createTextModel(p.architecture.config);                         
  m.loadStateDict(p.params);
  m.eval();
  return (text) => decodeShapeCode(m.forward(tensor(encodeText(text), [1, MAX_TOKENS])).data, 0.42);
}
const hardVal = generateHardTextDataset(300, 0xFACE);                     
const singleVal = generateTextDataset(200, 0xBEEF);
for (const path of process.argv.slice(2)) {
  const predict = loadPredictor(path);
  let cnt = 0, slot = 0, slotN = 0, setHit = 0;
  const byParts = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
  const slot3Idx = [0, 0, 0], slot3N = [0, 0, 0];
  for (const s of hardVal) {
    const pred = predict(s.text).parts;
    const truth = s.spec.parts;
    if (pred.length === truth.length) cnt++;
    const b = byParts[truth.length] ??= [0, 0];
    for (let i = 0; i < Math.min(pred.length, truth.length); i++) {
      slotN++;
      b[1]++;
      if (truth.length === 3) slot3N[i]++;
      if (pred[i].type === truth[i].type) { slot++; b[0]++; if (truth.length === 3) slot3Idx[i]++; }
    }
    if (pred.map((x) => x.type).sort().join(',') === truth.map((x) => x.type).sort().join(',')) setHit++;
  }
  let hit = 0;
  for (const s of singleVal) {
    const p = predict(s.text).parts[0];
    if (p && p.type === s.spec.parts[0].type) hit++;
  }
  const pct = (a, b) => (100 * a / b).toFixed(1) + '%';
  console.log(`${path.split('/').pop()}`);
  console.log(`  多部件: 部件数 ${pct(cnt, hardVal.length)} | 槽位类型 ${pct(slot, slotN)} | 集合一致 ${pct(setHit, hardVal.length)}`);
  console.log(`  槽位类型分部件数: 1件 ${pct(byParts[1][0], byParts[1][1])} | 2件 ${pct(byParts[2][0], byParts[2][1])} | 3件 ${pct(byParts[3][0], byParts[3][1])}`);
  console.log(`  3件分槽位: slot0 ${pct(slot3Idx[0], slot3N[0])} | slot1 ${pct(slot3Idx[1], slot3N[1])} | slot2 ${pct(slot3Idx[2], slot3N[2])}`);
  console.log(`  单部件回归: ${pct(hit, singleVal.length)}`);
}
