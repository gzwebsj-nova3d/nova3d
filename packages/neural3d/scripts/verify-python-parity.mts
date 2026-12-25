import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NeuralEngine } from '../src/engine';
const WEIGHTS = join(process.cwd(), 'packages/neural3d/weights/text.f16.nbw');
const PROMPTS = ['一辆红色的小汽车', '一个蓝色的大球', 'sphere', '绿色的小立方体'];
const engine = NeuralEngine.fromWeights(new Uint8Array(readFileSync(WEIGHTS)));
const tsResults = PROMPTS.map((p) => engine.textToSpec(p));
const tmp = mkdtempSync(join(tmpdir(), 'nova3d-parity-'));
const scriptPath = join(tmp, 'parity.py');
writeFileSync(scriptPath, `
import json, sys
sys.path.insert(0, r"${(process.cwd() + '/packages/neural3d/blender-addon/nova3d_bridge').replace(/\\/g, '\\\\')}")
import engine
prompts = json.loads(sys.argv[1])
out = []
for p in prompts:
    parts = engine.text_to_parts(weights, p)
    out.append([{k: [round(x, 5) for x in v] if isinstance(v, list) else v for k, v in part.items()} for part in parts])
print(json.dumps(out))
`);
const py = process.env.PYTHON ?? 'python';
const stdout = execFileSync(py, [scriptPath, JSON.stringify(PROMPTS)], { encoding: 'utf8' });
const pyParts = JSON.parse(stdout.trim().split('\n').pop()!);
let allOk = true;
PROMPTS.forEach((prompt, i) => {
  const ts = tsResults[i].parts.map((p) => ({
    type: p.type,
    position: p.position.map((x: number) => +x.toFixed(4)),
    scale: p.scale.map((x: number) => +x.toFixed(4)),
    color: p.color.map((x: number) => +x.toFixed(4)),
  }));
  const py = pyParts[i].map((p: any) => ({
    type: p.type,
    position: p.position.map((x: number) => +x.toFixed(4)),
    scale: p.scale.map((x: number) => +x.toFixed(4)),
    color: p.color.map((x: number) => +x.toFixed(4)),
  }));
  const ok = JSON.stringify(ts) === JSON.stringify(py);
  if (!ok) allOk = false;
  console.log(`${ok ? '✓' : '✗'} "${prompt}"`);
  if (!ok) {
    console.log('  TS:', JSON.stringify(ts));
    console.log('  PY:', JSON.stringify(py));
  }
});
rmSync(tmp, { recursive: true, force: true });
if (!allOk) { console.error('对齐失败'); process.exit(1); }
console.log('Python 引擎与 TypeScript 输出完全对齐 ✓');
