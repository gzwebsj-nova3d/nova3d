import { writeOutputToModuleUrl } from './lib/temp-import.mjs';
import { build } from 'esbuild';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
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
async function createOperatorClient() {
  const result = await build({
    entryPoints: [resolve('packages/xiaomo/src/clients/NativeXiaomoClient.ts')],
    outfile: 'output/xiaomo-native-client.mjs', bundle: true, platform: 'node',
    format: 'esm', target: ['node18'], external: ['node:*'], logLevel: 'silent'
  });
  void result;
  const { NativeXiaomoClient } = await import(
    `file://${resolve('output/xiaomo-native-client.mjs').replaceAll('\\', '/')}`
  );
  return new NativeXiaomoClient();
}
const operatorClient = await createOperatorClient();
const { createSceneServer } = await import(pathToFileURL(resolve('scripts/scene-server.mjs')).href);
const IMAGE_PATH = process.env.NOVA_INTERIOR_IMAGE
  || 'C:/Users/Administrator/Downloads/现代简约客厅_FCG6604718181514.jpg';
const LLM_URL = process.env.LLM_BASE_URL || 'http://127.0.0.1:11434/v1';
const LLM_MODEL = process.env.LLM_VISION_MODEL || 'qwen2.5-vl';
let failed = 0;
function check(name, ok, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
}
const service = await createSceneServer({
  xiaomoModule,
  operatorClient,
  staticDir: resolve('examples/web/public'),
  port: 5185
});
const b = new Browser({ viewport: { width: 1280, height: 800 } });
const errors = [];
b.onConsole?.((msg) => { if (msg.type === 'error') errors.push(msg.text); });
await b.launch();
try {
  const health = await fetch(`${LLM_URL.replace(/\/v1$/, '')}/health`).catch(() => null);
  check('远程 4060 视觉模型服务可达', !!health && health.status === 200, health ? `HTTP ${health.status}` : '不可达');
  const bytes = readFileSync(IMAGE_PATH);
  const image = `data:image/jpeg;base64,${bytes.toString('base64')}`;
  const started = Date.now();
  const response = await fetch(`${service.url}/api/vision/interior-scene`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image,
      visionModel: LLM_MODEL,
      remote: { baseUrl: LLM_URL, model: LLM_MODEL, timeoutMs: 420000 }
    })
  });
  const result = await response.json();
  check('远程视觉推理返回室内场景计划', response.status === 200,
    `${Math.round((Date.now() - started) / 1000)}s | ${JSON.stringify(result).slice(0, 400)}`);
  if (response.status !== 200) throw new Error(result.error || `HTTP ${response.status}`);
  const scene = result.scene;
  check('场景使用远程视觉模型', result.model === LLM_MODEL && result.source === 'vision+operators',
    `model=${result.model} source=${result.source}`);
  check('场景包含足够多的室内部件', scene?.objects?.length >= 10, `${scene?.objects?.length ?? 0} 个部件`);
  check('场景带有图片描述', !!result.visionDescription, String(result.visionDescription || '').slice(0, 120));
  const kinds = new Set((scene?.objects ?? []).map((object) => object.geometry));
  check('场景使用多种几何体', kinds.size >= 2, [...kinds].join(','));
  await b.navigate(`${service.url}/?gpu=default`);
  await b.wait(3200);
  const applied = await b.evaluate(`(() => {
    const scene = ${JSON.stringify(scene)};
    window.nova.applyScene(scene);
    const c = window.nova.controls;
    c.setViewFrame({ x: 0, y: 1.5, z: -0.4 }, 0, Math.PI / 2 - 0.06, ${Number(scene.cameraDistance || 11)});
    window.nova.engine.renderOnce();
    return { objects: window.nova.lastGeneration?.scene?.objects?.length ?? 0 };
  })()`);
  check('页面应用远程推理场景', applied.objects === scene.objects.length, JSON.stringify(applied));
  await b.wait(1200);
  const rendered = await b.evaluate(`(() => {
    const pool = window.nova.engine.scene?.children?.length ?? 0;
    const c = window.nova.controls;
    return {
      distance: c.distance,
      azimuth: c.azimuth,
      polar: c.polar,
      pool,
      background: window.nova.engine.world.clearColor?.toHexString?.() || ''
    };
  })()`);
  check('相机已对准室内场景', rendered.distance >= 8 && rendered.distance <= 16 && Math.abs(rendered.azimuth) < 0.05,
    JSON.stringify(rendered));
  const png = await b.screenshot('png');
  if (png) writeFileSync('output/remote-vision-livingroom.png', Buffer.from(png, 'base64'));
  writeFileSync('output/remote-vision-livingroom.json', JSON.stringify({
    image: IMAGE_PATH,
    model: result.model,
    elapsedMs: result.elapsedMs,
    description: result.visionDescription,
    scene,
    diagnostics: result.diagnostics,
    rendered
  }, null, 2));
  check('无控制台错误', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await b.close();
  await service.close();
}
console.log(failed ? `\nFAILED ${failed}` : '\nALL PASS');
process.exit(failed ? 1 : 0);
