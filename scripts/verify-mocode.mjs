import { build } from 'esbuild';
import { resolve } from 'node:path';
import { existsSync, statSync, writeFileSync } from 'node:fs';
const PAGE_URL = process.env.NOVA_CHAT_PAGE ?? 'http://127.0.0.1:5173/?gpu=default';
const ORIGIN = new URL(PAGE_URL).origin;
const MODEL_PATH = resolve('models/mocode_1b.gguf');
const EXPECT_SIZE = 3804704864;
const EXPECT_SHA = '06bb3a2cacf5734f3b1bf77ef62384e65ae24dce844b3f7b740ba8f6d71bb7d6';
let passed = 0, failed = 0;
function check(name, ok, detail) {
  if (ok) passed++; else failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
check('模型文件存在', existsSync(MODEL_PATH), MODEL_PATH);
if (existsSync(MODEL_PATH)) {
  const size = statSync(MODEL_PATH).size;
  check('模型大小正确', size === EXPECT_SIZE, `${size} / ${EXPECT_SIZE}`);
  const { createHash } = await import('node:crypto');
  const { createReadStream } = await import('node:fs');
  const hash = createHash('sha256');
  await new Promise((res, rej) => {
    const s = createReadStream(MODEL_PATH);
    s.on('data', (c) => hash.update(c));
    s.on('end', res);
    s.on('error', rej);
  });
  check('SHA256 与官方一致', hash.digest('hex') === EXPECT_SHA);
}
const { MocodeEngine } = await import('./mocode-engine.mjs');
const engine = new MocodeEngine(MODEL_PATH);
check('GGUF v3 解析出 7 个子模型', Object.keys(engine.submodels).length === 7,
  Object.keys(engine.submodels).join(','));
check('词表大小 128000', engine.vocab.length === 128000, String(engine.vocab.length));
check('分词/池化为探测最优组合', engine.tokenizer === 'greedy' && engine.pooling === 'mean',
  `${engine.tokenizer}/${engine.pooling}`);
const cases = [
  ['intent', '你好', 'greeting'],
  ['intent', '谢谢你', 'compliment'],
  ['intent', '帮我打开灯', 'statement'],
  ['qiaojie', '推荐一部电影', 'movie'],
  ['qiaojie', '今天天气怎么样', 'greeting'],
];
for (const [key, text, expected] of cases) {
  const r = engine.classify(key, text);
  check(`分类 ${key}:"${text}" → ${expected}`, r.top.label === expected,
    `实际 ${r.top.label} ${(r.top.score * 100).toFixed(1)}%`);
}
engine.close();
const status = await fetch(`${ORIGIN}/api/mocode/status`).then((r) => r.json()).catch(() => null);
check('服务端 /api/mocode/status 可用', status?.available === true && Object.keys(status?.submodels ?? {}).length === 7,
  status ? `${Object.keys(status.submodels).length} 子模型` : '不可达');
const api = await fetch(`${ORIGIN}/api/mocode/classify`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: '你好', key: 'intent' })
}).then((r) => r.json()).catch(() => null);
check('服务端 /api/mocode/classify 正确', api?.results?.intent?.top?.label === 'greeting',
  api ? `${api.results?.intent?.top?.label} ${api.elapsedMs}ms` : '不可达');
await build({
  entryPoints: ['packages/testing/src/index.ts'],
  outfile: 'output/tmp-testing.mjs', bundle: true, format: 'esm',
  platform: 'node', target: ['node22'], external: ['node:*'], logLevel: 'silent'
});
const { Browser } = await import('file://' + resolve('output/tmp-testing.mjs').replaceAll('\\', '/'));
const b = new Browser({ viewport: { width: 1440, height: 900 } });
const errors = [];
b.onConsole?.((msg) => { if (msg.type === 'error') errors.push(msg.text); });
await b.launch();
try {
  await b.navigate(PAGE_URL);
  await b.wait(2500);
  check('LLM 路由标签 DOM 存在', await b.evaluate(
    "!!document.getElementById('llm-route-tag')"));
  await b.evaluate("document.getElementById('llm-toggle').click()");
  await b.wait(400);
  check('LLM 面板已打开', await b.evaluate(
    "!document.getElementById('llm-panel').hidden"));
  const hasChat = await b.evaluate("!!(window.novaLlmChat && window.novaLlmChat.ask)");
  check('对话调试接口可用', hasChat);
  if (hasChat) {
    const answer = await b.evaluate("window.novaLlmChat.ask('你好')");
    check('问候语经 mocode 本地应答', typeof answer === 'string' && answer.length > 0,
      String(answer).slice(0, 40));
    await b.wait(300);
    const tag = await b.evaluate("document.getElementById('llm-route-tag').textContent");
    check('路由标签显示 mocode 意图', String(tag).includes('mocode') && String(tag).includes('greeting'),
      String(tag));
  }
  check('控制台零错误', errors.length === 0, errors.slice(0, 2).join(' | '));
  const shot = await b.screenshot('png');
  writeFileSync('output/mocode-route.png', Buffer.from(shot, 'base64'));
  console.log('  截图: output/mocode-route.png');
} finally {
  await b.close();
}
console.log(`\n${failed === 0 ? 'ALL PASS' : 'FAILED'}: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
