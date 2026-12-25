import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:5173/sketch.html?gpu=default';
const { build } = await import('esbuild');
await build({
  entryPoints: [join('packages', 'testing', 'src', 'index.ts')],
  outfile: 'output/tmp-testing.mjs',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: ['node22'],
  external: ['node:*'],
  logLevel: 'silent'
});
const { Browser } = await import(`file://${join(process.cwd(), 'output/tmp-testing.mjs').replaceAll('\\', '/')}`);
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}
const b = new Browser();
await b.launch();
await b.navigate(url);
await b.wait(3500);
try {
  const ready = await b.evaluate(`!!window.__SKETCH_READY__ && !!window.__sketch`);
  check('Sketch3D 初始化就绪', ready);
  await b.evaluate(`document.getElementById('guide-start')?.click()`);
  await b.wait(300);
  async function stroke(points) {
    await b.evaluate(`(async (pts) => {
      const canvas = document.getElementById('scene');
      const rect = canvas.getBoundingClientRect();
      function fire(type, x, y, id) {
        canvas.dispatchEvent(new PointerEvent(type, {
          bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch',
          button: 0, buttons: 1, clientX: rect.left + x, clientY: rect.top + y
        }));
      }
      const cx = rect.width * 0.5, cy = rect.height * 0.62;
      fire('pointerdown', cx + pts[0][0], cy + pts[0][1], 1);
      for (const p of pts.slice(1)) {
        fire('pointermove', cx + p[0], cy + p[1], 1);
        await new Promise(r => setTimeout(r, 12));
      }
      window.dispatchEvent(new PointerEvent('pointerup', {
        bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', button: 0
      }));
      await new Promise(r => setTimeout(r, 60));
    })(${JSON.stringify(points)})`);
    await b.wait(150);
  }
  const arc = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    arc.push([Math.round(-160 + t * 320), Math.round(Math.sin(t * Math.PI) * 70)]);
  }
  await stroke(arc);
  const s1 = await b.evaluate(`window.__sketch.stats()`);
  check('单指勾勒生成笔画', s1.strokes >= 1 && s1.triangles > 0, JSON.stringify(s1));
  await b.evaluate(`document.querySelector('[data-mode="ribbon"]').click()`);
  await stroke([[0, 0], [60, 10], [120, -10], [180, 20]]);
  await b.evaluate(`document.querySelector('[data-mode="blocks"]').click()`);
  await stroke([[0, 0], [50, 30], [100, 60], [150, 90], [200, 120]]);
  const s2 = await b.evaluate(`window.__sketch.stats()`);
  check('三种模式均可生成几何', s2.strokes >= 3 && s2.triangles > s1.triangles,
    `笔画 ${s1.strokes}→${s2.strokes} 面 ${s1.triangles}→${s2.triangles}`);
  await b.evaluate(`(() => {
    const h = document.getElementById('height'); h.value = '3.5'; h.dispatchEvent(new Event('input'));
    const t = document.getElementById('thickness'); t.value = '1.1'; t.dispatchEvent(new Event('input'));
    const c = document.getElementById('hue'); c.value = '#ff5f6d'; c.dispatchEvent(new Event('input'));
  })()`);
  const cfg = await b.evaluate(`({ h: window.__sketch.settings.height, t: window.__sketch.settings.thickness, hue: Math.round(window.__sketch.settings.hue) })`);
  check('参数调节生效', Math.abs(cfg.h - 3.5) < 0.01 && Math.abs(cfg.t - 1.1) < 0.01 && cfg.hue > 340,
    JSON.stringify(cfg));
  const beforeUndo = await b.evaluate(`window.__sketch.stats().strokes`);
  await b.evaluate(`document.getElementById('undo').click()`);
  const afterUndo = await b.evaluate(`window.__sketch.stats().strokes`);
  check('撤销减少一笔', afterUndo === beforeUndo - 1, `${beforeUndo}→${afterUndo}`);
  await b.evaluate(`document.getElementById('clear').click()`);
  const cleared = await b.evaluate(`window.__sketch.stats()`);
  check('清空场景', cleared.strokes === 0 && cleared.triangles === 0, JSON.stringify(cleared));
  await b.evaluate(`document.getElementById('demo').click()`);
  const demo = await b.evaluate(`window.__sketch.stats()`);
  check('演示场景可用', demo.strokes >= 3 && demo.triangles > 0, JSON.stringify(demo));
  await b.wait(400);
  const hud = await b.evaluate(`document.getElementById('sketch-hud').textContent`);
  check('HUD 显示 FPS/笔数/面数', /FPS/.test(hud) && /笔/.test(hud) && /面/.test(hud), hud);
  const shot = await b.screenshot('png');
  const shotPath = join(process.cwd(), 'output', 'sketch3d.png');
  writeFileSync(shotPath, Buffer.from(shot, 'base64'));
  check('截图已保存', shot.length > 10000, `output/sketch3d.png (${(shot.length / 1024) | 0} KB base64)`);
} catch (err) {
  check('验证过程异常', false, String(err?.stack ?? err));
} finally {
  await b.close();
}
const passed = results.filter(r => r.ok).length;
console.log(`\n结果: ${passed}/${results.length} 通过`);
process.exit(passed === results.length ? 0 : 1);
