import { spawn } from 'node:child_process';
import { cpus, freemem, totalmem } from 'node:os';
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ResourcePlanner } from '../packages/accel/src/operators/ResourcePlanner.js';
import {
  buildJointModel, compositeScore, evalColor, evalConc, evalMotion,
  generateDataset, samplesToTensor, targetsToTensor,
  COLOR_OUT, CONC_OUT, MOTION_OUT,
  type JointArch, type TaskMetrics
} from './matrix-tasks.js';
function num(key: string, d: number): number {
  const i = process.argv.indexOf(key);
  return i >= 0 ? Number(process.argv[i + 1]) : d;
}
function str(key: string, d: string): string {
  const i = process.argv.indexOf(key);
  return i >= 0 ? String(process.argv[i + 1]) : d;
}
function flag(key: string): boolean {
  return process.argv.includes(key);
}
const masterSeed = num('--seed', 0xc0ffee);
const maxRounds = num('--rounds', 10);
const candidateCount = num('--candidates', 6);
const epochs = num('--epochs', 200);
const batchSize = num('--batch', 48);
const patience = num('--patience', 6);                           
const trainSize = num('--train-size', 3000);
const valSize = num('--val-size', 400);
const timeoutMin = num('--timeout-min', 20);
const plateauLimit = num('--plateau', 3);
const outDir = resolve(str('--dir', 'output/matrix-unattended'));
const weightsOut = resolve(str('--out', 'packages/neural3d/weights/matrix-unattended.json'));
const resume = flag('--resume');
const thresholds = (() => {
  const raw = str('--thresholds', '0.90,0.90,0.90');
  const parts = raw.split(',').map(Number);
  return { color: parts[0], motion: parts[1], conc: parts[2] };
})();
const logFile = join(outDir, 'train.log');
function log(msg: string): void {
  const line = `[supervisor] ${new Date().toISOString()} ${msg}`;
  process.stdout.write(line + '\n');
  appendFileSync(logFile, line + '\n');
}
function writeJson(path: string, data: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data));
}
function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
async function probeCpuPercent(sampleMs = 250): Promise<number> {
  const t0 = cpus().map((c) => ({ ...c.times }));
  await sleep(sampleMs);
  const t1 = cpus();
  let busy = 0;
  let total = 0;
  for (let i = 0; i < t1.length; i++) {
    const a = t0[i];
    const b = t1[i].times;
    const d = {
      user: b.user - a.user, nice: b.nice - a.nice, sys: b.sys - a.sys,
      idle: b.idle - a.idle, irq: b.irq - a.irq
    };
    const all = d.user + d.nice + d.sys + d.idle + d.irq;
    busy += d.user + d.nice + d.sys + d.irq;
    total += all;
  }
  return total > 0 ? Math.min(100, Math.max(0, (busy / total) * 100)) : 0;
}
const HEAP_PER_WORKER_BYTES = 384 * 1024 * 1024;
async function allocateWorkers(candidates: number): Promise<{ workers: number; batch: number; detail: string }> {
  const cpuPercent = await probeCpuPercent();
  const total = totalmem();
  const free = freemem();
  const planner = new ResourcePlanner({
    reservedCores: 1,                       
    hostMemoryReserveBytes: 1 * 1024 ** 3,              
    hostBatchBudgetBytes: 2 * 1024 ** 3                           
  });
  const alloc = planner.allocate({
    snapshot: {
      cpuPercent,
      hostMemoryUsedBytes: total - free,
      hostMemoryTotalBytes: total
    },
    logicalCores: cpus().length,
    maxBatchSize: candidates,
    maxThreadsBatch: candidates
  });
  const memBudget = alloc.hostMemoryBudgetBytes ?? Infinity;
  const maxByMem = Math.max(1, Math.floor(memBudget / HEAP_PER_WORKER_BYTES));
  const workers = Math.max(1, Math.min(alloc.cpuThreads, maxByMem, candidates));
  const memScale = Math.min(1, memBudget / planner.hostBatchBudgetBytes);
  const batch = Math.max(8, Math.floor((batchSize * memScale) / 8) * 8);
  const detail =
    `cpu=${cpuPercent.toFixed(0)}% cores=${alloc.cpuCoresTotal} threads=${alloc.cpuThreads} ` +
    `memFree=${((alloc.hostMemoryAvailableBytes ?? 0) / 1024 ** 3).toFixed(1)}GiB memBudget=${((alloc.hostMemoryBudgetBytes ?? 0) / 1024 ** 3).toFixed(1)}GiB ` +
    `→ 并行=${workers} 进程 × batch=${batch}`;
  log(`资源分配：${detail}`);
  return { workers, batch, detail };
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
function findTsxRunner(): { cmd: string; args: string[]; shell: boolean } {
  const localCli = resolve('node_modules/tsx/dist/cli.mjs');
  if (existsSync(localCli)) return { cmd: process.execPath, args: [localCli], shell: false };
  return { cmd: 'npx', args: ['--no-install', 'tsx'], shell: true };
}
const tsxRunner = findTsxRunner();
const workerScript = resolve('scripts/matrix-train-candidate.ts');
async function runCandidate(cfg: CandidateConfig): Promise<CandidateResult> {
  const cfgPath = join(outDir, 'tmp', `cfg-${cfg.id}.json`);
  const outPath = join(outDir, 'tmp', `result-${cfg.id}.json`);
  writeJson(cfgPath, cfg);
  const child = spawn(
    tsxRunner.cmd,
    [...tsxRunner.args, workerScript, '--config', cfgPath, '--out', outPath],
    {
      cwd: process.cwd(),
      env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=384' },
      shell: tsxRunner.shell,
      stdio: ['ignore', 'pipe', 'pipe']
    }
  );
  let stdoutTail = '';
  child.stdout?.on('data', (d: Buffer) => {
    const text = d.toString();
    stdoutTail = (stdoutTail + text).slice(-4000);
    process.stdout.write(text);
  });
  child.stderr?.on('data', (d: Buffer) => process.stderr.write(d));
  const timeoutMs = timeoutMin * 60_000;
  const code = await new Promise<number | 'timeout'>((resolveCode) => {
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 3000);
      resolveCode('timeout');
    }, timeoutMs);
    child.on('exit', (c) => {
      clearTimeout(timer);
      resolveCode(c ?? -1);
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      log(`候选 ${cfg.id} 进程启动失败：${err.message}`);
      resolveCode(-2);
    });
  });
  if (existsSync(outPath)) {
    const result = JSON.parse(readFileSync(outPath, 'utf8')) as CandidateResult;
    if (result.ok) return result;
    return { ok: false, id: cfg.id, error: result.error ?? `退出码=${code}` };
  }
  return { ok: false, id: cfg.id, error: `退出码=${code} 超时=${code === 'timeout'} 输出尾部: ${stdoutTail.slice(-500)}` };
}
async function runWave(configs: CandidateConfig[], workers: number, batch: number, label: string): Promise<CandidateResult[]> {
  const pending = [...configs];
  const results: CandidateResult[] = [];
  while (pending.length > 0) {
    const wave = pending.splice(0, workers);
    log(`${label} 启动 ${wave.length}/${configs.length} 个候选（并行=${workers}）: ${wave.map((c) => `${c.id}(w${c.arch.width}x${c.arch.depth},lr${c.lr}${c.warmStartPath ? ',warm' : ''})`).join(' ')}`);
    const settled = await Promise.all(wave.map((cfg) => runCandidate({ ...cfg, batchSize: batch })));
    for (const r of settled) {
      if (r.ok) results.push(r);
      else log(`候选 ${r.id} 失败：${r.error}`);
    }
  }
  return results;
}
let mutationCounter = 0;
function nextId(round: number): string {
  return `r${round}-${String(++mutationCounter).padStart(2, '0')}`;
}
const EVAL_EVERY = 20;
function round1Configs(): CandidateConfig[] {
  const widths = [64, 96, 128];
  const lrs = [4e-3, 2e-3];
  const configs: CandidateConfig[] = [];
  let i = 0;
  for (const width of widths) {
    for (const lr of lrs) {
      configs.push({
        id: nextId(1),
        seed: (masterSeed + i * 0x9e37) | 0,
        arch: { width, depth: 2 },
        lr,
        batchSize,
        epochs,
        evalEvery: EVAL_EVERY,
        patience,
        trainSize,
        valSize,
        datasetSeed: (masterSeed ^ 0xa11ce) | 0
      });
      i++;
    }
  }
  return configs;
}
interface EvolutionRng {
  next(): number;
}
function makeEvolutionRng(seed: number): EvolutionRng {
  let s = seed >>> 0;
  return {
    next(): number {
      s = (s + 0x6d2b79f5) >>> 0;
      let v = s;
      v = Math.imul(v ^ (v >>> 15), v | 1);
      v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
      return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
    }
  };
}
function evolveConfigs(round: number, base: { arch: JointArch; lr: number }, championWeightsPath: string): CandidateConfig[] {
  const rng = makeEvolutionRng((masterSeed ^ (round * 0x85ebca6b)) >>> 0);
  const pick = <T,>(arr: T[]): T => arr[Math.min(arr.length - 1, Math.floor(rng.next() * arr.length))];
  const configs: CandidateConfig[] = [];
  const seen = new Set<string>();
  for (let attempt = 0; attempt < 200 && configs.length < candidateCount - 1; attempt++) {
    const width = Math.max(24, Math.min(160, Math.round((base.arch.width * pick([0.75, 1, 1.5])) / 8) * 8));
    const depth = Math.max(2, Math.min(4, base.arch.depth + pick([-1, 0, 0, 1])));
    const lr = Math.min(5e-3, Math.max(2e-4, base.lr * pick([0.5, 1, 2])));
    const warm = rng.next() < 0.5 && width === base.arch.width && depth === base.arch.depth;
    const key = `${width}x${depth}|${lr.toExponential(1)}|${warm}`;
    if (seen.has(key)) continue;
    seen.add(key);
    configs.push({
      id: nextId(round),
      seed: (masterSeed + round * 0x27d4eb2f + configs.length * 0x165667b1) | 0,
      arch: { width, depth },
      lr,
      batchSize,
      epochs,
      evalEvery: EVAL_EVERY,
      patience,
      trainSize,
      valSize,
      datasetSeed: (masterSeed ^ 0xa11ce) | 0,
      warmStartPath: warm ? championWeightsPath : undefined
    });
  }
  while (configs.length < candidateCount) {
    const fw = Math.max(24, Math.min(160, Math.round((24 + rng.next() * 136) / 8) * 8));
    configs.push({
      id: nextId(round),
      seed: (masterSeed + round * 0x27d4eb2f + configs.length * 0x165667b1 + 0x5eed) | 0,
      arch: { width: fw, depth: 2 + Math.round(rng.next()) },
      lr: 5e-4 + rng.next() * 3.5e-3,
      batchSize,
      epochs,
      evalEvery: EVAL_EVERY,
      patience,
      trainSize,
      valSize,
      datasetSeed: (masterSeed ^ 0xa11ce) | 0
    });
  }
  return configs;
}
const lrById = new Map<string, number>();
function lrOf(id: string): number {
  return lrById.get(id) ?? 1e-3;
}
interface RoundRecord {
  round: number;
  configs: number;
  succeeded: number;
  bestId: string | null;
  bestComposite: number | null;
  metrics: { color: TaskMetrics; motion: TaskMetrics; conc: TaskMetrics } | null;
}
interface SupervisorState {
  version: 1;
  masterSeed: number;
  round: number;
  best: { id: string; score: number; metrics: RoundRecord['metrics']; weightsFile: string; lr: number; arch: JointArch } | null;
  plateauCount: number;
  history: RoundRecord[];
  startedAt: string;
  updatedAt: string;
}
const statePath = join(outDir, 'state.json');
const bestWeightsPath = join(outDir, 'best-weights.json');
function loadState(): SupervisorState {
  if (resume && existsSync(statePath)) {
    const state = JSON.parse(readFileSync(statePath, 'utf8')) as SupervisorState;
    log(`续训：第 ${state.round} 轮已完成，冠军=${state.best?.id} composite=${((state.best?.score ?? 0) * 100).toFixed(2)}%`);
    return state;
  }
  return {
    version: 1,
    masterSeed,
    round: 0,
    best: null,
    plateauCount: 0,
    history: [],
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}
function saveState(state: SupervisorState): void {
  state.updatedAt = new Date().toISOString();
  writeJson(statePath, state);
}
function supervisorReeval(weights: { arch: JointArch; state: Record<string, { shape: number[]; data: number[] }> }): {
  color: TaskMetrics; motion: TaskMetrics; conc: TaskMetrics; composite: number;
} {
  const model = buildJointModel(weights.arch);
  model.loadStateDict(weights.state);
  const params = model.parameters();
  for (const p of params) p.param.requiresGrad = false;
  model.eval();
  const test = generateDataset((masterSeed ^ 0x5eed) | 0, valSize);
  const evalTask = (data: ReturnType<typeof generateDataset>['color'], out: number, task: 'color' | 'motion' | 'conc', evalFn: typeof evalColor | typeof evalMotion | typeof evalConc): TaskMetrics => {
    const pred = model.forwardTask(task, samplesToTensor(data));
    const preds: number[][] = [];
    const truths: number[][] = [];
    for (let i = 0; i < data.length; i++) {
      const row: number[] = [];
      for (let j = 0; j < out; j++) row.push(pred.data[i * out + j]);
      preds.push(row);
      truths.push(data[i].y);
    }
    return evalFn(preds, truths);
  };
  const color = evalTask(test.color, COLOR_OUT, 'color', evalColor);
  const motion = evalTask(test.motion, MOTION_OUT, 'motion', evalMotion);
  const conc = evalTask(test.conc, CONC_OUT, 'conc', evalConc);
  return { color, motion, conc, composite: compositeScore(color, motion, conc) };
}
async function main(): Promise<void> {
  mkdirSync(join(outDir, 'tmp'), { recursive: true });
  log(`无人守候矩阵训练启动 seed=0x${masterSeed.toString(16)} 轮上限=${maxRounds} 阈值 color=${thresholds.color} motion=${thresholds.motion} conc=${thresholds.conc}`);
  const state = loadState();
  process.on('unhandledRejection', (reason) => {
    log(`未处理的 Promise 拒绝：${String(reason)}`);
    saveState(state);
    process.exit(1);
  });
  process.on('uncaughtException', (err) => {
    log(`未捕获异常：${err.message}`);
    saveState(state);
    process.exit(1);
  });
  let exitReason = 'max-rounds';
  for (let round = state.round + 1; round <= maxRounds; round++) {
    state.round = round;
    const { workers, batch } = await allocateWorkers(candidateCount);
    let configs: CandidateConfig[];
    if (round === 1 || !state.best) {
      configs = round1Configs();
    } else {
      configs = evolveConfigs(round, { arch: state.best.arch, lr: state.best.lr }, bestWeightsPath);
    }
    for (const c of configs) lrById.set(c.id, c.lr);
    let results = await runWave(configs, workers, batch, `第 ${round} 轮`);
    if (results.length === 0) {
      log(`第 ${round} 轮全部候选失败，换种子重试一次`);
      configs = configs.map((c) => ({ ...c, id: `${c.id}-retry`, seed: (c.seed ^ 0xdeadbeef) | 0 }));
      for (const c of configs) lrById.set(c.id, c.lr);
      results = await runWave(configs, workers, batch, `第 ${round} 轮(重试)`);
      if (results.length === 0) {
        log(`第 ${round} 轮重试仍全部失败，保存状态退出（--resume 可续训）`);
        saveState(state);
        exitReason = 'all-candidates-failed';
        break;
      }
    }
    results.sort((a, b) =>
      (b.metrics!.val.composite - a.metrics!.val.composite) ||
      (a.metrics!.val.valLoss - b.metrics!.val.valLoss)
    );
    const champion = results[0];
    const record: RoundRecord = {
      round,
      configs: configs.length,
      succeeded: results.length,
      bestId: champion.id,
      bestComposite: champion.metrics!.val.composite,
      metrics: { color: champion.metrics!.val.color, motion: champion.metrics!.val.motion, conc: champion.metrics!.val.conc }
    };
    state.history.push(record);
    log(
      `第 ${round} 轮冠军 ${champion.id}（${champion.weights!.arch.width}x${champion.weights!.arch.depth}, lr=${lrOf(champion.id)}）` +
      ` composite=${(champion.metrics!.val.composite * 100).toFixed(2)}% ` +
      `color=${(champion.metrics!.val.color.exactRate * 100).toFixed(1)}% motion=${(champion.metrics!.val.motion.exactRate * 100).toFixed(1)}% conc=${(champion.metrics!.val.conc.exactRate * 100).toFixed(1)}% ` +
      `trainMs=${champion.trainMs}${champion.metrics!.stoppedEarly ? '（早停）' : ''}`
    );
    const prevBest = state.best?.score ?? -1;
    if (champion.metrics!.val.composite > prevBest + 0.002) {
      writeJson(bestWeightsPath, { id: champion.id, lr: lrOf(champion.id), metrics: champion.metrics, weights: champion.weights });
      state.best = {
        id: champion.id,
        score: champion.metrics!.val.composite,
        metrics: record.metrics,
        weightsFile: bestWeightsPath,
        lr: lrOf(champion.id),
        arch: champion.weights!.arch
      };
      state.plateauCount = 0;
      log(`全局冠军更新 ${prevBest >= 0 ? `${(prevBest * 100).toFixed(2)}% → ` : ''}${(state.best.score * 100).toFixed(2)}%，权重已落盘 ${bestWeightsPath}`);
    } else {
      state.plateauCount++;
      log(`无显著提升（plateau ${state.plateauCount}/${plateauLimit}）`);
    }
    saveState(state);
    const m = state.best?.metrics;
    if (m && m.color.exactRate >= thresholds.color && m.motion.exactRate >= thresholds.motion && m.conc.exactRate >= thresholds.conc) {
      exitReason = 'target-reached';
      break;
    }
    if (state.plateauCount >= plateauLimit) {
      exitReason = 'plateau';
      break;
    }
  }
  if (!state.best || !existsSync(bestWeightsPath)) {
    log('没有可用冠军，退出');
    saveState(state);
    process.exit(1);
  }
  const bestPayload = JSON.parse(readFileSync(bestWeightsPath, 'utf8')) as {
    id: string; lr: number; metrics: CandidateResult['metrics']; weights: { arch: JointArch; state: Record<string, { shape: number[]; data: number[] }> };
  };
  log('supervisor 独立复评（全新测试集 seed=0x5eed）…');
  const finalEval = supervisorReeval(bestPayload.weights);
  log(
    `最终测试集：exact color=${(finalEval.color.exactRate * 100).toFixed(1)}% motion=${(finalEval.motion.exactRate * 100).toFixed(1)}% ` +
    `conc=${(finalEval.conc.exactRate * 100).toFixed(1)}% composite=${(finalEval.composite * 100).toFixed(2)}%`
  );
  const reached =
    finalEval.color.exactRate >= thresholds.color &&
    finalEval.motion.exactRate >= thresholds.motion &&
    finalEval.conc.exactRate >= thresholds.conc;
  const finalWeights = {
    format: 'nova3d-matrix-unattended-weights',
    version: 1,
    createdAt: new Date().toISOString(),
    masterSeed,
    champion: bestPayload.id,
    architecture: bestPayload.weights.arch,
    params: bestPayload.weights.state,
    metrics: {
      val: bestPayload.metrics?.val,
      test: { color: finalEval.color, motion: finalEval.motion, conc: finalEval.conc, composite: finalEval.composite }
    },
    thresholds,
    exitReason,
    targetReached: reached
  };
  mkdirSync(dirname(weightsOut), { recursive: true });
  writeJson(weightsOut, finalWeights);
  log(`正式权重已写入 ${weightsOut}`);
  const report = {
    exitReason,
    targetReached: reached,
    rounds: state.history,
    best: { id: state.best.id, score: state.best.score, metrics: state.best.metrics },
    finalTest: { color: finalEval.color, motion: finalEval.motion, conc: finalEval.conc, composite: finalEval.composite },
    config: { masterSeed, maxRounds, candidateCount, epochs, batchSize, patience, trainSize, valSize, thresholds, plateauLimit },
    startedAt: state.startedAt,
    finishedAt: new Date().toISOString()
  };
  writeJson(join(outDir, 'report.json'), report);
  log(`训练结束（${exitReason}），报告 ${join(outDir, 'report.json')}`);
  process.exit(0);                            
}
main().catch((err) => {
  log(`supervisor 主流程异常：${err instanceof Error ? err.stack : String(err)}`);
  process.exit(1);
});
