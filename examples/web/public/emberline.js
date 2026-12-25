"use strict";
(() => {
  var EPSILON = 1e-6;
  var DEG2RAD = Math.PI / 180;
  var RAD2DEG = 180 / Math.PI;
  var PI = Math.PI;
  var TWO_PI = Math.PI * 2;
  var HALF_PI = Math.PI * 0.5;
  var MathUtils = {
    clamp(v, min, max) {
      return v < min ? min : v > max ? max : v;
    },
    lerp(a, b, t) {
      return a + (b - a) * t;
    },
    inverseLerp(a, b, v) {
      return a === b ? 0 : (v - a) / (b - a);
    },
    damp(a, b, lambda, dt) {
      return MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));
    },
    smoothstep(edge0, edge1, x) {
      const t = MathUtils.clamp(MathUtils.inverseLerp(edge0, edge1, x), 0, 1);
      return t * t * (3 - 2 * t);
    },
    wrapAngle(rad) {
      let r = (rad + PI) % TWO_PI;
      if (r < 0) r += TWO_PI;
      return r - PI;
    },
    approxEquals(a, b, eps = EPSILON) {
      return Math.abs(a - b) <= eps;
    },
    randomRange(min, max) {
      return min + Math.random() * (max - min);
    },
    ceilPowerOfTwo(v) {
      return Math.pow(2, Math.ceil(Math.log2(Math.max(1, v))));
    },
    isPowerOfTwo(v) {
      return (v & v - 1) === 0 && v !== 0;
    },
    nextId(prefix) {
      nextIdCounter++;
      return `${prefix}_${nextIdCounter}`;
    }
  };
  var nextIdCounter = 0;
  var Vec3 = class _Vec3 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = x;
      this.y = y;
      this.z = z;
    }
    static zero() {
      return new _Vec3(0, 0, 0);
    }
    static one() {
      return new _Vec3(1, 1, 1);
    }
    static up() {
      return new _Vec3(0, 1, 0);
    }
    static forward() {
      return new _Vec3(0, 0, -1);
    }
    static right() {
      return new _Vec3(1, 0, 0);
    }
    set(x, y, z) {
      this.x = x;
      this.y = y;
      this.z = z;
      return this;
    }
    setScalar(s) {
      this.x = this.y = this.z = s;
      return this;
    }
    copy(v) {
      this.x = v.x;
      this.y = v.y;
      this.z = v.z;
      return this;
    }
    clone() {
      return new _Vec3(this.x, this.y, this.z);
    }
    add(v) {
      this.x += v.x;
      this.y += v.y;
      this.z += v.z;
      return this;
    }
    addVectors(a, b) {
      this.x = a.x + b.x;
      this.y = a.y + b.y;
      this.z = a.z + b.z;
      return this;
    }
    sub(v) {
      this.x -= v.x;
      this.y -= v.y;
      this.z -= v.z;
      return this;
    }
    subVectors(a, b) {
      this.x = a.x - b.x;
      this.y = a.y - b.y;
      this.z = a.z - b.z;
      return this;
    }
    multiply(v) {
      this.x *= v.x;
      this.y *= v.y;
      this.z *= v.z;
      return this;
    }
    scale(s) {
      this.x *= s;
      this.y *= s;
      this.z *= s;
      return this;
    }
    scaleVectors(v, s) {
      this.x = v.x * s;
      this.y = v.y * s;
      this.z = v.z * s;
      return this;
    }
    addScaledVector(v, s) {
      this.x += v.x * s;
      this.y += v.y * s;
      this.z += v.z * s;
      return this;
    }
    negate() {
      this.x = -this.x;
      this.y = -this.y;
      this.z = -this.z;
      return this;
    }
    dot(v) {
      return this.x * v.x + this.y * v.y + this.z * v.z;
    }
    cross(v) {
      return this.crossVectors(this, v);
    }
    crossVectors(a, b) {
      const ax = a.x, ay = a.y, az = a.z;
      const bx = b.x, by = b.y, bz = b.z;
      this.x = ay * bz - az * by;
      this.y = az * bx - ax * bz;
      this.z = ax * by - ay * bx;
      return this;
    }
    lengthSq() {
      return this.x * this.x + this.y * this.y + this.z * this.z;
    }
    length() {
      return Math.sqrt(this.lengthSq());
    }
    distanceTo(v) {
      const dx = this.x - v.x;
      const dy = this.y - v.y;
      const dz = this.z - v.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    distanceToSq(v) {
      const dx = this.x - v.x;
      const dy = this.y - v.y;
      const dz = this.z - v.z;
      return dx * dx + dy * dy + dz * dz;
    }
    normalize() {
      const len = this.length();
      if (len > EPSILON) {
        return this.scale(1 / len);
      }
      return this.set(0, 0, 0);
    }
    lerp(v, t) {
      this.x += (v.x - this.x) * t;
      this.y += (v.y - this.y) * t;
      this.z += (v.z - this.z) * t;
      return this;
    }
    lerpVectors(a, b, t) {
      this.x = a.x + (b.x - a.x) * t;
      this.y = a.y + (b.y - a.y) * t;
      this.z = a.z + (b.z - a.z) * t;
      return this;
    }
    equals(v, eps = EPSILON) {
      return Math.abs(this.x - v.x) <= eps && Math.abs(this.y - v.y) <= eps && Math.abs(this.z - v.z) <= eps;
    }
    applyQuat(q) {
      const { x, y, z, w } = q;
      const tx = 2 * (y * this.z - z * this.y);
      const ty = 2 * (z * this.x - x * this.z);
      const tz = 2 * (x * this.y - y * this.x);
      this.x += w * tx + (y * tz - z * ty);
      this.y += w * ty + (z * tx - x * tz);
      this.z += w * tz + (x * ty - y * tx);
      return this;
    }
    applyMat4(m) {
      const e = m.elements;
      const x = this.x, y = this.y, z = this.z;
      const w = e[3] * x + e[7] * y + e[11] * z + e[15];
      const iw = w === 0 ? 1 : 1 / w;
      this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * iw;
      this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * iw;
      this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * iw;
      return this;
    }
    toArray(out = [], offset = 0) {
      out[offset] = this.x;
      out[offset + 1] = this.y;
      out[offset + 2] = this.z;
      return out;
    }
    static fromArray(arr, offset = 0) {
      return new _Vec3(arr[offset], arr[offset + 1], arr[offset + 2]);
    }
  };
  var Quat = class _Quat {
    constructor(x = 0, y = 0, z = 0, w = 1) {
      this.x = x;
      this.y = y;
      this.z = z;
      this.w = w;
    }
    static identity() {
      return new _Quat(0, 0, 0, 1);
    }
    set(x, y, z, w) {
      this.x = x;
      this.y = y;
      this.z = z;
      this.w = w;
      return this;
    }
    copy(q) {
      this.x = q.x;
      this.y = q.y;
      this.z = q.z;
      this.w = q.w;
      return this;
    }
    clone() {
      return new _Quat(this.x, this.y, this.z, this.w);
    }
    setIdentity() {
      return this.set(0, 0, 0, 1);
    }
    setFromAxisAngle(axis, angle) {
      const half = angle * 0.5;
      const s = Math.sin(half);
      this.x = axis.x * s;
      this.y = axis.y * s;
      this.z = axis.z * s;
      this.w = Math.cos(half);
      return this;
    }
    setFromEuler(x, y, z) {
      const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2);
      const s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
      this.x = s1 * c2 * c3 + c1 * s2 * s3;
      this.y = c1 * s2 * c3 - s1 * c2 * s3;
      this.z = c1 * c2 * s3 - s1 * s2 * c3;
      this.w = c1 * c2 * c3 + s1 * s2 * s3;
      return this;
    }
    setFromRotationMatrix(m) {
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
    setFromUnitVectors(from, to) {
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
    multiply(q) {
      return this.multiplyQuats(this, q);
    }
    multiplyQuats(a, b) {
      const ax = a.x, ay = a.y, az = a.z, aw = a.w;
      const bx = b.x, by = b.y, bz = b.z, bw = b.w;
      this.x = ax * bw + aw * bx + ay * bz - az * by;
      this.y = ay * bw + aw * by + az * bx - ax * bz;
      this.z = az * bw + aw * bz + ax * by - ay * bx;
      this.w = aw * bw - ax * bx - ay * by - az * bz;
      return this;
    }
    premultiply(q) {
      return this.multiplyQuats(q, this);
    }
    dot(q) {
      return this.x * q.x + this.y * q.y + this.z * q.z + this.w * q.w;
    }
    length() {
      return Math.sqrt(this.dot(this));
    }
    normalize() {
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
    conjugate() {
      this.x = -this.x;
      this.y = -this.y;
      this.z = -this.z;
      return this;
    }
    invert() {
      return this.conjugate().normalize();
    }
    slerp(q, t) {
      if (t === 0) return this;
      if (t === 1) return this.copy(q);
      let cosHalf = this.dot(q);
      let qx = q.x, qy = q.y, qz = q.z, qw = q.w;
      if (cosHalf < 0) {
        cosHalf = -cosHalf;
        qx = -qx;
        qy = -qy;
        qz = -qz;
        qw = -qw;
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
    toEuler(out = new Vec3()) {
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
    equals(q, eps = EPSILON) {
      return Math.abs(this.x - q.x) <= eps && Math.abs(this.y - q.y) <= eps && Math.abs(this.z - q.z) <= eps && Math.abs(this.w - q.w) <= eps;
    }
  };
  var Mat4 = class _Mat4 {
    constructor() {
      this.elements = new Float32Array(16);
      this.setIdentity();
    }
    static identity() {
      return new _Mat4();
    }
    setIdentity() {
      const e = this.elements;
      e[0] = 1;
      e[1] = 0;
      e[2] = 0;
      e[3] = 0;
      e[4] = 0;
      e[5] = 1;
      e[6] = 0;
      e[7] = 0;
      e[8] = 0;
      e[9] = 0;
      e[10] = 1;
      e[11] = 0;
      e[12] = 0;
      e[13] = 0;
      e[14] = 0;
      e[15] = 1;
      return this;
    }
    copy(m) {
      this.elements.set(m.elements);
      return this;
    }
    clone() {
      return new _Mat4().copy(this);
    }
    set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
      const e = this.elements;
      e[0] = n11;
      e[4] = n12;
      e[8] = n13;
      e[12] = n14;
      e[1] = n21;
      e[5] = n22;
      e[9] = n23;
      e[13] = n24;
      e[2] = n31;
      e[6] = n32;
      e[10] = n33;
      e[14] = n34;
      e[3] = n41;
      e[7] = n42;
      e[11] = n43;
      e[15] = n44;
      return this;
    }
    multiplyMatrices(a, b) {
      const ae = a.elements, be = b.elements, te = this.elements;
      const a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
      const a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
      const a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
      const a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];
      const b11 = be[0], b12 = be[4], b13 = be[8], b14 = be[12];
      const b21 = be[1], b22 = be[5], b23 = be[9], b24 = be[13];
      const b31 = be[2], b32 = be[6], b33 = be[10], b34 = be[14];
      const b41 = be[3], b42 = be[7], b43 = be[11], b44 = be[15];
      te[0] = a11 * b11 + a12 * b21 + a13 * b31 + a14 * b41;
      te[4] = a11 * b12 + a12 * b22 + a13 * b32 + a14 * b42;
      te[8] = a11 * b13 + a12 * b23 + a13 * b33 + a14 * b43;
      te[12] = a11 * b14 + a12 * b24 + a13 * b34 + a14 * b44;
      te[1] = a21 * b11 + a22 * b21 + a23 * b31 + a24 * b41;
      te[5] = a21 * b12 + a22 * b22 + a23 * b32 + a24 * b42;
      te[9] = a21 * b13 + a22 * b23 + a23 * b33 + a24 * b43;
      te[13] = a21 * b14 + a22 * b24 + a23 * b34 + a24 * b44;
      te[2] = a31 * b11 + a32 * b21 + a33 * b31 + a34 * b41;
      te[6] = a31 * b12 + a32 * b22 + a33 * b32 + a34 * b42;
      te[10] = a31 * b13 + a32 * b23 + a33 * b33 + a34 * b43;
      te[14] = a31 * b14 + a32 * b24 + a33 * b34 + a34 * b44;
      te[3] = a41 * b11 + a42 * b21 + a43 * b31 + a44 * b41;
      te[7] = a41 * b12 + a42 * b22 + a43 * b32 + a44 * b42;
      te[11] = a41 * b13 + a42 * b23 + a43 * b33 + a44 * b43;
      te[15] = a41 * b14 + a42 * b24 + a43 * b34 + a44 * b44;
      return this;
    }
    multiply(m) {
      return this.multiplyMatrices(this, m);
    }
    premultiply(m) {
      return this.multiplyMatrices(m, this);
    }
    compose(position, quaternion, scale) {
      const e = this.elements;
      const { x, y, z, w } = quaternion;
      const x2 = x + x, y2 = y + y, z2 = z + z;
      const xx = x * x2, xy = x * y2, xz = x * z2;
      const yy = y * y2, yz = y * z2, zz = z * z2;
      const wx2 = w * x2, wy = w * y2, wz = w * z2;
      const sx = scale.x, sy = scale.y, sz = scale.z;
      e[0] = (1 - (yy + zz)) * sx;
      e[1] = (xy + wz) * sx;
      e[2] = (xz - wy) * sx;
      e[3] = 0;
      e[4] = (xy - wz) * sy;
      e[5] = (1 - (xx + zz)) * sy;
      e[6] = (yz + wx2) * sy;
      e[7] = 0;
      e[8] = (xz + wy) * sz;
      e[9] = (yz - wx2) * sz;
      e[10] = (1 - (xx + yy)) * sz;
      e[11] = 0;
      e[12] = position.x;
      e[13] = position.y;
      e[14] = position.z;
      e[15] = 1;
      return this;
    }
    decompose(position, quaternion, scale) {
      const e = this.elements;
      let sx = Math.hypot(e[0], e[1], e[2]);
      const sy = Math.hypot(e[4], e[5], e[6]);
      const sz = Math.hypot(e[8], e[9], e[10]);
      if (this.determinant() < 0) sx = -sx;
      position.set(e[12], e[13], e[14]);
      const invSX = 1 / sx, invSY = 1 / sy, invSZ = 1 / sz;
      const m = new _Mat4();
      const me = m.elements;
      me[0] = e[0] * invSX;
      me[1] = e[1] * invSX;
      me[2] = e[2] * invSX;
      me[4] = e[4] * invSY;
      me[5] = e[5] * invSY;
      me[6] = e[6] * invSY;
      me[8] = e[8] * invSZ;
      me[9] = e[9] * invSZ;
      me[10] = e[10] * invSZ;
      quaternion.setFromRotationMatrix(m);
      scale.set(sx, sy, sz);
      return this;
    }
    determinant() {
      const e = this.elements;
      const n11 = e[0], n21 = e[1], n31 = e[2], n41 = e[3];
      const n12 = e[4], n22 = e[5], n32 = e[6], n42 = e[7];
      const n13 = e[8], n23 = e[9], n33 = e[10], n43 = e[11];
      const n14 = e[12], n24 = e[13], n34 = e[14], n44 = e[15];
      return n41 * (+n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34) + n42 * (+n11 * n23 * n34 - n11 * n24 * n33 + n14 * n21 * n33 - n13 * n21 * n34 + n13 * n24 * n31 - n14 * n23 * n31) + n43 * (+n11 * n24 * n32 - n11 * n22 * n34 - n14 * n21 * n32 + n12 * n21 * n34 + n14 * n22 * n31 - n12 * n24 * n31) + n44 * (-n13 * n22 * n31 - n11 * n23 * n32 + n11 * n22 * n33 + n13 * n21 * n32 - n12 * n21 * n33 + n12 * n23 * n31);
    }
    transpose() {
      const e = this.elements;
      let t;
      t = e[1];
      e[1] = e[4];
      e[4] = t;
      t = e[2];
      e[2] = e[8];
      e[8] = t;
      t = e[6];
      e[6] = e[9];
      e[9] = t;
      t = e[3];
      e[3] = e[12];
      e[12] = t;
      t = e[7];
      e[7] = e[13];
      e[13] = t;
      t = e[11];
      e[11] = e[14];
      e[14] = t;
      return this;
    }
    invert() {
      const e = this.elements;
      const n11 = e[0], n21 = e[1], n31 = e[2], n41 = e[3];
      const n12 = e[4], n22 = e[5], n32 = e[6], n42 = e[7];
      const n13 = e[8], n23 = e[9], n33 = e[10], n43 = e[11];
      const n14 = e[12], n24 = e[13], n34 = e[14], n44 = e[15];
      const t11 = n23 * n34 * n42 - n24 * n33 * n42 + n24 * n32 * n43 - n22 * n34 * n43 - n23 * n32 * n44 + n22 * n33 * n44;
      const t12 = n14 * n33 * n42 - n13 * n34 * n42 - n14 * n32 * n43 + n12 * n34 * n43 + n13 * n32 * n44 - n12 * n33 * n44;
      const t13 = n13 * n24 * n42 - n14 * n23 * n42 + n14 * n22 * n43 - n12 * n24 * n43 - n13 * n22 * n44 + n12 * n23 * n44;
      const t14 = n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34;
      const det = n11 * t11 + n21 * t12 + n31 * t13 + n41 * t14;
      if (Math.abs(det) < EPSILON) {
        return this.setIdentity();
      }
      const detInv = 1 / det;
      e[0] = t11 * detInv;
      e[1] = (n24 * n33 * n41 - n23 * n34 * n41 - n24 * n31 * n43 + n21 * n34 * n43 + n23 * n31 * n44 - n21 * n33 * n44) * detInv;
      e[2] = (n22 * n34 * n41 - n24 * n32 * n41 + n24 * n31 * n42 - n21 * n34 * n42 - n22 * n31 * n44 + n21 * n32 * n44) * detInv;
      e[3] = (n23 * n32 * n41 - n22 * n33 * n41 - n23 * n31 * n42 + n21 * n33 * n42 + n22 * n31 * n43 - n21 * n32 * n43) * detInv;
      e[4] = t12 * detInv;
      e[5] = (n13 * n34 * n41 - n14 * n33 * n41 + n14 * n31 * n43 - n11 * n34 * n43 - n13 * n31 * n44 + n11 * n33 * n44) * detInv;
      e[6] = (n14 * n32 * n41 - n12 * n34 * n41 - n14 * n31 * n42 + n11 * n34 * n42 + n12 * n31 * n44 - n11 * n32 * n44) * detInv;
      e[7] = (n12 * n33 * n41 - n13 * n32 * n41 + n13 * n31 * n42 - n11 * n33 * n42 - n12 * n31 * n43 + n11 * n32 * n43) * detInv;
      e[8] = t13 * detInv;
      e[9] = (n14 * n23 * n41 - n13 * n24 * n41 - n14 * n21 * n43 + n11 * n24 * n43 + n13 * n21 * n44 - n11 * n23 * n44) * detInv;
      e[10] = (n12 * n24 * n41 - n14 * n22 * n41 + n14 * n21 * n42 - n11 * n24 * n42 - n12 * n21 * n44 + n11 * n22 * n44) * detInv;
      e[11] = (n13 * n22 * n41 - n12 * n23 * n41 - n13 * n21 * n42 + n11 * n23 * n42 + n12 * n21 * n43 - n11 * n22 * n43) * detInv;
      e[12] = t14 * detInv;
      e[13] = (n13 * n24 * n31 - n14 * n23 * n31 + n14 * n21 * n33 - n11 * n24 * n33 - n13 * n21 * n34 + n11 * n23 * n34) * detInv;
      e[14] = (n14 * n22 * n31 - n12 * n24 * n31 - n14 * n21 * n32 + n11 * n24 * n32 + n12 * n21 * n34 - n11 * n22 * n34) * detInv;
      e[15] = (n12 * n23 * n31 - n13 * n22 * n31 + n13 * n21 * n32 - n11 * n23 * n32 - n12 * n21 * n33 + n11 * n22 * n33) * detInv;
      return this;
    }
    makePerspective(fovYRad, aspect, near, far) {
      const f = 1 / Math.tan(fovYRad / 2);
      const nf = 1 / (near - far);
      return this.set(
        f / aspect,
        0,
        0,
        0,
        0,
        f,
        0,
        0,
        0,
        0,
        (far + near) * nf,
        2 * far * near * nf,
        0,
        0,
        -1,
        0
      );
    }
    makeOrthographic(left, right, top, bottom, near, far) {
      const w = 1 / (right - left);
      const h = 1 / (top - bottom);
      const p = 1 / (far - near);
      return this.set(
        2 * w,
        0,
        0,
        -(right + left) * w,
        0,
        2 * h,
        0,
        -(top + bottom) * h,
        0,
        0,
        -2 * p,
        -(far + near) * p,
        0,
        0,
        0,
        1
      );
    }
    makeLookAt(eye, target, up) {
      const zAxis = new Vec3().subVectors(eye, target).normalize();
      if (zAxis.lengthSq() < EPSILON) {
        zAxis.set(0, 0, 1);
      }
      const xAxis = new Vec3().crossVectors(up, zAxis).normalize();
      if (xAxis.lengthSq() < EPSILON) {
        xAxis.set(1, 0, 0).cross(zAxis).normalize();
      }
      const yAxis = new Vec3().crossVectors(zAxis, xAxis);
      const e = this.elements;
      e[0] = xAxis.x;
      e[4] = xAxis.y;
      e[8] = xAxis.z;
      e[12] = -xAxis.dot(eye);
      e[1] = yAxis.x;
      e[5] = yAxis.y;
      e[9] = yAxis.z;
      e[13] = -yAxis.dot(eye);
      e[2] = zAxis.x;
      e[6] = zAxis.y;
      e[10] = zAxis.z;
      e[14] = -zAxis.dot(eye);
      e[3] = 0;
      e[7] = 0;
      e[11] = 0;
      e[15] = 1;
      return this;
    }
    normalMatrix(out) {
      const m = this.clone().invert().transpose();
      const e = m.elements;
      out[0] = e[0];
      out[1] = e[1];
      out[2] = e[2];
      out[3] = e[4];
      out[4] = e[5];
      out[5] = e[6];
      out[6] = e[8];
      out[7] = e[9];
      out[8] = e[10];
      return out;
    }
    transformPoint(v, out = new Vec3()) {
      const e = this.elements;
      const x = v.x, y = v.y, z = v.z;
      const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15] || 1);
      return out.set(
        (e[0] * x + e[4] * y + e[8] * z + e[12]) * w,
        (e[1] * x + e[5] * y + e[9] * z + e[13]) * w,
        (e[2] * x + e[6] * y + e[10] * z + e[14]) * w
      );
    }
    transformDirection(v, out = new Vec3()) {
      const e = this.elements;
      const x = v.x, y = v.y, z = v.z;
      return out.set(
        e[0] * x + e[4] * y + e[8] * z,
        e[1] * x + e[5] * y + e[9] * z,
        e[2] * x + e[6] * y + e[10] * z
      );
    }
    toArray(out = []) {
      for (let i = 0; i < 16; i++) out[i] = this.elements[i];
      return out;
    }
  };
  var Color = class _Color {
    constructor(r = 1, g = 1, b = 1, a = 1) {
      this.r = r;
      this.g = g;
      this.b = b;
      this.a = a;
    }
    static white() {
      return new _Color(1, 1, 1, 1);
    }
    static black() {
      return new _Color(0, 0, 0, 1);
    }
    static fromString(str) {
      var _a, _b, _c, _d;
      const s = str.trim();
      if (s.startsWith("#")) {
        let hex = s.slice(1);
        if (hex.length === 3) {
          hex = hex.split("").map((c) => c + c).join("");
        }
        if (hex.length === 6) hex += "ff";
        const v = parseInt(hex, 16);
        return new _Color(
          (v >> 24 & 255) / 255,
          (v >> 16 & 255) / 255,
          (v >> 8 & 255) / 255,
          (v & 255) / 255
        );
      }
      const m = s.match(/rgba?\(([^)]+)\)/i);
      if (m) {
        const parts = m[1].split(",").map((p) => parseFloat(p));
        return new _Color(
          ((_a = parts[0]) != null ? _a : 255) / 255,
          ((_b = parts[1]) != null ? _b : 255) / 255,
          ((_c = parts[2]) != null ? _c : 255) / 255,
          (_d = parts[3]) != null ? _d : 1
        );
      }
      return _Color.white();
    }
    set(r, g, b, a = this.a) {
      this.r = r;
      this.g = g;
      this.b = b;
      this.a = a;
      return this;
    }
    copy(c) {
      this.r = c.r;
      this.g = c.g;
      this.b = c.b;
      this.a = c.a;
      return this;
    }
    clone() {
      return new _Color(this.r, this.g, this.b, this.a);
    }
    getHex() {
      const to = (v) => Math.round(MathUtils.clamp(v, 0, 1) * 255);
      return to(this.r) << 16 | to(this.g) << 8 | to(this.b);
    }
    setHex(hex) {
      this.r = (hex >> 16 & 255) / 255;
      this.g = (hex >> 8 & 255) / 255;
      this.b = (hex & 255) / 255;
      return this;
    }
    lerp(c, t) {
      this.r += (c.r - this.r) * t;
      this.g += (c.g - this.g) * t;
      this.b += (c.b - this.b) * t;
      this.a += (c.a - this.a) * t;
      return this;
    }
    toCss() {
      const to = (v) => Math.round(MathUtils.clamp(v, 0, 1) * 255);
      return `rgba(${to(this.r)},${to(this.g)},${to(this.b)},${this.a})`;
    }
    toArray(out = [], offset = 0) {
      out[offset] = this.r;
      out[offset + 1] = this.g;
      out[offset + 2] = this.b;
      out[offset + 3] = this.a;
      return out;
    }
  };
  var Rect = class _Rect {
    constructor(x = 0, y = 0, width = 0, height = 0) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
    }
    set(x, y, width, height) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      return this;
    }
    copy(r) {
      return this.set(r.x, r.y, r.width, r.height);
    }
    clone() {
      return new _Rect(this.x, this.y, this.width, this.height);
    }
    get left() {
      return this.x;
    }
    get top() {
      return this.y;
    }
    get right() {
      return this.x + this.width;
    }
    get bottom() {
      return this.y + this.height;
    }
    get centerX() {
      return this.x + this.width * 0.5;
    }
    get centerY() {
      return this.y + this.height * 0.5;
    }
    get aspect() {
      return this.height === 0 ? 1 : this.width / this.height;
    }
    contains(px, py) {
      return px >= this.x && px < this.right && py >= this.y && py < this.bottom;
    }
    equals(r) {
      return this.x === r.x && this.y === r.y && this.width === r.width && this.height === r.height;
    }
  };
  var AABB = class _AABB {
    constructor(min, max) {
      this.min = min ? min.clone() : new Vec3(Infinity, Infinity, Infinity);
      this.max = max ? max.clone() : new Vec3(-Infinity, -Infinity, -Infinity);
    }
    static empty() {
      return new _AABB();
    }
    set(min, max) {
      this.min.copy(min);
      this.max.copy(max);
      return this;
    }
    makeEmpty() {
      this.min.set(Infinity, Infinity, Infinity);
      this.max.set(-Infinity, -Infinity, -Infinity);
      return this;
    }
    isEmpty() {
      return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
    }
    expandByPoint(p) {
      this.min.x = Math.min(this.min.x, p.x);
      this.min.y = Math.min(this.min.y, p.y);
      this.min.z = Math.min(this.min.z, p.z);
      this.max.x = Math.max(this.max.x, p.x);
      this.max.y = Math.max(this.max.y, p.y);
      this.max.z = Math.max(this.max.z, p.z);
      return this;
    }
    expandByAABB(b) {
      this.expandByPoint(b.min);
      this.expandByPoint(b.max);
      return this;
    }
    expandByScalar(s) {
      this.min.x -= s;
      this.min.y -= s;
      this.min.z -= s;
      this.max.x += s;
      this.max.y += s;
      this.max.z += s;
      return this;
    }
    getCenter(out = new Vec3()) {
      return out.set(
        (this.min.x + this.max.x) * 0.5,
        (this.min.y + this.max.y) * 0.5,
        (this.min.z + this.max.z) * 0.5
      );
    }
    getSize(out = new Vec3()) {
      return out.set(this.max.x - this.min.x, this.max.y - this.min.y, this.max.z - this.min.z);
    }
    getRadius() {
      if (this.isEmpty()) return 0;
      const dx = this.max.x - this.min.x;
      const dy = this.max.y - this.min.y;
      const dz = this.max.z - this.min.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) * 0.5;
    }
    containsPoint(p) {
      return p.x >= this.min.x && p.x <= this.max.x && p.y >= this.min.y && p.y <= this.max.y && p.z >= this.min.z && p.z <= this.max.z;
    }
    intersectsAABB(b) {
      return !(b.max.x < this.min.x || b.min.x > this.max.x || b.max.y < this.min.y || b.min.y > this.max.y || b.max.z < this.min.z || b.min.z > this.max.z);
    }
    clone() {
      return new _AABB(this.min, this.max);
    }
  };
  var ObservableVec3 = class extends Vec3 {
    constructor(x = 0, y = 0, z = 0) {
      super(x, y, z);
      this._onChange = null;
      return new Proxy(this, {
        set: (target, prop, value) => {
          var _a;
          const key = prop;
          const old = target[key];
          target[key] = value;
          if (old !== value && (key === "x" || key === "y" || key === "z")) {
            (_a = target._onChange) == null ? void 0 : _a.call(target);
          }
          return true;
        }
      });
    }
    bind(onChange) {
      this._onChange = onChange;
    }
    notifyChanged() {
      var _a;
      (_a = this._onChange) == null ? void 0 : _a.call(this);
    }
  };
  var Transform = class _Transform {
    constructor(position = new Vec3(), rotation = new Quat(), scale = new Vec3(1, 1, 1)) {
      this._dirty = true;
      const pos = position instanceof ObservableVec3 ? position : new ObservableVec3(position.x, position.y, position.z);
      const scl = scale instanceof ObservableVec3 ? scale : new ObservableVec3(scale.x, scale.y, scale.z);
      pos.bind(() => this.markDirty());
      scl.bind(() => this.markDirty());
      this.position = pos;
      this.rotation = rotation;
      this.scale = scl;
      this.localMatrix = new Mat4();
      this._dirty = true;
    }
    get dirty() {
      return this._dirty;
    }
    clearDirty() {
      this._dirty = false;
    }
    setPosition(x, y, z) {
      this.position.set(x, y, z);
      return this.markDirty();
    }
    setEuler(x, y, z) {
      this.rotation.setFromEuler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180);
      return this.markDirty();
    }
    getEuler(out = new Vec3()) {
      const v = this.rotation.toEuler();
      return out.set(v.x * 180 / Math.PI, v.y * 180 / Math.PI, v.z * 180 / Math.PI);
    }
    setScale(x, y = x, z = x) {
      this.scale.set(x, y, z);
      return this.markDirty();
    }
    rotateY(rad) {
      const q = new Quat().setFromAxisAngle(new Vec3(0, 1, 0), rad);
      this.rotation.premultiply(q);
      return this.markDirty();
    }
    updateLocalMatrix() {
      if (this._dirty) {
        this.localMatrix.compose(this.position, this.rotation, this.scale);
      }
      return this.localMatrix;
    }
    markDirty() {
      this._dirty = true;
      return this;
    }
    lookAt(target, up = new Vec3(0, 1, 0)) {
      const zAxis = new Vec3().subVectors(this.position, target).normalize();
      const xAxis = new Vec3().crossVectors(up, zAxis);
      if (xAxis.lengthSq() < 1e-8) xAxis.set(1, 0, 0).cross(zAxis);
      xAxis.normalize();
      const yAxis = new Vec3().crossVectors(zAxis, xAxis);
      const m = new Mat4().set(
        xAxis.x,
        yAxis.x,
        zAxis.x,
        0,
        xAxis.y,
        yAxis.y,
        zAxis.y,
        0,
        xAxis.z,
        yAxis.z,
        zAxis.z,
        0,
        0,
        0,
        0,
        1
      );
      this.rotation.setFromRotationMatrix(m);
      return this.markDirty();
    }
    clone() {
      return new _Transform(this.position.clone(), this.rotation.clone(), this.scale.clone());
    }
  };
  function createSubscription(unsubscribe) {
    let disposed = false;
    const subscription = function() {
      if (disposed) return;
      disposed = true;
      unsubscribe();
    };
    subscription.dispose = subscription;
    Object.defineProperty(subscription, "disposed", { get: () => disposed, enumerable: true });
    return subscription;
  }
  function noopSubscription() {
    return createSubscription(() => {
    });
  }
  var CompositeDisposable = class {
    constructor() {
      this._items =                 new Set();
      this._disposed = false;
    }
    get disposed() {
      return this._disposed;
    }
    get size() {
      return this._items.size;
    }
    add(item) {
      let disposable;
      if (typeof item === "function" && typeof item.dispose !== "function") {
        disposable = createSubscription(item);
      } else {
        disposable = item;
      }
      if (this._disposed) {
        disposable.dispose();
        return noopSubscription();
      }
      this._items.add(disposable);
      return createSubscription(() => this._items.delete(disposable));
    }
    remove(item) {
      this._items.delete(item);
    }
    clear() {
      for (const item of this._items) {
        try {
          item.dispose();
        } catch (err) {
          console.error("[Nova3D] \u91CA\u653E\u8BA2\u9605\u65F6\u629B\u51FA\u5F02\u5E38", err);
        }
      }
      this._items.clear();
    }
    dispose() {
      if (this._disposed) return;
      this._disposed = true;
      this.clear();
    }
  };
  var EventChannel = class {
    constructor() {
      this._listeners =                 new Set();
    }
    get size() {
      return this._listeners.size;
    }
    push(listener) {
      return this.on(listener);
    }
    on(listener) {
      this._listeners.add(listener);
      return createSubscription(() => this._listeners.delete(listener));
    }
    once(listener) {
      const subscription = this.on((...args) => {
        subscription.dispose();
        listener(...args);
      });
      return subscription;
    }
    emit(...args) {
      for (const fn of Array.from(this._listeners)) {
        try {
          fn(...args);
        } catch (err) {
          console.error("[Nova3D] \u4E8B\u4EF6\u76D1\u542C\u5668\u629B\u51FA\u5F02\u5E38", err);
        }
      }
    }
    clear() {
      this._listeners.clear();
    }
    dispose() {
      this.clear();
    }
  };
  var Node = class {
    constructor(name = "Node") {
      this.parent = null;
      this.children = [];
      this.visible = true;
      this.enabled = true;
      this.renderOrder = 0;
      this.userData = {};
      this.worldMatrix = new Mat4();
      this._worldDirty = true;
      this._destroyed = false;
      this._listeners = null;
      this.id = MathUtils.nextId("node");
      this.name = name;
      this.transform = new Transform();
    }
    get destroyed() {
      return this._destroyed;
    }
    get worldDirty() {
      return this._worldDirty;
    }
    invalidateWorldMatrix() {
      this._worldDirty = true;
      for (let i = 0; i < this.children.length; i++) {
        this.children[i].invalidateWorldMatrix();
      }
    }
    updateWorldMatrix(parentWorld) {
      const t = this.transform;
      const localChanged = t.dirty;
      if (!localChanged && !this._worldDirty) return false;
      t.updateLocalMatrix();
      if (parentWorld) {
        this.worldMatrix.multiplyMatrices(parentWorld, t.localMatrix);
      } else {
        this.worldMatrix.copy(t.localMatrix);
      }
      t.clearDirty();
      this._worldDirty = false;
      return true;
    }
    add(child) {
      if (child === this) {
        throw new Error("[Nova3D] \u4E0D\u80FD\u628A\u8282\u70B9\u6DFB\u52A0\u5230\u81EA\u8EAB");
      }
      if (child.parent === this) return this;
      if (child.parent) child.parent.remove(child);
      child.parent = this;
      this.children.push(child);
      child.invalidateWorldMatrix();
      child.emit({ type: "added", target: child });
      return this;
    }
    addMany(...children) {
      for (const c of children) this.add(c);
      return this;
    }
    remove(child) {
      const idx = this.children.indexOf(child);
      if (idx === -1) return this;
      this.children.splice(idx, 1);
      child.parent = null;
      child.invalidateWorldMatrix();
      child.emit({ type: "removed", target: child });
      return this;
    }
    detach() {
      if (this.parent) this.parent.remove(this);
      return this;
    }
    removeAllChildren() {
      for (let i = this.children.length - 1; i >= 0; i--) {
        this.remove(this.children[i]);
      }
      return this;
    }
    findByName(name) {
      if (this.name === name) return this;
      for (const c of this.children) {
        const found = c.findByName(name);
        if (found) return found;
      }
      return null;
    }
    traverse(fn) {
      if (fn(this) === false) return;
      for (let i = 0; i < this.children.length; i++) {
        this.children[i].traverse(fn);
      }
    }
    getWorldPosition(out = new Vec3()) {
      const e = this.worldMatrix.elements;
      return out.set(e[12], e[13], e[14]);
    }
    getWorldDirection(out = new Vec3()) {
      const e = this.worldMatrix.elements;
      return out.set(-e[8], -e[9], -e[10]).normalize();
    }
    setEnabled(v) {
      if (this.enabled === v) return this;
      this.enabled = v;
      this.emit({ type: v ? "enabled" : "disabled", target: this });
      return this;
    }
    setVisible(v) {
      this.visible = v;
      return this;
    }
    on(type, listener) {
      if (!this._listeners) this._listeners =                 new Map();
      let set = this._listeners.get(type);
      if (!set) {
        set =                 new Set();
        this._listeners.set(type, set);
      }
      set.add(listener);
      return createSubscription(() => set.delete(listener));
    }
    off(type, listener) {
      var _a, _b;
      (_b = (_a = this._listeners) == null ? void 0 : _a.get(type)) == null ? void 0 : _b.delete(listener);
    }
    emit(e) {
      var _a;
      const set = (_a = this._listeners) == null ? void 0 : _a.get(e.type);
      if (!set) return;
      for (const fn of Array.from(set)) {
        try {
          fn(e);
        } catch (err) {
          console.error(`[Nova3D] \u8282\u70B9\u4E8B\u4EF6 "${e.type}" \u7684\u76D1\u542C\u5668\u629B\u51FA\u5F02\u5E38`, err);
        }
      }
    }
    destroy() {
      var _a;
      if (this._destroyed) return;
      for (let i = this.children.length - 1; i >= 0; i--) {
        this.children[i].destroy();
      }
      this._destroyed = true;
      this.emit({ type: "destroyed", target: this });
      this.detach();
      (_a = this._listeners) == null ? void 0 : _a.clear();
      this._listeners = null;
    }
  };
  var Mesh = class extends Node {
    constructor(geometry, material, name) {
      super(name != null ? name : "Mesh");
      this.instanceCount = 1;
      this.geometry = geometry;
      this.material = material;
    }
    setGeometry(g) {
      this.geometry = g;
      return this;
    }
    setMaterial(m) {
      this.material = m;
      return this;
    }
  };
  var CameraNode = class extends Node {
    constructor(camera, name) {
      super(name != null ? name : camera.name);
      this.isMain = false;
      this.camera = camera;
    }
  };
  var LightNode = class extends Node {
    constructor(light, name) {
      super(name != null ? name : light.name);
      this.light = light;
    }
  };
  var Geometry = class {
    constructor(data) {
      this.version = 0;
      this.boundingBox = AABB.empty();
      this.boundingSphereCenter = new Vec3();
      this._boundingRadius = 0;
      this._boundsDirty = true;
      this.id = Math.random().toString(36).slice(2, 10);
      this.data = data;
      this._computeBounds();
    }
    get drawMode() {
      var _a;
      return (_a = this.data.drawMode) != null ? _a : "triangles";
    }
    get indexCount() {
      return this.data.indices ? this.data.indices.length : this.vertexCount;
    }
    get vertexCount() {
      if (this.data.vertexCount !== void 0) return this.data.vertexCount;
      const pos = this.data.attributes.position;
      return pos ? pos.data.length / pos.size : 0;
    }
    get boundingRadius() {
      if (this._boundsDirty) this._computeBounds();
      return this._boundingRadius;
    }
    markDirty() {
      this.version++;
      this._boundsDirty = true;
    }
    _computeBounds() {
      const pos = this.data.attributes.position;
      const box = this.boundingBox;
      box.makeEmpty();
      if (!pos) {
        this._boundingRadius = 0;
        this._boundsDirty = false;
        return;
      }
      const arr = pos.data;
      const stride = pos.stride ? pos.stride / 4 : pos.size;
      const offset = pos.offset ? pos.offset / 4 : 0;
      const count = arr.length;
      const p = new Vec3();
      for (let i = offset; i + 2 < count; i += stride) {
        p.set(arr[i], arr[i + 1], arr[i + 2]);
        box.expandByPoint(p);
      }
      box.getCenter(this.boundingSphereCenter);
      this._boundingRadius = box.getRadius();
      this._boundsDirty = false;
    }
  };
  function buildNormals(positions, indices) {
    const count = positions.length / 3;
    const normals = new Float32Array(positions.length);
    const accumulate = (ia, ib, ic) => {
      const ax = positions[ia * 3], ay = positions[ia * 3 + 1], az = positions[ia * 3 + 2];
      const bx = positions[ib * 3], by = positions[ib * 3 + 1], bz = positions[ib * 3 + 2];
      const cx = positions[ic * 3], cy = positions[ic * 3 + 1], cz = positions[ic * 3 + 2];
      const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
      const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
      const nx = e1y * e2z - e1z * e2y;
      const ny = e1z * e2x - e1x * e2z;
      const nz = e1x * e2y - e1y * e2x;
      normals[ia * 3] += nx;
      normals[ia * 3 + 1] += ny;
      normals[ia * 3 + 2] += nz;
      normals[ib * 3] += nx;
      normals[ib * 3 + 1] += ny;
      normals[ib * 3 + 2] += nz;
      normals[ic * 3] += nx;
      normals[ic * 3 + 1] += ny;
      normals[ic * 3 + 2] += nz;
    };
    if (indices) {
      for (let i = 0; i < indices.length; i += 3) {
        accumulate(indices[i], indices[i + 1], indices[i + 2]);
      }
    } else {
      for (let i = 0; i < count; i += 3) {
        accumulate(i, i + 1, i + 2);
      }
    }
    for (let i = 0; i < normals.length; i += 3) {
      const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    }
    return normals;
  }
  function attr(size, data) {
    return { size, data };
  }
  var GeometryFactory = {
    box(opts = {}) {
      var _a, _b, _c;
      const w = ((_a = opts.width) != null ? _a : 1) / 2;
      const h = ((_b = opts.height) != null ? _b : 1) / 2;
      const d = ((_c = opts.depth) != null ? _c : 1) / 2;
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      const faces = [
        [[0, 0, 1], [0, 0, d], [[-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]]],
        [[0, 0, -1], [0, 0, -d], [[w, -h, -d], [-w, -h, -d], [-w, h, -d], [w, h, -d]]],
        [[1, 0, 0], [w, 0, 0], [[w, -h, d], [w, -h, -d], [w, h, -d], [w, h, d]]],
        [[-1, 0, 0], [-w, 0, 0], [[-w, -h, -d], [-w, -h, d], [-w, h, d], [-w, h, -d]]],
        [[0, 1, 0], [0, h, 0], [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]]],
        [[0, -1, 0], [0, -h, 0], [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d]]]
      ];
      const faceUV = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const [n, , verts] of faces) {
        const base = positions.length / 3;
        for (let i = 0; i < 4; i++) {
          positions.push(verts[i][0], verts[i][1], verts[i][2]);
          normals.push(n[0], n[1], n[2]);
          uvs.push(faceUV[i][0], faceUV[i][1]);
        }
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: new Uint16Array(indices)
      });
    },
    roundedBox(opts = {}) {
      var _a, _b, _c, _d, _e;
      const w = (_a = opts.width) != null ? _a : 1;
      const h = (_b = opts.height) != null ? _b : 1;
      const d = (_c = opts.depth) != null ? _c : 1;
      const halfW = w / 2;
      const halfH = h / 2;
      const halfD = d / 2;
      const radius = Math.min(
        (_d = opts.radius) != null ? _d : Math.min(w, h, d) * 0.06,
        Math.min(halfW, halfH, halfD) * 0.98
      );
      if (radius <= 1e-4) return GeometryFactory.box({ width: w, height: h, depth: d });
      const ext = [halfW - radius, halfH - radius, halfD - radius];
      const half = [halfW, halfH, halfD];
      const seg = Math.max(1, Math.round((_e = opts.segments) != null ? _e : 3));
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      const addVertex = (x, y, z, nx, ny, nz, u, v) => {
        positions.push(x, y, z);
        normals.push(nx, ny, nz);
        uvs.push(u, v);
        return positions.length / 3 - 1;
      };
      const addTriangle = (ia, ib, ic) => {
        const ax = positions[ia * 3], ay = positions[ia * 3 + 1], az = positions[ia * 3 + 2];
        const bx = positions[ib * 3], by = positions[ib * 3 + 1], bz = positions[ib * 3 + 2];
        const cx = positions[ic * 3], cy = positions[ic * 3 + 1], cz = positions[ic * 3 + 2];
        const fx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        const fy = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        const fz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const dot = fx * (normals[ia * 3] + normals[ib * 3] + normals[ic * 3]) + fy * (normals[ia * 3 + 1] + normals[ib * 3 + 1] + normals[ic * 3 + 1]) + fz * (normals[ia * 3 + 2] + normals[ib * 3 + 2] + normals[ic * 3 + 2]);
        if (dot >= 0) indices.push(ia, ib, ic);
        else indices.push(ia, ic, ib);
      };
      const addQuad = (a, b, c, e) => {
        addTriangle(a, b, c);
        addTriangle(a, c, e);
      };
      for (let axis = 0; axis < 3; axis++) {
        const u = (axis + 1) % 3;
        const v = (axis + 2) % 3;
        for (const sign of [-1, 1]) {
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          const faceUv = [[0, 0], [1, 0], [1, 1], [0, 1]];
          const ids = corners.map(([su, sv], index) => {
            const p = [0, 0, 0];
            p[axis] = half[axis] * sign;
            p[u] = ext[u] * su;
            p[v] = ext[v] * sv;
            const n = [0, 0, 0];
            n[axis] = sign;
            return addVertex(p[0], p[1], p[2], n[0], n[1], n[2], faceUv[index][0], faceUv[index][1]);
          });
          addQuad(ids[0], ids[1], ids[2], ids[3]);
        }
      }
      for (let axis = 0; axis < 3; axis++) {
        const b = (axis + 1) % 3;
        const c = (axis + 2) % 3;
        for (const sb of [-1, 1]) {
          for (const sc of [-1, 1]) {
            const rows = [];
            for (let i = 0; i <= seg; i++) {
              const angle = i / seg * (Math.PI / 2);
              const cb = Math.cos(angle);
              const cc = Math.sin(angle);
              const row = [];
              for (const sa of [-1, 1]) {
                const p = [0, 0, 0];
                p[axis] = ext[axis] * sa;
                p[b] = (ext[b] + radius * cb) * sb;
                p[c] = (ext[c] + radius * cc) * sc;
                const n = [0, 0, 0];
                n[b] = cb * sb;
                n[c] = cc * sc;
                row.push(addVertex(
                  p[0],
                  p[1],
                  p[2],
                  n[0],
                  n[1],
                  n[2],
                  i / seg,
                  sa > 0 ? 1 : 0
                ));
              }
              rows.push(row);
            }
            for (let i = 0; i < seg; i++) {
              addQuad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]);
            }
          }
        }
      }
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          for (const sz of [-1, 1]) {
            const center = [ext[0] * sx, ext[1] * sy, ext[2] * sz];
            const grid = [];
            for (let i = 0; i <= seg; i++) {
              const theta = i / seg * (Math.PI / 2);
              const ct = Math.cos(theta);
              const st = Math.sin(theta);
              const row = [];
              for (let j = 0; j <= seg; j++) {
                const phi = j / seg * (Math.PI / 2);
                const cp = Math.cos(phi);
                const sp = Math.sin(phi);
                const dx = ct * cp * sx;
                const dy = st * cp * sy;
                const dz = sp * sz;
                row.push(addVertex(
                  center[0] + radius * dx,
                  center[1] + radius * dy,
                  center[2] + radius * dz,
                  dx,
                  dy,
                  dz,
                  i / seg,
                  j / seg
                ));
              }
              grid.push(row);
            }
            for (let i = 0; i < seg; i++) {
              for (let j = 0; j < seg; j++) {
                addQuad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
              }
            }
          }
        }
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: new Uint16Array(indices)
      });
    },
    sphere(radius = 0.5, widthSegments = 32, heightSegments = 16) {
      const ws = Math.max(3, widthSegments);
      const hs = Math.max(2, heightSegments);
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      for (let y = 0; y <= hs; y++) {
        const v = y / hs;
        const phi = v * Math.PI;
        const sinPhi = Math.sin(phi);
        const cosPhi = Math.cos(phi);
        for (let x = 0; x <= ws; x++) {
          const u = x / ws;
          const theta = u * Math.PI * 2;
          const sinTheta = Math.sin(theta);
          const cosTheta = Math.cos(theta);
          const nx = sinPhi * cosTheta;
          const ny = cosPhi;
          const nz = sinPhi * sinTheta;
          positions.push(nx * radius, ny * radius, nz * radius);
          normals.push(nx, ny, nz);
          uvs.push(u, 1 - v);
        }
      }
      for (let y = 0; y < hs; y++) {
        for (let x = 0; x < ws; x++) {
          const a = y * (ws + 1) + x;
          const b = a + ws + 1;
          if (y !== 0) indices.push(a, a + 1, b);
          if (y !== hs - 1) indices.push(b, a + 1, b + 1);
        }
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: new Uint16Array(indices)
      });
    },
    icosphere(radius = 0.5) {
      const t = (1 + Math.sqrt(5)) / 2;
      const vertices = [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1]
      ].map(([x, y, z]) => {
        const length = Math.hypot(x, y, z);
        return [x / length * radius, y / length * radius, z / length * radius];
      });
      const faces = [
        [0, 11, 5],
        [0, 5, 1],
        [0, 1, 7],
        [0, 7, 10],
        [0, 10, 11],
        [1, 5, 9],
        [5, 11, 4],
        [11, 10, 2],
        [10, 7, 6],
        [7, 1, 8],
        [3, 9, 4],
        [3, 4, 2],
        [3, 2, 6],
        [3, 6, 8],
        [3, 8, 9],
        [4, 9, 5],
        [2, 4, 11],
        [6, 2, 10],
        [8, 6, 7],
        [9, 8, 1]
      ];
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      for (const face of faces) {
        const [a, b, c] = face.map((index) => vertices[index]);
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let nx = ab[1] * ac[2] - ab[2] * ac[1];
        let ny = ab[2] * ac[0] - ab[0] * ac[2];
        let nz = ab[0] * ac[1] - ab[1] * ac[0];
        const length = Math.hypot(nx, ny, nz) || 1;
        nx /= length;
        ny /= length;
        nz /= length;
        const ordered = nx * a[0] + ny * a[1] + nz * a[2] < 0 ? [a, c, b] : [a, b, c];
        if (ordered[1] !== b) [nx, ny, nz] = [-nx, -ny, -nz];
        const base = positions.length / 3;
        for (const vertex of ordered) {
          positions.push(...vertex);
          normals.push(nx, ny, nz);
          uvs.push(0, 0);
        }
        indices.push(base, base + 1, base + 2);
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: new Uint16Array(indices)
      });
    },
    capsule(radius = 0.35, length = 0.3, capSegments = 4, radialSegments = 10) {
      const caps = Math.max(2, capSegments);
      const sides = Math.max(3, radialSegments);
      const profile = [];
      for (let index = 0; index <= caps; index++) {
        const latitude = -Math.PI / 2 + index / caps * Math.PI / 2;
        profile.push({ y: -length / 2 + radius * Math.sin(latitude), radius: radius * Math.cos(latitude), latitude });
      }
      for (let index = 1; index <= caps; index++) {
        const latitude = index / caps * Math.PI / 2;
        profile.push({ y: length / 2 + radius * Math.sin(latitude), radius: radius * Math.cos(latitude), latitude });
      }
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      for (let row = 0; row < profile.length; row++) {
        const ring = profile[row];
        for (let column = 0; column <= sides; column++) {
          const angle = column / sides * Math.PI * 2;
          const sin = Math.sin(angle);
          const cos = Math.cos(angle);
          positions.push(ring.radius * sin, ring.y, ring.radius * cos);
          normals.push(Math.cos(ring.latitude) * sin, Math.sin(ring.latitude), Math.cos(ring.latitude) * cos);
          uvs.push(column / sides, row / (profile.length - 1));
        }
      }
      for (let row = 0; row < profile.length - 1; row++) {
        for (let column = 0; column < sides; column++) {
          const a = row * (sides + 1) + column;
          const b = a + sides + 1;
          indices.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: new Uint16Array(indices)
      });
    },
    ribbon(segments = 10) {
      const count = Math.max(4, segments);
      const positions = [];
      const uvs = [];
      const indices = [];
      const thickness = 0.018;
      for (let row = 0; row <= count; row++) {
        const t = row / count;
        const centerX = Math.sin(t * Math.PI * 2) * 0.24;
        const halfWidth = 0.055 + Math.pow(Math.sin(t * Math.PI), 0.7) * 0.24;
        const y = t - 0.5;
        const z = Math.sin(t * Math.PI * 2) * 0.07;
        for (const [x, depth] of [
          [centerX - halfWidth, thickness],
          [centerX + halfWidth, thickness],
          [centerX - halfWidth, -thickness],
          [centerX + halfWidth, -thickness]
        ]) {
          positions.push(x, y, z + depth);
          uvs.push(x + 0.5, t);
        }
      }
      for (let row = 0; row < count; row++) {
        const a = row * 4;
        const b = (row + 1) * 4;
        indices.push(
          a,
          a + 1,
          b,
          a + 1,
          b + 1,
          b,
          a + 2,
          b + 2,
          a + 3,
          a + 3,
          b + 2,
          b + 3,
          a,
          b,
          a + 2,
          a + 2,
          b,
          b + 2,
          a + 1,
          a + 3,
          b + 1,
          a + 3,
          b + 3,
          b + 1
        );
      }
      indices.push(0, 2, 1, 1, 2, 3);
      const end = count * 4;
      indices.push(end, end + 1, end + 2, end + 1, end + 3, end + 2);
      const flatPositions = [];
      const flatNormals = [];
      const flatUvs = [];
      for (let offset = 0; offset < indices.length; offset += 3) {
        const [ia, ib, ic] = indices.slice(offset, offset + 3);
        const ax = positions[ia * 3], ay = positions[ia * 3 + 1], az = positions[ia * 3 + 2];
        const bx = positions[ib * 3], by = positions[ib * 3 + 1], bz = positions[ib * 3 + 2];
        const cx = positions[ic * 3], cy = positions[ic * 3 + 1], cz = positions[ic * 3 + 2];
        const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const length = Math.hypot(nx, ny, nz) || 1;
        for (const index of [ia, ib, ic]) {
          flatPositions.push(positions[index * 3], positions[index * 3 + 1], positions[index * 3 + 2]);
          flatNormals.push(nx / length, ny / length, nz / length);
          flatUvs.push(uvs[index * 2], uvs[index * 2 + 1]);
        }
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(flatPositions)),
          normal: attr(3, new Float32Array(flatNormals)),
          uv: attr(2, new Float32Array(flatUvs))
        }
      });
    },
    plane(width = 1, height = 1, widthSegments = 1, heightSegments = 1) {
      const ws = Math.max(1, widthSegments);
      const hs = Math.max(1, heightSegments);
      const hw = width / 2;
      const hh = height / 2;
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      for (let iy = 0; iy <= hs; iy++) {
        const y = iy / hs;
        for (let ix = 0; ix <= ws; ix++) {
          const x = ix / ws;
          positions.push(x * width - hw, 0, y * height - hh);
          normals.push(0, 1, 0);
          uvs.push(x, y);
        }
      }
      for (let iy = 0; iy < hs; iy++) {
        for (let ix = 0; ix < ws; ix++) {
          const a = ix + (ws + 1) * iy;
          const b = ix + (ws + 1) * (iy + 1);
          const c = ix + 1 + (ws + 1) * (iy + 1);
          const d = ix + 1 + (ws + 1) * iy;
          indices.push(a, b, d, b, c, d);
        }
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: new Uint16Array(indices)
      });
    },
    cylinder(radiusTop = 0.5, radiusBottom = 0.5, height = 1, radialSegments = 32) {
      const rs = Math.max(3, radialSegments);
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      const halfH = height / 2;
      for (let y = 0; y <= 1; y++) {
        const radius = y === 0 ? radiusBottom : radiusTop;
        const py = y === 0 ? -halfH : halfH;
        const v = y;
        for (let x = 0; x <= rs; x++) {
          const u = x / rs;
          const theta = u * Math.PI * 2;
          const sin = Math.sin(theta);
          const cos = Math.cos(theta);
          positions.push(radius * sin, py, radius * cos);
          const slope = (radiusBottom - radiusTop) / height;
          const nx = sin;
          const ny = slope;
          const nz = cos;
          const len = Math.hypot(nx, ny, nz) || 1;
          normals.push(nx / len, ny / len, nz / len);
          uvs.push(u, v);
        }
      }
      for (let x = 0; x < rs; x++) {
        const a = x;
        const b = x + rs + 1;
        indices.push(a, a + 1, b);
        indices.push(b, a + 1, b + 1);
      }
      const addCap = (radius, py, ny) => {
        if (radius <= 0) return;
        const centerIdx = positions.length / 3;
        positions.push(0, py, 0);
        normals.push(0, ny, 0);
        uvs.push(0.5, 0.5);
        const startIdx = positions.length / 3;
        for (let x = 0; x <= rs; x++) {
          const theta = x / rs * Math.PI * 2;
          positions.push(radius * Math.sin(theta), py, radius * Math.cos(theta));
          normals.push(0, ny, 0);
          uvs.push(Math.sin(theta) * 0.5 + 0.5, Math.cos(theta) * 0.5 + 0.5);
        }
        for (let x = 0; x < rs; x++) {
          if (ny > 0) indices.push(centerIdx, startIdx + x, startIdx + x + 1);
          else indices.push(centerIdx, startIdx + x + 1, startIdx + x);
        }
      };
      addCap(radiusTop, halfH, 1);
      addCap(radiusBottom, -halfH, -1);
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: positions.length / 3 > 65535 ? new Uint32Array(indices) : new Uint16Array(indices)
      });
    },
    cone(radius = 0.5, height = 1, radialSegments = 32) {
      return GeometryFactory.cylinder(0, radius, height, radialSegments);
    },
    wedge(width = 1, height = 1, depth = 1) {
      const w = width / 2;
      const h = height / 2;
      const d = depth / 2;
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      const faceUV = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const addFace = (normal, vertices) => {
        const base = positions.length / 3;
        for (let i = 0; i < vertices.length; i++) {
          positions.push(vertices[i][0], vertices[i][1], vertices[i][2]);
          normals.push(normal[0], normal[1], normal[2]);
          uvs.push(faceUV[i][0], faceUV[i][1]);
        }
        for (let i = 1; i < vertices.length - 1; i++) {
          indices.push(base, base + i, base + i + 1);
        }
      };
      addFace([0, 0, 1], [[-w, -h, d], [w, -h, d], [0, h, d]]);
      addFace([0, 0, -1], [[w, -h, -d], [-w, -h, -d], [0, h, -d]]);
      const slope = Math.hypot(w, h);
      addFace([h / slope, w / slope, 0], [
        [w, -h, d],
        [w, -h, -d],
        [0, h, -d],
        [0, h, d]
      ]);
      addFace([-h / slope, w / slope, 0], [
        [-w, -h, -d],
        [-w, -h, d],
        [0, h, d],
        [0, h, -d]
      ]);
      addFace([0, -1, 0], [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d]]);
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: new Uint16Array(indices)
      });
    },
    torus(radius = 0.5, tube = 0.15, radialSegments = 16, tubularSegments = 48) {
      const rs = Math.max(3, radialSegments);
      const ts = Math.max(3, tubularSegments);
      const positions = [];
      const normals = [];
      const uvs = [];
      const indices = [];
      for (let j = 0; j <= rs; j++) {
        for (let i = 0; i <= ts; i++) {
          const u = i / ts * Math.PI * 2;
          const v = j / rs * Math.PI * 2;
          const cx = radius * Math.cos(u);
          const cy = radius * Math.sin(u);
          const x = (radius + tube * Math.cos(v)) * Math.cos(u);
          const y = (radius + tube * Math.cos(v)) * Math.sin(u);
          const z = tube * Math.sin(v);
          positions.push(x, y, z);
          normals.push(x - cx, y - cy, z);
          uvs.push(i / ts, j / rs);
        }
      }
      for (let j = 1; j <= rs; j++) {
        for (let i = 1; i <= ts; i++) {
          const a = (ts + 1) * (j - 1) + (i - 1);
          const b = (ts + 1) * j + (i - 1);
          const c = (ts + 1) * j + i;
          const d = (ts + 1) * (j - 1) + i;
          indices.push(a, d, b);
          indices.push(b, d, c);
        }
      }
      const n = new Float32Array(normals);
      for (let i = 0; i < n.length; i += 3) {
        const len = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
        n[i] /= len;
        n[i + 1] /= len;
        n[i + 2] /= len;
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, n),
          uv: attr(2, new Float32Array(uvs))
        },
        indices: new Uint16Array(indices)
      });
    },
    flatNormals(geometry) {
      var _a, _b;
      const data = geometry.data;
      const position = data.attributes.position;
      if (!position || ((_a = data.drawMode) != null ? _a : "triangles") !== "triangles") return geometry;
      const source = position.data;
      const stride = position.stride ? position.stride / 4 : position.size;
      const offset = position.offset ? position.offset / 4 : 0;
      const uvSource = (_b = data.attributes.uv) == null ? void 0 : _b.data;
      const indices = data.indices;
      const vertexCount = source.length / stride;
      const triangleCount = indices ? indices.length / 3 : vertexCount / 3;
      const positions = [];
      const normals = [];
      const uvs = [];
      const push = (index, nx, ny, nz) => {
        const base = offset + index * stride;
        positions.push(source[base], source[base + 1], source[base + 2]);
        normals.push(nx, ny, nz);
        if (uvSource) uvs.push(uvSource[index * 2], uvSource[index * 2 + 1]);
      };
      for (let triangle = 0; triangle < triangleCount; triangle++) {
        const ia = indices ? indices[triangle * 3] : triangle * 3;
        const ib = indices ? indices[triangle * 3 + 1] : triangle * 3 + 1;
        const ic = indices ? indices[triangle * 3 + 2] : triangle * 3 + 2;
        const a = offset + ia * stride;
        const b = offset + ib * stride;
        const c = offset + ic * stride;
        const e1x = source[b] - source[a], e1y = source[b + 1] - source[a + 1], e1z = source[b + 2] - source[a + 2];
        const e2x = source[c] - source[a], e2y = source[c + 1] - source[a + 1], e2z = source[c + 2] - source[a + 2];
        let nx = e1y * e2z - e1z * e2y;
        let ny = e1z * e2x - e1x * e2z;
        let nz = e1x * e2y - e1y * e2x;
        const length = Math.hypot(nx, ny, nz) || 1;
        nx /= length;
        ny /= length;
        nz /= length;
        push(ia, nx, ny, nz);
        push(ib, nx, ny, nz);
        push(ic, nx, ny, nz);
      }
      return new Geometry({
        attributes: {
          position: attr(3, new Float32Array(positions)),
          normal: attr(3, new Float32Array(normals)),
          ...uvSource ? { uv: attr(2, new Float32Array(uvs)) } : {}
        }
      });
    },
    fromData(data, generateNormals = true) {
      if (generateNormals && !data.attributes.normal && data.attributes.position) {
        const pos = data.attributes.position.data;
        data = {
          ...data,
          attributes: {
            ...data.attributes,
            normal: attr(3, buildNormals(pos, data.indices))
          }
        };
      }
      return new Geometry(data);
    }
  };
  var Material = class _Material {
    constructor(opts = {}) {
      this.uniforms = {};
      this.version = 0;
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r;
      this.id = Math.random().toString(36).slice(2, 10);
      this.name = (_a = opts.name) != null ? _a : "Material";
      this.type = (_b = opts.type) != null ? _b : "standard";
      this.baseColor = typeof opts.baseColor === "string" ? Color.fromString(opts.baseColor) : ((_c = opts.baseColor) != null ? _c : Color.white()).clone();
      this.metallic = (_d = opts.metallic) != null ? _d : 0;
      this.roughness = (_e = opts.roughness) != null ? _e : 0.8;
      this.emissive = typeof opts.emissive === "string" ? Color.fromString(opts.emissive) : ((_f = opts.emissive) != null ? _f : Color.black()).clone();
      this.emissiveIntensity = (_g = opts.emissiveIntensity) != null ? _g : 1;
      this.opacity = (_h = opts.opacity) != null ? _h : 1;
      this.alphaMode = (_i = opts.alphaMode) != null ? _i : "opaque";
      this.alphaCutoff = (_j = opts.alphaCutoff) != null ? _j : 0.5;
      this.side = (_k = opts.side) != null ? _k : "front";
      this.lit = (_l = opts.lit) != null ? _l : this.type !== "unlit";
      this.receiveShadow = (_m = opts.receiveShadow) != null ? _m : true;
      this.castShadow = (_n = opts.castShadow) != null ? _n : true;
      this.depthTest = (_o = opts.depthTest) != null ? _o : true;
      this.depthWrite = (_p = opts.depthWrite) != null ? _p : this.alphaMode === "opaque";
      this.pointSize = (_q = opts.pointSize) != null ? _q : 8;
      this.reflection = (_r = opts.reflection) != null ? _r : 0;
      this.baseColorTexture = opts.baseColorTexture;
      this.normalTexture = opts.normalTexture;
      this.metallicRoughnessTexture = opts.metallicRoughnessTexture;
      this.emissiveTexture = opts.emissiveTexture;
      this.baseColorTextureTransform = opts.baseColorTextureTransform;
    }
    get transparent() {
      return this.alphaMode === "blend" || this.opacity < 1;
    }
    setBaseColor(c) {
      if (typeof c === "string") this.baseColor = Color.fromString(c);
      else this.baseColor.copy(c);
      this.version++;
      return this;
    }
    setOpacity(v) {
      this.opacity = v;
      if (v < 1 && this.alphaMode === "opaque") this.alphaMode = "blend";
      this.depthWrite = v >= 1 && this.alphaMode === "opaque";
      this.version++;
      return this;
    }
    markDirty() {
      this.version++;
    }
    clone() {
      var _a;
      return new _Material({
        name: this.name,
        type: this.type,
        baseColor: this.baseColor,
        metallic: this.metallic,
        roughness: this.roughness,
        emissive: this.emissive,
        emissiveIntensity: this.emissiveIntensity,
        opacity: this.opacity,
        alphaMode: this.alphaMode,
        alphaCutoff: this.alphaCutoff,
        side: this.side,
        lit: this.lit,
        receiveShadow: this.receiveShadow,
        castShadow: this.castShadow,
        depthTest: this.depthTest,
        depthWrite: this.depthWrite,
        pointSize: this.pointSize,
        baseColorTexture: this.baseColorTexture,
        normalTexture: this.normalTexture,
        metallicRoughnessTexture: this.metallicRoughnessTexture,
        emissiveTexture: this.emissiveTexture,
        baseColorTextureTransform: (_a = this.baseColorTextureTransform) == null ? void 0 : _a.slice()
      });
    }
  };
  var Camera = class _Camera {
    constructor(name = "Camera") {
      this.projection = "perspective";
      this.fov = 45;
      this.near = 0.1;
      this.far = 1e3;
      this.orthoHeight = 10;
      this.aspect = 1;
      this.viewport = { x: 0, y: 0, width: 1, height: 1 };
      this.projectionMatrix = new Mat4();
      this.viewMatrix = new Mat4();
      this.viewProjectionMatrix = new Mat4();
      this.frustumPlanes = new Float32Array(24);
      this._projDirty = true;
      this._lastAspect = -1;
      this.id = Math.random().toString(36).slice(2, 10);
      this.name = name;
    }
    setPerspective(fov, near, far) {
      this.projection = "perspective";
      this.fov = fov;
      this.near = near;
      this.far = far;
      this._projDirty = true;
      return this;
    }
    setOrthographic(height, near, far) {
      this.projection = "orthographic";
      this.orthoHeight = height;
      this.near = near;
      this.far = far;
      this._projDirty = true;
      return this;
    }
    setAspect(aspect) {
      if (aspect !== this._lastAspect) {
        this._lastAspect = aspect;
        this.aspect = aspect;
        this._projDirty = true;
      }
      return this;
    }
    updateProjectionMatrix() {
      if (!this._projDirty) return this.projectionMatrix;
      if (this.projection === "perspective") {
        this.projectionMatrix.makePerspective(
          this.fov * Math.PI / 180,
          this.aspect,
          this.near,
          this.far
        );
      } else {
        const h = this.orthoHeight * 0.5;
        const w = h * this.aspect;
        this.projectionMatrix.makeOrthographic(-w, w, h, -h, this.near, this.far);
      }
      this._projDirty = false;
      return this.projectionMatrix;
    }
    updateFromWorldMatrix(worldMatrix) {
      this.viewMatrix.copy(worldMatrix).invert();
      this.updateProjectionMatrix();
      this.viewProjectionMatrix.multiplyMatrices(this.projectionMatrix, this.viewMatrix);
      this._extractFrustumPlanes();
    }
    getWorldPosition(out = new Vec3()) {
      const inv = this.viewMatrix.clone().invert().elements;
      return out.set(inv[12], inv[13], inv[14]);
    }
    _extractFrustumPlanes() {
      const m = this.viewProjectionMatrix.elements;
      const p = this.frustumPlanes;
      const r0x = m[0], r0y = m[4], r0z = m[8], r0w = m[12];
      const r1x = m[1], r1y = m[5], r1z = m[9], r1w = m[13];
      const r2x = m[2], r2y = m[6], r2z = m[10], r2w = m[14];
      const r3x = m[3], r3y = m[7], r3z = m[11], r3w = m[15];
      const set = (i, a, b, c, d) => {
        const len = Math.hypot(a, b, c) || 1;
        p[i * 4] = a / len;
        p[i * 4 + 1] = b / len;
        p[i * 4 + 2] = c / len;
        p[i * 4 + 3] = d / len;
      };
      set(0, r3x + r0x, r3y + r0y, r3z + r0z, r3w + r0w);
      set(1, r3x - r0x, r3y - r0y, r3z - r0z, r3w - r0w);
      set(2, r3x + r1x, r3y + r1y, r3z + r1z, r3w + r1w);
      set(3, r3x - r1x, r3y - r1y, r3z - r1z, r3w - r1w);
      set(4, r3x + r2x, r3y + r2y, r3z + r2z, r3w + r2w);
      set(5, r3x - r2x, r3y - r2y, r3z - r2z, r3w - r2w);
    }
    isSphereVisible(center, radius) {
      const p = this.frustumPlanes;
      for (let i = 0; i < 6; i++) {
        const a = p[i * 4], b = p[i * 4 + 1], c = p[i * 4 + 2], d = p[i * 4 + 3];
        if (a * center.x + b * center.y + c * center.z + d < -radius) {
          return false;
        }
      }
      return true;
    }
    screenPointToRay(screenX, screenY, viewportWidth, viewportHeight, outOrigin, outDirection) {
      const ndcX = screenX / viewportWidth * 2 - 1;
      const ndcY = -(screenY / viewportHeight * 2 - 1);
      const invVP = this.viewProjectionMatrix.clone().invert();
      const near = new Vec3(ndcX, ndcY, -1).applyMat4(invVP);
      const far = new Vec3(ndcX, ndcY, 1).applyMat4(invVP);
      outOrigin.copy(near);
      outDirection.subVectors(far, near).normalize();
    }
    clone() {
      const c = new _Camera(this.name);
      c.projection = this.projection;
      c.fov = this.fov;
      c.near = this.near;
      c.far = this.far;
      c.orthoHeight = this.orthoHeight;
      c.aspect = this.aspect;
      c._projDirty = true;
      return c;
    }
  };
  var Light = class _Light {
    constructor(type = "directional", color = Color.white(), intensity = 1) {
      this.castShadow = true;
      this.id = Math.random().toString(36).slice(2, 10);
      this.name = `Light_${type}`;
      this.type = type;
      this.color = typeof color === "string" ? Color.fromString(color) : color.clone();
      this.intensity = intensity;
      this.range = 0;
      this.decay = 1;
    }
    static ambient(color = "#ffffff", intensity = 0.25) {
      return new _Light("ambient", color, intensity);
    }
    static directional(color = "#ffffff", intensity = 1) {
      return new _Light("directional", color, intensity);
    }
    static point(color = "#ffffff", intensity = 1, range = 10) {
      const l = new _Light("point", color, intensity);
      l.range = range;
      return l;
    }
  };
  var SOFTWARE_PATTERNS = [
    /swiftshader/i,
    /llvmpipe/i,
    /softpipe/i,
    /software\s*rasterizer/i,
    /mesa\s*offscreen/i,
    /microsoft\s*basic\s*render/i,
    /google\s*swiftshader/i,
    /warp\b/i
  ];
  var DISCRETE_PATTERNS = [
    /\bnvidia\b/i,
    /\bgeforce\b/i,
    /\bquadro\b/i,
    /\btesla\b/i,
    /\brtx\b/i,
    /\bgtx\b/i,
    /\barc\s*(?:a\d|graphics)/i,
    /\bradeon\s*(?:rx|pro|vii)\b/i,
    /\bamd\s*radeon\s*(?:rx|pro)\b/i
  ];
  var INTEGRATED_PATTERNS = [
    /\bintel\b.*\b(?:hd|uhd|iris)\s*graphics\b/i,
    /\bintel\s*(?:hd|uhd|iris)\s*graphics\b/i,
    /\bintel\(r\)\s*(?:hd|uhd|iris)/i,
    /\bamd\s*radeon\s*graphics\b/i,
    /\bvega\s*\d+\s*graphics\b/i,
    /\bintel\b.*\bgraphics\b/i
  ];
  var MASKED_PATTERNS = [
    /^webkit\s*webgl$/i,
    /^webkit$/i,
    /^unknown$/i,
    /^google inc\.$/i,
    /^mozilla$/i
  ];
  function classifyGPU(renderer, vendor = "") {
    const label = `${vendor} ${renderer}`.replace(/\((?:r|tm|c)\)/gi, " ").replace(/\s+/g, " ").trim();
    if (!label || MASKED_PATTERNS.some((p) => p.test(renderer.trim()))) return "unknown";
    if (SOFTWARE_PATTERNS.some((p) => p.test(label))) return "software";
    if (DISCRETE_PATTERNS.some((p) => p.test(label))) return "discrete";
    if (INTEGRATED_PATTERNS.some((p) => p.test(label))) return "integrated";
    return "unknown";
  }
  var _PlatformRegistry = class _PlatformRegistry {
    static set(platform) {
      _PlatformRegistry._current = platform;
    }
    static get() {
      if (!_PlatformRegistry._current) {
        throw new Error("[Nova3D] \u5E73\u53F0\u672A\u521D\u59CB\u5316\uFF0C\u8BF7\u5148\u8C03\u7528 PlatformRegistry.set() \u6216\u4F7F\u7528 createPlatform()");
      }
      return _PlatformRegistry._current;
    }
    static has() {
      return _PlatformRegistry._current !== null;
    }
    static clear() {
      _PlatformRegistry._current = null;
    }
  };
  _PlatformRegistry._current = null;
  var PlatformRegistry = _PlatformRegistry;
  var EventBus = class {
    constructor() {
      this._map =                 new Map();
    }
    on(type, listener) {
      let set = this._map.get(type);
      if (!set) {
        set =                 new Set();
        this._map.set(type, set);
      }
      set.add(listener);
      return createSubscription(() => this.off(type, listener));
    }
    once(type, listener) {
      const subscription = this.on(type, (payload) => {
        subscription.dispose();
        listener(payload);
      });
      return subscription;
    }
    off(type, listener) {
      var _a;
      (_a = this._map.get(type)) == null ? void 0 : _a.delete(listener);
    }
    emit(type, payload) {
      const set = this._map.get(type);
      if (!set || set.size === 0) return;
      for (const fn of Array.from(set)) {
        try {
          fn(payload);
        } catch (err) {
          console.error(`[Nova3D] \u4E8B\u4EF6 "${String(type)}" \u7684\u76D1\u542C\u5668\u629B\u51FA\u5F02\u5E38`, err);
        }
      }
    }
    clear() {
      this._map.clear();
    }
  };
  var AssetManager = class {
    constructor() {
      this.events = new EventBus();
      this._cache =                 new Map();
      this._refCount =                 new Map();
      this._pending =                 new Map();
      this._loaders = null;
    }
    setLoaders(loaders) {
      this._loaders = loaders;
    }
    _requireLoaders() {
      if (!this._loaders) {
        throw new Error("[Nova3D] AssetManager \u672A\u6CE8\u5165 loader\uFF0C\u8BF7\u5148\u8C03\u7528 setLoaders()");
      }
      return this._loaders;
    }
    async _load(url, loader) {
      var _a, _b;
      const cached = this._cache.get(url);
      if (cached !== void 0) {
        this._refCount.set(url, ((_a = this._refCount.get(url)) != null ? _a : 0) + 1);
        return cached;
      }
      const pending = this._pending.get(url);
      if (pending) {
        const result = await pending;
        this._refCount.set(url, ((_b = this._refCount.get(url)) != null ? _b : 0) + 1);
        return result;
      }
      const promise = loader(url).then((result) => {
        this._cache.set(url, result);
        this._refCount.set(url, 1);
        this._pending.delete(url);
        return result;
      }).catch((err) => {
        this._pending.delete(url);
        this.events.emit("error", { url, error: err });
        throw err;
      });
      this._pending.set(url, promise);
      return promise;
    }
    loadText(url) {
      return this._load(url, this._requireLoaders().text);
    }
    loadArrayBuffer(url) {
      return this._load(url, this._requireLoaders().arrayBuffer);
    }
    loadImage(url) {
      return this._load(url, this._requireLoaders().image);
    }
    async loadJSON(url) {
      const text = await this.loadText(url);
      try {
        return JSON.parse(text);
      } catch (err) {
        this.events.emit("error", { url, error: err });
        throw new Error(`[Nova3D] JSON \u89E3\u6790\u5931\u8D25: ${url}`);
      }
    }
    async loadAll(requests, options = {}) {
      const total = requests.length;
      let loaded = 0;
      const results = new Array(total);
      const tasks = requests.map(async (req, index) => {
        var _a;
        try {
          let result;
          switch (req.type) {
            case "text":
              result = await this.loadText(req.url);
              break;
            case "json":
              result = await this.loadJSON(req.url);
              break;
            case "arrayBuffer":
              result = await this.loadArrayBuffer(req.url);
              break;
            case "image":
              result = await this.loadImage(req.url);
              break;
          }
          results[index] = result;
        } catch (err) {
          if (options.failFast) throw err;
          results[index] = null;
        } finally {
          loaded++;
          this.events.emit("progress", { loaded, total, url: req.url });
          (_a = options.onProgress) == null ? void 0 : _a.call(options, loaded, total, req.url);
        }
      });
      await Promise.all(tasks);
      this.events.emit("complete", { loaded, total });
      return results;
    }
    register(key, asset) {
      var _a;
      this._cache.set(key, asset);
      this._refCount.set(key, ((_a = this._refCount.get(key)) != null ? _a : 0) + 1);
      return asset;
    }
    get(key) {
      return this._cache.get(key);
    }
    has(key) {
      return this._cache.has(key);
    }
    release(key) {
      const count = this._refCount.get(key);
      if (count === void 0) return;
      if (count > 1) {
        this._refCount.set(key, count - 1);
        return;
      }
      const asset = this._cache.get(key);
      this._cache.delete(key);
      this._refCount.delete(key);
      if (asset instanceof Geometry) {
        asset.markDirty();
      } else if (asset instanceof Material) {
        asset.markDirty();
      }
    }
    clear() {
      this._cache.clear();
      this._refCount.clear();
      this._pending.clear();
    }
    get size() {
      return this._cache.size;
    }
  };
  var Clock = class {
    constructor() {
      this._lastTime = 0;
      this.deltaTime = 0;
      this.elapsedTime = 0;
      this.frameCount = 0;
      this.timeScale = 1;
      this.maxDeltaTime = 0.1;
      this.fps = 0;
      this._fpsAccum = 0;
      this._fpsFrames = 0;
    }
    start(now) {
      this._lastTime = now;
      this.deltaTime = 0;
      this.elapsedTime = 0;
      this.frameCount = 0;
    }
    tick(now) {
      if (this._lastTime === 0) {
        this._lastTime = now;
        return 0;
      }
      let raw = (now - this._lastTime) / 1e3;
      this._lastTime = now;
      if (raw < 0) raw = 0;
      if (raw > this.maxDeltaTime) raw = this.maxDeltaTime;
      this.deltaTime = raw * this.timeScale;
      this.elapsedTime += this.deltaTime;
      this.frameCount++;
      this._fpsAccum += raw;
      this._fpsFrames++;
      if (this._fpsAccum >= 0.5) {
        this.fps = this._fpsFrames / this._fpsAccum;
        this._fpsAccum = 0;
        this._fpsFrames = 0;
      }
      return this.deltaTime;
    }
    resume(now) {
      this._lastTime = now;
    }
    reset() {
      this._lastTime = 0;
      this.deltaTime = 0;
      this.elapsedTime = 0;
      this.frameCount = 0;
    }
  };
  var BasePlatform = class {
    constructor() {
      this._visibilityListeners =                 new Set();
    }
    addTouchListener(canvas, listener) {
      const native = canvas.native;
      if (!native || typeof native.addEventListener !== "function") {
        return () => {
        };
      }
      const normalize = (e, type) => {
        const rect = typeof native.getBoundingClientRect === "function" ? native.getBoundingClientRect() : { left: 0, top: 0 };
        const map = (list) => {
          var _a, _b, _c, _d, _e, _f;
          const out = [];
          if (!list) return out;
          for (let i = 0; i < list.length; i++) {
            const t = list[i];
            out.push({
              id: (_b = (_a = t.identifier) != null ? _a : t.id) != null ? _b : i,
              x: ((_d = (_c = t.clientX) != null ? _c : t.pageX) != null ? _d : 0) - rect.left,
              y: ((_f = (_e = t.clientY) != null ? _e : t.pageY) != null ? _f : 0) - rect.top
            });
          }
          return out;
        };
        return {
          type,
          touches: map(e.touches),
          changedTouches: map(e.changedTouches),
          raw: e
        };
      };
      const handlers = [
        ["touchstart", (e) => {
          var _a;
          (_a = e.preventDefault) == null ? void 0 : _a.call(e);
          listener(normalize(e, "touchstart"));
        }],
        ["touchmove", (e) => {
          var _a;
          (_a = e.preventDefault) == null ? void 0 : _a.call(e);
          listener(normalize(e, "touchmove"));
        }],
        ["touchend", (e) => {
          var _a;
          (_a = e.preventDefault) == null ? void 0 : _a.call(e);
          listener(normalize(e, "touchend"));
        }],
        ["touchcancel", (e) => listener(normalize(e, "touchcancel"))]
      ];
      for (const [name, fn] of handlers) {
        native.addEventListener(name, fn, { passive: false });
      }
      return () => {
        for (const [name, fn] of handlers) {
          native.removeEventListener(name, fn);
        }
      };
    }
    addPointerListener(canvas, listener) {
      const native = canvas.native;
      if (!native || typeof native.addEventListener !== "function") {
        return () => {
        };
      }
      const toPayload = (e, type) => {
        var _a, _b, _c;
        const rect = typeof native.getBoundingClientRect === "function" ? native.getBoundingClientRect() : { left: 0, top: 0 };
        return {
          type,
          x: ((_a = e.clientX) != null ? _a : 0) - rect.left,
          y: ((_b = e.clientY) != null ? _b : 0) - rect.top,
          button: (_c = e.button) != null ? _c : 0,
          raw: e
        };
      };
      const down = (e) => listener(toPayload(e, "pointerdown"));
      const move = (e) => listener(toPayload(e, "pointermove"));
      const up = (e) => listener(toPayload(e, "pointerup"));
      native.addEventListener("pointerdown", down);
      native.addEventListener("pointermove", move);
      native.addEventListener("pointerup", up);
      native.addEventListener("pointercancel", up);
      return () => {
        native.removeEventListener("pointerdown", down);
        native.removeEventListener("pointermove", move);
        native.removeEventListener("pointerup", up);
        native.removeEventListener("pointercancel", up);
      };
    }
    addKeyListener(_listener) {
      return () => {
      };
    }
    onVisibilityChange(listener) {
      this._visibilityListeners.add(listener);
      return () => this._visibilityListeners.delete(listener);
    }
    _emitVisibility(visible) {
      for (const fn of this._visibilityListeners) fn(visible);
    }
    log(...args) {
      console.log("[Nova3D]", ...args);
    }
    warn(...args) {
      console.warn("[Nova3D]", ...args);
    }
    error(...args) {
      console.error("[Nova3D]", ...args);
    }
    now() {
      return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
    }
  };
  var WebPlatform = class extends BasePlatform {
    constructor() {
      super(...arguments);
      this.kind = "web";
    }
    get userAgent() {
      return typeof navigator !== "undefined" ? navigator.userAgent : "web";
    }
    getCanvas(options = {}) {
      let el2 = null;
      if (options.canvasId) {
        el2 = document.getElementById(options.canvasId);
        if (!el2) {
          throw new Error(`[Nova3D] \u627E\u4E0D\u5230 id \u4E3A "${options.canvasId}" \u7684 canvas`);
        }
      } else {
        el2 = document.querySelector("canvas");
        if (!el2) {
          el2 = document.createElement("canvas");
          document.body.appendChild(el2);
        }
      }
      if (options.width) el2.width = options.width;
      if (options.height) el2.height = options.height;
      const canvasEl = el2;
      return {
        native: canvasEl,
        get width() {
          return canvasEl.width;
        },
        set width(v) {
          canvasEl.width = v;
        },
        get height() {
          return canvasEl.height;
        },
        set height(v) {
          canvasEl.height = v;
        },
        setStyleSize(cssWidth, cssHeight) {
          canvasEl.style.width = `${cssWidth}px`;
          canvasEl.style.height = `${cssHeight}px`;
        }
      };
    }
    getScreen() {
      if (typeof window === "undefined") {
        return { width: 800, height: 600, pixelRatio: 1 };
      }
      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth || document.documentElement.clientWidth || 800;
      const height = window.innerHeight || document.documentElement.clientHeight || 600;
      const vv = window.visualViewport;
      const safeArea = vv ? { top: 0, bottom: 0, left: 0, right: 0 } : void 0;
      return { width, height, pixelRatio: dpr, safeArea };
    }
    requestAnimationFrame(cb) {
      if (typeof requestAnimationFrame === "function") {
        return requestAnimationFrame(cb);
      }
      return setTimeout(() => cb(this.now()), 16);
    }
    cancelAnimationFrame(handle) {
      if (typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(handle);
      } else {
        clearTimeout(handle);
      }
    }
    addPointerListener(canvas, listener) {
      const el2 = canvas.native;
      if (!el2) return () => {
      };
      let dragging = false;
      const toPayload = (e, type) => {
        var _a;
        const rect = el2.getBoundingClientRect();
        return {
          type,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          button: (_a = e.button) != null ? _a : 0,
          raw: e
        };
      };
      const onDown = (e) => {
        var _a;
        dragging = true;
        (_a = el2.setPointerCapture) == null ? void 0 : _a.call(el2, e.pointerId);
        listener(toPayload(e, "pointerdown"));
      };
      const onMove = (e) => {
        if (!dragging) {
          listener(toPayload(e, "pointermove"));
          return;
        }
        listener(toPayload(e, "pointermove"));
      };
      const onUp = (e) => {
        var _a;
        if (!dragging) return;
        dragging = false;
        (_a = el2.releasePointerCapture) == null ? void 0 : _a.call(el2, e.pointerId);
        listener(toPayload(e, "pointerup"));
      };
      const onWheel = (e) => {
        e.preventDefault();
        const rect = el2.getBoundingClientRect();
        listener({
          type: "pointermove",
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          button: 0,
          raw: e
        });
      };
      el2.addEventListener("pointerdown", onDown);
      el2.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      el2.addEventListener("wheel", onWheel, { passive: false });
      return () => {
        el2.removeEventListener("pointerdown", onDown);
        el2.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        el2.removeEventListener("wheel", onWheel);
      };
    }
    addKeyListener(listener) {
      if (typeof window === "undefined") return () => {
      };
      const down = (e) => listener("down", e.code);
      const up = (e) => listener("up", e.code);
      window.addEventListener("keydown", down);
      window.addEventListener("keyup", up);
      return () => {
        window.removeEventListener("keydown", down);
        window.removeEventListener("keyup", up);
      };
    }
    onVisibilityChange(listener) {
      const off = super.onVisibilityChange(listener);
      if (typeof document === "undefined") return off;
      const handler = () => this._emitVisibility(document.visibilityState === "visible");
      document.addEventListener("visibilitychange", handler);
      return () => {
        off();
        document.removeEventListener("visibilitychange", handler);
      };
    }
    async loadText(url) {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`[Nova3D] \u8D44\u6E90\u52A0\u8F7D\u5931\u8D25 (${res.status}): ${url}`);
      }
      return res.text();
    }
    async loadArrayBuffer(url) {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`[Nova3D] \u8D44\u6E90\u52A0\u8F7D\u5931\u8D25 (${res.status}): ${url}`);
      }
      return res.arrayBuffer();
    }
    loadImage(url) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`[Nova3D] \u56FE\u7247\u52A0\u8F7D\u5931\u8D25: ${url}`));
        img.src = url;
      });
    }
  };
  var WeappPlatform = class extends BasePlatform {
    constructor(wxApi) {
      super();
      this.kind = "weapp";
      this._canvasCache = null;
      this._rafId = 0;
      this._canvasId = "gameCanvas";
      this._wx = wxApi != null ? wxApi : typeof wx !== "undefined" ? wx : void 0;
      if (!this._wx) {
        throw new Error("[Nova3D] \u672A\u68C0\u6D4B\u5230 wx \u5168\u5C40\u5BF9\u8C61\uFF0C\u65E0\u6CD5\u521D\u59CB\u5316\u5FAE\u4FE1\u5C0F\u7A0B\u5E8F\u5E73\u53F0");
      }
      this._bindLifecycle();
    }
    get userAgent() {
      var _a, _b, _c, _d, _e, _f;
      const info = (_c = (_b = (_a = this._wx).getSystemInfoSync) == null ? void 0 : _b.call(_a)) != null ? _c : {};
      return `weapp ${(_d = info.platform) != null ? _d : ""} ${(_e = info.system) != null ? _e : ""} SDK ${(_f = info.SDKVersion) != null ? _f : ""}`;
    }
    _bindLifecycle() {
      if (typeof this._wx.onHide === "function") {
        this._wx.onHide(() => this._emitVisibility(false));
      }
      if (typeof this._wx.onShow === "function") {
        this._wx.onShow(() => this._emitVisibility(true));
      }
    }
    getCanvas(options = {}) {
      var _a, _b, _c;
      if (this._canvasCache) return this._canvasCache;
      const canvasId = (_a = options.canvasId) != null ? _a : "gameCanvas";
      const width = (_b = options.width) != null ? _b : this.getScreen().width;
      const height = (_c = options.height) != null ? _c : this.getScreen().height;
      const node = this._wx.createSelectorQuery ? null : null;
      const canvas = {
        native: node,
        width,
        height,
        setStyleSize(cssWidth, cssHeight) {
          canvas.width = Math.floor(cssWidth);
          canvas.height = Math.floor(cssHeight);
        }
      };
      this._canvasCache = canvas;
      this._canvasId = canvasId;
      return canvas;
    }
    async resolveCanvas() {
      const canvas = this.getCanvas({ canvasId: this._canvasId });
      if (canvas.native) return canvas;
      const node = await new Promise((resolve, reject) => {
        this._wx.createSelectorQuery().select(`#${this._canvasId}`).fields({ node: true, size: true }).exec((res) => {
          const first = res == null ? void 0 : res[0];
          if (!first || !first.node) {
            reject(new Error(`[Nova3D] \u627E\u4E0D\u5230 canvas \u8282\u70B9 #${this._canvasId}`));
            return;
          }
          resolve(first);
        });
      });
      const screen = this.getScreen();
      const dpr = screen.pixelRatio;
      node.node.width = Math.floor(node.width * dpr);
      node.node.height = Math.floor(node.height * dpr);
      canvas.native = node.node;
      canvas.width = node.node.width;
      canvas.height = node.node.height;
      return canvas;
    }
    getScreen() {
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
      const info = (_c = (_b = (_a = this._wx).getSystemInfoSync) == null ? void 0 : _b.call(_a)) != null ? _c : {};
      const width = (_e = (_d = info.windowWidth) != null ? _d : info.screenWidth) != null ? _e : 375;
      const height = (_g = (_f = info.windowHeight) != null ? _f : info.screenHeight) != null ? _g : 667;
      const pixelRatio = (_h = info.pixelRatio) != null ? _h : 1;
      let safeArea;
      if (info.safeArea) {
        safeArea = {
          top: (_i = info.safeArea.top) != null ? _i : 0,
          bottom: height - ((_j = info.safeArea.bottom) != null ? _j : height),
          left: (_k = info.safeArea.left) != null ? _k : 0,
          right: width - ((_l = info.safeArea.right) != null ? _l : width)
        };
      }
      return { width, height, pixelRatio, safeArea };
    }
    requestAnimationFrame(cb) {
      var _a;
      const native = (_a = this._canvasCache) == null ? void 0 : _a.native;
      if (native && typeof native.requestAnimationFrame === "function") {
        this._rafId = native.requestAnimationFrame(cb);
        return this._rafId;
      }
      this._rafId = setTimeout(() => cb(this.now()), 16);
      return this._rafId;
    }
    cancelAnimationFrame(handle) {
      var _a;
      const native = (_a = this._canvasCache) == null ? void 0 : _a.native;
      if (native && typeof native.cancelAnimationFrame === "function") {
        native.cancelAnimationFrame(handle);
        return;
      }
      clearTimeout(handle);
    }
    addTouchListener(canvas, listener) {
      const native = canvas.native;
      if (!native || typeof native.addEventListener !== "function") {
        return () => {
        };
      }
      const normalize = (e, type) => {
        const map = (list) => (list != null ? list : []).map((t, i) => {
          var _a, _b, _c;
          return {
            id: (_a = t.identifier) != null ? _a : i,
            x: (_b = t.x) != null ? _b : 0,
            y: (_c = t.y) != null ? _c : 0
          };
        });
        return {
          type,
          touches: map(e.touches),
          changedTouches: map(e.changedTouches),
          raw: e
        };
      };
      const handlers = [
        ["touchstart", (e) => listener(normalize(e, "touchstart"))],
        ["touchmove", (e) => listener(normalize(e, "touchmove"))],
        ["touchend", (e) => listener(normalize(e, "touchend"))],
        ["touchcancel", (e) => listener(normalize(e, "touchcancel"))]
      ];
      for (const [name, fn] of handlers) native.addEventListener(name, fn);
      return () => {
        for (const [name, fn] of handlers) native.removeEventListener(name, fn);
      };
    }
    addPointerListener(_canvas, _listener) {
      return () => {
      };
    }
    async loadText(url) {
      if (this._isLocal(url)) {
        return this._readLocalFile(url, "utf8");
      }
      return new Promise((resolve, reject) => {
        this._wx.request({
          url,
          method: "GET",
          responseType: "text",
          success: (res) => {
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data);
            else reject(new Error(`[Nova3D] \u8BF7\u6C42\u5931\u8D25 (${res.statusCode}): ${url}`));
          },
          fail: (err) => reject(new Error(`[Nova3D] \u8BF7\u6C42\u5931\u8D25: ${url} ${JSON.stringify(err)}`))
        });
      });
    }
    async loadArrayBuffer(url) {
      if (this._isLocal(url)) {
        return this._readLocalFile(url, "binary");
      }
      return new Promise((resolve, reject) => {
        this._wx.request({
          url,
          method: "GET",
          responseType: "arraybuffer",
          success: (res) => {
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data);
            else reject(new Error(`[Nova3D] \u8BF7\u6C42\u5931\u8D25 (${res.statusCode}): ${url}`));
          },
          fail: (err) => reject(new Error(`[Nova3D] \u8BF7\u6C42\u5931\u8D25: ${url} ${JSON.stringify(err)}`))
        });
      });
    }
    loadImage(url) {
      var _a;
      const native = (_a = this._canvasCache) == null ? void 0 : _a.native;
      if (!native || typeof native.createImage !== "function") {
        return Promise.reject(new Error("[Nova3D] \u5F53\u524D canvas \u4E0D\u652F\u6301 createImage"));
      }
      return new Promise((resolve, reject) => {
        const img = native.createImage();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`[Nova3D] \u56FE\u7247\u52A0\u8F7D\u5931\u8D25: ${url}`));
        img.src = url;
      });
    }
    _isLocal(url) {
      return url.startsWith("/") || url.startsWith("./") || url.startsWith("../") || url.startsWith("assets/");
    }
    _readLocalFile(url, encoding) {
      return new Promise((resolve, reject) => {
        var _a, _b;
        const fs = (_b = (_a = this._wx).getFileSystemManager) == null ? void 0 : _b.call(_a);
        if (!fs) {
          reject(new Error("[Nova3D] \u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u6587\u4EF6\u7CFB\u7EDF\u8BFB\u53D6"));
          return;
        }
        const path = url.replace(/^\.\//, "");
        fs.readFile({
          filePath: path,
          encoding: encoding === "utf8" ? "utf8" : void 0,
          success: (res) => resolve(res.data),
          fail: (err) => reject(new Error(`[Nova3D] \u8BFB\u53D6\u672C\u5730\u6587\u4EF6\u5931\u8D25: ${path} ${JSON.stringify(err)}`))
        });
      });
    }
    log(...args) {
      console.log("[Nova3D]", ...args);
    }
  };
  var MiniGamePlatform = class extends BasePlatform {
    constructor(wxApi) {
      super();
      this.kind = "minigame";
      this._canvasCache = null;
      this._rafFallback = false;
      this._wx = wxApi != null ? wxApi : typeof wx !== "undefined" ? wx : void 0;
      if (!this._wx) {
        throw new Error("[Nova3D] \u672A\u68C0\u6D4B\u5230 wx \u5168\u5C40\u5BF9\u8C61\uFF0C\u65E0\u6CD5\u521D\u59CB\u5316\u5FAE\u4FE1\u5C0F\u6E38\u620F\u5E73\u53F0");
      }
      if (typeof this._wx.createCanvas !== "function") {
        throw new Error("[Nova3D] \u5F53\u524D wx \u73AF\u5883\u4E0D\u63D0\u4F9B createCanvas\uFF0C\u8BF7\u786E\u8BA4\u8FD0\u884C\u5728\u5C0F\u6E38\u620F\u800C\u975E\u5C0F\u7A0B\u5E8F\u9875\u9762");
      }
      this._bindLifecycle();
    }
    get userAgent() {
      var _a, _b, _c, _d, _e, _f;
      const info = (_c = (_b = (_a = this._wx).getSystemInfoSync) == null ? void 0 : _b.call(_a)) != null ? _c : {};
      return `minigame ${(_d = info.platform) != null ? _d : ""} ${(_e = info.system) != null ? _e : ""} SDK ${(_f = info.SDKVersion) != null ? _f : ""}`;
    }
    _bindLifecycle() {
      if (typeof this._wx.onHide === "function") {
        this._wx.onHide(() => this._emitVisibility(false));
      }
      if (typeof this._wx.onShow === "function") {
        this._wx.onShow(() => this._emitVisibility(true));
      }
    }
    getCanvas(_options = {}) {
      if (this._canvasCache) return this._canvasCache;
      const native = this._wx.createCanvas();
      if (!native) {
        throw new Error("[Nova3D] wx.createCanvas() \u672A\u8FD4\u56DE\u753B\u5E03\u5BF9\u8C61");
      }
      const screen = this.getScreen();
      if (native.width === void 0 || native.width === 0) native.width = screen.width;
      if (native.height === void 0 || native.height === 0) native.height = screen.height;
      const canvas = {
        native,
        get width() {
          return native.width;
        },
        set width(v) {
          native.width = v;
        },
        get height() {
          return native.height;
        },
        set height(v) {
          native.height = v;
        },
        setStyleSize(cssWidth, cssHeight) {
          native.width = Math.floor(cssWidth);
          native.height = Math.floor(cssHeight);
        }
      };
      this._canvasCache = canvas;
      return canvas;
    }
    getScreen() {
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
      const info = (_c = (_b = (_a = this._wx).getSystemInfoSync) == null ? void 0 : _b.call(_a)) != null ? _c : {};
      const width = (_e = (_d = info.windowWidth) != null ? _d : info.screenWidth) != null ? _e : 375;
      const height = (_g = (_f = info.windowHeight) != null ? _f : info.screenHeight) != null ? _g : 667;
      const pixelRatio = (_h = info.pixelRatio) != null ? _h : 1;
      let safeArea;
      if (info.safeArea) {
        safeArea = {
          top: (_i = info.safeArea.top) != null ? _i : 0,
          bottom: height - ((_j = info.safeArea.bottom) != null ? _j : height),
          left: (_k = info.safeArea.left) != null ? _k : 0,
          right: width - ((_l = info.safeArea.right) != null ? _l : width)
        };
      }
      return { width, height, pixelRatio, safeArea };
    }
    requestAnimationFrame(cb) {
      const g = typeof globalThis !== "undefined" ? globalThis : {};
      if (typeof g.requestAnimationFrame === "function") {
        this._rafFallback = false;
        return g.requestAnimationFrame(cb);
      }
      this._rafFallback = true;
      return setTimeout(() => cb(this.now()), 16);
    }
    cancelAnimationFrame(handle) {
      if (this._rafFallback) {
        clearTimeout(handle);
        return;
      }
      const g = typeof globalThis !== "undefined" ? globalThis : {};
      if (typeof g.cancelAnimationFrame === "function") {
        g.cancelAnimationFrame(handle);
      } else {
        clearTimeout(handle);
      }
    }
    addTouchListener(_canvas, listener) {
      const normalize = (e, type) => {
        const map = (list) => (list != null ? list : []).map((t, i) => {
          var _a, _b, _c, _d, _e, _f;
          return {
            id: (_b = (_a = t.identifier) != null ? _a : t.id) != null ? _b : i,
            x: (_d = (_c = t.clientX) != null ? _c : t.x) != null ? _d : 0,
            y: (_f = (_e = t.clientY) != null ? _e : t.y) != null ? _f : 0
          };
        });
        return {
          type,
          touches: map(e.touches),
          changedTouches: map(e.changedTouches),
          raw: e
        };
      };
      const handlers = [
        ["onTouchStart", "offTouchStart", (e) => listener(normalize(e, "touchstart"))],
        ["onTouchMove", "offTouchMove", (e) => listener(normalize(e, "touchmove"))],
        ["onTouchEnd", "offTouchEnd", (e) => listener(normalize(e, "touchend"))],
        ["onTouchCancel", "offTouchCancel", (e) => listener(normalize(e, "touchcancel"))]
      ];
      const bound = [];
      for (const [onName, , fn] of handlers) {
        if (typeof this._wx[onName] === "function") {
          this._wx[onName](fn);
          bound.push([onName, fn]);
        }
      }
      return () => {
        for (const [onName, fn] of bound) {
          const offName = `off${onName.slice(2)}`;
          if (typeof this._wx[offName] === "function") this._wx[offName](fn);
        }
      };
    }
    addPointerListener(_canvas, _listener) {
      return () => {
      };
    }
    async loadText(url) {
      if (this._isLocal(url)) {
        return this._readLocalFile(url, "utf8");
      }
      return new Promise((resolve, reject) => {
        this._wx.request({
          url,
          method: "GET",
          responseType: "text",
          success: (res) => {
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data);
            else reject(new Error(`[Nova3D] \u8BF7\u6C42\u5931\u8D25 (${res.statusCode}): ${url}`));
          },
          fail: (err) => reject(new Error(`[Nova3D] \u8BF7\u6C42\u5931\u8D25: ${url} ${JSON.stringify(err)}`))
        });
      });
    }
    async loadArrayBuffer(url) {
      if (this._isLocal(url)) {
        return this._readLocalFile(url, "binary");
      }
      return new Promise((resolve, reject) => {
        this._wx.request({
          url,
          method: "GET",
          responseType: "arraybuffer",
          success: (res) => {
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data);
            else reject(new Error(`[Nova3D] \u8BF7\u6C42\u5931\u8D25 (${res.statusCode}): ${url}`));
          },
          fail: (err) => reject(new Error(`[Nova3D] \u8BF7\u6C42\u5931\u8D25: ${url} ${JSON.stringify(err)}`))
        });
      });
    }
    loadImage(url) {
      var _a;
      const native = (_a = this._canvasCache) == null ? void 0 : _a.native;
      if (native && typeof native.createImage === "function") {
        return new Promise((resolve, reject) => {
          const img = native.createImage();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`[Nova3D] \u56FE\u7247\u52A0\u8F7D\u5931\u8D25: ${url}`));
          img.src = url;
        });
      }
      if (typeof this._wx.createImage === "function") {
        return new Promise((resolve, reject) => {
          const img = this._wx.createImage();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`[Nova3D] \u56FE\u7247\u52A0\u8F7D\u5931\u8D25: ${url}`));
          img.src = url;
        });
      }
      return Promise.reject(new Error("[Nova3D] \u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301 createImage"));
    }
    _isLocal(url) {
      return url.startsWith("/") || url.startsWith("./") || url.startsWith("../") || url.startsWith("assets/");
    }
    _readLocalFile(url, encoding) {
      return new Promise((resolve, reject) => {
        var _a, _b;
        const fs = (_b = (_a = this._wx).getFileSystemManager) == null ? void 0 : _b.call(_a);
        if (!fs) {
          reject(new Error("[Nova3D] \u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u6587\u4EF6\u7CFB\u7EDF\u8BFB\u53D6"));
          return;
        }
        const path = url.replace(/^\.\//, "");
        fs.readFile({
          filePath: path,
          encoding: encoding === "utf8" ? "utf8" : void 0,
          success: (res) => resolve(res.data),
          fail: (err) => reject(new Error(`[Nova3D] \u8BFB\u53D6\u672C\u5730\u6587\u4EF6\u5931\u8D25: ${path} ${JSON.stringify(err)}`))
        });
      });
    }
    log(...args) {
      console.log("[Nova3D]", ...args);
    }
  };
  function detectPlatformKind() {
    var _a, _b, _c, _d, _e;
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    const hasMiniProgramPage = typeof g.Page !== "undefined" || typeof g.App !== "undefined";
    if (typeof g.wx !== "undefined" && typeof ((_a = g.wx) == null ? void 0 : _a.createCanvas) === "function" && typeof document === "undefined" && !hasMiniProgramPage) {
      return "minigame";
    }
    if (typeof g.wx !== "undefined" && ((_b = g.wx) == null ? void 0 : _b.getSystemInfoSync)) return "weapp";
    if (typeof g.tt !== "undefined" && ((_c = g.tt) == null ? void 0 : _c.getSystemInfoSync)) return "tt";
    if (typeof g.my !== "undefined" && ((_d = g.my) == null ? void 0 : _d.getSystemInfoSync)) return "alipay";
    if (typeof document !== "undefined" && typeof document.createElement === "function") return "web";
    if (typeof process !== "undefined" && ((_e = process.versions) == null ? void 0 : _e.node)) return "node";
    return "unknown";
  }
  function createPlatform(options = {}) {
    var _a, _b, _c;
    const kind = (_a = options.force) != null ? _a : detectPlatformKind();
    switch (kind) {
      case "weapp": {
        const wxApi = (_b = options.wxApi) != null ? _b : typeof globalThis !== "undefined" ? globalThis.wx : void 0;
        const platform = new WeappPlatform(wxApi);
        if (options.canvasId) {
          platform._canvasId = options.canvasId;
        }
        return platform;
      }
      case "minigame": {
        const wxApi = (_c = options.wxApi) != null ? _c : typeof globalThis !== "undefined" ? globalThis.wx : void 0;
        return new MiniGamePlatform(wxApi);
      }
      case "web":
        return new WebPlatform();
      default:
        return new WebPlatform();
    }
  }
  var UNMASKED_VENDOR_WEBGL = 37445;
  var UNMASKED_RENDERER_WEBGL = 37446;
  var SOFTWARE_PATTERNS2 = [
    /swiftshader/i,
    /llvmpipe/i,
    /softpipe/i,
    /software\s*rasterizer/i,
    /mesa\s*offscreen/i,
    /microsoft\s*basic\s*render/i,
    /google\s*swiftshader/i
  ];
  function asString(value, fallback) {
    if (typeof value !== "string") return fallback;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  function detectGPUInfo(gl) {
    let vendor = asString(gl.getParameter(gl.VENDOR), "unknown");
    let renderer = asString(gl.getParameter(gl.RENDERER), "unknown");
    let unmasked = false;
    try {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      if (ext) {
        const realVendor = asString(
          gl.getParameter(UNMASKED_VENDOR_WEBGL),
          vendor
        );
        const realRenderer = asString(
          gl.getParameter(UNMASKED_RENDERER_WEBGL),
          renderer
        );
        if (realRenderer !== renderer || realVendor !== vendor) {
          vendor = realVendor;
          renderer = realRenderer;
          unmasked = true;
        }
      }
    } catch (e) {
    }
    const label = `${vendor} ${renderer}`;
    const software = SOFTWARE_PATTERNS2.some((pattern) => pattern.test(label));
    const kind = software ? "software" : classifyGPU(renderer, vendor);
    return { vendor, renderer, unmasked, software, kind };
  }
  var ATTRIB_TYPE = {
    float32: { glType: 5126, bytes: 4 },
    uint16: { glType: 5123, bytes: 2 },
    uint32: { glType: 5125, bytes: 4 },
    uint8: { glType: 5121, bytes: 1 },
    int16: { glType: 5122, bytes: 2 },
    int8: { glType: 5120, bytes: 1 }
  };
  function typedArrayToGLType(data) {
    if (data instanceof Float32Array) return ATTRIB_TYPE.float32;
    if (data instanceof Uint16Array) return ATTRIB_TYPE.uint16;
    if (data instanceof Uint32Array) return ATTRIB_TYPE.uint32;
    if (data instanceof Uint8Array || data instanceof Uint8ClampedArray) return ATTRIB_TYPE.uint8;
    if (data instanceof Int16Array) return ATTRIB_TYPE.int16;
    if (data instanceof Int8Array) return ATTRIB_TYPE.int8;
    return ATTRIB_TYPE.float32;
  }
  var ATTRIBUTE_SLOTS = {
    position: 0,
    normal: 1,
    uv: 2,
    uv1: 3,
    color: 4,
    tangent: 5
  };
  var ShaderProgram = class {
    constructor(gl, vertexSource, fragmentSource, defines = []) {
      this._uniforms =                 new Map();
      this._attributes =                 new Map();
      this.errorLog = null;
      var _a;
      this._gl = gl;
      const prefix = defines.length > 0 ? defines.map((d) => `#define ${d}
`).join("") : "";
      const vs = this._compile(gl.VERTEX_SHADER, prefix + vertexSource);
      const fs = this._compile(gl.FRAGMENT_SHADER, prefix + fragmentSource);
      if (!vs || !fs) {
        this.errorLog = "shader \u7F16\u8BD1\u5931\u8D25";
        this.program = gl.createProgram();
        return;
      }
      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      for (const [name, slot] of Object.entries(ATTRIBUTE_SLOTS)) {
        gl.bindAttribLocation(program, slot, `a${name.charAt(0).toUpperCase()}${name.slice(1)}`);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        this.errorLog = (_a = gl.getProgramInfoLog(program)) != null ? _a : "\u94FE\u63A5\u5931\u8D25";
        gl.deleteProgram(program);
        this.program = gl.createProgram();
      } else {
        this.program = program;
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      this._cacheLocations();
    }
    _compile(type, source) {
      const gl = this._gl;
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader);
        const typeName = type === gl.VERTEX_SHADER ? "\u9876\u70B9" : "\u7247\u5143";
        console.error(`[Nova3D] ${typeName}\u7740\u8272\u5668\u7F16\u8BD1\u5931\u8D25:
${log}`);
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }
    _cacheLocations() {
      const gl = this._gl;
      const uniformCount = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < uniformCount; i++) {
        const info = gl.getActiveUniform(this.program, i);
        if (!info) continue;
        const name = info.name.replace(/\[0\]$/, "");
        this._uniforms.set(name, gl.getUniformLocation(this.program, info.name));
      }
      const attrCount = gl.getProgramParameter(this.program, gl.ACTIVE_ATTRIBUTES);
      for (let i = 0; i < attrCount; i++) {
        const info = gl.getActiveAttrib(this.program, i);
        if (!info) continue;
        this._attributes.set(info.name, gl.getAttribLocation(this.program, info.name));
      }
    }
    getUniformLocation(name) {
      var _a;
      if (this._uniforms.has(name)) return (_a = this._uniforms.get(name)) != null ? _a : null;
      return null;
    }
    getAttributeLocation(name) {
      var _a;
      return (_a = this._attributes.get(name)) != null ? _a : -1;
    }
    hasUniform(name) {
      return this._uniforms.has(name) && this._uniforms.get(name) !== null;
    }
    use() {
      this._gl.useProgram(this.program);
    }
    dispose() {
      this._gl.deleteProgram(this.program);
      this._uniforms.clear();
      this._attributes.clear();
    }
  };
  var GPUGeometry = class {
    constructor(gl, geometry, isWebGL2, vaoExt) {
      this._vao = null;
      this._indexBuffer = null;
      this._indexCount = 0;
      this._indexType = 0;
      this._uploadedVersion = -1;
      this._attributes = [];
      this._disposed = false;
      this._gl = gl;
      this.geometry = geometry;
      this._vaoExt = vaoExt;
      this._gl2 = isWebGL2 ? gl : null;
    }
    get disposed() {
      return this._disposed;
    }
    get indexCount() {
      return this._indexCount;
    }
    get indexType() {
      return this._indexType;
    }
    ensureUploaded() {
      if (this._uploadedVersion === this.geometry.version) return;
      this._upload();
      this._uploadedVersion = this.geometry.version;
    }
    _upload() {
      var _a, _b, _c, _d;
      const gl = this._gl;
      const data = this.geometry.data;
      if (this._gl2) this._gl2.bindVertexArray(null);
      else (_a = this._vaoExt) == null ? void 0 : _a.bindVertexArrayOES(null);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
      this._releaseBuffers();
      this._attributes = [];
      for (const key of Object.keys(data.attributes)) {
        const attr2 = data.attributes[key];
        if (!attr2 || !attr2.data) continue;
        const buffer = gl.createBuffer();
        if (!buffer) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, attr2.data, gl.STATIC_DRAW);
        const { glType } = typedArrayToGLType(attr2.data);
        this._attributes.push({
          name: key,
          buffer,
          size: attr2.size,
          glType,
          normalized: (_b = attr2.normalized) != null ? _b : false,
          stride: (_c = attr2.stride) != null ? _c : 0,
          offset: (_d = attr2.offset) != null ? _d : 0
        });
      }
      if (data.indices) {
        const ibo = gl.createBuffer();
        if (ibo) {
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
          this._indexBuffer = ibo;
          this._indexCount = data.indices.length;
          this._indexType = data.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
        }
      } else {
        this._indexBuffer = null;
        this._indexCount = this.geometry.vertexCount;
        this._indexType = 0;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
      this._rebuildVAO();
    }
    _rebuildVAO() {
      var _a, _b, _c, _d;
      const gl = this._gl;
      if (this._gl2) this._gl2.bindVertexArray(null);
      else (_a = this._vaoExt) == null ? void 0 : _a.bindVertexArrayOES(null);
      if (this._vao) {
        if (this._gl2) this._gl2.deleteVertexArray(this._vao);
        else (_b = this._vaoExt) == null ? void 0 : _b.deleteVertexArrayOES(this._vao);
        this._vao = null;
      }
      const vao = this._gl2 ? this._gl2.createVertexArray() : (_c = this._vaoExt) == null ? void 0 : _c.createVertexArrayOES();
      if (!vao) return;
      this._vao = vao;
      if (this._gl2) this._gl2.bindVertexArray(vao);
      else this._vaoExt.bindVertexArrayOES(vao);
      for (const a of this._attributes) {
        gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer);
        const slot = ATTRIBUTE_SLOTS[a.name];
        if (slot === void 0) continue;
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, a.size, a.glType, a.normalized, a.stride, a.offset);
      }
      if (this._indexBuffer) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._indexBuffer);
      }
      if (this._gl2) this._gl2.bindVertexArray(null);
      else (_d = this._vaoExt) == null ? void 0 : _d.bindVertexArrayOES(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }
    bind() {
      if (!this._vao) return false;
      if (this._gl2) this._gl2.bindVertexArray(this._vao);
      else this._vaoExt.bindVertexArrayOES(this._vao);
      return true;
    }
    unbind() {
      var _a;
      if (this._gl2) this._gl2.bindVertexArray(null);
      else (_a = this._vaoExt) == null ? void 0 : _a.bindVertexArrayOES(null);
    }
    bindAttributesFallback(program) {
      const gl = this._gl;
      for (const a of this._attributes) {
        const loc = program.getAttributeLocation(`a${a.name.charAt(0).toUpperCase()}${a.name.slice(1)}`);
        if (loc < 0) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, a.size, a.glType, a.normalized, a.stride, a.offset);
      }
      if (this._indexBuffer) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._indexBuffer);
      }
    }
    _releaseBuffers() {
      const gl = this._gl;
      for (const a of this._attributes) {
        gl.deleteBuffer(a.buffer);
      }
      this._attributes = [];
      if (this._indexBuffer) {
        gl.deleteBuffer(this._indexBuffer);
        this._indexBuffer = null;
      }
    }
    dispose() {
      var _a;
      if (this._disposed) return;
      this._releaseBuffers();
      if (this._vao) {
        if (this._gl2) this._gl2.deleteVertexArray(this._vao);
        else (_a = this._vaoExt) == null ? void 0 : _a.deleteVertexArrayOES(this._vao);
        this._vao = null;
      }
      this._disposed = true;
    }
  };
  var VERT_STANDARD = `
precision highp float;

// \u5C5E\u6027 location \u7531 ShaderProgram \u5728\u94FE\u63A5\u524D\u901A\u8FC7 bindAttribLocation \u56FA\u5B9A\uFF0C
// \u4E0E ATTRIBUTE_SLOTS \u7EA6\u5B9A\u4E00\u81F4\uFF08GLSL ES 1.00 \u4E0D\u652F\u6301 layout \u9650\u5B9A\u7B26\uFF09\u3002
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aUv;
#ifdef USE_VERTEX_COLOR
attribute vec3 aColor;
#endif
#ifdef USE_NORMAL_MAP
attribute vec4 aTangent;
#endif

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform mat3 uNormalMatrix;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
#ifdef USE_VERTEX_COLOR
varying vec3 vColor;
#endif
#ifdef USE_NORMAL_MAP
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

void main() {
  vec4 worldPos = uModel * vec4(aPosition, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(uNormalMatrix * aNormal);
  vUv = aUv;
#ifdef USE_VERTEX_COLOR
  vColor = aColor;
#endif
#ifdef USE_NORMAL_MAP
  vTangent = normalize(uNormalMatrix * aTangent.xyz);
  vBitangent = normalize(cross(vNormal, vTangent) * aTangent.w);
#endif
  gl_Position = uViewProjection * worldPos;
}
`;
  var FRAG_STANDARD = `
precision highp float;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
#ifdef USE_VERTEX_COLOR
varying vec3 vColor;
#endif
#ifdef USE_NORMAL_MAP
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

uniform sampler2D uBaseColorTexture;
uniform sampler2D uNormalTexture;
uniform sampler2D uMetallicRoughnessTexture;
uniform sampler2D uEmissiveTexture;
uniform vec4 uBaseColorTextureTransform;
uniform float uBaseColorTextureRotation;

uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uMetallic;
uniform float uRoughness;
uniform float uOpacity;

uniform vec3 uCameraPos;

// \u5149\u7167\uFF1A\u56FA\u5B9A\u4E0A\u9650\uFF0C\u672A\u4F7F\u7528\u7684\u69FD\u4F4D\u5F3A\u5EA6\u4E3A 0
uniform vec4 uLightColor[4];      // rgb = \u989C\u8272, a = \u5F3A\u5EA6
uniform vec4 uLightDirPos[4];     // xyz = \u65B9\u5411\u6216\u4F4D\u7F6E, w = \u7C7B\u578B(0=dir,1=point)
uniform vec4 uLightParams[4];     // x = range, y = decay
uniform vec4 uAmbient;            // rgb = \u73AF\u5883\u5149\u989C\u8272, a = \u5F3A\u5EA6

// \u73AF\u5883\u4E0E\u8272\u8C03\u6620\u5C04\uFF08\u7531\u6E32\u67D3\u5668\u9010\u5E27\u4E0A\u4F20\uFF0C\u652F\u6301\u9762\u677F\u5B9E\u65F6\u8C03\u8282\uFF09
uniform float uExposure;          // \u66DD\u5149\u500D\u6570\uFF08\u7EBF\u6027\u7A7A\u95F4\uFF0C\u6620\u5C04\u524D\uFF09
uniform float uEnvIntensity;      // \u73AF\u5883\u53CD\u5C04\u5F3A\u5EA6
uniform vec3 uEnvSkyColor;        // \u73AF\u5883\u5929\u7A7A\u8272\uFF08\u7EBF\u6027\uFF09
uniform vec3 uEnvGroundColor;     // \u73AF\u5883\u5730\u9762\u8272\uFF08\u7EBF\u6027\uFF09

#ifdef USE_SHADOWS
// \u7EA7\u8054\u9634\u5F71\u8D34\u56FE\uFF1A\u4E24\u5F20 RGBA \u6253\u5305\u6DF1\u5EA6\u56FE\uFF08\u517C\u5BB9 WebGL1/2\uFF09\uFF0C\u9010\u5E27\u4E0A\u4F20\u5149\u7A7A\u95F4\u77E9\u9635
uniform sampler2D uShadowMap0;
uniform sampler2D uShadowMap1;
uniform mat4 uShadowMat0;
uniform mat4 uShadowMat1;
uniform vec4 uShadowParams;       // x = \u57FA\u7840\u6DF1\u5EA6\u504F\u79FB, y = \u9634\u5F71\u5F3A\u5EA6, z = PCF \u6B65\u957F(\u7EB9\u7D20)
uniform float uShadowLightIndex;  // \u6295\u5F71\u5E73\u884C\u5149\u7684\u706F\u5149\u7D22\u5F15\uFF08-1 = \u65E0\uFF1B\u5176\u4F59\u5149\u4F5C\u8865\u5149\u4E0D\u53D7\u9634\u5F71\u5F71\u54CD\uFF09
#endif
#ifdef USE_SSAO
// \u5C4F\u5E55\u7A7A\u95F4\u73AF\u5883\u5149\u906E\u853D\uFF1A\u534A\u5206\u8FA8\u7387 AO \u7F13\u51B2\uFF0C\u6309\u5C4F\u5E55\u5750\u6807\u91C7\u6837
uniform sampler2D uAOTexture;
uniform vec4 uAOParams;           // x = \u5C4F\u5E55\u5BBD, y = \u5C4F\u5E55\u9AD8, z = \u906E\u853D\u5F3A\u5EA6
#endif

// \u5E73\u9762\u53CD\u5C04\uFF1A\u6E32\u67D3\u5668\u79BB\u5C4F\u6E32\u67D3\u300C\u955C\u50CF\u76F8\u673A\u89C6\u56FE\u300D\u540E\uFF0Creflection > 0 \u7684\u8868\u9762\u6309\u5C4F\u5E55\u5750\u6807\u91C7\u6837
uniform sampler2D uReflectionMap;
uniform vec4 uReflectionParams;   // x = \u5C4F\u5E55\u5BBD, y = \u5C4F\u5E55\u9AD8, z = \u672C\u6750\u8D28\u53CD\u5C04\u5F3A\u5EA6
// \u53CD\u5C04 pass \u88C1\u526A\uFF1A\u4E22\u5F03\u53CD\u5C04\u9762\u4E0B\u65B9\u7684\u7247\u5143\uFF0C\u907F\u514D\u955C\u50CF\u91CC\u518D\u51FA\u73B0\u4E00\u5C42\u5730\u677F
uniform float uClipEnabled;
uniform vec4 uClipPlane;          // xyz = \u5E73\u9762\u6CD5\u7EBF(\u5355\u4F4D), w = -dot(N, P)

uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;

uniform float uAlphaCutoff;

const float PI = 3.14159265359;

vec2 transformUv(vec2 uv) {
  float c = cos(uBaseColorTextureRotation);
  float s = sin(uBaseColorTextureRotation);
  vec2 scaled = uv * uBaseColorTextureTransform.xy + uBaseColorTextureTransform.zw;
  return vec2(c * scaled.x - s * scaled.y, s * scaled.x + c * scaled.y);
}

#ifdef USE_NORMAL_MAP
vec3 perturbNormal(vec3 normal, vec2 uv) {
  mat3 tbn = mat3(normalize(vTangent), normalize(vBitangent), normalize(normal));
  return normalize(tbn * (texture2D(uNormalTexture, uv).xyz * 2.0 - 1.0));
}
#endif

/** GGX \u6CD5\u7EBF\u5206\u5E03\uFF1Aroughness \u8D8A\u5C0F\u9AD8\u5149\u8D8A\u9510\u5229 */
float distributionGGX(float NdotH, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 1e-5);
}

/** Smith \u51E0\u4F55\u9879\uFF08Schlick-GGX \u8FD1\u4F3C\uFF09\uFF1A\u540C\u65F6\u8003\u8651\u89C6\u7EBF\u4E0E\u5149\u7EBF\u65B9\u5411\u7684\u906E\u853D */
float geometrySchlickGGX(float NdotX, float roughness) {
  float r = roughness + 1.0;
  float k = (r * r) / 8.0;
  return NdotX / max(NdotX * (1.0 - k) + k, 1e-5);
}

float geometrySmith(float NdotV, float NdotL, float roughness) {
  return geometrySchlickGGX(NdotV, roughness) * geometrySchlickGGX(NdotL, roughness);
}

/** Schlick \u83F2\u6D85\u5C14\uFF1A\u63A0\u5C04\u89D2\u53CD\u5C04\u589E\u5F3A\uFF0C\u91D1\u5C5E\u7528 albedo \u4F5C\u4E3A F0 */
vec3 fresnelSchlick(float VdotH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0);
}

/**
 * \u7A0B\u5E8F\u5316\u73AF\u5883\u91C7\u6837\uFF1A\u7528\u53CD\u5C04\u65B9\u5411\u5728\u5929\u7A7A/\u5730\u9762\u6E10\u53D8\u4E0A\u53D6\u503C\u3002
 * \u7C97\u7CD9\u5EA6\u8D8A\u9AD8\u8D8A\u63A5\u8FD1\u73AF\u5883\u5E73\u5747\u8272\uFF0C\u6A21\u62DF\u9884\u6EE4\u6CE2 mipmap \u7684\u6A21\u7CCA\u6548\u679C\uFF1B
 * \u5E73\u884C\u5149\u65B9\u5411\u53E0\u52A0\u4E00\u5708\u70ED\u6591\uFF0C\u8BA9\u91D1\u5C5E\u8868\u9762\u51FA\u73B0\u53EF\u8BFB\u7684\u5149\u6E90\u5012\u5F71\u3002
 */
vec3 sampleEnvironment(vec3 dir, float roughness) {
  float t = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 color = mix(uEnvGroundColor, uEnvSkyColor, pow(t, 0.8));

  float sharpness = mix(160.0, 3.0, clamp(roughness, 0.0, 1.0));
  for (int i = 0; i < 4; i++) {
    if (uLightColor[i].a <= 0.0) continue;
    if (uLightDirPos[i].w >= 0.5) continue; // \u53EA\u628A\u5E73\u884C\u5149\u5F53\u4F5C\u5929\u7A7A\u4E2D\u7684\u592A\u9633
    float s = max(dot(dir, normalize(uLightDirPos[i].xyz)), 0.0);
    color += uLightColor[i].rgb * uLightColor[i].a * pow(s, sharpness) * 0.3;
  }

  vec3 average = (uEnvSkyColor + uEnvGroundColor) * 0.5;
  return mix(color, average, clamp(roughness * 0.75, 0.0, 0.85));
}

/** ACES filmic \u8FD1\u4F3C\uFF1A\u9AD8\u5149\u6EDA\u964D\u81EA\u7136\uFF0C\u907F\u514D Reinhard \u7684\u7070\u8499\u611F */
vec3 acesFilm(vec3 x) {
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

#ifdef USE_SHADOWS
/** RGBA \u6253\u5305\u6DF1\u5EA6\u89E3\u7801\uFF0832bit \u7CBE\u5EA6\uFF0C\u573A\u666F\u5C3A\u5EA6\u4E0B\u65E0\u6761\u7EB9\uFF09 */
float unpackDepth(vec4 rgba) {
  return dot(rgba, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0));
}

/** 3x3 PCF \u8F6F\u9634\u5F71\u91C7\u6837 */
float sampleShadowMap(sampler2D map, vec3 coords, float bias, float soft) {
  if (coords.z >= 0.999) return 1.0;
  float sum = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 off = vec2(float(x), float(y)) * soft * 0.00048;
      float d = unpackDepth(texture2D(map, coords.xy + off));
      sum += coords.z - bias > d ? 0.0 : 1.0;
    }
  }
  return sum / 9.0;
}

/**
 * \u7EA7\u8054\u9634\u5F71\uFF1A\u5148\u8BD5\u7B2C\u4E00\u7EA7\uFF08\u8FD1\u5904\u9AD8\u7CBE\u5EA6\uFF09\uFF0C\u8D8A\u754C\u518D\u9000\u5230\u7B2C\u4E8C\u7EA7\uFF1B
 * \u5168\u5728\u7EA7\u8054\u4E4B\u5916\u6216\u6CBF\u5149\u8DEF\u5DF2\u8D8A\u8FC7\u6700\u8FDC\u6DF1\u5EA6\u65F6\u89C6\u4E3A\u88AB\u7167\u4EAE\u3002
 */
float calculateShadow(vec3 worldPos, vec3 N, float NdotL) {
  float bias = max(uShadowParams.x * (1.0 - NdotL), uShadowParams.x * 0.4);
  vec4 p0 = uShadowMat0 * vec4(worldPos, 1.0);
  vec3 c0 = p0.xyz / p0.w * 0.5 + 0.5;
  if (c0.x > 0.002 && c0.x < 0.998 && c0.y > 0.002 && c0.y < 0.998 && c0.z < 1.0) {
    return sampleShadowMap(uShadowMap0, c0, bias, uShadowParams.z);
  }
  vec4 p1 = uShadowMat1 * vec4(worldPos, 1.0);
  vec3 c1 = p1.xyz / p1.w * 0.5 + 0.5;
  if (c1.x > 0.0 && c1.x < 1.0 && c1.y > 0.0 && c1.y < 1.0 && c1.z < 1.0) {
    return sampleShadowMap(uShadowMap1, c1, bias, uShadowParams.z * 1.8);
  }
  return 1.0;
}
#endif

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);
  // \u53CD\u5C04 pass\uFF1A\u53EA\u4FDD\u7559\u53CD\u5C04\u9762\u4E0A\u65B9\u7684\u573A\u666F\uFF0C\u955C\u50CF\u89C6\u56FE\u624D\u4E0D\u4F1A\u753B\u51FA\u5730\u677F\u80CC\u9762
  if (uClipEnabled > 0.5 && dot(vec4(vWorldPos, 1.0), uClipPlane) < 0.0) {
    discard;
  }
  vec2 uv = transformUv(vUv);

  // \u53CC\u9762\u6E32\u67D3\u65F6\u7FFB\u8F6C\u80CC\u9762\u6CD5\u7EBF
#ifdef USE_DOUBLE_SIDE
  if (!gl_FrontFacing) {
    N = -N;
  }
#endif

#ifdef USE_NORMAL_MAP
  N = perturbNormal(N, uv);
#endif

  vec4 baseSample = vec4(1.0);
  float opacity = uOpacity;
  float metallic = uMetallic;
  float roughness = uRoughness;
  vec3 emissive = uEmissive;
#ifdef USE_BASE_COLOR_TEXTURE
  baseSample = texture2D(uBaseColorTexture, uv);
#endif
#ifdef USE_METALLIC_ROUGHNESS_TEXTURE
  vec4 mrSample = texture2D(uMetallicRoughnessTexture, uv);
  metallic *= mrSample.b;
  roughness *= mrSample.g;
#endif
#ifdef USE_EMISSIVE_TEXTURE
  emissive *= pow(texture2D(uEmissiveTexture, uv).rgb, vec3(2.2));
#endif

  vec3 albedo = uBaseColor * baseSample.rgb;
#ifdef USE_BASE_COLOR_TEXTURE
  albedo = uBaseColor * pow(baseSample.rgb, vec3(2.2));
#endif
#ifdef USE_VERTEX_COLOR
  albedo *= vColor;
#endif
  opacity *= baseSample.a;

  metallic = clamp(metallic, 0.0, 1.0);
  float rough = clamp(roughness, 0.045, 1.0);
  float NdotV = max(dot(N, V), 1e-3);

  // \u91D1\u5C5E\u5EA6\uFF1A\u975E\u91D1\u5C5E F0 = 0.04\uFF0C\u91D1\u5C5E F0 = albedo
  vec3 F0 = mix(vec3(0.04), albedo, metallic);

  vec3 diffuseSum = vec3(0.0);
  vec3 specularSum = vec3(0.0);

  for (int i = 0; i < 4; i++) {
    vec4 colorIntensity = uLightColor[i];
    if (colorIntensity.a <= 0.0) continue;

    vec4 dirPos = uLightDirPos[i];
    vec3 L;
    float attenuation = 1.0;

    if (dirPos.w < 0.5) {
      // \u5E73\u884C\u5149\uFF1Axyz \u5DF2\u662F\u300C\u6307\u5411\u5149\u6E90\u300D\u7684\u5355\u4F4D\u5411\u91CF
      L = normalize(dirPos.xyz);
    } else {
      // \u70B9\u5149\uFF1Axyz \u662F\u4F4D\u7F6E
      vec3 toLight = dirPos.xyz - vWorldPos;
      float dist = length(toLight);
      L = toLight / max(dist, 0.0001);

      float range = uLightParams[i].x;
      float decay = uLightParams[i].y;
      if (range > 0.0) {
        // \u5E73\u6ED1\u622A\u65AD\uFF0C\u907F\u514D\u8303\u56F4\u8FB9\u754C\u51FA\u73B0\u786C\u8FB9
        float ratio = clamp(1.0 - pow(dist / range, 4.0), 0.0, 1.0);
        attenuation = ratio * ratio / (1.0 + decay * dist * dist);
      } else {
        attenuation = 1.0 / (1.0 + decay * dist * dist);
      }
    }

    float NdotL = max(dot(N, L), 0.0);
    if (NdotL <= 0.0) continue;

    vec3 radiance = colorIntensity.rgb * colorIntensity.a * attenuation;
#ifdef USE_SHADOWS
    // \u53EA\u6709\u4E3B\u5E73\u884C\u5149\u6295\u5C04\u7EA7\u8054\u9634\u5F71\uFF08\u77E9\u9635\u6309\u8BE5\u5149\u65B9\u5411\u62DF\u5408\uFF09\uFF1B\u5176\u4F59\u5E73\u884C\u5149\u4F5C\u8865\u5149\u4E0D\u53D7\u9634\u5F71\u5F71\u54CD
    if (dirPos.w < 0.5 && abs(float(i) - uShadowLightIndex) < 0.5) {
      radiance *= mix(1.0, calculateShadow(vWorldPos, N, NdotL), uShadowParams.y);
    }
#endif
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float VdotH = max(dot(V, H), 0.0);

    // Cook-Torrance \u76F4\u63A5\u5149
    vec3 F = fresnelSchlick(VdotH, F0);
    float D = distributionGGX(NdotH, rough);
    float G = geometrySmith(NdotV, NdotL, rough);
    vec3 specular = (D * G * F) / max(4.0 * NdotV * NdotL, 1e-4);

    // \u80FD\u91CF\u5B88\u6052\uFF1A\u88AB\u53CD\u5C04\u7684\u90E8\u5206\u4E0D\u518D\u53C2\u4E0E\u6F2B\u53CD\u5C04
    vec3 kD = (vec3(1.0) - F) * (1.0 - metallic);
    diffuseSum += kD * albedo / PI * radiance * NdotL;
    specularSum += specular * radiance * NdotL;
  }

  // \u534A\u7403\u73AF\u5883\u8F90\u7167\u5EA6\uFF1A\u5929\u7A7A\u8272\u671D\u4E0A\u3001\u5730\u9762\u8272\u671D\u4E0B\uFF08\u53D7\u73AF\u5883\u5149\u6ED1\u6746\u63A7\u5236\uFF09
  float up = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 irradiance = mix(uEnvGroundColor, uEnvSkyColor, up);
  vec3 ambientDiffuse = albedo * (1.0 - metallic) * irradiance * (uAmbient.rgb * uAmbient.a) * 2.0;

  // \u73AF\u5883\u955C\u9762\u53CD\u5C04\uFF1A\u6309\u53CD\u5C04\u5411\u91CF\u91C7\u6837\uFF0CF0 + \u7C97\u7CD9\u5EA6\u9A71\u52A8\u7684\u83F2\u6D85\u5C14
  vec3 R = reflect(-V, N);
  vec3 envColor = sampleEnvironment(R, rough);
  vec3 envFresnel = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - NdotV, 5.0);
  vec3 ambientSpecular = envColor * envFresnel * uEnvIntensity;

#ifdef USE_SSAO
  // \u73AF\u5883\u5149\u906E\u853D\uFF1A\u63A5\u7F1D\u4E0E\u89D2\u843D\u53D8\u6697\uFF0C\u6F2B\u53CD\u5C04\u5168\u91CF\u3001\u955C\u9762\u6309\u6BD4\u4F8B\u8870\u51CF
  float aoSample = texture2D(uAOTexture, gl_FragCoord.xy / uAOParams.xy).r;
  float ao = 1.0 - (1.0 - aoSample) * uAOParams.z;
  irradiance *= ao;
  ambientDiffuse *= ao;
  ambientSpecular *= mix(1.0, ao, 0.6);
#endif

  vec3 color = diffuseSum + specularSum + ambientDiffuse + ambientSpecular
    + emissive * uEmissiveIntensity;

  // \u66DD\u5149 \u2192 ACES \u8272\u8C03\u6620\u5C04 \u2192 sRGB \u8F93\u51FA
  color *= uExposure;
  color = acesFilm(color);
  color = pow(color, vec3(1.0 / 2.2));

  // \u5E73\u9762\u53CD\u5C04\uFF1A\u955C\u50CF\u89C6\u56FE\u6309\u5C4F\u5E55\u5750\u6807\u91C7\u6837\uFF08\u53CD\u5C04\u56FE\u5DF2\u7ECF\u662F LDR sRGB\uFF0C\u8272\u8C03\u6620\u5C04\u540E\u76F4\u63A5\u53E0\u52A0\uFF09
  if (uReflectionParams.z > 0.001) {
    vec2 rUv = gl_FragCoord.xy / uReflectionParams.xy;
    float rFresnel = F0.x + (1.0 - F0.x) * pow(1.0 - NdotV, 5.0);
    color += texture2D(uReflectionMap, rUv).rgb
      * (rFresnel * uReflectionParams.z * (1.0 - rough * 0.7));
  }

  // \u8DDD\u79BB\u96FE
  if (uFogFar > 0.0) {
    float dist = length(uCameraPos - vWorldPos);
    float fogFactor = smoothstep(uFogNear, uFogFar, dist);
    color = mix(color, uFogColor, fogFactor);
  }

  gl_FragColor = vec4(color, opacity);

#ifdef ALPHA_MASK
  if (gl_FragColor.a < uAlphaCutoff) discard;
#endif
}
`;
  var VERT_UNLIT = `
precision highp float;

attribute vec3 aPosition;
attribute vec2 aUv;

uniform mat4 uModel;
uniform mat4 uViewProjection;

varying vec2 vUv;

void main() {
  vUv = aUv;
  gl_Position = uViewProjection * uModel * vec4(aPosition, 1.0);
}
`;
  var FRAG_UNLIT = `
precision highp float;

varying vec2 vUv;

uniform vec3 uBaseColor;
uniform float uOpacity;

void main() {
  gl_FragColor = vec4(pow(uBaseColor, vec3(1.0 / 2.2)), uOpacity);
}
`;
  var FRAG_XRAY = `
precision highp float;

varying vec3 vWorldPos;
varying vec3 vNormal;

uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uOpacity;
uniform vec3 uCameraPos;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);

  // \u89C6\u89D2\u4E0E\u6CD5\u7EBF\u5939\u89D2\u8D8A\u5927\u8D8A\u63A5\u8FD1\u8F6E\u5ED3\uFF1Babs \u8BA9\u80CC\u9762\u540C\u6837\u53D1\u5149\uFF08\u5173\u95ED\u4E86\u9762\u5254\u9664\uFF09
  float facing = abs(dot(N, V));
  float rim = pow(1.0 - clamp(facing, 0.0, 1.0), 2.2);

  vec3 body = pow(uBaseColor, vec3(1.0 / 2.2)) * 0.45;
  vec3 edge = pow(uEmissive, vec3(1.0 / 2.2)) * uEmissiveIntensity;
  vec3 color = body + edge * rim;

  // \u672C\u4F53\u4FDD\u6301\u5F88\u4F4E\u7684\u4E0D\u900F\u660E\u5EA6\uFF0C\u8F6E\u5ED3\u5904\u8865\u8DB3\u4EAE\u5EA6\uFF0C\u53E0\u52A0\u534A\u900F\u660E\u5C42\u540E\u4ECD\u80FD\u770B\u6E05\u5185\u90E8\u7ED3\u6784
  float alpha = clamp(uOpacity + rim * uEmissiveIntensity * 0.62, 0.0, 1.0);

  gl_FragColor = vec4(color, alpha);
}
`;
  var VERT_SKYBOX = `
precision highp float;

attribute vec3 aPosition;

uniform mat4 uViewProjection;

varying vec3 vDir;

void main() {
  vDir = aPosition;
  // \u76F4\u63A5\u628A\u4F4D\u7F6E\u5F53\u4F5C\u65B9\u5411\uFF0C\u914D\u5408 z = w \u8BA9\u5176\u59CB\u7EC8\u4F4D\u4E8E\u8FDC\u5E73\u9762
  vec4 pos = uViewProjection * vec4(aPosition, 1.0);
  gl_Position = pos.xyww;
}
`;
  var FRAG_SKYBOX = `
precision highp float;

varying vec3 vDir;

uniform vec3 uTopColor;
uniform vec3 uBottomColor;

void main() {
  vec3 dir = normalize(vDir);
  float t = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 color = mix(uBottomColor, uTopColor, pow(t, 0.8));
  gl_FragColor = vec4(color, 1.0);
}
`;
  var VERT_OVERLAY = `
precision highp float;

attribute vec3 aPosition;

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform float uPointSize;

void main() {
  gl_Position = uViewProjection * uModel * vec4(aPosition, 1.0);
  gl_PointSize = uPointSize;
}
`;
  var FRAG_OVERLAY = `
precision highp float;

uniform vec3 uBaseColor;
uniform float uOpacity;

void main() {
  gl_FragColor = vec4(pow(uBaseColor, vec3(1.0 / 2.2)), uOpacity);
}
`;
  var FRAG_NORMAL = `
precision highp float;

varying vec3 vNormal;

uniform float uOpacity;

void main() {
  // +X \u504F\u7EA2\u3001+Y \u504F\u7EFF\u3001+Z \u504F\u84DD\uFF0C\u6807\u51C6\u6CD5\u7EBF\u8C03\u8BD5\u914D\u8272
  vec3 normalColor = normalize(vNormal) * 0.5 + 0.5;
  gl_FragColor = vec4(normalColor, uOpacity);
}
`;
  var VERT_ALGORITHM = `
precision highp float;

attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aUv;
#ifdef USE_VERTEX_COLOR
attribute vec3 aColor;
#endif
#ifdef USE_NORMAL_MAP
attribute vec4 aTangent;
#endif

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform mat3 uNormalMatrix;
uniform float uAlgoTime;
uniform float uAlgoDx;
uniform float uAlgoDy;
uniform float uAlgoI;
uniform float uAlgoX1;
uniform float uAlgoGain;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec2 vUv;
#ifdef USE_VERTEX_COLOR
varying vec3 vColor;
#endif
#ifdef USE_NORMAL_MAP
varying vec3 vTangent;
varying vec3 vBitangent;
#endif

void main() {
  vec3 displaced = aPosition;
  float dx = uAlgoDx;
  float dy = max(abs(uAlgoDy), 1e-3);
  float px = aPosition.x;
  float py = aPosition.y;
  float pz = aPosition.z;
  float timeValue = max(mod(uAlgoTime, 12.0), 1.0);
  float ratio = dx / dy;
  float waves = (dx + dy) / 180.0 + (px + py) / timeValue;
  float envelope = 1.0 + cos(3.14159265 * (pz + px + py) / 180.0);
  float numerator = ratio * uAlgoI * (uAlgoX1 + 1.0) * waves * envelope;
  float denominator = 2.0e5 * (px + py) - numerator;
  float y1 = abs(denominator) < 1e-4 ? 0.0 : numerator / denominator;
  displaced.y += clamp(y1 * uAlgoGain, -0.45, 0.45);

  vec4 worldPos = uModel * vec4(displaced, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(uNormalMatrix * aNormal);
  vUv = aUv;
#ifdef USE_VERTEX_COLOR
  vColor = aColor;
#endif
#ifdef USE_NORMAL_MAP
  vTangent = normalize(uNormalMatrix * aTangent.xyz);
  vBitangent = normalize(cross(vNormal, vTangent) * aTangent.w);
#endif
  gl_Position = uViewProjection * worldPos;
}
`;
  var FRAG_ROUGHCAST = `
precision highp float;

varying vec3 vWorldPos;
varying vec3 vNormal;

uniform vec3 uCameraPos;
uniform float uOpacity;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

float valueNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash(i);
  float n100 = hash(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);

  // \u6C34\u6CE5\u5E95\u8272\uFF1A\u4E24\u5C42\u566A\u58F0\u5F62\u6210\u6591\u9A73\u8D28\u611F
  float grain = valueNoise(vWorldPos * 2.4) * 0.6 + valueNoise(vWorldPos * 9.0) * 0.4;
  vec3 base = mix(vec3(0.46, 0.45, 0.42), vec3(0.72, 0.71, 0.67), grain);

  // \u7B80\u6613\u5B9A\u5411\u5149 + \u534A\u7403\u73AF\u5883
  float diffuse = clamp(dot(N, normalize(vec3(0.35, 0.85, 0.4))) * 0.6 + 0.45, 0.0, 1.0);
  vec3 color = base * diffuse;

  // \u65BD\u5DE5\u653E\u6837\u7F51\u683C\uFF1A\u4E16\u754C\u5750\u6807\u6BCF 1 \u5355\u4F4D\u4E00\u6761\u4EAE\u7EBF
  vec3 gridCoord = abs(fract(vWorldPos) - 0.5);
  float gridLine = 1.0 - smoothstep(0.0, 0.022, min(min(gridCoord.x, gridCoord.y), gridCoord.z));
  // \u6BCF 5 \u5355\u4F4D\u4E00\u6761\u4E3B\u7F51\u683C\u7EBF
  vec3 majorCoord = abs(fract(vWorldPos / 5.0) - 0.5);
  float majorLine = 1.0 - smoothstep(0.0, 0.004, min(min(majorCoord.x, majorCoord.y), majorCoord.z));
  color = mix(color, vec3(0.78, 0.88, 0.95), gridLine * 0.10 + majorLine * 0.16);

  // \u83F2\u6D85\u5C14\u63CF\u8FB9\uFF1A\u5F3A\u5316\u6BDB\u576F\u4F53\u7684\u8F6E\u5ED3\u4E0E\u7ED3\u6784\u5173\u7CFB
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);
  color += vec3(0.32, 0.5, 0.58) * rim * 0.4;

  gl_FragColor = vec4(color, uOpacity);
}
`;
  var VERT_PREPASS = `
precision highp float;

attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform mat3 uNormalMatrix;

varying vec3 vNormal;

void main() {
  vNormal = normalize(uNormalMatrix * aNormal);
  gl_Position = uViewProjection * uModel * vec4(aPosition, 1.0);
}
`;
  var FRAG_DEPTH_PREPASS = `
precision highp float;

varying vec3 vNormal; // \u4E0E\u6CD5\u7EBF\u9884\u901A\u9053\u5171\u7528\u9876\u70B9\u7740\u8272\u5668\uFF0C\u6B64\u5904\u5FFD\u7565

vec4 packDepth(float v) {
  vec4 enc = vec4(1.0, 255.0, 65025.0, 16581375.0) * v;
  enc = fract(enc);
  enc -= enc.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);
  return enc;
}

void main() {
  gl_FragColor = packDepth(gl_FragCoord.z);
}
`;
  var FRAG_NORMAL_PREPASS = `
precision highp float;

varying vec3 vNormal;

void main() {
  gl_FragColor = vec4(normalize(vNormal) * 0.5 + 0.5, 1.0);
}
`;
  var VERT_FULLSCREEN = `
precision highp float;

attribute vec3 aPosition;

varying vec2 vUv;

void main() {
  vUv = aPosition.xy * 0.5 + 0.5;
  gl_Position = vec4(aPosition.xy, 0.0, 1.0);
}
`;
  var FRAG_SSAO = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uDepthTexture;
uniform sampler2D uNormalTexture;
uniform mat4 uProj;
uniform mat4 uInvProj;
uniform mat4 uView;
uniform vec4 uSSAOParams; // x = \u91C7\u6837\u534A\u5F84(\u7C73), y = \u8F93\u51FA\u5F3A\u5EA6\u57FA\u51C6, z = \u5C4F\u5E55\u5BBD, w = \u5C4F\u5E55\u9AD8

float unpackDepth(vec4 rgba) {
  return dot(rgba, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0));
}

/** \u5C4F\u5E55\u5750\u6807 \u2192 \u89C6\u56FE\u7A7A\u95F4\u4F4D\u7F6E\uFF08\u517C\u5BB9\u900F\u89C6/\u6B63\u4EA4\uFF09 */
vec3 viewPosFromUv(vec2 uv) {
  float d = unpackDepth(texture2D(uDepthTexture, uv));
  float ndcZ = clamp(d * 2.0 - 1.0, -1.0, 1.0);
  vec4 view = uInvProj * vec4(uv * 2.0 - 1.0, ndcZ, 1.0);
  return view.xyz / view.w;
}

void main() {
  float centerDepth = unpackDepth(texture2D(uDepthTexture, vUv));
  // \u80CC\u666F\uFF08\u672A\u88AB\u4EFB\u4F55\u51E0\u4F55\u8986\u76D6\uFF09\u76F4\u63A5\u8F93\u51FA\u65E0\u906E\u853D
  if (centerDepth >= 0.99999) {
    gl_FragColor = vec4(1.0);
    return;
  }

  vec3 centerView = viewPosFromUv(vUv);
  vec3 worldNormal = texture2D(uNormalTexture, vUv).xyz * 2.0 - 1.0;
  vec3 N = normalize((uView * vec4(worldNormal, 0.0)).xyz);
  // \u4E0E N \u5C3D\u91CF\u4E0D\u5E73\u884C\u7684\u8F85\u52A9\u8F74\uFF0C\u907F\u514D\u5730\u677F\uFF08N\u2248+Y\uFF09\u65F6\u53C9\u79EF\u9000\u5316\u4E3A\u96F6
  vec3 helper = abs(N.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 right = normalize(cross(helper, N));
  vec3 up = cross(N, right);

  float radius = uSSAOParams.x;
  const int SSAO_SAMPLES = 12;
  float rot = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
  float occlusion = 0.0;

  for (int i = 0; i < SSAO_SAMPLES; i++) {
    float fi = float(i);
    float angle = fi * 2.3999632 + rot;
    float tent = sqrt((fi + 0.5) / float(SSAO_SAMPLES));
    vec2 disk = vec2(cos(angle), sin(angle)) * tent * radius;
    // \u534A\u7403\u9AD8\u5EA6\u9519\u5F00\uFF0C\u4F4E\u7EAC\u5EA6\u91C7\u6837\u63A2\u6D4B\u8FD1\u8DDD\u63A5\u7F1D\u3001\u9AD8\u7EAC\u5EA6\u63A2\u6D4B\u89D2\u843D
    float height = (fract(fi * 0.61803399 + rot * 0.159) * 0.75 + 0.15) * radius;
    vec3 sampleView = centerView + right * disk.x + up * disk.y - N * height;

    vec4 projected = uProj * vec4(sampleView, 1.0);
    if (projected.w <= 0.0) continue;
    vec2 sampleUv = projected.xy / projected.w * 0.5 + 0.5;
    if (sampleUv.x < 0.0 || sampleUv.x > 1.0 || sampleUv.y < 0.0 || sampleUv.y > 1.0) continue;

    float sampleDepth = unpackDepth(texture2D(uDepthTexture, sampleUv));
    if (sampleDepth >= 0.99999) continue; // \u80CC\u666F\u4E0D\u906E\u853D
    vec3 surfaceView = viewPosFromUv(sampleUv);

    // \u91C7\u6837\u70B9\u5728\u53EF\u89C1\u8868\u9762\u4E4B\u540E\uFF08\u89C6\u6DF1\u66F4\u8D1F\uFF09\u2192 \u88AB\u906E\u6321
    float delta = -(sampleView.z - surfaceView.z);
    if (delta > 0.0) {
      occlusion += clamp(delta / (radius * 2.0), 0.0, 1.0) * (1.0 - tent * 0.55) * (0.35 + 0.65 * max(-N.z, 0.0));
    }
  }

  float ao = clamp(1.0 - occlusion / float(SSAO_SAMPLES) * 2.6, 0.0, 1.0);
  gl_FragColor = vec4(ao);
}
`;
  var FRAG_SSAO_BLUR = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uAOTexture;
uniform vec4 uBlurParams; // x = \u7EB9\u7D20\u5BBD, y = \u7EB9\u7D20\u9AD8, z = \u6DF7\u5408\u539F\u503C\u6BD4\u4F8B

void main() {
  float sum = texture2D(uAOTexture, vUv).r;
  float total = 1.0;
  vec2 off = vec2(0.0);
  for (int i = 1; i <= 4; i++) {
    off = vec2(float(i), 0.0) * uBlurParams.xy * 1.6;
    sum += texture2D(uAOTexture, vUv + off).r;
    sum += texture2D(uAOTexture, vUv - off).r;
    total += 2.0;
    off = vec2(0.0, float(i)) * uBlurParams.xy * 1.6;
    sum += texture2D(uAOTexture, vUv + off).r;
    sum += texture2D(uAOTexture, vUv - off).r;
    total += 2.0;
  }
  gl_FragColor = vec4(vec3(clamp(sum / total, 0.0, 1.0)), 1.0);
}
`;
  var VERT_POINTCLOUD = `
precision highp float;

attribute vec3 aPosition;
#ifdef USE_VERTEX_COLOR
attribute vec3 aColor;
varying vec3 vColor;
#endif

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform float uPointSize;
uniform float uPointScale;

void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vec4 viewPos = uViewProjection * world;
  gl_Position = viewPos;
  // \u900F\u89C6\u8870\u51CF\uFF1Aw \u4E3A\u88C1\u526A\u7A7A\u95F4\u6DF1\u5EA6\uFF0C\u9650\u5236\u4E0B\u9650\u907F\u514D\u7206\u70B9\uFF1BuPointScale \u7531\u6750\u8D28 uniforms \u63D0\u4F9B
  float w = max(viewPos.w, 0.001);
  float attenuation = clamp(uPointScale / w, 0.35, 3.0);
  gl_PointSize = clamp(uPointSize * attenuation, 1.0, 24.0);
#ifdef USE_VERTEX_COLOR
  vColor = aColor;
#endif
}
`;
  var FRAG_POINTCLOUD = `
precision highp float;

#ifdef USE_VERTEX_COLOR
varying vec3 vColor;
#endif

uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uOpacity;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  float glow = pow(1.0 - r2, 1.8);
#ifdef USE_VERTEX_COLOR
  vec3 tint = vColor;
#else
  vec3 tint = uBaseColor;
#endif
  vec3 rgb = (tint + uEmissive * uEmissiveIntensity) * glow;
  gl_FragColor = vec4(pow(clamp(rgb, 0.0, 1.0), vec3(1.0 / 2.2)), glow * uOpacity);
}
`;
  var ShaderLib = {
    pointcloud: { vertex: VERT_POINTCLOUD, fragment: FRAG_POINTCLOUD },
    standard: { vertex: VERT_STANDARD, fragment: FRAG_STANDARD },
    xray: { vertex: VERT_STANDARD, fragment: FRAG_XRAY },
    normal: { vertex: VERT_STANDARD, fragment: FRAG_NORMAL },
    algorithm: { vertex: VERT_ALGORITHM, fragment: FRAG_STANDARD },
    roughcast: { vertex: VERT_STANDARD, fragment: FRAG_ROUGHCAST },
    unlit: { vertex: VERT_UNLIT, fragment: FRAG_UNLIT },
    skybox: { vertex: VERT_SKYBOX, fragment: FRAG_SKYBOX },
    overlay: { vertex: VERT_OVERLAY, fragment: FRAG_OVERLAY },
    prepass: { vertex: VERT_PREPASS, fragment: FRAG_DEPTH_PREPASS },
    prepassNormal: { vertex: VERT_PREPASS, fragment: FRAG_NORMAL_PREPASS },
    ssao: { vertex: VERT_FULLSCREEN, fragment: FRAG_SSAO },
    ssaoBlur: { vertex: VERT_FULLSCREEN, fragment: FRAG_SSAO_BLUR }
  };
  var Texture = class {
    constructor(gl, isWebGL2) {
      this.width = 0;
      this.height = 0;
      this._disposed = false;
      this._gl = gl;
      this._isWebGL2 = isWebGL2;
      this.id = Math.random().toString(36).slice(2, 10);
      this.handle = gl.createTexture();
    }
    get disposed() {
      return this._disposed;
    }
    fromImage(source, options = {}) {
      var _a, _b;
      const gl = this._gl;
      const {
        filter = "mipmap",
        wrap = "repeat",
        flipY = true,
        generateMipmaps = filter === "mipmap"
      } = options;
      gl.bindTexture(gl.TEXTURE_2D, this.handle);
      try {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY ? 1 : 0);
      } catch (e) {
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      this.width = (_a = source.width) != null ? _a : 0;
      this.height = (_b = source.height) != null ? _b : 0;
      const isPOT = MathUtils.isPowerOfTwo(this.width) && MathUtils.isPowerOfTwo(this.height);
      const safeWrap = !this._isWebGL2 && !isPOT ? "clamp" : wrap;
      const safeMipmap = generateMipmaps && (this._isWebGL2 || isPOT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, this._wrapToGL(safeWrap));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, this._wrapToGL(safeWrap));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (safeMipmap) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          filter === "nearest" ? gl.NEAREST_MIPMAP_NEAREST : gl.LINEAR_MIPMAP_LINEAR
        );
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter === "nearest" ? gl.NEAREST : gl.LINEAR);
      }
      gl.bindTexture(gl.TEXTURE_2D, null);
      return this;
    }
    fromData(data, width, height, options = {}) {
      const gl = this._gl;
      const { filter = "linear", wrap = "clamp", flipY = false } = options;
      gl.bindTexture(gl.TEXTURE_2D, this.handle);
      try {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY ? 1 : 0);
      } catch (e) {
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      this.width = width;
      this.height = height;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, this._wrapToGL(wrap));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, this._wrapToGL(wrap));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === "nearest" ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter === "nearest" ? gl.NEAREST : gl.LINEAR);
      if (filter === "mipmap") {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
      gl.bindTexture(gl.TEXTURE_2D, null);
      return this;
    }
    fromEmpty(width = 1, height = 1) {
      const gl = this._gl;
      gl.bindTexture(gl.TEXTURE_2D, this.handle);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, null);
      this.width = width;
      this.height = height;
      return this;
    }
    bind(unit = 0) {
      const gl = this._gl;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.handle);
    }
    _wrapToGL(wrap) {
      const gl = this._gl;
      switch (wrap) {
        case "clamp":
          return gl.CLAMP_TO_EDGE;
        case "mirror":
          return gl.MIRRORED_REPEAT;
        default:
          return gl.REPEAT;
      }
    }
    dispose() {
      if (this._disposed) return;
      this._gl.deleteTexture(this.handle);
      this._disposed = true;
    }
  };
  var _DefaultTextures = class _DefaultTextures {
    static white(gl, isWebGL2) {
      if (!_DefaultTextures._white || _DefaultTextures._white.disposed) {
        _DefaultTextures._white = new Texture(gl, isWebGL2).fromData(
          new Uint8Array([255, 255, 255, 255]),
          1,
          1
        );
      }
      return _DefaultTextures._white;
    }
    static flatNormal(gl, isWebGL2) {
      if (!_DefaultTextures._flatNormal || _DefaultTextures._flatNormal.disposed) {
        _DefaultTextures._flatNormal = new Texture(gl, isWebGL2).fromData(
          new Uint8Array([128, 128, 255, 255]),
          1,
          1
        );
      }
      return _DefaultTextures._flatNormal;
    }
    static dispose() {
      var _a, _b;
      (_a = _DefaultTextures._white) == null ? void 0 : _a.dispose();
      _DefaultTextures._white = null;
      (_b = _DefaultTextures._flatNormal) == null ? void 0 : _b.dispose();
      _DefaultTextures._flatNormal = null;
    }
  };
  _DefaultTextures._white = null;
  _DefaultTextures._flatNormal = null;
  var DefaultTextures = _DefaultTextures;
  var GLRenderTarget = class {
    constructor(gl, texture, withDepth) {
      this.width = 0;
      this.height = 0;
      this._depthSize = { width: 0, height: 0 };
      this._disposed = false;
      this._gl = gl;
      this.fbo = gl.createFramebuffer();
      this.color = texture;
      this.width = texture.width;
      this.height = texture.height;
      this._depthBuffer = withDepth ? gl.createRenderbuffer() : null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture.handle, 0);
      if (withDepth && this._depthBuffer) {
        this._resizeDepth(this.width, this.height);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    _resizeDepth(width, height) {
      const gl = this._gl;
      const rb = this._depthBuffer;
      if (!rb) return;
      if (this._depthSize.width !== width || this._depthSize.height !== height) {
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
        gl.bindRenderbuffer(gl.RENDERBUFFER, null);
        this._depthSize.width = width;
        this._depthSize.height = height;
      }
    }
    resize(width, height) {
      if (this._disposed) return;
      this.color.fromEmpty(width, height);
      if (this._depthBuffer) {
        const gl = this._gl;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
        this._resizeDepth(width, height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      this.width = width;
      this.height = height;
    }
    dispose() {
      if (this._disposed) return;
      this._disposed = true;
      const gl = this._gl;
      gl.deleteFramebuffer(this.fbo);
      if (this._depthBuffer) gl.deleteRenderbuffer(this._depthBuffer);
      this.color.dispose();
    }
  };
  var MAX_LIGHTS = 4;
  var SHADOW_CASCADES = 2;
  var WebGLRenderer = class {
    constructor() {
      this.backendName = "webgl";
      this._initialized = false;
      this._capabilities = {
        glVersion: 0,
        maxTextureSize: 0,
        maxVertexAttributes: 0,
        floatTextures: false,
        vertexArrayObjects: false,
        instancing: false,
        uint32Indices: false
      };
      this._stats = {
        drawCalls: 0,
        triangles: 0,
        culled: 0,
        gpuObjects: 0,
        frameTimeMs: 0
      };
      this._geometryCache =                 new WeakMap();
      this._liveGeometry =                 new Set();
      this._programs =                 new Map();
      this._width = 1;
      this._height = 1;
      this._maxPixelRatio = 2;
      this._vaoExt = null;
      this._instancingExt = null;
      this._uint32Ext = null;
      this._currentProgram = null;
      this._environment = {
        exposure: 1.15,
        envIntensity: 0.9,
        skyColor: { r: 0.55, g: 0.66, b: 0.82 },
        groundColor: { r: 0.26, g: 0.24, b: 0.22 }
      };
      this._scissorRect = null;
      this._normalMatrixBuf = new Float32Array(9);
      this._lightColorBuf = new Float32Array(MAX_LIGHTS * 4);
      this._lightDirPosBuf = new Float32Array(MAX_LIGHTS * 4);
      this._lightParamsBuf = new Float32Array(MAX_LIGHTS * 4);
      this._shadowConfig = {
        enabled: true,
        strength: 0.75,
        softness: 1,
        bias: 3e-3,
        resolution: 2048
      };
      this._ssaoConfig = {
        enabled: true,
        intensity: 0.55,
        radius: 0.5
      };
      this._shadowActiveThisFrame = false;
      this._ssaoActiveThisFrame = false;
      this._shadowTargets = [];
      this._auxPrograms =                 new Map();
      this._ssaoDepth = null;
      this._ssaoNormal = null;
      this._ssaoAO = null;
      this._ssaoAOBlur = null;
      this._quadGeometry = null;
      this._shadowLightIndex = -1;
      this._reflectionConfig = { enabled: true, strength: 0.6 };
      this._reflectPassActive = false;
      this._reflectionTarget = null;
      this._reflMirror = new Mat4();
      this._reflVP = new Mat4();
      this._reflPlane = new Float32Array(4);
      this._suppressStats = false;
      this._cascadeViewProj = [new Mat4(), new Mat4()];
      this._tmpProj = new Mat4();
      this._tmpInvVP = new Mat4();
      this._tmpVecA = new Vec3();
      this._tmpVecB = new Vec3();
      this._tmpVecC = new Vec3();
      this._tmpVecD = new Vec3();
      this._frameVpW = 1;
      this._frameVpH = 1;
      this._subscriptions = new CompositeDisposable();
      this._ambientBuf = new Float32Array(4);
    }
    init(options) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
      const canvas = options.canvas;
      if (!canvas) {
        console.error("[Nova3D] WebGLRenderer \u9700\u8981\u4F20\u5165 canvas");
        return false;
      }
      this._maxPixelRatio = (_a = options.maxPixelRatio) != null ? _a : 2;
      const attrs = {
        alpha: (_b = options.alpha) != null ? _b : false,
        antialias: (_c = options.antialias) != null ? _c : true,
        depth: true,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: (_d = options.preserveDrawingBuffer) != null ? _d : false,
        powerPreference: options.powerPreference === "default" ? void 0 : (_e = options.powerPreference) != null ? _e : "high-performance",
        desynchronized: false
      };
      if (options.powerPreference === "default") delete attrs.powerPreference;
      let gl = null;
      let isWebGL2 = false;
      if (options.preferWebGL2 !== false) {
        try {
          gl = (_g = (_f = canvas.getContext) == null ? void 0 : _f.call(canvas, "webgl2", attrs)) != null ? _g : null;
        } catch (_) {
          gl = null;
        }
        if (!gl) gl = (_h = options.context) != null ? _h : null;
        if (gl) isWebGL2 = true;
      }
      if (!gl) {
        gl = (_l = (_k = (_i = canvas.getContext) == null ? void 0 : _i.call(canvas, "webgl", attrs)) != null ? _k : (_j = canvas.getContext) == null ? void 0 : _j.call(canvas, "experimental-webgl", attrs)) != null ? _l : null;
      }
      if (!gl) {
        console.error("[Nova3D] \u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301 WebGL");
        return false;
      }
      this._gl = gl;
      this._vaoExt = isWebGL2 ? null : gl.getExtension("OES_vertex_array_object");
      this._instancingExt = isWebGL2 ? null : gl.getExtension("ANGLE_instanced_arrays");
      this._uint32Ext = isWebGL2 ? null : gl.getExtension("OES_element_index_uint");
      const floatTexExt = isWebGL2 ? gl.getExtension("EXT_color_buffer_float") : gl.getExtension("OES_texture_float");
      this._wrapper = {
        gl: this._gl,
        gl2: isWebGL2 ? gl : null,
        isWebGL2,
        canvas,
        lost: false
      };
      this._capabilities = {
        glVersion: isWebGL2 ? 2 : 1,
        maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
        maxVertexAttributes: gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
        floatTextures: !!floatTexExt,
        vertexArrayObjects: isWebGL2 || !!this._vaoExt,
        instancing: isWebGL2 || !!this._instancingExt,
        uint32Indices: isWebGL2 || !!this._uint32Ext,
        gpu: detectGPUInfo(gl)
      };
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.frontFace(gl.CCW);
      gl.clearColor(0, 0, 0, 1);
      this._bindContextLossHandlers(canvas);
      this._initialized = true;
      return true;
    }
    get initialized() {
      return this._initialized;
    }
    get capabilities() {
      return this._capabilities;
    }
    get stats() {
      return this._stats;
    }
    get environment() {
      return this._environment;
    }
    setEnvironment(patch) {
      const env = this._environment;
      if (patch.exposure !== void 0) env.exposure = Math.max(0, patch.exposure);
      if (patch.envIntensity !== void 0) env.envIntensity = Math.max(0, patch.envIntensity);
      if (patch.skyColor) env.skyColor = { ...patch.skyColor };
      if (patch.groundColor) env.groundColor = { ...patch.groundColor };
    }
    get shadowConfig() {
      return this._shadowConfig;
    }
    setShadows(patch) {
      const cfg = this._shadowConfig;
      if (patch.enabled !== void 0) cfg.enabled = patch.enabled;
      if (patch.strength !== void 0) cfg.strength = Math.min(1, Math.max(0, patch.strength));
      if (patch.softness !== void 0) cfg.softness = Math.min(4, Math.max(0.2, patch.softness));
      if (patch.bias !== void 0) cfg.bias = Math.min(0.05, Math.max(2e-4, patch.bias));
      if (patch.resolution !== void 0) {
        const res = Math.min(4096, Math.max(512, Math.floor(patch.resolution)));
        if (res !== cfg.resolution) {
          cfg.resolution = res;
          for (const t of this._shadowTargets) t.dispose();
          this._shadowTargets.length = 0;
        }
      }
    }
    get ssaoConfig() {
      return this._ssaoConfig;
    }
    setSSAO(patch) {
      const cfg = this._ssaoConfig;
      if (patch.enabled !== void 0) cfg.enabled = patch.enabled;
      if (patch.intensity !== void 0) cfg.intensity = Math.min(1, Math.max(0, patch.intensity));
      if (patch.radius !== void 0) cfg.radius = Math.min(3, Math.max(0.05, patch.radius));
    }
    get reflectionConfig() {
      return this._reflectionConfig;
    }
    setReflection(patch) {
      const cfg = this._reflectionConfig;
      if (patch.enabled !== void 0) cfg.enabled = patch.enabled;
      if (patch.strength !== void 0) cfg.strength = Math.min(1, Math.max(0, patch.strength));
    }
    _findShadowKeyLight(lights) {
      let placed = null;
      let fallback = null;
      for (let i = 0; i < lights.length; i++) {
        const light = lights[i];
        if (light.type !== "directional" || light.intensity <= 1e-3 || light.castShadow === false) continue;
        const entry = { light, index: i, intensity: light.intensity };
        const hasPosition = Math.abs(light.position.x) + Math.abs(light.position.y) + Math.abs(light.position.z) > 1e-4;
        if (hasPosition) {
          if (!placed || light.intensity > placed.intensity) placed = entry;
        } else if (!fallback || light.intensity > fallback.intensity) {
          fallback = entry;
        }
      }
      if (placed) return { light: placed.light, index: placed.index };
      if (fallback) return { light: fallback.light, index: fallback.index };
      return null;
    }
    _collectCasters(items) {
      const casters = [];
      for (const item of items) {
        const material = item.material;
        if (material.type !== "standard") continue;
        if (material.transparent || material.castShadow === false) continue;
        if (item.geometry.drawMode !== "triangles") continue;
        casters.push(item);
      }
      return casters;
    }
    _buildCascades(camera, light, casters) {
      const invVP = this._tmpInvVP.copy(camera.viewProjectionMatrix).invert();
      const p = camera.projectionMatrix.elements;
      const isPersp = camera.projection !== "orthographic";
      const pCenter = this._tmpVecA.set(0, 0, -1).applyMat4(invVP);
      const pRight = this._tmpVecB.set(1, 0, -1).applyMat4(invVP);
      const pUp = this._tmpVecC.set(0, 1, -1).applyMat4(invVP);
      const pFar = this._tmpVecD.set(0, 0, 1).applyMat4(invVP);
      const camPos = camera.getWorldPosition();
      const cam = [camPos.x, camPos.y, camPos.z];
      const forward = norm3([pFar.x - pCenter.x, pFar.y - pCenter.y, pFar.z - pCenter.z]);
      const camRight = norm3([pRight.x - pCenter.x, pRight.y - pCenter.y, pRight.z - pCenter.z]);
      const camUp = norm3([pUp.x - pCenter.x, pUp.y - pCenter.y, pUp.z - pCenter.z]);
      let sumX = cam[0], sumY = cam[1], sumZ = cam[2], count = 1;
      for (const item of casters) {
        const w = worldTranslation(item.worldMatrix);
        sumX += w[0];
        sumY += w[1];
        sumZ += w[2];
        count++;
      }
      const center = [sumX / count, sumY / count, sumZ / count];
      let radius = 2.5;
      for (const item of casters) {
        const w = worldTranslation(item.worldMatrix);
        const d = Math.hypot(w[0] - center[0], w[1] - center[1], w[2] - center[2]);
        if (d > radius) radius = d;
      }
      radius = radius * 1.2 + 1.2;
      const camDist = Math.max(0.5, Math.hypot(cam[0] - center[0], cam[1] - center[1], cam[2] - center[2]));
      const shadowT = Math.min(55, Math.max(8, camDist + radius * 1.6));
      const split0 = shadowT * 0.42;
      const split1 = shadowT;
      const lv = light.direction;
      const zaxis = norm3([lv.x, lv.y, lv.z]);
      const upBase = Math.abs(zaxis[1]) > 0.97 ? [1, 0, 0] : [0, 1, 0];
      const xaxis = norm3(cross3(upBase, zaxis));
      const yaxis = cross3(zaxis, xaxis);
      const eyeHeight = radius * 1.8 + shadowT * 0.3 + 5;
      const eye = [center[0] + zaxis[0] * eyeHeight, center[1] + zaxis[1] * eyeHeight, center[2] + zaxis[2] * eyeHeight];
      const tanY = 1 / p[5];
      const tanX = 1 / p[0];
      const orthoHalfY = isPersp ? 0 : 1 / p[5];
      const orthoHalfX = isPersp ? 0 : 1 / p[0];
      const buildOne = (t0, t1, out) => {
        const pts = [[cam[0], cam[1], cam[2]]];
        for (const t of [t0, t1]) {
          const hw = isPersp ? tanX * t : orthoHalfX;
          const hh = isPersp ? tanY * t : orthoHalfY;
          for (const sx of [-1, 1]) {
            for (const sy of [-1, 1]) {
              pts.push([
                cam[0] + forward[0] * t + camRight[0] * hw * sx + camUp[0] * hh * sy,
                cam[1] + forward[1] * t + camRight[1] * hw * sx + camUp[1] * hh * sy,
                cam[2] + forward[2] * t + camRight[2] * hw * sx + camUp[2] * hh * sy
              ]);
            }
          }
        }
        for (const item of casters) {
          if (item.depth < t0 * 0.5 || item.depth > t1 + radius) continue;
          const w = worldTranslation(item.worldMatrix);
          pts.push([w[0], w[1], w[2]]);
        }
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        let minVZ = Infinity, maxVZ = -Infinity;
        for (const pt of pts) {
          const rel0 = pt[0] - eye[0];
          const rel1 = pt[1] - eye[1];
          const rel2 = pt[2] - eye[2];
          const dx = rel0 * xaxis[0] + rel1 * xaxis[1] + rel2 * xaxis[2];
          const dy = rel0 * yaxis[0] + rel1 * yaxis[1] + rel2 * yaxis[2];
          const dz = rel0 * zaxis[0] + rel1 * zaxis[1] + rel2 * zaxis[2];
          if (dx < minX) minX = dx;
          if (dx > maxX) maxX = dx;
          if (dy < minY) minY = dy;
          if (dy > maxY) maxY = dy;
          if (dz < minVZ) minVZ = dz;
          if (dz > maxVZ) maxVZ = dz;
        }
        if (!(maxX > minX) || !(maxY > minY)) return;
        const pad2D = radius * 0.3 + 1;
        minX -= pad2D;
        maxX += pad2D;
        minY -= pad2D;
        maxY += pad2D;
        const distNear = Math.max(-maxVZ, 0.05);
        const distFar = Math.max(-minVZ, distNear + 1);
        const padZ = radius * 0.9 + 2.5;
        const near = Math.max(0.25, distNear - padZ * 0.25);
        const far = distFar + padZ;
        const e = out.elements;
        e[0] = xaxis[0];
        e[1] = yaxis[0];
        e[2] = zaxis[0];
        e[3] = 0;
        e[4] = xaxis[1];
        e[5] = yaxis[1];
        e[6] = zaxis[1];
        e[7] = 0;
        e[8] = xaxis[2];
        e[9] = yaxis[2];
        e[10] = zaxis[2];
        e[11] = 0;
        e[12] = -(eye[0] * xaxis[0] + eye[1] * xaxis[1] + eye[2] * xaxis[2]);
        e[13] = -(eye[0] * yaxis[0] + eye[1] * yaxis[1] + eye[2] * yaxis[2]);
        e[14] = -(eye[0] * zaxis[0] + eye[1] * zaxis[1] + eye[2] * zaxis[2]);
        e[15] = 1;
        this._tmpProj.makeOrthographic(minX, maxX, minY, maxY, near, far);
        out.multiplyMatrices(this._tmpProj, out);
      };
      buildOne(Math.max(0.2, camera.near * 0.9), split0, this._cascadeViewProj[0]);
      buildOne(split0 * 0.86, split1, this._cascadeViewProj[1]);
      return true;
    }
    _drawShadowMap(index, casters) {
      const target = this._ensureShadowTarget(index);
      if (!target) {
        this._shadowActiveThisFrame = false;
        return;
      }
      const gl = this._gl;
      const program = this._getAuxProgram("prepass");
      if (!program) {
        this._shadowActiveThisFrame = false;
        return;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.width, target.height);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.CULL_FACE);
      program.use();
      this._currentProgram = program;
      const locVP = program.getUniformLocation("uViewProjection");
      if (locVP) gl.uniformMatrix4fv(locVP, false, this._cascadeViewProj[index].elements);
      for (const item of casters) this._drawAuxItem(program, item);
    }
    _drawSSAOPasses(frame, casters) {
      const gl = this._gl;
      const vp = frame.camera.viewProjectionMatrix.elements;
      const vw = this._frameVpW;
      const vh = this._frameVpH;
      const halfW = Math.max(1, Math.floor(vw / 2));
      const halfH = Math.max(1, Math.floor(vh / 2));
      const depthProgram = this._getAuxProgram("prepass");
      const normalProgram = this._getAuxProgram("prepassNormal");
      const ssaoProgram = this._getAuxProgram("ssao");
      const blurProgram = this._getAuxProgram("ssaoBlur");
      if (!depthProgram || !normalProgram || !ssaoProgram || !blurProgram) {
        this._ssaoActiveThisFrame = false;
        return;
      }
      const depthTarget = this._ensureSSAOTarget("_ssaoDepth", halfW, halfH, true);
      const normalTarget = this._ensureSSAOTarget("_ssaoNormal", halfW, halfH, true);
      const aoTarget = this._ensureSSAOTarget("_ssaoAO", halfW, halfH, false);
      const blurTarget = this._ensureSSAOTarget("_ssaoAOBlur", halfW, halfH, false);
      if (!depthTarget || !normalTarget || !aoTarget || !blurTarget) {
        this._ssaoActiveThisFrame = false;
        return;
      }
      const runPrepass = (program, target) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
        gl.viewport(0, 0, target.width, target.height);
        gl.disable(gl.SCISSOR_TEST);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.disable(gl.CULL_FACE);
        program.use();
        this._currentProgram = program;
        const locVP = program.getUniformLocation("uViewProjection");
        if (locVP) gl.uniformMatrix4fv(locVP, false, vp);
        for (const item of casters) this._drawAuxItem(program, item);
      };
      runPrepass(depthProgram, depthTarget);
      runPrepass(normalProgram, normalTarget);
      gl.bindFramebuffer(gl.FRAMEBUFFER, aoTarget.fbo);
      gl.viewport(0, 0, halfW, halfH);
      gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      ssaoProgram.use();
      this._currentProgram = ssaoProgram;
      const camera = frame.camera;
      const invProj = this._tmpProj.copy(camera.projectionMatrix).invert();
      const uDepth = ssaoProgram.getUniformLocation("uDepthTexture");
      const uNormal = ssaoProgram.getUniformLocation("uNormalTexture");
      if (uDepth) {
        depthTarget.color.bind(0);
        gl.uniform1i(uDepth, 0);
      }
      if (uNormal) {
        normalTarget.color.bind(1);
        gl.uniform1i(uNormal, 1);
      }
      const uProj = ssaoProgram.getUniformLocation("uProj");
      if (uProj) gl.uniformMatrix4fv(uProj, false, camera.projectionMatrix.elements);
      const uInvProj = ssaoProgram.getUniformLocation("uInvProj");
      if (uInvProj) gl.uniformMatrix4fv(uInvProj, false, invProj.elements);
      const uView = ssaoProgram.getUniformLocation("uView");
      if (uView) gl.uniformMatrix4fv(uView, false, camera.viewMatrix.elements);
      const uParams = ssaoProgram.getUniformLocation("uSSAOParams");
      if (uParams) gl.uniform4f(uParams, this._ssaoConfig.radius, 0, halfW, halfH);
      this._drawQuad(ssaoProgram);
      gl.bindFramebuffer(gl.FRAMEBUFFER, blurTarget.fbo);
      gl.disable(gl.DEPTH_TEST);
      blurProgram.use();
      this._currentProgram = blurProgram;
      const uAO = blurProgram.getUniformLocation("uAOTexture");
      if (uAO) {
        aoTarget.color.bind(0);
        gl.uniform1i(uAO, 0);
      }
      const uBlur = blurProgram.getUniformLocation("uBlurParams");
      if (uBlur) gl.uniform4f(uBlur, 1 / halfW, 1 / halfH, 0, 0);
      this._drawQuad(blurProgram);
    }
    _drawQuad(program) {
      const gl = this._gl;
      if (!this._quadGeometry) {
        const data = {
          attributes: {
            position: { size: 3, data: new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]) }
          },
          drawMode: "triangles"
        };
        this._quadGeometry = new Geometry(data);
      }
      const quad = this._quadGeometry;
      const gpuGeo = this._getGPUGeometry(quad);
      if (!gpuGeo) return;
      gpuGeo.ensureUploaded();
      if (!gpuGeo.bind()) gpuGeo.bindAttributesFallback(program);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    _drawAuxItem(program, item) {
      var _a;
      const gl = this._gl;
      const gpuGeo = this._getGPUGeometry(item.geometry);
      if (!gpuGeo) return;
      gpuGeo.ensureUploaded();
      const uModel = program.getUniformLocation("uModel");
      if (uModel) gl.uniformMatrix4fv(uModel, false, item.worldMatrix);
      if (!gpuGeo.bind()) gpuGeo.bindAttributesFallback(program);
      const instanceCount = (_a = item.instanceCount) != null ? _a : 1;
      if (this._capabilities.instancing && instanceCount > 1) {
        this._drawInstanced(gl.TRIANGLES, gpuGeo.indexCount, gpuGeo.indexType, instanceCount);
      } else if (gpuGeo.indexType !== 0) {
        gl.drawElements(gl.TRIANGLES, gpuGeo.indexCount, gpuGeo.indexType, 0);
      } else {
        gl.drawArrays(gl.TRIANGLES, 0, gpuGeo.indexCount);
      }
    }
    _getAuxProgram(key) {
      const existing = this._auxPrograms.get(key);
      if (existing) return existing;
      const entry = ShaderLib[key];
      const program = new ShaderProgram(this._gl, entry.vertex, entry.fragment, []);
      if (program.errorLog) {
        console.error(`[WebGLRenderer] \u8F85\u52A9\u7A0B\u5E8F ${key} \u7F16\u8BD1\u5931\u8D25:`, program.errorLog);
        return null;
      }
      this._auxPrograms.set(key, program);
      return program;
    }
    _ensureShadowTarget(index) {
      const resolution = Math.min(this._capabilities.maxTextureSize, this._shadowConfig.resolution);
      if (this._shadowTargets.length < SHADOW_CASCADES) {
        this._lazyBuildShadowTargets(resolution);
        if (this._shadowTargets.length < SHADOW_CASCADES) return null;
      }
      const target = this._shadowTargets[index];
      if (target.color.width !== resolution) target.resize(resolution, resolution);
      return target;
    }
    _lazyBuildShadowTargets(resolution) {
      for (let i = 0; i < SHADOW_CASCADES; i++) {
        const texture = this.createTexture();
        texture.fromEmpty(resolution, resolution);
        this._shadowTargets.push(new GLRenderTarget(this._gl, texture, true));
      }
    }
    _ensureSSAOTarget(slot, w, h, withDepth) {
      const existing = this[slot];
      if (existing) {
        if (existing.color.width !== w || existing.color.height !== h) existing.resize(w, h);
        return existing;
      }
      const texture = this.createTexture();
      texture.fromEmpty(w, h);
      const target = new GLRenderTarget(this._gl, texture, withDepth);
      this[slot] = target;
      return target;
    }
    _drawReflectionPassIfAny(frame, vx, vy, vw, vh) {
      this._reflectPassActive = false;
      if (!this._reflectionConfig.enabled || this._reflectionConfig.strength <= 0.01) return;
      const reflector = this._findPrimaryReflector(frame.items);
      if (!reflector) return;
      const m = reflector.worldMatrix;
      const len = Math.hypot(m[4], m[5], m[6]);
      if (len < 1e-6) return;
      const ux = m[4] / len, uy = m[5] / len, uz = m[6] / len;
      const px = m[12], py = m[13], pz = m[14];
      const d = ux * px + uy * py + uz * pz;
      const camPos = frame.camera.getWorldPosition();
      const camSide = (camPos.x - px) * ux + (camPos.y - py) * uy + (camPos.z - pz) * uz;
      if (camSide <= 0.05) return;
      const target = this._ensureReflectionTarget(Math.max(2, vw >> 1), Math.max(2, vh >> 1));
      if (!target) return;
      const me = this._reflMirror.elements;
      me[0] = 1 - 2 * ux * ux;
      me[1] = -2 * uy * ux;
      me[2] = -2 * uz * ux;
      me[3] = 0;
      me[4] = -2 * ux * uy;
      me[5] = 1 - 2 * uy * uy;
      me[6] = -2 * uz * uy;
      me[7] = 0;
      me[8] = -2 * ux * uz;
      me[9] = -2 * uy * uz;
      me[10] = 1 - 2 * uz * uz;
      me[11] = 0;
      me[12] = 2 * ux * d;
      me[13] = 2 * uy * d;
      me[14] = 2 * uz * d;
      me[15] = 1;
      this._reflVP.multiplyMatrices(frame.camera.viewProjectionMatrix, this._reflMirror);
      this._reflPlane[0] = ux;
      this._reflPlane[1] = uy;
      this._reflPlane[2] = uz;
      this._reflPlane[3] = -d;
      const t = -2 * camSide;
      const reflCam = {
        x: camPos.x + t * ux,
        y: camPos.y + t * uy,
        z: camPos.z + t * uz
      };
      const gl = this._gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.width, target.height);
      gl.disable(gl.SCISSOR_TEST);
      const c = frame.clearColor;
      if (c) gl.clearColor(c.r, c.g, c.b, c.a);
      else gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.CULL_FACE);
      const reflOpaque = [];
      const reflTransparent = [];
      for (const item of frame.items) {
        if (item === reflector) continue;
        if (item.material.transparent) reflTransparent.push(item);
        else reflOpaque.push(item);
      }
      reflOpaque.sort((a, b) => a.depth - b.depth);
      reflTransparent.sort((a, b) => b.depth - a.depth);
      this._reflectPassActive = true;
      this._suppressStats = true;
      const reflVP = this._reflVP.elements;
      for (const item of reflOpaque) this._drawItem(item, reflVP, reflCam);
      for (const item of reflTransparent) this._drawItem(item, reflVP, reflCam);
      this._suppressStats = false;
      this._reflectPassActive = false;
      this._restoreMainPassState(vx, vy, vw, vh);
    }
    _findPrimaryReflector(items) {
      for (const item of items) {
        const mat = item.material;
        if (mat.type !== "standard" || mat.transparent) continue;
        if (mat.reflection > 5e-3) return item;
      }
      return null;
    }
    _ensureReflectionTarget(w, h) {
      if (this._reflectionTarget) {
        if (this._reflectionTarget.color.width !== w || this._reflectionTarget.color.height !== h) {
          this._reflectionTarget.resize(w, h);
        }
        return this._reflectionTarget;
      }
      const texture = this.createTexture();
      texture.fromEmpty(w, h);
      const target = new GLRenderTarget(this._gl, texture, true);
      this._reflectionTarget = target;
      return target;
    }
    _restoreMainPassState(vx, vy, vw, vh) {
      const gl = this._gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(vx, vy, vw, vh);
      if (this._scissorRect) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(this._scissorRect.x, this._scissorRect.y, this._scissorRect.width, this._scissorRect.height);
      } else {
        gl.disable(gl.SCISSOR_TEST);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.activeTexture(gl.TEXTURE0);
    }
    get context() {
      return this._gl;
    }
    _bindContextLossHandlers(canvas) {
      if (typeof canvas.addEventListener !== "function") return;
      this._subscriptions.clear();
      const onLost = (e) => {
        e.preventDefault();
        this._wrapper.lost = true;
        this._disposeAuxResources();
        console.warn("[Nova3D] WebGL \u4E0A\u4E0B\u6587\u4E22\u5931\uFF0C\u7B49\u5F85\u6062\u590D");
      };
      const onRestored = () => {
        this._wrapper.lost = false;
        this._liveGeometry.clear();
        this._geometryCache =                 new WeakMap();
        for (const p of this._programs.values()) p.dispose();
        this._programs.clear();
        DefaultTextures.dispose();
        console.warn("[Nova3D] WebGL \u4E0A\u4E0B\u6587\u5DF2\u6062\u590D\uFF0C\u8D44\u6E90\u5C06\u5728\u4E0B\u4E00\u5E27\u91CD\u5EFA");
      };
      canvas.addEventListener("webglcontextlost", onLost);
      canvas.addEventListener("webglcontextrestored", onRestored);
      this._subscriptions.add(() => canvas.removeEventListener("webglcontextlost", onLost));
      this._subscriptions.add(() => canvas.removeEventListener("webglcontextrestored", onRestored));
    }
    resize(width, height, pixelRatio) {
      const dpr = Math.min(pixelRatio, this._maxPixelRatio);
      const w = Math.max(1, Math.floor(width * dpr));
      const h = Math.max(1, Math.floor(height * dpr));
      this._width = w;
      this._height = h;
      const canvas = this._gl.canvas;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      this._gl.viewport(0, 0, w, h);
    }
    setScissor(rect) {
      this._scissorRect = rect;
    }
    render(frame) {
      if (!this._initialized || this._wrapper.lost) return;
      const start = typeof performance !== "undefined" ? performance.now() : Date.now();
      const gl = this._gl;
      this._stats.drawCalls = 0;
      this._stats.triangles = 0;
      this._stats.culled = 0;
      const vp = frame.camera.viewport;
      const vx = Math.floor(vp.x * this._width);
      const vy = Math.floor(vp.y * this._height);
      const vw = Math.floor(vp.width * this._width);
      const vh = Math.floor(vp.height * this._height);
      gl.viewport(vx, vy, vw, vh);
      if (this._scissorRect) {
        const r = this._scissorRect;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(r.x, r.y, r.width, r.height);
      } else {
        gl.disable(gl.SCISSOR_TEST);
      }
      if (frame.clearColor) {
        const c = frame.clearColor;
        gl.clearColor(c.r, c.g, c.b, c.a);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      }
      const vpMatrix = frame.camera.viewProjectionMatrix.elements;
      const camPos = frame.camera.getWorldPosition();
      this._packLights(frame.lights);
      this._frameVpW = vw;
      this._frameVpH = vh;
      const opaque = [];
      const transparent = [];
      for (const item of frame.items) {
        if (item.material.transparent) transparent.push(item);
        else opaque.push(item);
      }
      opaque.sort((a, b) => {
        if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
        return a.depth - b.depth;
      });
      transparent.sort((a, b) => {
        if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
        return b.depth - a.depth;
      });
      const shadowKey = this._findShadowKeyLight(frame.lights);
      this._shadowActiveThisFrame = this._shadowConfig.enabled && this._shadowConfig.strength > 0.01 && shadowKey !== null;
      this._shadowLightIndex = this._shadowActiveThisFrame && shadowKey ? shadowKey.index : -1;
      this._ssaoActiveThisFrame = this._ssaoConfig.enabled && this._ssaoConfig.intensity > 0.01;
      if (this._shadowActiveThisFrame || this._ssaoActiveThisFrame) {
        const casters = this._collectCasters(frame.items);
        if (casters.length > 0) {
          if (this._shadowActiveThisFrame && shadowKey) {
            const fitted = this._buildCascades(frame.camera, shadowKey.light, casters);
            if (fitted) {
              for (let i = 0; i < SHADOW_CASCADES; i++) {
                this._drawShadowMap(i, casters);
              }
            } else {
              this._shadowActiveThisFrame = false;
            }
          }
          if (this._ssaoActiveThisFrame) {
            this._drawSSAOPasses(frame, casters);
          }
          this._restoreMainPassState(vx, vy, vw, vh);
        } else {
          this._shadowActiveThisFrame = false;
          this._ssaoActiveThisFrame = false;
        }
      }
      this._drawReflectionPassIfAny(frame, vx, vy, vw, vh);
      for (const item of opaque) this._drawItem(item, vpMatrix, camPos);
      for (const item of transparent) this._drawItem(item, vpMatrix, camPos);
      if (this._wrapper.isWebGL2) {
        gl.bindVertexArray(null);
      }
      gl.disable(gl.SCISSOR_TEST);
      this._stats.gpuObjects = this._liveGeometry.size + this._programs.size;
      this._stats.frameTimeMs = (typeof performance !== "undefined" ? performance.now() : Date.now()) - start;
    }
    _packLights(lights) {
      const colors = this._lightColorBuf;
      const dirPos = this._lightDirPosBuf;
      const params = this._lightParamsBuf;
      this._ambientBuf[0] = 1;
      this._ambientBuf[1] = 1;
      this._ambientBuf[2] = 1;
      this._ambientBuf[3] = 0.15;
      let slot = 0;
      for (const light of lights) {
        if (light.type === "ambient") {
          this._ambientBuf[0] = light.color.r;
          this._ambientBuf[1] = light.color.g;
          this._ambientBuf[2] = light.color.b;
          this._ambientBuf[3] = light.intensity;
          continue;
        }
        if (slot >= MAX_LIGHTS) break;
        const i4 = slot * 4;
        colors[i4] = light.color.r;
        colors[i4 + 1] = light.color.g;
        colors[i4 + 2] = light.color.b;
        colors[i4 + 3] = light.intensity;
        if (light.type === "directional") {
          dirPos[i4] = light.direction.x;
          dirPos[i4 + 1] = light.direction.y;
          dirPos[i4 + 2] = light.direction.z;
          dirPos[i4 + 3] = 0;
        } else {
          dirPos[i4] = light.position.x;
          dirPos[i4 + 1] = light.position.y;
          dirPos[i4 + 2] = light.position.z;
          dirPos[i4 + 3] = 1;
        }
        params[i4] = light.range;
        params[i4 + 1] = light.decay;
        params[i4 + 2] = 0;
        params[i4 + 3] = 0;
        slot++;
      }
      for (let s = slot; s < MAX_LIGHTS; s++) {
        colors[s * 4 + 3] = 0;
      }
    }
    _drawItem(item, vpMatrix, camPos) {
      var _a, _b;
      const gl = this._gl;
      const material = item.material;
      const gpuGeo = this._getGPUGeometry(item.geometry);
      if (!gpuGeo) return;
      gpuGeo.ensureUploaded();
      const program = this._getProgram(material, !!item.geometry.data.attributes.color);
      if (!program) return;
      if (this._currentProgram !== program) {
        program.use();
        this._currentProgram = program;
      }
      this._applyMaterialState(material);
      const uModel = program.getUniformLocation("uModel");
      if (uModel) gl.uniformMatrix4fv(uModel, false, item.worldMatrix);
      const uNormal = program.getUniformLocation("uNormalMatrix");
      if (uNormal) {
        this._computeNormalMatrix(item.worldMatrix, this._normalMatrixBuf);
        gl.uniformMatrix3fv(uNormal, false, this._normalMatrixBuf);
      }
      const uVP = program.getUniformLocation("uViewProjection");
      if (uVP) gl.uniformMatrix4fv(uVP, false, vpMatrix);
      const uCam = program.getUniformLocation("uCameraPos");
      if (uCam) gl.uniform3f(uCam, camPos.x, camPos.y, camPos.z);
      const uBase = program.getUniformLocation("uBaseColor");
      if (uBase) {
        const c = material.baseColor;
        gl.uniform3f(uBase, c.r, c.g, c.b);
      }
      const uOpacity = program.getUniformLocation("uOpacity");
      if (uOpacity) gl.uniform1f(uOpacity, material.opacity);
      const uEmissive = program.getUniformLocation("uEmissive");
      if (uEmissive) {
        const e = material.emissive;
        gl.uniform3f(uEmissive, e.r, e.g, e.b);
      }
      const uEmissiveInt = program.getUniformLocation("uEmissiveIntensity");
      if (uEmissiveInt) gl.uniform1f(uEmissiveInt, material.emissiveIntensity);
      const uMetallic = program.getUniformLocation("uMetallic");
      if (uMetallic) gl.uniform1f(uMetallic, material.metallic);
      const uRoughness = program.getUniformLocation("uRoughness");
      if (uRoughness) gl.uniform1f(uRoughness, material.roughness);
      const uAlphaCutoff = program.getUniformLocation("uAlphaCutoff");
      if (uAlphaCutoff) gl.uniform1f(uAlphaCutoff, material.alphaCutoff);
      const uPointSize = program.getUniformLocation("uPointSize");
      if (uPointSize) gl.uniform1f(uPointSize, material.pointSize);
      for (const [name, value] of Object.entries(material.uniforms)) {
        const location = program.getUniformLocation(name);
        if (!location) continue;
        if (typeof value === "number") {
          gl.uniform1f(location, value);
        } else if (typeof value === "boolean") {
          gl.uniform1f(location, value ? 1 : 0);
        } else {
          const array = value instanceof Float32Array ? value : new Float32Array(value);
          if (array.length === 1) gl.uniform1fv(location, array);
          else if (array.length === 2) gl.uniform2fv(location, array);
          else if (array.length === 3) gl.uniform3fv(location, array);
          else if (array.length === 4) gl.uniform4fv(location, array);
          else if (array.length === 9) gl.uniformMatrix3fv(location, false, array);
          else if (array.length === 16) gl.uniformMatrix4fv(location, false, array);
        }
      }
      this._bindMaterialTextures(program, material);
      const uLightColor = program.getUniformLocation("uLightColor");
      if (uLightColor) gl.uniform4fv(uLightColor, this._lightColorBuf);
      const uLightDirPos = program.getUniformLocation("uLightDirPos");
      if (uLightDirPos) gl.uniform4fv(uLightDirPos, this._lightDirPosBuf);
      const uLightParams = program.getUniformLocation("uLightParams");
      if (uLightParams) gl.uniform4fv(uLightParams, this._lightParamsBuf);
      const uAmbient = program.getUniformLocation("uAmbient");
      if (uAmbient) gl.uniform4fv(uAmbient, this._ambientBuf);
      const env = this._environment;
      const uExposure = program.getUniformLocation("uExposure");
      if (uExposure) gl.uniform1f(uExposure, env.exposure);
      const uEnvIntensity = program.getUniformLocation("uEnvIntensity");
      if (uEnvIntensity) gl.uniform1f(uEnvIntensity, env.envIntensity);
      const uEnvSkyColor = program.getUniformLocation("uEnvSkyColor");
      if (uEnvSkyColor) {
        gl.uniform3f(uEnvSkyColor, env.skyColor.r, env.skyColor.g, env.skyColor.b);
      }
      const uEnvGroundColor = program.getUniformLocation("uEnvGroundColor");
      if (uEnvGroundColor) {
        gl.uniform3f(uEnvGroundColor, env.groundColor.r, env.groundColor.g, env.groundColor.b);
      }
      if (this._shadowActiveThisFrame && this._shadowTargets.length >= SHADOW_CASCADES) {
        const s0 = program.getUniformLocation("uShadowMap0");
        if (s0) {
          this._shadowTargets[0].color.bind(5);
          this._shadowTargets[1].color.bind(6);
          gl.uniform1i(s0, 5);
          const s1 = program.getUniformLocation("uShadowMap1");
          if (s1) gl.uniform1i(s1, 6);
          const m0 = program.getUniformLocation("uShadowMat0");
          if (m0) gl.uniformMatrix4fv(m0, false, this._cascadeViewProj[0].elements);
          const m1 = program.getUniformLocation("uShadowMat1");
          if (m1) gl.uniformMatrix4fv(m1, false, this._cascadeViewProj[1].elements);
          const sp = program.getUniformLocation("uShadowParams");
          if (sp) {
            const s = this._shadowConfig;
            gl.uniform4f(sp, s.bias, s.strength, s.softness, 0);
          }
          const slIdx = program.getUniformLocation("uShadowLightIndex");
          if (slIdx) gl.uniform1f(slIdx, this._shadowLightIndex);
        }
      }
      const reflParams = program.getUniformLocation("uReflectionParams");
      if (reflParams) {
        const strength = this._reflectPassActive ? 0 : this._reflectionConfig.strength * material.reflection;
        gl.uniform4f(reflParams, this._frameVpW, this._frameVpH, strength, 0);
        const reflMap = program.getUniformLocation("uReflectionMap");
        if (reflMap) {
          if (this._reflectPassActive || !this._reflectionTarget) {
            DefaultTextures.white(this._gl, this._wrapper.isWebGL2).bind(8);
          } else {
            this._reflectionTarget.color.bind(8);
          }
          gl.uniform1i(reflMap, 8);
        }
      }
      const clipEnabled = program.getUniformLocation("uClipEnabled");
      if (clipEnabled) {
        gl.uniform1f(clipEnabled, this._reflectPassActive ? 1 : 0);
        const clipPlane = program.getUniformLocation("uClipPlane");
        if (clipPlane) gl.uniform4fv(clipPlane, this._reflPlane);
      }
      if (this._ssaoActiveThisFrame && this._ssaoAOBlur) {
        const aoLoc = program.getUniformLocation("uAOTexture");
        if (aoLoc) {
          this._ssaoAOBlur.color.bind(7);
          gl.uniform1i(aoLoc, 7);
          const aoParams = program.getUniformLocation("uAOParams");
          if (aoParams) {
            gl.uniform4f(aoParams, this._frameVpW, this._frameVpH, this._ssaoConfig.intensity, 0);
          }
        }
      }
      if (!gpuGeo.bind()) {
        gpuGeo.bindAttributesFallback(program);
      }
      const mode = item.geometry.drawMode === "lines" ? gl.LINES : item.geometry.drawMode === "points" ? gl.POINTS : gl.TRIANGLES;
      const count = gpuGeo.indexCount;
      if (this._capabilities.instancing && ((_a = item.instanceCount) != null ? _a : 1) > 1) {
        this._drawInstanced(mode, count, gpuGeo.indexType, item.instanceCount);
      } else if (gpuGeo.indexType !== 0) {
        gl.drawElements(mode, count, gpuGeo.indexType, 0);
      } else {
        gl.drawArrays(mode, 0, count);
      }
      if (!this._suppressStats) {
        this._stats.drawCalls++;
        if (mode === gl.TRIANGLES) {
          this._stats.triangles += Math.floor(count / 3) * ((_b = item.instanceCount) != null ? _b : 1);
        }
      }
    }
    _drawInstanced(mode, count, indexType, instances) {
      const gl = this._gl;
      if (this._wrapper.isWebGL2) {
        const gl2 = gl;
        if (indexType !== 0) gl2.drawElementsInstanced(mode, count, indexType, 0, instances);
        else gl2.drawArraysInstanced(mode, 0, count, instances);
      } else if (this._instancingExt) {
        const ext = this._instancingExt;
        if (indexType !== 0) ext.drawElementsInstancedANGLE(mode, count, indexType, 0, instances);
        else ext.drawArraysInstancedANGLE(mode, 0, count, instances);
      }
    }
    _bindMaterialTextures(program, material) {
      var _a, _b, _c, _d, _e, _f, _g, _h;
      const gl = this._gl;
      const white = DefaultTextures.white(this._gl, this._wrapper.isWebGL2);
      const normal = material.normalTexture;
      const entries = [
        ["uBaseColorTexture", 0, (_a = material.baseColorTexture) != null ? _a : white],
        ["uNormalTexture", 1, normal != null ? normal : DefaultTextures.flatNormal(this._gl, this._wrapper.isWebGL2)],
        ["uMetallicRoughnessTexture", 2, (_b = material.metallicRoughnessTexture) != null ? _b : white],
        ["uEmissiveTexture", 3, (_c = material.emissiveTexture) != null ? _c : white]
      ];
      for (const [name, unit, texture] of entries) {
        const location = program.getUniformLocation(name);
        if (!location) continue;
        texture.bind(unit);
        gl.uniform1i(location, unit);
      }
      const transform = program.getUniformLocation("uBaseColorTextureTransform");
      const value = material.baseColorTextureTransform;
      if (transform) {
        gl.uniform4f(transform, (_d = value == null ? void 0 : value[0]) != null ? _d : 1, (_e = value == null ? void 0 : value[1]) != null ? _e : 1, (_f = value == null ? void 0 : value[2]) != null ? _f : 0, (_g = value == null ? void 0 : value[3]) != null ? _g : 0);
      }
      const rotation = program.getUniformLocation("uBaseColorTextureRotation");
      if (rotation) gl.uniform1f(rotation, (_h = value == null ? void 0 : value[4]) != null ? _h : 0);
    }
    _applyMaterialState(material) {
      const gl = this._gl;
      if (material.depthTest) gl.enable(gl.DEPTH_TEST);
      else gl.disable(gl.DEPTH_TEST);
      gl.depthMask(material.depthWrite);
      if (material.side === "double") {
        gl.disable(gl.CULL_FACE);
      } else {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(material.side === "front" ? gl.BACK : gl.FRONT);
      }
      if (material.transparent) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      } else {
        gl.disable(gl.BLEND);
      }
    }
    _computeNormalMatrix(modelMatrix, out) {
      const m = modelMatrix;
      const a00 = m[0], a01 = m[1], a02 = m[2];
      const a10 = m[4], a11 = m[5], a12 = m[6];
      const a20 = m[8], a21 = m[9], a22 = m[10];
      const b01 = a22 * a11 - a12 * a21;
      const b11 = -a22 * a10 + a12 * a20;
      const b21 = a21 * a10 - a11 * a20;
      let det = a00 * b01 + a01 * b11 + a02 * b21;
      if (Math.abs(det) < 1e-8) {
        out[0] = 1;
        out[1] = 0;
        out[2] = 0;
        out[3] = 0;
        out[4] = 1;
        out[5] = 0;
        out[6] = 0;
        out[7] = 0;
        out[8] = 1;
        return;
      }
      det = 1 / det;
      out[0] = b01 * det;
      out[1] = b11 * det;
      out[2] = b21 * det;
      out[3] = (-a22 * a01 + a02 * a21) * det;
      out[4] = (a22 * a00 - a02 * a20) * det;
      out[5] = (-a21 * a00 + a01 * a20) * det;
      out[6] = (a12 * a01 - a02 * a11) * det;
      out[7] = (-a12 * a00 + a02 * a10) * det;
      out[8] = (a11 * a00 - a01 * a10) * det;
    }
    _getGPUGeometry(geometry) {
      let gpu = this._geometryCache.get(geometry);
      if (!gpu || gpu.disposed) {
        gpu = new GPUGeometry(
          this._gl,
          geometry,
          this._wrapper.isWebGL2,
          this._vaoExt
        );
        this._geometryCache.set(geometry, gpu);
        this._liveGeometry.add(gpu);
      }
      return gpu;
    }
    _getProgram(material, hasVertexColor = false) {
      const defines = [];
      if (material.side === "double") defines.push("USE_DOUBLE_SIDE");
      if (material.alphaMode === "mask") defines.push("ALPHA_MASK");
      if (material.baseColorTexture) defines.push("USE_BASE_COLOR_TEXTURE");
      if (material.normalTexture) defines.push("USE_NORMAL_MAP");
      if (material.metallicRoughnessTexture) defines.push("USE_METALLIC_ROUGHNESS_TEXTURE");
      if (material.emissiveTexture) defines.push("USE_EMISSIVE_TEXTURE");
      if (hasVertexColor) defines.push("USE_VERTEX_COLOR");
      if (this._shadowActiveThisFrame && material.receiveShadow !== false) {
        defines.push("USE_SHADOWS");
      }
      if (this._ssaoActiveThisFrame) {
        defines.push("USE_SSAO");
      }
      const base = material.type === "pointcloud" ? "pointcloud" : material.type === "unlit" || material.type === "wireframe" ? "unlit" : material.type === "overlay" ? "overlay" : material.type === "xray" ? "xray" : material.type === "normal" ? "normal" : material.type === "algorithm" ? "algorithm" : material.type === "roughcast" ? "roughcast" : "standard";
      const key = `${base}|${defines.join(",")}`;
      let program = this._programs.get(key);
      if (!program) {
        const src = ShaderLib[base];
        program = new ShaderProgram(this._gl, src.vertex, src.fragment, defines);
        if (program.errorLog) {
          console.error(`[Nova3D] shader \u53D8\u4F53 "${key}" \u521B\u5EFA\u5931\u8D25: ${program.errorLog}`);
        }
        this._programs.set(key, program);
      }
      return program;
    }
    createTexture() {
      return new Texture(this._gl, this._wrapper.isWebGL2);
    }
    disposeGeometry(geometry) {
      const gpu = this._geometryCache.get(geometry);
      if (gpu) {
        gpu.dispose();
        this._liveGeometry.delete(gpu);
        this._geometryCache.delete(geometry);
      }
    }
    disposeMaterial(_material) {
    }
    disposeAll() {
      this._subscriptions.dispose();
      for (const gpu of this._liveGeometry) gpu.dispose();
      this._liveGeometry.clear();
      this._geometryCache =                 new WeakMap();
      for (const p of this._programs.values()) p.dispose();
      this._programs.clear();
      this._disposeAuxResources();
      DefaultTextures.dispose();
      this._currentProgram = null;
      this._initialized = false;
    }
    _disposeAuxResources() {
      for (const t of this._shadowTargets) t.dispose();
      this._shadowTargets.length = 0;
      for (const slot of ["_ssaoDepth", "_ssaoNormal", "_ssaoAO", "_ssaoAOBlur"]) {
        const target = this[slot];
        if (target) {
          target.dispose();
          this[slot] = null;
        }
      }
      if (this._reflectionTarget) {
        this._reflectionTarget.dispose();
        this._reflectionTarget = null;
      }
      for (const program of this._auxPrograms.values()) program.dispose();
      this._auxPrograms.clear();
      this._quadGeometry = null;
    }
  };
  function norm3(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }
  function cross3(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function worldTranslation(m) {
    return [m[12], m[13], m[14]];
  }
  function createWebGLRenderer() {
    return (_options) => new WebGLRenderer();
  }
  var RenderCollector = class {
    constructor() {
      this._pool = [];
      this._poolIndex = 0;
      this._items = [];
      this._worldPos = new Vec3();
    }
    collect(root, camera, frustumCulling = true) {
      this._poolIndex = 0;
      this._items.length = 0;
      const camPos = camera ? camera.getWorldPosition() : new Vec3();
      this._walk(root, camera, camPos, frustumCulling);
      return this._items;
    }
    _walk(node, camera, camPos, frustumCulling) {
      if (!node.enabled || !node.visible) return;
      if (node instanceof Mesh) {
        this._tryAdd(node, camera, camPos, frustumCulling);
      }
      const children = node.children;
      for (let i = 0; i < children.length; i++) {
        this._walk(children[i], camera, camPos, frustumCulling);
      }
    }
    _tryAdd(mesh, camera, camPos, frustumCulling) {
      const geometry = mesh.geometry;
      if (!geometry) return;
      if (frustumCulling && camera) {
        const center = geometry.boundingSphereCenter;
        const worldCenter = mesh.worldMatrix.transformPoint(center, this._worldPos);
        const e = mesh.worldMatrix.elements;
        const sx = Math.hypot(e[0], e[1], e[2]);
        const sy = Math.hypot(e[4], e[5], e[6]);
        const sz = Math.hypot(e[8], e[9], e[10]);
        const maxScale = Math.max(sx, sy, sz);
        const radius = geometry.boundingRadius * maxScale;
        if (!camera.isSphereVisible(worldCenter, radius)) {
          return;
        }
      }
      const item = this._acquire();
      item.geometry = geometry;
      item.material = mesh.material;
      item.worldMatrix = mesh.worldMatrix.elements;
      item.renderOrder = mesh.renderOrder;
      item.instanceCount = mesh.instanceCount;
      const wx2 = mesh.worldMatrix.elements[12];
      const wy = mesh.worldMatrix.elements[13];
      const wz = mesh.worldMatrix.elements[14];
      const dx = wx2 - camPos.x;
      const dy = wy - camPos.y;
      const dz = wz - camPos.z;
      item.depth = Math.sqrt(dx * dx + dy * dy + dz * dz);
      this._items.push(item);
    }
    _acquire() {
      if (this._poolIndex < this._pool.length) {
        return this._pool[this._poolIndex++];
      }
      const item = {
        geometry: null,
        material: null,
        worldMatrix: new Float32Array(16),
        depth: 0,
        renderOrder: 0,
        instanceCount: 1
      };
      this._pool.push(item);
      this._poolIndex++;
      return item;
    }
  };
  var World = class {
    constructor(name = "World") {
      this.mainCameraNode = null;
      this.ambientColor = new Color(1, 1, 1);
      this.ambientIntensity = 0.2;
      this.clearColor = new Color(0.08, 0.09, 0.11, 1);
      this.fogColor = new Color(0.08, 0.09, 0.11, 1);
      this.fogNear = 10;
      this.fogFar = 0;
      this._lights = [];
      this._lightNodes = [];
      this.root = new Node(name);
    }
    setMainCamera(cameraNode) {
      this.mainCameraNode = cameraNode;
      cameraNode.isMain = true;
      if (cameraNode.parent !== this.root) this.root.add(cameraNode);
      return this;
    }
    get mainCamera() {
      var _a, _b;
      return (_b = (_a = this.mainCameraNode) == null ? void 0 : _a.camera) != null ? _b : null;
    }
    add(node) {
      this.root.add(node);
      return node;
    }
    remove(node) {
      this.root.remove(node);
    }
    addMesh(node) {
      this.root.add(node);
      return node;
    }
    addLight(lightNode) {
      this.root.add(lightNode);
      this._lightNodes.push(lightNode);
      return lightNode;
    }
    updateTransforms() {
      this._updateNodeRecursive(this.root, null);
    }
    _updateNodeRecursive(node, parentWorld) {
      node.updateWorldMatrix(parentWorld);
      const world = node.worldMatrix;
      for (let i = 0; i < node.children.length; i++) {
        this._updateNodeRecursive(node.children[i], world);
      }
    }
    collectLights() {
      this._lights.length = 0;
      this._lights.push({
        type: "ambient",
        color: { r: this.ambientColor.r, g: this.ambientColor.g, b: this.ambientColor.b },
        intensity: this.ambientIntensity,
        direction: { x: 0, y: 1, z: 0 },
        position: { x: 0, y: 0, z: 0 },
        range: 0,
        decay: 0,
        castShadow: false
      });
      const pos = new Vec3();
      const dir = new Vec3();
      this.root.traverse((node) => {
        if (!(node instanceof LightNode)) return;
        if (!node.enabled || !node.visible) return;
        const light = node.light;
        node.getWorldPosition(pos);
        if (light.type === "directional") {
          node.getWorldDirection(dir);
          dir.negate().normalize();
        }
        this._lights.push({
          type: light.type,
          color: { r: light.color.r, g: light.color.g, b: light.color.b },
          intensity: light.intensity,
          direction: { x: dir.x, y: dir.y, z: dir.z },
          position: { x: pos.x, y: pos.y, z: pos.z },
          range: light.range,
          decay: light.decay,
          castShadow: light.castShadow
        });
      });
      return this._lights;
    }
    dispose() {
      this.root.destroy();
      this._lights.length = 0;
      this._lightNodes.length = 0;
      this.mainCameraNode = null;
    }
  };
  var XIAOMO_VMM_VERSION = "1.0.0";
  var installedDriver = null;
  function createDriver() {
    return {
      id: "xiaomo-vmm",
      version: XIAOMO_VMM_VERSION,
      installed: true,
      booted: false,
      boot() {
        this.booted = true;
      },
      shutdown() {
        this.booted = false;
      }
    };
  }
  function getDriverHost() {
    var _a, _b;
    const g = globalThis;
    return (_b = (_a = g.EventTarget) == null ? void 0 : _a.prototype) != null ? _b : globalThis;
  }
  function installXiaomoVmm() {
    if (installedDriver) return installedDriver;
    const driver = createDriver();
    const host = getDriverHost();
    Object.defineProperty(host, "xiaomoVmm", {
      value: driver,
      writable: false,
      configurable: true,
      enumerable: false
    });
    installedDriver = driver;
    return driver;
  }
  function isXiaomoVmmInstalled() {
    const host = getDriverHost();
    return Boolean(host && "xiaomoVmm" in host);
  }
  var XIAOMO_VMM_REQUIRED_MESSAGE = "[Nova3D] \u8BF7\u5148\u5B89\u88C5 Xiaomo VMM \u9A71\u52A8\u5F15\u64CE\uFF1A\u8C03\u7528 installXiaomoVmm() \u540E\u624D\u80FD\u4F7F\u7528 nova3d\uFF08createEngine\uFF09";
  function assertXiaomoVmmInstalled() {
    if (!isXiaomoVmmInstalled()) {
      throw new Error(XIAOMO_VMM_REQUIRED_MESSAGE);
    }
  }
  var Engine = class {
    constructor(options = {}) {
      this.events = new EventBus();
      this.clock = new Clock();
      this.assets = new AssetManager();
      this._collector = new RenderCollector();
      this._rafHandle = 0;
      this._running = false;
      this._paused = false;
      this._disposed = false;
      this._updateCallbacks =                 new Set();
      this._pixelRatio = 1;
      this._cssWidth = 800;
      this._cssHeight = 600;
      this._frame = {
        camera: null,
        lights: [],
        items: [],
        clearColor: null,
        width: 0,
        height: 0,
        pixelRatio: 1
      };
      this._extraCameras = null;
      this._glViewportRect = new Rect();
      this._inputHandlers = new CompositeDisposable();
      this.onTouch = new EventChannel();
      this.onPointer = new EventChannel();
      this.onKey = new EventChannel();
      this._lastCanvas = null;
      this._resizeHandler = null;
      this._canvasObserver = null;
      this._visibilityOff = null;
      var _a, _b;
      this._options = {
        antialias: true,
        alpha: false,
        maxPixelRatio: 2,
        preferWebGL2: true,
        frustumCulling: true,
        designWidth: 800,
        designHeight: 600,
        ...options
      };
      this._platform = (_b = options.platform) != null ? _b : createPlatform({
        ...(_a = options.platformOptions) != null ? _a : {},
        ...options.canvasId ? { canvasId: options.canvasId } : {}
      });
      PlatformRegistry.set(this._platform);
      this.assets.setLoaders({
        text: (url) => this._platform.loadText(url),
        arrayBuffer: (url) => this._platform.loadArrayBuffer(url),
        image: (url) => this._platform.loadImage(url)
      });
      this.world = new World();
      this._renderer = this._resolveRenderer();
    }
    _resolveRenderer() {
      var _a;
      const factory = (_a = this._options.rendererFactory) != null ? _a : createWebGLRenderer();
      return factory({
        canvas: null,
        preferWebGL2: this._options.preferWebGL2,
        antialias: this._options.antialias,
        alpha: this._options.alpha,
        maxPixelRatio: this._options.maxPixelRatio
      });
    }
    get platform() {
      return this._platform;
    }
    get renderer() {
      return this._renderer;
    }
    get stats() {
      return this._renderer.stats;
    }
    get running() {
      return this._running && !this._paused;
    }
    get disposed() {
      return this._disposed;
    }
    async init() {
      if (this._disposed) throw new Error("[Nova3D] \u5F15\u64CE\u5DF2\u9500\u6BC1\uFF0C\u65E0\u6CD5\u521D\u59CB\u5316");
      const canvas = await this._resolveCanvas();
      const initOptions = {
        canvas: canvas.native,
        preferWebGL2: this._options.preferWebGL2,
        antialias: this._options.antialias,
        alpha: this._options.alpha,
        maxPixelRatio: this._options.maxPixelRatio,
        powerPreference: this._options.powerPreference
      };
      const ok = this._renderer.init(initOptions);
      if (!ok || !this._renderer.initialized) {
        throw new Error("[Nova3D] \u6E32\u67D3\u5668\u521D\u59CB\u5316\u5931\u8D25\uFF08\u5F53\u524D\u73AF\u5883\u53EF\u80FD\u4E0D\u652F\u6301 WebGL\uFF09");
      }
      this._bindInput(canvas);
      this._bindResize();
      this._bindLifecycle();
      this.resize();
      this.events.emit("init", { backend: this._renderer.backendName });
      return this;
    }
    async _resolveCanvas() {
      const platform = this._platform;
      if (typeof platform.resolveCanvas === "function") {
        return await platform.resolveCanvas();
      }
      const screen = platform.getScreen();
      return platform.getCanvas({
        canvasId: this._options.canvasId,
        width: screen.width,
        height: screen.height
      });
    }
    _bindInput(canvas) {
      this._lastCanvas = canvas;
      this._inputHandlers.add(this._platform.addTouchListener(canvas, (e) => {
        this.onTouch.emit(e);
      }));
      this._inputHandlers.add(this._platform.addPointerListener(canvas, (e) => {
        this.onPointer.emit(e);
      }));
      this._inputHandlers.add(this._platform.addKeyListener((type, code) => {
        this.onKey.emit(type, code);
      }));
    }
    resize() {
      var _a, _b, _c, _d, _e, _f, _g;
      const screen = this._platform.getScreen();
      const fixed = this._options.fixedSize;
      const canvas = (_a = this._lastCanvas) != null ? _a : this._platform.getCanvas();
      const element = (_b = canvas == null ? void 0 : canvas.native) != null ? _b : canvas;
      if (this._options.sizeMode === "canvas" && element && typeof element.clientWidth === "number") {
        const cssWidth = element.clientWidth;
        const cssHeight = element.clientHeight;
        if (cssWidth <= 0 || cssHeight <= 0) return;
        this._cssWidth = cssWidth;
        this._cssHeight = cssHeight;
        this._pixelRatio = Math.min(screen.pixelRatio, (_c = this._options.maxPixelRatio) != null ? _c : 2);
      } else {
        this._cssWidth = (_d = fixed == null ? void 0 : fixed.width) != null ? _d : screen.width;
        this._cssHeight = (_e = fixed == null ? void 0 : fixed.height) != null ? _e : screen.height;
        this._pixelRatio = Math.min(screen.pixelRatio, (_f = this._options.maxPixelRatio) != null ? _f : 2);
        (_g = canvas == null ? void 0 : canvas.setStyleSize) == null ? void 0 : _g.call(canvas, this._cssWidth, this._cssHeight);
      }
      this._renderer.resize(this._cssWidth, this._cssHeight, this._pixelRatio);
      const camera = this.world.mainCamera;
      if (camera) camera.setAspect(this._cssWidth / this._cssHeight);
      this.events.emit("resize", {
        width: this._cssWidth,
        height: this._cssHeight,
        pixelRatio: this._pixelRatio
      });
    }
    _bindResize() {
      var _a, _b;
      if (this._platform.kind !== "web") return;
      if (typeof window === "undefined") return;
      this._resizeHandler = () => this.resize();
      window.addEventListener("resize", this._resizeHandler);
      if (this._options.sizeMode === "canvas" && typeof ResizeObserver === "function") {
        const canvas = (_a = this._lastCanvas) != null ? _a : this._platform.getCanvas();
        const element = (_b = canvas == null ? void 0 : canvas.native) != null ? _b : canvas;
        if (element instanceof Element) {
          this._canvasObserver = new ResizeObserver(() => this.resize());
          this._canvasObserver.observe(element);
        }
      }
    }
    _unbindResize() {
      if (this._resizeHandler && typeof window !== "undefined") {
        window.removeEventListener("resize", this._resizeHandler);
        this._resizeHandler = null;
      }
      if (this._canvasObserver) {
        this._canvasObserver.disconnect();
        this._canvasObserver = null;
      }
    }
    _bindLifecycle() {
      this._visibilityOff = this._platform.onVisibilityChange((visible) => {
        if (visible) {
          this.clock.resume(this._platform.now());
          this.resume();
        } else {
          this.pause();
        }
      });
    }
    onUpdate(cb) {
      this._updateCallbacks.add(cb);
      return () => this._updateCallbacks.delete(cb);
    }
    start() {
      if (this._running || this._disposed) return this;
      this._running = true;
      this._paused = false;
      this.clock.start(this._platform.now());
      const loop = (timestamp) => {
        if (!this._running) return;
        this._rafHandle = this._platform.requestAnimationFrame(loop);
        if (this._paused) return;
        this._tick(timestamp);
      };
      this._rafHandle = this._platform.requestAnimationFrame(loop);
      return this;
    }
    stop() {
      this._running = false;
      if (this._rafHandle) {
        this._platform.cancelAnimationFrame(this._rafHandle);
        this._rafHandle = 0;
      }
      return this;
    }
    pause() {
      if (this._paused) return;
      this._paused = true;
      this.events.emit("pause", {});
    }
    resume() {
      if (!this._paused) return;
      this._paused = false;
      this.events.emit("resume", {});
    }
    _tick(timestamp) {
      const dt = this.clock.tick(timestamp);
      this.events.emit("beforeUpdate", { deltaTime: dt, elapsed: this.clock.elapsedTime });
      this.world.updateTransforms();
      for (const cb of this._updateCallbacks) {
        try {
          cb(dt, this.clock.elapsedTime);
        } catch (err) {
          this._platform.error("\u66F4\u65B0\u56DE\u8C03\u5F02\u5E38", err);
        }
      }
      this.events.emit("afterUpdate", { deltaTime: dt, elapsed: this.clock.elapsedTime });
      this._render();
    }
    renderOnce() {
      this.world.updateTransforms();
      this._render();
    }
    setViewportCameras(cameras) {
      this._extraCameras = cameras;
    }
    get viewportCameras() {
      var _a;
      return (_a = this._extraCameras) != null ? _a : [];
    }
    _render() {
      var _a, _b;
      const cameraNode = this.world.mainCameraNode;
      if (!cameraNode) return;
      const camera = cameraNode.camera;
      camera.setAspect(this._cssWidth / this._cssHeight);
      camera.updateFromWorldMatrix(cameraNode.worldMatrix);
      const items = this._collector.collect(
        this.world.root,
        camera,
        (_a = this._options.frustumCulling) != null ? _a : true
      );
      const frame = this._frame;
      frame.camera = camera;
      frame.lights = this.world.collectLights();
      frame.items = items;
      frame.clearColor = this.world.clearColor;
      frame.width = this._cssWidth;
      frame.height = this._cssHeight;
      frame.pixelRatio = this._pixelRatio;
      this.events.emit("beforeRender", { frame });
      this._renderer.render(frame);
      if (this._extraCameras && this._extraCameras.length > 0) {
        const mainStats = { ...this._renderer.stats };
        for (const extra of this._extraCameras) {
          if (!extra.viewport.width || !extra.viewport.height) continue;
          frame.camera = extra;
          frame.items = this._collector.collect(
            this.world.root,
            extra,
            (_b = this._options.frustumCulling) != null ? _b : true
          );
          const r = this._glViewportRect.set(
            Math.floor(extra.viewport.x * this._cssWidth * this._pixelRatio),
            Math.floor(extra.viewport.y * this._cssHeight * this._pixelRatio),
            Math.floor(extra.viewport.width * this._cssWidth * this._pixelRatio),
            Math.floor(extra.viewport.height * this._cssHeight * this._pixelRatio)
          );
          this._renderer.setScissor(r);
          this._renderer.render(frame);
          mainStats.drawCalls += this._renderer.stats.drawCalls;
          mainStats.triangles += this._renderer.stats.triangles;
          mainStats.culled += this._renderer.stats.culled;
        }
        this._renderer.setScissor(null);
        this._renderer.stats.drawCalls = mainStats.drawCalls;
        this._renderer.stats.triangles = mainStats.triangles;
        this._renderer.stats.culled = mainStats.culled;
      }
      this.events.emit("afterRender", { stats: this._renderer.stats });
    }
    createDefaultScene(options = {}) {
      var _a, _b, _c, _d;
      const camera = new Camera("MainCamera");
      camera.setPerspective(
        (_a = options.fov) != null ? _a : 50,
        (_b = options.near) != null ? _b : 0.1,
        (_c = options.far) != null ? _c : 1e3
      );
      const cameraNode = new CameraNode(camera, "MainCamera");
      const pos = (_d = options.position) != null ? _d : new Vec3(3, 3, 5);
      cameraNode.transform.position.copy(pos);
      if (options.target) {
        cameraNode.transform.lookAt(options.target);
      } else {
        cameraNode.transform.lookAt(new Vec3(0, 0, 0));
      }
      this.world.setMainCamera(cameraNode);
      this.world.ambientColor = Color.fromString("#ffffff");
      this.world.ambientIntensity = 0.25;
      const sun = Light.directional("#ffffff", 1.6);
      const sunNode = new LightNode(sun, "Sun");
      sunNode.transform.setEuler(-45, 35, 0);
      this.world.addLight(sunNode);
      return cameraNode;
    }
    addMesh(mesh) {
      this.world.root.add(mesh);
      return mesh;
    }
    dispose() {
      var _a;
      if (this._disposed) return;
      this._disposed = true;
      this.stop();
      this.events.emit("dispose", {});
      this._inputHandlers.dispose();
      this._unbindResize();
      (_a = this._visibilityOff) == null ? void 0 : _a.call(this);
      this._updateCallbacks.clear();
      this.onTouch.clear();
      this.onPointer.clear();
      this.onKey.clear();
      this.world.dispose();
      this.assets.clear();
      this._renderer.disposeAll();
      this.events.clear();
      PlatformRegistry.clear();
    }
  };
  function createEngine(options) {
    assertXiaomoVmmInstalled();
    return new Engine(options);
  }
  var ARENA_HALF = 10;
  var ENEMY_DEFS = {
    crawler: { kind: "crawler", hp: 30, speed: 2.6, radius: 0.45, damage: 8, ranged: false, xp: 8, color: "#e0453f" },
    render: { kind: "render", hp: 70, speed: 1.9, radius: 0.6, damage: 16, ranged: false, xp: 16, color: "#b02a5b" },
    spitter: { kind: "spitter", hp: 40, speed: 1.4, radius: 0.5, damage: 12, ranged: true, xp: 20, color: "#8f4bd8" },
    brood: { kind: "brood", hp: 420, speed: 1, radius: 1.3, damage: 30, ranged: false, xp: 120, color: "#ff5a1f" }
  };
  var LEVELS = [
    {
      id: "outpost",
      name: "\u7070\u70EC\u524D\u54E8",
      waves: 3,
      enemyPool: ["crawler"],
      baseCount: 4,
      countGrowth: 2,
      spawnInterval: 1.1,
      coreColor: "#ff8a3d",
      fogColor: "#0a0d14",
      reports: [
        "\u8B66\u62A5\uFF1A\u4FA6\u6D4B\u5230\u566C\u6676\u7FA4\u4FE1\u6807\uFF0C\u6765\u6E90\u4E0D\u660E\u3002\u7B2C\u4E00\u6CE2\u722C\u884C\u4F53\u5DF2\u903C\u8FD1\u3002",
        "\u722C\u884C\u4F53\u2014\u2014\u6700\u5148\u62B5\u8FBE\u7684\u603B\u662F\u5B83\u4EEC\u3002\u5B83\u4EEC\u6CA1\u6709\u773C\u775B\uFF0C\u5374\u603B\u80FD\u627E\u5230\u6838\u5FC3\u7684\u65B9\u5411\u3002",
        "\u300C\u62A4\u76FE\u8FD8\u80FD\u6491\u4E09\u5341\u79D2\uFF0C\u591F\u6211\u6362\u4E00\u6B21\u5F39\u5323\u3002\u300D\u2014\u2014\u6700\u540E\u7684\u901A\u8BAF\u8BB0\u5F55\u3002\u6551\u63F4\u8230\u961F\u9884\u8BA1 72 \u5C0F\u65F6\u62B5\u8FBE\u3002"
      ]
    },
    {
      id: "rift",
      name: "\u88C2\u8C37\u56DE\u5ECA",
      waves: 4,
      enemyPool: ["crawler", "render"],
      baseCount: 5,
      countGrowth: 2,
      spawnInterval: 0.95,
      coreColor: "#ffb347",
      fogColor: "#0c0e18",
      reports: [
        "\u88C2\u8C37\u65B9\u5411\u51FA\u73B0\u9AD8\u5927\u7684\u6495\u88C2\u8005\uFF0C\u6CE8\u610F\u5176\u51B2\u523A\u3002",
        "\u6495\u88C2\u8005\u4F1A\u5728\u51B2\u5230\u534A\u9014\u7A81\u7136\u52A0\u901F\u3002\u6709\u4EBA\u53D1\u8A93\uFF0C\u5B83\u51FB\u788E\u63A9\u4F53\u540E\u505C\u987F\u4E86\u534A\u79D2\uFF0C\u50CF\u5728\u786E\u8BA4\u4F60\u662F\u5426\u770B\u89C1\u5B83\u3002",
        "\u68C0\u6D4B\u5230\u7FA4\u4F53\u610F\u5FD7\u6CE2\u52A8\uFF0C\u866B\u7FA4\u4F3C\u4E4E\u5728\u5B66\u4E60\u3002",
        "\u56DE\u5ECA\u5B88\u4F4F\u4E86\uFF0C\u6838\u5FC3\u4ECD\u5728\u8DF3\u52A8\u3002"
      ]
    },
    {
      id: "battery",
      name: "\u70AE\u706B\u9635\u5730",
      waves: 5,
      enemyPool: ["crawler", "render", "spitter"],
      baseCount: 6,
      countGrowth: 3,
      spawnInterval: 0.85,
      coreColor: "#ff7a45",
      fogColor: "#100c16",
      reports: [
        "\u70AE\u51FB\u4F53\u51FA\u73B0\uFF0C\u5B83\u4EEC\u4F1A\u5728\u8FDC\u5904\u5410\u51FA\u8150\u8680\u6027\u9178\u5F39\u3002\u5229\u7528\u63A9\u4F53\u89C4\u907F\u8FDC\u7A0B\u706B\u529B\u3002",
        "\u5B83\u4ECE\u4E0D\u9760\u8FD1\u3002\u6BCF\u6B21\u53D1\u5C04\u524D\uFF0C\u7403\u4F53\u8868\u9762\u7684\u7EB9\u8DEF\u90FD\u4F1A\u4EAE\u8D77\uFF0C\u50CF\u67D0\u79CD\u5012\u8BA1\u65F6\u3002",
        "\u9635\u5730\u538B\u529B\u9AA4\u589E\uFF0C\u4F46\u9632\u7EBF\u5C1A\u672A\u5D29\u6E83\u3002",
        "\u866B\u7FA4\u5BC6\u5EA6\u8FBE\u5230\u5CF0\u503C\u3002",
        "\u9635\u5730\u5B88\u4F4F\u4E86\u3002\u6838\u5FC3\u80FD\u91CF\u5269\u4F59\u53EF\u89C2\u3002"
      ]
    },
    {
      id: "broodheart",
      name: "\u6BCD\u5DE2\u4E4B\u5FC3",
      waves: 5,
      enemyPool: ["crawler", "render", "spitter", "brood"],
      baseCount: 7,
      countGrowth: 3,
      spawnInterval: 0.75,
      coreColor: "#ff5a2a",
      fogColor: "#140a10",
      reports: [
        "\u6BCD\u5DE2\u4FE1\u53F7\u9501\u5B9A\u2014\u2014\u5B83\u5C31\u5728\u866B\u7FA4\u540E\u65B9\uFF0C\u4F1A\u6301\u7EED\u53EC\u5524\u722C\u884C\u4F53\uFF0C\u4F18\u5148\u96C6\u706B\u3002",
        "\u5B83\u4E0D\u50CF\u866B\u7FA4\u7684\u9996\u9886\uFF0C\u66F4\u50CF\u866B\u7FA4\u7684\u8BB0\u5FC6\uFF1A\u5B83\u8BB0\u5F97\u6BCF\u4E00\u6B21\u5931\u8D25\uFF0C\u5E76\u5199\u8FDB\u4E0B\u4E00\u6279\u722C\u884C\u4F53\u3002",
        "\u6838\u5FC3\u5171\u632F\u589E\u5F3A\uFF0C\u5C0F\u5FC3\u6D41\u5F39\u8BEF\u4F24\u3002",
        "\u6BCD\u5DE2\u53D7\u521B\uFF0C\u866B\u7FA4\u9677\u5165\u6DF7\u4E71\u3002",
        "\u6BCD\u5DE2\u5DF2\u6D88\u706D\u3002\u9ECE\u660E\u62B5\u8FBE\uFF0C\u6551\u63F4\u8230\u961F\u8FDB\u5165\u8F68\u9053\u3002"
      ]
    }
  ];
  function xpForLevel(level) {
    return Math.floor(40 * Math.pow(1.35, level - 1));
  }
  var PLAYER_INIT = {
    maxHp: 100,
    maxShield: 50,
    speed: 5.2,
    magSize: 30,
    damage: 12,
    fireRate: 7,
    pos: { x: 0, z: -6 }
  };
  var CORE_INIT = { hp: 300, radius: 1.4 };
  var Rng = class {
    constructor(seed = 2654435769) {
      this._state = seed >>> 0;
    }
    next() {
      this._state = this._state + 1831565813 >>> 0;
      let t = this._state;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    range(min, max) {
      return min + this.next() * (max - min);
    }
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    }
    pick(items) {
      return items[Math.floor(this.next() * items.length) % items.length];
    }
  };
  var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  var dist2 = (a, b) => {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    return dx * dx + dz * dz;
  };
  var GameSim = class {
    constructor(options = {}) {
      this._events = [];
      this.status = "menu";
      this.levelIndex = 0;
      this.time = 0;
      this.player = {
        pos: { ...PLAYER_INIT.pos },
        yaw: 0,
        pitch: 0,
        hp: PLAYER_INIT.maxHp,
        maxHp: PLAYER_INIT.maxHp,
        shield: PLAYER_INIT.maxShield,
        maxShield: PLAYER_INIT.maxShield,
        speed: PLAYER_INIT.speed,
        level: 1,
        xp: 0,
        xpNext: xpForLevel(1),
        ammo: PLAYER_INIT.magSize,
        magSize: PLAYER_INIT.magSize,
        reloading: false,
        reloadTimer: 0,
        fireCooldown: 0,
        damage: PLAYER_INIT.damage,
        fireRate: PLAYER_INIT.fireRate,
        dashing: false,
        dashTimer: 0
      };
      this.core = { pos: { x: 0, z: 0 }, hp: CORE_INIT.hp, maxHp: CORE_INIT.hp, radius: CORE_INIT.radius };
      this.enemies = [];
      this.projectiles = [];
      this.cameraMode = "third";
      this.wave = {
        index: 0,
        total: 0,
        remaining: 0,
        alive: 0,
        restTimer: 0,
        phase: "done"
      };
      this.stats = { kills: 0, shotsFired: 0, shotsHit: 0, damageDealt: 0 };
      this._nextEnemyId = 1;
      this._nextProjId = 1;
      this._spawnTimer = 0;
      this._upgradeChoices = [];
      var _a, _b;
      this.rng = new Rng((_a = options.seed) != null ? _a : 123456789);
      this._onEvent = options.onEvent;
      this._difficulty = (_b = options.difficulty) != null ? _b : 1;
    }
    get level() {
      return LEVELS[this.levelIndex];
    }
    emit(e) {
      var _a;
      this._events.push(e);
      (_a = this._onEvent) == null ? void 0 : _a.call(this, e);
    }
    drainEvents() {
      const out = this._events;
      this._events = [];
      return out;
    }
    start(levelIndex = 0) {
      this.levelIndex = clamp(levelIndex, 0, LEVELS.length - 1);
      this.time = 0;
      this.status = "playing";
      this.player.pos = { ...PLAYER_INIT.pos };
      this.player.hp = this.player.maxHp;
      this.player.shield = this.player.maxShield;
      this.player.ammo = this.player.magSize;
      this.player.reloading = false;
      this.player.reloadTimer = 0;
      this.player.level = 1;
      this.player.xp = 0;
      this.player.xpNext = xpForLevel(1);
      this.core.hp = this.core.maxHp;
      this.enemies = [];
      this.projectiles = [];
      this.stats = { kills: 0, shotsFired: 0, shotsHit: 0, damageDealt: 0 };
      this._nextEnemyId = 1;
      this._nextProjId = 1;
      this.beginWave(1);
    }
    pause() {
      if (this.status === "playing") this.status = "paused";
    }
    resume() {
      if (this.status === "paused") this.status = "playing";
    }
    beginWave(index) {
      const level = this.level;
      this.wave = {
        index,
        total: level.waves,
        remaining: Math.floor((level.baseCount + (index - 1) * level.countGrowth) * this._difficulty),
        alive: 0,
        restTimer: 0,
        phase: "spawning"
      };
      this._spawnTimer = 0;
      const report = level.reports[(index - 1) % level.reports.length];
      this.emit({ type: "wave-start", value: index, text: `\u7B2C ${index} \u6CE2 \xB7 ${report}` });
    }
    spawnEnemy(kind) {
      const level = this.level;
      const chosen = kind != null ? kind : this.rng.pick(level.enemyPool);
      const def = ENEMY_DEFS[chosen];
      const angle = this.rng.range(0, Math.PI * 2);
      const r = ARENA_HALF - 0.8;
      const hpScale = this._difficulty;
      this.enemies.push({
        id: this._nextEnemyId++,
        kind: chosen,
        pos: { x: Math.cos(angle) * r, z: Math.sin(angle) * r },
        hp: def.hp * hpScale,
        maxHp: def.hp * hpScale,
        speed: def.speed,
        radius: def.radius,
        damage: def.damage,
        attackCooldown: def.ranged ? 1.8 : 1,
        attackTimer: 0,
        ranged: def.ranged,
        hitFlash: 0,
        summonTimer: chosen === "brood" ? 5 : 0
      });
    }
    step(dt, input) {
      if (this.status !== "playing") return;
      dt = clamp(dt, 0, 0.1);
      this.time += dt;
      this.updatePlayer(dt, input);
      if (this.status !== "playing") return;
      this.updateWaves(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.checkCore();
    }
    updatePlayer(dt, input) {
      const p = this.player;
      p.yaw += input.yawDelta;
      p.pitch = clamp(p.pitch + input.pitchDelta, -1.2, 1.2);
      if (input.toggleCamera) {
        this.cameraMode = this.cameraMode === "third" ? "first" : "third";
      }
      p.fireCooldown = Math.max(0, p.fireCooldown - dt);
      if (input.dash && !p.dashing && p.dashTimer <= 0) {
        p.dashing = true;
        p.dashTimer = 0.25;
      }
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      if (p.dashTimer <= 0) p.dashing = false;
      const sin = Math.sin(p.yaw);
      const cos = Math.cos(p.yaw);
      const forwardX = -sin;
      const forwardZ = -cos;
      const rightX = cos;
      const rightZ = -sin;
      let mx = rightX * input.moveX + forwardX * input.moveZ;
      let mz = rightZ * input.moveX + forwardZ * input.moveZ;
      const len = Math.hypot(mx, mz);
      if (len > 1e-6) {
        mx /= len;
        mz /= len;
      }
      const speed = p.speed * (p.dashing ? 2.4 : 1);
      p.pos.x = clamp(p.pos.x + mx * speed * dt, -ARENA_HALF + 0.5, ARENA_HALF - 0.5);
      p.pos.z = clamp(p.pos.z + mz * speed * dt, -ARENA_HALF + 0.5, ARENA_HALF - 0.5);
      const hasNear = this.enemies.some((e) => dist2(e.pos, p.pos) < 25);
      if (!hasNear && p.shield < p.maxShield) {
        p.shield = Math.min(p.maxShield, p.shield + 8 * dt);
      }
      if (p.reloading) {
        p.reloadTimer -= dt;
        if (p.reloadTimer <= 0) {
          p.reloading = false;
          p.ammo = p.magSize;
          this.emit({ type: "reload" });
        }
      } else if (input.reload && p.ammo < p.magSize) {
        p.reloading = true;
        p.reloadTimer = 1.5;
      }
      if (input.fire && !p.reloading && p.ammo > 0 && p.fireCooldown <= 0) {
        this.fire();
        p.fireCooldown = 1 / p.fireRate;
      }
    }
    fire() {
      const p = this.player;
      p.ammo--;
      this.stats.shotsFired++;
      this.emit({ type: "shot", pos: { ...p.pos } });
      const dirX = -Math.sin(p.yaw) * Math.cos(p.pitch);
      const dirZ = -Math.cos(p.yaw) * Math.cos(p.pitch);
      const origin = { ...p.pos };
      const maxRange = 18;
      let best = null;
      for (const e of this.enemies) {
        const ox = e.pos.x - origin.x;
        const oz = e.pos.z - origin.z;
        const t = ox * dirX + oz * dirZ;
        if (t < 0 || t > maxRange) continue;
        const perpX = ox - dirX * t;
        const perpZ = oz - dirZ * t;
        const perp = Math.hypot(perpX, perpZ);
        if (perp <= e.radius + 0.15 && (!best || t < best.t)) {
          best = { enemy: e, t };
        }
      }
      if (best) {
        const target = best.enemy;
        target.hp -= p.damage;
        target.hitFlash = 0.12;
        this.stats.shotsHit++;
        this.stats.damageDealt += p.damage;
        this.emit({ type: "hit", pos: { ...target.pos }, value: p.damage });
        if (target.hp <= 0) this.killEnemy(target);
      }
    }
    killEnemy(e) {
      const idx = this.enemies.indexOf(e);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.wave.alive = Math.max(0, this.wave.alive - 1);
      this.stats.kills++;
      const def = ENEMY_DEFS[e.kind];
      this.gainXp(def.xp);
      this.emit({ type: "kill", pos: { ...e.pos }, value: def.xp });
    }
    gainXp(amount) {
      const p = this.player;
      p.xp += amount;
      while (p.xp >= p.xpNext) {
        p.xp -= p.xpNext;
        p.level++;
        p.xpNext = xpForLevel(p.level);
        p.maxHp += 12;
        p.hp = Math.min(p.maxHp, p.hp + 12);
        p.damage += 2;
        this.emit({ type: "level-up", value: p.level });
      }
    }
    updateWaves(dt) {
      const w = this.wave;
      const level = this.level;
      if (w.phase === "spawning") {
        this._spawnTimer -= dt;
        if (this._spawnTimer <= 0 && w.remaining > 0) {
          let kind;
          if (level.enemyPool.includes("brood") && w.index === level.waves && !this.enemies.some((e) => e.kind === "brood")) {
            kind = this.stats.kills + w.alive > 0 ? "brood" : void 0;
          }
          this.spawnEnemy(kind);
          w.alive++;
          w.remaining--;
          this._spawnTimer = level.spawnInterval;
        }
        if (w.remaining <= 0) w.phase = "fighting";
      } else if (w.phase === "fighting") {
        if (w.alive <= 0) {
          this.emit({ type: "wave-clear", value: w.index, text: level.reports[(w.index - 1) % level.reports.length] });
          if (w.index >= level.waves) {
            this.status = "won";
            this.emit({ type: "win", text: "\u5168\u90E8\u5173\u5361\u5B8C\u6210\uFF0C\u9ECE\u660E\u62B5\u8FBE\u3002" });
          } else {
            w.phase = "rest";
            w.restTimer = 3;
          }
        }
      } else if (w.phase === "rest") {
        w.restTimer -= dt;
        if (w.restTimer <= 0) this.beginWave(w.index + 1);
      }
    }
    updateEnemies(dt) {
      const p = this.player;
      for (const e of this.enemies) {
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.attackTimer = Math.max(0, e.attackTimer - dt);
        const dPlayer = dist2(e.pos, p.pos);
        const dCore = dist2(e.pos, this.core.pos);
        const targetIsPlayer = e.kind === "brood" ? dPlayer < 9 : dPlayer < dCore;
        const target = targetIsPlayer ? p.pos : this.core.pos;
        const targetRadius = targetIsPlayer ? 0.5 : this.core.radius;
        const dx = target.x - e.pos.x;
        const dz = target.z - e.pos.z;
        const d = Math.hypot(dx, dz);
        const desired = e.ranged ? 6 : targetRadius + e.radius;
        if (d > desired + 0.1) {
          e.pos.x += dx / d * e.speed * dt;
          e.pos.z += dz / d * e.speed * dt;
        }
        if (e.attackTimer <= 0 && d <= (e.ranged ? 8 : targetRadius + e.radius + 0.4)) {
          e.attackTimer = e.attackCooldown;
          if (e.ranged) {
            this.projectiles.push({
              id: this._nextProjId++,
              pos: { ...e.pos },
              vel: { x: dx / d * 7, z: dz / d * 7 },
              life: 3,
              damage: e.damage,
              hostile: true
            });
          } else if (targetIsPlayer) {
            this.hitPlayer(e.damage);
          } else {
            this.core.hp = Math.max(0, this.core.hp - e.damage);
            this.emit({ type: "core-hit", value: e.damage });
          }
        }
        if (e.kind === "brood") {
          e.summonTimer -= dt;
          if (e.summonTimer <= 0) {
            e.summonTimer = 6;
            this.spawnEnemy("crawler");
            this.wave.alive++;
            this.emit({ type: "report", text: "\u6BCD\u5DE2\u53EC\u5524\u4E86\u589E\u63F4\uFF01" });
          }
        }
      }
    }
    hitPlayer(damage) {
      const p = this.player;
      let remain = damage;
      if (p.shield > 0) {
        const absorbed = Math.min(p.shield, remain);
        p.shield -= absorbed;
        remain -= absorbed;
      }
      p.hp = Math.max(0, p.hp - remain);
      this.emit({ type: "player-hit", value: damage });
      if (p.hp <= 0) {
        this.status = "lost";
        this.emit({ type: "lose", text: "\u5B88\u536B\u9635\u4EA1\uFF0C\u9632\u7EBF\u5931\u5B88\u3002" });
      }
    }
    updateProjectiles(dt) {
      const p = this.player;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.pos.x += pr.vel.x * dt;
        pr.pos.z += pr.vel.z * dt;
        pr.life -= dt;
        let consumed = pr.life <= 0;
        if (!consumed && dist2(pr.pos, p.pos) < 0.6) {
          this.hitPlayer(pr.damage);
          consumed = true;
        }
        if (!consumed && dist2(pr.pos, this.core.pos) < this.core.radius * this.core.radius) {
          this.core.hp = Math.max(0, this.core.hp - pr.damage);
          this.emit({ type: "core-hit", value: pr.damage });
          consumed = true;
        }
        if (consumed) this.projectiles.splice(i, 1);
      }
    }
    checkCore() {
      if (this.core.hp <= 0 && this.status === "playing") {
        this.status = "lost";
        this.emit({ type: "lose", text: "\u80FD\u91CF\u6838\u5FC3\u88AB\u6BC1\uFF0C\u4F59\u70EC\u7184\u706D\u3002" });
      }
    }
    getUpgradeChoices() {
      return [
        { label: "\u8FC7\u8F7D\u5F39\u82AF", desc: "\u6B66\u5668\u4F24\u5BB3 +25%" },
        { label: "\u8F7B\u578B\u5916\u9AA8\u9ABC", desc: "\u79FB\u52A8\u901F\u5EA6 +20%" },
        { label: "\u62A4\u76FE\u56DE\u5145", desc: "\u62A4\u76FE\u4E0A\u9650 +30\uFF0C\u518D\u751F\u52A0\u5FEB" },
        { label: "\u6269\u5BB9\u5F39\u5323", desc: "\u5F39\u5323\u5BB9\u91CF +10" }
      ];
    }
    chooseUpgrade(index) {
      const choices = this.getUpgradeChoices();
      const c = choices[clamp(index, 0, choices.length - 1)];
      switch (c.label) {
        case "\u8FC7\u8F7D\u5F39\u82AF":
          this.player.damage *= 1.25;
          break;
        case "\u8F7B\u578B\u5916\u9AA8\u9ABC":
          this.player.speed *= 1.2;
          break;
        case "\u62A4\u76FE\u56DE\u5145":
          this.player.maxShield += 30;
          this.player.shield = this.player.maxShield;
          break;
        case "\u6269\u5BB9\u5F39\u5323":
          this.player.magSize += 10;
          this.player.ammo = this.player.magSize;
          break;
      }
    }
    nextLevel() {
      if (this.levelIndex + 1 < LEVELS.length) {
        this.levelIndex++;
        this.status = "playing";
        this.core.hp = this.core.maxHp;
        this.enemies = [];
        this.projectiles = [];
        this.beginWave(1);
      }
    }
    snapshot() {
      return {
        status: this.status,
        levelIndex: this.levelIndex,
        levelName: this.level.name,
        player: { ...this.player, pos: { ...this.player.pos } },
        core: { ...this.core, pos: { ...this.core.pos } },
        wave: { ...this.wave },
        enemies: this.enemies.map((e) => ({ ...e, pos: { ...e.pos } })),
        projectiles: this.projectiles.map((p) => ({ ...p, pos: { ...p.pos }, vel: { ...p.vel } })),
        cameraMode: this.cameraMode,
        time: this.time,
        stats: { ...this.stats }
      };
    }
  };
  var SceneView = class {
    constructor(engine) {
      this._enemyPool =                 new Map();
      this._projPool =                 new Map();
      this._cameraNode = null;
      this._muzzleTimer = 0;
      this._hitTimer = 0;
      this._coreSpin = 0;
      this._engine = engine;
      this.build();
    }
    build() {
      const engine = this._engine;
      this._cameraNode = engine.createDefaultScene({
        fov: 62,
        near: 0.1,
        far: 120,
        position: new Vec3(0, 6, 4),
        target: new Vec3(0, 0, 0)
      });
      engine.world.ambientColor = Color.fromString("#8fa0c0");
      engine.world.ambientIntensity = 0.35;
      engine.world.fogColor = Color.fromString("#0a0d14");
      engine.world.fogNear = 16;
      engine.world.fogFar = 46;
      engine.world.clearColor = Color.fromString("#0a0d14");
      this.buildArena();
      this.buildCore();
      this.buildPlayer();
    }
    buildArena() {
      const engine = this._engine;
      const size = ARENA_HALF * 2;
      const ground = new Mesh(
        GeometryFactory.plane(size, size, 1, 1),
        new Material({ baseColor: Color.fromString("#1b2230"), metallic: 0.1, roughness: 0.95 }),
        "Ground"
      );
      engine.addMesh(ground);
      const gridMat = new Material({ baseColor: Color.fromString("#2a3446"), roughness: 1, emissive: Color.fromString("#16202e"), emissiveIntensity: 0.4 });
      for (let i = -ARENA_HALF; i <= ARENA_HALF; i += 2) {
        const lineX = new Mesh(GeometryFactory.box({ width: 0.03, height: 0.02, depth: size }), gridMat, `gridX${i}`);
        lineX.transform.setPosition(i, 0.011, 0);
        engine.addMesh(lineX);
        const lineZ = new Mesh(GeometryFactory.box({ width: size, height: 0.02, depth: 0.03 }), gridMat, `gridZ${i}`);
        lineZ.transform.setPosition(0, 0.011, i);
        engine.addMesh(lineZ);
      }
      const wallMat = new Material({ baseColor: Color.fromString("#232c3d"), metallic: 0.3, roughness: 0.7 });
      for (const [w, d, x, z] of [
        [size, 0.5, 0, -ARENA_HALF],
        [size, 0.5, 0, ARENA_HALF],
        [0.5, size, -ARENA_HALF, 0],
        [0.5, size, ARENA_HALF, 0]
      ]) {
        const wall = new Mesh(GeometryFactory.box({ width: w, height: 1.4, depth: d }), wallMat, "Wall");
        wall.transform.setPosition(x, 0.7, z);
        engine.addMesh(wall);
      }
      const coverMat = new Material({ baseColor: Color.fromString("#2b364a"), metallic: 0.2, roughness: 0.8 });
      const covers = [
        [-5, -3, 1.6, 1.2, 1],
        [5, -3, 1.6, 1.2, 1],
        [-5, 4, 1.6, 1.2, 1],
        [5, 4, 1.6, 1.2, 1],
        [0, -7, 2.4, 0.9, 0.8]
      ];
      for (const [x, z, w, h, d] of covers) {
        const c = new Mesh(GeometryFactory.box({ width: w, height: h, depth: d }), coverMat, "Cover");
        c.transform.setPosition(x, h / 2, z);
        engine.addMesh(c);
      }
    }
    buildCore() {
      const engine = this._engine;
      const base = new Mesh(
        GeometryFactory.cylinder(1.6, 1.9, 0.5, 20),
        new Material({ baseColor: Color.fromString("#222b3a"), metallic: 0.6, roughness: 0.4 }),
        "CoreBase"
      );
      base.transform.setPosition(0, 0.25, 0);
      engine.addMesh(base);
      this._core = new Mesh(
        GeometryFactory.icosphere(1.1),
        new Material({
          baseColor: Color.fromString("#ff8a3d"),
          emissive: Color.fromString("#ff6a1f"),
          emissiveIntensity: 1.6,
          roughness: 0.3
        }),
        "Core"
      );
      this._core.transform.setPosition(0, 1.5, 0);
      engine.addMesh(this._core);
      this._coreLight = new LightNode(Light.point("#ff8a3d", 2.2, 14), "CoreLight");
      this._coreLight.transform.setPosition(0, 2, 0);
      engine.world.addLight(this._coreLight);
    }
    buildPlayer() {
      const engine = this._engine;
      const player = new Node("Player");
      const armor = new Material({ baseColor: Color.fromString("#4a9eff"), metallic: 0.5, roughness: 0.35, emissive: Color.fromString("#123a6b"), emissiveIntensity: 0.5 });
      const dark = new Material({ baseColor: Color.fromString("#1a2230"), metallic: 0.4, roughness: 0.6 });
      const body = new Mesh(GeometryFactory.box({ width: 0.7, height: 0.9, depth: 0.45 }), armor, "Body");
      body.transform.setPosition(0, 1.05, 0);
      player.add(body);
      const head = new Mesh(GeometryFactory.sphere(0.28, 16, 12), armor, "Head");
      head.transform.setPosition(0, 1.75, 0);
      player.add(head);
      const visor = new Mesh(
        GeometryFactory.box({ width: 0.42, height: 0.12, depth: 0.05 }),
        new Material({ baseColor: Color.fromString("#00e5ff"), emissive: Color.fromString("#00e5ff"), emissiveIntensity: 1.2 }),
        "Visor"
      );
      visor.transform.setPosition(0, 1.78, -0.26);
      player.add(visor);
      const legs = new Mesh(GeometryFactory.box({ width: 0.5, height: 0.6, depth: 0.4 }), dark, "Legs");
      legs.transform.setPosition(0, 0.35, 0);
      player.add(legs);
      this._playerGun = new Mesh(
        GeometryFactory.box({ width: 0.14, height: 0.14, depth: 0.8 }),
        new Material({ baseColor: Color.fromString("#39445a"), metallic: 0.7, roughness: 0.3 }),
        "Gun"
      );
      this._playerGun.transform.setPosition(0.35, 1.2, -0.45);
      player.add(this._playerGun);
      this._muzzle = new Mesh(
        GeometryFactory.sphere(0.13, 8, 6),
        new Material({ baseColor: Color.fromString("#ffd580"), emissive: Color.fromString("#ffb347"), emissiveIntensity: 2.5 }),
        "Muzzle"
      );
      this._muzzle.transform.setPosition(0.35, 1.2, -0.9);
      this._muzzle.visible = false;
      player.add(this._muzzle);
      engine.addMesh(player);
      this._player = player;
    }
    makeEnemyMesh(kind) {
      const def = ENEMY_DEFS[kind];
      const node = new Node(`Enemy_${kind}`);
      const mat = new Material({
        baseColor: Color.fromString(def.color),
        metallic: 0.3,
        roughness: 0.6,
        emissive: Color.fromString(def.color),
        emissiveIntensity: 0.35
      });
      const dark = new Material({ baseColor: Color.fromString("#10151f"), roughness: 0.9 });
      let body;
      switch (kind) {
        case "crawler":
          body = new Mesh(GeometryFactory.box({ width: 0.8, height: 0.4, depth: 1 }), mat, "Body");
          body.transform.setPosition(0, 0.25, 0);
          node.add(body);
          break;
        case "render":
          body = new Mesh(GeometryFactory.box({ width: 0.8, height: 1.5, depth: 0.7 }), mat, "Body");
          body.transform.setPosition(0, 0.85, 0);
          node.add(body);
          for (const sx of [-1, 1]) {
            const claw = new Mesh(GeometryFactory.cone(0.22, 0.7, 8), mat, "Claw");
            claw.transform.setPosition(sx * 0.55, 0.9, -0.3);
            claw.transform.setEuler(Math.PI / 2, 0, 0);
            node.add(claw);
          }
          break;
        case "spitter":
          body = new Mesh(GeometryFactory.sphere(0.5, 14, 10), mat, "Body");
          body.transform.setPosition(0, 0.6, 0);
          node.add(body);
          const barrel = new Mesh(GeometryFactory.cylinder(0.1, 0.16, 0.7, 10), dark, "Barrel");
          barrel.transform.setPosition(0, 0.6, -0.55);
          barrel.transform.setEuler(Math.PI / 2, 0, 0);
          node.add(barrel);
          break;
        case "brood":
          body = new Mesh(GeometryFactory.icosphere(1.25), mat, "Body");
          body.transform.setPosition(0, 1.35, 0);
          node.add(body);
          const ring = new Mesh(GeometryFactory.torus(1.5, 0.16, 10, 24), mat, "Ring");
          ring.transform.setPosition(0, 1.35, 0);
          ring.transform.setEuler(Math.PI / 2, 0, 0);
          node.add(ring);
          break;
      }
      const eye = new Mesh(
        GeometryFactory.sphere(0.09, 8, 6),
        new Material({ baseColor: Color.fromString("#ff2a2a"), emissive: Color.fromString("#ff2a2a"), emissiveIntensity: 2 }),
        "Eye"
      );
      const eyeY = kind === "crawler" ? 0.35 : kind === "brood" ? 1.8 : kind === "spitter" ? 0.75 : 1.4;
      eye.transform.setPosition(0, eyeY, -0.45);
      node.add(eye);
      this._engine.addMesh(node);
      return node;
    }
    sync(snap, dt) {
      this._muzzleTimer = Math.max(0, this._muzzleTimer - dt);
      this._hitTimer = Math.max(0, this._hitTimer - dt);
      const coreRatio = snap.core.hp / snap.core.maxHp;
      this._core.material.emissiveIntensity = 0.6 + coreRatio * 1.4;
      this._coreSpin += dt * 24;
      this._core.transform.setEuler(0, this._coreSpin, 0);
      this._player.transform.setPosition(snap.player.pos.x, 0, snap.player.pos.z);
      this._player.transform.setEuler(0, snap.player.yaw * 180 / Math.PI, 0);
      this._player.visible = snap.cameraMode === "third";
      this._muzzle.visible = this._muzzleTimer > 0;
      const seen =                 new Set();
      for (const e of snap.enemies) {
        seen.add(e.id);
        let node = this._enemyPool.get(e.id);
        if (!node) {
          node = this.makeEnemyMesh(e.kind);
          this._enemyPool.set(e.id, node);
        }
        node.transform.setPosition(e.pos.x, 0, e.pos.z);
        const facingDeg = Math.atan2(snap.player.pos.x - e.pos.x, snap.player.pos.z - e.pos.z) * 180 / Math.PI;
        node.transform.setEuler(0, facingDeg, 0);
        const s = e.hitFlash > 0 ? 1.12 : 1;
        node.transform.setScale(s, s, s);
      }
      for (const [id, node] of this._enemyPool) {
        if (!seen.has(id)) {
          node.destroy();
          this._enemyPool.delete(id);
        }
      }
      const seenP =                 new Set();
      const acidMat = new Material({ baseColor: Color.fromString("#b06bff"), emissive: Color.fromString("#8f4bd8"), emissiveIntensity: 1.8 });
      for (const p of snap.projectiles) {
        seenP.add(p.id);
        let mesh = this._projPool.get(p.id);
        if (!mesh) {
          mesh = new Mesh(GeometryFactory.sphere(0.16, 8, 6), acidMat, "Acid");
          this._engine.addMesh(mesh);
          this._projPool.set(p.id, mesh);
        }
        mesh.transform.setPosition(p.pos.x, 0.7, p.pos.z);
      }
      for (const [id, mesh] of this._projPool) {
        if (!seenP.has(id)) {
          mesh.destroy();
          this._projPool.delete(id);
        }
      }
      this.syncCamera(snap, dt);
    }
    syncCamera(snap, dt) {
      var _a;
      const cam = (_a = this._cameraNode) == null ? void 0 : _a.camera;
      if (!cam) return;
      const p = snap.player;
      const yaw = p.yaw;
      const forwardX = -Math.sin(yaw) * Math.cos(p.pitch);
      const forwardZ = -Math.cos(yaw) * Math.cos(p.pitch);
      let tx, ty, tz;
      if (snap.cameraMode === "first") {
        tx = p.pos.x;
        ty = 1.7 + Math.sin(p.pitch) * 1.5;
        tz = p.pos.z;
        const target2 = new Vec3(p.pos.x + forwardX * 10, ty + Math.sin(p.pitch) * 10, p.pos.z + forwardZ * 10);
        this._cameraNode.transform.setPosition(tx, ty, tz);
        this._cameraNode.transform.lookAt(target2);
        return;
      }
      const back = 4.2;
      const desiredX = p.pos.x - forwardX * back;
      const desiredZ = p.pos.z - forwardZ * back;
      const desiredY = 3 - Math.sin(p.pitch) * 1.5;
      const cur = this._cameraNode.transform.position;
      const k = 1 - Math.exp(-10 * dt);
      tx = cur.x + (desiredX - cur.x) * k;
      ty = cur.y + (desiredY - cur.y) * k;
      tz = cur.z + (desiredZ - cur.z) * k;
      this._cameraNode.transform.setPosition(tx, ty, tz);
      const target = new Vec3(p.pos.x + forwardX * 3, 1.2, p.pos.z + forwardZ * 3);
      this._cameraNode.transform.lookAt(target);
    }
    onEvent(type) {
      if (type === "shot") this._muzzleTimer = 0.06;
      if (type === "hit") this._hitTimer = 0.1;
    }
    applyTheme(coreColor, fogColor) {
      this._core.material.baseColor = Color.fromString(coreColor);
      this._core.material.emissive = Color.fromString(coreColor);
      this._coreLight.light.color = Color.fromString(coreColor);
      this._engine.world.fogColor = Color.fromString(fogColor);
      this._engine.world.clearColor = Color.fromString(fogColor);
    }
    dispose() {
      for (const node of this._enemyPool.values()) node.destroy();
      for (const mesh of this._projPool.values()) mesh.destroy();
      this._enemyPool.clear();
      this._projPool.clear();
    }
  };
  var Controls = class {
    constructor(options = {}) {
      this._input = {
        moveX: 0,
        moveZ: 0,
        yawDelta: 0,
        pitchDelta: 0,
        fire: false,
        reload: false,
        dash: false,
        toggleCamera: false
      };
      this._keys =                 new Set();
      this._fireHeld = false;
      this._joyId = -1;
      this._joyOrigin = { x: 0, y: 0 };
      this._joyVec = { x: 0, y: 0 };
      this._lookId = -1;
      this._lookLast = { x: 0, y: 0 };
      this._doubleTapDash = false;
      this._screenWidth = 375;
      var _a;
      this._opts = options;
      this._sensitivity = (_a = options.sensitivity) != null ? _a : 4e-3;
    }
    poll() {
      let mx = 0;
      let mz = 0;
      if (this._keys.has("KeyW") || this._keys.has("ArrowUp")) mz += 1;
      if (this._keys.has("KeyS") || this._keys.has("ArrowDown")) mz -= 1;
      if (this._keys.has("KeyA") || this._keys.has("ArrowLeft")) mx -= 1;
      if (this._keys.has("KeyD") || this._keys.has("ArrowRight")) mx += 1;
      if (this._joyId >= 0) {
        mx = this._joyVec.x;
        mz = -this._joyVec.y;
      }
      this._input.moveX = mx;
      this._input.moveZ = mz;
      this._input.fire = this._fireHeld;
      this._input.reload = this._keys.has("KeyR");
      this._input.dash = this._keys.has("ShiftLeft") || this._keys.has("ShiftRight") || this._doubleTapDash;
      this._doubleTapDash = false;
      const out = { ...this._input };
      this._input.yawDelta = 0;
      this._input.pitchDelta = 0;
      this._input.toggleCamera = false;
      return out;
    }
    keyDown(code) {
      var _a, _b;
      if (this._keys.has(code)) return;
      this._keys.add(code);
      if (code === "KeyV") this._input.toggleCamera = true;
      if (code === "Escape") (_b = (_a = this._opts).onPause) == null ? void 0 : _b.call(_a);
    }
    keyUp(code) {
      this._keys.delete(code);
    }
    clearKeys() {
      this._keys.clear();
      this._fireHeld = false;
    }
    mouseMove(dx, dy) {
      this._input.yawDelta -= dx * this._sensitivity;
      this._input.pitchDelta -= dy * this._sensitivity;
    }
    mouseDown() {
      this._fireHeld = true;
    }
    mouseUp() {
      this._fireHeld = false;
    }
    touch(e) {
      var _a, _b;
      const touches = (_a = e.touches) != null ? _a : [];
      const changed = (_b = e.changedTouches) != null ? _b : [];
      if (e.type === "touchstart") {
        for (const t of changed) {
          if (t.x < this._screenWidth * 0.45 && this._joyId < 0) {
            this._joyId = t.id;
            this._joyOrigin = { x: t.x, y: t.y };
            this._joyVec = { x: 0, y: 0 };
          } else if (this._lookId < 0) {
            this._lookId = t.id;
            this._lookLast = { x: t.x, y: t.y };
            if (t.x > this._screenWidth * 0.7) this._fireHeld = true;
          }
        }
      } else if (e.type === "touchmove") {
        for (const t of touches) {
          if (t.id === this._joyId) {
            const dx = t.x - this._joyOrigin.x;
            const dy = t.y - this._joyOrigin.y;
            const max = 60;
            const len = Math.hypot(dx, dy) || 1;
            const s = Math.min(1, len / max);
            this._joyVec = { x: dx / len * s, y: dy / len * s };
          } else if (t.id === this._lookId) {
            const dx = t.x - this._lookLast.x;
            const dy = t.y - this._lookLast.y;
            this._input.yawDelta -= dx * this._sensitivity * 1.6;
            this._input.pitchDelta -= dy * this._sensitivity * 1.6;
            this._lookLast = { x: t.x, y: t.y };
          }
        }
      } else if (e.type === "touchend" || e.type === "touchcancel") {
        for (const t of changed) {
          if (t.id === this._joyId) {
            this._joyId = -1;
            this._joyVec = { x: 0, y: 0 };
          } else if (t.id === this._lookId) {
            this._lookId = -1;
            this._fireHeld = false;
          }
        }
      }
    }
    setScreenWidth(w) {
      this._screenWidth = w;
    }
    uiToggleCamera() {
      this._input.toggleCamera = true;
    }
    uiReload() {
      this._keys.add("KeyR");
      setTimeout(() => this._keys.delete("KeyR"), 50);
    }
    uiDash() {
      this._doubleTapDash = true;
    }
    uiFire(on) {
      this._fireHeld = on;
    }
    setSensitivity(v) {
      this._sensitivity = v;
    }
    getSensitivity() {
      return this._sensitivity;
    }
    getJoystick() {
      return {
        active: this._joyId >= 0,
        ox: this._joyOrigin.x,
        oy: this._joyOrigin.y,
        x: this._joyVec.x,
        y: this._joyVec.y
      };
    }
  };
  var DEFAULT_SETTINGS = {
    sensitivity: 4e-3,
    pixelRatioCap: 2,
    showDamage: true,
    hudAlpha: 0.85
  };
  var HudCanvas = class {
    constructor(canvas, width, height, dpr = 1) {
      this._w = 375;
      this._h = 667;
      this._dpr = 1;
      this._damagePops = [];
      this._banner = null;
      this.settings = { ...DEFAULT_SETTINGS };
      this._canvas = canvas;
      this._ctx = canvas.getContext("2d");
      this.resize(width, height, dpr);
    }
    resize(width, height, dpr) {
      var _a, _b;
      this._w = width;
      this._h = height;
      this._dpr = Math.min(dpr, this.settings.pixelRatioCap);
      this._canvas.width = Math.floor(width * this._dpr);
      this._canvas.height = Math.floor(height * this._dpr);
      if (this._canvas.style) {
        this._canvas.style.width = `${width}px`;
        this._canvas.style.height = `${height}px`;
      }
      (_b = (_a = this._ctx).setTransform) == null ? void 0 : _b.call(_a, this._dpr, 0, 0, this._dpr, 0, 0);
    }
    showBanner(text, duration = 2.5) {
      this._banner = { text, life: duration };
    }
    popDamage(x, y, value) {
      if (!this.settings.showDamage) return;
      this._damagePops.push({ x, y, text: String(value), life: 0.7 });
    }
    bar(x, y, w, h, ratio, color, label) {
      const ctx = this._ctx;
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
      ctx.strokeStyle = "rgba(255,255,255,0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      if (label) {
        ctx.fillStyle = "#fff";
        ctx.font = "11px sans-serif";
        ctx.fillText(label, x + 4, y + h - 3);
      }
    }
    drawLoading(progress, title = "\u4F59\u70EC\u9632\u7EBF") {
      const ctx = this._ctx;
      const { _w: w, _h: h } = this;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#0a0d14";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h * 0.36;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(progress * Math.PI * 4);
      ctx.strokeStyle = "#ff8a3d";
      ctx.lineWidth = 3;
      ctx.strokeRect(-28, -28, 56, 56);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = "#4a9eff";
      ctx.strokeRect(-18, -18, 36, 36);
      ctx.restore();
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(title, cx, h * 0.52);
      ctx.fillStyle = "#8fa0c0";
      ctx.font = "13px sans-serif";
      ctx.fillText("EMBERLINE \xB7 \u575A\u5B88\u4F59\u70EC\uFF0C\u76F4\u5230\u9ECE\u660E", cx, h * 0.57);
      const bw = Math.min(260, w * 0.7);
      const bx = cx - bw / 2;
      const by = h * 0.66;
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(bx, by, bw, 8);
      ctx.fillStyle = "#ff8a3d";
      ctx.fillRect(bx, by, bw * progress, 8);
      ctx.fillStyle = "#c9d4e8";
      ctx.font = "12px sans-serif";
      ctx.fillText(`${Math.round(progress * 100)}%`, cx, by + 26);
      ctx.textAlign = "left";
    }
    drawMenu() {
      const ctx = this._ctx;
      const { _w: w, _h: h } = this;
      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText("\u4F59\u70EC\u9632\u7EBF", w / 2, h * 0.32);
      ctx.fillStyle = "#ff8a3d";
      ctx.font = "14px sans-serif";
      ctx.fillText("EMBERLINE \xB7 3D \u653B\u9632\u5C04\u51FB", w / 2, h * 0.32 + 26);
      ctx.fillStyle = "#c9d4e8";
      ctx.font = "13px sans-serif";
      ctx.fillText("\u5DE6\u6447\u6746\u79FB\u52A8 \xB7 \u53F3\u5C4F\u62D6\u52A8\u7784\u51C6", w / 2, h * 0.48);
      ctx.fillText("\u53F3\u4E0B\u5F00\u706B \xB7 \u70B9\u51FB\u6309\u94AE\u5207\u89C6\u89D2/\u6362\u5F39", w / 2, h * 0.48 + 22);
      ctx.fillStyle = "#4a9eff";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText("\u25B6 \u70B9\u51FB\u5F00\u59CB", w / 2, h * 0.62);
      ctx.fillStyle = "#6b7a94";
      ctx.font = "12px sans-serif";
      ctx.fillText("\u8BBE\u7F6E", w / 2, h * 0.62 + 34);
      ctx.textAlign = "left";
    }
    drawSettings(open) {
      if (!open) return;
      const ctx = this._ctx;
      const { _w: w, _h: h } = this;
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("\u8BBE\u7F6E", w / 2, h * 0.22);
      ctx.font = "14px sans-serif";
      ctx.fillStyle = "#c9d4e8";
      ctx.fillText(`\u89C6\u89D2\u7075\u654F\u5EA6  ${this.settings.sensitivity.toFixed(4)}`, w / 2, h * 0.36);
      ctx.fillText(`\u50CF\u7D20\u6BD4\u4E0A\u9650  ${this.settings.pixelRatioCap}`, w / 2, h * 0.44);
      ctx.fillText(`\u4F24\u5BB3\u6570\u5B57  ${this.settings.showDamage ? "\u5F00" : "\u5173"}`, w / 2, h * 0.52);
      ctx.fillStyle = "#4a9eff";
      ctx.fillText("\u70B9\u51FB\u5BF9\u5E94\u533A\u57DF\u8C03\u6574 \xB7 \u8FD4\u56DE", w / 2, h * 0.72);
      ctx.textAlign = "left";
    }
    drawGame(snap, joystick) {
      const ctx = this._ctx;
      const { _w: w, _h: h } = this;
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = this.settings.hudAlpha;
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(`${snap.levelIndex + 1}/${LEVELS.length} ${snap.levelName}`, 12, 24);
      ctx.font = "12px sans-serif";
      ctx.fillStyle = "#8fa0c0";
      const waveText = `\u7B2C ${snap.wave.index}/${snap.wave.total} \u6CE2 \xB7 \u5269\u4F59 ${snap.wave.remaining + snap.wave.alive}`;
      ctx.fillText(waveText, 12, 42);
      this.bar(12, 50, w - 24, 12, snap.core.hp / snap.core.maxHp, "#ff8a3d", `\u6838\u5FC3 ${Math.round(snap.core.hp)}`);
      this.bar(12, h - 74, 130, 11, snap.player.hp / snap.player.maxHp, "#e0453f", `HP ${Math.round(snap.player.hp)}`);
      this.bar(12, h - 60, 130, 9, snap.player.shield / snap.player.maxShield, "#4a9eff", `\u62A4\u76FE ${Math.round(snap.player.shield)}`);
      ctx.fillStyle = "#ffd580";
      ctx.font = "12px sans-serif";
      ctx.fillText(`Lv.${snap.player.level}  XP ${Math.round(snap.player.xp)}/${snap.player.xpNext}`, 12, h - 84);
      ctx.textAlign = "right";
      ctx.fillStyle = snap.player.reloading ? "#ff8a3d" : "#ffffff";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(snap.player.reloading ? "\u6362\u5F39\u4E2D" : `${snap.player.ammo}/${snap.player.magSize}`, w - 14, h - 40);
      ctx.fillStyle = "#8fa0c0";
      ctx.font = "11px sans-serif";
      ctx.fillText("\u8109\u51B2\u6B65\u67AA \xB7 V \u5207\u89C6\u89D2", w - 14, h - 22);
      ctx.textAlign = "left";
      const cx = w / 2;
      const cy = h / 2;
      ctx.strokeStyle = snap.cameraMode === "first" ? "#00e5ff" : "#ffffff";
      ctx.lineWidth = 1.5;
      const gap = snap.cameraMode === "first" ? 5 : 8;
      ctx.beginPath();
      ctx.moveTo(cx - gap - 6, cy);
      ctx.lineTo(cx - gap, cy);
      ctx.moveTo(cx + gap, cy);
      ctx.lineTo(cx + gap + 6, cy);
      ctx.moveTo(cx, cy - gap - 6);
      ctx.lineTo(cx, cy - gap);
      ctx.moveTo(cx, cy + gap);
      ctx.lineTo(cx, cy + gap + 6);
      ctx.stroke();
      if (joystick.active) {
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.beginPath();
        ctx.arc(joystick.ox, joystick.oy, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(74,158,255,0.7)";
        ctx.beginPath();
        ctx.arc(joystick.ox + joystick.x * 30, joystick.oy + joystick.y * 30, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = "center";
      for (const d of this._damagePops) {
        ctx.fillStyle = `rgba(255,220,120,${Math.max(0, d.life / 0.7)})`;
        ctx.font = "bold 14px sans-serif";
        ctx.fillText(d.text, d.x, d.y - (0.7 - d.life) * 40);
      }
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
      if (this._banner) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(0.6, this._banner.life * 0.4)})`;
        ctx.fillRect(0, h * 0.28, w, 54);
        ctx.fillStyle = "#ffd580";
        ctx.font = "13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(this._banner.text, w / 2, h * 0.28 + 32);
        ctx.textAlign = "left";
      }
    }
    drawResult(snap) {
      const ctx = this._ctx;
      const { _w: w, _h: h } = this;
      ctx.fillStyle = "rgba(0,0,0,0.82)";
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.fillStyle = snap.status === "won" ? "#7dffb0" : "#ff6b6b";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(snap.status === "won" ? "\u9ECE\u660E\u62B5\u8FBE" : "\u4F59\u70EC\u7184\u706D", w / 2, h * 0.36);
      ctx.fillStyle = "#c9d4e8";
      ctx.font = "14px sans-serif";
      ctx.fillText(`\u51FB\u6740 ${snap.stats.kills} \xB7 \u547D\u4E2D\u7387 ${snap.stats.shotsFired ? Math.round(snap.stats.shotsHit / snap.stats.shotsFired * 100) : 0}%`, w / 2, h * 0.46);
      ctx.fillText(`\u7B49\u7EA7 ${snap.player.level} \xB7 \u5230\u8FBE ${snap.levelName}`, w / 2, h * 0.46 + 24);
      ctx.fillStyle = "#4a9eff";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(snap.status === "won" ? "\u25B6 \u518D\u73A9\u4E00\u6B21" : "\u25B6 \u91CD\u65B0\u6311\u6218", w / 2, h * 0.6);
      ctx.textAlign = "left";
    }
    tick(dt) {
      if (this._banner) {
        this._banner.life -= dt;
        if (this._banner.life <= 0) this._banner = null;
      }
      for (let i = this._damagePops.length - 1; i >= 0; i--) {
        this._damagePops[i].life -= dt;
        if (this._damagePops[i].life <= 0) this._damagePops.splice(i, 1);
      }
    }
  };
  function el(id) {
    const n = document.getElementById(id);
    if (!n) throw new Error(`\u7F3A\u5C11 #${id}`);
    return n;
  }
  async function boot() {
    installXiaomoVmm();
    const platform = new WebPlatform();
    const engine = createEngine({ platform, antialias: true, maxPixelRatio: 1.5, autoStart: false });
    await engine.init();
    const view = new SceneView(engine);
    const glCanvas = el("gl");
    const hudCanvas = el("hud");
    const hud = new HudCanvas(hudCanvas, window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    const controls = new Controls({ sensitivity: 3e-3 });
    const sim = new GameSim({ seed: 20261210, difficulty: 1, onEvent: (e) => view.onEvent(e.type) });
    sim.start(0);
    window.addEventListener("keydown", (e) => {
      controls.keyDown(e.code);
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    });
    window.addEventListener("keyup", (e) => controls.keyUp(e.code));
    window.addEventListener("blur", () => controls.clearKeys());
    window.addEventListener("mousemove", (e) => {
      if (document.pointerLockElement === glCanvas) controls.mouseMove(e.movementX, e.movementY);
    });
    glCanvas.addEventListener("click", () => {
      var _a;
      if (document.pointerLockElement !== glCanvas) (_a = glCanvas.requestPointerLock) == null ? void 0 : _a.call(glCanvas);
      else controls.mouseDown();
    });
    window.addEventListener("mouseup", () => controls.mouseUp());
    window.addEventListener("resize", () => {
      hud.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    });
    let dragging = false;
    let last = { x: 0, y: 0 };
    glCanvas.addEventListener("mousedown", (e) => {
      dragging = true;
      last = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging || document.pointerLockElement === glCanvas) return;
      controls.touch({ type: "touchmove", touches: [{ id: 1, x: e.clientX, y: e.clientY }], changedTouches: [] });
      last = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("mouseup", () => {
      dragging = false;
    });
    void last;
    engine.onUpdate((dt) => {
      const input = controls.poll();
      sim.step(dt, input);
      for (const e of sim.drainEvents()) {
        if (e.text && (e.type === "wave-start" || e.type === "wave-clear" || e.type === "win" || e.type === "lose")) {
          hud.showBanner(e.text);
        }
      }
      const snap = sim.snapshot();
      view.sync(snap, dt);
      view.applyTheme(LEVELS[snap.levelIndex].coreColor, LEVELS[snap.levelIndex].fogColor);
      hud.drawGame(snap, controls.getJoystick());
      hud.tick(dt);
    });
    engine.start();
    el("loading").style.display = "none";
    const handle = {
      engine,
      sim,
      getStats: () => ({
        fps: Math.round(engine.clock.fps),
        drawCalls: engine.stats.drawCalls,
        triangles: engine.stats.triangles,
        backend: engine.renderer.backendName,
        glVersion: engine.renderer.capabilities.glVersion
      }),
      getState: () => sim.snapshot(),
      begin: () => sim.start(0)
    };
    window.__emberline = handle;
    window.__novaGame = {
      engine,
      getState: () => sim.snapshot(),
      getStats: () => handle.getStats()
    };
  }
  boot().catch((err) => {
    const e = el("error");
    e.textContent = `\u542F\u52A8\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`;
    el("loading").style.display = "none";
    console.error(err);
  });
})();
