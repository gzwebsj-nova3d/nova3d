import { EPSILON } from './Constants';
import { Vec3 } from './Vec3';
export class Ray {
  readonly origin: Vec3;
  readonly direction: Vec3;
  constructor(origin?: Vec3, direction?: Vec3) {
    this.origin = origin ? origin.clone() : new Vec3();
    this.direction = direction ? direction.clone().normalize() : new Vec3(0, 0, -1);
  }
  set(origin: Vec3, direction: Vec3): this {
    this.origin.copy(origin);
    this.direction.copy(direction).normalize();
    return this;
  }
  at(t: number, out: Vec3 = new Vec3()): Vec3 {
    return out.copy(this.direction).scale(t).add(this.origin);
  }
  intersectAABB(min: Vec3, max: Vec3): number {
    let tmin = -Infinity;
    let tmax = Infinity;
    for (const axis of ['x', 'y', 'z'] as const) {
      const o = this.origin[axis];
      const d = this.direction[axis];
      const lo = min[axis];
      const hi = max[axis];
      if (Math.abs(d) < EPSILON) {
        if (o < lo || o > hi) return -1;
      } else {
        const inv = 1 / d;
        let t1 = (lo - o) * inv;
        let t2 = (hi - o) * inv;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return -1;
      }
    }
    if (tmax < 0) return -1;
    return tmin >= 0 ? tmin : tmax;
  }
  intersectTriangle(
    a: Vec3,
    b: Vec3,
    c: Vec3,
    options: { backfaceCulling?: boolean; out?: { t: number; u: number; v: number } } = {}
  ): { t: number; u: number; v: number } | null {
    const backfaceCulling = options.backfaceCulling ?? true;
    const out = options.out ?? { t: 0, u: 0, v: 0 };
    const edge1 = _rayVec1.copy(b).sub(a);
    const edge2 = _rayVec2.copy(c).sub(a);
    const h = _rayVec3.copy(this.direction).cross(edge2);
    const det = edge1.dot(h);
    if (backfaceCulling ? det < EPSILON : Math.abs(det) < EPSILON) return null;
    const invDet = 1 / det;
    const s = _rayVec4.copy(this.origin).sub(a);
    const u = invDet * s.dot(h);
    if (u < 0 || u > 1) return null;
    const q = _rayVec5.copy(s).cross(edge1);
    const v = invDet * this.direction.dot(q);
    if (v < 0 || u + v > 1) return null;
    const t = invDet * edge2.dot(q);
    if (t < EPSILON) return null;
    out.t = t;
    out.u = u;
    out.v = v;
    return out;
  }
  clone(): Ray {
    return new Ray(this.origin, this.direction);
  }
}
const _rayVec1 = new Vec3();
const _rayVec2 = new Vec3();
const _rayVec3 = new Vec3();
const _rayVec4 = new Vec3();
const _rayVec5 = new Vec3();