import { build } from 'esbuild';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
await build({
  entryPoints: ['packages/testing/src/index.ts'],
  outfile: 'output/tmp-testing.mjs', bundle: true, format: 'esm',
  platform: 'node', target: ['node22'], external: ['node:*'], logLevel: 'silent'
});
const { Browser } = await import('file://' + join(process.cwd(), 'output/tmp-testing.mjs').replaceAll('\\', '/'));
let failed = 0;
function check(name, ok, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const b = new Browser();
const errors = [];
b.onConsole?.((msg) => { if (msg.type === 'error') errors.push(msg.text); });
await b.launch();
async function waitIdle(maxMs = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const busy = await b.evaluate(`window.__novaNeural?.state().busy ?? false`);
    if (!busy) return true;
    await b.wait(500);
  }
  return false;
}
try {
  await b.navigate('http://localhost:5173/?gpu=default');
  await b.wait(3200);
  const ui = await b.evaluate(`(() => ({
    panel: !!document.getElementById('neural-panel'),
    text: !!document.getElementById('neural-text'),
    file: !!document.getElementById('neural-image'),
    btn: !!document.getElementById('neural-generate'),
    api: !!window.__novaNeural,
    nova: !!window.nova?.loadModel
  }))()`);
  check('底部推理面板与全局 API 已挂载',
    ui.panel && ui.text && ui.file && ui.btn && ui.api && ui.nova, JSON.stringify(ui));
  const textOk = await b.evaluate(`window.__novaNeural.generateText('红色的大球')`);
  const idle = await waitIdle();
  const ts = await b.evaluate(`window.__novaNeural.state()`);
  check('文字推理完成', textOk === true && idle && !ts.error && ts.mode === 'text' && ts.triangles > 0,
    JSON.stringify(ts));
  check('文生3D 识别为球体且偏红',
    ts.parts.some((p) => p.type === 'sphere' && p.color[0] > p.color[1] * 1.5 && p.color[0] > p.color[2] * 1.5),
    JSON.stringify(ts.parts));
  const model = await b.evaluate(`(() => {
    const m = window.nova.activeModel;
    const mesh = m?.meshes?.[0];
    const pos = mesh?.geometry?.data?.attributes?.position?.data;
    const col = mesh?.geometry?.data?.attributes?.color?.data;
    return { meshes: m?.meshes?.length ?? 0, verts: pos ? pos.length / 3 : 0,
             color0: col ? [col[0], col[1], col[2]] : null };
  })()`);
  check('推理结果已加载为页面真实网格', model.meshes >= 1 && model.verts > 100 && model.verts === ts.vertices,
    JSON.stringify(model) + ` expected=${ts.vertices}`);
  const imageOk = await b.evaluate(`(async () => {
    const c = document.createElement('canvas'); c.width = 32; c.height = 32;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(16, 16, 11, 0, Math.PI * 2); ctx.fill();
    const rgba = ctx.getImageData(0, 0, 32, 32).data;
    return await window.__novaNeural.generateImageFromRGBA(rgba, 'red-circle.png');
  })()`);
  const idle2 = await waitIdle(120000);
  const isd = await b.evaluate(`window.__novaNeural.state()`);
  check('图片推理完成', imageOk === true && idle2 && !isd.error && isd.mode === 'image' && isd.triangles > 0,
    JSON.stringify(isd));
  check('图生3D 识别为圆形几何且取到前景红色',
    isd.parts.some((p) => ['sphere', 'icosphere', 'torus', 'cylinder', 'capsule'].includes(p.type)) &&
    isd.parts[0].color[0] > isd.parts[0].color[1] * 1.5,
    JSON.stringify(isd.parts));
  const fold = await b.evaluate(`(() => {
    const btn = document.getElementById('neural-fold');
    btn.click();
    const a = document.getElementById('neural-body').hasAttribute('hidden');
    btn.click();
    const c = document.getElementById('neural-body').hasAttribute('hidden');
    return { folded: a, restored: !c };
  })()`);
  check('面板可折叠/展开', fold.folded && fold.restored, JSON.stringify(fold));
  const png = await b.screenshot('png');
  if (png) writeFileSync('output/neural-web-panel.png', Buffer.from(png, 'base64'));
  console.log('\n截图: output/neural-web-panel.png');
  check('无控制台错误', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await b.close();
}
console.log(failed ? `\nFAILED ${failed}` : '\nALL PASS');
process.exit(failed ? 1 : 0);
