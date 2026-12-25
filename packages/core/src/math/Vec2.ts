import { EPSILON } from './Constants';
export class Vec2 {
  x: number;
  y: number;
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  static zero(): Vec2 {
    return new Vec2(0, 0);
  }
  static one(): Vec2 {
    return new Vec2(1, 1);
  }
  set(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }
  copy(v: Vec2): this {
    this.x = v.x;
    this.y = v.y;
    return this;
  }
  clone(): Vec2 {
    return new Vec2(this.x, this.y);
  }
  add(v: Vec2): this {
    this.x += v.x;
    this.y += v.y;
    return this;
  }
  sub(v: Vec2): this {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }
  scale(s: number): this {
    this.x *= s;
    this.y *= s;
    return this;
  }
  dot(v: Vec2): number {
    return this.x * v.x + this.y * v.y;
  }
  cross(v: Vec2): number {
    return this.x * v.y - this.y * v.x;
  }
  lengthSq(): number {
    return this.x * this.x + this.y * this.y;
  }
  length(): number {
    return Math.sqrt(this.lengthSq());
  }
  normalize(): this {
    const len = this.length();
    if (len > EPSILON) {
      const inv = 1 / len;
      this.x *= inv;
      this.y *= inv;
    }
    return this;
  }
  distanceTo(v: Vec2): number {
    return Math.hypot(this.x - v.x, this.y - v.y);
  }
  lerp(v: Vec2, t: number): this {
    this.x += (v.x - this.x) * t;
    this.y += (v.y - this.y) * t;
    return this;
  }
  equals(v: Vec2, eps = EPSILON): boolean {
    return Math.abs(this.x - v.x) <= eps && Math.abs(this.y - v.y) <= eps;
  }
  toArray(out: number[] = [], offset = 0): number[] {
    out[offset] = this.x;
    out[offset + 1] = this.y;
    return out;
  }
}