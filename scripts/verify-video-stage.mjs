import { build } from 'esbuild';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const ENTRY = join(ROOT, 'packages', 'testing', 'src', 'index.ts');
const tempDir = mkdtempSync(join(tmpdir(), 'nova-video-verify-'));
const outfile = join(tempDir, 'testing.mjs');
try {
  await build({
    entryPoints: [ENTRY],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node22'],
    external: ['node:*'],
    logLevel: 'silent'
  });
  const testing = await import(`file://${outfile.replace(/\\/g, '/')}`);
  const browser = new testing.Browser();
  await browser.launch();
  await browser.navigate(process.argv[2] ?? 'http://localhost:5173/video.html');
  await new Promise((r) => setTimeout(r, 2500));
  await browser.evaluate(`(() => {
    document.getElementById('video-stage').click();
    return true;
  })()`);
  await new Promise((r) => setTimeout(r, 2000));
  const state = await browser.evaluate(`(() => ({
    frameLabel: document.getElementById('video-frame')?.textContent ?? '',
    stage3dVisible: !document.getElementById('video-stage-3d')?.hidden,
    stage3dSize: (() => {
      const c = document.getElementById('video-stage-3d');
      return c ? [c.clientWidth, c.clientHeight] : null;
    })(),
    view3dToggled: document.getElementById('video-view-3d')?.classList.contains('toggled') ?? false,
    followToggled: document.getElementById('video-follow')?.classList.contains('toggled') ?? false,
    status: document.getElementById('video-status')?.textContent ?? ''
  }))()`);
  console.log('运行时状态:', JSON.stringify(state, null, 2));
  const base64 = await browser.screenshot('png');
  const shotPath = join(ROOT, 'output', 'video-stage-check.png');
  testing.saveScreenshot(base64, shotPath);
  const image = testing.decodePNG(Buffer.from(base64, 'base64'));
  const stats = testing.analyzePixels(image);
  console.log('像素统计:', JSON.stringify(stats, null, 2));
  const errors = browser.errors ?? [];
  const consoleLines = (browser.console ?? []).slice(-15);
  if (consoleLines.length) {
    console.log('控制台（最后 15 条）:');
    for (const line of consoleLines) console.log(`  [${line.type}] ${String(line.text).slice(0, 300)}`);
  }
  if (errors.length) {
    console.log('页面错误:');
    for (const e of errors) console.log('  ! ' + String(e).slice(0, 600));
  }
  const failures = [];
  if (!state.stage3dVisible) failures.push('3D 舞台画布不可见');
  if (!state.stage3dSize || state.stage3dSize[0] < 100) failures.push('3D 舞台画布尺寸异常');
  if (!state.view3dToggled) failures.push('3D 舞台视图未激活');
  if (stats.uniqueColors < 12) failures.push(`画面颜色过少（${stats.uniqueColors}），疑似黑屏`);
  for (const line of consoleLines) {
    if (line.type === 'error') failures.push(`控制台错误: ${String(line.text).slice(0, 200)}`);
  }
  if (failures.length) {
    console.log('\n===== 验证失败 =====');
    for (const f of failures) console.log('✗ ' + f);
    process.exitCode = 1;
  } else {
    console.log('\n✓ 视频工作台 3D 舞台验证通过：画布可见、画面有内容、无控制台错误');
  }
} catch (err) {
  console.error('[verify-video] 验证失败:', err);
  process.exit(1);
} finally {
  try {
    rmSync(tempDir, { recursive: true, force: true });
  } catch {
  }
}
