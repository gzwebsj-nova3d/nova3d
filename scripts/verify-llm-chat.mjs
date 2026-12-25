import { build } from 'esbuild';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const PAGE_URL = process.env.NOVA_CHAT_PAGE ?? 'http://127.0.0.1:5173/?gpu=default';
await build({
  entryPoints: ['packages/testing/src/index.ts'],
  outfile: 'output/tmp-testing.mjs', bundle: true, format: 'esm',
  platform: 'node', target: ['node22'], external: ['node:*'], logLevel: 'silent'
});
const { Browser } = await import('file://' + resolve('output/tmp-testing.mjs').replaceAll('\\', '/'));
let passed = 0, failed = 0;
function check(name, ok, detail) {
  if (ok) passed++; else failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const b = new Browser({ viewport: { width: 1440, height: 900 } });
const errors = [];
b.onConsole?.((msg) => { if (msg.type === 'error') errors.push(msg.text); });
await b.launch();
try {
  const origin = new URL(PAGE_URL).origin;
  const probe = await fetch(`${origin}/api/llm/chat`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
  }).catch(() => null);
  const probeBody = probe ? await probe.text().catch(() => '') : '';
  check('服务端 /api/llm/chat 已加载', !!probe && probe.status !== 404 && probeBody.includes('messages'),
    probe ? `HTTP ${probe.status}` : '不可达');
  await b.navigate(PAGE_URL);
  await b.wait(2500);
  const dom = await b.evaluate(`(() => {
    const toggle = document.getElementById('llm-toggle');
    const panel = document.getElementById('llm-panel');
    const api = window.novaLlmChat;
    return {
      toggle: !!toggle, panel: !!panel, hidden: panel?.hidden,
      api: !!api && typeof api.ask === 'function',
      model: document.getElementById('llm-model')?.textContent
    };
  })()`);
  check('对话框 DOM 已注入', dom.toggle && dom.panel && dom.hidden === true, JSON.stringify(dom));
  check('novaLlmChat 调试接口已暴露', dom.api === true);
  const started = Date.now();
  const answer = await b.evaluate(`window.novaLlmChat.ask('只回复四个字：链路打通')`);
  const elapsed = Date.now() - started;
  check('远程 VM 返回对话内容', typeof answer === 'string' && answer.length > 0,
    `${elapsed}ms — ${String(answer).slice(0, 80)}`);
  const state = await b.evaluate(`(() => ({
    count: window.novaLlmChat.count(),
    bubbles: document.querySelectorAll('#llm-messages .llm-msg').length,
    text: document.getElementById('llm-messages').innerText.slice(0, 300),
    model: document.getElementById('llm-model')?.textContent,
    state: document.getElementById('llm-state-text')?.textContent
  }))()`);
  check('多轮上下文已记录（user + assistant）', state.count === 2, JSON.stringify({ count: state.count, bubbles: state.bubbles }));
  check('消息气泡已渲染到面板', state.bubbles === 2 && state.text.includes('链路'), state.text.replace(/\n/g, ' ').slice(0, 120));
  check('对话状态回到就绪', state.state === '就绪', String(state.state));
  await b.evaluate(`document.getElementById('llm-toggle').click()`);
  await b.wait(400);
  const visible = await b.evaluate(`document.getElementById('llm-panel').hidden === false`);
  check('点击按钮可打开面板', visible);
  const png = await b.screenshot('png');
  if (png) writeFileSync('output/llm-chat.png', Buffer.from(png, 'base64'));
  const cleared = await b.evaluate(`(() => { window.novaLlmChat.clear(); return window.novaLlmChat.count(); })()`);
  check('清空上下文生效', cleared === 0, `count=${cleared}`);
  check('浏览器无控制台错误', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await b.close();
}
console.log(failed ? `\nFAILED ${failed}` : '\nALL PASS');
process.exit(failed ? 1 : 0);
