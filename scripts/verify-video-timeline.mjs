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
  results.push({ name, ok });
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const b = new Browser();
await b.launch();
try {
  await b.navigate(url);
  await b.wait(2500);
  await b.evaluate(`document.getElementById('video-stage').click()`);
  await b.wait(600);
  const ruler = await b.evaluate(`(() => {
    const body = document.querySelector('#video-timeline .tl-body');
    const ticks = [...document.querySelectorAll('#video-timeline .tl-tick')].map((t) => t.textContent);
    const playhead = document.querySelector('#video-timeline .tl-playhead');
    const chip = document.querySelector('#video-timeline .tl-frame-chip');
    const clips = document.querySelectorAll('#video-timeline .tl-clip').length;
    return JSON.stringify({ hasBody: !!body, ticks: ticks.slice(0, 5), tickCount: ticks.length,
      chip: chip?.textContent, clips, playheadLeft: playhead?.style.left });
  })()`);
  const r = JSON.parse(ruler);
  check('时间轴铺设（标尺+刻度）', r.hasBody && r.tickCount > 0, `刻度: ${r.ticks.join(' | ')} …共${r.tickCount}`);
  check('播放头帧号签显示', r.chip === 'F1', `chip=${r.chip}`);
  check('初始片段条渲染', r.clips > 0, `${r.clips} 个片段`);
  const drag = await b.evaluate(`(async () => {
    const body = document.querySelector('#video-timeline .tl-body');
    const rect = body.getBoundingClientRect();
    const fire = (type, x) => body.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, clientX: x, clientY: rect.top + rect.height / 2 }));
    const before = document.getElementById('video-frame').textContent;
    fire('pointerdown', rect.left + rect.width * 0.5);
    fire('pointermove', rect.left + rect.width * 0.75);
    fire('pointerup', rect.left + rect.width * 0.75);
    await new Promise((resolve) => setTimeout(resolve, 150));
    const after = document.getElementById('video-frame').textContent;
    const playhead = document.querySelector('#video-timeline .tl-playhead');
    const chip = document.querySelector('#video-timeline .tl-frame-chip');
    return JSON.stringify({ before, after, playheadLeft: playhead?.style.left, chip: chip?.textContent });
  })()`);
  const d = JSON.parse(drag);
  check('拖拽播放头走帧', d.before !== d.after && d.chip !== 'F1', `${d.before} → ${d.after}，签=${d.chip}，头=${d.playheadLeft}`);
  const moveClip = await b.evaluate(`(async () => {
    const body = document.querySelector('#video-timeline .tl-body');
    const node = document.querySelector('#video-timeline .tl-clip');
    const clipId = node.dataset.clipId;
    const startLeft = parseFloat(node.style.left);
    const rect = node.getBoundingClientRect();
    const bodyRect = body.getBoundingClientRect();
    const x0 = rect.left + rect.width * 0.5;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x0, y).closest('.tl-clip');
    const x1 = bodyRect.left + bodyRect.width * 0.08 + rect.width * 0.5;
    hit.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 8, clientX: x0, clientY: y }));
    body.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, pointerId: 8, clientX: x1, clientY: y }));
    body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 8, clientX: x1, clientY: y }));
    await new Promise((resolve) => setTimeout(resolve, 250));
    const node2 = document.querySelector('#video-timeline .tl-clip[data-clip-id="' + clipId + '"]');
    return JSON.stringify({ clipId, leftBefore: startLeft, leftAfter: parseFloat(node2?.style.left ?? 'NaN'), selected: node2?.classList.contains('selected') });
  })()`);
  const m = JSON.parse(moveClip);
  check('拖动片段换位', m.leftAfter > m.leftBefore, `${m.clipId} left ${m.leftBefore.toFixed(1)}% → ${m.leftAfter.toFixed(1)}%`);
  check('拖动后保持选中', m.selected === true);
  const split = await b.evaluate(`(async () => {
    const body = document.querySelector('#video-timeline .tl-body');
    const node = document.querySelector('#video-timeline .tl-clip');
    const rect = node.getBoundingClientRect();
    const fire = (type, x) => body.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, clientX: x, clientY: rect.top + rect.height / 2 }));
    fire('pointerdown', rect.left + rect.width * 0.5);
    fire('pointerup', rect.left + rect.width * 0.5);
    await new Promise((resolve) => setTimeout(resolve, 120));
    const before = document.querySelectorAll('#video-timeline .tl-clip').length;
    const label = document.getElementById('video-frame').textContent;
    document.querySelector('#video-timeline .tl-tools button').click();
    await new Promise((resolve) => setTimeout(resolve, 250));
    const after = document.querySelectorAll('#video-timeline .tl-clip').length;
    const logText = document.getElementById('video-log').textContent;
    return JSON.stringify({ label, before, after, logged: logText.includes('分割') });
  })()`);
  const s = JSON.parse(split);
  check('播放头分割片段数 +1', s.after === s.before + 1, `${s.before} → ${s.after}（播放头在 ${s.label}）`);
  check('分割写入运行日志', s.logged === true);
  const validate = await b.evaluate(`document.getElementById('out-edit').textContent`);
  check('剪辑台校验无重叠告警', !validate.includes('重叠'), validate.split('\\n').filter((l) => l.includes('⚠')).slice(0, 2).join(' / ') || '无告警');
  const shot = await b.screenshot();
  writeFileSync('output/video-timeline.png', Buffer.from(shot, 'base64'));
  console.log('截图已保存 output/video-timeline.png');
} finally {
  await b.close();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n结果：${results.length - failed.length}/${results.length} 项通过`);
process.exit(failed.length ? 1 : 0);
