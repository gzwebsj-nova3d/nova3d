import type { FlowParticle } from './particle';
import { cloneParticle } from './particle';
export interface FlowEdge {
  readonly a: number;
  readonly b: number;
}
export interface FlowDomain {
  particles: FlowParticle[];
  edges: FlowEdge[];
}
export const MAX_PARTICLES = 1_000_000;
export function createDomain(
  particles: readonly FlowParticle[] = [],
  edges: readonly FlowEdge[] = []
): FlowDomain {
  const domain: FlowDomain = { particles: [...particles], edges: [...edges] };
  validateDomain(domain);
  return domain;
}
export function validateDomain(domain: FlowDomain): void {
  if (domain.particles.length > MAX_PARTICLES) {
    throw new Error(`粒子数 ${domain.particles.length} 超出有限论域上限 ${MAX_PARTICLES}`);
  }
  const seen = new Set<number>();
  for (const p of domain.particles) {
    if (seen.has(p.id)) throw new Error(`论域公理2 违反：粒子 id ${p.id} 重复`);
    seen.add(p.id);
  }
  for (const e of domain.edges) {
    if (!seen.has(e.a) || !seen.has(e.b)) {
      throw new Error(`边 (${e.a},${e.b}) 引用了不存在的粒子 id`);
    }
  }
}
export function findParticle(domain: FlowDomain, id: number): FlowParticle | undefined {
  return domain.particles.find((p) => p.id === id);
}
export function adjacencyDegrees(domain: FlowDomain): Map<number, number> {
  const degrees = new Map<number, number>();
  for (const p of domain.particles) degrees.set(p.id, 0);
  for (const e of domain.edges) {
    degrees.set(e.a, (degrees.get(e.a) ?? 0) + 1);
    degrees.set(e.b, (degrees.get(e.b) ?? 0) + 1);
  }
  return degrees;
}
export function cloneDomain(domain: FlowDomain): FlowDomain {
  return {
    particles: domain.particles.map(cloneParticle),
    edges: domain.edges.map((e) => ({ a: e.a, b: e.b }))
  };
}
