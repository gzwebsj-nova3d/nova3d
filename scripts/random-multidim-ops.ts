import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createRandom } from './lib/random.js';
import { tensor, type Shape, type Tensor } from '../packages/neural3d/src/tensor/Tensor.js';
import * as O from '../packages/neural3d/src/tensor/ops.js';
function argNum(key: string, d: number): number {
  const i = process.argv.indexOf(key);
  return i >= 0 ? Number(process.argv[i + 1]) : d;
}
function argStr(key: string, d: string): string {
  const i = process.argv.indexOf(key);
  return i >= 0 ? String(process.argv[i + 1]) : d;
}
function hasFlag(key: string): boolean {
  return process.argv.includes(key);
}
const TRIALS = Math.max(1, argNum('--trials', 30));
const OPS_PER_TRIAL = Math.max(1, argNum('--ops', 4));
const SEED = argNum('--seed', 20261224);
const MAX_NDIM = Math.min(4, Math.max(1, argNum('--dim', 4)));
const GRAD_CHECK = !hasFlag('--no-grad');
const OUT_PATH = resolve(argStr('--out', 'output/random-multidim-ops/report.json'));
type Rng = ReturnType<typeof createRandom>;
function prod(shape: readonly number[]): number {
  let n = 1;
  for (const d of shape) n *= d;
  return n;
}
function allFinite(data: Float64Array): boolean {
  for (let i = 0; i < data.length; i++) if (!Number.isFinite(data[i])) return false;
  return true;
}
function randScalar(rng: Rng, lo: number, hi: number): number {
  return lo + rng.next() * (hi - lo);
}
function randomShape(rng: Rng, maxNdim: number): number[] {
  const ndim = 1 + rng.int(maxNdim);
  const shape: number[] = [];
  let size = 1;
  for (let i = 0; i < ndim; i++) {
    const d = 1 + rng.int(4);                      
    shape.push(d);
    size *= d;
  }
  void size;
  return shape;
}
function randomData(shape: readonly number[], rng: Rng, lo = -0.8, hi = 0.8): Float64Array {
  const data = new Float64Array(prod(shape));
  for (let i = 0; i < data.length; i++) data[i] = randScalar(rng, lo, hi);
  return data;
}
function randomTensor(shape: readonly number[], rng: Rng, requiresGrad = false): Tensor {
  return tensor(randomData(shape, rng), shape, { requiresGrad });
}
function absTensor(x: Tensor): Tensor {
  return O.add(O.relu(x), O.relu(O.neg(x)));
}
function factorPairs(n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let a = 1; a * a <= n; a++) {
    if (n % a !== 0) continue;
    out.push([a, n / a]);
    if (a !== n / a) out.push([n / a, a]);
  }
  return out;
}
function to2D(x: Tensor, rng: Rng): { t: Tensor; shape: [number, number]; detail: string } {
  const pairs = factorPairs(x.size);
  const [m, k] = pairs[rng.int(pairs.length)];
  const t = x.ndim === 2 && x.shape[0] === m && x.shape[1] === k ? x : O.reshape(x, [m, k]);
  return { t, shape: [m, k], detail: x.shape.join('x') === `${m}x${k}` ? '' : `reshape[${m},${k}] ` };
}
function to3D(x: Tensor, rng: Rng, minH: number, minW: number): { t: Tensor; shape: [number, number, number] } | null {
  const triples: Array<[number, number, number]> = [];
  for (let c = 1; c <= 3; c++) {
    if (x.size % c !== 0) continue;
    const rem = x.size / c;
    for (let h = 1; h <= rem; h++) {
      if (rem % h !== 0) continue;
      const w = rem / h;
      if (h >= minH && w >= minW) triples.push([c, h, w]);
    }
  }
  if (triples.length === 0) return null;
  const [c, h, w] = triples[rng.int(triples.length)];
  const t = x.ndim === 3 && x.shape[0] === c && x.shape[1] === h && x.shape[2] === w ? x : O.reshape(x, [c, h, w]);
  return { t, shape: [c, h, w] };
}
interface OpOutput {
  out: Tensor;
  detail: string;
}
interface OpDef {
  name: string;
  run: (x: Tensor, rng: Rng) => OpOutput | null;
}
function scalarOp(name: string, fn: (x: Tensor, c: number) => Tensor, lo: number, hi: number): OpDef {
  return {
    name,
    run: (x, rng) => {
      let c = randScalar(rng, lo, hi);
      if (name === 'div' && Math.abs(c) < 0.25) c = c < 0 ? -0.5 : 0.5;
      return { out: fn(x, c), detail: `${name}(${c.toFixed(2)})` };
    }
  };
}
function tensorOp(name: string, fn: (x: Tensor, y: Tensor) => Tensor, positiveY = false): OpDef {
  return {
    name,
    run: (x, rng) => {
      let y = randomTensor(x.shape, rng, false);
      if (positiveY) {
        for (let i = 0; i < y.data.length; i++) y.data[i] = (Math.abs(y.data[i]) + 0.25) * (rng.next() < 0.5 ? -1 : 1);
      }
      return { out: fn(x, y), detail: `${name}(同形张量${x.shape.join('x')})` };
    }
  };
}
const OPS: OpDef[] = [
  { name: 'neg', run: (x) => ({ out: O.neg(x), detail: 'neg' }) },
  { name: 'relu', run: (x) => ({ out: O.relu(x), detail: 'relu' }) },
  { name: 'sigmoid', run: (x) => ({ out: O.sigmoid(x), detail: 'sigmoid' }) },
  { name: 'tanh', run: (x) => ({ out: O.tanh(x), detail: 'tanh' }) },
  { name: 'exp', run: (x) => ({ out: O.exp(x), detail: 'exp' }) },
  { name: 'log', run: (x) => ({ out: O.log(O.add(absTensor(x), 0.5)), detail: 'log(|x|+0.5)' }) },
  {
    name: 'softmax',
    run: (x, rng) => {
      if (x.ndim < 1) return null;
      const axis = rng.int(x.ndim);
      return { out: O.softmax(x, axis), detail: `softmax(axis=${axis})` };
    }
  },
  scalarOp('add', (x, c) => O.add(x, c), -2, 2),
  scalarOp('sub', (x, c) => O.sub(x, c), -2, 2),
  scalarOp('mul', (x, c) => O.mul(x, c), -2, 2),
  scalarOp('div', (x, c) => O.div(x, c), -2, 2),
  tensorOp('add', (x, y) => O.add(x, y)),
  tensorOp('sub', (x, y) => O.sub(x, y)),
  tensorOp('mul', (x, y) => O.mul(x, y)),
  tensorOp('div', (x, y) => O.div(x, y), true),
  {
    name: 'reshape',
    run: (x, rng) => {
      const candidates: number[][] = [[x.size], [1, x.size], [x.size, 1]];
      for (const [a, b] of factorPairs(x.size)) candidates.push([a, b]);
      const shape: Shape = candidates[rng.int(candidates.length)];
      return { out: O.reshape(x, shape), detail: `reshape[${shape.join(',')}]` };
    }
  },
  { name: 'flatten', run: (x) => ({ out: O.flatten(x), detail: `flatten[${x.size}]` }) },
  {
    name: 'transpose2d',
    run: (x, rng) => {
      const { t, shape, detail } = to2D(x, rng);
      const out = O.transpose2d(t);
      return { out, detail: `${detail}transpose2d[${shape[0]},${shape[1]}]→[${shape[1]},${shape[0]}]` };
    }
  },
  {
    name: 'matmul',
    run: (x, rng) => {
      const { t, shape, detail } = to2D(x, rng);
      const [m, k] = shape;
      const n = 1 + rng.int(4);
      const b = randomTensor([k, n], rng, false);
      const out = O.matmul(t, b);
      return { out, detail: `${detail}matmul[${m},${k}]x[${k},${n}]→[${m},${n}]` };
    }
  },
  {
    name: 'sum',
    run: (x, rng) => {
      if (x.ndim < 1) return null;
      const axis = rng.int(x.ndim);
      const keepDims = rng.next() < 0.4;
      return { out: O.sum(x, axis, keepDims), detail: `sum(axis=${axis},keepDims=${keepDims})` };
    }
  },
  {
    name: 'mean',
    run: (x, rng) => {
      if (x.ndim < 1) return null;
      const axis = rng.int(x.ndim);
      const keepDims = rng.next() < 0.4;
      return { out: O.mean(x, axis, keepDims), detail: `mean(axis=${axis},keepDims=${keepDims})` };
    }
  },
  {
    name: 'embedding',
    run: (x, rng) => {
      const vocab = 3 + rng.int(4);        
      const dim = 1 + rng.int(4);        
      const n = Math.min(x.size, 8);
      const idx = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const v = Math.round(x.data[i % x.size]);
        idx[i] = ((v % vocab) + vocab) % vocab;
      }
      const indices = tensor(idx, [n]);
      const table = randomTensor([vocab, dim], rng, false);
      const out = O.embedding(indices, table);
      return { out, detail: `embedding V=${vocab},D=${dim},n=${n}` };
    }
  },
  {
    name: 'concat',
    run: (x, rng) => {
      if (x.size > 1024) return null;                 
      const axis = x.ndim >= 1 ? rng.int(x.ndim) : 0;
      const y = randomTensor(x.shape, rng, false);
      const out = O.concat([x, y], axis);
      return { out, detail: `concat(axis=${axis}, +同形)` };
    }
  },
  {
    name: 'conv2d',
    run: (x, rng) => {
      const a = to3D(x, rng, 1, 1);
      if (!a) return null;
      const [c, h, w] = a.shape;
      const oc = 1 + rng.int(3);
      const kh = 1 + rng.int(3);
      const kw = 1 + rng.int(3);
      let pad = rng.int(2);
      const stride = 1 + rng.int(2);
      let kk = [kh, kw];
      if (Math.floor((h + 2 * pad - kh) / stride) + 1 <= 0 || Math.floor((w + 2 * pad - kw) / stride) + 1 <= 0) {
        kk = [1, 1];
        pad = 0;
      }
      const weight = randomTensor([oc, c, kk[0], kk[1]], rng, false);
      const bias = rng.next() < 0.5 ? randomTensor([oc], rng, false) : undefined;
      const out = O.conv2d(a.t, weight, bias, stride, pad);
      return { out, detail: `conv2d[${c},${h},${w}]x[${oc},${c},${kk[0]},${kk[1]}] pad=${pad},stride=${stride}→[${out.shape.join(',')}]` };
    }
  },
  {
    name: 'maxpool2d',
    run: (x, rng) => {
      const a = to3D(x, rng, 2, 2);
      if (!a) return null;
      const [c, h, w] = a.shape;
      const k = 2;
      const stride = h >= 4 && w >= 4 && rng.next() < 0.5 ? 2 : 1;
      const out = O.maxpool2d(a.t, k, stride);
      return { out, detail: `maxpool2d[${c},${h},${w}] k=${k},stride=${stride}→[${out.shape.join(',')}]` };
    }
  }
];
const DISTINCT_OPS = [...new Set(OPS.map((o) => o.name))];
interface StepRecord {
  op: string;
  detail: string;
  inShape: number[];
  outShape: number[];
  ms: number;
  skipped?: string;
}
interface TrialRecord {
  trial: number;
  ok: boolean;
  rootShape: number[];
  finalShape: number[];
  steps: StepRecord[];
  skipped: number;
  ms: number;
  grad: 'ok' | 'fail' | 'n/a';
  gradError?: string;
}
const opHistogram: Record<string, number> = {};
function runTrial(trial: number, rng: Rng): TrialRecord {
  const started = performance.now();
  const rootShape = randomShape(rng, MAX_NDIM);
  const root = randomTensor(rootShape, rng, GRAD_CHECK);
  let x = root;
  const steps: StepRecord[] = [];
  let skipped = 0;
  for (let i = 0; i < OPS_PER_TRIAL; i++) {
    let applied = false;
    for (let attempt = 0; attempt < 12 && !applied; attempt++) {
      const op = OPS[rng.int(OPS.length)];
      const t0 = performance.now();
      let result: OpOutput | null;
      try {
        result = op.run(x, rng);
      } catch (err) {
        steps.push({
          op: op.name, detail: '', inShape: x.shape.slice(), outShape: x.shape.slice(),
          ms: performance.now() - t0, skipped: `异常: ${err instanceof Error ? err.message : String(err)}`
        });
        skipped++;
        continue;              
      }
      if (result === null) continue;               
      const ms = performance.now() - t0;
      const out = result.out;
      const valid = out.size === prod(out.shape) && allFinite(out.data);
      if (!valid) {
        steps.push({
          op: op.name, detail: result.detail, inShape: x.shape.slice(), outShape: out.shape.slice(),
          ms, skipped: '数值非有限（溢出/NaN），自动回滚'
        });
        skipped++;
        applied = true;                     
        continue;
      }
      steps.push({ op: op.name, detail: result.detail, inShape: x.shape.slice(), outShape: out.shape.slice(), ms });
      opHistogram[op.name] = (opHistogram[op.name] ?? 0) + 1;
      x = out;
      applied = true;
    }
  }
  let grad: TrialRecord['grad'] = 'n/a';
  let gradError: string | undefined;
  if (GRAD_CHECK && x.requiresGrad) {
    try {
      const up = tensor(randomData(x.shape, rng, -1, 1), x.shape);
      x.backward(up);
      if (root.grad && allFinite(root.grad)) grad = 'ok';
      else {
        grad = 'fail';
        gradError = root.grad ? '存在非有限梯度' : '根张量未收到梯度';
      }
    } catch (err) {
      grad = 'fail';
      gradError = err instanceof Error ? err.message : String(err);
    }
  } else if (GRAD_CHECK) {
    grad = 'n/a';                                  
  }
  const ok = steps.every((s) => !s.skipped) && x.size === prod(x.shape) && allFinite(x.data);
  return {
    trial,
    ok,
    rootShape,
    finalShape: x.shape.slice(),
    steps,
    skipped,
    ms: performance.now() - started,
    grad,
    gradError
  };
}
function main(): void {
  const rng = createRandom(SEED);
  const records: TrialRecord[] = [];
  const started = performance.now();
  console.log(`随机多维算子自动运算：trials=${TRIALS} ops/trial=${OPS_PER_TRIAL} seed=${SEED} maxNdim=${MAX_NDIM} gradCheck=${GRAD_CHECK}`);
  console.log(`算子池（${DISTINCT_OPS.length} 个内置算子 / ${OPS.length} 个执行变体）：${DISTINCT_OPS.join(', ')}\n`);
  for (let t = 1; t <= TRIALS; t++) {
    const rec = runTrial(t, rng);
    records.push(rec);
    const chain = rec.steps
      .map((s) => (s.skipped ? `✗${s.op}(${s.skipped})` : `${s.detail}→[${s.outShape.join(',')}]`))
      .join(' → ');
    const status = rec.ok ? '✓' : '△';
    const gradText = rec.grad === 'ok' ? '梯度✓' : rec.grad === 'fail' ? `梯度✗(${rec.gradError})` : '梯度n/a';
    console.log(
      `[trial ${String(t).padStart(2, '0')}] ${status} [${rec.rootShape.join(',')}] ${chain} | ${rec.ms.toFixed(2)}ms | ${gradText}`
    );
  }
  const totalMs = performance.now() - started;
  const passed = records.filter((r) => r.ok).length;
  const executed = records.reduce((n, r) => n + r.steps.filter((s) => !s.skipped).length, 0);
  const skipped = records.reduce((n, r) => n + r.skipped, 0);
  const gradOk = records.filter((r) => r.grad === 'ok').length;
  const gradFail = records.filter((r) => r.grad === 'fail').length;
  const gradNa = records.filter((r) => r.grad === 'n/a').length;
  const sorted = records.map((r) => r.ms).sort((a, b) => a - b);
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
  const hist = Object.entries(opHistogram).sort((a, b) => b[1] - a[1]);
  console.log('\n=== 汇总 ===');
  console.log(`轮次 ${passed}/${TRIALS} 全部通过 | 已执行算子 ${executed} 次 | 自动回滚/跳过 ${skipped} 次`);
  console.log(`梯度校验：✓ ${gradOk} / ✗ ${gradFail} / n/a ${gradNa}`);
  console.log(`算子使用直方图：${hist.map(([k, v]) => `${k}:${v}`).join(' ')}`);
  console.log(`耗时：总计 ${totalMs.toFixed(1)}ms，单轮均值 ${(totalMs / TRIALS).toFixed(2)}ms，P95 ${p95.toFixed(2)}ms`);
  const report = {
    format: 'nova3d-random-multidim-ops-report',
    createdAt: new Date().toISOString(),
    config: { trials: TRIALS, opsPerTrial: OPS_PER_TRIAL, seed: SEED, maxNdim: MAX_NDIM, gradCheck: GRAD_CHECK },
    summary: {
      passed,
      total: TRIALS,
      executedOps: executed,
      skippedOps: skipped,
      grad: { ok: gradOk, fail: gradFail, na: gradNa },
      opHistogram: Object.fromEntries(hist),
      totalMs: Number(totalMs.toFixed(2)),
      avgTrialMs: Number((totalMs / TRIALS).toFixed(2)),
      p95TrialMs: Number(p95.toFixed(2))
    },
    trials: records
  };
  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, JSON.stringify(report, null, 2));
  console.log(`报告已写入 ${OUT_PATH}`);
}
main();
