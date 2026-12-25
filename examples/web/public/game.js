"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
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
    setFromAxisAngle(axis2, angle) {
      const half = angle * 0.5;
      const s = Math.sin(half);
      this.x = axis2.x * s;
      this.y = axis2.y * s;
      this.z = axis2.z * s;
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
  var FNV_OFFSET = 2166136261;
  var FNV_PRIME = 16777619;
  function hashString(str, seed = FNV_OFFSET) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, FNV_PRIME) >>> 0;
    }
    return h >>> 0;
  }
  function canonicalStringify(value, visiting =                 new WeakSet()) {
    var _a;
    if (value === null || typeof value !== "object") {
      if (typeof value === "number" && !Number.isFinite(value)) return "null";
      return (_a = JSON.stringify(value)) != null ? _a : "null";
    }
    if (visiting.has(value)) {
      throw new Error("DeterministicHash: \u4E0D\u652F\u6301\u5FAA\u73AF\u5F15\u7528");
    }
    visiting.add(value);
    try {
      if (value instanceof Date) return `"@date:${value.getTime()}"`;
      if (value instanceof Float32Array || value instanceof Float64Array) {
        return `[${Array.from(value).join(",")}]`;
      }
      if (Array.isArray(value)) {
        return `[${value.map((v) => canonicalStringify(v, visiting)).join(",")}]`;
      }
      const obj = value;
      const keys = Object.keys(obj).sort();
      const parts = [];
      for (const key of keys) {
        if (obj[key] === void 0) continue;
        parts.push(`${JSON.stringify(key)}:${canonicalStringify(obj[key], visiting)}`);
      }
      return `{${parts.join(",")}}`;
    } finally {
      visiting.delete(value);
    }
  }
  function toHex(value, width = 8) {
    return (value >>> 0).toString(16).toUpperCase().padStart(width, "0");
  }
  function stableFeature(value) {
    const canonical = canonicalStringify(value);
    const hi = hashString(canonical, FNV_OFFSET);
    const lo = hashString(canonical, 2654435769);
    return `FEA:${toHex(hi)}${toHex(lo)}`;
  }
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
      for (let axis2 = 0; axis2 < 3; axis2++) {
        const u = (axis2 + 1) % 3;
        const v = (axis2 + 2) % 3;
        for (const sign of [-1, 1]) {
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          const faceUv = [[0, 0], [1, 0], [1, 1], [0, 1]];
          const ids = corners.map(([su, sv], index) => {
            const p = [0, 0, 0];
            p[axis2] = half[axis2] * sign;
            p[u] = ext[u] * su;
            p[v] = ext[v] * sv;
            const n = [0, 0, 0];
            n[axis2] = sign;
            return addVertex(p[0], p[1], p[2], n[0], n[1], n[2], faceUv[index][0], faceUv[index][1]);
          });
          addQuad(ids[0], ids[1], ids[2], ids[3]);
        }
      }
      for (let axis2 = 0; axis2 < 3; axis2++) {
        const b = (axis2 + 1) % 3;
        const c = (axis2 + 2) % 3;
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
                p[axis2] = ext[axis2] * sa;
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
      let el = null;
      if (options.canvasId) {
        el = document.getElementById(options.canvasId);
        if (!el) {
          throw new Error(`[Nova3D] \u627E\u4E0D\u5230 id \u4E3A "${options.canvasId}" \u7684 canvas`);
        }
      } else {
        el = document.querySelector("canvas");
        if (!el) {
          el = document.createElement("canvas");
          document.body.appendChild(el);
        }
      }
      if (options.width) el.width = options.width;
      if (options.height) el.height = options.height;
      const canvasEl = el;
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
      const el = canvas.native;
      if (!el) return () => {
      };
      let dragging = false;
      const toPayload = (e, type) => {
        var _a;
        const rect = el.getBoundingClientRect();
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
        (_a = el.setPointerCapture) == null ? void 0 : _a.call(el, e.pointerId);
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
        (_a = el.releasePointerCapture) == null ? void 0 : _a.call(el, e.pointerId);
        listener(toPayload(e, "pointerup"));
      };
      const onWheel = (e) => {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        listener({
          type: "pointermove",
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          button: 0,
          raw: e
        });
      };
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      el.addEventListener("wheel", onWheel, { passive: false });
      return () => {
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        el.removeEventListener("wheel", onWheel);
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
        const location2 = program.getUniformLocation(name);
        if (!location2) continue;
        if (typeof value === "number") {
          gl.uniform1f(location2, value);
        } else if (typeof value === "boolean") {
          gl.uniform1f(location2, value ? 1 : 0);
        } else {
          const array = value instanceof Float32Array ? value : new Float32Array(value);
          if (array.length === 1) gl.uniform1fv(location2, array);
          else if (array.length === 2) gl.uniform2fv(location2, array);
          else if (array.length === 3) gl.uniform3fv(location2, array);
          else if (array.length === 4) gl.uniform4fv(location2, array);
          else if (array.length === 9) gl.uniformMatrix3fv(location2, false, array);
          else if (array.length === 16) gl.uniformMatrix4fv(location2, false, array);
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
        const location2 = program.getUniformLocation(name);
        if (!location2) continue;
        texture.bind(unit);
        gl.uniform1i(location2, unit);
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
      const element2 = (_b = canvas == null ? void 0 : canvas.native) != null ? _b : canvas;
      if (this._options.sizeMode === "canvas" && element2 && typeof element2.clientWidth === "number") {
        const cssWidth = element2.clientWidth;
        const cssHeight = element2.clientHeight;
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
        const element2 = (_b = canvas == null ? void 0 : canvas.native) != null ? _b : canvas;
        if (element2 instanceof Element) {
          this._canvasObserver = new ResizeObserver(() => this.resize());
          this._canvasObserver.observe(element2);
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
  function validateSceneSpec(spec) {
    const errors = [];
    const warnings = [];
    if (spec === null || typeof spec !== "object" || Array.isArray(spec)) {
      return { ok: false, errors: ["\u573A\u666F\u5FC5\u987B\u662F JSON \u5BF9\u8C61"], warnings };
    }
    const s = spec;
    const validGeometries =                 new Set([
      "box",
      "sphere",
      "plane",
      "cylinder",
      "cone",
      "torus",
      "icosphere",
      "capsule",
      "pyramid",
      "wedge",
      "ribbon"
    ]);
    const validLights =                 new Set(["ambient", "directional", "point"]);
    const checkNode = (node, path, depth) => {
      if (depth > 16) {
        warnings.push(`${path}: \u5C42\u7EA7\u8D85\u8FC7 16\uFF0C\u5DF2\u622A\u65AD`);
        return;
      }
      if (node === null || typeof node !== "object" || Array.isArray(node)) {
        errors.push(`${path}: \u8282\u70B9\u5FC5\u987B\u662F\u5BF9\u8C61`);
        return;
      }
      const n = node;
      if (n.position !== void 0 && !isVec3(n.position)) {
        errors.push(`${path}.position: \u5FC5\u987B\u662F [x, y, z] \u4E09\u4E2A\u6570\u5B57`);
      }
      if (n.rotation !== void 0 && !isVec3(n.rotation)) {
        errors.push(`${path}.rotation: \u5FC5\u987B\u662F [x, y, z] \u4E09\u4E2A\u6570\u5B57`);
      }
      if (n.scale !== void 0 && !(typeof n.scale === "number" || isVec3(n.scale))) {
        errors.push(`${path}.scale: \u5FC5\u987B\u662F\u6570\u5B57\u6216 [x, y, z]`);
      }
      if (n.mesh !== void 0) {
        if (n.mesh === null || typeof n.mesh !== "object") {
          errors.push(`${path}.mesh: \u5FC5\u987B\u662F\u5BF9\u8C61`);
        } else {
          const mesh = n.mesh;
          if (mesh.geometry === null || typeof mesh.geometry !== "object") {
            errors.push(`${path}.mesh.geometry: \u7F3A\u5931`);
          } else {
            const geom = mesh.geometry;
            if (typeof geom.type !== "string" || !validGeometries.has(geom.type)) {
              errors.push(`${path}.mesh.geometry.type: \u672A\u77E5\u7C7B\u578B "${String(geom.type)}"\uFF0C\u652F\u6301 ${[...validGeometries].join("/")}`);
            }
          }
        }
      }
      if (n.children !== void 0) {
        if (!Array.isArray(n.children)) {
          errors.push(`${path}.children: \u5FC5\u987B\u662F\u6570\u7EC4`);
        } else {
          n.children.forEach((child, i) => checkNode(child, `${path}.children[${i}]`, depth + 1));
        }
      }
    };
    if (s.version !== void 0 && typeof s.version !== "number") {
      warnings.push("version \u5E94\u4E3A\u6570\u5B57\uFF0C\u5DF2\u5FFD\u7565");
    }
    if (s.nodes !== void 0) {
      if (!Array.isArray(s.nodes)) {
        errors.push("nodes: \u5FC5\u987B\u662F\u6570\u7EC4");
      } else {
        s.nodes.forEach((node, i) => checkNode(node, `nodes[${i}]`, 0));
      }
    }
    if (s.lights !== void 0) {
      if (!Array.isArray(s.lights)) {
        errors.push("lights: \u5FC5\u987B\u662F\u6570\u7EC4");
      } else {
        s.lights.forEach((light, i) => {
          if (light === null || typeof light !== "object") {
            errors.push(`lights[${i}]: \u5FC5\u987B\u662F\u5BF9\u8C61`);
            return;
          }
          const l = light;
          if (typeof l.type !== "string" || !validLights.has(l.type)) {
            errors.push(`lights[${i}].type: \u672A\u77E5\u7C7B\u578B "${String(l.type)}"`);
          }
        });
      }
    }
    if (s.camera !== void 0 && (s.camera === null || typeof s.camera !== "object")) {
      errors.push("camera: \u5FC5\u987B\u662F\u5BF9\u8C61");
    }
    return { ok: errors.length === 0, errors, warnings };
  }
  function isVec3(v) {
    return Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === "number" && Number.isFinite(n));
  }
  var DEFAULT_BG = "#14171c";
  function buildScene(world, spec, options = {}) {
    const opts = { clear: true, ensureCamera: true, ensureLight: true, ...options };
    const report = { meshes: 0, lights: 0, camera: false, skipped: [], warnings: [] };
    let parsed;
    if (typeof spec === "string") {
      try {
        parsed = JSON.parse(spec);
      } catch (e) {
        report.skipped.push(`JSON \u89E3\u6790\u5931\u8D25: ${e.message}`);
        return report;
      }
    } else {
      parsed = spec;
    }
    const validation = validateSceneSpec(parsed);
    report.warnings.push(...validation.warnings);
    if (!validation.ok) {
      report.skipped.push(...validation.errors);
    }
    if (opts.clear) {
      for (const child of [...world.root.children]) world.root.remove(child);
      world.mainCameraNode = null;
    }
    world.clearColor = safeColor(parsed.background, DEFAULT_BG);
    if (parsed.fog && typeof parsed.fog === "object") {
      world.fogColor = safeColor(parsed.fog.color, DEFAULT_BG);
      world.fogNear = finite(parsed.fog.near, 10);
      world.fogFar = finite(parsed.fog.far, 0);
    } else {
      world.fogFar = 0;
    }
    if (parsed.ambient && typeof parsed.ambient === "object") {
      world.ambientColor = safeColor(parsed.ambient.color, "#ffffff");
      world.ambientIntensity = clamp(finite(parsed.ambient.intensity, 0.25), 0, 5);
    }
    if (Array.isArray(parsed.lights)) {
      for (const [i, light] of parsed.lights.entries()) {
        const node = buildLight(light, i);
        if (!node) {
          report.skipped.push(`lights[${i}]: \u65E0\u6CD5\u6784\u5EFA`);
          continue;
        }
        world.addLight(node);
        report.lights++;
      }
    }
    if (Array.isArray(parsed.nodes)) {
      for (const [i, nodeSpec] of parsed.nodes.entries()) {
        const node = buildNode(nodeSpec, `nodes[${i}]`, report, opts.geometryCache, opts.stats);
        if (node) world.root.add(node);
      }
    }
    if (parsed.camera && typeof parsed.camera === "object") {
      const cameraNode = buildCamera(parsed.camera);
      world.setMainCamera(cameraNode);
      report.camera = true;
    }
    if (!report.camera && opts.ensureCamera) {
      world.setMainCamera(defaultCamera());
      report.warnings.push("\u8F93\u5165\u672A\u63D0\u4F9B\u76F8\u673A\uFF0C\u5DF2\u8865\u9ED8\u8BA4\u76F8\u673A");
    }
    if (report.lights === 0 && !parsed.ambient && opts.ensureLight) {
      world.ambientColor = Color.fromString("#ffffff");
      world.ambientIntensity = 0.25;
      const sun = LightNodeFrom(Light.directional("#ffffff", 1.6), "Sun", [-45, 35, 0]);
      world.addLight(sun);
      report.lights++;
      report.warnings.push("\u8F93\u5165\u672A\u63D0\u4F9B\u706F\u5149\uFF0C\u5DF2\u8865\u9ED8\u8BA4\u73AF\u5883\u5149+\u5E73\u884C\u5149");
    }
    return report;
  }
  function buildNode(spec, path, report, geometryCache, stats) {
    if (spec === null || typeof spec !== "object" || Array.isArray(spec)) {
      report.skipped.push(`${path}: \u8282\u70B9\u4E0D\u662F\u5BF9\u8C61`);
      return null;
    }
    let node;
    if (spec.mesh && typeof spec.mesh === "object") {
      const geometry = buildGeometry(spec.mesh.geometry, `${path}.mesh.geometry`, report, geometryCache, stats);
      if (!geometry) return null;
      const material = buildMaterial(spec.mesh.material);
      const mesh = new Mesh(geometry, material, spec.name || "Mesh");
      const instances = finite(spec.mesh.instances, 1);
      mesh.instanceCount = Math.max(1, Math.floor(instances));
      node = mesh;
      report.meshes++;
    } else {
      node = new Node(spec.name || "Node");
    }
    applyTransform(node, spec, path, report);
    if (Array.isArray(spec.children)) {
      spec.children.forEach((child, i) => {
        const built = buildNode(child, `${path}.children[${i}]`, report, geometryCache, stats);
        if (built) node.add(built);
      });
    }
    return node;
  }
  function applyTransform(node, spec, path, report) {
    if (Array.isArray(spec.position) && spec.position.length === 3) {
      node.transform.setPosition(spec.position[0], spec.position[1], spec.position[2]);
    }
    if (Array.isArray(spec.rotation) && spec.rotation.length === 3) {
      node.transform.setEuler(spec.rotation[0], spec.rotation[1], spec.rotation[2]);
    }
    if (spec.scale !== void 0) {
      if (typeof spec.scale === "number") {
        node.transform.setScale(spec.scale);
      } else if (Array.isArray(spec.scale) && spec.scale.length === 3) {
        node.transform.setScale(spec.scale[0], spec.scale[1], spec.scale[2]);
      } else {
        report.skipped.push(`${path}.scale: \u683C\u5F0F\u975E\u6CD5\uFF0C\u5DF2\u5FFD\u7565`);
      }
    }
  }
  function buildGeometry(spec, path, report, geometryCache, stats) {
    if (!spec || typeof spec !== "object" || typeof spec.type !== "string") {
      report.skipped.push(`${path}: \u7F3A\u5C11 geometry.type`);
      return null;
    }
    const args = Array.isArray(spec.args) ? spec.args.filter((n2) => typeof n2 === "number" && Number.isFinite(n2)) : [];
    const seg = Math.max(3, Math.min(64, Math.floor(finite(spec.segments, 0) || 16)));
    const n = (i, d) => args[i] !== void 0 && args[i] > 0 ? args[i] : d;
    const cacheKey = geometryCache ? `geo:${stableFeature({ type: spec.type, args, seg })}` : "";
    if (geometryCache) {
      const cached = geometryCache.get(cacheKey);
      if (cached) {
        stats && stats.geometryCacheHits++;
        return cached;
      }
    }
    stats && stats.geometryBuilds++;
    let built = null;
    try {
      switch (spec.type) {
        case "box":
          built = GeometryFactory.box({ width: n(0, 1), height: n(1, 1), depth: n(2, 1), segments: Math.max(1, Math.floor(n(3, 1))) });
          break;
        case "sphere":
          built = GeometryFactory.sphere(n(0, 0.5), seg, Math.max(2, Math.floor(seg / 2)));
          break;
        case "plane":
          built = GeometryFactory.plane(n(0, 1), n(1, 1));
          break;
        case "cylinder":
          built = GeometryFactory.cylinder(n(0, 0.5), n(1, n(0, 0.5)), n(2, 1), seg);
          break;
        case "cone":
          built = GeometryFactory.cone(n(0, 0.5), n(1, 1), seg);
          break;
        case "torus":
          built = GeometryFactory.torus(n(0, 0.5), n(1, 0.15), Math.min(seg, 24), Math.max(8, seg * 2));
          break;
        case "icosphere":
          built = GeometryFactory.icosphere(n(0, 0.5));
          break;
        case "capsule":
          built = GeometryFactory.capsule(n(0, 0.35), n(1, 0.3), Math.max(2, Math.floor(n(2, 4))), Math.max(3, Math.floor(n(3, 10))));
          break;
        case "pyramid":
          built = GeometryFactory.flatNormals(GeometryFactory.cone(n(0, 0.5), n(1, 1), 4));
          break;
        case "wedge":
          built = GeometryFactory.wedge(n(0, 1), n(1, 1), n(2, 1));
          break;
        case "ribbon":
          built = GeometryFactory.ribbon(Math.max(4, Math.floor(n(0, 10))));
          break;
        default:
          report.skipped.push(`${path}: \u672A\u77E5\u51E0\u4F55\u4F53 "${spec.type}"`);
          return null;
      }
    } catch (e) {
      report.skipped.push(`${path}: \u51E0\u4F55\u4F53\u6784\u5EFA\u5931\u8D25 ${e.message}`);
      return null;
    }
    if (built && geometryCache) geometryCache.set(cacheKey, built);
    return built;
  }
  function buildMaterial(spec) {
    const s = spec && typeof spec === "object" ? spec : {};
    const type = s.wireframe ? "wireframe" : s.unlit ? "unlit" : "standard";
    const material = new Material({
      name: "AIMaterial",
      type,
      baseColor: safeColor(s.color, "#ffffff"),
      metallic: clamp(finite(s.metallic, 0), 0, 1),
      roughness: clamp(finite(s.roughness, 0.8), 0, 1),
      opacity: clamp(finite(s.opacity, 1), 0, 1),
      side: s.side === "back" || s.side === "double" ? s.side : "front"
    });
    if (s.emissive) {
      material.emissive = safeColor(s.emissive, "#000000");
      material.emissiveIntensity = clamp(finite(s.emissiveIntensity, 1), 0, 10);
    }
    return material;
  }
  function buildLight(spec, index) {
    if (!spec || typeof spec !== "object") return null;
    const intensity = clamp(finite(spec.intensity, 1), 0, 20);
    const color = safeColor(spec.color, "#ffffff");
    switch (spec.type) {
      case "ambient":
        return LightNodeFrom(Light.ambient(color, intensity), `Ambient_${index}`);
      case "directional": {
        const node = LightNodeFrom(Light.directional(color, intensity), `Directional_${index}`);
        if (Array.isArray(spec.position) && spec.position.length === 3) {
          node.transform.setPosition(spec.position[0], spec.position[1], spec.position[2]);
          node.transform.setEuler(-30, 30, 0);
        }
        return node;
      }
      case "point": {
        const node = LightNodeFrom(Light.point(color, intensity, clamp(finite(spec.range, 12), 0, 1e3)), `Point_${index}`);
        if (Array.isArray(spec.position) && spec.position.length === 3) {
          node.transform.setPosition(spec.position[0], spec.position[1], spec.position[2]);
        }
        return node;
      }
      default:
        return null;
    }
  }
  function LightNodeFrom(light, name, euler) {
    const node = new LightNode(light, name);
    if (euler) node.transform.setEuler(euler[0], euler[1], euler[2]);
    return node;
  }
  function buildCamera(spec) {
    const camera = new Camera("AICamera");
    camera.setPerspective(
      clamp(finite(spec.fov, 50), 10, 120),
      clamp(finite(spec.near, 0.1), 1e-3, 100),
      Math.max(finite(spec.far, 1e3), 1)
    );
    const node = new CameraNode(camera, "AICamera");
    const pos = spec.position;
    node.transform.setPosition(
      finite(pos == null ? void 0 : pos[0], 4),
      finite(pos == null ? void 0 : pos[1], 4),
      finite(pos == null ? void 0 : pos[2], 6)
    );
    const target = spec.target;
    node.transform.lookAt(new Vec3(finite(target == null ? void 0 : target[0], 0), finite(target == null ? void 0 : target[1], 0), finite(target == null ? void 0 : target[2], 0)));
    return node;
  }
  function defaultCamera() {
    const node = new CameraNode(new Camera("DefaultCamera").setPerspective(50, 0.1, 1e3), "DefaultCamera");
    node.transform.setPosition(4, 4, 6);
    node.transform.lookAt(new Vec3(0, 0, 0));
    return node;
  }
  var NAMED_COLORS = {
    white: "#ffffff",
    black: "#000000",
    red: "#ff0000",
    green: "#00ff00",
    blue: "#0000ff",
    yellow: "#ffff00",
    orange: "#ffa500",
    purple: "#800080",
    pink: "#ffc0cb",
    gray: "#808080",
    grey: "#808080",
    cyan: "#00ffff",
    magenta: "#ff00ff",
    brown: "#a52a2a",
    gold: "#ffd700",
    silver: "#c0c0c0",
    teal: "#008080",
    navy: "#000080",
    lime: "#00ff00",
    coral: "#ff7f50"
  };
  function safeColor(value, fallback) {
    if (typeof value !== "string") return Color.fromString(fallback);
    const s = value.trim();
    if (s.startsWith("#")) {
      const hex = s.slice(1);
      if (/^[0-9a-f]{3}$|^[0-9a-f]{6}$|^[0-9a-f]{8}$/i.test(hex)) {
        return Color.fromString(s);
      }
      return Color.fromString(fallback);
    }
    if (/^rgba?\(/i.test(s)) return Color.fromString(s);
    const named = NAMED_COLORS[s.toLowerCase()];
    return named ? Color.fromString(named) : Color.fromString(fallback);
  }
  function finite(value, fallback) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
  }
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }
  var EntityStore = class {
    constructor() {
      this._nextId = 1;
      this._alive =                 new Set();
      this._components =                 new Map();
    }
    create() {
      const id = this._nextId++;
      this._alive.add(id);
      return id;
    }
    destroy(id) {
      if (!this._alive.delete(id)) return false;
      for (const store of this._components.values()) store.delete(id);
      return true;
    }
    has(id) {
      return this._alive.has(id);
    }
    get size() {
      return this._alive.size;
    }
    add(id, key, value) {
      if (!this._alive.has(id)) throw new Error(`\u5B9E\u4F53 ${id} \u4E0D\u5B58\u5728`);
      let store = this._components.get(key);
      if (!store) {
        store =                 new Map();
        this._components.set(key, store);
      }
      store.set(id, value);
    }
    get(id, key) {
      var _a;
      return (_a = this._components.get(key)) == null ? void 0 : _a.get(id);
    }
    require(id, key) {
      const value = this.get(id, key);
      if (value === void 0) throw new Error(`\u5B9E\u4F53 ${id} \u7F3A\u5C11\u7EC4\u4EF6 ${key}`);
      return value;
    }
    remove(id, key) {
      var _a, _b;
      return (_b = (_a = this._components.get(key)) == null ? void 0 : _a.delete(id)) != null ? _b : false;
    }
    query(...keys) {
      if (keys.length === 0) return [...this._alive].sort((a, b) => a - b);
      const stores = keys.map((key) => this._components.get(key));
      if (stores.some((store) => !store)) return [];
      const [first, ...rest] = stores;
      const result = [];
      for (const id of first.keys()) {
        if (!this._alive.has(id)) continue;
        if (rest.every((store) => store.has(id))) result.push(id);
      }
      return result.sort((a, b) => a - b);
    }
    clear() {
      this._alive.clear();
      this._components.clear();
    }
  };
  var GameEventBus = class {
    constructor() {
      this._handlers =                 new Map();
    }
    on(type, handler) {
      let set = this._handlers.get(type);
      if (!set) {
        set =                 new Set();
        this._handlers.set(type, set);
      }
      const wrapped = handler;
      set.add(wrapped);
      return () => {
        set.delete(wrapped);
      };
    }
    emit(type, payload) {
      const set = this._handlers.get(type);
      if (!set) return;
      for (const handler of [...set]) handler(payload);
    }
    clear() {
      this._handlers.clear();
    }
  };
  var FixedStepDriver = class {
    constructor(options) {
      this._accumulator = 0;
      var _a;
      if (!Number.isFinite(options.stepMs) || options.stepMs <= 0) {
        throw new Error("stepMs \u5FC5\u987B\u662F\u6B63\u6709\u9650\u6570");
      }
      const max = (_a = options.maxSubSteps) != null ? _a : 5;
      if (!Number.isInteger(max) || max < 1) {
        throw new Error("maxSubSteps \u5FC5\u987B\u662F >= 1 \u7684\u6574\u6570");
      }
      this.stepMs = options.stepMs;
      this.maxSubSteps = max;
    }
    advance(deltaMs, update) {
      if (!Number.isFinite(deltaMs) || deltaMs < 0) {
        throw new Error("deltaMs \u5FC5\u987B\u662F\u975E\u8D1F\u6709\u9650\u6570");
      }
      this._accumulator += deltaMs;
      const budget = this.stepMs * this.maxSubSteps;
      const droppedMs = Math.max(0, this._accumulator - budget);
      this._accumulator = Math.min(this._accumulator, budget);
      let steps = 0;
      while (this._accumulator >= this.stepMs) {
        update(this.stepMs / 1e3);
        this._accumulator -= this.stepMs;
        steps++;
      }
      return { steps, alpha: this._accumulator / this.stepMs, droppedMs };
    }
    reset() {
      this._accumulator = 0;
    }
  };
  var GridMap = class {
    constructor(rows, blockedChar = "#") {
      if (rows.length === 0) throw new Error("\u5730\u56FE\u81F3\u5C11\u5305\u542B\u4E00\u884C");
      const width = rows[0].length;
      if (width === 0) throw new Error("\u5730\u56FE\u81F3\u5C11\u5305\u542B\u4E00\u5217");
      for (const [z, row] of rows.entries()) {
        if (row.length !== width) throw new Error(`\u5730\u56FE\u7B2C ${z} \u884C\u5BBD\u5EA6\u4E0D\u4E00\u81F4`);
      }
      this.width = width;
      this.height = rows.length;
      this._blocked = rows.flatMap((row) => [...row].map((cell) => cell === blockedChar));
    }
    isBlockedCell(x, z) {
      if (!Number.isInteger(x) || !Number.isInteger(z)) return true;
      if (x < 0 || x >= this.width || z < 0 || z >= this.height) return true;
      return this._blocked[z * this.width + x];
    }
    isBlockedAt(x, z) {
      return this.isBlockedCell(Math.round(x), Math.round(z));
    }
    canOccupy(x, z, radius) {
      if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(radius) || radius < 0) return false;
      const minX = Math.floor(x - radius + 0.5);
      const maxX = Math.floor(x + radius + 0.5);
      const minZ = Math.floor(z - radius + 0.5);
      const maxZ = Math.floor(z + radius + 0.5);
      for (let cellZ = minZ; cellZ <= maxZ; cellZ++) {
        for (let cellX = minX; cellX <= maxX; cellX++) {
          if (this.isBlockedCell(cellX, cellZ)) return false;
        }
      }
      return true;
    }
    cellToWorld(x, z) {
      return { x, z };
    }
  };
  var COMPONENT = {
    Transform: "transform",
    Motion: "motion",
    Collider: "collider"
  };
  var GridMovementSystem = class {
    constructor(grid) {
      this.grid = grid;
      this.name = "grid-movement";
    }
    update(runtime, dtSeconds) {
      if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
      for (const id of runtime.entities.query(COMPONENT.Transform, COMPONENT.Motion, COMPONENT.Collider)) {
        const transform = runtime.entities.require(id, COMPONENT.Transform);
        const motion = runtime.entities.require(id, COMPONENT.Motion);
        const collider = runtime.entities.require(id, COMPONENT.Collider);
        const dx = motion.velocity.x * motion.speed * dtSeconds;
        const dz = motion.velocity.z * motion.speed * dtSeconds;
        if (dx === 0 && dz === 0) continue;
        const targetX = transform.position.x + dx;
        const targetZ = transform.position.z + dz;
        if (this.grid.canOccupy(targetX, targetZ, collider.radius)) {
          transform.position.x = targetX;
          transform.position.z = targetZ;
        } else {
          let moved = false;
          if (dx !== 0 && this.grid.canOccupy(targetX, transform.position.z, collider.radius)) {
            transform.position.x = targetX;
            moved = true;
          }
          if (dz !== 0 && this.grid.canOccupy(transform.position.x, targetZ, collider.radius)) {
            transform.position.z = targetZ;
            moved = true;
          }
          if (!moved) {
            motion.velocity.x = 0;
            motion.velocity.z = 0;
          }
        }
        if (motion.velocity.x !== 0 || motion.velocity.z !== 0) {
          transform.facing = Math.atan2(motion.velocity.x, motion.velocity.z);
        }
      }
    }
  };
  var GameRuntime = class {
    constructor(driverOptions = { stepMs: 1e3 / 60 }) {
      this.entities = new EntityStore();
      this.events = new GameEventBus();
      this._systems = [];
      this.driver = new FixedStepDriver(driverOptions);
    }
    get systems() {
      return this._systems.map((system) => system.name);
    }
    addSystem(system) {
      if (this._systems.some((existing) => existing.name === system.name)) {
        throw new Error(`\u7CFB\u7EDF ${system.name} \u5DF2\u5B58\u5728`);
      }
      this._systems.push(system);
      return this;
    }
    removeSystem(name) {
      const index = this._systems.findIndex((system) => system.name === name);
      if (index < 0) return false;
      this._systems.splice(index, 1);
      return true;
    }
    step(dtSeconds) {
      if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
      for (const system of [...this._systems]) {
        try {
          system.update(this, dtSeconds);
        } catch (error) {
          this.events.emit("systemError", { system: system.name, error });
        }
      }
      this.events.emit("step", { dtSeconds });
    }
    advance(deltaMs) {
      return this.driver.advance(deltaMs, (dtSeconds) => this.step(dtSeconds));
    }
    reset() {
      this._systems.length = 0;
      this.entities.clear();
      this.events.clear();
      this.driver.reset();
    }
  };
  var InputState = class {
    constructor() {
      this._down =                 new Set();
    }
    press(code) {
      this._down.add(code);
    }
    release(code) {
      this._down.delete(code);
    }
    isDown(code) {
      return this._down.has(code);
    }
    axis() {
      let x = 0;
      let z = 0;
      if (this._down.has("KeyA") || this._down.has("ArrowLeft")) x -= 1;
      if (this._down.has("KeyD") || this._down.has("ArrowRight")) x += 1;
      if (this._down.has("KeyW") || this._down.has("ArrowUp")) z -= 1;
      if (this._down.has("KeyS") || this._down.has("ArrowDown")) z += 1;
      const length = Math.hypot(x, z);
      if (length === 0) return { x: 0, z: 0 };
      return { x: x / length, z: z / length };
    }
    clear() {
      this._down.clear();
    }
  };
  var CHARACTERS = [
    {
      id: "pathfinder",
      name: "\u5BFB\u8FF9\u8005",
      title: "\u9057\u8FF9\u5411\u5BFC",
      color: "#4CC9F0",
      speed: 3.2,
      radius: 0.28,
      description: "\u4F9D\u9760\u7B97\u5B50\u7B56\u7565\u7F51\u7EDC\u5224\u65AD\u4E0B\u4E00\u6B65\uFF0C\u4F18\u5148\u6536\u96C6\u80FD\u91CF\u518D\u524D\u5F80\u51FA\u53E3\u3002"
    },
    {
      id: "warden",
      name: "\u5B88\u706F\u4EBA",
      title: "\u5149\u80FD\u5B88\u536B",
      color: "#FFD166",
      speed: 2.8,
      radius: 0.3,
      description: "\u79FB\u52A8\u66F4\u7A33\uFF0C\u9002\u5408\u89C2\u5BDF\u7B56\u7565\u7F51\u7EDC\u5728\u72ED\u7A84\u8D70\u5ECA\u91CC\u7684\u8868\u73B0\u3002"
    }
  ];
  function createRandom(seed) {
    let state = seed >>> 0 || 2654435769;
    return () => {
      state = Math.imul(state, 1664525) + 1013904223 >>> 0;
      return state / 4294967296;
    };
  }
  function shuffle(items, random) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const temp = items[i];
      items[i] = items[j];
      items[j] = temp;
    }
    return items;
  }
  var DIRECTIONS = [
    { x: 0, z: -1 },
    { x: 1, z: 0 },
    { x: 0, z: 1 },
    { x: -1, z: 0 }
  ];
  function isWall(rows, x, z) {
    return rows[z][x] === "#";
  }
  function distanceField(rows, start) {
    const width = rows[0].length;
    const distance = new Int32Array(width * rows.length).fill(-1);
    const queue = [start];
    distance[start.z * width + start.x] = 0;
    let head = 0;
    while (head < queue.length) {
      const cell = queue[head++];
      const current = distance[cell.z * width + cell.x];
      for (const delta of DIRECTIONS) {
        const next = { x: cell.x + delta.x, z: cell.z + delta.z };
        if (next.x < 0 || next.x >= width || next.z < 0 || next.z >= rows.length) continue;
        if (isWall(rows, next.x, next.z)) continue;
        const index = next.z * width + next.x;
        if (distance[index] >= 0) continue;
        distance[index] = current + 1;
        queue.push(next);
      }
    }
    return distance;
  }
  function manhattan(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
  }
  function generateLabyrinthLevel(options) {
    const { width, height, seed, braidRate, collectibleCount } = options;
    if (width < 7 || height < 7 || width % 2 === 0 || height % 2 === 0) {
      throw new Error("\u8FF7\u5BAB\u5BBD\u9AD8\u5FC5\u987B\u662F\u5947\u6570\u4E14\u4E0D\u5C0F\u4E8E 7");
    }
    if (braidRate < 0 || braidRate > 1) throw new Error("braidRate \u5FC5\u987B\u5728 0~1 \u4E4B\u95F4");
    if (collectibleCount < 1) throw new Error("\u81F3\u5C11\u9700\u8981\u4E00\u4E2A\u80FD\u91CF\u70B9");
    const random = createRandom(seed);
    const rows = Array.from({ length: height }, () => Array.from({ length: width }, () => "#"));
    const start = { x: 1, z: 1 };
    const visited =                 new Set([start.z * width + start.x]);
    const stack = [start];
    rows[start.z][start.x] = ".";
    while (stack.length > 0) {
      const cell = stack[stack.length - 1];
      const candidates2 = shuffle([...DIRECTIONS], random).map((delta) => ({ x: cell.x + delta.x * 2, z: cell.z + delta.z * 2, delta })).filter(
        (next) => next.x > 0 && next.x < width - 1 && next.z > 0 && next.z < height - 1 && !visited.has(next.z * width + next.x)
      );
      if (candidates2.length === 0) {
        stack.pop();
        continue;
      }
      const chosen2 = candidates2[0];
      rows[cell.z + chosen2.delta.z][cell.x + chosen2.delta.x] = ".";
      rows[chosen2.z][chosen2.x] = ".";
      visited.add(chosen2.z * width + chosen2.x);
      stack.push({ x: chosen2.x, z: chosen2.z });
    }
    for (let z = 1; z < height - 1; z++) {
      for (let x = 1; x < width - 1; x++) {
        if (!isWall(rows, x, z) || random() >= braidRate) continue;
        const horizontal = !isWall(rows, x, z - 1) && !isWall(rows, x, z + 1) && isWall(rows, x - 1, z) && isWall(rows, x + 1, z);
        const vertical = !isWall(rows, x - 1, z) && !isWall(rows, x + 1, z) && isWall(rows, x, z - 1) && isWall(rows, x, z + 1);
        if (horizontal || vertical) rows[z][x] = ".";
      }
    }
    const goal = { x: width - 2, z: height - 2 };
    const distance = distanceField(rows, start);
    if (distance[goal.z * width + goal.x] < 0) throw new Error("\u8FF7\u5BAB\u751F\u6210\u5931\u8D25\uFF1A\u51FA\u53E3\u4E0D\u53EF\u8FBE");
    const candidates = [];
    for (let z = 1; z < height - 1; z++) {
      for (let x = 1; x < width - 1; x++) {
        if (isWall(rows, x, z)) continue;
        if (distance[z * width + x] < 10) continue;
        if (manhattan({ x, z }, start) === 0 || manhattan({ x, z }, goal) === 0) continue;
        candidates.push({ x, z });
      }
    }
    candidates.sort((a, b) => distance[b.z * width + b.x] - distance[a.z * width + a.x]);
    const chosen = [];
    for (const spacing of [6, 4, 2]) {
      for (const cell of candidates) {
        if (chosen.length >= collectibleCount) break;
        if (chosen.some((item) => manhattan(item, cell) < spacing)) continue;
        chosen.push(cell);
      }
      if (chosen.length >= collectibleCount) break;
    }
    if (chosen.length < collectibleCount) throw new Error("\u8FF7\u5BAB\u751F\u6210\u5931\u8D25\uFF1A\u53EF\u7528\u80FD\u91CF\u70B9\u4E0D\u8DB3");
    rows[start.z][start.x] = "S";
    rows[goal.z][goal.x] = "G";
    chosen.forEach((cell) => {
      rows[cell.z][cell.x] = "*";
    });
    return {
      id: options.id,
      name: options.name,
      rows: rows.map((row) => row.join("")),
      cameraDistance: options.cameraDistance
    };
  }
  function findCells(rows, marker) {
    const result = [];
    rows.forEach((row, z) => {
      [...row].forEach((char, x) => {
        if (char === marker) result.push({ x, z });
      });
    });
    return result;
  }
  function parseLevel(def) {
    const spawns = findCells(def.rows, "S");
    const goals = findCells(def.rows, "G");
    if (spawns.length !== 1) throw new Error(`\u5173\u5361 ${def.id} \u5FC5\u987B\u6070\u597D\u6709\u4E00\u4E2A S`);
    if (goals.length !== 1) throw new Error(`\u5173\u5361 ${def.id} \u5FC5\u987B\u6070\u597D\u6709\u4E00\u4E2A G`);
    return {
      id: def.id,
      name: def.name,
      rows: def.rows,
      blockedRows: def.rows.map((row) => [...row].map((char) => char === "#" ? "#" : ".").join("")),
      spawn: spawns[0],
      goal: goals[0],
      collectibles: findCells(def.rows, "*"),
      cameraDistance: def.cameraDistance
    };
  }
  var LEVELS = [
    {
      id: "forest-gate",
      name: "\u6797\u95F4\u77F3\u95E8",
      cameraDistance: 12,
      rows: [
        "#########",
        "#S......#",
        "#.###.#.#",
        "#...*...#",
        "#.#.###.#",
        "#.....G.#",
        "#########"
      ]
    },
    {
      id: "sunken-hall",
      name: "\u6C89\u6CA1\u56DE\u5ECA",
      cameraDistance: 14,
      rows: [
        "##########",
        "#S.......#",
        "#.##.##..#",
        "#....#.*.#",
        "###..#...#",
        "#*...#.G.#",
        "#........#",
        "##########"
      ]
    },
    {
      id: "sky-terrace",
      name: "\u5929\u53F0\u8FF7\u5F84",
      cameraDistance: 16,
      rows: [
        "###########",
        "#S........#",
        "#.###.###.#",
        "#...#...#.#",
        "###.#.#.#.#",
        "#*..#.#..*#",
        "#.###.###.#",
        "#.......G.#",
        "###########"
      ]
    },
    generateLabyrinthLevel({
      id: "echo-spire",
      name: "\u56DE\u73AF\u5C16\u5854",
      width: 21,
      height: 21,
      seed: 20261202,
      braidRate: 0.18,
      collectibleCount: 6,
      cameraDistance: 26
    })
  ];
  function meshNode(name, geometry, position, color, options = {}) {
    var _a, _b, _c, _d;
    return {
      name,
      position,
      rotation: options.rotation,
      children: options.children,
      mesh: {
        geometry,
        material: {
          color,
          metallic: (_a = options.metallic) != null ? _a : 0.05,
          roughness: (_b = options.roughness) != null ? _b : 0.75,
          emissive: (_c = options.emissive) != null ? _c : "#000000",
          emissiveIntensity: (_d = options.intensity) != null ? _d : 0
        }
      }
    };
  }
  function cellHash(x, z) {
    const value = Math.imul(x + 101, 73856093) ^ Math.imul(z + 103, 19349663);
    return (value >>> 0) / 4294967296;
  }
  var WALL_COLORS = ["#3C4C60", "#44546A", "#35445A", "#4A5B70"];
  function wallNode(x, z, hash) {
    const height = 1.05 + hash * 0.7;
    let geometry;
    if (hash < 0.14) geometry = { type: "cylinder", args: [0.44, 0.5, height] };
    else if (hash < 0.26) geometry = { type: "pyramid", args: [0.52, height + 0.24] };
    else if (hash < 0.36) geometry = { type: "wedge", args: [0.94, height, 0.94] };
    else geometry = { type: "box", args: [0.96, height, 0.96] };
    const color = WALL_COLORS[Math.floor(hash * WALL_COLORS.length) % WALL_COLORS.length];
    const children = [];
    if (hash > 0.93) {
      children.push(
        meshNode(`wall-lamp-${x}-${z}`, { type: "icosphere", args: [0.1] }, [0, height * 0.5 + 0.08, 0], "#FFD166", {
          emissive: "#FFD166",
          intensity: 1.5,
          metallic: 0.3
        })
      );
    }
    return meshNode(`wall-${x}-${z}`, geometry, [x, height / 2, z], color, {
      roughness: 0.82,
      metallic: 0.08,
      children
    });
  }
  function collectibleNode(cell, index) {
    return meshNode(`collectible-${index}`, { type: "icosphere", args: [0.2] }, [cell.x, 0.66, cell.z], "#FFD166", {
      emissive: "#FFD166",
      intensity: 1.35,
      metallic: 0.25,
      roughness: 0.35,
      children: [
        meshNode(`collectible-ring-${index}`, { type: "torus", args: [0.34, 0.035] }, [0, 0, 0], "#FFE29A", {
          rotation: [Math.PI / 2.6, 0.4, 0],
          emissive: "#FFD166",
          intensity: 0.85
        })
      ]
    });
  }
  function goalNode(cell) {
    return meshNode("goal", { type: "torus", args: [0.36, 0.09] }, [cell.x, 0.52, cell.z], "#4CC9F0", {
      rotation: [Math.PI / 2, 0, 0],
      emissive: "#4CC9F0",
      intensity: 1.4,
      metallic: 0.35,
      children: [
        meshNode("goal-pedestal", { type: "cylinder", args: [0.26, 0.38, 0.44] }, [0, -0.42, 0], "#263B4A", {
          roughness: 0.7
        }),
        meshNode("goal-beam", { type: "cone", args: [0.2, 1.5] }, [0, 0.85, 0], "#4CC9F0", {
          emissive: "#4CC9F0",
          intensity: 0.45,
          roughness: 0.9
        })
      ]
    });
  }
  function playerNode(cell, character) {
    return meshNode("player", { type: "capsule", args: [0.22, 0.34, 4, 10] }, [cell.x, 0.68, cell.z], character.color, {
      metallic: 0.28,
      roughness: 0.42,
      children: [
        meshNode("player-halo", { type: "torus", args: [0.17, 0.025] }, [0, 0.42, 0], character.color, {
          rotation: [Math.PI / 2, 0, 0],
          emissive: character.color,
          intensity: 1.1
        })
      ]
    });
  }
  function buildLevelSceneSpec(parsed, character) {
    const rows = parsed.blockedRows.length;
    const cols = parsed.blockedRows[0].length;
    const centerX = (cols - 1) / 2;
    const centerZ = (rows - 1) / 2;
    const large = cols >= 15 && rows >= 15;
    const nodes = [
      meshNode("ground", { type: "box", args: [cols + 0.4, 0.6, rows + 0.4] }, [centerX, -0.3, centerZ], "#1B2430", {
        roughness: 0.96
      })
    ];
    for (let x = 0; x < cols; x += 2) {
      nodes.push(meshNode(`grid-x-${x}`, { type: "box", args: [0.024, 0.012, rows] }, [x, 8e-3, centerZ], "#2A3A4C", {
        roughness: 1
      }));
    }
    for (let z = 0; z < rows; z += 2) {
      nodes.push(meshNode(`grid-z-${z}`, { type: "box", args: [cols, 0.012, 0.024] }, [centerX, 8e-3, z], "#2A3A4C", {
        roughness: 1
      }));
    }
    parsed.blockedRows.forEach((row, z) => {
      [...row].forEach((cell, x) => {
        if (cell === "#") nodes.push(wallNode(x, z, cellHash(x, z)));
      });
    });
    parsed.collectibles.forEach((cell, index) => nodes.push(collectibleNode(cell, index)));
    nodes.push(goalNode(parsed.goal), playerNode(parsed.spawn, character));
    if (large) {
      const corners = [
        [-1.6, -1.6],
        [cols + 0.6, -1.6],
        [-1.6, rows + 0.6],
        [cols + 0.6, rows + 0.6]
      ];
      corners.forEach(([x, z], index) => {
        nodes.push(
          meshNode(`pillar-${index}`, { type: "cylinder", args: [0.22, 0.34, 2.6] }, [x, 1.3, z], "#33465A", {
            roughness: 0.75,
            children: [
              meshNode(`pillar-ring-${index}`, { type: "torus", args: [0.42, 0.05] }, [0, 1.12, 0], "#5B7C99", {
                rotation: [Math.PI / 2, 0, 0],
                emissive: "#3E6D8C",
                intensity: 0.65
              })
            ]
          })
        );
      });
      const span = Math.max(cols, rows);
      nodes.push(
        meshNode("skyline-arc", { type: "torus", args: [span * 0.46, 0.06] }, [centerX, 4.1, centerZ], "#2E4A5E", {
          rotation: [0, 0.35, 0],
          emissive: "#1C3B50",
          intensity: 0.5,
          metallic: 0.4
        })
      );
    }
    const distance = parsed.cameraDistance;
    const lights = [
      { type: "directional", color: "#dbeafe", intensity: 1.25, position: [centerX + 5, 10, centerZ + 4] },
      { type: "point", color: "#ffd166", intensity: 0.75, position: [parsed.goal.x, 2.6, parsed.goal.z], range: large ? 12 : 9 }
    ];
    if (large) {
      lights.push(
        { type: "point", color: "#4cc9f0", intensity: 0.6, position: [2, 3.2, 2], range: 14 },
        { type: "point", color: "#a78bfa", intensity: 0.55, position: [cols - 2, 3.2, rows - 2], range: 14 },
        { type: "point", color: "#ff8fa3", intensity: 0.4, position: [centerX, 4.4, centerZ], range: 16 }
      );
    }
    return {
      version: 1,
      name: parsed.name,
      background: "#0B1016",
      fog: { color: "#0B1016", near: distance * 1.6, far: distance * (large ? 3.6 : 4) },
      ambient: { color: "#ffffff", intensity: 0.42 },
      lights,
      camera: {
        position: [centerX + distance * 0.18, distance * 0.72, centerZ + distance * 0.82],
        target: [centerX, 0.6, centerZ],
        fov: 48,
        near: 0.1,
        far: large ? 180 : 120
      },
      nodes
    };
  }
  var ACTION_VECTORS = [
    { x: 0, z: 0 },
    { x: 0, z: -1 },
    { x: 0, z: 1 },
    { x: -1, z: 0 },
    { x: 1, z: 0 }
  ];
  var ACTION_COUNT = ACTION_VECTORS.length;
  var OBSERVATION_SIZE = 16;
  function createGameState(parsed) {
    return {
      levelId: parsed.id,
      player: { ...parsed.spawn },
      collected: parsed.collectibles.map(() => false),
      goal: { ...parsed.goal },
      collectibles: parsed.collectibles.map((cell) => ({ ...cell })),
      steps: 0,
      status: "playing"
    };
  }
  function sameCell(a, b) {
    return a.x === b.x && a.z === b.z;
  }
  function manhattan2(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
  }
  function clamp2(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
  function currentTarget(state) {
    let target = state.goal;
    let best = Infinity;
    state.collectibles.forEach((cell, index) => {
      if (state.collected[index]) return;
      const distance = manhattan2(state.player, cell);
      if (distance < best) {
        best = distance;
        target = cell;
      }
    });
    return target;
  }
  function distanceField2(grid, target) {
    const distance = new Int32Array(grid.width * grid.height).fill(-1);
    if (grid.isBlockedCell(target.x, target.z)) return distance;
    const queue = [target];
    distance[target.z * grid.width + target.x] = 0;
    let head = 0;
    while (head < queue.length) {
      const cell = queue[head++];
      const current = distance[cell.z * grid.width + cell.x];
      for (const delta of ACTION_VECTORS.slice(1)) {
        const next = { x: cell.x + delta.x, z: cell.z + delta.z };
        if (grid.isBlockedCell(next.x, next.z)) continue;
        const index = next.z * grid.width + next.x;
        if (distance[index] >= 0) continue;
        distance[index] = current + 1;
        queue.push(next);
      }
    }
    return distance;
  }
  function observe(state, grid) {
    const target = currentTarget(state);
    const dx = target.x - state.player.x;
    const dz = target.z - state.player.z;
    const remaining = state.collectibles.map((cell, index) => state.collected[index] ? null : cell).filter((cell) => cell !== null);
    const nearest = remaining.reduce((best, cell) => best === null || manhattan2(state.player, cell) < manhattan2(state.player, best) ? cell : best, null);
    const field = distanceField2(grid, target);
    const currentDistance = grid.isBlockedCell(state.player.x, state.player.z) ? -1 : field[state.player.z * grid.width + state.player.x];
    const gradients = ACTION_VECTORS.slice(1).map((delta) => {
      const next = { x: state.player.x + delta.x, z: state.player.z + delta.z };
      if (grid.isBlockedCell(next.x, next.z) || currentDistance < 0) return -1;
      const nextDistance = field[next.z * grid.width + next.x];
      if (nextDistance < 0) return -1;
      return clamp2((currentDistance - nextDistance) / 3, -1, 1);
    });
    const result = [
      clamp2(dx / 8, -1, 1),
      clamp2(dz / 8, -1, 1),
      clamp2(Math.hypot(dx, dz) / 12, 0, 1),
      grid.isBlockedCell(state.player.x, state.player.z - 1) ? 1 : 0,
      grid.isBlockedCell(state.player.x, state.player.z + 1) ? 1 : 0,
      grid.isBlockedCell(state.player.x - 1, state.player.z) ? 1 : 0,
      grid.isBlockedCell(state.player.x + 1, state.player.z) ? 1 : 0,
      nearest ? clamp2((nearest.x - state.player.x) / 8, -1, 1) : 0,
      nearest ? clamp2((nearest.z - state.player.z) / 8, -1, 1) : 0,
      state.collected.length === 0 ? 1 : state.collected.filter(Boolean).length / state.collected.length,
      1,
      ...gradients,
      clamp2(Math.max(0, currentDistance) / 30, 0, 1)
    ];
    if (result.length !== OBSERVATION_SIZE) throw new Error("\u89C2\u5BDF\u5411\u91CF\u957F\u5EA6\u9519\u8BEF");
    return result;
  }
  function refreshState(state, parsed, position) {
    if (state.status === "won") return state;
    const cell = { x: Math.round(position.x), z: Math.round(position.z) };
    const collected = state.collected.slice();
    parsed.collectibles.forEach((item, index) => {
      if (!collected[index] && sameCell(item, cell)) collected[index] = true;
    });
    const status = collected.every(Boolean) && sameCell(parsed.goal, cell) ? "won" : "playing";
    return { ...state, player: cell, collected, status, steps: state.steps + 1 };
  }
  var MAX_RANK = 16;
  var OperatorRegistry = class {
    constructor() {
      __publicField(this, "_builders",                 new Map());
    }
    register(op, builder) {
      this._builders.set(op, builder);
      return this;
    }
    get(op) {
      return this._builders.get(op);
    }
    has(op) {
      return this._builders.has(op);
    }
    get operators() {
      return Array.from(this._builders.keys());
    }
    build(op, ctx) {
      const builder = this._builders.get(op);
      if (!builder) throw new Error(`\u4E0D\u652F\u6301\u7684\u5F20\u91CF\u7B97\u5B50: ${String(op)}`);
      return builder(ctx);
    }
  };
  var unary = (fn) => (ctx) => {
    ctx.requireInputs(1);
    ctx.requireTensorInput(0);
    return `${fn}(${ctx.refs[0]})`;
  };
  var axis = (fn) => (ctx) => {
    var _a;
    ctx.requireInputs(1);
    ctx.requireTensorInput(0);
    const value = ctx.integer((_a = ctx.request.axis) != null ? _a : -1, "axis");
    return `${fn}(${ctx.refs[0]}, ${value})`;
  };
  var binary = (fn, tensorsOnly = false) => (ctx) => {
    ctx.requireInputs(2);
    if (tensorsOnly) {
      ctx.requireTensorInput(0);
      ctx.requireTensorInput(1);
    }
    return `${fn}(${ctx.refs[0]}, ${ctx.refs[1]})`;
  };
  var tensorOperatorRegistry = new OperatorRegistry().register("relu", unary("nd_relu")).register("tanh", unary("nd_tanh")).register("sigmoid", unary("nd_sigmoid")).register("exp", unary("nd_exp")).register("log", unary("nd_log")).register("abs", unary("nd_abs")).register("sqrt", unary("nd_sqrt")).register("softmax", axis("nd_softmax")).register("sum", axis("nd_sum")).register("mean", axis("nd_mean")).register("min", axis("nd_min")).register("max", axis("nd_max")).register("add", binary("nd_add")).register("sub", binary("nd_sub")).register("mul", binary("nd_mul")).register("div", binary("nd_div")).register("matmul", binary("nd_matmul", true)).register("transpose", (ctx) => {
    ctx.requireInputs(1);
    ctx.requireTensorInput(0);
    return `nd_transpose(${ctx.refs[0]})`;
  }).register("reshape", (ctx) => {
    ctx.requireInputs(1);
    ctx.requireTensorInput(0);
    const shape = ctx.request.shape;
    if (!shape || shape.length === 0 || shape.length > MAX_RANK) {
      throw new Error("reshape \u7684 shape \u5FC5\u987B\u5305\u542B 1..16 \u4E2A\u7EF4\u5EA6");
    }
    const dims = shape.map((dim, index) => ctx.integer(dim, `shape[${index}]`, 0));
    const outputElements = dims.reduce((total, dim) => total * dim, 1);
    if (outputElements !== ctx.inputInfo[0].elements) {
      throw new Error("reshape \u524D\u540E\u7684\u5143\u7D20\u6570\u91CF\u5FC5\u987B\u4E00\u81F4");
    }
    return `nd_reshape(${ctx.refs[0]}, [${dims.join(",")}])`;
  }).register("conv2d", (ctx) => {
    ctx.requireInputs(2);
    ctx.requireTensorInput(0);
    ctx.requireTensorInput(1);
    if (ctx.inputInfo[0].shape.length !== 4 || ctx.inputInfo[1].shape.length !== 4) {
      throw new Error("conv2d \u7684\u8F93\u5165\u548C\u5377\u79EF\u6838\u5FC5\u987B\u4E3A 4 \u7EF4 NCHW \u5F20\u91CF");
    }
    const padding = ctx.pair(ctx.request.padding, "padding", [0, 0], 0);
    const stride = ctx.pair(ctx.request.stride, "stride", [1, 1], 1);
    return `nd_conv2d(${ctx.refs[0]}, ${ctx.refs[1]}, ${padding[0]}, ${padding[1]}, ${stride[0]}, ${stride[1]})`;
  }).register("maxpool2d", (ctx) => {
    ctx.requireInputs(1);
    ctx.requireTensorInput(0);
    if (ctx.inputInfo[0].shape.length !== 4) {
      throw new Error("maxpool2d \u7684\u8F93\u5165\u5FC5\u987B\u4E3A 4 \u7EF4 NCHW \u5F20\u91CF");
    }
    const kernel = ctx.pair(ctx.request.kernel, "kernel", [1, 1], 1);
    const padding = ctx.pair(ctx.request.padding, "padding", [0, 0], 0);
    const stride = ctx.pair(ctx.request.stride, "stride", kernel, 1);
    return `nd_maxpool2d(${ctx.refs[0]}, ${kernel[0]}, ${kernel[1]}, ${padding[0]}, ${padding[1]}, ${stride[0]}, ${stride[1]})`;
  });
  function assertVector(value, label) {
    if (!Array.isArray(value) || value.length === 0) throw new Error(`${label} \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4`);
    for (const [index, item] of value.entries()) {
      if (!Number.isFinite(item)) throw new Error(`${label}[${index}] \u5FC5\u987B\u662F\u6709\u9650\u6570`);
    }
  }
  function matmul(matrix, vector) {
    assertVector(vector, "vector");
    if (!Array.isArray(matrix) || matrix.length === 0) throw new Error("matrix \u5FC5\u987B\u662F\u975E\u7A7A\u4E8C\u7EF4\u6570\u7EC4");
    return matrix.map((row, index) => {
      assertVector(row, `matrix[${index}]`);
      if (row.length !== vector.length) {
        throw new Error(`matmul \u5F62\u72B6\u4E0D\u5339\u914D\uFF1Amatrix[${index}].length=${row.length}, vector.length=${vector.length}`);
      }
      let sum = 0;
      for (let i = 0; i < row.length; i++) sum += row[i] * vector[i];
      return sum;
    });
  }
  function add(a, b) {
    assertVector(a, "add.a");
    assertVector(b, "add.b");
    if (a.length !== b.length) throw new Error(`add \u5F62\u72B6\u4E0D\u5339\u914D\uFF1A${a.length} vs ${b.length}`);
    return a.map((value, index) => value + b[index]);
  }
  function tanh(vector) {
    assertVector(vector, "tanh");
    return vector.map((value) => Math.tanh(value));
  }
  function softmax(vector) {
    assertVector(vector, "softmax");
    const max = Math.max(...vector);
    const exps = vector.map((value) => Math.exp(value - max));
    const total = exps.reduce((sum, value) => sum + value, 0);
    if (!Number.isFinite(total) || total <= 0) throw new Error("softmax \u5206\u6BCD\u975E\u6CD5");
    return exps.map((value) => value / total);
  }
  var POLICY_OPERATORS = ["matmul", "add", "tanh", "softmax"];
  function verifyPolicyOperators() {
    for (const op of POLICY_OPERATORS) {
      if (!tensorOperatorRegistry.has(op)) throw new Error(`xiaomo \u7B97\u5B50\u6CE8\u518C\u8868\u7F3A\u5C11 ${op}`);
    }
    return POLICY_OPERATORS;
  }
  function policyForward(observation, weights) {
    var _a, _b;
    if (observation.length === 0) throw new Error("observation \u4E0D\u80FD\u4E3A\u7A7A");
    for (const value of observation) {
      if (!Number.isFinite(value)) throw new Error("observation \u5FC5\u987B\u5168\u90E8\u4E3A\u6709\u9650\u6570");
    }
    if (((_a = weights.w1[0]) == null ? void 0 : _a.length) !== observation.length) {
      throw new Error(`observation \u957F\u5EA6 ${observation.length} \u4E0E w1 \u5217\u6570 ${(_b = weights.w1[0]) == null ? void 0 : _b.length} \u4E0D\u5339\u914D`);
    }
    const hidden = tanh(add(matmul(weights.w1, observation), weights.b1));
    const logits = add(matmul(weights.w2, hidden), weights.b2);
    return { hidden, logits, probabilities: softmax(logits) };
  }
  verifyPolicyOperators();
  function element(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`\u7F3A\u5C11 DOM \u8282\u70B9 #${id}`);
    return node;
  }
  function countMeshes(nodes) {
    return nodes.reduce(
      (total, node) => {
        var _a;
        return total + (node.mesh ? 1 : 0) + countMeshes((_a = node.children) != null ? _a : []);
      },
      0
    );
  }
  function validatePolicy(value) {
    var _a, _b;
    if (value === null || typeof value !== "object") throw new Error("\u7B56\u7565\u6587\u4EF6\u4E0D\u662F\u5BF9\u8C61");
    const policy = value;
    if (policy.version !== 1) throw new Error(`\u7B56\u7565\u7248\u672C\u4E0D\u652F\u6301: ${policy.version}`);
    if (((_a = policy.shape) == null ? void 0 : _a.inputSize) !== OBSERVATION_SIZE || ((_b = policy.shape) == null ? void 0 : _b.actionCount) !== ACTION_COUNT) {
      throw new Error("\u7B56\u7565\u8F93\u5165\u8F93\u51FA\u7EF4\u5EA6\u4E0E\u6E38\u620F\u5951\u7EA6\u4E0D\u5339\u914D");
    }
    const { weights } = policy;
    if (!weights || weights.w1.length !== policy.shape.hiddenSize || weights.w2.length !== ACTION_COUNT) {
      throw new Error("\u7B56\u7565\u6743\u91CD\u5F62\u72B6\u975E\u6CD5");
    }
    return policy;
  }
  async function loadPolicy() {
    const response = await fetch("./game-policy.json");
    if (!response.ok) throw new Error(`\u7B56\u7565\u6587\u4EF6\u52A0\u8F7D\u5931\u8D25: HTTP ${response.status}`);
    return validatePolicy(await response.json());
  }
  var ACTION_NAMES = ["\u505C\u7559", "\u524D\u8FDB(-Z)", "\u540E\u9000(+Z)", "\u5DE6\u79FB(-X)", "\u53F3\u79FB(+X)"];
  function readTestOptions() {
    var _a;
    const params = new URLSearchParams(location.search);
    const levelId = params.get("level");
    const index = levelId ? LEVELS.findIndex((item) => item.id === levelId) : -1;
    const rawScale = Number((_a = params.get("timeScale")) != null ? _a : "1");
    const timeScale = Number.isFinite(rawScale) ? Math.min(20, Math.max(0.25, rawScale)) : 1;
    return { levelIndex: index >= 0 ? index : 0, timeScale };
  }
  async function boot() {
    const policy = await loadPolicy();
    const testOptions = readTestOptions();
    const engine = new Engine({ canvasId: "game-canvas", designWidth: 1280, designHeight: 720, frustumCulling: false });
    await engine.init();
    const input = new InputState();
    let levelIndex = testOptions.levelIndex;
    let characterIndex = 0;
    let mode = "ai";
    let parsed;
    let character;
    let grid;
    let runtime;
    let state;
    let playerId;
    let nodes = {};
    let sceneLightCount = 0;
    let sceneMeshCount = 0;
    let lastAction = 0;
    let confidence = 0;
    let targetCell = null;
    function collectNodes() {
      const found = {};
      for (const child of engine.world.root.children) {
        if (child.name) found[child.name] = child;
      }
      nodes = found;
    }
    function setupLevel() {
      var _a, _b, _c;
      parsed = parseLevel(LEVELS[levelIndex]);
      character = CHARACTERS[characterIndex];
      const spec = buildLevelSceneSpec(parsed, character);
      sceneLightCount = (_b = (_a = spec.lights) == null ? void 0 : _a.length) != null ? _b : 0;
      sceneMeshCount = countMeshes((_c = spec.nodes) != null ? _c : []);
      buildScene(engine.world, spec);
      collectNodes();
      grid = new GridMap(parsed.blockedRows);
      runtime = new GameRuntime({ stepMs: 1e3 / 60 });
      runtime.addSystem(new GridMovementSystem(grid));
      playerId = runtime.entities.create();
      runtime.entities.add(playerId, COMPONENT.Transform, {
        position: { x: parsed.spawn.x, z: parsed.spawn.z },
        facing: 0
      });
      runtime.entities.add(playerId, COMPONENT.Motion, { velocity: { x: 0, z: 0 }, speed: character.speed });
      runtime.entities.add(playerId, COMPONENT.Collider, { radius: character.radius });
      state = createGameState(parsed);
      lastAction = 0;
      confidence = 0;
      targetCell = null;
    }
    function chooseAction() {
      const probabilities = policyForward(observe(state, grid), policy.weights).probabilities;
      const ranked = probabilities.map((value, index) => ({ value, index })).sort((a, b) => b.value - a.value);
      for (const candidate of ranked) {
        const delta = ACTION_VECTORS[candidate.index];
        const next = { x: state.player.x + delta.x, z: state.player.z + delta.z };
        if (candidate.index === 0 || !grid.isBlockedCell(next.x, next.z)) {
          confidence = candidate.value;
          return candidate.index;
        }
      }
      confidence = 0;
      return 0;
    }
    function updateHud() {
      element("level-name").textContent = `${levelIndex + 1}/${LEVELS.length} \xB7 ${parsed.name}`;
      element("character-name").textContent = `${character.name}\uFF08${character.title}\uFF09`;
      element("driver-mode").textContent = mode === "ai" ? "\u7B97\u5B50\u7B56\u7565\u7F51\u7EDC" : "\u624B\u52A8 WASD";
      element("energy").textContent = `${state.collected.filter(Boolean).length} / ${state.collectibles.length}`;
      element("steps").textContent = String(state.steps);
      element("status").textContent = state.status === "won" ? "\u901A\u5173\uFF0C\u6309 N \u8FDB\u5165\u4E0B\u4E00\u5173" : "\u63A2\u7D22\u4E2D";
      element("ai-action").textContent = mode === "ai" ? ACTION_NAMES[lastAction] : "\u2014";
      element("training-score").textContent = policy.metrics.validation ? `${(policy.metrics.validation.accuracy * 100).toFixed(1)}%\uFF08\u7B2C ${policy.bestEpoch} \u8F6E\uFF09` : `${(policy.metrics.train.accuracy * 100).toFixed(1)}%`;
      element("confidence").style.width = `${Math.round(confidence * 100)}%`;
    }
    setupLevel();
    engine.onUpdate((deltaSeconds) => {
      const simulationDelta = deltaSeconds * testOptions.timeScale;
      const transform = runtime.entities.require(playerId, COMPONENT.Transform);
      const motion = runtime.entities.require(playerId, COMPONENT.Motion);
      if (state.status !== "won") {
        if (mode === "manual") {
          motion.velocity = input.axis();
          targetCell = null;
        } else {
          if (!targetCell) {
            lastAction = chooseAction();
            const delta = ACTION_VECTORS[lastAction];
            const next = { x: state.player.x + delta.x, z: state.player.z + delta.z };
            if (lastAction !== 0 && !grid.isBlockedCell(next.x, next.z)) targetCell = next;
          }
          if (targetCell) {
            const dx = targetCell.x - transform.position.x;
            const dz = targetCell.z - transform.position.z;
            const distance = Math.hypot(dx, dz);
            motion.velocity = distance > 1e-6 ? { x: dx / distance, z: dz / distance } : { x: 0, z: 0 };
          } else {
            motion.velocity = { x: 0, z: 0 };
          }
        }
        runtime.advance(simulationDelta * 1e3);
        if (targetCell) {
          const dx = targetCell.x - transform.position.x;
          const dz = targetCell.z - transform.position.z;
          if (Math.hypot(dx, dz) <= character.speed * simulationDelta + 1e-3) {
            transform.position.x = targetCell.x;
            transform.position.z = targetCell.z;
            motion.velocity = { x: 0, z: 0 };
            targetCell = null;
          }
        }
        const playerNode2 = nodes.player;
        playerNode2 == null ? void 0 : playerNode2.transform.setPosition(transform.position.x, 0.68, transform.position.z);
        playerNode2 == null ? void 0 : playerNode2.transform.setEuler(0, transform.facing, 0);
        state = refreshState(state, parsed, transform.position);
        parsed.collectibles.forEach((_, index) => {
          const node = nodes[`collectible-${index}`];
          if (node) node.visible = !state.collected[index];
        });
      }
      updateHud();
    });
    window.addEventListener("keydown", (event) => {
      input.press(event.code);
      if (event.code.startsWith("Arrow")) event.preventDefault();
      if (event.code === "KeyM") mode = mode === "ai" ? "manual" : "ai";
      if (event.code === "KeyN") {
        levelIndex = (levelIndex + 1) % LEVELS.length;
        setupLevel();
      }
      if (event.code === "KeyR") setupLevel();
      if (event.code === "Digit1" || event.code === "Digit2") {
        characterIndex = event.code === "Digit1" ? 0 : 1;
        setupLevel();
      }
      updateHud();
    });
    window.addEventListener("keyup", (event) => input.release(event.code));
    window.addEventListener("blur", () => input.clear());
    window.__novaGame = {
      engine,
      getState: () => state,
      getMode: () => mode,
      getLevel: () => parsed.id,
      getPosition: () => ({ ...runtime.entities.require(playerId, COMPONENT.Transform).position }),
      getSceneStats: () => ({
        level: parsed.id,
        grid: `${grid.width}x${grid.height}`,
        topLevelNodes: engine.world.root.children.length,
        meshes: sceneMeshCount,
        lights: sceneLightCount,
        timeScale: testOptions.timeScale
      })
    };
    element("loading").remove();
    engine.start();
  }
  boot().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    element("error").textContent = `\u542F\u52A8\u5931\u8D25\uFF1A${message}`;
    const loading = document.getElementById("loading");
    if (loading) loading.remove();
    console.error(error);
  });
})();
