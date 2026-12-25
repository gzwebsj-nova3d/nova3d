import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:5173/sketch-camera.html?gpu=default';
const { build } = await import('esbuild');
await build({
  entryPoints: [join('packages', 'testing', 'src', 'index.ts')],
  outfile: 'output/tmp-testing.mjs', bundle: true, format: 'esm', platform: 'node',
  target: ['node22'], external: ['node:*'], logLevel: 'silent'
});
const { Browser } = await import(`file://${join(process.cwd(), 'output/tmp-testing.mjs').replaceAll('\\', '/')}`);
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}
const b = new Browser();
await b.launch();
await b.navigate(url);
await b.wait(3500);
try {
  check('CamSketch 初始化就绪', await b.evaluate(`!!window.__CAM_READY__ && !!window.__cam`));
  await b.evaluate(`document.getElementById('guide-demo').click()`);
  await b.wait(900);
  const bg = await b.evaluate(`(() => { const s=document.getElementById('cam-still'); return { frozen:window.__cam.stats().frozen, hasBg:!!s && s.style.display!=='none' && !!s.src && s.src.startsWith('data:image') }; })()`);
  check('示例街景背景已载入并显示', bg.frozen && bg.hasBg, JSON.stringify(bg));
  await b.wait(800);
  const edge = await b.evaluate(`(() => {
    const c = document.getElementById('edge-canvas');
    const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let lit = 0; for (let i=3;i<d.length;i+=4) if (d[i]>0) lit++;
    return { w:c.width, h:c.height, lit };
  })()`);
  check('Sobel 边缘辅助已生成', edge.lit > 100, `${edge.w}x${edge.h} · ${edge.lit} 边缘像素`);
  async function stroke(points) {
    await b.evaluate(`(async (pts) => {
      const canvas = document.getElementById('scene'); const rect = canvas.getBoundingClientRect();
      function fire(type,x,y){ canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:1,pointerType:'touch',button:0,buttons:1,clientX:rect.left+x,clientY:rect.top+y})); }
      fire('pointerdown',pts[0][0],pts[0][1]);
      for(const p of pts.slice(1)){ fire('pointermove',p[0],p[1]); await new Promise(r=>setTimeout(r,8)); }
      window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,pointerType:'touch',button:0}));
      await new Promise(r=>setTimeout(r,60));
    })(${JSON.stringify(points)})`);
    await b.wait(120);
  }
  await stroke([[120,260],[120,150],[200,150],[200,300],[300,300],[300,170],[380,170],[380,270]]);
  const s1 = await b.evaluate(`window.__cam.stats()`);
  check('勾勒生成立体轮廓', s1.strokes >= 1 && s1.triangles > 0, JSON.stringify(s1));
  await b.evaluate(`document.querySelector('[data-mode="slab"]').click()`);
  await stroke([[500,200],[600,180],[640,260],[560,320],[500,200]]);
  const s2 = await b.evaluate(`window.__cam.stats()`);
  check('轮廓厚板模式可用', s2.strokes >= 2 && s2.triangles > s1.triangles,
    `笔画 ${s1.strokes}→${s2.strokes} 面 ${s1.triangles}→${s2.triangles}`);
  await b.evaluate(`(() => {
    const o=document.getElementById('opacity');o.value='0.45';o.dispatchEvent(new Event('input'));
    const w=document.getElementById('width');w.value='0.6';w.dispatchEvent(new Event('input'));
    const c=document.getElementById('hue');c.value='#ff5f6d';c.dispatchEvent(new Event('input'));
  })()`);
  const cfg = await b.evaluate(`({o:window.__cam.settings.opacity,w:window.__cam.settings.width,hue:Math.round(window.__cam.settings.hue)})`);
  check('参数调节生效', Math.abs(cfg.o-0.45)<0.01 && Math.abs(cfg.w-0.6)<0.01 && cfg.hue>340, JSON.stringify(cfg));
  await b.evaluate(`document.getElementById('edge').click()`);
  const edgeOff = await b.evaluate(`({ on: window.__cam.settings.edgeAssist, disp: document.getElementById('edge-canvas').style.display })`);
  check('边缘辅助可关闭', !edgeOff.on && edgeOff.disp === 'none', JSON.stringify(edgeOff));
  await b.evaluate(`document.getElementById('edge').click()`);
  const before = await b.evaluate(`window.__cam.stats().strokes`);
  await b.evaluate(`document.getElementById('undo').click()`);
  const afterUndo = await b.evaluate(`window.__cam.stats().strokes`);
  check('撤销生效', afterUndo === before - 1, `${before}→${afterUndo}`);
  await b.evaluate(`document.getElementById('clear').click()`);
  const cleared = await b.evaluate(`window.__cam.stats()`);
  check('清空生效', cleared.strokes === 0 && cleared.triangles === 0, JSON.stringify(cleared));
  await b.evaluate(`document.querySelector('[data-mode="relief"]').click()`);
  await b.evaluate(`(() => { const c=document.getElementById('hue'); c.value='#3fe0e8'; c.dispatchEvent(new Event('input')); const o=document.getElementById('opacity'); o.value='0.9'; o.dispatchEvent(new Event('input')); })()`);
  await stroke([[150,280],[150,160],[240,160],[240,300],[340,300],[340,180],[430,180],[430,280]]);
  await b.wait(500);
  const hud = await b.evaluate(`document.getElementById('cam-hud').textContent`);
  check('HUD 实时更新', /FPS/.test(hud) && /轮廓/.test(hud) && /面/.test(hud) && !/初始化/.test(hud), hud);
  const shot = await b.screenshot('png');
  writeFileSync(join(process.cwd(), 'output', 'camsketch.png'), Buffer.from(shot, 'base64'));
  check('截图已保存', shot.length > 10000, `output/camsketch.png`);
} catch (err) {
  check('验证过程异常', false, String(err?.stack ?? err));
} finally {
  await b.close();
}
const passed = results.filter(r => r.ok).length;
console.log(`\n结果: ${passed}/${results.length} 通过`);
process.exit(passed === results.length ? 0 : 1);
