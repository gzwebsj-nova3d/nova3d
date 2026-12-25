import { readFileSync, writeFileSync } from 'node:fs';
import { createRandom } from './lib/random.js';
import { Adam } from '../packages/neural3d/src/nn/optimizer.js';
import { mseLoss } from '../packages/neural3d/src/nn/loss.js';
import { seedRng } from '../packages/neural3d/src/nn/Module.js';
import { tensor, type Tensor } from '../packages/neural3d/src/tensor/Tensor.js';
import * as O from '../packages/neural3d/src/tensor/ops.js';
import {
  buildJointModel, compositeScore, evalColor, evalConc, evalMotion,
  generateDataset, samplesToTensor, targetsToTensor,
  COLOR_OUT, CONC_OUT, MOTION_OUT,
  type Dataset, type JointArch, type Sample, type TaskMetrics
} from './matrix-tasks.js';
function arg(key: string, fallback: string): string {
  const i = process.argv.indexOf(key);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback;
}
interface CandidateConfig {
  id: string;
  seed: number;
  arch: JointArch;
  lr: number;
  batchSize: number;
  epochs: number;
  evalEvery: number;
  patience: number;
  trainSize: number;
  valSize: number;
  datasetSeed: number;
  warmStartPath?: string;
}
interface CandidateResult {
  ok: boolean;
  id: string;
  error?: string;
  metrics?: {
    epochsRun: number;
    stoppedEarly: boolean;
    trainLoss: number;
    valLoss: number;
    val: { color: TaskMetrics; motion: TaskMetrics; conc: TaskMetrics; composite: number };
  };
  weights?: { arch: JointArch; state: Record<string, { shape: number[]; data: number[] }> };
  trainMs?: number;
}
function log(msg: string): void {
  process.stdout.write(`[cand] ${new Date().toISOString()} ${msg}\n`);
}
function evaluateSet(
  model: ReturnType<typeof buildJointModel>,
  dataset: Dataset
): { valLoss: number; color: TaskMetrics; motion: TaskMetrics; conc: TaskMetrics } {
  const params = model.parameters();
  const saved = params.map((p) => p.param.requiresGrad);
  for (const p of params) p.param.requiresGrad = false;
  model.eval();
  const tasks: Array<{ data: Sample[]; out: number; task: 'color' | 'motion' | 'conc'; evalFn: typeof evalColor | typeof evalMotion | typeof evalConc }> = [
    { data: dataset.color, out: COLOR_OUT, task: 'color', evalFn: evalColor },
    { data: dataset.motion, out: MOTION_OUT, task: 'motion', evalFn: evalMotion },
    { data: dataset.conc, out: CONC_OUT, task: 'conc', evalFn: evalConc }
  ];
  let valLoss = 0;
  const metrics: TaskMetrics[] = [];
  for (const { data, out, task, evalFn } of tasks) {
    const x = samplesToTensor(data);
    const pred = model.forwardTask(task, x);
    const target = targetsToTensor(data, out);
    const diff = O.sub(pred, O.reshape(target, pred.shape));
    const mse = O.mean(O.mul(diff, diff));
    valLoss += mse.data[0];
    const preds: number[][] = [];
    const truths: number[][] = [];
    for (let i = 0; i < data.length; i++) {
      const row: number[] = [];
      for (let j = 0; j < out; j++) row.push(pred.data[i * out + j]);
      preds.push(row);
      truths.push(data[i].y);
    }
    metrics.push(evalFn(preds, truths));
  }
  for (let i = 0; i < params.length; i++) params[i].param.requiresGrad = saved[i];
  model.train();
  return {
    valLoss,
    color: metrics[0],
    motion: metrics[1],
    conc: metrics[2]
  };
}
function trainCandidate(cfg: CandidateConfig): CandidateResult {
  const started = Date.now();
  seedRng(cfg.seed);
  const rng = createRandom((cfg.seed ^ 0x9e3779b9) | 0);
  const model = buildJointModel(cfg.arch);
  if (cfg.warmStartPath) {
    const warm = JSON.parse(readFileSync(cfg.warmStartPath, 'utf8'));
    if (warm.weights.arch.width !== cfg.arch.width || warm.weights.arch.depth !== cfg.arch.depth) {
      throw new Error(`热启动权重宽度不匹配：${warm.weights.arch.width}x${warm.weights.arch.depth} vs ${cfg.arch.width}x${cfg.arch.depth}`);
    }
    model.loadStateDict(warm.weights.state);
    log(`热启动自 ${cfg.warmStartPath}`);
  }
  const train = generateDataset(cfg.datasetSeed, cfg.trainSize);
  const val = generateDataset((cfg.datasetSeed ^ 0x68bc24eb) | 0, cfg.valSize);
  const weightDecay = 1e-4;
  const optimizer = new Adam(model.parameters(), cfg.lr, 0.9, 0.999, 1e-8, weightDecay);
  const tasks: Array<{ data: Sample[]; out: number; task: 'color' | 'motion' | 'conc' }> = [
    { data: train.color, out: COLOR_OUT, task: 'color' },
    { data: train.motion, out: MOTION_OUT, task: 'motion' },
    { data: train.conc, out: CONC_OUT, task: 'conc' }
  ];
  const trainEpochLoss = (epoch: number): number => {
    let epochLoss = 0;
    let steps = 0;
    const shuffled = tasks.map(({ data }) => rng.shuffle(data));
    for (let start = 0; start + cfg.batchSize <= cfg.trainSize; start += cfg.batchSize) {
      optimizer.zeroGrad();
      let total: Tensor | null = null;
      for (let t = 0; t < tasks.length; t++) {
        const batch = shuffled[t].slice(start, start + cfg.batchSize);
        const x = samplesToTensor(batch);
        const pred = model.forwardTask(tasks[t].task, x);
        const target = targetsToTensor(batch, tasks[t].out);
        const loss = mseLoss(pred, target);
        total = total === null ? loss : O.add(total, loss);
      }
      if (total === null) break;
      total.backward();
      optimizer.step();
      epochLoss += total.data[0];
      steps++;
    }
    if (epoch % 10 === 0 || epoch === 1) {
      log(`epoch ${epoch}/${cfg.epochs} trainLoss=${(epochLoss / Math.max(1, steps)).toFixed(5)}`);
    }
    return epochLoss / Math.max(1, steps);
  };
  let bestComposite = -1;
  let bestValLoss = Infinity;
  let bestState: Record<string, { shape: number[]; data: number[] }> | null = null;
  let bestMetrics: TaskMetrics[] | null = null;
  let stale = 0;
  let stoppedEarly = false;
  let lastTrainLoss = 0;
  for (let epoch = 1; epoch <= cfg.epochs; epoch++) {
    const lrNow = cfg.lr * (0.1 + 0.9 * 0.5 * (1 + Math.cos((Math.PI * (epoch - 1)) / cfg.epochs)));
    (optimizer as unknown as { lr: number }).lr = lrNow;
    lastTrainLoss = trainEpochLoss(epoch);
    if (epoch % cfg.evalEvery !== 0 && epoch !== cfg.epochs) continue;
    const ev = evaluateSet(model, val);
    const composite = compositeScore(ev.color, ev.motion, ev.conc);
    const improved = composite > bestComposite + 1e-4;
    log(
      `epoch ${epoch} valLoss=${ev.valLoss.toFixed(5)} exact color=${(ev.color.exactRate * 100).toFixed(1)}%` +
      ` motion=${(ev.motion.exactRate * 100).toFixed(1)}% conc=${(ev.conc.exactRate * 100).toFixed(1)}%` +
      ` composite=${(composite * 100).toFixed(2)}%${improved ? ' *' : ''}`
    );
    if (improved) {
      bestComposite = composite;
      bestValLoss = ev.valLoss;
      bestState = model.stateDict();
      bestMetrics = [ev.color, ev.motion, ev.conc];
      stale = 0;
    } else if (++stale >= cfg.patience) {
      stoppedEarly = true;
      log(`连续 ${cfg.patience} 次评估无提升，早停于 epoch ${epoch}`);
      break;
    }
  }
  if (bestState === null || bestMetrics === null) {
    bestState = model.stateDict();
    const ev = evaluateSet(model, val);
    bestValLoss = ev.valLoss;
    bestMetrics = [ev.color, ev.motion, ev.conc];
    bestComposite = compositeScore(ev.color, ev.motion, ev.conc);
  }
  return {
    ok: true,
    id: cfg.id,
    metrics: {
      epochsRun: cfg.epochs,
      stoppedEarly,
      trainLoss: lastTrainLoss,
      valLoss: bestValLoss,
      val: {
        color: bestMetrics[0],
        motion: bestMetrics[1],
        conc: bestMetrics[2],
        composite: bestComposite
      }
    },
    weights: { arch: { width: cfg.arch.width, depth: cfg.arch.depth }, state: bestState },
    trainMs: Date.now() - started
  };
}
function main(): void {
  const cfgPath = arg('--config', '');
  const outPath = arg('--out', '');
  if (!cfgPath || !outPath) {
    process.stderr.write('用法：--config cfg.json --out result.json\n');
    process.exit(2);
  }
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8')) as CandidateConfig;
  let result: CandidateResult;
  try {
    result = trainCandidate(cfg);
  } catch (err) {
    result = { ok: false, id: cfg.id, error: err instanceof Error ? `${err.message}` : String(err) };
    writeFileSync(outPath, JSON.stringify(result));
    process.exit(1);
  }
  writeFileSync(outPath, JSON.stringify(result));
  log(`候选 ${cfg.id} 完成 trainMs=${result.trainMs} composite=${((result.metrics?.val.composite ?? 0) * 100).toFixed(2)}%`);
}
main();
