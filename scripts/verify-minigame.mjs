import { copyFileSync, existsSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const ROOT = process.cwd();
const bundle = join(ROOT, 'examples', 'minigame', 'engine', 'index.js');
const probe = join(ROOT, 'output', '.mg-probe.cjs');
if (!existsSync(bundle)) {
  console.error('[verify-minigame] 缺少产物，请先运行 npm run build:examples');
  process.exit(1);
}
copyFileSync(bundle, probe);
const require = createRequire(import.meta.url);
try {
  const nova = require(probe);
  const expected = ['start', 'pause', 'resume', 'resize', 'stop', 'getStats', 'destroy'];
  let ok = 0;
  for (const key of expected) {
    const pass = typeof nova[key] === 'function';
    console.log(`${pass ? 'PASS' : 'FAIL'}  export ${key}`);
    if (pass) ok++;
  }
  const statsOk = nova.getStats() === null;
  console.log(`${statsOk ? 'PASS' : 'FAIL'}  getStats() 未启动时返回 null`);
  if (statsOk) ok++;
  const total = expected.length + 1;
  console.log(`\n${ok}/${total} passed`);
  process.exit(ok === total ? 0 : 1);
} finally {
  if (existsSync(probe)) unlinkSync(probe);
}
