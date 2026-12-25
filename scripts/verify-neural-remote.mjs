import { writeOutputToModuleUrl } from './lib/temp-import.mjs';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
await build({
  entryPoints: ['packages/testing/src/index.ts'],
  outfile: 'output/tmp-testing.mjs', bundle: true, format: 'esm',
  platform: 'node', target: ['node22'], external: ['node:*'], logLevel: 'silent'
});
const { Browser } = await import('file://' + resolve('output/tmp-testing.mjs').replaceAll('\\', '/'));
async function loadXiaomoModule() {
  const result = await build({
    entryPoints: [resolve('packages/xiaomo/src/index.ts')],
    bundle: true, platform: 'node', format: 'esm', target: ['node18'],
    external: ['node:*'], write: false, logLevel: 'silent'
  });
  return import(writeOutputToModuleUrl(result.outputFiles[0].text, 'xiaomo-module'));
}
const xiaomoModule = await loadXiaomoModule();
const { createSceneServer } = await import(pathToFileURL(resolve('scripts/scene-server.mjs')).href);
let failed = 0;
function check(name, ok, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
let authHeader = '';
const mock = createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  const payload = JSON.parse(body || '{}');
  authHeader = String(req.headers.authorization ?? '');
  if (payload.model === 'bad-model') {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'mock failure' }));
    return;
  }
  const content = JSON.stringify({
    parts: [{ type: 'torus', position: [0, 0.5, 0], scale: [1, 0.3, 1], color: '#2F6BFF' }]
  });
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    choices: [{ message: { role: 'assistant', content }, finish_reason: 'stop' }]
  }));
});
await new Promise((done) => mock.listen(0, '127.0.0.1', done));
const mockUrl = `http://127.0.0.1:${mock.address().port}/v1`;
process.env.NOVA_REMOTE_LLM_URL = mockUrl;
process.env.NOVA_REMOTE_LLM_MODEL = 'mock-3d';
process.env.NOVA_REMOTE_LLM_API_KEY = 'test-key';
const service = await createSceneServer({
  xiaomoModule,
  operatorClient: {},                              
  staticDir: resolve('examples/web/public'),
  port: 5176
});
const b = new Browser();
const errors = [];
b.onConsole?.((msg) => { if (msg.type === 'error') errors.push(msg.text); });
await b.launch();
async function waitIdle(maxMs = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const busy = await b.evaluate(`window.__novaNeural?.state().busy ?? false`);
    if (!busy) return true;
    await b.wait(300);
  }
  return false;
}
try {
  const direct = await fetch(`${service.url}/api/neural/spec`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: '蓝色的圆环',
      remote: { baseUrl: mockUrl, model: 'mock-3d', apiKey: 'test-key', timeoutMs: 10000 }
    })
  });
  const directPayload = await direct.json();
  const part = directPayload?.spec?.parts?.[0];
  check('服务端代理返回归一化 ShapeSpec',
    direct.status === 200 && part?.type === 'torus' && Math.abs(part.color[2] - 1) < 0.02,
    JSON.stringify(directPayload));
  check('API Key 仅由服务端转发', authHeader === 'Bearer test-key', authHeader);
  await b.navigate(`${service.url}/?gpu=default`);
  await b.wait(3200);
  const ui = await b.evaluate(`(() => {
    document.getElementById('remote-url').value = ${JSON.stringify(mockUrl)};
    document.getElementById('remote-model').value = 'mock-3d';
    document.getElementById('remote-api-key').value = 'test-key';
    document.getElementById('remote-model').dispatchEvent(new Event('change'));
    return {
      mode: !!document.getElementById('neural-mode'),
      info: document.getElementById('neural-remote-info')?.textContent ?? '',
      api: !!window.__novaNeural
    };
  })()`);
  check('面板出现模式切换与远程状态', ui.mode && ui.api && !!ui.info, JSON.stringify(ui));
  const switched = await b.evaluate(`(() => {
    window.__novaNeural.setProvider('remote');
    return {
      provider: window.__novaNeural.state().provider,
      info: document.getElementById('neural-remote-info')?.textContent ?? ''
    };
  })()`);
  check('可切换到远程大模型模式并显示已配置模型',
    switched.provider === 'remote' && switched.info.includes('mock-3d'), JSON.stringify(switched));
  const ok = await b.evaluate(`window.__novaNeural.generateText('蓝色的圆环')`);
  const idle = await waitIdle();
  const state = await b.evaluate(`window.__novaNeural.state()`);
  const status = await b.evaluate(`document.getElementById('neural-status').textContent`);
  check('远程推理完成并标注模型',
    ok === true && idle && !state.error && state.provider === 'remote' && status.includes('mock-3d'),
    status + ' | ' + JSON.stringify(state));
  check('远程结果识别为蓝色圆环',
    state.parts.some((p) => p.type === 'torus' && p.color[2] > p.color[0] * 1.5),
    JSON.stringify(state.parts));
  const model = await b.evaluate(`(() => {
    const m = window.nova.activeModel;
    const pos = m?.meshes?.[0]?.geometry?.data?.attributes?.position?.data;
    return { meshes: m?.meshes?.length ?? 0, verts: pos ? pos.length / 3 : 0 };
  })()`);
  check('远程结果写入页面真实网格', model.meshes >= 1 && model.verts === state.vertices,
    JSON.stringify(model) + ` expected=${state.vertices}`);
  await b.evaluate(`(() => {
    document.getElementById('remote-model').value = 'bad-model';
    window.__novaNeural.setProvider('remote');
  })()`);
  const fallbackOk = await b.evaluate(`window.__novaNeural.generateText('红色的大球')`);
  const idle2 = await waitIdle();
  const state2 = await b.evaluate(`window.__novaNeural.state()`);
  const status2 = await b.evaluate(`document.getElementById('neural-status').textContent`);
  check('远程失败时回退本地模型并保持可用',
    fallbackOk === true && idle2 && status2.includes('本地回退') && state2.triangles > 0,
    status2 + ' | ' + JSON.stringify(state2));
  check('回退结果仍为红色球体',
    state2.parts.some((p) => p.type === 'sphere' && p.color[0] > p.color[1] * 1.5),
    JSON.stringify(state2.parts));
  const png = await b.screenshot('png');
  if (png) writeFileSync('output/neural-web-remote.png', Buffer.from(png, 'base64'));
  check('无控制台错误', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await b.close();
  await service.close();
  await new Promise((done) => mock.close(done));
}
console.log(failed ? `\nFAILED ${failed}` : '\nALL PASS');
process.exit(failed ? 1 : 0);
