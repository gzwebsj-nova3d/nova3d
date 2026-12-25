import { describe, it, expect } from 'vitest';
import type { Field } from '../src/spatial/types';
import { knnGraph } from '../src/spatial';
import {
  edgeMidpointStep, taubinStep, detectSymmetryAxis, mirrorPairs, symmetryStep, symmetryError
} from '../src/spatial/meshQuality';
function fieldFromPoints(pts: number[][]): Field {
  return { data: Float64Array.from(pts.flat()), rows: pts.length, cols: 3 };
}
function centroidOf(X: Field): [number, number, number] {
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < X.rows; i++) {
    cx += X.data[i * 3]; cy += X.data[i * 3 + 1]; cz += X.data[i * 3 + 2];
  }
  return [cx / X.rows, cy / X.rows, cz / X.rows];
}
describe('meshQuality 网格质量算子', () => {
  describe('线平滑 edgeMidpointStep', () => {
    it('把锯齿折线拉向邻居均值，位移方向正确', () => {
      const X = fieldFromPoints([[0, 0, 0], [1, 0.4, 0], [2, 0, 0], [3, -0.4, 0], [4, 0, 0]]);
      const edges = knnGraph(X, 2);
      const Y = edgeMidpointStep(X, edges, 0.5);
      expect(Y.data[1 * 3 + 1]).toBeLessThan(X.data[1 * 3 + 1]);
      expect(Y.data[0 * 3 + 1]).toBeGreaterThanOrEqual(X.data[0 * 3 + 1]);
    });
    it('alpha=0 时保持不变', () => {
      const X = fieldFromPoints([[0, 0, 0], [1, 1, 0], [2, 0, 1]]);
      const Y = edgeMidpointStep(X, knnGraph(X, 2), 0);
      expect(Array.from(Y.data)).toEqual(Array.from(X.data));
    });
    it('多次迭代后折叠到质心（平滑收敛）', () => {
      let X = fieldFromPoints([[0, 0, 0], [1, 2, 0], [2, 0, 3], [0, 1, 1]]);
      const edges = knnGraph(X, 3);
      for (let i = 0; i < 120; i++) X = edgeMidpointStep(X, edges, 0.2);
      const c = centroidOf(X);
      for (let i = 0; i < X.rows; i++) {
        for (let d = 0; d < 3; d++) expect(Math.abs(X.data[i * 3 + d] - c[d])).toBeLessThan(1e-3);
      }
    });
  });
  describe('点平整 taubinStep', () => {
    it('平整毛刺且比纯拉普拉斯更保体积', () => {
      const pts: number[][] = [];
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * Math.PI * 2;
        pts.push([Math.cos(a), Math.sin(a), 0]);
      }
      pts[0] = [2.2, 0, 0];
      const X = fieldFromPoints(pts);
      const edges = knnGraph(X, 4);
      let taubin = fieldFromPoints(pts);
      let laplace = fieldFromPoints(pts);
      for (let i = 0; i < 30; i++) {
        taubin = taubinStep(taubin, edges, 0.35, 0.4);
        laplace = edgeMidpointStep(laplace, edges, 0.35);
      }
      const rT = Math.hypot(taubin.data[0], taubin.data[1]);
      const rL = Math.hypot(laplace.data[0], laplace.data[1]);
      expect(rT).toBeLessThan(2.2);
      expect(rL).toBeLessThan(2.2);
      const avg = (X: Field) => {
        let s = 0;
        for (let i = 1; i < X.rows; i++) s += Math.hypot(X.data[i * 3], X.data[i * 3 + 1]);
        return s / (X.rows - 1);
      };
      expect(Math.abs(avg(taubin) - 1)).toBeLessThan(Math.abs(avg(laplace) - 1));
    });
    it('规则环上近似不动（低曲率保持）', () => {
      const pts: number[][] = [];
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2;
        pts.push([Math.cos(a), Math.sin(a), 0]);
      }
      const X = fieldFromPoints(pts);
      const edges = knnGraph(X, 2);
      let Y = fieldFromPoints(pts);
      for (let i = 0; i < 10; i++) Y = taubinStep(Y, edges, 0.35, 0.4);
      let maxDrift = 0;
      for (let i = 0; i < X.rows; i++) {
        for (let d = 0; d < 3; d++) maxDrift = Math.max(maxDrift, Math.abs(Y.data[i * 3 + d] - X.data[i * 3 + d]));
      }
      expect(maxDrift).toBeLessThan(0.02);
    });
  });
  describe('面对称 detectSymmetryAxis / symmetryStep', () => {
    it('自动检测出 X 对称面（左右对称的点云）', () => {
      const pts: number[][] = [];
      for (const x of [-3, -1.5, 1.5, 3]) {
        for (const y of [-2, 0.5, 3]) pts.push([x, y, 0.7 * y + 1]);
      }
      const X = fieldFromPoints(pts);
      const plane = detectSymmetryAxis(X);
      expect(plane.axis).toBe(0);
      expect(Math.abs(plane.center[0])).toBeLessThan(1e-9);
      expect(plane.error).toBeLessThan(1e-9);
    });
    it('自动检测出 Y 对称面', () => {
      const pts: number[][] = [];
      for (const y of [-3, -1.5, 1.5, 3]) {
        for (const x of [-2, 0.5, 4]) pts.push([1.7 * x + 1, y, 0.6 * x]);
      }
      const X = fieldFromPoints(pts);
      const plane = detectSymmetryAxis(X);
      expect(plane.axis).toBe(1);
      expect(plane.error).toBeLessThan(1e-9);
    });
    it('面对称迭代降低镜像误差且保持质心', () => {
      const pts: number[][] = [];
      for (const x of [-3, -1.5, 1.5, 3]) {
        for (const y of [-2, 0, 2]) pts.push([x, y, 0]);
      }
      pts[0][0] -= 0.6;
      const X = fieldFromPoints(pts);
      const plane = detectSymmetryAxis(X);
      const pairs = mirrorPairs(X, plane);
      const before = symmetryError(X, plane);
      const c0 = centroidOf(X);
      let Y = fieldFromPoints(pts);
      for (let i = 0; i < 20; i++) Y = symmetryStep(Y, pairs, plane, 0.3);
      const after = symmetryError(Y, plane);
      expect(after).toBeLessThan(before + 1e-6);
      const c1 = centroidOf(Y);
      for (let d = 0; d < 3; d++) expect(Math.abs(c1[d] - c0[d])).toBeLessThan(1e-6);
    });
    it('完全对称的点云镜像误差接近 0', () => {
      const pts: number[][] = [];
      for (const x of [-2, -1, 1, 2]) for (const y of [-1, 0, 1]) pts.push([x, y, 0]);
      const X = fieldFromPoints(pts);
      const plane = detectSymmetryAxis(X);
      expect(symmetryError(X, plane)).toBeLessThan(1e-9);
    });
  });
});
