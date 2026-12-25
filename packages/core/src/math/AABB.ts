import { Vec3 } from './Vec3';
export class AABB {
  readonly min: Vec3;
  readonly max: Vec3;
  constructor(min?: Vec3, max?: Vec3) {
    this.min = min ? min.clone() : new Vec3(Infinity, Infinity, Infinity);
    this.max = max ? max.clone() : new Vec3(-Infinity, -Infinity, -Infinity);
  }
  static empty(): AABB {
    return new AABB();
  }
  set(min: Vec3, max: Vec3): this {
    this.min.copy(min);
    this.max.copy(max);
    return this;
  }
  makeEmpty(): this {
    this.min.set(Infinity, Infinity, Infinity);
    this.max.set(-Infinity, -Infinity, -Infinity);
    return this;
  }
  isEmpty(): boolean {
    return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
  }
  expandByPoint(p: Vec3): this {
    this.min.x = Math.min(this.min.x, p.x);
    this.min.y = Math.min(this.min.y, p.y);
    this.min.z = Math.min(this.min.z, p.z);
    this.max.x = Math.max(this.max.x, p.x);
    this.max.y = Math.max(this.max.y, p.y);
    this.max.z = Math.max(this.max.z, p.z);
    return this;
  }
  expandByAABB(b: AABB): this {
    this.expandByPoint(b.min);
    this.expandByPoint(b.max);
    return this;
  }
  expandByScalar(s: number): this {
    this.min.x -= s; this.min.y -= s; this.min.z -= s;
    this.max.x += s; this.max.y += s; this.max.z += s;
    return this;
  }
  getCenter(out: Vec3 = new Vec3()): Vec3 {
    return out.set(
      (this.min.x + this.max.x) * 0.5,
      (this.min.y + this.max.y) * 0.5,
      (this.min.z + this.max.z) * 0.5
    );
  }
  getSize(out: Vec3 = new Vec3()): Vec3 {
    return out.set(this.max.x - this.min.x, this.max.y - this.min.y, this.max.z - this.min.z);
  }
  getRadius(): number {
    if (this.isEmpty()) return 0;
    const dx = this.max.x - this.min.x;
    const dy = this.max.y - this.min.y;
    const dz = this.max.z - this.min.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) * 0.5;
  }
  containsPoint(p: Vec3): boolean {
    return (
      p.x >= this.min.x && p.x <= this.max.x &&
      p.y >= this.min.y && p.y <= this.max.y &&
      p.z >= this.min.z && p.z <= this.max.z
    );
  }
  intersectsAABB(b: AABB): boolean {
    return !(
      b.max.x < this.min.x || b.min.x > this.max.x ||
      b.max.y < this.min.y || b.min.y > this.max.y ||
      b.max.z < this.min.z || b.min.z > this.max.z
    );
  }
  clone(): AABB {
    return new AABB(this.min, this.max);
  }
}