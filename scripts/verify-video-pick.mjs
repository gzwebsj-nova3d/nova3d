import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:5173/video.html?gpu=default';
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
await b.wait(2500);
try {
  await b.evaluate(`document.getElementById('video-stage').click()`);
  await b.wait(800);
  const sections = await b.evaluate(`(() => {
    const heads = [...document.querySelectorAll('#video-pick-list .pick-section')].map((n) => n.textContent);
    const rows = document.querySelectorAll('#video-pick-list .model-row-item').length;
    return { heads, rows };
  })()`);
  const headText = sections.heads.join(' / ');
  check('物体列表有场景与演员段', sections.heads.some((h) => h.includes('场景')) && sections.heads.some((h) => h.includes('演员')) && sections.rows > 0,
    `${headText} · ${sections.rows} 行`);
  await b.evaluate(`document.querySelector('#video-pick-list .model-row-item').click()`);
  await b.wait(200);
  const sel = await b.evaluate(`(() => {
    const info = document.getElementById('video-pick-info').textContent;
    const hasSelectedRow = !!document.querySelector('#video-pick-list .model-row-item.selected');
    const stageSel = window.__videoStage?.getSelected();
    return { info, hasSelectedRow, stageSel };
  })()`);
  check('列表选中 → 舞台联动', sel.hasSelectedRow && sel.stageSel?.index === 0 && sel.stageSel?.kind === 'object',
    `${sel.info} · kind=${sel.stageSel?.kind} index=${sel.stageSel?.index}`);
  check('选中物体视口高亮生效', await b.evaluate(`!!window.__videoStage?.isHighlighted()`));
  const pickEvent = await b.evaluate(`(async () => {
    const canvasEl = document.getElementById('video-stage-3d');
    const rect = canvasEl.getBoundingClientRect();
    let detail = 'none';
    canvasEl.addEventListener('stagepick', (e) => { detail = JSON.stringify(e.detail); });
    const opts = { bubbles: true, cancelable: true, pointerId: 9, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
    canvasEl.dispatchEvent(new PointerEvent('pointerdown', opts));
    canvasEl.dispatchEvent(new PointerEvent('pointerup', opts));
    await new Promise((resolve) => setTimeout(resolve, 250));
    const after = window.__videoStage?.getSelected();
    return { detail, after };
  })()`);
  const fired = pickEvent.detail !== 'none';
  check('视口点击触发拾取事件', fired,
    `detail=${pickEvent.detail?.slice(0, 60)} · after=${JSON.stringify(pickEvent.after)}`);
  await b.evaluate(`document.getElementById('video-pick-clear').click()`);
  await b.wait(200);
  const cleared = await b.evaluate(`(() => ({
    stageSel: window.__videoStage?.getSelected(),
    rows: !!document.querySelector('#video-pick-list .model-row-item.selected'),
    info: document.getElementById('video-pick-info').textContent
  }))()`);
  check('取消选中干净', !cleared.stageSel && !cleared.rows && cleared.info.includes('点击物体'),
    JSON.stringify(cleared.stageSel));
  check('取消选中后高亮清除', !(await b.evaluate(`!!window.__videoStage?.isHighlighted()`)));
  await b.evaluate(`(() => {
    const heads = [...document.querySelectorAll('#video-pick-list .pick-section')];
    const actorHead = heads.find((n) => n.textContent.includes('演员'));
    let row = actorHead.nextElementSibling;
    while (row && !row.classList.contains('model-row-item')) row = row.nextElementSibling;
    row?.click();
  })()`);
  await b.wait(200);
  const actorSel = await b.evaluate(`(() => {
    const s = window.__videoStage?.getSelected();
    return { kind: s?.kind, label: s?.label, info: document.getElementById('video-pick-info').textContent };
  })()`);
  check('演员选中带名字', actorSel.kind === 'actor' && !!actorSel.label,
    `${actorSel.label} · ${actorSel.info}`);
  writeFileSync('output/video-pick.png', Buffer.from(await b.screenshot(), 'base64'));
  const errors = b.console.filter((c) => c.type === 'error').map((c) => c.text.slice(0, 150));
  check('零控制台错误', errors.length === 0, errors.join(' | ').slice(0, 120));
} catch (error) {
  check('执行异常', false, String(error).slice(0, 160));
} finally {
  await b.close();
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}
