import { build } from 'esbuild';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_DIR = join(ROOT, 'output', 'mocode-flow');
const OUTPUT = join(OUTPUT_DIR, 'flow-params.json');
const tempDir = mkdtempSync(join(tmpdir(), 'nova-flow-train-'));
const outfile = join(tempDir, 'train.mjs');
const source = `
import {
  generateSamples,
  calibrateParams,
  residualLoss,
  DEFAULT_PARAMS,
  DEFAULT_THRESHOLDS,
  PAPER_SCENARIO
} from '@nova3d/mocode-flow';

export function train() {
  const samples = generateSamples(400, 20261212);
  const options = {
    epochs: 120,
    learningRate: 0.1,
    seed: 20261212,
    validationSplit: 0.2,
    patience: 30,
    init: DEFAULT_PARAMS
  };
  const result = calibrateParams(samples, options);
  const pkg = {
    version: 1,
    params: result.params,
    thresholds: DEFAULT_THRESHOLDS,
    r0Sq: PAPER_SCENARIO.r0Sq,
    // 场景人工门控参数（论文1 §7“阈值人工给定”同类）：取标定后 F 渐近值以下，
    // 使闭环先经历若干驻留步再放行移动，演示“间歇激活”
    gate: 0.02,
    source: 'trained'
  };
  return {
    pkg,
    samples: samples.length,
    bestEpoch: result.bestEpoch,
    initialLoss: residualLoss(DEFAULT_PARAMS, samples),
    finalLoss: residualLoss(result.params, samples),
    trainLoss: result.trainLoss,
    validationLoss: result.validationLoss,
    history: result.history.map((item) => ({
      epoch: item.epoch,
      trainLoss: Number(item.trainLoss.toFixed(6)),
      validationLoss: item.validationLoss === null ? null : Number(item.validationLoss.toFixed(6))
    }))
  };
}
`;
try {
  await build({
    stdin: { contents: source, resolveDir: ROOT, sourcefile: 'train-mocode-flow.ts', loader: 'ts' },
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
  const { train } = await import(pathToFileURL(outfile).href);
  const report = train();
  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(report.pkg, null, 2));
  writeFileSync(join(OUTPUT_DIR, 'flow-train-history.json'), JSON.stringify(report.history, null, 2));
  console.log(`样本数: ${report.samples}`);
  console.log(`初始残差损失: ${report.initialLoss.toFixed(6)}`);
  console.log(`标定后损失:   ${report.finalLoss.toFixed(6)}（train=${report.trainLoss.toFixed(6)} validation=${report.validationLoss?.toFixed(6)}）`);
  console.log(`最佳轮次: ${report.bestEpoch}`);
  console.log(`标定参数: ${JSON.stringify(report.pkg.params)}`);
  console.log(`产物: ${OUTPUT}`);
  if (!(report.finalLoss < report.initialLoss)) {
    console.error('训练失败：残差损失未下降');
    process.exitCode = 1;
  }
} catch (error) {
  console.error('训练失败:', error);
  process.exitCode = 1;
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
