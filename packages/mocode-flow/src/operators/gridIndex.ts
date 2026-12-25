import type { FlowParticle } from '../particle';
import type { Vec3 } from '../vec';
import { vnormSq, vsub } from '../vec';
import { assertFinite } from '../numeric';
export class SpatialGrid {
  private readonly cellSize: number;
  private readonly cells = new Map<string, FlowParticle[]>();
  constructor(particles: readonly FlowParticle[], cellSize: number) {
    assertFinite(cellSize, '网格单元尺寸');
    if (cellSize <= 0) throw new Error(`网格单元尺寸必须为正，实际 ${cellSize}`);
    this.cellSize = cellSize;
    for (const p of particles) {
      const key = this.keyOf(p.x);
      const bucket = this.cells.get(key);
      if (bucket) bucket.push(p);
      else this.cells.set(key, [p]);
    }
  }
  private keyOf(x: Vec3): string {
    const ix = Math.floor(x[0] / this.cellSize);
    const iy = Math.floor(x[1] / this.cellSize);
    const iz = Math.floor(x[2] / this.cellSize);
    return `${ix},${iy},${iz}`;
  }
  candidates(center: Vec3, radiusSq: number): FlowParticle[] {
    const r = Math.sqrt(radiusSq);
    const out: FlowParticle[] = [];
    const min = [
      Math.floor((center[0] - r) / this.cellSize),
      Math.floor((center[1] - r) / this.cellSize),
      Math.floor((center[2] - r) / this.cellSize)
    ];
    const max = [
      Math.floor((center[0] + r) / this.cellSize),
      Math.floor((center[1] + r) / this.cellSize),
      Math.floor((center[2] + r) / this.cellSize)
    ];
    for (let ix = min[0]; ix <= max[0]; ix++) {
      for (let iy = min[1]; iy <= max[1]; iy++) {
        for (let iz = min[2]; iz <= max[2]; iz++) {
          const bucket = this.cells.get(`${ix},${iy},${iz}`);
          if (bucket) out.push(...bucket);
        }
      }
    }
    return out;
  }
}
function sortPairs(pairs: Array<[number, number]>): Array<[number, number]> {
  return pairs.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
}
export function gridNeighborhoodPairs(
  particles: readonly FlowParticle[],
  r0Sq: number
): Array<[number, number]> {
  assertFinite(r0Sq, '邻域阈值 r0');
  if (r0Sq <= 0) throw new Error('邻域平方阈值 r0 必须为正');
  const grid = new SpatialGrid(particles, Math.sqrt(r0Sq));
  const sorted = [...particles].sort((a, b) => a.id - b.id);
  const pairs: Array<[number, number]> = [];
  for (const p of sorted) {
    for (const q of grid.candidates(p.x, r0Sq)) {
      if (q.id <= p.id) continue;
      if (vnormSq(vsub(p.x, q.x)) < r0Sq) pairs.push([p.id, q.id]);
    }
  }
  return sortPairs(pairs);
}
export function gridCollisionPairs(
  a: readonly FlowParticle[],
  b: readonly FlowParticle[],
  epsSq: number
): Array<[number, number]> {
  assertFinite(epsSq, '碰撞阈值 ε');
  if (epsSq <= 0) throw new Error('碰撞平方阈值 ε 必须为正');
  const grid = new SpatialGrid(b, Math.sqrt(epsSq));
  const sortedA = [...a].sort((x, y) => x.id - y.id);
  const pairs: Array<[number, number]> = [];
  for (const p of sortedA) {
    const near = grid.candidates(p.x, epsSq).filter((q) => q.id !== p.id);
    for (const q of near.sort((x, y) => x.id - y.id)) {
      if (vnormSq(vsub(p.x, q.x)) < epsSq) pairs.push([p.id, q.id]);
    }
  }
  return pairs;
}
