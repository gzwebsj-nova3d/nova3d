import type { FlowDomain, FlowEdge } from '../domain';
import type { FlowParticle } from '../particle';
import { createParticle } from '../particle';
import type { TopologyThresholds } from '../params';
import type { Vec3 } from '../vec';
import { vcross, vnorm, vnormSq, vsub } from '../vec';
import { clamp01, mean } from '../numeric';
import { SpatialGrid } from './gridIndex';
export interface TopologyReport {
  removed: number[];
  added: number[];
  merged: Array<{ kept: number; absorbed: number }>;
  facesBefore: number;
  facesAfter: number;
}
export interface TopologyOutcome {
  faces: number[][];
  report: TopologyReport;
}
function isDegenerateFace(face: readonly number[]): boolean {
  if (face.length < 3) return true;
  return new Set(face).size !== face.length;
}
function isCollinearFace(face: readonly number[], positions: Map<number, Vec3>, collinearEps: number): boolean {
  if (face.length < 3) return true;
  for (let i = 0; i + 2 < face.length; i++) {
    const a = positions.get(face[i]);
    const b = positions.get(face[i + 1]);
    const c = positions.get(face[i + 2]);
    if (!a || !b || !c) continue;
    if (vnorm(vcross(vsub(b, a), vsub(c, a))) >= collinearEps) return false;
  }
  return true;
}
export function applyTopology(
  domain: FlowDomain,
  faces: readonly number[][],
  gradients: ReadonlyMap<number, number>,
  pool: FlowParticle[],
  thresholds: TopologyThresholds
): TopologyOutcome {
  const report: TopologyReport = {
    removed: [],
    added: [],
    merged: [],
    facesBefore: faces.length,
    facesAfter: faces.length
  };
  const lowWeight = new Set(
    domain.particles.filter((p) => p.weight < thresholds.minWeight).map((p) => p.id)
  );
  if (lowWeight.size > 0) {
    domain.particles = domain.particles.filter((p) => !lowWeight.has(p.id));
    domain.edges = domain.edges.filter((e) => !lowWeight.has(e.a) && !lowWeight.has(e.b));
    report.removed.push(...[...lowWeight].sort((a, b) => a - b));
  }
  let working: number[][] = faces
    .map((f) => f.filter((id) => !lowWeight.has(id)))
    .filter((f) => !isDegenerateFace(f));
  const positions = () => new Map(domain.particles.map((p) => [p.id, p.x] as [number, Vec3]));
  let pos = positions();
  working = working.filter((f) => !isCollinearFace(f, pos, thresholds.collinearEps));
  const overlapRemoved = new Set<number>();
  const sorted = [...domain.particles].sort((a, b) => a.id - b.id);
  const overlapGrid = new SpatialGrid(sorted, Math.max(Math.sqrt(thresholds.overlapDistSq), 1e-6));
  for (const p of sorted) {
    if (overlapRemoved.has(p.id)) continue;
    for (const q of overlapGrid.candidates(p.x, thresholds.overlapDistSq)) {
      if (q.id <= p.id || overlapRemoved.has(q.id)) continue;
      if (vnormSq(vsub(p.x, q.x)) < thresholds.overlapDistSq) {
        overlapRemoved.add(q.id);
      }
    }
  }
  if (overlapRemoved.size > 0) {
    domain.particles = domain.particles.filter((p) => !overlapRemoved.has(p.id));
    domain.edges = domain.edges.filter((e) => !overlapRemoved.has(e.a) && !overlapRemoved.has(e.b));
    working = working
      .map((f) => f.filter((id) => !overlapRemoved.has(id)))
      .filter((f) => !isDegenerateFace(f));
    report.removed.push(...[...overlapRemoved].sort((a, b) => a - b));
  }
  pos = positions();
  const densityGrid = new SpatialGrid(domain.particles, Math.sqrt(thresholds.densityDistSq));
  const addCandidates = domain.particles
    .filter((p) => {
      const grad = gradients.get(p.id) ?? 0;
      const hasNeighbor = densityGrid
        .candidates(pos.get(p.id)!, thresholds.densityDistSq)
        .some((q) => q.id !== p.id && vnormSq(vsub(pos.get(p.id)!, pos.get(q.id)!)) < thresholds.densityDistSq);
      return grad >= thresholds.addGradient || !hasNeighbor;
    })
    .sort((a, b) => a.id - b.id);
  const offset = Math.sqrt(thresholds.densityDistSq) / 2;
  for (const trigger of addCandidates) {
    if (pool.length === 0) break;
    const source = pool.shift()!;
    const fresh = createParticle({
      id: source.id,
      tags: ['appended'],
      x: [trigger.x[0] + offset, trigger.x[1], trigger.x[2]] as Vec3,
      weight: trigger.weight,
      k: trigger.k,
      t: trigger.t
    });
    domain.particles.push(fresh);
    domain.edges.push({ a: trigger.id, b: fresh.id } satisfies FlowEdge);
    report.added.push(fresh.id);
  }
  const absorbed = new Map<number, number>();                          
  const mergeGrid = new SpatialGrid(domain.particles, Math.sqrt(thresholds.mergeDistSq));
  const nearPairs: Array<[FlowParticle, FlowParticle]> = [];
  const list = domain.particles.slice().sort((a, b) => a.id - b.id);
  for (const p of list) {
    for (const q of mergeGrid.candidates(p.x, thresholds.mergeDistSq)) {
      if (q.id <= p.id) continue;
      if (vnormSq(vsub(p.x, q.x)) < thresholds.mergeDistSq) nearPairs.push([p, q]);
    }
  }
  nearPairs.sort((x, y) => (x[0].id !== y[0].id ? x[0].id - y[0].id : x[1].id - y[1].id));
  for (const [pa, pb] of nearPairs) {
    if (absorbed.has(pa.id) || absorbed.has(pb.id)) continue;
    if (vnormSq(vsub(pa.x, pb.x)) >= thresholds.mergeDistSq) continue;
    const kept = pa.weight > pb.weight ? pa : pb.weight > pa.weight ? pb : pa.id < pb.id ? pa : pb;
    const other = kept === pa ? pb : pa;
    const wSum = kept.weight + other.weight;
    if (wSum <= 0) continue;
    kept.x = [0, 1, 2].map((axis) =>
      clamp01Field((kept.x[axis] * kept.weight + other.x[axis] * other.weight) / wSum)
    ) as Vec3;
    kept.weight = clamp01(wSum);
    absorbed.set(other.id, kept.id);
    report.merged.push({ kept: kept.id, absorbed: other.id });
  }
  if (absorbed.size > 0) {
    domain.particles = domain.particles.filter((p) => !absorbed.has(p.id));
    const remap = (id: number) => absorbed.get(id) ?? id;
    domain.edges = dedupeEdges(
      domain.edges.map((e) => ({ a: remap(e.a), b: remap(e.b) })).filter((e) => e.a !== e.b)
    );
    working = working
      .map((f) => dedupeIds(f.map(remap)))
      .filter((f) => !isDegenerateFace(f));
  }
  report.facesAfter = working.length;
  return { faces: working, report };
}
function clamp01Field(value: number): number {
  return Number.isFinite(value) ? value : 0;
}
function dedupeIds(ids: readonly number[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}
function dedupeEdges(edges: readonly FlowEdge[]): FlowEdge[] {
  const seen = new Set<string>();
  const out: FlowEdge[] = [];
  for (const e of edges) {
    const key = e.a < e.b ? `${e.a},${e.b}` : `${e.b},${e.a}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ a: e.a, b: e.b });
    }
  }
  return out;
}
export function averageGradient(gradients: ReadonlyMap<number, number>): number {
  return mean([...gradients.values()]);
}
