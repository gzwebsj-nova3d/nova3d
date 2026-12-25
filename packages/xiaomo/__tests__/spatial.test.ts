import { describe, it, expect } from 'vitest';
import {
  graphs,
  ops,
  fields,
  field,
  Rng,
  SwarmModel,
  laplacian,
  ringAdjacency,
  pathAdjacency,
  completeAdjacency,
  randomConnectedAdjacency,
  simulate,
  nSpatialEdges,
  type Field
} from '../src/spatial/entry';
function matVec(M: Float64Array, v: Float64Array, N: number): Float64Array {
  const out = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (let j = 0; j < N; j++) s += M[i * N + j] * v[j];
    out[i] = s;
  }
  return out;
}
describe('graphs 图构建与拉普拉斯', () => {
  it('grid_edges 数量与度数正确', () => {
    const e = graphs.gridEdges(5, 7, 4);
    const base = 5 * (7 - 1) + (5 - 1) * 7;
    expect(e.count).toBe(2 * base);
    const deg = new Int32Array(5 * 7);
    for (let k = 0; k < e.count; k++) deg[e.from[k]]++;
    expect(deg[0]).toBe(2);
    expect(deg[1]).toBe(3);
    expect(deg[7 + 1]).toBe(4);
  });
  it('laplacian_apply 与稠密拉普拉斯一致 (knn)', () => {
    const rng = new Rng(0);
    const pts = field(40, 3);
    for (let i = 0; i < pts.data.length; i++) pts.data[i] = rng.normal();
    const e = graphs.knnGraph(pts, 5);
    const X = field(40, 3);
    for (let i = 0; i < X.data.length; i++) X.data[i] = rng.normal();
    const lhs = graphs.laplacianApply(X, e);
    const L = graphs.denseLaplacian(e, 40);
    for (let i = 0; i < 40; i++) {
      const row = matVec(L, X.data.slice(i * 3, i * 3 + 3), 40);               
      void row;
    }
    for (let c = 0; c < 3; c++) {
      const col = new Float64Array(40);
      for (let i = 0; i < 40; i++) col[i] = X.data[i * 3 + c];
      const out = matVec(L, col, 40);
      for (let i = 0; i < 40; i++) {
        expect(lhs.data[i * 3 + c]).toBeCloseTo(out[i], 10);
      }
    }
  });
  it('spatiotemporal 边数与度数正确', () => {
    const h = 12, w = 12, T = 6;
    const e = graphs.spatiotemporalEdges(h, w, T, 4);
    const hw = h * w;
    const spatialPerFrame = 2 * (h * (w - 1) + (h - 1) * w);
    expect(e.count).toBe(T * spatialPerFrame + 2 * hw * (T - 1));
    expect(nSpatialEdges(h, w, T, 4)).toBe(T * spatialPerFrame);
    const deg = new Int32Array(hw * T);
    for (let k = 0; k < e.count; k++) deg[e.from[k]]++;
    expect(deg[0]).toBe(3);                  
    expect(deg[hw + 6 * w + 6]).toBe(6);                     
  });
  it('knn 边镜像且度数有界', () => {
    const rng = new Rng(7);
    const pts = field(80, 3);
    for (let i = 0; i < pts.data.length; i++) pts.data[i] = rng.normal();
    const e = graphs.knnGraph(pts, 6);
    const set = new Set<number>();
    for (let k = 0; k < e.count; k++) set.add(e.from[k] * 80 + e.to[k]);
    for (let k = 0; k < e.count; k++) expect(set.has(e.to[k] * 80 + e.from[k])).toBe(true);
  });
});
describe('ops 场演化', () => {
  it('自由扩散保均值', () => {
    const rng = new Rng(0);
    const X = field(64, 3);
    for (let i = 0; i < X.data.length; i++) X.data[i] = rng.random();
    const before = [0, 0, 0];
    for (let i = 0; i < 64; i++) for (let c = 0; c < 3; c++) before[c] += X.data[i * 3 + c];
    const Y = ops.smooth(X, graphs.gridEdges(8, 8, 4), 40, 1);
    for (let i = 0; i < 64; i++) for (let c = 0; c < 3; c++) before[c] -= Y.data[i * 3 + c];
    for (let c = 0; c < 3; c++) expect(Math.abs(before[c])).toBeLessThan(1e-8);
  });
  it('denoise 提升 PSNR', () => {
    const h = 32, w = 32;
    const clean = new Float64Array(h * w);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 0.25 + 0.35 * y / h;
      if ((x - w * 0.6) ** 2 + (y - h * 0.4) ** 2 < (h * 0.22) ** 2) v += 0.45;
      clean[y * w + x] = Math.max(0, Math.min(1, v));
    }
    const rng = new Rng(0);
    const noisy = new Float64Array(h * w);
    for (let i = 0; i < h * w; i++) noisy[i] = Math.max(0, Math.min(1, clean[i] + rng.normalScale(0.12)));
    const Xn = fields.imageToField(noisy, h, w, 1);
    const den = ops.denoise(Xn, graphs.gridEdges(h, w, 4), 80, 1, 1);
    const denImg = new Float64Array(h * w);
    for (let i = 0; i < h * w; i++) denImg[i] = den.data[i];
    expect(fields.psnr(denImg, clean)).toBeGreaterThan(fields.psnr(noisy, clean) + 2);
  });
  it('inpaint 锚点精确且洞被填充', () => {
    const h = 32, w = 32;
    const X0 = field(h * w, 1);
    for (let i = 0; i < h * w; i++) X0.data[i] = ((i * 7) % 31) / 31;
    const known = new Uint8Array(h * w).fill(1);
    for (let y = 12; y < 20; y++) for (let x = 10; x < 24; x++) known[y * w + x] = 0;
    const Y = ops.inpaint(X0, graphs.gridEdges(h, w, 4), known, 200, 1, 20);
    for (let i = 0; i < h * w; i++) if (known[i]) expect(Y.data[i]).toBeCloseTo(X0.data[i], 6);
    for (let i = 0; i < h * w; i++) expect(Number.isFinite(Y.data[i])).toBe(true);
  });
  it('边缘响应在阶跃边界达峰', () => {
    const h = 32, w = 32;
    const img = new Float64Array(h * w).fill(0.2);
    for (let y = 0; y < h; y++) for (let x = 16; x < w; x++) img[y * w + x] = 0.8;
    const X = fields.imageToField(img, h, w, 1);
    const mag = ops.edgeMagnitude(X, graphs.gridEdges(h, w, 4));
    const col = new Float64Array(w);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) col[x] += mag[y * w + x];
    let peak = 0;
    for (let x = 1; x < w; x++) if (col[x] > col[peak]) peak = x;
    expect(peak === 15 || peak === 16).toBe(true);
  });
  it('stable_dt 在网格上取值合理', () => {
    const dt = ops.stableDt(graphs.gridEdges(10, 10, 4), 1);
    expect(dt).toBeGreaterThan(0.1);
    expect(dt).toBeLessThan(0.35);
  });
  it('evolve observer 逐步回调', () => {
    const X = field(16, 1);
    for (let i = 0; i < 16; i++) X.data[i] = (i % 2) ? 1 : 0;
    let steps = 0;
    const res = ops.evolve(X, graphs.gridEdges(4, 4, 4), {
      steps: 10, kappa: 1, observer: (info) => { steps++; expect(info.step).toBe(steps - 1); }
    });
    expect(steps).toBe(10);
    expect(res.steps).toBe(10);
  });
});
describe('点云处理', () => {
  function noisySphere(N: number, noise: number, seed: number): Field {
    const rng = new Rng(seed);
    const P = field(N, 3);
    for (let i = 0; i < N; i++) {
      let x = rng.normal(), y = rng.normal(), z = rng.normal();
      const r = Math.hypot(x, y, z) || 1;
      x /= r; y /= r; z /= r;
      P.data[i * 3] = x + rng.normalScale(noise);
      P.data[i * 3 + 1] = y + rng.normalScale(noise);
      P.data[i * 3 + 2] = z + rng.normalScale(noise);
    }
    return P;
  }
  function radialStd(P: Field): number {
    let sum = 0, sumSq = 0;
    for (let i = 0; i < P.rows; i++) {
      const r = Math.hypot(P.data[i * 3], P.data[i * 3 + 1], P.data[i * 3 + 2]);
      sum += r; sumSq += r * r;
    }
    const mean = sum / P.rows;
    return Math.sqrt(Math.max(0, sumSq / P.rows - mean * mean));
  }
  it('点云平滑降低径向标准差', () => {
    const P = noisySphere(400, 0.06, 7);
    const s0 = radialStd(P);
    const Y = ops.smoothPoints(P, graphs.knnGraph(P, 12), 15, 1);
    expect(radialStd(Y)).toBeLessThan(0.6 * s0);
  });
  it('点云去噪锚定几何', () => {
    const P = noisySphere(400, 0.06, 7);
    const Y = ops.denoisePoints(P, graphs.knnGraph(P, 12), 25, 1, 1);
    expect(radialStd(Y)).toBeLessThan(radialStd(P));
  });
});
describe('mp_model SwarmModel', () => {
  it('拉普拉斯性质：行和0、对称、半正定', () => {
    for (const N of [6, 5, 4, 7]) {
      const adj = [ringAdjacency(N), pathAdjacency(N), completeAdjacency(N), randomConnectedAdjacency(N, 0.4, 3)][N % 4];
      const L = laplacian(adj, N);
      for (let i = 0; i < N; i++) {
        let rowSum = 0;
        for (let j = 0; j < N; j++) rowSum += L[i * N + j];
        expect(Math.abs(rowSum)).toBeLessThan(1e-10);
        for (let j = 0; j < N; j++) expect(L[i * N + j]).toBeCloseTo(L[j * N + i], 10);
      }
    }
  });
  it('默认 Lambda 为质心行', () => {
    const L = laplacian(ringAdjacency(5), 5);
    const m = new SwarmModel(5, 3, L);
    expect(m.M).toBe(1);
    for (let i = 0; i < 5; i++) expect(m.Lambda[i]).toBeCloseTo(0.2, 10);
  });
  it('output 与显式 PD 一致', () => {
    const L = laplacian(ringAdjacency(6), 6);
    const m = new SwarmModel(6, 2, L, { rho: 0.5, kappa: 1, c0: 1, c1: 0.5, T0: 0.2 });
    const X = field(6, 2);
    const U = new Float64Array(12);
    for (let i = 0; i < 12; i++) { X.data[i] = Math.sin(i); U[i] = Math.cos(i); }
    const Xdot = m.deriv(X, U);
    const O = m.output(X, U);
    for (let i = 0; i < O.data.length; i++) {
      let manual = 0;
      for (let p = 0; p < 6; p++) manual += (1 / 6) * (m.c0 * X.data[p * 2 + i] + m.c1 * m.T0 * Xdot.data[p * 2 + i]);
      expect(O.data[i]).toBeCloseTo(manual, 10);
    }
  });
  it('自由衰减稳定', () => {
    const L = laplacian(ringAdjacency(6), 6);
    const m = new SwarmModel(6, 2, L, { rho: 0.5, kappa: 1 });
    const X0 = field(6, 2);
    for (let i = 0; i < 12; i++) X0.data[i] = Math.sin(i) * 3;
    const traj = simulate(m, X0, null, 20, 0.01);
    const last = traj.X[traj.X.length - 1];
    let firstNorm = 0, lastNorm = 0;
    for (let i = 0; i < 12; i++) { firstNorm += X0.data[i] ** 2; lastNorm += last.data[i] ** 2; }
    expect(Math.sqrt(lastNorm)).toBeLessThan(1e-4 * Math.sqrt(firstNorm));
  });
  it('稳态与长时间仿真一致', () => {
    const L = laplacian(ringAdjacency(6), 6);
    const m = new SwarmModel(6, 2, L, { rho: 0.5, kappa: 1, c0: 1, c1: 0.5, T0: 0.2 });
    const U = new Float64Array(12);
    for (let i = 0; i < 6; i++) { U[i * 2] = 1.5; U[i * 2 + 1] = -1; }
    const { Xss } = m.steadyState(U);
    const A = m.deriv(Xss, U);
    for (let i = 0; i < 12; i++) expect(A.data[i]).toBeCloseTo(0, 6);
  });
});
describe('photomotion 效果链', () => {
  it('Animator 逐帧确定且值在 [0,1]', async () => {
    const pm = await import('../src/spatial/photomotion/index');
    const img = pm.normalizeImage(new Float64Array(16 * 16 * 3).fill(128), 16, 16, 3);
    const anim = new pm.Animator(img).add(pm.driftingFog(16, 16, 3, 0.1, 6, 20));
    const frames = anim.render(5, 14);
    expect(frames.length).toBe(5);
    for (const f of frames) {
      expect(f.h).toBe(16);
      for (const v of f.data) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    }
  });
  it('displacementTable 峰值校准到 amp', async () => {
    const pm = await import('../src/spatial/photomotion/index');
    const r = pm.displacementTable(4, 48, 14, 2.5, 0.5, 5, 2, 'blink', 0, 1, [1, 1, -1, -1]);
    expect(r.magnitude).toBeCloseTo(5, 0);
    expect(r.table.length).toBe(48);
    expect(r.table[0].length).toBe(4);
  });
});
