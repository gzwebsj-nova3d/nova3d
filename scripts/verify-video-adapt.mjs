import { build } from 'esbuild';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
await build({
  entryPoints: ['packages/testing/src/index.ts'],
  outfile: 'output/tmp-testing.mjs',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: ['node22'],
  external: ['node:*'],
  logLevel: 'silent'
});
const { Browser } = await import('file://' + join(process.cwd(), 'output/tmp-testing.mjs').replaceAll('\\', '/'));
const url = process.argv[2] ?? 'http://localhost:5173/video.html?gpu=default';
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const b = new Browser({ viewport: process.env.VIEWPORT ? JSON.parse(process.env.VIEWPORT) : undefined });
await b.launch();
if (process.env.VIEWPORT) {
  const vp = JSON.parse(process.env.VIEWPORT);
  await b.cdp.send('Emulation.setDeviceMetricsOverride', {
    width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: false
  });
}
try {
  await b.navigate(url);
  await b.wait(2500);
  const geo = await b.evaluate(`(() => {
    const canvas = document.getElementById('video-stage-3d');
    const hud = document.getElementById('hud');
    const monitor = hud.closest('.monitor');
    const overlay = document.getElementById('quad-overlay');
    const r = (n) => { const b = n.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
    return JSON.stringify({
      viewport: { w: window.innerWidth, h: window.innerHeight },
      canvas: r(canvas),
      canvasStyleW: canvas.style.width || '(none)',
      hud: r(hud),
      monitor: r(monitor),
      hudInMonitor: monitor.contains(hud) && overlay.closest('.monitor') === monitor
    });
  })()`);
  const g = JSON.parse(geo);
  check('监视器占据中列大窗(不小于视口45%宽且非整窗)', g.canvas.w >= g.viewport.w * 0.45 && g.canvas.w < g.viewport.w * 0.95 && g.canvas.h >= 360,
    `画布 ${g.canvas.w}x${g.canvas.h} / 视口 ${g.viewport.w}x${g.viewport.h}`);
  check('引擎未覆写 canvas 内联样式', g.canvasStyleW === '(none)', `style.width=${g.canvasStyleW}`);
  check('HUD 在监视器容器内', g.hudInMonitor, `hud=(${g.hud.x},${g.hud.y}) monitor=(${g.monitor.x},${g.monitor.y})`);
  const hudInside = g.hud.x >= g.monitor.x - 2 && g.hud.x + g.hud.w <= g.monitor.x + g.monitor.w + 2
    && g.hud.y >= g.monitor.y - 2 && g.hud.y + g.hud.h <= g.monitor.y + g.monitor.h + 2;
  check('HUD 几何上位于监视器区域内', hudInside);
  await b.evaluate(`document.getElementById('video-quad').click()`);
  await b.wait(600);
  const quad = await b.evaluate(`(() => {
    const overlay = document.getElementById('quad-overlay');
    const canvas = document.getElementById('video-stage-3d');
    const button = document.getElementById('video-quad');
    const cs = getComputedStyle(overlay);
    const r = (n) => { const b = n.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
    return JSON.stringify({ overlay: r(overlay), canvas: r(canvas), shown: overlay.classList.contains('show'),
      btnToggled: button.classList.contains('toggled'), display: cs.display, position: cs.position, inset: cs.inset });
  })()`);
  const q = JSON.parse(quad);
  console.log('quad dump:', quad);
  check('四视窗 overlay 与画布几何一致', q.shown
    && Math.abs(q.overlay.x - q.canvas.x) <= 2 && Math.abs(q.overlay.y - q.canvas.y) <= 2
    && Math.abs(q.overlay.w - q.canvas.w) <= 2 && Math.abs(q.overlay.h - q.canvas.h) <= 2,
    `overlay ${q.overlay.w}x${q.overlay.h} @(${q.overlay.x},${q.overlay.y}) canvas ${q.canvas.w}x${q.canvas.h} @(${q.canvas.x},${q.canvas.y})`);
  await b.evaluate(`document.getElementById('video-quad').click()`);
  await b.wait(400);
  const wheel = await b.evaluate(`(() => {
    const canvas = document.getElementById('video-stage-3d');
    const footer = document.querySelector('footer');
    const onCanvas = canvas.dispatchEvent(new WheelEvent('wheel', { cancelable: true, bubbles: true, deltaY: 120 }));
    const onFooter = footer.dispatchEvent(new WheelEvent('wheel', { cancelable: true, bubbles: true, deltaY: 120 }));
    return JSON.stringify({ onCanvas, onFooter });
  })()`);
  const w = JSON.parse(wheel);
  check('画布内滚轮由相机接管(preventDefault)', w.onCanvas === false);
  check('画布外滚轮未被劫持(可正常滚动页面)', w.onFooter === true);
  const view = await b.evaluate(`(() => {
    document.getElementById('video-view-2d').click();
    const hudHidden2D = document.getElementById('hud').hidden;
    const twoDVisible = !document.getElementById('video-canvas').hidden;
    document.getElementById('video-view-3d').click();
    const hudShown3D = !document.getElementById('hud').hidden;
    return JSON.stringify({ hudHidden2D, twoDVisible, hudShown3D });
  })()`);
  const v = JSON.parse(view);
  check('2D 视图隐藏 HUD', v.hudHidden2D && v.twoDVisible);
  check('切回 3D 恢复 HUD', v.hudShown3D);
  await b.wait(800);
  const after = await b.evaluate(`(() => {
    const canvas = document.getElementById('video-stage-3d');
    return JSON.stringify({ w: canvas.clientWidth, h: canvas.clientHeight, styleW: canvas.style.width || '(none)' });
  })()`);
  const a = JSON.parse(after);
  check('切换视图后画布尺寸仍正常', a.w > 100 && a.styleW === '(none)', `${a.w}x${a.h} style=${a.styleW}`);
  const shot = await b.screenshot();
  writeFileSync('output/video-stage-adapt.png', Buffer.from(shot, 'base64'));
  console.log('截图已保存 output/video-stage-adapt.png');
} finally {
  await b.close();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n结果：${results.length - failed.length}/${results.length} 项通过`);
process.exit(failed.length ? 1 : 0);
