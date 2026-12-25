import { build } from 'esbuild';
import { resolve } from 'node:path';
let passed = 0, failed = 0;
const check = (name, ok, detail) => {
  if (ok) passed++; else failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
};
await build({
  entryPoints: ['packages/testing/src/index.ts'],
  outfile: 'output/tmp-testing.mjs', bundle: true, format: 'esm',
  platform: 'node', target: ['node22'], external: ['node:*'], logLevel: 'silent'
});
const { Browser } = await import('file://' + resolve('output/tmp-testing.mjs').replaceAll('\\', '/'));
const b = new Browser({ viewport: { width: 1280, height: 800 } });
const errors = [];
b.onConsole?.((m) => { if (m.type === 'error') errors.push(m.text); });
await b.launch();
try {
  await b.navigate('http://127.0.0.1:5173/?gpu=default');
  await b.wait(2500);
  const t0 = Date.now();
  const local = await b.evaluate(`window.novaLlmChat.ask('你好')`);
  const localMs = Date.now() - t0;
  check('页面本地规则层应答', typeof local === 'string' && local.includes('本地助手'), `${localMs}ms — ${local.slice(0, 50)}`);
  check('本地应答无需网络往返', localMs < 1500, `${localMs}ms`);
  const localMath = await b.evaluate(`window.novaLlmChat.ask('25*4')`);
  check('页面本地算术', String(localMath).includes('100'), String(localMath).slice(0, 60));
  const t1 = Date.now();
  const remote = await b.evaluate(`window.novaLlmChat.ask('用一句话解释什么是矢量数据库')`);
  const remoteMs = Date.now() - t1;
  check('页面复杂问题走远程', typeof remote === 'string' && remote.length > 10, `${remoteMs}ms — ${remote.slice(0, 60)}`);
  check('远程耗时高于本地', remoteMs > localMs, `${remoteMs}ms vs ${localMs}ms`);
  const count = await b.evaluate(`window.novaLlmChat.count()`);
  check('多轮上下文累计', count === 6, `count=${count}`);
  check('无控制台错误', errors.length === 0, errors.slice(0, 2).join(' | '));
} finally {
  await b.close();
}
console.log(failed ? `\nFAILED ${failed}` : '\nALL PASS');
process.exit(failed ? 1 : 0);
