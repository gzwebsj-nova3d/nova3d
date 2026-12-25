import { writeOutputToModuleUrl } from './lib/temp-import.mjs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { createSceneServer } from './scene-server.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = join(ROOT, 'examples', 'web', 'public');
const PORT = Number(process.env.PORT ?? 5173);
async function loadXiaomoModule() {
  const result = await esbuild.build({
    entryPoints: [join(ROOT, 'packages', 'xiaomo', 'src', 'index.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: ['node18'],
    external: ['node:*'],
    write: false,
    logLevel: 'silent'
  });
  const code = result.outputFiles[0].text;
  return import(writeOutputToModuleUrl(code, 'dev-entry'));
}
function sourceAliasPlugin() {
  const names = [
    'core', 'platform', 'renderer-webgl', 'engine', 'testing', 'accel', 'xiaomo',
    'game-engine', 'game-ai', 'game-content', 'video'
  ];
  const entries = Object.fromEntries(
    names.flatMap((name) => [
      [`@nova3d/${name}`, join(ROOT, 'packages', name, 'src', 'index.ts')],
      ...(name === 'xiaomo'
        ? [
            ['@nova3d/xiaomo/data', join(ROOT, 'packages', name, 'src', 'data', 'sceneSchema.ts')],
            ['@nova3d/xiaomo/operators', join(ROOT, 'packages', name, 'src', 'operators', 'index.ts')],
            ['@nova3d/xiaomo/spatial', join(ROOT, 'packages', name, 'src', 'spatial', 'entry.ts')]
          ]
        : [])
    ])
  );
  return {
    name: 'nova3d-source-alias',
    setup(build) {
      build.onResolve({ filter: /^node:(zlib|fs|fs\/promises)$/ }, () => ({
        path: join(ROOT, 'examples', 'web', 'src', 'nodeStubs.ts')
      }));
      build.onResolve({ filter: /^@nova3d\/[\w-]+(?:\/(?:data|operators|spatial))?$/ }, (args) => ({
        path: entries[args.path]
      }));
    }
  };
}
const xiaomoModule = await loadXiaomoModule();
async function loadNativeClientModule() {
  const outfile = join(ROOT, 'output', 'xiaomo-native-client.mjs');
  await esbuild.build({
    entryPoints: [join(ROOT, 'packages', 'xiaomo', 'src', 'clients', 'NativeXiaomoClient.ts')],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: ['node18'],
    external: ['node:*'],
    logLevel: 'silent'
  });
  return import(`file://${outfile.replaceAll('\\', '/')}`);
}
async function createOperatorClient() {
  let NativeXiaomoClient;
  try {
    ({ NativeXiaomoClient } = await loadNativeClientModule());
  } catch (error) {
    throw new Error(
      '[Nova3D] 加载 xiaomo.node 原生模块失败。请在项目根目录重新编译：\n' +
      '  npm run xiaomo:native:build\n' +
      '原始错误：' + (error instanceof Error ? error.message : String(error))
    );
  }
  if (!process.env.XIAOMO_MODEL) return new NativeXiaomoClient();
  const native = new NativeXiaomoClient();
  const { XiaomoClient } = xiaomoModule;
  const exeFallback = new XiaomoClient({
    operatorExecutable: join(ROOT, 'output', 'xiaomo-core.exe')
  });
  return {
    tensor: (...args) => native.tensor(...args),
    tensorWithTrace: (...args) => native.tensorWithTrace(...args),
    renderRows: (...args) => native.renderRows(...args),
    rasterizeRows: (...args) => native.rasterizeRows(...args),
    infer: (...args) => exeFallback.infer(...args)
  };
}
const operatorClient = await createOperatorClient();
const service = await createSceneServer({
  xiaomoModule,
  operatorClient,
  staticDir: PUBLIC_DIR,
  rootDir: ROOT,
  port: PORT,
  host: '0.0.0.0'
});
const sharedBuildOpts = {
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2018'],
  sourcemap: true,
  logLevel: 'info',
  plugins: [
    sourceAliasPlugin(),
    {
      name: 'reload-notifier',
      setup(build) {
        build.onEnd((result) => {
          if (result.errors.length === 0) service.notifyReload();
        });
      }
    }
  ]
};
await Promise.all([
  esbuild.context({
    ...sharedBuildOpts,
    entryPoints: [join(ROOT, 'examples', 'web', 'src', 'main.ts')],
    outfile: join(PUBLIC_DIR, 'engine.js')
  }).then((context) => context.watch()),
  esbuild.context({
    ...sharedBuildOpts,
    entryPoints: [join(ROOT, 'examples', 'web', 'src', 'ai-scene.ts')],
    outfile: join(PUBLIC_DIR, 'ai-scene.js')
  }).then((context) => context.watch()),
  esbuild.context({
    ...sharedBuildOpts,
    entryPoints: [join(ROOT, 'examples', 'web', 'src', 'game', 'main.ts')],
    outfile: join(PUBLIC_DIR, 'game.js')
  }).then((context) => context.watch()),
  esbuild.context({
    ...sharedBuildOpts,
    entryPoints: [join(ROOT, 'examples', 'web', 'src', 'towerDefense.ts')],
    outfile: join(PUBLIC_DIR, 'tower-defense.js')
  }).then((context) => context.watch()),
  esbuild.context({
    ...sharedBuildOpts,
    entryPoints: [join(ROOT, 'examples', 'web', 'src', 'videoConsole.ts')],
    outfile: join(PUBLIC_DIR, 'video.js')
  }).then((context) => context.watch())
]);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await service.close();
    process.exit(0);
  });
}
