import { build } from 'esbuild';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_DIR = join(ROOT, 'output', 'mocode-flow');
const PARAMS = join(OUTPUT_DIR, 'flow-params.json');
const TRACE = join(OUTPUT_DIR, 'infer-trace.json');
const steps = Number(process.argv[2] ?? 60);
const tempDir = mkdtempSync(join(tmpdir(), 'nova-flow-infer-'));
const outfile = join(tempDir, 'infer.mjs');
const source = `
import {
  DEFAULT_PACKAGE,
  FlowInferenceEngine,
  parsePackage
} from '@nova3d/mocode-flow';

export function infer(pkgJson: string | null, runSteps: number) {
  const pkg = pkgJson === null ? DEFAULT_PACKAGE : parsePackage(pkgJson);
  const first = new FlowInferenceEngine(pkg).run(runSteps);
  const second = new FlowInferenceEngine(pkg).run(runSteps);
  const deterministic = JSON.stringify(first) === JSON.stringify(second);
  return { pkg, deterministic, trace: first };
}
`;
try {
  await build({
    stdin: { contents: source, resolveDir: ROOT, sourcefile: 'infer-mocode-flow.ts', loader: 'ts' },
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
        builder.onResolve({ filter: /^@nova3d\/[\w-]+(?:\/(?:data|operators))?$/ }, (args) => {
          const match = /^@nova3d\/([\w-]+)(?:\/(data|operators))?$/.exec(args.path);
          if (!match) return undefined;
          const [, pkg, sub] = match;
          const entry = sub === 'data' ? join('data', 'sceneSchema.ts')
            : sub === 'operators' ? join('operators', 'index.ts')
            : 'index.ts';
          return { path: join(ROOT, 'packages', pkg, 'src', entry) };
        });
      }
    }]
  });
  const { infer } = await import(pathToFileURL(outfile).href);
  const useTrained = existsSync(PARAMS);
  console.log(`参数包: ${useTrained ? `trained (${PARAMS})` : 'default（先运行 npm run mocode-flow:train 获得标定参数）'}`);
  const report = infer(useTrained ? readFileSync(PARAMS, 'utf8') : null, steps);
  if (!report.deterministic) {
    console.error('推理失败：两次运行轨迹不一致，确定性被破坏');
    process.exitCode = 1;
  } else {
    mkdirSync(OUTPUT_DIR, { recursive: true });
    writeFileSync(TRACE, JSON.stringify(report, null, 2));
    const contacted = report.trace.filter((r) => r.contact.count > 0);
    const movedCount = report.trace.filter((r) => r.moved).length;
    console.log(`步数: ${steps}，移动步: ${movedCount}，驻留步: ${steps - movedCount}`);
    console.log(`F 轨迹: ${report.trace.map((r) => r.trace.F.toFixed(3)).slice(0, 12).join(' → ')}${steps > 12 ? ' → …' : ''}`);
    console.log(`接触: ${contacted.length > 0 ? `第 ${contacted[0].trace.step} 步建立，${contacted.length} 步保持，法向 ${JSON.stringify(contacted[0].contact.normal)}` : '未建立（门控持续驻留）'}`);
    console.log(`产物: ${TRACE}`);
  }
} catch (error) {
  console.error('推理失败:', error);
  process.exitCode = 1;
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
