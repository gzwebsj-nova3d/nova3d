import { EPSILON } from './Constants';
export class Vec3 {
  x: number;
  y: number;
  z: number;
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  static zero(): Vec3 {
    return new Vec3(0, 0, 0);
  }
  static one(): Vec3 {
    return new Vec3(1, 1, 1);
  }
  static up(): Vec3 {
    return new Vec3(0, 1, 0);
  }
  static forward(): Vec3 {
    return new Vec3(0, 0, -1);
  }
  static right(): Vec3 {
    return new Vec3(1, 0, 0);
  }
  set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  setScalar(s: number): this {
    this.x = this.y = this.z = s;
    return this;
  }
  copy(v: Vec3): this {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  clone(): Vec3 {
    return new Vec3(this.x, this.y, this.z);
  }
  add(v: Vec3): this {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
    return this;
  }
  addVectors(a: Vec3, b: Vec3): this {
    this.x = a.x + b.x;
    this.y = a.y + b.y;
    this.z = a.z + b.z;
    return this;
  }
  sub(v: Vec3): this {
    this.x -= v.x;
    this.y -= v.y;
    this.z -= v.z;
    return this;
  }
  subVectors(a: Vec3, b: Vec3): this {
    this.x = a.x - b.x;
    this.y = a.y - b.y;
    this.z = a.z - b.z;
    return this;
  }
  multiply(v: Vec3): this {
    this.x *= v.x;
    this.y *= v.y;
    this.z *= v.z;
    return this;
  }
  scale(s: number): this {
    this.x *= s;
    this.y *= s;
    this.z *= s;
    return this;
  }
  scaleVectors(v: Vec3, s: number): this {
    this.x = v.x * s;
    this.y = v.y * s;
    this.z = v.z * s;
    return this;
  }
  addScaledVector(v: Vec3, s: number): this {
    this.x += v.x * s;
    this.y += v.y * s;
    this.z += v.z * s;
    return this;
  }
  negate(): this {
    this.x = -this.x;
    this.y = -this.y;
    this.z = -this.z;
    return this;
  }
  dot(v: Vec3): number {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }
  cross(v: Vec3): this {
    return this.crossVectors(this, v);
  }
  crossVectors(a: Vec3, b: Vec3): this {
    const ax = a.x, ay = a.y, az = a.z;
    const bx = b.x, by = b.y, bz = b.z;
    this.x = ay * bz - az * by;
    this.y = az * bx - ax * bz;
    this.z = ax * by - ay * bx;
    return this;
  }
  lengthSq(): number {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }
  length(): number {
    return Math.sqrt(this.lengthSq());
  }
  distanceTo(v: Vec3): number {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    const dz = this.z - v.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  distanceToSq(v: Vec3): number {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    const dz = this.z - v.z;
    return dx * dx + dy * dy + dz * dz;
  }
  normalize(): this {
    const len = this.length();
    if (len > EPSILON) {
      return this.scale(1 / len);
    }
    return this.set(0, 0, 0);
  }
  lerp(v: Vec3, t: number): this {
    this.x += (v.x - this.x) * t;
    this.y += (v.y - this.y) * t;
    this.z += (v.z - this.z) * t;
    return this;
  }
  lerpVectors(a: Vec3, b: Vec3, t: number): this {
    this.x = a.x + (b.x - a.x) * t;
    this.y = a.y + (b.y - a.y) * t;
    this.z = a.z + (b.z - a.z) * t;
    return this;
  }
  equals(v: Vec3, eps = EPSILON): boolean {
    return (
      Math.abs(this.x - v.x) <= eps &&
      Math.abs(this.y - v.y) <= eps &&
      Math.abs(this.z - v.z) <= eps
    );
  }
  applyQuat(q: { x: number; y: number; z: number; w: number }): this {
    const { x, y, z, w } = q;
    const tx = 2 * (y * this.z - z * this.y);
    const ty = 2 * (z * this.x - x * this.z);
    const tz = 2 * (x * this.y - y * this.x);
    this.x += w * tx + (y * tz - z * ty);
    this.y += w * ty + (z * tx - x * tz);
    this.z += w * tz + (x * ty - y * tx);
    return this;
  }
  applyMat4(m: { elements: Float32Array | number[] }): this {
    const e = m.elements;
    const x = this.x, y = this.y, z = this.z;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    const iw = w === 0 ? 1 : 1 / w;
    this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * iw;
    this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * iw;
    this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * iw;
    return this;
  }
  toArray(out: number[] | Float32Array = [], offset = 0): number[] | Float32Array {
    out[offset] = this.x;
    out[offset + 1] = this.y;
    out[offset + 2] = this.z;
    return out;
  }
  static fromArray(arr: ArrayLike<number>, offset = 0): Vec3 {
    return new Vec3(arr[offset], arr[offset + 1], arr[offset + 2]);
  }
}