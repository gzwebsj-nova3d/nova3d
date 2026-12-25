import * as esbuild from 'esbuild';
import { existsSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const args = process.argv.slice(2);
const CLEAN_ONLY = args.includes('--clean');
const BUILD_EXAMPLES = args.includes('--examples');
const BUILD_XIAOMO_EXAMPLE = args.includes('--xiaomo-example');
const BUILD_VIDEO_EXAMPLE = args.includes('--video-example');
const WATCH = args.includes('--watch');
const PACKAGES = [
  'core', 'platform', 'renderer-webgl', 'engine', 'testing', 'accel', 'xiaomo',
  'video', 'neural', 'neural3d', 'mocode-flow'
];
export function aliasPlugin() {
  return {
    name: 'nova3d-alias',
    setup(build) {
      build.onResolve({ filter: /^node:(zlib|fs|fs\/promises)$/ }, () => ({
        path: join(ROOT, 'examples', 'web', 'src', 'nodeStubs.ts')
      }));
      build.onResolve({ filter: /^@nova3d\/[\w-]+(?:\/(?:data|operators|spatial))?$/ }, (args) => {
        const match = /^@nova3d\/([\w-]+)(?:\/(data|operators|spatial))?$/.exec(args.path);
        if (!match) return undefined;
        const [, pkg, sub] = match;
        const entry = sub === 'data' ? join('data', 'sceneSchema.ts')
          : sub === 'operators' ? join('operators', 'index.ts')
          : sub === 'spatial' ? join('spatial', 'entry.ts')
          : 'index.ts';
        return { path: join(ROOT, 'packages', pkg, 'src', entry) };
      });
    }
  };
}
export { ROOT, PACKAGES };
function clean() {
  for (const pkg of PACKAGES) {
    const dist = join(ROOT, 'packages', pkg, 'dist');
    if (existsSync(dist)) {
      rmSync(dist, { recursive: true, force: true });
      console.log(`  清理 packages/${pkg}/dist`);
    }
  }
  const exampleDists = [
    join(ROOT, 'examples', 'web', 'public', 'engine.js'),
    join(ROOT, 'examples', 'web', 'public', 'ai-scene.js'),
    join(ROOT, 'examples', 'web', 'public', 'sketch.js'),
    join(ROOT, 'examples', 'web', 'public', 'camera-sketch.js'),
    join(ROOT, 'examples', 'web', 'public', 'site.js'),
    join(ROOT, 'examples', 'web', 'public', 'bench-compare.js'),
    join(ROOT, 'examples', 'web', 'public', 'game.js'),
    join(ROOT, 'examples', 'web', 'public', 'emberline.js'),
    join(ROOT, 'examples', 'web', 'public', 'tower-defense.js'),
    join(ROOT, 'examples', 'web', 'public', 'video.js'),
    join(ROOT, 'examples', 'miniprogram', 'miniprogram', 'engine'),
    join(ROOT, 'examples', 'minigame', 'engine'),
    join(ROOT, 'examples', 'minigame-defense', 'engine')
  ];
  for (const p of exampleDists) {
    if (existsSync(p)) rmSync(p, { recursive: true, force: true });
  }
}
async function buildPackage(name, { minify = false, format = 'esm' } = {}) {
  const pkgDir = join(ROOT, 'packages', name);
  const entry = join(pkgDir, 'src', 'index.ts');
  if (!existsSync(entry)) {
    console.warn(`  跳过 ${name}（无 src/index.ts）`);
    return;
  }
  const outdir = join(pkgDir, 'dist', 'esm');
  const isNodePackage = name === 'testing' || name === 'xiaomo' || name === 'neural3d' || name === 'mocode-flow';
  await esbuild.build({
    entryPoints: [entry],
    outfile: join(outdir, 'index.js'),
    bundle: true,
    format,
    platform: isNodePackage ? 'node' : 'neutral',
    target: isNodePackage ? [name === 'testing' ? 'node22' : 'node18'] : [name === 'neural' ? 'es2020' : 'es2018'],
    sourcemap: true,
    minify,
    external: ['@nova3d/*'],
    logLevel: 'warning'
  });
  console.log(`  ✓ ${name} → dist/esm/index.js`);
  if (name === 'xiaomo') {
    const dataEntry = join(pkgDir, 'src', 'data', 'sceneSchema.ts');
    await esbuild.build({
      entryPoints: [dataEntry],
      outfile: join(outdir, 'data', 'sceneSchema.js'),
      bundle: true,
      format,
      platform: 'neutral',
      target: ['es2018'],
      sourcemap: true,
      minify,
      external: ['@nova3d/*'],
      logLevel: 'warning'
    });
    console.log('  ✓ xiaomo/data → dist/esm/data/sceneSchema.js');
    const operatorsEntry = join(pkgDir, 'src', 'operators', 'index.ts');
    await esbuild.build({
      entryPoints: [operatorsEntry],
      outfile: join(outdir, 'operators', 'index.js'),
      bundle: true,
      format,
      platform: 'neutral',
      target: ['es2018'],
      sourcemap: true,
      minify,
      external: ['@nova3d/*'],
      logLevel: 'warning'
    });
    console.log('  ✓ xiaomo/operators → dist/esm/operators/index.js');
    const spatialEntry = join(pkgDir, 'src', 'spatial', 'entry.ts');
    await esbuild.build({
      entryPoints: [spatialEntry],
      outfile: join(outdir, 'spatial', 'entry.js'),
      bundle: true,
      format,
      platform: 'neutral',
      target: ['es2018'],
      sourcemap: true,
      minify,
      external: ['@nova3d/*'],
      logLevel: 'warning'
    });
    console.log('  ✓ xiaomo/spatial → dist/esm/spatial/entry.js');
    const nativeEntry = join(pkgDir, 'src', 'clients', 'NativeXiaomoClient.ts');
    await esbuild.build({
      entryPoints: [nativeEntry],
      outfile: join(outdir, 'clients', 'NativeXiaomoClient.js'),
      bundle: true,
      format,
      platform: 'node',
      target: ['node18'],
      sourcemap: true,
      minify,
      external: ['@nova3d/*'],
      logLevel: 'warning'
    });
    console.log('  ✓ xiaomo/native → dist/esm/clients/NativeXiaomoClient.js');
  }
}
async function buildExamples() {
  const webEntry = join(ROOT, 'examples', 'web', 'src', 'main.ts');
  if (existsSync(webEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'engine.js');
    await esbuild.build({
      entryPoints: [webEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log(`  ✓ web demo → examples/web/public/engine.js`);
  }
  const aiEntry = join(ROOT, 'examples', 'web', 'src', 'ai-scene.ts');
  if (existsSync(aiEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'ai-scene.js');
    await esbuild.build({
      entryPoints: [aiEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log(`  ✓ AI scene demo → examples/web/public/ai-scene.js`);
  }
  const sketchEntry = join(ROOT, 'examples', 'web', 'src', 'sketch3d.ts');
  if (existsSync(sketchEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'sketch.js');
    await esbuild.build({
      entryPoints: [sketchEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log('  ✓ sketch3d demo → examples/web/public/sketch.js');
  }
  const camSketchEntry = join(ROOT, 'examples', 'web', 'src', 'cameraSketch.ts');
  if (existsSync(camSketchEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'camera-sketch.js');
    await esbuild.build({
      entryPoints: [camSketchEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log('  ✓ camsketch demo → examples/web/public/camera-sketch.js');
  }
  const siteEntry = join(ROOT, 'examples', 'web', 'src', 'siteHero.ts');
  if (existsSync(siteEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'site.js');
    await esbuild.build({
      entryPoints: [siteEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log('  ✓ site hero → examples/web/public/site.js');
  }
  const benchEntry = join(ROOT, 'examples', 'web', 'src', 'bench-compare.ts');
  if (existsSync(benchEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'bench-compare.js');
    await esbuild.build({
      entryPoints: [benchEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log('  ✓ bench compare → examples/web/public/bench-compare.js');
  }
  const gameEntry = join(ROOT, 'examples', 'web', 'src', 'game', 'main.ts');
  if (existsSync(gameEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'game.js');
    await esbuild.build({
      entryPoints: [gameEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log('  ✓ 3D game demo → examples/web/public/game.js');
  }
  const tdEntry = join(ROOT, 'examples', 'web', 'src', 'towerDefense.ts');
  if (existsSync(tdEntry)) {
    await esbuild.build({
      entryPoints: [tdEntry],
      outfile: join(ROOT, 'examples', 'web', 'public', 'tower-defense.js'),
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log(`  ✓ tower defense demo → examples/web/public/tower-defense.js`);
  }
  const videoEntry = join(ROOT, 'examples', 'web', 'src', 'videoConsole.ts');
  if (existsSync(videoEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'video.js');
    await esbuild.build({
      entryPoints: [videoEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log(`  ✓ video console → examples/web/public/video.js`);
  }
  const neuralDemoEntry = join(ROOT, 'examples', 'web', 'src', 'neural-demo.ts');
  if (existsSync(neuralDemoEntry)) {
    const outfile = join(ROOT, 'examples', 'web', 'public', 'neural-demo.js');
    await esbuild.build({
      entryPoints: [neuralDemoEntry],
      outfile,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      minify: false,
      plugins: [aliasPlugin()],
      external: ['node:fs/promises', 'node:zlib', 'node:fs'],
      logLevel: 'warning'
    });
    console.log(`  ✓ neural3d demo → examples/web/public/neural-demo.js`);
    const workerEntry = join(ROOT, 'packages', 'neural3d', 'src', 'workers', 'ddpdmWorker.ts');
    const workerOut = join(ROOT, 'examples', 'web', 'public', 'neural3d', 'ddpdmWorker.js');
    await esbuild.build({
      entryPoints: [workerEntry],
      outfile: workerOut,
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      sourcemap: true,
      logLevel: 'warning'
    });
    console.log(`  ✓ ddpdm worker → examples/web/public/neural3d/ddpdmWorker.js`);
    mkdirSync(join(ROOT, 'examples', 'web', 'public', 'neural3d'), { recursive: true });
    for (const f of ['text.f16.nbw', 'text.nbw', 'image.nbw']) {
      const src = join(ROOT, 'packages', 'neural3d', 'weights', f);
      if (existsSync(src)) copyFileSync(src, join(ROOT, 'examples', 'web', 'public', 'neural3d', f));
      console.log(`  ✓ weights ${f}${existsSync(src) ? '' : '（缺失，跳过）'} → examples/web/public/neural3d/`);
    }
  }
  const mpEntry = join(ROOT, 'examples', 'miniprogram', 'src', 'showcase.ts');
  if (existsSync(mpEntry)) {
    const outdir = join(ROOT, 'examples', 'miniprogram', 'miniprogram', 'engine');
    mkdirSync(outdir, { recursive: true });
    await esbuild.build({
      entryPoints: [mpEntry],
      outfile: join(outdir, 'index.js'),
      bundle: true,
      format: 'cjs',
      platform: 'neutral',
      target: ['es2018'],
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log(`  ✓ miniprogram showcase → examples/miniprogram/miniprogram/engine/index.js`);
  }
  const mgEntry = join(ROOT, 'examples', 'minigame', 'src', 'main.ts');
  if (existsSync(mgEntry)) {
    const outdir = join(ROOT, 'examples', 'minigame', 'engine');
    mkdirSync(outdir, { recursive: true });
    await esbuild.build({
      entryPoints: [mgEntry],
      outfile: join(outdir, 'index.js'),
      bundle: true,
      format: 'cjs',
      platform: 'neutral',
      target: ['es2018'],
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log(`  ✓ minigame demo → examples/minigame/engine/index.js`);
  }
  const emberWebEntry = join(ROOT, 'examples', 'minigame-defense', 'src', 'web-preview.ts');
  if (existsSync(emberWebEntry)) {
    await esbuild.build({
      entryPoints: [emberWebEntry],
      outfile: join(ROOT, 'examples', 'web', 'public', 'emberline.js'),
      bundle: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2018'],
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log(`  ✓ emberline web preview → examples/web/public/emberline.js`);
  }
  const defenseEntry = join(ROOT, 'examples', 'minigame-defense', 'src', 'main.ts');
  if (existsSync(defenseEntry)) {
    const outdir = join(ROOT, 'examples', 'minigame-defense', 'engine');
    mkdirSync(outdir, { recursive: true });
    await esbuild.build({
      entryPoints: [defenseEntry],
      outfile: join(outdir, 'index.js'),
      bundle: true,
      format: 'cjs',
      platform: 'neutral',
      target: ['es2018'],
      plugins: [aliasPlugin()],
      logLevel: 'warning'
    });
    console.log(`  ✓ emberline defense → examples/minigame-defense/engine/index.js`);
  }
}
async function buildXiaomoExample() {
  const entry = join(ROOT, 'examples', 'xiaomo', 'src', 'main.ts');
  const outfile = join(ROOT, 'examples', 'xiaomo', 'dist', 'main.js');
  await esbuild.build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node18'],
    sourcemap: true,
    plugins: [aliasPlugin()],
    logLevel: 'warning'
  });
  console.log('  ✓ xiaomo demo → examples/xiaomo/dist/main.js');
}
async function buildVideoExample() {
  const entry = join(ROOT, 'examples', 'video', 'src', 'main.ts');
  const outfile = join(ROOT, 'examples', 'video', 'dist', 'main.js');
  await esbuild.build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node18'],
    sourcemap: true,
    plugins: [aliasPlugin()],
    logLevel: 'warning'
  });
  console.log('  ✓ video demo → examples/video/dist/main.js');
}
async function main() {
  console.log('\n[Nova3D] 构建开始\n');
  if (CLEAN_ONLY) {
    clean();
    console.log('\n[Nova3D] 清理完成\n');
    return;
  }
  for (const pkg of PACKAGES) {
    await buildPackage(pkg);
  }
  if (BUILD_EXAMPLES) {
    await buildExamples();
  }
  if (BUILD_XIAOMO_EXAMPLE) {
    await buildXiaomoExample();
  }
  if (BUILD_VIDEO_EXAMPLE) {
    await buildVideoExample();
  }
  console.log('\n[Nova3D] 构建完成');
  console.log('  类型声明需单独生成：npm run typecheck\n');
}
main().catch((err) => {
  console.error('[Nova3D] 构建失败:', err);
  process.exit(1);
});