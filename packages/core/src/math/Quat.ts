import { EPSILON } from './Constants';
import { Vec3 } from './Vec3';
import type { Mat4 } from './Mat4';
export class Quat {
  x: number;
  y: number;
  z: number;
  w: number;
  constructor(x = 0, y = 0, z = 0, w = 1) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }
  static identity(): Quat {
    return new Quat(0, 0, 0, 1);
  }
  set(x: number, y: number, z: number, w: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
    return this;
  }
  copy(q: Quat): this {
    this.x = q.x;
    this.y = q.y;
    this.z = q.z;
    this.w = q.w;
    return this;
  }
  clone(): Quat {
    return new Quat(this.x, this.y, this.z, this.w);
  }
  setIdentity(): this {
    return this.set(0, 0, 0, 1);
  }
  setFromAxisAngle(axis: Vec3, angle: number): this {
    const half = angle * 0.5;
    const s = Math.sin(half);
    this.x = axis.x * s;
    this.y = axis.y * s;
    this.z = axis.z * s;
    this.w = Math.cos(half);
    return this;
  }
  setFromEuler(x: number, y: number, z: number): this {
    const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2);
    const s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
    this.x = s1 * c2 * c3 + c1 * s2 * s3;
    this.y = c1 * s2 * c3 - s1 * c2 * s3;
    this.z = c1 * c2 * s3 - s1 * s2 * c3;
    this.w = c1 * c2 * c3 + s1 * s2 * s3;
    return this;
  }
  setFromRotationMatrix(m: Mat4): this {
    const e = m.elements;
    const m11 = e[0], m12 = e[4], m13 = e[8];
    const m21 = e[1], m22 = e[5], m23 = e[9];
    const m31 = e[2], m32 = e[6], m33 = e[10];
    const trace = m11 + m22 + m33;
    if (trace > 0) {
      const s = 0.5 / Math.sqrt(trace + 1);
      this.w = 0.25 / s;
      this.x = (m32 - m23) * s;
      this.y = (m13 - m31) * s;
      this.z = (m21 - m12) * s;
    } else if (m11 > m22 && m11 > m33) {
      const s = 2 * Math.sqrt(1 + m11 - m22 - m33);
      this.w = (m32 - m23) / s;
      this.x = 0.25 * s;
      this.y = (m12 + m21) / s;
      this.z = (m13 + m31) / s;
    } else if (m22 > m33) {
      const s = 2 * Math.sqrt(1 + m22 - m11 - m33);
      this.w = (m13 - m31) / s;
      this.x = (m12 + m21) / s;
      this.y = 0.25 * s;
      this.z = (m23 + m32) / s;
    } else {
      const s = 2 * Math.sqrt(1 + m33 - m11 - m22);
      this.w = (m21 - m12) / s;
      this.x = (m13 + m31) / s;
      this.y = (m23 + m32) / s;
      this.z = 0.25 * s;
    }
    return this;
  }
  setFromUnitVectors(from: Vec3, to: Vec3): this {
    let r = from.dot(to) + 1;
    if (r < EPSILON) {
      r = 0;
      if (Math.abs(from.x) > Math.abs(from.z)) {
        this.set(-from.y, from.x, 0, r);
      } else {
        this.set(0, -from.z, from.y, r);
      }
    } else {
      this.set(
        from.y * to.z - from.z * to.y,
        from.z * to.x - from.x * to.z,
        from.x * to.y - from.y * to.x,
        r
      );
    }
    return this.normalize();
  }
  multiply(q: Quat): this {
    return this.multiplyQuats(this, q);
  }
  multiplyQuats(a: Quat, b: Quat): this {
    const ax = a.x, ay = a.y, az = a.z, aw = a.w;
    const bx = b.x, by = b.y, bz = b.z, bw = b.w;
    this.x = ax * bw + aw * bx + ay * bz - az * by;
    this.y = ay * bw + aw * by + az * bx - ax * bz;
    this.z = az * bw + aw * bz + ax * by - ay * bx;
    this.w = aw * bw - ax * bx - ay * by - az * bz;
    return this;
  }
  premultiply(q: Quat): this {
    return this.multiplyQuats(q, this);
  }
  dot(q: Quat): number {
    return this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w;
  }
  length(): number {
    return Math.sqrt(this.dot(this));
  }
  normalize(): this {
    const len = this.length();
    if (len > EPSILON) {
      const inv = 1 / len;
      this.x *= inv;
      this.y *= inv;
      this.z *= inv;
      this.w *= inv;
    } else {
      this.set(0, 0, 0, 1);
    }
    return this;
  }
  conjugate(): this {
    this.x = -this.x;
    this.y = -this.y;
    this.z = -this.z;
    return this;
  }
  invert(): this {
    return this.conjugate().normalize();
  }
  slerp(q: Quat, t: number): this {
    if (t === 0) return this;
    if (t === 1) return this.copy(q);
    let cosHalf = this.dot(q);
    let qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    if (cosHalf < 0) {
      cosHalf = -cosHalf;
      qx = -qx; qy = -qy; qz = -qz; qw = -qw;
    }
    if (cosHalf >= 1 - EPSILON) {
      this.x += (qx - this.x) * t;
      this.y += (qy - this.y) * t;
      this.z += (qz - this.z) * t;
      this.w += (qw - this.w) * t;
      return this.normalize();
    }
    const halfAngle = Math.acos(cosHalf);
    const sinHalf = Math.sqrt(1 - cosHalf * cosHalf);
    const ratioA = Math.sin((1 - t) * halfAngle) / sinHalf;
    const ratioB = Math.sin(t * halfAngle) / sinHalf;
    this.x = this.x * ratioA + qx * ratioB;
    this.y = this.y * ratioA + qy * ratioB;
    this.z = this.z * ratioA + qz * ratioB;
    this.w = this.w * ratioA + qw * ratioB;
    return this;
  }
  toEuler(out: Vec3 = new Vec3()): Vec3 {
    const { x, y, z, w } = this;
    const r21 = 2 * (x * y + z * w);
    const r22 = 1 - 2 * (x * x + z * z);
    const r13 = 2 * (x * z + y * w);
    const r23 = 2 * (y * z - x * w);
    const r33 = 1 - 2 * (x * x + y * y);
    const clamped = r23 < -1 ? -1 : r23 > 1 ? 1 : r23;
    const ex = Math.asin(-clamped);
    if (Math.abs(clamped) < 0.9999999) {
      return out.set(ex, Math.atan2(r13, r33), Math.atan2(r21, r22));
    }
    return out.set(ex, Math.atan2(-r13, r33), 0);
  }
  equals(q: Quat, eps = EPSILON): boolean {
    return (
      Math.abs(this.x - q.x) <= eps &&
      Math.abs(this.y - q.y) <= eps &&
      Math.abs(this.z - q.z) <= eps &&
      Math.abs(this.w - q.w) <= eps
    );
  }
}