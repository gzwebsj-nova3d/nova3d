import { build } from 'esbuild';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const prompt = process.argv[2] ?? '雪人';
const forceValidate = process.argv.slice(3).includes('--validate');
const presetArg = process.argv.slice(3).find((arg) => arg.startsWith('--preset='));
const requestedPreset = presetArg ? presetArg.slice('--preset='.length) : (forceValidate ? 'template' : 'llm');
const preset = requestedPreset === 'template' ? 'template' : 'llm';
const tempDir = mkdtempSync(join(tmpdir(), 'nova-template-smoke-'));
const outfile = join(tempDir, 'smoke.mjs');
const source = `
import { createTemplateScene, enhanceGeneratedScene } from '@nova3d/xiaomo';
import { validateGeneratedScene } from '@nova3d/xiaomo/data';
import {
  Engine, NullPlatform, buildScene, convertGeneratedScene,
  projectSceneToMeshPool, validateSceneSpec
} from '@nova3d/engine';

function sceneExtent(objects) {
  const axis = (i) => ({
    min: Math.round(Math.min(...objects.map((o) => o.position[i] - o.scale[i] / 2)) * 100) / 100,
    max: Math.round(Math.max(...objects.map((o) => o.position[i] + o.scale[i] / 2)) * 100) / 100
  });
  return { x: axis(0), y: axis(1), z: axis(2) };
}

export async function run(prompt, options = {}) {
  const preset = options.preset === 'template' ? 'template' : 'llm';
  const timings = {};
  let t = performance.now();
  const scene = createTemplateScene(prompt);
  if (!scene) throw new Error('模板未命中: ' + prompt);
  const enhanced = enhanceGeneratedScene(scene);
  // 校验器同时提供 llm（紧凑 diorama）与 template（内置模板宽边界）两种预设。
  // 默认仍走原生模板路径；--validate 时用指定预设真正构建，便于对照差异。
  const schemaChecked = validateGeneratedScene(enhanced, { maxObjects: 128, preset });
  const clampedComponents = { position: 0, scale: 0, rotation: 0 };
  const clampDiffs = [];
  enhanced.objects.forEach((object, index) => {
    const checked = schemaChecked.objects[index];
    if (!checked) return;
    const diff = { index, geometry: object.geometry };
    for (const field of ['position', 'scale', 'rotation']) {
      const changed = [];
      object[field].forEach((value, axis) => {
        if (value !== checked[field][axis]) {
          changed.push({ axis: 'xyz'[axis], before: value, after: checked[field][axis] });
          clampedComponents[field]++;
        }
      });
      if (changed.length) diff[field] = changed;
    }
    if (diff.position || diff.scale || diff.rotation) clampDiffs.push(diff);
  });
  const clampedObjects = clampDiffs.length;
  // 真实模板路径不经过校验器；--validate 强制走校验后的数据，用于观察预设影响。
  const pipelineInput = options.forceValidate ? schemaChecked : enhanced;
  timings.templateMs = Math.round((performance.now() - t) * 100) / 100;

  t = performance.now();
  const conversion = convertGeneratedScene(pipelineInput, { maxObjects: 128 });
  const specCheck = validateSceneSpec(conversion.spec);
  timings.convertMs = Math.round((performance.now() - t) * 100) / 100;

  t = performance.now();
  const projection = projectSceneToMeshPool(pipelineInput, { maxObjects: 128 });
  timings.projectMs = Math.round((performance.now() - t) * 100) / 100;

  let renderCalls = 0;
  let maxItems = 0;
  let disposeCalls = 0;
  let updateCalls = 0;
  let afterRenderCalls = 0;
  const stats = { drawCalls: 0, triangles: 0, culled: 0, gpuObjects: 0, frameTimeMs: 0 };
  const rendererFactory = () => ({
    backendName: 'HeadlessFake',
    initialized: true,
    capabilities: {
      glVersion: 0, maxTextureSize: 0, maxVertexAttributes: 0,
      floatTextures: false, vertexArrayObjects: false,
      instancing: false, uint32Indices: false
    },
    stats,
    init: () => true,
    resize: () => {},
    render(frame) {
      renderCalls++;
      maxItems = Math.max(maxItems, frame.items.length);
      stats.drawCalls = frame.items.length;
    },
    disposeGeometry: () => {},
    disposeMaterial: () => {},
    disposeAll: () => { disposeCalls++; },
    setScissor: () => {}
  });

  t = performance.now();
  const engine = new Engine({
    platform: new NullPlatform(),
    rendererFactory,
    frustumCulling: false
  });
  const disposeEvents = [];
  engine.events.on('dispose', () => disposeEvents.push('dispose'));
  engine.events.on('afterRender', () => { afterRenderCalls++; });

  await engine.init();
  const buildReport = buildScene(engine.world, conversion.spec);
  timings.buildMs = Math.round((performance.now() - t) * 100) / 100;

  // 模拟业务层每帧动画回调，驱动 world 里的 mesh 节点
  const meshes = engine.world.root.children.filter((node) => node.mesh);
  const cancelUpdate = engine.onUpdate(() => {
    updateCalls++;
    for (const node of meshes) node.transform.rotateY(0.01);
  });

  t = performance.now();
  engine.start();
  await new Promise((done) => setTimeout(done, 120));
  engine.stop();
  engine.renderOnce();
  timings.loopMs = Math.round((performance.now() - t) * 100) / 100;

  cancelUpdate();
  engine.dispose();

  return {
    prompt,
    mode: options.forceValidate ? 'validated' : 'template-native',
    title: pipelineInput.title,
    objectCount: pipelineInput.objects.length,
    extent: sceneExtent(pipelineInput.objects),
    geometryTypes: [...new Set(pipelineInput.objects.map((o) => o.geometry))],
    animationTypes: [...new Set(pipelineInput.objects.map((o) => o.animation))],
    validation: {
      specOk: specCheck.ok,
      specErrors: specCheck.errors,
      adapterWarnings: conversion.warnings,
      buildSkipped: buildReport.skipped,
      buildWarnings: buildReport.warnings,
      schemaClampedObjects: clampedObjects
    },
    schema: {
      preset,
      forceValidate: !!options.forceValidate,
      clampedObjects,
      clampedComponents,
      truncatedObjects: Math.max(0, enhanced.objects.length - schemaChecked.objects.length),
      examples: clampDiffs.slice(0, 12),
      allDiffs: clampDiffs
    },
    built: {
      meshes: buildReport.meshes,
      lights: buildReport.lights,
      camera: buildReport.camera,
      poolObjects: projection.objects.length,
      animations: projection.animations.length
    },
    runtime: {
      renderCalls,
      maxItemsInFrame: maxItems,
      updateCalls,
      afterRenderCalls,
      disposeEvents,
      rendererDisposeCalls: disposeCalls,
      engineDisposed: engine.disposed
    },
    timings
  };
}
`;
try {
  await build({
    stdin: { contents: source, resolveDir: ROOT, sourcefile: 'template-scope-smoke.ts', loader: 'ts' },
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: ['node22'],
    external: ['node:*'],
    logLevel: 'silent',
    plugins: [{
      name: 'nova3d-alias',
      setup(builder) {
        builder.onResolve({ filter: /^@nova3d\/(core|platform|renderer-webgl|engine|testing|accel|xiaomo)(\/data)?$/ }, (args) => {
          const isData = args.path.endsWith('/data');
          const pkg = args.path.replace('@nova3d/', '').replace('/data', '');
          return { path: join(ROOT, 'packages', pkg, 'src', isData ? 'data/sceneSchema.ts' : 'index.ts') };
        });
      }
    }]
  });
  const { run } = await import(pathToFileURL(outfile).href);
  const report = await run(prompt, { forceValidate, preset });
  const reportPath = join(ROOT, 'output', 'template-validate-report.json');
  if (forceValidate) {
    mkdirSync(dirname(reportPath), { recursive: true });
    writeFileSync(reportPath, JSON.stringify(report, null, 2));
  }
  const consoleReport = {
    ...report,
    schema: {
      ...report.schema,
      allDiffs: `[${report.schema.allDiffs.length} 项，完整清单见 ${reportPath}]`
    }
  };
  console.log(JSON.stringify(consoleReport, null, 2));
  const problems = [
    ...report.validation.specErrors,
    ...report.validation.adapterWarnings.filter((w) => w.includes('失败') || w.includes('降级')),
    ...report.validation.buildSkipped
  ];
  if (problems.length) {
    console.error('\n[冒烟失败] 校验/构建异常:', problems);
    process.exitCode = 1;
  } else if (report.runtime.renderCalls === 0 || report.runtime.maxItemsInFrame === 0) {
    console.error('\n[冒烟失败] 渲染未收集到可见对象');
    process.exitCode = 1;
  } else {
    console.log('\n[冒烟通过] 模板链路执行正常');
  }
} catch (err) {
  console.error('[冒烟失败]', err);
  process.exitCode = 1;
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
