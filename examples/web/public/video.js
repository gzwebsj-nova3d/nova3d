"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // examples/web/src/nodeStubs.ts
  var nodeStubs_exports = {};
  __export(nodeStubs_exports, {
    deflateSync: () => deflateSync,
    inflateSync: () => inflateSync,
    readFile: () => readFile
  });
  function inflateSync(_bytes) {
    throw new Error("node:zlib \u5728\u6D4F\u89C8\u5668\u4E0D\u53EF\u7528\uFF1A\u8BF7\u6539\u7528 createImageBitmap \u89E3\u7801\u56FE\u7247");
  }
  function deflateSync(_bytes) {
    throw new Error("node:zlib \u5728\u6D4F\u89C8\u5668\u4E0D\u53EF\u7528");
  }
  async function readFile() {
    throw new Error("node:fs/promises \u5728\u6D4F\u89C8\u5668\u4E0D\u53EF\u7528\uFF1A\u8BF7\u7528 NeuralEngine.fromUrl/fromWeights");
  }
  var init_nodeStubs = __esm({
    "examples/web/src/nodeStubs.ts"() {
    }
  });

  // packages/video/src/model/defaults.ts
  var MemoryStorage = class {
    constructor() {
      this.files = /* @__PURE__ */ new Map();
      this._dirs = /* @__PURE__ */ new Set();
    }
    join(...parts) {
      return parts.filter(Boolean).join("/").replace(/\/+/g, "/");
    }
    mkdir(path) {
      this._dirs.add(path);
    }
    writeBytes(path, data) {
      this.files.set(path, new Uint8Array(data));
    }
    writeText(path, text) {
      this.files.set(path, new TextEncoder().encode(text));
    }
    text(path) {
      const data = this.files.get(path);
      return data ? new TextDecoder().decode(data) : "";
    }
    bytes(path) {
      return this.files.get(path);
    }
    get directories() {
      return Array.from(this._dirs);
    }
    clear() {
      this.files.clear();
      this._dirs.clear();
    }
  };
  function makeLightingRig(preset = "three-point") {
    const table = {
      "three-point": {
        preset: "three-point",
        ambient: 0.32,
        ambientColor: "#b8c7ff",
        flicker: 0
      },
      daylight: {
        preset: "daylight",
        ambient: 0.58,
        ambientColor: "#dcecff",
        flicker: 0
      },
      night: {
        preset: "night",
        ambient: 0.14,
        ambientColor: "#5c6f9e",
        flicker: 0.08
      },
      "golden-hour": {
        preset: "golden-hour",
        ambient: 0.36,
        ambientColor: "#ffd9a8",
        flicker: 0
      },
      studio: {
        preset: "studio",
        ambient: 0.42,
        ambientColor: "#ffffff",
        flicker: 0
      },
      dramatic: {
        preset: "dramatic",
        ambient: 0.18,
        ambientColor: "#7a4f6d",
        flicker: 0.12
      }
    };
    const base = table[preset];
    return {
      ...base,
      key: { id: `${preset}-key`, type: "key", color: preset === "night" ? "#8fb6ff" : "#fff0d0", intensity: 1, position: [4, 7, 5] },
      fill: { id: `${preset}-fill`, type: "fill", color: "#bcd2ff", intensity: 0.45, position: [-5, 3, 4] },
      rim: { id: `${preset}-rim`, type: "rim", color: "#ffb27a", intensity: 0.7, position: [0, 5, -6] },
      practicals: []
    };
  }
  function presetForTime(timeOfDay) {
    const text = timeOfDay.toLowerCase();
    if (text.includes("\u591C") || text.includes("night")) return "night";
    if (text.includes("\u9EC4\u660F") || text.includes("\u65E5\u843D") || text.includes("dusk")) return "golden-hour";
    if (text.includes("\u68DA") || text.includes("studio")) return "studio";
    if (text.includes("\u65E5") || text.includes("day") || text.includes("\u6668")) return "daylight";
    if (text.includes("\u620F") || text.includes("dram")) return "dramatic";
    return "three-point";
  }
  function makeCameraShot(seed, size) {
    const distance = size === "establishing" ? 12 : size === "wide" ? 9 : size === "medium" ? 6.4 : 4.2;
    const angle = (seed % 7 - 3) * 0.09;
    return {
      position: [Math.sin(angle) * distance, size === "insert" ? 1.8 : 2.7, Math.cos(angle) * distance],
      target: [0, 1.35, 0],
      fov: size === "establishing" ? 58 : size === "close" ? 38 : 48,
      roll: 0,
      motion: "static",
      motionSpeed: 1,
      keyframes: []
    };
  }
  function createEmptyProject(options = {}) {
    var _a3, _b, _c, _d;
    const fps = options.fps && options.fps > 0 ? Math.floor(options.fps) : 24;
    const width = options.width && options.width > 0 ? Math.floor(options.width) : 320;
    const height = options.height && options.height > 0 ? Math.floor(options.height) : 180;
    return {
      id: (_a3 = options.id) != null ? _a3 : "project-001",
      title: (_b = options.title) != null ? _b : "\u672A\u547D\u540D\u5F71\u7247",
      version: 1,
      fps,
      resolution: [width, height],
      screenplay: { id: "script-001", title: (_c = options.title) != null ? _c : "\u672A\u547D\u540D\u5F71\u7247", logline: "", scenes: [] },
      scenes: [],
      actors: [],
      props: [],
      shots: [],
      timeline: { fps, duration: 0, tracks: [] },
      production: {
        title: (_d = options.title) != null ? _d : "\u672A\u547D\u540D\u5F71\u7247",
        director: "\u672A\u6307\u5B9A",
        producer: "\u672A\u6307\u5B9A",
        crew: [],
        schedule: [],
        budget: [],
        contingency: 0.1
      }
    };
  }
  function ensureActor(project, name) {
    const existing = project.actors.find((actor2) => actor2.name === name);
    if (existing) return existing;
    const index = project.actors.length;
    const palette = ["#d9a066", "#6fa8dc", "#c77dff", "#8fd694", "#e07a5f"];
    const actor = {
      id: `actor-${String(index + 1).padStart(3, "0")}`,
      name,
      role: name,
      archetype: index === 0 ? "lead" : index < 3 ? "support" : "extra",
      height: 1.68 + index * 7 % 5 * 0.04,
      color: palette[index % palette.length],
      accentColor: "#f4e3c1",
      traits: []
    };
    project.actors.push(actor);
    return actor;
  }
  function ensureProp(project, name) {
    const existing = project.props.find((prop2) => prop2.name === name);
    if (existing) return existing;
    const prop = {
      id: `prop-${String(project.props.length + 1).padStart(3, "0")}`,
      name,
      shape: "box",
      color: "#9b7653",
      size: [0.55, 0.65, 0.55],
      tags: []
    };
    project.props.push(prop);
    return prop;
  }

  // packages/video/src/factory/registry.ts
  var VideoRegistry = class {
    constructor(_label, _allowReplace = true) {
      this._label = _label;
      this._allowReplace = _allowReplace;
      this._items = /* @__PURE__ */ new Map();
    }
    register(key, item) {
      if (!key) throw new Error(`[video] ${this._label} \u7684 key \u4E0D\u80FD\u4E3A\u7A7A`);
      if (this._items.has(key) && !this._allowReplace) {
        throw new Error(`[video] ${this._label} "${key}" \u5DF2\u6CE8\u518C`);
      }
      this._items.set(key, item);
      return this;
    }
    has(key) {
      return this._items.has(key);
    }
    get(key) {
      const value = this._items.get(key);
      if (value === void 0) {
        throw new Error(`[video] \u672A\u6CE8\u518C\u7684 ${this._label}: "${key}"\uFF08\u53EF\u7528\uFF1A${this.keys.join(", ") || "\u7A7A"}\uFF09`);
      }
      return value;
    }
    find(key) {
      return this._items.get(key);
    }
    get keys() {
      return Array.from(this._items.keys());
    }
    get size() {
      return this._items.size;
    }
    entries() {
      return Array.from(this._items.entries());
    }
    clear() {
      this._items.clear();
    }
  };
  function createRegistry(label) {
    return new VideoRegistry(label);
  }

  // packages/core/src/math/Constants.ts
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

  // packages/core/src/math/Vec3.ts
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

  // packages/core/src/math/Quat.ts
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

  // packages/core/src/math/Mat4.ts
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

  // packages/core/src/math/Color.ts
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
      var _a3, _b, _c, _d;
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
          ((_a3 = parts[0]) != null ? _a3 : 255) / 255,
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

  // packages/core/src/math/Rect.ts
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

  // packages/core/src/math/AABB.ts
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

  // packages/core/src/math/Ray.ts
  var Ray = class _Ray {
    constructor(origin, direction) {
      this.origin = origin ? origin.clone() : new Vec3();
      this.direction = direction ? direction.clone().normalize() : new Vec3(0, 0, -1);
    }
    set(origin, direction) {
      this.origin.copy(origin);
      this.direction.copy(direction).normalize();
      return this;
    }
    at(t, out = new Vec3()) {
      return out.copy(this.direction).scale(t).add(this.origin);
    }
    intersectAABB(min, max) {
      let tmin = -Infinity;
      let tmax = Infinity;
      for (const axis of ["x", "y", "z"]) {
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
    intersectTriangle(a, b, c, options = {}) {
      var _a3, _b;
      const backfaceCulling = (_a3 = options.backfaceCulling) != null ? _a3 : true;
      const out = (_b = options.out) != null ? _b : { t: 0, u: 0, v: 0 };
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
    clone() {
      return new _Ray(this.origin, this.direction);
    }
  };
  var _rayVec1 = new Vec3();
  var _rayVec2 = new Vec3();
  var _rayVec3 = new Vec3();
  var _rayVec4 = new Vec3();
  var _rayVec5 = new Vec3();

  // packages/core/src/scene/Transform.ts
  var ObservableVec3 = class extends Vec3 {
    constructor(x = 0, y = 0, z = 0) {
      super(x, y, z);
      this._onChange = null;
      return new Proxy(this, {
        set: (target, prop, value) => {
          var _a3;
          const key = prop;
          const old = target[key];
          target[key] = value;
          if (old !== value && (key === "x" || key === "y" || key === "z")) {
            (_a3 = target._onChange) == null ? void 0 : _a3.call(target);
          }
          return true;
        }
      });
    }
    bind(onChange) {
      this._onChange = onChange;
    }
    notifyChanged() {
      var _a3;
      (_a3 = this._onChange) == null ? void 0 : _a3.call(this);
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

  // packages/core/src/utils/Subscription.ts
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
      this._items = /* @__PURE__ */ new Set();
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
      this._listeners = /* @__PURE__ */ new Set();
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

  // packages/core/src/scene/Node.ts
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
      if (!this._listeners) this._listeners = /* @__PURE__ */ new Map();
      let set = this._listeners.get(type);
      if (!set) {
        set = /* @__PURE__ */ new Set();
        this._listeners.set(type, set);
      }
      set.add(listener);
      return createSubscription(() => set.delete(listener));
    }
    off(type, listener) {
      var _a3, _b;
      (_b = (_a3 = this._listeners) == null ? void 0 : _a3.get(type)) == null ? void 0 : _b.delete(listener);
    }
    emit(e) {
      var _a3;
      const set = (_a3 = this._listeners) == null ? void 0 : _a3.get(e.type);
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
      var _a3;
      if (this._destroyed) return;
      for (let i = this.children.length - 1; i >= 0; i--) {
        this.children[i].destroy();
      }
      this._destroyed = true;
      this.emit({ type: "destroyed", target: this });
      this.detach();
      (_a3 = this._listeners) == null ? void 0 : _a3.clear();
      this._listeners = null;
    }
  };

  // packages/core/src/scene/Mesh.ts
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

  // packages/core/src/scene/CameraNode.ts
  var CameraNode = class extends Node {
    constructor(camera, name) {
      super(name != null ? name : camera.name);
      this.isMain = false;
      this.camera = camera;
    }
  };

  // packages/core/src/scene/LightNode.ts
  var LightNode = class extends Node {
    constructor(light, name) {
      super(name != null ? name : light.name);
      this.light = light;
    }
  };

  // packages/core/src/render/Geometry.ts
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
      var _a3;
      return (_a3 = this.data.drawMode) != null ? _a3 : "triangles";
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
      const box2 = this.boundingBox;
      box2.makeEmpty();
      if (!pos) {
        this._boundingRadius = 0;
        this._boundsDirty = false;
        return;
      }
      const arr = pos.data;
      const stride = pos.stride ? pos.stride / 4 : pos.size;
      const offset = pos.offset ? pos.offset / 4 : 0;
      const count2 = arr.length;
      const p = new Vec3();
      for (let i = offset; i + 2 < count2; i += stride) {
        p.set(arr[i], arr[i + 1], arr[i + 2]);
        box2.expandByPoint(p);
      }
      box2.getCenter(this.boundingSphereCenter);
      this._boundingRadius = box2.getRadius();
      this._boundsDirty = false;
    }
  };

  // packages/core/src/render/GeometryFactory.ts
  function buildNormals(positions, indices) {
    const count2 = positions.length / 3;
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
      for (let i = 0; i < count2; i += 3) {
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
      var _a3, _b, _c;
      const w = ((_a3 = opts.width) != null ? _a3 : 1) / 2;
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
      var _a3, _b, _c, _d, _e;
      const w = (_a3 = opts.width) != null ? _a3 : 1;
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
        const dot2 = fx * (normals[ia * 3] + normals[ib * 3] + normals[ic * 3]) + fy * (normals[ia * 3 + 1] + normals[ib * 3 + 1] + normals[ic * 3 + 1]) + fz * (normals[ia * 3 + 2] + normals[ib * 3 + 2] + normals[ic * 3 + 2]);
        if (dot2 >= 0) indices.push(ia, ib, ic);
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
        for (const vertex2 of ordered) {
          positions.push(...vertex2);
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
      const count2 = Math.max(4, segments);
      const positions = [];
      const uvs = [];
      const indices = [];
      const thickness = 0.018;
      for (let row = 0; row <= count2; row++) {
        const t = row / count2;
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
      for (let row = 0; row < count2; row++) {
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
      const end = count2 * 4;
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
      var _a3, _b;
      const data = geometry.data;
      const position = data.attributes.position;
      if (!position || ((_a3 = data.drawMode) != null ? _a3 : "triangles") !== "triangles") return geometry;
      const source = position.data;
      const stride = position.stride ? position.stride / 4 : position.size;
      const offset = position.offset ? position.offset / 4 : 0;
      const uvSource = (_b = data.attributes.uv) == null ? void 0 : _b.data;
      const indices = data.indices;
      const vertexCount = source.length / stride;
      const triangleCount2 = indices ? indices.length / 3 : vertexCount / 3;
      const positions = [];
      const normals = [];
      const uvs = [];
      const push = (index, nx, ny, nz) => {
        const base = offset + index * stride;
        positions.push(source[base], source[base + 1], source[base + 2]);
        normals.push(nx, ny, nz);
        if (uvSource) uvs.push(uvSource[index * 2], uvSource[index * 2 + 1]);
      };
      for (let triangle = 0; triangle < triangleCount2; triangle++) {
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

  // packages/core/src/render/Material.ts
  var Material = class _Material {
    constructor(opts = {}) {
      this.uniforms = {};
      this.version = 0;
      var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r;
      this.id = Math.random().toString(36).slice(2, 10);
      this.name = (_a3 = opts.name) != null ? _a3 : "Material";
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
      var _a3;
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
        baseColorTextureTransform: (_a3 = this.baseColorTextureTransform) == null ? void 0 : _a3.slice()
      });
    }
  };

  // packages/core/src/render/Camera.ts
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

  // packages/core/src/render/Light.ts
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

  // packages/core/src/render/gpuKind.ts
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
  function gpuKindLabel(kind) {
    switch (kind) {
      case "discrete":
        return "\u72EC\u7ACB\u663E\u5361";
      case "integrated":
        return "\u96C6\u6210\u663E\u5361";
      case "software":
        return "\u8F6F\u4EF6\u6E32\u67D3";
      case "unknown":
        return "\u672A\u77E5\u663E\u5361";
    }
  }

  // packages/core/src/platform/IPlatform.ts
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

  // packages/core/src/utils/EventBus.ts
  var EventBus = class {
    constructor() {
      this._map = /* @__PURE__ */ new Map();
    }
    on(type, listener) {
      let set = this._map.get(type);
      if (!set) {
        set = /* @__PURE__ */ new Set();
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
      var _a3;
      (_a3 = this._map.get(type)) == null ? void 0 : _a3.delete(listener);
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

  // packages/core/src/assets/AssetManager.ts
  var AssetManager = class {
    constructor() {
      this.events = new EventBus();
      this._cache = /* @__PURE__ */ new Map();
      this._refCount = /* @__PURE__ */ new Map();
      this._pending = /* @__PURE__ */ new Map();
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
      var _a3, _b;
      const cached = this._cache.get(url);
      if (cached !== void 0) {
        this._refCount.set(url, ((_a3 = this._refCount.get(url)) != null ? _a3 : 0) + 1);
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
        var _a3;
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
          (_a3 = options.onProgress) == null ? void 0 : _a3.call(options, loaded, total, req.url);
        }
      });
      await Promise.all(tasks);
      this.events.emit("complete", { loaded, total });
      return results;
    }
    register(key, asset) {
      var _a3;
      this._cache.set(key, asset);
      this._refCount.set(key, ((_a3 = this._refCount.get(key)) != null ? _a3 : 0) + 1);
      return asset;
    }
    get(key) {
      return this._cache.get(key);
    }
    has(key) {
      return this._cache.has(key);
    }
    release(key) {
      const count2 = this._refCount.get(key);
      if (count2 === void 0) return;
      if (count2 > 1) {
        this._refCount.set(key, count2 - 1);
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

  // packages/core/src/utils/Clock.ts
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

  // packages/video/src/control/events.ts
  function createVideoEventBus() {
    return new EventBus();
  }

  // packages/video/src/operators/time.ts
  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function secToFrames(seconds, fps) {
    return Math.max(0, Math.round(seconds * Math.max(1, fps)));
  }
  function framesToSec(frames, fps) {
    return frames / Math.max(1, fps);
  }
  function easing(name, t) {
    const x = clamp(t, 0, 1);
    switch (name) {
      case "easeIn":
        return x * x;
      case "easeOut":
        return 1 - (1 - x) * (1 - x);
      case "easeInOut":
        return x * x * (3 - 2 * x);
      case "step":
        return x >= 1 ? 1 : 0;
      case "sine":
        return 0.5 - Math.cos(Math.PI * x) * 0.5;
      default:
        return x;
    }
  }
  function mixVec3(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }
  function mixAngle(a, b, t) {
    let delta = ((b - a + 180) % 360 + 360) % 360 - 180;
    return a + delta * t;
  }
  function hash01(seed) {
    let value = seed | 0;
    value = Math.imul(value ^ value >>> 16, 73244475);
    value = Math.imul(value ^ value >>> 16, 73244475);
    value ^= value >>> 16;
    return (value >>> 0) / 4294967296;
  }
  function stableHash(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }
  function colorToRgb(color) {
    const clean = color.replace("#", "").trim();
    const full = clean.length === 3 ? clean.split("").map((char) => char + char).join("") : clean;
    const value = Number.parseInt(full, 16);
    if (!Number.isFinite(value) || full.length !== 6) return [255, 255, 255];
    return [value >> 16 & 255, value >> 8 & 255, value & 255];
  }

  // packages/video/src/operators/image.ts
  function createImageBuffer(width, height, color = [0, 0, 0]) {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      data[i * 4] = color[0];
      data[i * 4 + 1] = color[1];
      data[i * 4 + 2] = color[2];
      data[i * 4 + 3] = 255;
    }
    return { width: w, height: h, data };
  }
  function cloneImage(image) {
    return { width: image.width, height: image.height, data: new Uint8ClampedArray(image.data) };
  }
  function blendPixel(image, x, y, r, g, b, alpha) {
    if (x < 0 || y < 0 || x >= image.width || y >= image.height || alpha <= 0) return;
    const index = (Math.floor(y) * image.width + Math.floor(x)) * 4;
    const a = Math.min(1, alpha);
    image.data[index] += (r - image.data[index]) * a;
    image.data[index + 1] += (g - image.data[index + 1]) * a;
    image.data[index + 2] += (b - image.data[index + 2]) * a;
  }

  // packages/video/src/operators/geometry.ts
  var BOX = {
    vertices: [
      [-0.5, -0.5, -0.5],
      [0.5, -0.5, -0.5],
      [0.5, 0.5, -0.5],
      [-0.5, 0.5, -0.5],
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [0.5, 0.5, 0.5],
      [-0.5, 0.5, 0.5]
    ],
    faces: [
      [0, 1, 2],
      [0, 2, 3],
      [4, 6, 5],
      [4, 7, 6],
      [0, 4, 5],
      [0, 5, 1],
      [3, 2, 6],
      [3, 6, 7],
      [1, 5, 6],
      [1, 6, 2],
      [0, 3, 7],
      [0, 7, 4]
    ]
  };
  var PLANE = {
    vertices: [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]],
    faces: [[0, 1, 2], [0, 2, 3]],
    doubleSided: true
  };
  function createSphere(segments = 12, rings = 7) {
    const vertices = [];
    const faces = [];
    for (let y = 0; y <= rings; y++) {
      const phi = Math.PI * y / rings;
      for (let x = 0; x < segments; x++) {
        const theta = Math.PI * 2 * x / segments;
        vertices.push([
          Math.sin(phi) * Math.cos(theta) * 0.5,
          Math.cos(phi) * 0.5,
          Math.sin(phi) * Math.sin(theta) * 0.5
        ]);
      }
    }
    for (let y = 0; y < rings; y++) {
      for (let x = 0; x < segments; x++) {
        const a = y * segments + x;
        const b = y * segments + (x + 1) % segments;
        const c = (y + 1) * segments + (x + 1) % segments;
        const d = (y + 1) * segments + x;
        faces.push([a, b, c], [a, c, d]);
      }
    }
    return { vertices, faces };
  }
  function createCylinder(segments = 12, cone2 = false) {
    const vertices = [];
    const faces = [];
    const topRadius = cone2 ? 0.02 : 0.5;
    for (let i = 0; i < segments; i++) {
      const angle = Math.PI * 2 * i / segments;
      const x = Math.cos(angle);
      const z = Math.sin(angle);
      vertices.push([x * 0.5, -0.5, z * 0.5]);
      vertices.push([x * topRadius, 0.5, z * topRadius]);
    }
    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      const b = (i + 1) % segments * 2;
      faces.push([a, b, b + 1], [a, b + 1, a + 1]);
    }
    for (let i = 1; i < segments - 1; i++) {
      faces.push([0, i * 2, (i + 1) * 2]);
      const top = segments * 2 - 2;
      faces.push([top, top - i * 2, top - (i + 1) * 2]);
    }
    return { vertices, faces };
  }
  function createCapsule(segments = 10) {
    const cylinder2 = createCylinder(segments);
    const vertices = cylinder2.vertices.map(([x, y, z]) => [x * 0.8, y * 0.7, z * 0.8]);
    const faces = cylinder2.faces;
    const topCenter = vertices.length;
    vertices.push([0, 0.85, 0]);
    const bottomCenter = vertices.length;
    vertices.push([0, -0.85, 0]);
    for (let i = 0; i < segments; i++) {
      const a = i * 2 + 1;
      const b = (i + 1) % segments * 2 + 1;
      faces.push([a, b, topCenter]);
      const c = i * 2;
      const d = (i + 1) % segments * 2;
      faces.push([d, c, bottomCenter]);
    }
    return { vertices, faces };
  }
  var cache = /* @__PURE__ */ new Map();
  function meshFor(shape) {
    const cached = cache.get(shape);
    if (cached) return cached;
    let mesh;
    switch (shape) {
      case "box":
        mesh = BOX;
        break;
      case "plane":
        mesh = PLANE;
        break;
      case "sphere":
        mesh = createSphere();
        break;
      case "cylinder":
        mesh = createCylinder();
        break;
      case "cone":
        mesh = createCylinder(12, true);
        break;
      case "capsule":
        mesh = createCapsule();
        break;
      default:
        mesh = BOX;
    }
    cache.set(shape, mesh);
    return mesh;
  }
  function transformMesh(mesh, position, scale, yaw = 0) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    return mesh.vertices.map(([x, y, z]) => {
      const sx = x * scale[0];
      const sy = y * scale[1];
      const sz = z * scale[2];
      return [
        sx * cos + sz * sin + position[0],
        sy + position[1],
        -sx * sin + sz * cos + position[2]
      ];
    });
  }

  // packages/video/src/operators/raster.ts
  function normalize(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }
  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function subtract(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function colorMix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function renderRaster(objects, camera, options) {
    var _a3, _b, _c, _d, _e;
    const width = Math.max(2, Math.floor(options.width));
    const height = Math.max(2, Math.floor(options.height));
    const image = createImageBuffer(width, height, [0, 0, 0]);
    const data = image.data;
    const depth = new Float32Array(width * height).fill(Number.POSITIVE_INFINITY);
    const bgTop = colorToRgb(options.background);
    const bgBottom = colorMix(bgTop, [8, 10, 18], 0.62);
    for (let y = 0; y < height; y++) {
      const t = y / (height - 1);
      const rgb = colorMix(bgTop, bgBottom, t);
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4;
        data[index] = rgb[0];
        data[index + 1] = rgb[1];
        data[index + 2] = rgb[2];
        data[index + 3] = 255;
      }
    }
    const forward = normalize(subtract(camera.target, camera.position));
    const right = normalize(cross(forward, [0, 1, 0]));
    const up = cross(right, forward);
    const aspect = width / height;
    const focal = 1 / Math.tan(clamp((_a3 = camera.fov) != null ? _a3 : 50, 12, 120) * Math.PI / 360);
    const roll = ((_b = camera.roll) != null ? _b : 0) * Math.PI / 180;
    const cosRoll = Math.cos(roll);
    const sinRoll = Math.sin(roll);
    const project = (point) => {
      const delta = subtract(point, camera.position);
      const cz = dot(delta, forward);
      if (cz < 0.05) return null;
      const cx = dot(delta, right);
      const cy = dot(delta, up);
      let sx = (cx * focal / cz / aspect + 1) * 0.5 * width;
      let sy = (1 - cy * focal / cz) * 0.5 * height;
      if (roll !== 0) {
        const dx = sx - width * 0.5;
        const dy = sy - height * 0.5;
        sx = width * 0.5 + dx * cosRoll - dy * sinRoll;
        sy = height * 0.5 + dx * sinRoll + dy * cosRoll;
      }
      return { x: sx, y: sy, z: cz };
    };
    if (options.grid !== false) {
      const floor = colorMix(bgTop, [18, 20, 26], 0.7);
      for (let y = Math.floor(height * 0.52); y < height; y++) {
        const t = (y - height * 0.52) / (height * 0.48);
        const rgb = colorMix(floor, [10, 11, 16], t * 0.7);
        for (let x = 0; x < width; x++) {
          const index = (y * width + x) * 4;
          data[index] = rgb[0];
          data[index + 1] = rgb[1];
          data[index + 2] = rgb[2];
        }
      }
      for (let line = -10; line <= 10; line++) {
        const a = project([line, 0.01, -10]);
        const b = project([line, 0.01, 10]);
        const c = project([-10, 0.01, line]);
        const d = project([10, 0.01, line]);
        if (a && b) drawLine(image, a.x, a.y, b.x, b.y, floor[0] + 22, floor[1] + 24, floor[2] + 28, 0.5);
        if (c && d) drawLine(image, c.x, c.y, d.x, d.y, floor[0] + 18, floor[1] + 20, floor[2] + 24, 0.45);
      }
    }
    const ambientColor = colorToRgb(options.ambientColor);
    const ambient = clamp(options.ambient, 0, 1);
    const lights = options.lights.map((light) => ({
      position: light.position,
      color: colorToRgb(light.color),
      intensity: Math.max(0, light.intensity)
    }));
    for (const object of objects) {
      const mesh = meshFor(object.shape);
      const rotation = (_c = object.rotation) != null ? _c : [0, 0, 0];
      const vertices = transformMesh(mesh, object.position, object.scale, rotation[1] * Math.PI / 180);
      if (object.shadow !== false) drawShadow(image, project, object.position, object.scale, rotation[1]);
      const base = colorToRgb(object.color);
      for (const face of mesh.faces) {
        if (face.length < 3) continue;
        const indices = face.length === 3 ? face : [face[0], face[1], face[2]];
        const world = indices.map((index) => vertices[index]);
        const p0 = project(world[0]);
        const p1 = project(world[1]);
        const p2 = project(world[2]);
        if (!p0 || !p1 || !p2) continue;
        const near = 0.5;
        const margin = width * 2;
        if (p0.z < near || p1.z < near || p2.z < near) continue;
        if ([p0, p1, p2].some((p) => p.x < -margin || p.x > width + margin || p.y < -margin || p.y > height + margin)) continue;
        const normal = normalize(cross(subtract(world[1], world[0]), subtract(world[2], world[0])));
        const center = [
          (world[0][0] + world[1][0] + world[2][0]) / 3,
          (world[0][1] + world[1][1] + world[2][1]) / 3,
          (world[0][2] + world[1][2] + world[2][2]) / 3
        ];
        if (!mesh.doubleSided && dot(normal, subtract(camera.position, center)) < 0) continue;
        let shade = ambient;
        let lightR = ambientColor[0] * ambient;
        let lightG = ambientColor[1] * ambient;
        let lightB = ambientColor[2] * ambient;
        for (const light of lights) {
          const direction = normalize(subtract(light.position, center));
          const lambert = Math.max(0, dot(normal, direction));
          if (lambert <= 0) continue;
          const distance = Math.hypot(
            light.position[0] - center[0],
            light.position[1] - center[1],
            light.position[2] - center[2]
          );
          const falloff = light.intensity * lambert / (1 + distance * 0.025);
          lightR += light.color[0] * falloff / 255;
          lightG += light.color[1] * falloff / 255;
          lightB += light.color[2] * falloff / 255;
          shade += falloff * 0.15;
        }
        const emissive = clamp((_d = object.emissive) != null ? _d : 0, 0, 1);
        const rgb = [
          clamp(base[0] * (0.18 + lightR) / 1.2 + base[0] * emissive, 0, 255),
          clamp(base[1] * (0.18 + lightG) / 1.2 + base[1] * emissive, 0, 255),
          clamp(base[2] * (0.18 + lightB) / 1.2 + base[2] * emissive, 0, 255)
        ];
        const averageDepth = (p0.z + p1.z + p2.z) / 3;
        const fogT = clamp((averageDepth - 12) / 22, 0, 0.72);
        if (fogT > 0) {
          const fog = colorToRgb((_e = options.fogColor) != null ? _e : options.background);
          rgb[0] += (fog[0] - rgb[0]) * fogT;
          rgb[1] += (fog[1] - rgb[1]) * fogT;
          rgb[2] += (fog[2] - rgb[2]) * fogT;
        }
        rasterTriangle(image, depth, p0, p1, p2, rgb, shade);
      }
    }
    return image;
  }
  function drawLine(image, x0, y0, x1, y1, r, g, b, alpha) {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (let guard = 0; guard < 4096; guard++) {
      const index = (Math.round(y) * image.width + Math.round(x)) * 4;
      if (x >= 0 && y >= 0 && x < image.width && y < image.height) {
        image.data[index] += (r - image.data[index]) * alpha;
        image.data[index + 1] += (g - image.data[index + 1]) * alpha;
        image.data[index + 2] += (b - image.data[index + 2]) * alpha;
      }
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  function drawShadow(image, project, position, scale, yaw) {
    const center = project([position[0], 0.015, position[2]]);
    const edge = project([position[0] + Math.max(scale[0], scale[2]) * 0.5, 0.015, position[2]]);
    if (!center || !edge) return;
    const radius = Math.min(image.width * 0.5, Math.max(3, Math.abs(edge.x - center.x) * 1.3));
    const ry = Math.max(2, radius * 0.35);
    const ix = Math.round(center.x);
    const iy = Math.round(center.y);
    for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
      for (let x = -Math.ceil(radius); x <= Math.ceil(radius); x++) {
        const d = x * x / (radius * radius) + y * y / (ry * ry);
        if (d > 1) continue;
        const px = ix + x;
        const py = iy + y;
        if (px < 0 || py < 0 || px >= image.width || py >= image.height) continue;
        const index = (py * image.width + px) * 4;
        const alpha = (1 - d) * 0.32 * (1 - Math.abs(Math.sin(yaw)) * 0.2);
        image.data[index] *= 1 - alpha;
        image.data[index + 1] *= 1 - alpha;
        image.data[index + 2] *= 1 - alpha;
      }
    }
  }
  function rasterTriangle(image, depth, p0, p1, p2, rgb, shade) {
    const minX = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x)));
    const maxX = Math.min(image.width - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x)));
    const minY = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y)));
    const maxY = Math.min(image.height - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y)));
    const area = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
    if (Math.abs(area) < 1e-4) return;
    const inv = 1 / area;
    const brightness = clamp(0.82 + shade * 0.18, 0, 1.35);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        const w0 = ((p1.x - px) * (p2.y - py) - (p1.y - py) * (p2.x - px)) * inv;
        const w1 = ((p2.x - px) * (p0.y - py) - (p2.y - py) * (p0.x - px)) * inv;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * p0.z + w1 * p1.z + w2 * p2.z;
        const index = y * image.width + x;
        if (z >= depth[index]) continue;
        depth[index] = z;
        dataSet(image, index, rgb[0] * brightness, rgb[1] * brightness, rgb[2] * brightness);
      }
    }
  }
  function dataSet(image, pixelIndex, r, g, b) {
    const index = pixelIndex * 4;
    image.data[index] = r;
    image.data[index + 1] = g;
    image.data[index + 2] = b;
    image.data[index + 3] = 255;
  }

  // packages/video/src/operators/blocking.ts
  var EMPTY = { position: [0, 0, 0], facing: 0, pose: "idle", phase: 0 };
  function sorted(keys) {
    return [...keys].sort((a, b) => a.frame - b.frame);
  }
  var linearBlockingSolver = {
    name: "linear",
    solve(keys, frame) {
      var _a3, _b, _c, _d, _e, _f, _g, _h;
      if (keys.length === 0) return EMPTY;
      const ordered = sorted(keys);
      if (frame <= ordered[0].frame) {
        const key = ordered[0];
        return { position: [...key.position], facing: (_a3 = key.facing) != null ? _a3 : 0, pose: (_b = key.pose) != null ? _b : "idle", phase: 0 };
      }
      const last = ordered[ordered.length - 1];
      if (frame >= last.frame) {
        return { position: [...last.position], facing: (_c = last.facing) != null ? _c : 0, pose: (_d = last.pose) != null ? _d : "idle", phase: 1 };
      }
      let left = ordered[0];
      let right = ordered[1];
      for (let i = 0; i < ordered.length - 1; i++) {
        if (frame >= ordered[i].frame && frame <= ordered[i + 1].frame) {
          left = ordered[i];
          right = ordered[i + 1];
          break;
        }
      }
      const span = Math.max(1, right.frame - left.frame);
      const t = easing("easeInOut", (frame - left.frame) / span);
      return {
        position: mixVec3(left.position, right.position, t),
        facing: mixAngle((_e = left.facing) != null ? _e : 0, (_f = right.facing) != null ? _f : 0, t),
        pose: t < 0.5 ? (_g = left.pose) != null ? _g : "idle" : (_h = right.pose) != null ? _h : "idle",
        phase: (frame - left.frame) / span
      };
    }
  };
  function deriveBlockingKeys(start, duration, index, total, isSpeaking) {
    const spread = total <= 1 ? 0 : (index - (total - 1) / 2) * 1.25;
    const baseZ = isSpeaking ? -1.1 : 0.7;
    const sway = isSpeaking ? 0.22 : 0.08;
    return [
      { frame: Math.max(0, start - 6), position: [spread * 0.75, 0, baseZ + sway], facing: -spread * 6, pose: "idle" },
      { frame: start + Math.floor(duration * 0.45), position: [spread, 0, baseZ], facing: 0, pose: isSpeaking ? "act" : "idle" },
      { frame: start + duration + 4, position: [spread * 1.05, 0, baseZ + sway * 0.5], facing: spread * 4, pose: "idle" }
    ];
  }

  // packages/video/src/operators/camera.ts
  var cameraSolver = {
    name: "compose",
    solve(rig, frame, fps) {
      const base = sampleKeyframes(rig, frame);
      const t = frame / Math.max(1, fps);
      const speed = Number.isFinite(rig.motionSpeed) ? rig.motionSpeed : 1;
      const position = [...base.position];
      const target = [...base.target];
      let roll = base.roll;
      switch (rig.motion) {
        case "orbit": {
          const angle = t * 0.35 * speed;
          const dx = position[0] - target[0];
          const dz = position[2] - target[2];
          position[0] = target[0] + dx * Math.cos(angle) - dz * Math.sin(angle);
          position[2] = target[2] + dx * Math.sin(angle) + dz * Math.cos(angle);
          break;
        }
        case "dolly": {
          const dx = target[0] - position[0];
          const dy = target[1] - position[1];
          const dz = target[2] - position[2];
          const len = Math.hypot(dx, dy, dz) || 1;
          const push = Math.sin(t * 0.8 * speed) * 1.2;
          position[0] += dx / len * push;
          position[1] += dy / len * push;
          position[2] += dz / len * push;
          break;
        }
        case "truck": {
          const dx = position[0] - target[0];
          const dz = position[2] - target[2];
          const len = Math.hypot(dx, dz) || 1;
          const shift = Math.sin(t * 0.55 * speed) * 1.4;
          position[0] += -dz / len * shift;
          position[2] += dx / len * shift;
          target[0] += -dz / len * shift;
          target[2] += dx / len * shift;
          break;
        }
        case "crane": {
          position[1] += Math.sin(t * 0.45 * speed) * 1.5;
          target[1] -= Math.sin(t * 0.45 * speed) * 0.25;
          break;
        }
        case "pan": {
          target[0] += Math.sin(t * 0.7 * speed) * 1.6;
          break;
        }
        case "tilt": {
          target[1] += Math.sin(t * 0.6 * speed) * 0.8;
          break;
        }
        case "handheld": {
          const n1 = hash01(frame * 17 + 3) - 0.5;
          const n2 = hash01(frame * 31 + 7) - 0.5;
          position[0] += n1 * 0.1 * speed;
          position[1] += n2 * 0.07 * speed;
          roll += n1 * 0.7 * speed;
          break;
        }
        default:
          break;
      }
      return { position, target, fov: base.fov, roll };
    }
  };
  function sampleKeyframes(rig, frame) {
    var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const keys = [...rig.keyframes].sort((a, b) => a.frame - b.frame);
    if (keys.length === 0) {
      return { position: [...rig.position], target: [...rig.target], fov: rig.fov, roll: rig.roll };
    }
    if (frame <= keys[0].frame) {
      const key = keys[0];
      return { position: [...key.position], target: [...key.target], fov: (_a3 = key.fov) != null ? _a3 : rig.fov, roll: (_b = key.roll) != null ? _b : rig.roll };
    }
    const last = keys[keys.length - 1];
    if (frame >= last.frame) {
      return { position: [...last.position], target: [...last.target], fov: (_c = last.fov) != null ? _c : rig.fov, roll: (_d = last.roll) != null ? _d : rig.roll };
    }
    let left = keys[0];
    let right = keys[1];
    for (let i = 0; i < keys.length - 1; i++) {
      if (frame >= keys[i].frame && frame <= keys[i + 1].frame) {
        left = keys[i];
        right = keys[i + 1];
        break;
      }
    }
    const span = Math.max(1, right.frame - left.frame);
    const t = easing("easeInOut", (frame - left.frame) / span);
    return {
      position: mixVec3(left.position, right.position, t),
      target: mixVec3(left.target, right.target, t),
      fov: ((_e = left.fov) != null ? _e : rig.fov) + (((_f = right.fov) != null ? _f : rig.fov) - ((_g = left.fov) != null ? _g : rig.fov)) * t,
      roll: ((_h = left.roll) != null ? _h : rig.roll) + (((_i = right.roll) != null ? _i : rig.roll) - ((_j = left.roll) != null ? _j : rig.roll)) * t
    };
  }
  function solveCamera(rig, frame, fps) {
    return cameraSolver.solve(rig, frame, fps);
  }
  var cameraPresets = {
    "hero-front": { position: [0, 2.4, 7.5], target: [0, 1.3, 0], fov: 46, motion: "static" },
    "low-angle": { position: [1.2, 0.75, 5.2], target: [0, 1.7, 0], fov: 42, motion: "crane" },
    "orbit": { position: [5.5, 2.6, 5.5], target: [0, 1.4, 0], fov: 50, motion: "orbit" },
    "tracking": { position: [-3.2, 1.8, 5.8], target: [0, 1.3, 0], fov: 48, motion: "truck" },
    "overhead": { position: [0.1, 8.4, 1.2], target: [0, 0.2, 0], fov: 55, motion: "static" },
    "insert": { position: [0.6, 1.5, 2.6], target: [0.3, 1.1, 0], fov: 36, motion: "dolly" }
  };

  // packages/video/src/operators/lighting.ts
  var basePositions = {
    "three-point": [4, 7, 5],
    daylight: [7, 11, 2],
    night: [-3, 6, 4],
    "golden-hour": [8, 3.2, 5],
    studio: [1.5, 6.5, 6],
    dramatic: [5.5, 4, 3]
  };
  var lightingSolver = (rig, frame) => {
    const lights = [];
    const push = (spec, multiplier = 1) => {
      if (!spec) return;
      const flicker = rig.flicker > 0 ? 1 + (hash01(frame * 13 + spec.id.length) - 0.5) * rig.flicker * 2 : 1;
      lights.push({
        id: spec.id,
        type: spec.type,
        color: spec.color,
        intensity: Math.max(0, spec.intensity * multiplier * flicker),
        position: [...spec.position]
      });
    };
    push(rig.key);
    push(rig.fill, 0.7);
    push(rig.rim, 0.9);
    for (const practical of rig.practicals) push(practical);
    if (lights.length === 0) {
      lights.push({ id: "ambient-key", type: "key", color: "#ffffff", intensity: 1, position: basePositions[rig.preset] });
    }
    return { ambient: rig.ambient, ambientColor: rig.ambientColor, lights };
  };
  function makeThreePointRig(width, preset = "three-point") {
    const distance = Math.max(3, width * 0.6);
    const key = basePositions[preset];
    return {
      preset,
      ambient: preset === "night" ? 0.16 : preset === "daylight" ? 0.55 : 0.34,
      ambientColor: preset === "night" ? "#6b7fb0" : preset === "golden-hour" ? "#ffd7a3" : "#dbe6ff",
      key: {
        id: "key",
        type: "key",
        color: preset === "golden-hour" ? "#ffca7a" : "#fff1d6",
        intensity: 1.05,
        position: [key[0] * distance / 5, key[1] * distance / 5, key[2] * distance / 5]
      },
      fill: { id: "fill", type: "fill", color: "#c4d8ff", intensity: 0.42, position: [-distance, distance * 0.45, distance * 0.7] },
      rim: { id: "rim", type: "rim", color: preset === "night" ? "#79b7ff" : "#ffb47d", intensity: 0.65, position: [0, distance * 0.7, -distance] },
      practicals: [],
      flicker: preset === "night" || preset === "dramatic" ? 0.08 : 0
    };
  }

  // packages/video/src/operators/effects.ts
  var effectOperators = createRegistry("\u7279\u6548\u7B97\u5B50");
  function progress(ctx2) {
    return clamp(ctx2.frame / Math.max(1, ctx2.duration), 0, 1);
  }
  effectOperators.register("fadeIn", (ctx2) => {
    const amount = 1 - (1 - progress(ctx2)) * clamp(ctx2.intensity, 0, 1);
    applyGain(ctx2.image, amount);
  }).register("fadeOut", (ctx2) => {
    const amount = 1 - progress(ctx2) * clamp(ctx2.intensity, 0, 1);
    applyGain(ctx2.image, amount);
  }).register("flash", (ctx2) => {
    const t = progress(ctx2);
    const alpha = Math.max(0, 1 - t * 3) * clamp(ctx2.intensity, 0, 1);
    applyWhite(ctx2.image, alpha);
  }).register("vignette", (ctx2) => {
    const strength = clamp(ctx2.intensity, 0, 1) * (0.5 + 0.5 * progress(ctx2));
    const cx = ctx2.image.width * 0.5;
    const cy = ctx2.image.height * 0.5;
    const max = Math.hypot(cx, cy);
    for (let y = 0; y < ctx2.image.height; y++) {
      for (let x = 0; x < ctx2.image.width; x++) {
        const d = Math.hypot(x - cx, y - cy) / max;
        const gain = 1 - Math.pow(clamp((d - 0.45) / 0.55, 0, 1), 1.6) * strength;
        const index = (y * ctx2.image.width + x) * 4;
        ctx2.image.data[index] *= gain;
        ctx2.image.data[index + 1] *= gain;
        ctx2.image.data[index + 2] *= gain;
      }
    }
  }).register("grain", (ctx2) => {
    const amount = clamp(ctx2.intensity, 0, 1) * 42;
    for (let y = 0; y < ctx2.image.height; y++) {
      for (let x = 0; x < ctx2.image.width; x++) {
        const noise = (hash01((y * ctx2.image.width + x) * 7 + ctx2.frame * 131 + ctx2.seed) - 0.5) * amount;
        const index = (y * ctx2.image.width + x) * 4;
        ctx2.image.data[index] += noise;
        ctx2.image.data[index + 1] += noise;
        ctx2.image.data[index + 2] += noise;
      }
    }
  }).register("colorGrade", (ctx2) => {
    var _a3, _b, _c;
    const contrast = Number((_a3 = ctx2.params.contrast) != null ? _a3 : 1.08);
    const saturation = Number((_b = ctx2.params.saturation) != null ? _b : 1.05);
    const temperature = Number((_c = ctx2.params.temperature) != null ? _c : 0);
    for (let i = 0; i < ctx2.image.data.length; i += 4) {
      const r = ctx2.image.data[i];
      const g = ctx2.image.data[i + 1];
      const b = ctx2.image.data[i + 2];
      const gray = r * 0.299 + g * 0.587 + b * 0.114;
      ctx2.image.data[i] = (gray + (r - gray) * saturation) * contrast + temperature;
      ctx2.image.data[i + 1] = (gray + (g - gray) * saturation) * contrast;
      ctx2.image.data[i + 2] = (gray + (b - gray) * saturation) * contrast - temperature;
    }
  }).register("shake", (ctx2) => {
    const amount = clamp(ctx2.intensity, 0, 1) * 8;
    const dx = Math.round((hash01(ctx2.frame * 19 + ctx2.seed) - 0.5) * amount);
    const dy = Math.round((hash01(ctx2.frame * 37 + ctx2.seed) - 0.5) * amount);
    if (dx === 0 && dy === 0) return;
    const source = cloneImage(ctx2.image);
    for (let y = 0; y < ctx2.image.height; y++) {
      for (let x = 0; x < ctx2.image.width; x++) {
        const sx = x - dx;
        const sy = y - dy;
        if (sx < 0 || sy < 0 || sx >= ctx2.image.width || sy >= ctx2.image.height) continue;
        const from = (sy * ctx2.image.width + sx) * 4;
        const to = (y * ctx2.image.width + x) * 4;
        ctx2.image.data[to] = source.data[from];
        ctx2.image.data[to + 1] = source.data[from + 1];
        ctx2.image.data[to + 2] = source.data[from + 2];
      }
    }
  }).register("iris", (ctx2) => {
    const t = progress(ctx2);
    const radius = Math.hypot(ctx2.image.width, ctx2.image.height) * 0.55 * (0.12 + t * 0.88);
    const cx = ctx2.image.width * 0.5;
    const cy = ctx2.image.height * 0.5;
    for (let y = 0; y < ctx2.image.height; y++) {
      for (let x = 0; x < ctx2.image.width; x++) {
        if (Math.hypot(x - cx, y - cy) > radius) blendPixel(ctx2.image, x, y, 0, 0, 0, clamp(ctx2.intensity, 0, 1));
      }
    }
  }).register("blur", (ctx2) => {
    const source = cloneImage(ctx2.image);
    const radius = Math.max(1, Math.round(clamp(ctx2.intensity, 0, 1) * 3));
    const { width, height } = ctx2.image;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let r = 0, g = 0, b = 0, count2 = 0;
        for (let oy = -radius; oy <= radius; oy++) {
          for (let ox = -radius; ox <= radius; ox++) {
            const px = x + ox;
            const py = y + oy;
            if (px < 0 || py < 0 || px >= width || py >= height) continue;
            const index2 = (py * width + px) * 4;
            r += source.data[index2];
            g += source.data[index2 + 1];
            b += source.data[index2 + 2];
            count2++;
          }
        }
        const index = (y * width + x) * 4;
        ctx2.image.data[index] = r / count2;
        ctx2.image.data[index + 1] = g / count2;
        ctx2.image.data[index + 2] = b / count2;
      }
    }
  });
  function applyGain(image, gain) {
    for (let i = 0; i < image.data.length; i += 4) {
      image.data[i] *= gain;
      image.data[i + 1] *= gain;
      image.data[i + 2] *= gain;
    }
  }
  function applyWhite(image, alpha) {
    for (let i = 0; i < image.data.length; i += 4) {
      image.data[i] += (255 - image.data[i]) * alpha;
      image.data[i + 1] += (255 - image.data[i + 1]) * alpha;
      image.data[i + 2] += (255 - image.data[i + 2]) * alpha;
    }
  }
  function applyEffects(effects, projectFrame, fps, image, seed = 1) {
    var _a3;
    const warnings = [];
    for (const effect of effects) {
      const local = projectFrame - effect.start;
      if (local < 0 || local > effect.duration) continue;
      const operator = effectOperators.find(effect.type);
      if (!operator) {
        warnings.push(`\u672A\u77E5\u7279\u6548\u7B97\u5B50: ${effect.type}`);
        continue;
      }
      operator({
        image,
        frame: local,
        duration: effect.duration,
        fps,
        intensity: effect.intensity,
        params: (_a3 = effect.params) != null ? _a3 : {},
        seed: seed + effect.start
      });
    }
    return warnings;
  }

  // packages/video/src/operators/timeline.ts
  function buildTimelineFromShots(shots, fps, withAuxTracks = true) {
    const tracks = [{
      id: "track-video",
      kind: "video",
      clips: [],
      locked: false,
      muted: false
    }];
    let cursor = 0;
    for (const shot of shots) {
      const clip = {
        id: `clip-${shot.id}`,
        shotId: shot.id,
        track: "video",
        start: cursor,
        duration: Math.max(1, shot.duration),
        sourceIn: 0,
        transitionIn: void 0,
        transitionOut: { ...shot.transitionOut },
        enabled: true,
        effectIds: shot.effects.map((effect) => effect.id)
      };
      tracks[0].clips.push(clip);
      cursor += clip.duration;
    }
    if (withAuxTracks) {
      tracks.push({ id: "track-vfx", kind: "vfx", clips: [], locked: false, muted: false });
      tracks.push({ id: "track-title", kind: "title", clips: [], locked: false, muted: false });
      tracks.push({ id: "track-audio", kind: "audio", clips: [], locked: false, muted: false });
    }
    return { fps, duration: cursor, tracks };
  }
  function replaceClip(timeline, trackId, clipId, update) {
    return {
      ...timeline,
      tracks: timeline.tracks.map((track) => track.id !== trackId ? track : {
        ...track,
        clips: track.clips.map((clip) => clip.id === clipId ? update(clip) : clip)
      })
    };
  }
  function splitClip(timeline, trackId, clipId, at) {
    const track = timeline.tracks.find((item) => item.id === trackId);
    const clip = track == null ? void 0 : track.clips.find((item) => item.id === clipId);
    if (!track || !clip) return timeline;
    const local = at - clip.start;
    if (local <= 0 || local >= clip.duration) return timeline;
    const right = {
      ...clip,
      id: `${clip.id}-b${track.clips.length}`,
      start: at,
      duration: clip.duration - local,
      sourceIn: clip.sourceIn + local,
      transitionIn: void 0
    };
    const next = replaceClip(timeline, trackId, clipId, (item) => ({
      ...item,
      duration: local,
      transitionOut: void 0
    }));
    return {
      ...next,
      tracks: next.tracks.map((item) => item.id !== trackId ? item : {
        ...item,
        clips: [...item.clips, right].sort((a, b) => a.start - b.start)
      })
    };
  }
  function trimClip(timeline, trackId, clipId, deltaStart, deltaEnd) {
    return replaceClip(timeline, trackId, clipId, (clip) => {
      const duration = Math.max(1, clip.duration + deltaEnd - deltaStart);
      return {
        ...clip,
        start: Math.max(0, clip.start + deltaStart),
        sourceIn: Math.max(0, clip.sourceIn + deltaStart),
        duration
      };
    });
  }
  function moveClip(timeline, trackId, clipId, start) {
    const next = replaceClip(timeline, trackId, clipId, (clip) => ({ ...clip, start: Math.max(0, Math.round(start)) }));
    return {
      ...next,
      tracks: next.tracks.map((track) => track.id !== trackId ? track : {
        ...track,
        clips: [...track.clips].sort((a, b) => a.start - b.start)
      })
    };
  }
  function rippleDelete(timeline, trackId, clipId) {
    const track = timeline.tracks.find((item) => item.id === trackId);
    const clip = track == null ? void 0 : track.clips.find((item) => item.id === clipId);
    if (!track || !clip) return timeline;
    const gap = clip.duration;
    const next = {
      ...timeline,
      tracks: timeline.tracks.map((item) => item.id !== trackId ? item : {
        ...item,
        clips: item.clips.filter((entry) => entry.id !== clipId).map((entry) => entry.start > clip.start ? { ...entry, start: Math.max(0, entry.start - gap) } : entry)
      })
    };
    return recalculateDuration(next);
  }
  function setTransition(timeline, trackId, clipId, position, transition) {
    return replaceClip(timeline, trackId, clipId, (clip) => position === "in" ? { ...clip, transitionIn: transition } : { ...clip, transitionOut: transition });
  }
  function toggleClip(timeline, trackId, clipId) {
    return replaceClip(timeline, trackId, clipId, (clip) => ({ ...clip, enabled: !clip.enabled }));
  }
  function addAuxClip(timeline, kind, clip) {
    const trackId = `track-${kind}`;
    const tracks = timeline.tracks.map((track) => track.id === trackId ? { ...track, clips: [...track.clips, { ...clip, track: kind }].sort((a, b) => a.start - b.start) } : track);
    if (!tracks.some((track) => track.id === trackId)) {
      tracks.push({ id: trackId, kind, clips: [{ ...clip, track: kind }], locked: false, muted: false });
    }
    return recalculateDuration({ ...timeline, tracks });
  }
  function recalculateDuration(timeline) {
    let end = 0;
    for (const track of timeline.tracks) {
      for (const clip of track.clips) end = Math.max(end, clip.start + clip.duration);
    }
    return { ...timeline, duration: end };
  }
  function validateTimeline(timeline, shots) {
    var _a3, _b, _c, _d;
    const warnings = [];
    if (timeline.fps <= 0) warnings.push("\u65F6\u95F4\u7EBF fps \u5FC5\u987B\u4E3A\u6B63\u6570");
    const shotIds = new Set(shots.map((shot) => shot.id));
    for (const track of timeline.tracks) {
      let cursor = -1;
      for (const clip of track.clips) {
        if (!shotIds.has(clip.shotId)) warnings.push(`\u7247\u6BB5 ${clip.id} \u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u955C\u5934 ${clip.shotId}`);
        if (clip.duration <= 0) warnings.push(`\u7247\u6BB5 ${clip.id} \u65F6\u957F\u5FC5\u987B\u4E3A\u6B63`);
        if (clip.start < cursor) warnings.push(`\u8F68\u9053 ${track.id} \u7684\u7247\u6BB5 ${clip.id} \u4E0E\u524D\u4E00\u7247\u6BB5\u91CD\u53E0`);
        cursor = clip.start + clip.duration;
        const inFrames = (_b = (_a3 = clip.transitionIn) == null ? void 0 : _a3.duration) != null ? _b : 0;
        const outFrames = (_d = (_c = clip.transitionOut) == null ? void 0 : _c.duration) != null ? _d : 0;
        if (inFrames + outFrames >= clip.duration) {
          warnings.push(`\u7247\u6BB5 ${clip.id} \u7684\u8F6C\u573A\u603B\u65F6\u957F\u8D85\u8FC7\u7247\u6BB5\u672C\u8EAB`);
        }
      }
    }
    const declared = timeline.duration;
    const actual = recalculateDuration(timeline).duration;
    if (Math.abs(declared - actual) > 0) warnings.push(`\u65F6\u95F4\u7EBF\u58F0\u660E\u65F6\u957F ${declared} \u4E0E\u5B9E\u9645 ${actual} \u4E0D\u4E00\u81F4`);
    return warnings;
  }
  function locateFrame(timeline, frame) {
    const track = timeline.tracks.find((item) => item.kind === "video");
    if (!track) return void 0;
    const clip = track.clips.find((item) => item.enabled && frame >= item.start && frame < item.start + item.duration);
    if (!clip) return void 0;
    return { clip, localFrame: clamp(frame - clip.start + clip.sourceIn, 0, clip.duration - 1) };
  }

  // packages/video/src/operators/encode.ts
  var ByteWriter = class {
    constructor() {
      this.chunks = [];
      this.length = 0;
    }
    push(data) {
      this.chunks.push(data);
      this.length += data.length;
      return this;
    }
    u8(value) {
      return this.push(new Uint8Array([value & 255]));
    }
    u16(value) {
      return this.push(new Uint8Array([value & 255, value >>> 8 & 255]));
    }
    i16(value) {
      return this.u16(value < 0 ? value + 65536 : value);
    }
    u32(value) {
      const v = value >>> 0;
      return this.push(new Uint8Array([v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255]));
    }
    u32be(value) {
      const v = value >>> 0;
      return this.push(new Uint8Array([v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255]));
    }
    i32(value) {
      return this.u32(value < 0 ? value + 4294967296 : value);
    }
    ascii(text) {
      return this.push(new TextEncoder().encode(text));
    }
    bytes(data) {
      return this.push(data);
    }
    concat() {
      const out = new Uint8Array(this.length);
      let offset = 0;
      for (const chunk2 of this.chunks) {
        out.set(chunk2, offset);
        offset += chunk2.length;
      }
      return out;
    }
  };
  function chunk(id, payload) {
    const writer = new ByteWriter();
    writer.ascii(id).u32(payload.length).bytes(payload);
    if (payload.length % 2 === 1) writer.u8(0);
    return writer.concat();
  }
  function listChunk(type, payload) {
    const body = new ByteWriter();
    body.ascii(type).bytes(payload);
    return chunk("LIST", body.concat());
  }
  function riffChunk(type, payload) {
    const body = new ByteWriter();
    body.ascii(type).bytes(payload);
    const writer = new ByteWriter();
    writer.ascii("RIFF").u32(body.length).bytes(body.concat());
    return writer.concat();
  }
  var CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      table[n] = c >>> 0;
    }
    return table;
  })();
  function crc32(data) {
    let crc = 4294967295;
    for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 255] ^ crc >>> 8;
    return (crc ^ 4294967295) >>> 0;
  }
  function adler32(data) {
    let a = 1;
    let b = 0;
    for (const byte of data) {
      a = (a + byte) % 65521;
      b = (b + a) % 65521;
    }
    return (b << 16 | a) >>> 0;
  }
  function pngChunk(type, payload) {
    const writer = new ByteWriter();
    writer.u32be(payload.length).ascii(type).bytes(payload);
    const body = writer.concat();
    const tail = new ByteWriter();
    tail.bytes(body).u32be(crc32(body));
    return tail.concat();
  }
  function encodePng(image) {
    const width = image.width;
    const height = image.height;
    const stride = width * 4 + 1;
    const raw = new Uint8Array(stride * height);
    for (let y = 0; y < height; y++) {
      raw[y * stride] = 0;
      raw.set(image.data.subarray(y * width * 4, (y + 1) * width * 4), y * stride + 1);
    }
    const zlib = new ByteWriter();
    zlib.u8(120).u8(1);
    const BLOCK = 65535;
    for (let offset = 0; offset < raw.length; offset += BLOCK) {
      const slice = raw.subarray(offset, Math.min(offset + BLOCK, raw.length));
      zlib.u8(offset + BLOCK >= raw.length ? 1 : 0);
      zlib.u16(slice.length).u16(~slice.length & 65535).bytes(slice);
    }
    zlib.u32be(adler32(raw));
    const ihdr = new ByteWriter();
    ihdr.u32be(width).u32be(height).u8(8).u8(6).u8(0).u8(0).u8(0);
    const writer = new ByteWriter();
    writer.bytes(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]));
    writer.bytes(pngChunk("IHDR", ihdr.concat()));
    writer.bytes(pngChunk("IDAT", zlib.concat()));
    writer.bytes(pngChunk("IEND", new Uint8Array(0)));
    return writer.concat();
  }
  function rgbaToBgrBottomUp(image) {
    const out = new Uint8Array(image.width * image.height * 3);
    let offset = 0;
    for (let y = image.height - 1; y >= 0; y--) {
      for (let x = 0; x < image.width; x++) {
        const index = (y * image.width + x) * 4;
        out[offset++] = image.data[index];
        out[offset++] = image.data[index + 1];
        out[offset++] = image.data[index + 2];
      }
    }
    return out;
  }
  function encodeAvi(frames, fps) {
    if (frames.length === 0) throw new Error("[video] AVI \u81F3\u5C11\u9700\u8981\u4E00\u5E27");
    const width = frames[0].width;
    const height = frames[0].height;
    for (const frame of frames) {
      if (frame.width !== width || frame.height !== height) {
        throw new Error("[video] AVI \u8981\u6C42\u6240\u6709\u5E27\u5C3A\u5BF8\u4E00\u81F4");
      }
    }
    const rate = Math.max(1, Math.round(fps));
    const frameBytes = width * height * 3;
    const avih = new ByteWriter();
    avih.u32(Math.round(1e6 / rate));
    avih.u32(frameBytes * rate);
    avih.u32(0);
    avih.u32(16);
    avih.u32(frames.length);
    avih.u32(0);
    avih.u32(1);
    avih.u32(frameBytes);
    avih.u32(width).u32(height);
    for (let i = 0; i < 4; i++) avih.u32(0);
    const strh = new ByteWriter();
    strh.ascii("vids").ascii("DIB ");
    strh.u32(0).u16(0).u16(0);
    strh.u32(0);
    strh.u32(1).u32(rate);
    strh.u32(0).u32(frames.length);
    strh.u32(frameBytes).u32(4294967295).u32(0);
    strh.i16(0).i16(0).i16(width).i16(height);
    const strf = new ByteWriter();
    strf.u32(40).i32(width).i32(height).u16(1).u16(24);
    strf.u32(0).u32(frameBytes).i32(0).i32(0).u32(0).u32(0);
    const strl = listChunk("strl", new ByteWriter().bytes(chunk("strh", strh.concat())).bytes(chunk("strf", strf.concat())).concat());
    const hdrl = listChunk("hdrl", new ByteWriter().bytes(chunk("avih", avih.concat())).bytes(strl).concat());
    const moviBody = new ByteWriter();
    const index = new ByteWriter();
    for (const frame of frames) {
      const bytes = chunk("00dc", rgbaToBgrBottomUp(frame));
      index.ascii("00dc").u32(16).u32(moviBody.length + 4).u32(bytes.length);
      moviBody.bytes(bytes);
    }
    const movi = listChunk("movi", moviBody.concat());
    const avi = new ByteWriter();
    avi.bytes(hdrl).bytes(movi).bytes(chunk("idx1", index.concat()));
    return riffChunk("AVI ", avi.concat());
  }
  function ffmpegCommand(input, output, fps) {
    return `ffmpeg -y -i "${input}" -c:v libx264 -pix_fmt yuv420p -r ${Math.max(1, Math.round(fps))} -movflags +faststart "${output}"`;
  }

  // packages/video/src/operators/render.ts
  var renderBackends = createRegistry("\u6E32\u67D3\u540E\u7AEF");
  renderBackends.register("software", (project, shot, localFrame, options) => {
    var _a3, _b, _c, _d, _e, _f;
    const warnings = [];
    const camera = solveCamera(shot.camera, localFrame, options.fps);
    const lighting = lightingSolver(shot.lighting, localFrame, options.fps);
    const scene = project.scenes.find((item) => item.id === shot.sceneId);
    const objects = [];
    for (const primitive of (_a3 = scene == null ? void 0 : scene.geometry) != null ? _a3 : []) {
      objects.push({
        shape: primitive.shape,
        position: primitive.position,
        scale: primitive.scale,
        rotation: primitive.rotation,
        color: primitive.color,
        emissive: (_b = primitive.emissive) != null ? _b : 0,
        shadow: primitive.shape !== "plane"
      });
    }
    for (const placement of shot.props) {
      const prop = project.props.find((item) => item.id === placement.propId);
      if (!prop) {
        warnings.push(`\u955C\u5934 ${shot.id} \u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u9053\u5177 ${placement.propId}`);
        continue;
      }
      let position = placement.position;
      if (placement.motion) {
        const t = clamp((localFrame - placement.motion.start) / Math.max(1, placement.motion.duration), 0, 1);
        position = mixVec3(placement.motion.from, placement.motion.to, t);
      }
      objects.push({
        shape: prop.shape,
        position,
        scale: (_c = placement.scale) != null ? _c : prop.size,
        rotation: placement.rotation,
        color: prop.color,
        shadow: true
      });
    }
    for (const actorPlacement of shot.actors) {
      const actor = project.actors.find((item) => item.id === actorPlacement.actorId);
      if (!actor) {
        warnings.push(`\u955C\u5934 ${shot.id} \u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u6F14\u5458 ${actorPlacement.actorId}`);
        continue;
      }
      if (localFrame < actorPlacement.entry - 8 || localFrame > actorPlacement.exit + 8) continue;
      const blocking = linearBlockingSolver.solve(actorPlacement.blocking, localFrame);
      const walkBob = blocking.pose === "walk" ? Math.sin(blocking.phase * Math.PI * 6) * 0.04 : 0;
      const base = [
        blocking.position[0],
        blocking.position[1] + walkBob,
        blocking.position[2]
      ];
      const yaw = blocking.facing;
      objects.push({
        shape: "capsule",
        position: [base[0], base[1] + actor.height * 0.44, base[2]],
        scale: [actor.height * 0.28, actor.height * 0.62, actor.height * 0.24],
        rotation: [0, yaw, 0],
        color: actor.color,
        shadow: true
      });
      objects.push({
        shape: "sphere",
        position: [base[0], base[1] + actor.height * 0.93, base[2]],
        scale: [actor.height * 0.19, actor.height * 0.2, actor.height * 0.19],
        color: actor.accentColor,
        shadow: false
      });
      for (const propId of actorPlacement.heldProps) {
        const prop = project.props.find((item) => item.id === propId);
        if (!prop) continue;
        objects.push({
          shape: prop.shape,
          position: [base[0] + Math.sin(yaw * Math.PI / 180) * 0.32, base[1] + actor.height * 0.55, base[2] + Math.cos(yaw * Math.PI / 180) * 0.32],
          scale: prop.size,
          rotation: [0, yaw, 0],
          color: prop.color,
          shadow: false
        });
      }
    }
    const lights = lighting.lights.map((light) => ({
      position: light.position,
      color: light.color,
      intensity: light.intensity
    }));
    const image = renderRaster(objects, camera, {
      width: options.width,
      height: options.height,
      background: (_d = scene == null ? void 0 : scene.palette[0]) != null ? _d : "#141a2b",
      fogColor: (_e = scene == null ? void 0 : scene.palette[1]) != null ? _e : "#1b2238",
      ambient: lighting.ambient,
      ambientColor: lighting.ambientColor,
      lights,
      grid: options.quality !== "final" || !scene
    });
    applyEffects(shot.effects, localFrame, options.fps, image, (_f = options.seed) != null ? _f : 1).forEach((warning) => warnings.push(warning));
    return { image, shotId: shot.id, localFrame, warnings };
  });
  function renderProjectFrame(project, frame, options) {
    const located = locateFrame(project.timeline, frame);
    if (!located) {
      const fallback = project.shots[0];
      if (!fallback) {
        return {
          image: createImageBuffer(options.width, options.height, [8, 10, 16]),
          shotId: "",
          localFrame: 0,
          warnings: ["\u9879\u76EE\u4E2D\u6CA1\u6709\u955C\u5934\uFF0C\u8F93\u51FA\u9ED1\u573A"]
        };
      }
      return renderBackends.get("software")(project, fallback, 0, options);
    }
    const shot = project.shots.find((item) => item.id === located.clip.shotId);
    if (!shot) {
      return {
        image: createImageBuffer(options.width, options.height, [8, 10, 16]),
        shotId: located.clip.shotId,
        localFrame: located.localFrame,
        warnings: [`\u627E\u4E0D\u5230\u955C\u5934 ${located.clip.shotId}`]
      };
    }
    const backend = renderBackends.get("software");
    const primary = backend(project, shot, located.localFrame, options);
    const nextClip = nextEnabledClip(project, located.clip.start);
    const outTransition = located.clip.transitionOut;
    if (outTransition && outTransition.type !== "cut" && outTransition.duration > 0 && nextClip) {
      const remaining = located.clip.start + located.clip.duration - frame;
      if (remaining <= outTransition.duration) {
        const nextShot = project.shots.find((item) => item.id === nextClip.shotId);
        if (nextShot) {
          const t = clamp(1 - remaining / outTransition.duration, 0, 1);
          const secondary = backend(project, nextShot, Math.round(t * outTransition.duration), options);
          primary.image = blend(primary.image, secondary.image, t, outTransition.type);
          primary.warnings.push(...secondary.warnings);
        }
      }
    }
    const inTransition = located.clip.transitionIn;
    if (inTransition && inTransition.type !== "cut" && inTransition.duration > 0) {
      const elapsed = frame - located.clip.start;
      if (elapsed < inTransition.duration) {
        const previousClip = previousEnabledClip(project, located.clip.start);
        const previousShot = previousClip && project.shots.find((item) => item.id === previousClip.shotId);
        if (previousShot) {
          const t = clamp(elapsed / inTransition.duration, 0, 1);
          const elapsedInPrevious = Math.max(0, previousClip.duration - inTransition.duration + elapsed);
          const secondary = backend(project, previousShot, Math.min(elapsedInPrevious, previousShot.duration - 1), options);
          primary.image = blend(secondary.image, primary.image, t, inTransition.type);
          primary.warnings.push(...secondary.warnings);
        }
      }
    }
    return primary;
  }
  function nextEnabledClip(project, start) {
    var _a3, _b;
    const clips = (_b = (_a3 = project.timeline.tracks.find((track) => track.kind === "video")) == null ? void 0 : _a3.clips) != null ? _b : [];
    return clips.find((clip) => clip.enabled && clip.start > start);
  }
  function previousEnabledClip(project, start) {
    var _a3, _b;
    const clips = (_b = (_a3 = project.timeline.tracks.find((track) => track.kind === "video")) == null ? void 0 : _a3.clips) != null ? _b : [];
    return [...clips].reverse().find((clip) => clip.enabled && clip.start + clip.duration <= start);
  }
  function blend(a, b, t, type) {
    const out = cloneImage(a);
    if (type === "fade") {
      const gain = t < 0.5 ? 1 - t * 2 : (t - 0.5) * 2;
      for (let i = 0; i < out.data.length; i += 4) {
        out.data[i] *= gain;
        out.data[i + 1] *= gain;
        out.data[i + 2] *= gain;
      }
      return out;
    }
    if (type === "wipe") {
      const divider = Math.floor(b.width * t);
      for (let y = 0; y < b.height; y++) {
        for (let x = 0; x < divider; x++) {
          const from = (y * b.width + x) * 4;
          out.data[from] = b.data[from];
          out.data[from + 1] = b.data[from + 1];
          out.data[from + 2] = b.data[from + 2];
        }
      }
      return out;
    }
    for (let y = 0; y < b.height; y++) {
      for (let x = 0; x < b.width; x++) {
        const index = (y * b.width + x) * 4;
        blendPixel(out, x, y, b.data[index], b.data[index + 1], b.data[index + 2], t);
      }
    }
    return out;
  }

  // packages/video/src/stations/context.ts
  function emit(ctx2, type, payload) {
    ctx2.bus.emit(type, payload);
  }
  function log(ctx2, level, message) {
    emit(ctx2, "log", { level, message });
  }

  // packages/video/src/stations/sceneStation.ts
  var sceneLayouts = createRegistry("\u573A\u666F\u5E03\u5C40");
  function paletteFrom(color, count2) {
    const [r, g, b] = colorToRgb(color);
    return Array.from({ length: count2 }, (_, i) => {
      const shift = (i - 1) * 22;
      return `rgb(${Math.max(0, Math.min(255, r + shift))},${Math.max(0, Math.min(255, g + shift))},${Math.max(0, Math.min(255, b + shift))})`;
    });
  }
  sceneLayouts.register("interior", (_location, timeOfDay, seed) => {
    const warm = timeOfDay.includes("\u591C") || timeOfDay.includes("night");
    return [
      { id: "floor", shape: "plane", position: [0, 0, 0], scale: [12, 1, 12], color: warm ? "#4a3b33" : "#6b6055" },
      { id: "back-wall", shape: "box", position: [0, 2, -4.5], scale: [12, 4, 0.18], color: warm ? "#8b6f57" : "#c9bdad" },
      { id: "left-wall", shape: "box", position: [-5.8, 2, 0], scale: [0.18, 4, 9], color: "#a28d78" },
      { id: "window", shape: "box", position: [3.2, 2.1, -4.38], scale: [3.4, 2.4, 0.08], color: warm ? "#243c63" : "#9ed0ef", emissive: warm ? 0.08 : 0.22 },
      { id: "furniture", shape: "box", position: [0.4, 0.42, 0.8], scale: [2.6, 0.84, 1.3], color: warm ? "#6d4f3b" : "#8b7355" },
      { id: "rug", shape: "plane", position: [0.4, 0.02, 1.2], scale: [4.2, 1, 3], color: "#8f5d52" },
      { id: "lamp", shape: "sphere", position: [-3.2, 2.2, -1.4], scale: [0.42, 0.42, 0.42], color: "#ffe0a3", emissive: 0.5 },
      { id: `decor-${seed % 3}`, shape: "box", position: [-1.8, 1.2, -4.3], scale: [1.1, 1.4, 0.08], color: "#b0845c" }
    ];
  }).register("street", (_location, timeOfDay, seed) => {
    const night = timeOfDay.includes("\u591C") || timeOfDay.includes("night");
    const objects = [
      { id: "road", shape: "plane", position: [0, 0, 0], scale: [18, 1, 30], color: night ? "#252b34" : "#4e5158" },
      { id: "curb-left", shape: "box", position: [-4.2, 0.12, 0], scale: [0.5, 0.24, 30], color: "#858b93" },
      { id: "curb-right", shape: "box", position: [4.2, 0.12, 0], scale: [0.5, 0.24, 30], color: "#858b93" }
    ];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -10 + Math.floor(i / 2) * 7;
      objects.push({
        id: `building-${i}`,
        shape: "box",
        position: [side * (7 + i % 3 * 0.8), 2.4 + i % 3 * 1.3, z],
        scale: [4, 4.8 + i % 3 * 2.6, 5.5],
        color: night ? "#333c4e" : "#8b95a4"
      });
      objects.push({
        id: `sign-${i}`,
        shape: "box",
        position: [side * (5.1 + i % 3 * 0.8), 2.2 + i % 3 * 1.2, z],
        scale: [0.12, 0.7, 1.9],
        color: night ? ["#ff6b6b", "#4dd4ac", "#6fa8ff"][i % 3] : "#e5e1d8",
        emissive: night ? 0.45 : 0.05
      });
    }
    objects.push({ id: `lamp-${seed % 2}`, shape: "cylinder", position: [3.8, 2.2, 2], scale: [0.16, 4.4, 0.16], color: "#4a505c" });
    objects.push({ id: "lamp-head", shape: "sphere", position: [3.8, 4.4, 2], scale: [0.6, 0.35, 0.6], color: "#ffd9a0", emissive: 0.6 });
    return objects;
  }).register("office", (_location, _timeOfDay, seed) => [
    { id: "floor", shape: "plane", position: [0, 0, 0], scale: [11, 1, 11], color: "#6f6b63" },
    { id: "back-wall", shape: "box", position: [0, 2, -4.2], scale: [11, 4, 0.16], color: "#b9c3c6" },
    { id: "desk", shape: "box", position: [0, 0.75, 0.2], scale: [3.6, 0.14, 1.5], color: "#7a5c45" },
    { id: "monitor", shape: "box", position: [0.2, 1.35, -0.2], scale: [1.3, 0.8, 0.1], color: "#1b1f2b", emissive: 0.14 },
    { id: "chair", shape: "box", position: [0, 0.5, 1.5], scale: [0.9, 1, 0.9], color: "#3c4552" },
    { id: `plant-${seed % 2}`, shape: "cone", position: [-3.4, 0.9, -2.6], scale: [1, 1.8, 1], color: "#4f7a57" }
  ]);
  function layoutFor(location2) {
    const text = location2.toLowerCase();
    if (text.includes("\u8857") || text.includes("street") || text.includes("road") || text.includes("\u5916")) return "street";
    if (text.includes("office") || text.includes("\u529E\u516C\u5BA4") || text.includes("\u4F1A\u8BAE")) return "office";
    return "interior";
  }
  function createSceneAsset(location2, timeOfDay, seed = 1) {
    const layout = sceneLayouts.get(layoutFor(location2));
    const base = layoutFor(location2) === "street" ? timeOfDay.includes("\u591C") ? "#1c2540" : "#6c8cb0" : timeOfDay.includes("\u591C") ? "#2f2b3c" : "#8c8272";
    return {
      id: `scene-${stableHash(`${location2}|${timeOfDay}|${seed}`).toString(16).slice(0, 8)}`,
      name: location2,
      kind: "scene",
      location: location2,
      timeOfDay,
      palette: paletteFrom(base, 3),
      geometry: layout(location2, timeOfDay, seed),
      duration: 0,
      tags: [layoutFor(location2), timeOfDay]
    };
  }
  var SceneStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    list() {
      return this.ctx.project.scenes;
    }
    add(scene) {
      const index = this.ctx.project.scenes.findIndex((item) => item.id === scene.id);
      if (index >= 0) this.ctx.project.scenes[index] = scene;
      else this.ctx.project.scenes.push(scene);
      emit(this.ctx, "project:changed", { reason: "scene:add", project: this.ctx.project });
      return scene;
    }
    create(location2, timeOfDay = "\u65E5") {
      const scene = createSceneAsset(location2, timeOfDay, this.ctx.project.scenes.length + 1);
      this.add(scene);
      log(this.ctx, "info", `\u573A\u666F\u53F0\uFF1A\u521B\u5EFA\u300C${location2}\u300D(${scene.geometry.length} \u4E2A\u51E0\u4F55\u4F53)`);
      return scene;
    }
    attachProp(sceneId, position, color, shape = "box") {
      const scene = this.ctx.project.scenes.find((item) => item.id === sceneId);
      if (!scene) throw new Error(`[video] \u573A\u666F\u4E0D\u5B58\u5728: ${sceneId}`);
      const primitive = {
        id: `scene-prop-${scene.geometry.length + 1}`,
        shape,
        position,
        scale: [0.7, 0.7, 0.7],
        color
      };
      scene.geometry.push(primitive);
      emit(this.ctx, "project:changed", { reason: "scene:prop", project: this.ctx.project });
      return primitive;
    }
  };

  // packages/video/src/stations/scriptStation.ts
  var HEADING = /^(INT|EXT|内景|外景)[./．\s：:]+(.+)$/i;
  var DIALOGUE = /^([^\s:：]{1,14})[：:]\s*(.+)$/;
  var TRANSITION = /^(CUT TO|FADE IN|FADE OUT|DISSOLVE|切至|淡入|淡出|转场)/i;
  function durationFor(kind, text, fps) {
    if (kind === "dialogue") return secToFrames(Math.max(0.8, text.length / 4.2), fps);
    if (kind === "action") return secToFrames(Math.max(1.4, text.length / 12), fps);
    if (kind === "heading") return secToFrames(0.6, fps);
    if (kind === "transition") return secToFrames(0.5, fps);
    return secToFrames(0.4, fps);
  }
  function parseScreenplay(text, options = {}) {
    var _a3, _b, _c, _d, _e, _f, _g;
    const fps = (_a3 = options.fps) != null ? _a3 : 24;
    const lines = text.split(/\r?\n/);
    const scenes = [];
    let current;
    let logline = (_b = options.logline) != null ? _b : "";
    let cursor = 0;
    const pushLine = (kind, content, actorName) => {
      if (!current) {
        current = {
          id: "scene-001",
          slug: "\u573A\u666F 1",
          location: "\u5BA4\u5185",
          timeOfDay: "\u65E5",
          synopsis: "",
          lines: [],
          duration: 0
        };
        scenes.push(current);
      }
      const line = {
        id: `line-${current.id}-${current.lines.length + 1}`,
        kind,
        text: content,
        actorId: actorName,
        start: cursor,
        duration: durationFor(kind, content, fps)
      };
      current.lines.push(line);
      cursor += line.duration;
      current.duration = cursor;
    };
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("#")) {
        if (!logline) logline = line.replace(/^#+\s*/, "");
        continue;
      }
      const heading = HEADING.exec(line);
      if (heading) {
        const slugParts = heading[2].split(/\s+[-—–]\s+/);
        const location2 = slugParts[0].trim() || "\u5BA4\u5185";
        const timeOfDay = (_d = (_c = slugParts[1]) == null ? void 0 : _c.trim()) != null ? _d : "\u65E5";
        const id = `scene-${String(scenes.length + 1).padStart(3, "0")}`;
        current = { id, slug: line, location: location2, timeOfDay, synopsis: "", lines: [], duration: 0 };
        scenes.push(current);
        cursor = 0;
        pushLine("heading", line);
        continue;
      }
      if (TRANSITION.test(line)) {
        pushLine("transition", line);
        continue;
      }
      const dialogue = DIALOGUE.exec(line);
      if (dialogue) {
        pushLine("dialogue", dialogue[2].trim(), dialogue[1].trim());
        continue;
      }
      pushLine("action", line);
    }
    if (scenes.length === 0) {
      scenes.push({ id: "scene-001", slug: "\u573A\u666F 1", location: "\u5BA4\u5185", timeOfDay: "\u65E5", synopsis: "", lines: [], duration: 0 });
    }
    for (const scene of scenes) {
      const firstAction = scene.lines.find((line) => line.kind === "action");
      scene.synopsis = (_e = firstAction == null ? void 0 : firstAction.text) != null ? _e : scene.slug;
    }
    return {
      id: (_f = options.id) != null ? _f : "script-001",
      title: (_g = options.title) != null ? _g : "\u672A\u547D\u540D\u5F71\u7247",
      logline,
      scenes
    };
  }
  function shotSizeFor(kind, index) {
    if (kind === "heading") return index === 0 ? "establishing" : "wide";
    if (kind === "dialogue") return index % 3 === 0 ? "close" : "medium";
    if (kind === "transition") return "wide";
    return index % 2 === 0 ? "medium" : "insert";
  }
  function motionFor(size, hash) {
    if (size === "establishing") return "orbit";
    if (size === "insert") return "dolly";
    if (size === "wide") return hash % 3 === 0 ? "truck" : "static";
    return hash % 5 === 0 ? "handheld" : "static";
  }
  function generateShots(screenplay, fps) {
    var _a3;
    const shots = [];
    let globalIndex = 0;
    for (const scene of screenplay.scenes) {
      const total = scene.lines.length;
      for (let i = 0; i < total; i++) {
        const line = scene.lines[i];
        const hash = stableHash(`${scene.id}-${line.id}`);
        const size = shotSizeFor(line.kind, i);
        const camera = makeCameraShot(hash, size);
        camera.motion = motionFor(size, hash);
        camera.motionSpeed = 0.8 + hash % 4 * 0.1;
        const actorName = (_a3 = line.actorId) != null ? _a3 : "\u4E3B\u89D2";
        const actorId = actorName.startsWith("actor-") ? actorName : `actor-${stableHash(actorName).toString(16).slice(0, 6)}`;
        const actors = [];
        if (line.kind === "dialogue") {
          const speakers = Array.from(new Set(
            scene.lines.filter((item) => item.kind === "dialogue").map((item) => {
              var _a4;
              return (_a4 = item.actorId) != null ? _a4 : "\u4E3B\u89D2";
            })
          ));
          speakers.forEach((name, index) => {
            const id = name.startsWith("actor-") ? name : `actor-${stableHash(name).toString(16).slice(0, 6)}`;
            actors.push({
              actorId: id,
              entry: 0,
              exit: line.duration,
              blocking: deriveBlockingKeys(0, line.duration, index, speakers.length, id === actorId),
              heldProps: []
            });
          });
        } else {
          actors.push({
            actorId,
            entry: 0,
            exit: line.duration,
            blocking: deriveBlockingKeys(0, line.duration, 0, 1, false),
            heldProps: []
          });
        }
        const props = [];
        if (line.kind === "action" && hash % 2 === 0) {
          const position = [(hash % 5 - 2) * 0.7, 0.7, -0.6];
          props.push({ propId: `prop-${String(hash % 3 + 1).padStart(3, "0")}`, position });
        }
        const effects = [];
        if (globalIndex === 0) {
          effects.push({ id: "effect-fade-in", type: "fadeIn", start: 0, duration: Math.min(12, line.duration), intensity: 1 });
        }
        if (i === total - 1 && scene === screenplay.scenes[screenplay.scenes.length - 1]) {
          effects.push({ id: "effect-fade-out", type: "fadeOut", start: Math.max(0, line.duration - 12), duration: 12, intensity: 1 });
        }
        if (line.kind === "dialogue" && hash % 4 === 0) {
          effects.push({ id: `effect-grade-${hash}`, type: "colorGrade", start: 0, duration: line.duration, intensity: 0.6, params: { temperature: 8, saturation: 1.06, contrast: 1.04 } });
        }
        shots.push({
          id: `shot-${String(globalIndex + 1).padStart(3, "0")}`,
          sceneId: scene.id,
          scriptLineIds: [line.id],
          size,
          start: 0,
          duration: Math.max(Math.round(fps / 2), line.duration),
          camera,
          lighting: makeLightingRig(presetForTime(scene.timeOfDay)),
          actors,
          props,
          effects,
          transitionOut: { id: `transition-${globalIndex + 1}`, type: i === total - 1 ? "dissolve" : "cut", duration: i === total - 1 ? 8 : 0 },
          notes: ""
        });
        globalIndex++;
      }
    }
    return shots;
  }
  var ScriptStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    parse(text) {
      const screenplay = parseScreenplay(text, { fps: this.ctx.project.fps, title: this.ctx.project.title });
      this.ctx.project.screenplay = screenplay;
      emit(this.ctx, "script:parsed", { scenes: screenplay.scenes.length, lines: screenplay.scenes.reduce((sum, scene) => sum + scene.lines.length, 0) });
      log(this.ctx, "info", `\u811A\u672C\u53F0\uFF1A\u89E3\u6790 ${screenplay.scenes.length} \u573A / ${screenplay.scenes.reduce((sum, scene) => sum + scene.lines.length, 0)} \u884C`);
      return screenplay;
    }
    stage(text) {
      var _a3, _b;
      const screenplay = this.parse(text);
      this.ctx.project.scenes = [];
      for (const scene of screenplay.scenes) {
        const created = createSceneAsset(scene.location, scene.timeOfDay, stableHash(scene.id) % 100);
        this.ctx.project.scenes.push(created);
        scene.id = created.id;
      }
      for (const actorName of Array.from(new Set(
        screenplay.scenes.flatMap((scene) => scene.lines.filter((line) => line.kind === "dialogue").map((line) => {
          var _a4;
          return (_a4 = line.actorId) != null ? _a4 : "\u4E3B\u89D2";
        }))
      ))) {
        const actor = ensureActor(this.ctx.project, actorName);
        for (const scene of screenplay.scenes) {
          for (const line of scene.lines) {
            if (line.kind === "dialogue" && ((_a3 = line.actorId) != null ? _a3 : "\u4E3B\u89D2") === actorName) {
              line.actorId = actor.id;
            }
          }
        }
      }
      ensureActor(this.ctx.project, "\u4E3B\u89D2");
      for (const name of ["\u9053\u5177\u7BB1", "\u6587\u4EF6", "\u53F0\u706F"]) ensureProp(this.ctx.project, name);
      const shots = generateShots(screenplay, this.ctx.project.fps);
      const fallbackActor = (_b = this.ctx.project.actors.find((actor) => actor.name === "\u4E3B\u89D2")) != null ? _b : this.ctx.project.actors[0];
      for (const shot of shots) {
        shot.actors.forEach((placement) => {
          const exists = this.ctx.project.actors.some((item) => item.id === placement.actorId);
          if (!exists && fallbackActor) placement.actorId = fallbackActor.id;
        });
        emit(this.ctx, "shot:created", { shot, index: this.ctx.project.shots.length });
      }
      this.ctx.project.shots = shots;
      return shots;
    }
  };

  // packages/video/src/stations/actorStation.ts
  var ActorStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    list() {
      return this.ctx.project.actors;
    }
    cast(name, role = name) {
      const actor = ensureActor(this.ctx.project, name);
      actor.role = role;
      emit(this.ctx, "actor:cast", { actorId: actor.id, name: actor.name });
      return actor;
    }
    assign(actorId, shotId) {
      const shot = this.requireShot(shotId);
      const existing = shot.actors.find((placement2) => placement2.actorId === actorId);
      if (existing) return existing;
      const placement = {
        actorId,
        entry: 0,
        exit: shot.duration,
        blocking: [{ frame: 0, position: [0, 0, 1], facing: 0, pose: "idle" }],
        heldProps: []
      };
      shot.actors.push(placement);
      emit(this.ctx, "shot:updated", { shotId, reason: "actor:assign" });
      return placement;
    }
    setAppearance(actorId, patch) {
      const actor = this.ctx.project.actors.find((item) => item.id === actorId);
      if (!actor) throw new Error(`[video] \u6F14\u5458\u4E0D\u5B58\u5728: ${actorId}`);
      Object.assign(actor, patch);
      emit(this.ctx, "project:changed", { reason: "actor:appearance", project: this.ctx.project });
      return actor;
    }
    requireShot(shotId) {
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      if (!shot) throw new Error(`[video] \u955C\u5934\u4E0D\u5B58\u5728: ${shotId}`);
      return shot;
    }
    summary() {
      return `\u6F14\u5458\u53F0\uFF1A${this.ctx.project.actors.length} \u4F4D\u6F14\u5458 / ${this.ctx.project.actors.filter((a) => a.archetype === "lead").length} \u4F4D\u4E3B\u89D2`;
    }
    announce() {
      log(this.ctx, "info", this.summary());
    }
  };

  // packages/video/src/stations/propStation.ts
  var PropStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    list() {
      return this.ctx.project.props;
    }
    add(name, shape = "box", color = "#9b7653", size = [0.6, 0.6, 0.6]) {
      const prop = ensureProp(this.ctx.project, name);
      prop.shape = shape;
      prop.color = color;
      prop.size = size;
      emit(this.ctx, "prop:added", { propId: prop.id, name: prop.name });
      return prop;
    }
    place(shotId, propId, position) {
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      if (!shot) throw new Error(`[video] \u955C\u5934\u4E0D\u5B58\u5728: ${shotId}`);
      const prop = this.ctx.project.props.find((item) => item.id === propId);
      if (!prop) throw new Error(`[video] \u9053\u5177\u4E0D\u5B58\u5728: ${propId}`);
      const placement = { propId, position };
      shot.props.push(placement);
      emit(this.ctx, "shot:updated", { shotId, reason: "prop:place" });
      return placement;
    }
    handTo(actorId, propId, shotId) {
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      const placement = shot == null ? void 0 : shot.actors.find((item) => item.actorId === actorId);
      if (!placement) throw new Error(`[video] \u955C\u5934 ${shotId} \u4E2D\u6CA1\u6709\u6F14\u5458 ${actorId}`);
      if (!placement.heldProps.includes(propId)) placement.heldProps.push(propId);
      emit(this.ctx, "shot:updated", { shotId, reason: "prop:hand" });
    }
    inventory() {
      log(this.ctx, "info", `\u9053\u5177\u53F0\uFF1A\u767B\u8BB0 ${this.ctx.project.props.length} \u4EF6\u9053\u5177`);
    }
  };

  // packages/video/src/stations/blockingStation.ts
  var BlockingStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    set(shotId, actorId, keys) {
      const placement = this.requirePlacement(shotId, actorId);
      placement.blocking = [...keys].sort((a, b) => a.frame - b.frame);
      emit(this.ctx, "blocking:updated", { shotId, actorId, keys: placement.blocking.length });
    }
    addKey(shotId, actorId, key) {
      const placement = this.requirePlacement(shotId, actorId);
      placement.blocking.push(key);
      placement.blocking.sort((a, b) => a.frame - b.frame);
      emit(this.ctx, "blocking:updated", { shotId, actorId, keys: placement.blocking.length });
    }
    autoBlock() {
      let count2 = 0;
      for (const shot of this.ctx.project.shots) {
        const speakers = shot.actors.length;
        shot.actors.forEach((placement, index) => {
          const speaking = speakers === 1 || index === 0;
          const keys = deriveBlockingKeys(0, shot.duration, index, Math.max(1, speakers), speaking);
          placement.blocking = keys;
          emit(this.ctx, "blocking:updated", { shotId: shot.id, actorId: placement.actorId, keys: keys.length });
          count2++;
        });
      }
      log(this.ctx, "info", `\u8D70\u4F4D\u53F0\uFF1A\u81EA\u52A8\u7F16\u6392 ${count2} \u6761\u6F14\u5458\u52A8\u7EBF`);
      return count2;
    }
    requirePlacement(shotId, actorId) {
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      const placement = shot == null ? void 0 : shot.actors.find((item) => item.actorId === actorId);
      if (!placement) throw new Error(`[video] \u955C\u5934 ${shotId} \u4E2D\u6CA1\u6709\u6F14\u5458 ${actorId}`);
      return placement;
    }
  };

  // packages/video/src/stations/cameraStation.ts
  var CameraStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    presets() {
      return Object.keys(cameraPresets);
    }
    applyPreset(shotId, preset) {
      const shot = this.requireShot(shotId);
      const values = cameraPresets[preset];
      if (!values) throw new Error(`[video] \u672A\u77E5\u673A\u4F4D\u9884\u8BBE: ${preset}\uFF08\u53EF\u7528\uFF1A${this.presets().join(", ")}\uFF09`);
      Object.assign(shot.camera, values);
      emit(this.ctx, "camera:updated", { shotId, motion: shot.camera.motion });
      log(this.ctx, "info", `\u955C\u5934\u53F0\uFF1A${shotId} \u5957\u7528\u300C${preset}\u300D\u673A\u4F4D`);
      return shot.camera;
    }
    setMotion(shotId, motion, speed = 1) {
      const shot = this.requireShot(shotId);
      shot.camera.motion = motion;
      shot.camera.motionSpeed = speed;
      emit(this.ctx, "camera:updated", { shotId, motion });
    }
    addKeyframe(shotId, keyframe) {
      const shot = this.requireShot(shotId);
      shot.camera.keyframes.push(keyframe);
      shot.camera.keyframes.sort((a, b) => a.frame - b.frame);
      emit(this.ctx, "camera:updated", { shotId, motion: shot.camera.motion });
    }
    autoPlace() {
      let count2 = 0;
      for (const shot of this.ctx.project.shots) {
        const preset = shot.size === "establishing" ? "orbit" : shot.size === "close" ? "hero-front" : shot.size === "insert" ? "insert" : shot.size === "wide" ? "tracking" : "hero-front";
        const values = cameraPresets[preset];
        if (values) Object.assign(shot.camera, values);
        count2++;
      }
      log(this.ctx, "info", `\u955C\u5934\u53F0\uFF1A\u81EA\u52A8\u6446\u653E ${count2} \u4E2A\u673A\u4F4D`);
      return count2;
    }
    requireShot(shotId) {
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      if (!shot) throw new Error(`[video] \u955C\u5934\u4E0D\u5B58\u5728: ${shotId}`);
      return shot;
    }
  };

  // packages/video/src/stations/lightingStation.ts
  var LIGHTING_PRESETS = [
    "three-point",
    "daylight",
    "night",
    "golden-hour",
    "studio",
    "dramatic"
  ];
  var LightingStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    presets() {
      return LIGHTING_PRESETS;
    }
    apply(shotId, preset) {
      const shot = this.requireShot(shotId);
      shot.lighting = makeThreePointRig(6, preset);
      emit(this.ctx, "lighting:updated", { shotId, preset });
    }
    addPractical(shotId, light) {
      const shot = this.requireShot(shotId);
      shot.lighting.practicals.push(light);
      emit(this.ctx, "lighting:updated", { shotId, preset: shot.lighting.preset });
    }
    autoLight() {
      let count2 = 0;
      for (const shot of this.ctx.project.shots) {
        const scene = this.ctx.project.scenes.find((item) => item.id === shot.sceneId);
        const preset = scene ? presetForTime(scene.timeOfDay) : "three-point";
        shot.lighting = makeLightingRig(preset);
        count2++;
      }
      log(this.ctx, "info", `\u706F\u5149\u53F0\uFF1A\u6839\u636E\u573A\u6B21\u65F6\u95F4\u81EA\u52A8\u5E03\u5149 ${count2} \u76CF\u706F\u7EC4`);
      return count2;
    }
    requireShot(shotId) {
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      if (!shot) throw new Error(`[video] \u955C\u5934\u4E0D\u5B58\u5728: ${shotId}`);
      return shot;
    }
  };

  // packages/video/src/stations/vfxStation.ts
  var EFFECT_PRESETS = [
    { type: "fadeIn", label: "\u6DE1\u5165", intensity: 1 },
    { type: "fadeOut", label: "\u6DE1\u51FA", intensity: 1 },
    { type: "flash", label: "\u95EA\u767D", intensity: 0.7 },
    { type: "vignette", label: "\u6697\u89D2", intensity: 0.6 },
    { type: "grain", label: "\u80F6\u7247\u9897\u7C92", intensity: 0.35 },
    { type: "colorGrade", label: "\u80F6\u7247\u8C03\u8272", intensity: 0.8, params: { temperature: 12, saturation: 1.08, contrast: 1.05 } },
    { type: "shake", label: "\u624B\u6301\u9707\u52A8", intensity: 0.5 },
    { type: "iris", label: "\u5149\u5708\u8F6C\u573A", intensity: 1 },
    { type: "blur", label: "\u67D4\u7126", intensity: 0.4 }
  ];
  var VfxStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    presets() {
      return EFFECT_PRESETS;
    }
    operators() {
      return effectOperators.keys;
    }
    apply(shotId, type, start, duration, intensity = 0.7, params) {
      if (!effectOperators.has(type)) throw new Error(`[video] \u672A\u6CE8\u518C\u7279\u6548\u7B97\u5B50: ${type}`);
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      if (!shot) throw new Error(`[video] \u955C\u5934\u4E0D\u5B58\u5728: ${shotId}`);
      const effect = {
        id: `fx-${shotId}-${shot.effects.length + 1}`,
        type,
        start: Math.max(0, start),
        duration: Math.max(1, duration),
        intensity,
        params
      };
      shot.effects.push(effect);
      emit(this.ctx, "effect:applied", { shotId, effect });
      return effect;
    }
    remove(shotId, effectId) {
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      if (!shot) return false;
      const length = shot.effects.length;
      shot.effects = shot.effects.filter((item) => item.id !== effectId);
      return shot.effects.length !== length;
    }
    autoGrade() {
      let count2 = 0;
      for (const shot of this.ctx.project.shots) {
        if (shot.effects.some((effect) => effect.type === "colorGrade")) continue;
        shot.effects.push({
          id: `fx-grade-${shot.id}`,
          type: "colorGrade",
          start: 0,
          duration: shot.duration,
          intensity: 0.7,
          params: { temperature: 6, saturation: 1.05, contrast: 1.05 }
        });
        count2++;
      }
      log(this.ctx, "info", `\u7279\u6548\u53F0\uFF1A\u4E3A ${count2} \u4E2A\u955C\u5934\u5957\u7528\u7EDF\u4E00\u8C03\u8272`);
      return count2;
    }
  };

  // packages/video/src/stations/editStation.ts
  var EditStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    rebuild() {
      this.ctx.project.timeline = buildTimelineFromShots(this.ctx.project.shots, this.ctx.project.fps);
      emit(this.ctx, "project:changed", { reason: "edit:rebuild", project: this.ctx.project });
    }
    clip(clipId) {
      for (const track of this.ctx.project.timeline.tracks) {
        const clip = track.clips.find((item) => item.id === clipId);
        if (clip) return { clip, trackId: track.id };
      }
      return void 0;
    }
    split(clipId, at) {
      const found = this.clip(clipId);
      if (!found) return;
      this.ctx.project.timeline = splitClip(this.ctx.project.timeline, found.trackId, clipId, at);
      emit(this.ctx, "edit:changed", { clip: found.clip, reason: "split" });
    }
    trim(clipId, deltaStart, deltaEnd) {
      const found = this.clip(clipId);
      if (!found) return;
      this.ctx.project.timeline = trimClip(this.ctx.project.timeline, found.trackId, clipId, deltaStart, deltaEnd);
      this.ctx.project.timeline = recalculateDuration(this.ctx.project.timeline);
      emit(this.ctx, "edit:changed", { clip: found.clip, reason: "trim" });
    }
    move(clipId, start) {
      const found = this.clip(clipId);
      if (!found) return;
      this.ctx.project.timeline = moveClip(this.ctx.project.timeline, found.trackId, clipId, start);
      this.ctx.project.timeline = recalculateDuration(this.ctx.project.timeline);
      emit(this.ctx, "edit:changed", { clip: found.clip, reason: "move" });
    }
    delete(clipId, ripple = true) {
      const found = this.clip(clipId);
      if (!found) return;
      this.ctx.project.timeline = ripple ? rippleDelete(this.ctx.project.timeline, found.trackId, clipId) : {
        ...this.ctx.project.timeline,
        tracks: this.ctx.project.timeline.tracks.map((track) => track.id === found.trackId ? { ...track, clips: track.clips.filter((clip) => clip.id !== clipId) } : track)
      };
      emit(this.ctx, "edit:changed", { clip: found.clip, reason: "delete" });
    }
    toggle(clipId) {
      const found = this.clip(clipId);
      if (!found) return;
      this.ctx.project.timeline = toggleClip(this.ctx.project.timeline, found.trackId, clipId);
      emit(this.ctx, "edit:changed", { clip: found.clip, reason: "toggle" });
    }
    transition(clipId, position, type, duration) {
      const found = this.clip(clipId);
      if (!found) return;
      const transition = { id: `trans-${clipId}-${position}`, type, duration: Math.max(0, duration) };
      this.ctx.project.timeline = setTransition(this.ctx.project.timeline, found.trackId, clipId, position, transition);
      emit(this.ctx, "edit:changed", { clip: found.clip, reason: "transition" });
    }
    addTitle(text, start, duration) {
      const clip = {
        id: `title-${this.ctx.project.timeline.tracks.length}-${start}`,
        shotId: "",
        track: "title",
        start,
        duration,
        sourceIn: 0,
        enabled: true,
        effectIds: [],
        label: text
      };
      this.ctx.project.timeline = addAuxClip(this.ctx.project.timeline, "title", clip);
      return clip;
    }
    validate() {
      return validateTimeline(this.ctx.project.timeline, this.ctx.project.shots);
    }
    get duration() {
      return this.ctx.project.timeline.duration;
    }
  };

  // packages/video/src/stations/directorDesk.ts
  var DirectorDesk = class {
    constructor(ctx2) {
      this.ctx = ctx2;
      this.blocking = new BlockingStation(ctx2);
      this.camera = new CameraStation(ctx2);
      this.lighting = new LightingStation(ctx2);
      this.vfx = new VfxStation(ctx2);
      this.edit = new EditStation(ctx2);
      this.actors = new ActorStation(ctx2);
      this.props = new PropStation(ctx2);
      this.scenes = new SceneStation(ctx2);
    }
    setCredits(director, producer) {
      this.ctx.project.production.director = director;
      this.ctx.project.production.producer = producer;
      emit(this.ctx, "project:changed", { reason: "director:credits", project: this.ctx.project });
    }
    note(shotId, note) {
      const shot = this.ctx.project.shots.find((item) => item.id === shotId);
      if (!shot) throw new Error(`[video] \u955C\u5934\u4E0D\u5B58\u5728: ${shotId}`);
      shot.notes = note;
      emit(this.ctx, "shot:updated", { shotId, reason: "director:note" });
    }
    cues() {
      var _a3, _b;
      const clips = (_b = (_a3 = this.ctx.project.timeline.tracks.find((track) => track.kind === "video")) == null ? void 0 : _a3.clips) != null ? _b : [];
      const cues = [];
      for (const clip of clips) {
        const shot = this.ctx.project.shots.find((item) => item.id === clip.shotId);
        if (!shot) continue;
        const actions = [
          `\u673A\u4F4D ${shot.camera.motion} / FOV ${Math.round(shot.camera.fov)}`,
          `\u5E03\u5149 ${shot.lighting.preset}`,
          `\u6F14\u5458 ${shot.actors.length} \u4EBA / \u9053\u5177 ${shot.props.length} \u4EF6`,
          shot.effects.length ? `\u7279\u6548 ${shot.effects.map((effect) => effect.type).join("+")}` : "\u65E0\u7279\u6548"
        ];
        for (let index = 0; index < actions.length; index++) {
          cues.push({
            shotId: shot.id,
            action: actions[index],
            frame: clip.start + Math.floor(index / actions.length * clip.duration),
            note: shot.notes
          });
        }
        emit(this.ctx, "director:cue", { shotId: shot.id, action: "standby", frame: clip.start });
      }
      return cues;
    }
    autoDirect() {
      this.actors.announce();
      this.props.inventory();
      this.blocking.autoBlock();
      this.camera.autoPlace();
      this.lighting.autoLight();
      this.vfx.autoGrade();
      this.edit.rebuild();
      log(this.ctx, "info", `\u5BFC\u6F14\u53F0\uFF1A\u5B8C\u6210 ${this.ctx.project.shots.length} \u4E2A\u955C\u5934\u7684\u81EA\u52A8\u8C03\u5EA6`);
    }
    shots() {
      return this.ctx.project.shots;
    }
  };

  // packages/video/src/stations/producerDesk.ts
  var DEFAULT_RATES = {
    actorPerDay: 1200,
    crewPerDay: 900,
    locationPerDay: 1500,
    propPerItem: 120,
    renderPerMinute: 36,
    postPerShot: 180
  };
  function clockFromHour(hour) {
    const h = Math.floor(hour) % 24;
    const m = Math.round((hour - Math.floor(hour)) * 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  var ProducerDesk = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    buildPlan(rateCard = {}, shootHours = 8) {
      const rates = { ...DEFAULT_RATES, ...rateCard };
      const project = this.ctx.project;
      const sceneCount = Math.max(1, project.scenes.length);
      const shootDays = Math.max(1, Math.ceil(project.shots.length / 6));
      const renderMinutes = Math.max(1, Math.ceil(framesToSec(project.timeline.duration, project.fps) / 60));
      const crew = [
        { id: "crew-director", role: "\u5BFC\u6F14", name: project.production.director, rate: rates.crewPerDay * 1.4, days: shootDays },
        { id: "crew-producer", role: "\u5236\u7247", name: project.production.producer, rate: rates.crewPerDay * 1.2, days: shootDays },
        { id: "crew-dp", role: "\u6444\u5F71", name: "\u5F85\u5B9A", rate: rates.crewPerDay, days: shootDays },
        { id: "crew-light", role: "\u706F\u5149", name: "\u5F85\u5B9A", rate: rates.crewPerDay * 0.8, days: shootDays },
        { id: "crew-editor", role: "\u526A\u8F91", name: "\u5F85\u5B9A", rate: rates.crewPerDay * 0.9, days: Math.max(1, Math.ceil(shootDays / 2)) }
      ];
      project.production.crew = crew;
      const schedule = project.scenes.map((scene, index) => {
        const day = Math.min(shootDays, Math.floor(index / Math.max(1, Math.ceil(sceneCount / shootDays))) + 1);
        const startHour = 8 + index % 3 * shootHours / 3;
        return {
          id: `schedule-${index + 1}`,
          day,
          sceneId: scene.id,
          callTime: clockFromHour(startHour),
          wrapTime: clockFromHour(startHour + shootHours / 3),
          location: scene.location,
          note: scene.timeOfDay
        };
      });
      project.production.schedule = schedule;
      const budget = [
        { id: "budget-cast", category: "cast", label: `\u6F14\u5458 ${project.actors.length} \u4EBA \xD7 ${shootDays} \u5929`, amount: project.actors.length * rates.actorPerDay * shootDays, note: "\u6309\u4E3B\u8981\u89D2\u8272\u65E5\u85AA\u4F30\u7B97" },
        { id: "budget-crew", category: "crew", label: `\u5267\u7EC4 ${crew.length} \u4EBA`, amount: crew.reduce((sum, member) => sum + member.rate * member.days, 0), note: "\u542B\u5BFC\u6F14/\u5236\u7247/\u6444\u5F71/\u706F\u5149/\u526A\u8F91" },
        { id: "budget-location", category: "location", label: `\u573A\u5730 ${sceneCount} \u5904`, amount: sceneCount * rates.locationPerDay, note: "\u6309\u5355\u65E5\u573A\u5730\u8D39\u4F30\u7B97" },
        { id: "budget-props", category: "props", label: `\u9053\u5177 ${project.props.length} \u4EF6`, amount: project.props.length * rates.propPerItem, note: "\u542B\u79DF\u8D41\u4E0E\u8017\u6750" },
        { id: "budget-render", category: "render", label: `\u6E32\u67D3 ${renderMinutes} \u5206\u949F`, amount: renderMinutes * rates.renderPerMinute, note: "\u6309\u8F6F\u4EF6\u6E32\u67D3\u673A\u65F6\u4F30\u7B97" },
        { id: "budget-post", category: "post", label: `\u540E\u671F ${project.shots.length} \u955C`, amount: project.shots.length * rates.postPerShot, note: "\u542B\u8C03\u8272\u4E0E\u5408\u6210" }
      ];
      project.production.budget = budget;
      project.production.contingency = 0.1;
      const total = this.total();
      emit(this.ctx, "producer:plan", { budget: total, days: shootDays });
      log(this.ctx, "info", `\u5236\u7247\u53F0\uFF1A${shootDays} \u4E2A\u62CD\u6444\u65E5 / \u9884\u7B97 \xA5${Math.round(total)}\uFF08\u542B 10% \u9884\u5907\u91D1\uFF09`);
    }
    total() {
      const subtotal = this.ctx.project.production.budget.reduce((sum, line) => sum + line.amount, 0);
      return subtotal * (1 + (this.ctx.project.production.contingency || 0));
    }
    report() {
      const plan = this.ctx.project.production;
      return [
        `\u7247\u540D\uFF1A${plan.title}`,
        `\u5BFC\u6F14\uFF1A${plan.director} / \u5236\u7247\uFF1A${plan.producer}`,
        `\u62CD\u6444\u65E5\uFF1A${plan.schedule.length ? Math.max(...plan.schedule.map((item) => item.day)) : 0} \u5929`,
        `\u9884\u7B97\uFF1A\xA5${Math.round(this.total())}`,
        ...plan.budget.map((line) => `  - ${line.label}\uFF1A\xA5${Math.round(line.amount)}`)
      ].join("\n");
    }
    stableSeed() {
      return stableHash(this.ctx.project.id + this.ctx.project.title) % 1e5;
    }
  };

  // packages/video/src/stations/renderStation.ts
  var RenderStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
    }
    frame(project, frameNumber, settings2) {
      return renderProjectFrame(project, frameNumber, toFrameOptions(settings2));
    }
    async sequence(project, settings2, storage2, options = {}) {
      var _a3;
      const started = Date.now();
      const first = Math.max(0, Math.floor(settings2.startFrame));
      const last = Math.max(first, Math.floor(settings2.endFrame));
      const total = last - first + 1;
      const warnings = [];
      const outputFiles = [];
      const frames = [];
      await storage2.mkdir(settings2.outputDir);
      for (let frameNumber = first; frameNumber <= last; frameNumber++) {
        const result = renderProjectFrame(project, frameNumber, toFrameOptions(settings2));
        result.warnings.forEach((warning) => {
          if (warnings.length < 50 && !warnings.includes(warning)) warnings.push(warning);
        });
        if (options.collect) frames.push(result.image);
        if (settings2.writeFrames) {
          const file = storage2.join(settings2.outputDir, `frame-${String(frameNumber).padStart(5, "0")}.png`);
          await storage2.writeBytes(file, encodePng(result.image));
          outputFiles.push(file);
        }
        const done2 = frameNumber - first + 1;
        emit(this.ctx, "render:progress", { done: done2, total });
        (_a3 = options.onProgress) == null ? void 0 : _a3.call(options, done2, total);
      }
      const report = {
        frames: total,
        skipped: 0,
        elapsedMs: Date.now() - started,
        warnings,
        outputFiles
      };
      emit(this.ctx, "render:done", { frames: total, elapsedMs: report.elapsedMs });
      log(this.ctx, "info", `\u6E32\u67D3\u53F0\uFF1A${total} \u5E27 / ${report.elapsedMs}ms / ${outputFiles.length} \u4E2A PNG`);
      return { report, frames };
    }
  };
  function toFrameOptions(settings2) {
    return {
      width: settings2.width,
      height: settings2.height,
      fps: settings2.fps,
      quality: settings2.quality,
      seed: settings2.samples
    };
  }

  // packages/video/src/stations/exportStation.ts
  function playerHtml(title, count2, fps, width, height, firstFrame) {
    return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>${escapeHtml(title)} \xB7 \u9884\u89C8</title>
<style>body{margin:0;background:#0d0f16;color:#e8e8f0;font-family:sans-serif;display:grid;place-items:center;min-height:100vh}
canvas{background:#000;max-width:96vw;box-shadow:0 20px 80px #0008}footer{padding:12px;font-size:13px;opacity:.75}</style></head>
<body><div><canvas id="screen" width="${width}" height="${height}"></canvas>
<footer>${escapeHtml(title)} \xB7 ${count2} \u5E27 \xB7 ${fps} fps</footer></div>
<script>
const canvas=document.getElementById('screen'),ctx=canvas.getContext('2d');
const frames=Array.from({length:${count2}},(_,i)=>'frame-'+String(i+${Math.max(0, Math.floor(firstFrame))}).padStart(5,'0')+'.png');
let index=0,timer=null;
function draw(){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,canvas.width,canvas.height);img.onerror=()=>{};img.src=frames[index];}
function tick(){index=(index+1)%frames.length;draw();}
document.addEventListener('keydown',e=>{if(e.code==='Space'){if(timer){clearInterval(timer);timer=null}else{timer=setInterval(tick,${Math.round(1e3 / Math.max(1, fps))})}}});
draw();
<\/script></body></html>`;
  }
  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (char) => {
      var _a3;
      return (_a3 = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char]) != null ? _a3 : char;
    });
  }
  var ExportStation = class {
    constructor(ctx2) {
      this.ctx = ctx2;
      this.render = new RenderStation(ctx2);
    }
    async export(project, settings2, storage2, container = "avi", options = {}) {
      var _a3, _b, _c, _d, _e;
      const { frames, report } = await this.render.sequence(project, settings2, storage2, { collect: container === "avi" });
      const warnings = [...report.warnings];
      const manifestPath = storage2.join(settings2.outputDir, "manifest.json");
      const playerPath = storage2.join(settings2.outputDir, "index.html");
      const count2 = report.frames;
      const manifest = {
        title: project.title,
        fps: settings2.fps,
        resolution: [settings2.width, settings2.height],
        frameCount: count2,
        durationSec: count2 / settings2.fps,
        shots: project.shots.map((shot) => ({ id: shot.id, size: shot.size, duration: shot.duration, sceneId: shot.sceneId })),
        budget: project.production.budget.reduce((sum, line) => sum + line.amount, 0) * (1 + project.production.contingency),
        warnings,
        generatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await storage2.writeText(manifestPath, JSON.stringify(manifest, null, 2));
      await storage2.writeText(playerPath, playerHtml(
        (_a3 = options.title) != null ? _a3 : project.title,
        count2,
        settings2.fps,
        settings2.width,
        settings2.height,
        settings2.startFrame
      ));
      let videoPath;
      let totalBytes = 0;
      let ffmpegCmd;
      if (container === "avi") {
        const avi = encodeAvi(frames, settings2.fps);
        videoPath = storage2.join(settings2.outputDir, "film.avi");
        await storage2.writeBytes(videoPath, avi);
        totalBytes = avi.length;
        ffmpegCmd = ffmpegCommand((_b = options.ffmpegInput) != null ? _b : "film.avi", (_c = options.ffmpegOutput) != null ? _c : "film.mp4", settings2.fps);
        await storage2.writeText(storage2.join(settings2.outputDir, "ffmpeg.txt"), ffmpegCmd);
      } else if (container === "ffmpeg") {
        ffmpegCmd = ffmpegCommand(
          (_d = options.ffmpegInput) != null ? _d : "frame-%05d.png",
          (_e = options.ffmpegOutput) != null ? _e : "film.mp4",
          settings2.fps
        );
        await storage2.writeText(storage2.join(settings2.outputDir, "ffmpeg.txt"), ffmpegCmd);
        warnings.push("\u5F53\u524D\u6A21\u5F0F\u53EA\u751F\u6210\u5E27\u5E8F\u5217\u4E0E ffmpeg \u547D\u4EE4\uFF1B\u672C\u673A\u672A\u68C0\u6D4B\u5230 ffmpeg \u65F6\u8BF7\u4F7F\u7528 avi \u6A21\u5F0F");
      } else {
        warnings.push("frames \u6A21\u5F0F\u53EA\u4EA4\u4ED8 PNG \u5E8F\u5217\u4E0E\u64AD\u653E\u5668");
      }
      const result = {
        container,
        frameCount: count2,
        videoPath,
        manifestPath,
        playerPath,
        totalBytes,
        ffmpegCommand: ffmpegCmd,
        warnings
      };
      emit(this.ctx, "export:done", { container, bytes: totalBytes });
      log(this.ctx, "info", `\u6210\u7247\u5BFC\u51FA\uFF1A${container} / ${count2} \u5E27 / ${Math.round(totalBytes / 1024)}KB`);
      return result;
    }
  };

  // packages/video/src/pipeline/VideoEngine.ts
  var VideoEngine = class _VideoEngine {
    constructor(options = {}) {
      var _a3, _b, _c, _d;
      this.bus = (_a3 = options.bus) != null ? _a3 : createVideoEventBus();
      this.storage = (_b = options.storage) != null ? _b : new MemoryStorage();
      this.seed = (_c = options.seed) != null ? _c : 20261203;
      this._project = (_d = options.project) != null ? _d : createEmptyProject();
      const engine2 = this;
      const ctx2 = {
        bus: this.bus,
        get project() {
          return engine2._project;
        }
      };
      this.script = new ScriptStation(ctx2);
      this.actors = new ActorStation(ctx2);
      this.props = new PropStation(ctx2);
      this.scenes = new SceneStation(ctx2);
      this.blocking = new BlockingStation(ctx2);
      this.camera = new CameraStation(ctx2);
      this.lighting = new LightingStation(ctx2);
      this.vfx = new VfxStation(ctx2);
      this.edit = new EditStation(ctx2);
      this.director = new DirectorDesk(ctx2);
      this.producer = new ProducerDesk(ctx2);
      this.render = new RenderStation(ctx2);
      this.export = new ExportStation(ctx2);
      this.bus.emit("project:loaded", this._project);
    }
    get project() {
      return this._project;
    }
    load(project) {
      this._project = project;
      this.bus.emit("project:loaded", project);
      return this;
    }
    on(type, listener) {
      return this.bus.on(type, listener);
    }
    settings(options = {}) {
      var _a3, _b, _c, _d, _e, _f;
      const fps = (_a3 = options.fps) != null ? _a3 : this._project.fps;
      const [width, height] = this._project.resolution;
      const total = Math.max(1, this._project.timeline.duration);
      const frames = Math.max(1, (_b = options.frames) != null ? _b : total);
      return {
        width: (_c = options.width) != null ? _c : width,
        height: (_d = options.height) != null ? _d : height,
        fps,
        startFrame: 1,
        endFrame: frames,
        quality: "preview",
        samples: this.seed,
        outputDir: (_e = options.outputDir) != null ? _e : "output/video",
        writeFrames: (_f = options.writeFrames) != null ? _f : true
      };
    }
    async produce(options = {}) {
      var _a3, _b, _c;
      if (options.title) {
        this._project.title = options.title;
        this._project.screenplay.title = options.title;
        this._project.production.title = options.title;
      }
      if (options.director || options.producer) {
        this.director.setCredits((_a3 = options.director) != null ? _a3 : this._project.production.director, (_b = options.producer) != null ? _b : this._project.production.producer);
      }
      if (options.script) {
        this.script.stage(options.script);
      } else if (this._project.shots.length > 0) {
        this.edit.rebuild();
      }
      if (options.fps) this._project.fps = options.fps;
      this.director.autoDirect();
      this.producer.buildPlan();
      const cues = this.director.cues();
      const settings2 = this.settings(options);
      const exportReport = await this.export.export(this._project, settings2, this.storage, (_c = options.container) != null ? _c : "avi");
      return {
        project: this._project,
        cues,
        plan: this.producer.report(),
        exportReport,
        warnings: exportReport.warnings
      };
    }
    static fromScript(text, options = {}) {
      var _a3;
      const project = (_a3 = options.project) != null ? _a3 : createEmptyProject({ title: options.title });
      const engine2 = new _VideoEngine({ ...options, project });
      engine2.script.stage(text);
      return engine2;
    }
  };

  // packages/platform/src/implementations/BasePlatform.ts
  var BasePlatform = class {
    constructor() {
      this._visibilityListeners = /* @__PURE__ */ new Set();
    }
    addTouchListener(canvas2, listener) {
      const native = canvas2.native;
      if (!native || typeof native.addEventListener !== "function") {
        return () => {
        };
      }
      const normalize3 = (e, type) => {
        const rect = typeof native.getBoundingClientRect === "function" ? native.getBoundingClientRect() : { left: 0, top: 0 };
        const map = (list) => {
          var _a3, _b, _c, _d, _e, _f;
          const out = [];
          if (!list) return out;
          for (let i = 0; i < list.length; i++) {
            const t = list[i];
            out.push({
              id: (_b = (_a3 = t.identifier) != null ? _a3 : t.id) != null ? _b : i,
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
          var _a3;
          (_a3 = e.preventDefault) == null ? void 0 : _a3.call(e);
          listener(normalize3(e, "touchstart"));
        }],
        ["touchmove", (e) => {
          var _a3;
          (_a3 = e.preventDefault) == null ? void 0 : _a3.call(e);
          listener(normalize3(e, "touchmove"));
        }],
        ["touchend", (e) => {
          var _a3;
          (_a3 = e.preventDefault) == null ? void 0 : _a3.call(e);
          listener(normalize3(e, "touchend"));
        }],
        ["touchcancel", (e) => listener(normalize3(e, "touchcancel"))]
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
    addPointerListener(canvas2, listener) {
      const native = canvas2.native;
      if (!native || typeof native.addEventListener !== "function") {
        return () => {
        };
      }
      const toPayload = (e, type) => {
        var _a3, _b, _c;
        const rect = typeof native.getBoundingClientRect === "function" ? native.getBoundingClientRect() : { left: 0, top: 0 };
        return {
          type,
          x: ((_a3 = e.clientX) != null ? _a3 : 0) - rect.left,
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

  // packages/platform/src/implementations/WebPlatform.ts
  var WebPlatform = class extends BasePlatform {
    constructor() {
      super(...arguments);
      this.kind = "web";
    }
    get userAgent() {
      return typeof navigator !== "undefined" ? navigator.userAgent : "web";
    }
    getCanvas(options = {}) {
      let el4 = null;
      if (options.canvasId) {
        el4 = document.getElementById(options.canvasId);
        if (!el4) {
          throw new Error(`[Nova3D] \u627E\u4E0D\u5230 id \u4E3A "${options.canvasId}" \u7684 canvas`);
        }
      } else {
        el4 = document.querySelector("canvas");
        if (!el4) {
          el4 = document.createElement("canvas");
          document.body.appendChild(el4);
        }
      }
      if (options.width) el4.width = options.width;
      if (options.height) el4.height = options.height;
      const canvasEl = el4;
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
    addPointerListener(canvas2, listener) {
      const el4 = canvas2.native;
      if (!el4) return () => {
      };
      let dragging = false;
      const toPayload = (e, type) => {
        var _a3;
        const rect = el4.getBoundingClientRect();
        return {
          type,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          button: (_a3 = e.button) != null ? _a3 : 0,
          raw: e
        };
      };
      const onDown = (e) => {
        var _a3;
        dragging = true;
        (_a3 = el4.setPointerCapture) == null ? void 0 : _a3.call(el4, e.pointerId);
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
        var _a3;
        if (!dragging) return;
        dragging = false;
        (_a3 = el4.releasePointerCapture) == null ? void 0 : _a3.call(el4, e.pointerId);
        listener(toPayload(e, "pointerup"));
      };
      const onWheel = (e) => {
        e.preventDefault();
        const rect = el4.getBoundingClientRect();
        listener({
          type: "pointermove",
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          button: 0,
          raw: e
        });
      };
      el4.addEventListener("pointerdown", onDown);
      el4.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      el4.addEventListener("wheel", onWheel, { passive: false });
      return () => {
        el4.removeEventListener("pointerdown", onDown);
        el4.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        el4.removeEventListener("wheel", onWheel);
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

  // packages/platform/src/implementations/WeappPlatform.ts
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
      var _a3, _b, _c, _d, _e, _f;
      const info = (_c = (_b = (_a3 = this._wx).getSystemInfoSync) == null ? void 0 : _b.call(_a3)) != null ? _c : {};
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
      var _a3, _b, _c;
      if (this._canvasCache) return this._canvasCache;
      const canvasId = (_a3 = options.canvasId) != null ? _a3 : "gameCanvas";
      const width = (_b = options.width) != null ? _b : this.getScreen().width;
      const height = (_c = options.height) != null ? _c : this.getScreen().height;
      const node = this._wx.createSelectorQuery ? null : null;
      const canvas2 = {
        native: node,
        width,
        height,
        setStyleSize(cssWidth, cssHeight) {
          canvas2.width = Math.floor(cssWidth);
          canvas2.height = Math.floor(cssHeight);
        }
      };
      this._canvasCache = canvas2;
      this._canvasId = canvasId;
      return canvas2;
    }
    async resolveCanvas() {
      const canvas2 = this.getCanvas({ canvasId: this._canvasId });
      if (canvas2.native) return canvas2;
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
      canvas2.native = node.node;
      canvas2.width = node.node.width;
      canvas2.height = node.node.height;
      return canvas2;
    }
    getScreen() {
      var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
      const info = (_c = (_b = (_a3 = this._wx).getSystemInfoSync) == null ? void 0 : _b.call(_a3)) != null ? _c : {};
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
      var _a3;
      const native = (_a3 = this._canvasCache) == null ? void 0 : _a3.native;
      if (native && typeof native.requestAnimationFrame === "function") {
        this._rafId = native.requestAnimationFrame(cb);
        return this._rafId;
      }
      this._rafId = setTimeout(() => cb(this.now()), 16);
      return this._rafId;
    }
    cancelAnimationFrame(handle) {
      var _a3;
      const native = (_a3 = this._canvasCache) == null ? void 0 : _a3.native;
      if (native && typeof native.cancelAnimationFrame === "function") {
        native.cancelAnimationFrame(handle);
        return;
      }
      clearTimeout(handle);
    }
    addTouchListener(canvas2, listener) {
      const native = canvas2.native;
      if (!native || typeof native.addEventListener !== "function") {
        return () => {
        };
      }
      const normalize3 = (e, type) => {
        const map = (list) => (list != null ? list : []).map((t, i) => {
          var _a3, _b, _c;
          return {
            id: (_a3 = t.identifier) != null ? _a3 : i,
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
        ["touchstart", (e) => listener(normalize3(e, "touchstart"))],
        ["touchmove", (e) => listener(normalize3(e, "touchmove"))],
        ["touchend", (e) => listener(normalize3(e, "touchend"))],
        ["touchcancel", (e) => listener(normalize3(e, "touchcancel"))]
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
      var _a3;
      const native = (_a3 = this._canvasCache) == null ? void 0 : _a3.native;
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
        var _a3, _b;
        const fs = (_b = (_a3 = this._wx).getFileSystemManager) == null ? void 0 : _b.call(_a3);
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

  // packages/platform/src/implementations/MiniGamePlatform.ts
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
      var _a3, _b, _c, _d, _e, _f;
      const info = (_c = (_b = (_a3 = this._wx).getSystemInfoSync) == null ? void 0 : _b.call(_a3)) != null ? _c : {};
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
      const canvas2 = {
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
      this._canvasCache = canvas2;
      return canvas2;
    }
    getScreen() {
      var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
      const info = (_c = (_b = (_a3 = this._wx).getSystemInfoSync) == null ? void 0 : _b.call(_a3)) != null ? _c : {};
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
      const normalize3 = (e, type) => {
        const map = (list) => (list != null ? list : []).map((t, i) => {
          var _a3, _b, _c, _d, _e, _f;
          return {
            id: (_b = (_a3 = t.identifier) != null ? _a3 : t.id) != null ? _b : i,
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
        ["onTouchStart", "offTouchStart", (e) => listener(normalize3(e, "touchstart"))],
        ["onTouchMove", "offTouchMove", (e) => listener(normalize3(e, "touchmove"))],
        ["onTouchEnd", "offTouchEnd", (e) => listener(normalize3(e, "touchend"))],
        ["onTouchCancel", "offTouchCancel", (e) => listener(normalize3(e, "touchcancel"))]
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
      var _a3;
      const native = (_a3 = this._canvasCache) == null ? void 0 : _a3.native;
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
        var _a3, _b;
        const fs = (_b = (_a3 = this._wx).getFileSystemManager) == null ? void 0 : _b.call(_a3);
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

  // packages/platform/src/factory/createPlatform.ts
  function detectPlatformKind() {
    var _a3, _b, _c, _d, _e;
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    const hasMiniProgramPage = typeof g.Page !== "undefined" || typeof g.App !== "undefined";
    if (typeof g.wx !== "undefined" && typeof ((_a3 = g.wx) == null ? void 0 : _a3.createCanvas) === "function" && typeof document === "undefined" && !hasMiniProgramPage) {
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
    var _a3, _b, _c;
    const kind = (_a3 = options.force) != null ? _a3 : detectPlatformKind();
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

  // packages/renderer-webgl/src/gl/GPUInfo.ts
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

  // packages/renderer-webgl/src/gl/GLContext.ts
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

  // packages/renderer-webgl/src/gl/ShaderProgram.ts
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
      this._uniforms = /* @__PURE__ */ new Map();
      this._attributes = /* @__PURE__ */ new Map();
      this.errorLog = null;
      var _a3;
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
        this.errorLog = (_a3 = gl.getProgramInfoLog(program)) != null ? _a3 : "\u94FE\u63A5\u5931\u8D25";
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
        const log2 = gl.getShaderInfoLog(shader);
        const typeName = type === gl.VERTEX_SHADER ? "\u9876\u70B9" : "\u7247\u5143";
        console.error(`[Nova3D] ${typeName}\u7740\u8272\u5668\u7F16\u8BD1\u5931\u8D25:
${log2}`);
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
      var _a3;
      if (this._uniforms.has(name)) return (_a3 = this._uniforms.get(name)) != null ? _a3 : null;
      return null;
    }
    getAttributeLocation(name) {
      var _a3;
      return (_a3 = this._attributes.get(name)) != null ? _a3 : -1;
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

  // packages/renderer-webgl/src/gl/GPUGeometry.ts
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
      var _a3, _b, _c, _d;
      const gl = this._gl;
      const data = this.geometry.data;
      if (this._gl2) this._gl2.bindVertexArray(null);
      else (_a3 = this._vaoExt) == null ? void 0 : _a3.bindVertexArrayOES(null);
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
      var _a3, _b, _c, _d;
      const gl = this._gl;
      if (this._gl2) this._gl2.bindVertexArray(null);
      else (_a3 = this._vaoExt) == null ? void 0 : _a3.bindVertexArrayOES(null);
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
      var _a3;
      if (this._gl2) this._gl2.bindVertexArray(null);
      else (_a3 = this._vaoExt) == null ? void 0 : _a3.bindVertexArrayOES(null);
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
      var _a3;
      if (this._disposed) return;
      this._releaseBuffers();
      if (this._vao) {
        if (this._gl2) this._gl2.deleteVertexArray(this._vao);
        else (_a3 = this._vaoExt) == null ? void 0 : _a3.deleteVertexArrayOES(this._vao);
        this._vao = null;
      }
      this._disposed = true;
    }
  };

  // packages/renderer-webgl/src/shaders/ShaderLib.ts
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

  // packages/renderer-webgl/src/gl/Texture.ts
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
      var _a3, _b;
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
      this.width = (_a3 = source.width) != null ? _a3 : 0;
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
      var _a3, _b;
      (_a3 = _DefaultTextures._white) == null ? void 0 : _a3.dispose();
      _DefaultTextures._white = null;
      (_b = _DefaultTextures._flatNormal) == null ? void 0 : _b.dispose();
      _DefaultTextures._flatNormal = null;
    }
  };
  _DefaultTextures._white = null;
  _DefaultTextures._flatNormal = null;
  var DefaultTextures = _DefaultTextures;

  // packages/renderer-webgl/src/gl/RenderTarget.ts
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

  // packages/renderer-webgl/src/WebGLRenderer.ts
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
      this._geometryCache = /* @__PURE__ */ new WeakMap();
      this._liveGeometry = /* @__PURE__ */ new Set();
      this._programs = /* @__PURE__ */ new Map();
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
      this._auxPrograms = /* @__PURE__ */ new Map();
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
      var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
      const canvas2 = options.canvas;
      if (!canvas2) {
        console.error("[Nova3D] WebGLRenderer \u9700\u8981\u4F20\u5165 canvas");
        return false;
      }
      this._maxPixelRatio = (_a3 = options.maxPixelRatio) != null ? _a3 : 2;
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
          gl = (_g = (_f = canvas2.getContext) == null ? void 0 : _f.call(canvas2, "webgl2", attrs)) != null ? _g : null;
        } catch (_) {
          gl = null;
        }
        if (!gl) gl = (_h = options.context) != null ? _h : null;
        if (gl) isWebGL2 = true;
      }
      if (!gl) {
        gl = (_l = (_k = (_i = canvas2.getContext) == null ? void 0 : _i.call(canvas2, "webgl", attrs)) != null ? _k : (_j = canvas2.getContext) == null ? void 0 : _j.call(canvas2, "experimental-webgl", attrs)) != null ? _l : null;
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
        canvas: canvas2,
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
      this._bindContextLossHandlers(canvas2);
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
      let sumX = cam[0], sumY = cam[1], sumZ = cam[2], count2 = 1;
      for (const item of casters) {
        const w = worldTranslation(item.worldMatrix);
        sumX += w[0];
        sumY += w[1];
        sumZ += w[2];
        count2++;
      }
      const center = [sumX / count2, sumY / count2, sumZ / count2];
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
      const quad2 = this._quadGeometry;
      const gpuGeo = this._getGPUGeometry(quad2);
      if (!gpuGeo) return;
      gpuGeo.ensureUploaded();
      if (!gpuGeo.bind()) gpuGeo.bindAttributesFallback(program);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    _drawAuxItem(program, item) {
      var _a3;
      const gl = this._gl;
      const gpuGeo = this._getGPUGeometry(item.geometry);
      if (!gpuGeo) return;
      gpuGeo.ensureUploaded();
      const uModel = program.getUniformLocation("uModel");
      if (uModel) gl.uniformMatrix4fv(uModel, false, item.worldMatrix);
      if (!gpuGeo.bind()) gpuGeo.bindAttributesFallback(program);
      const instanceCount = (_a3 = item.instanceCount) != null ? _a3 : 1;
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
    _bindContextLossHandlers(canvas2) {
      if (typeof canvas2.addEventListener !== "function") return;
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
        this._geometryCache = /* @__PURE__ */ new WeakMap();
        for (const p of this._programs.values()) p.dispose();
        this._programs.clear();
        DefaultTextures.dispose();
        console.warn("[Nova3D] WebGL \u4E0A\u4E0B\u6587\u5DF2\u6062\u590D\uFF0C\u8D44\u6E90\u5C06\u5728\u4E0B\u4E00\u5E27\u91CD\u5EFA");
      };
      canvas2.addEventListener("webglcontextlost", onLost);
      canvas2.addEventListener("webglcontextrestored", onRestored);
      this._subscriptions.add(() => canvas2.removeEventListener("webglcontextlost", onLost));
      this._subscriptions.add(() => canvas2.removeEventListener("webglcontextrestored", onRestored));
    }
    resize(width, height, pixelRatio) {
      const dpr = Math.min(pixelRatio, this._maxPixelRatio);
      const w = Math.max(1, Math.floor(width * dpr));
      const h = Math.max(1, Math.floor(height * dpr));
      this._width = w;
      this._height = h;
      const canvas2 = this._gl.canvas;
      if (canvas2.width !== w) canvas2.width = w;
      if (canvas2.height !== h) canvas2.height = h;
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
      var _a3, _b;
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
      const count2 = gpuGeo.indexCount;
      if (this._capabilities.instancing && ((_a3 = item.instanceCount) != null ? _a3 : 1) > 1) {
        this._drawInstanced(mode, count2, gpuGeo.indexType, item.instanceCount);
      } else if (gpuGeo.indexType !== 0) {
        gl.drawElements(mode, count2, gpuGeo.indexType, 0);
      } else {
        gl.drawArrays(mode, 0, count2);
      }
      if (!this._suppressStats) {
        this._stats.drawCalls++;
        if (mode === gl.TRIANGLES) {
          this._stats.triangles += Math.floor(count2 / 3) * ((_b = item.instanceCount) != null ? _b : 1);
        }
      }
    }
    _drawInstanced(mode, count2, indexType, instances) {
      const gl = this._gl;
      if (this._wrapper.isWebGL2) {
        const gl2 = gl;
        if (indexType !== 0) gl2.drawElementsInstanced(mode, count2, indexType, 0, instances);
        else gl2.drawArraysInstanced(mode, 0, count2, instances);
      } else if (this._instancingExt) {
        const ext = this._instancingExt;
        if (indexType !== 0) ext.drawElementsInstancedANGLE(mode, count2, indexType, 0, instances);
        else ext.drawArraysInstancedANGLE(mode, 0, count2, instances);
      }
    }
    _bindMaterialTextures(program, material) {
      var _a3, _b, _c, _d, _e, _f, _g, _h;
      const gl = this._gl;
      const white = DefaultTextures.white(this._gl, this._wrapper.isWebGL2);
      const normal = material.normalTexture;
      const entries = [
        ["uBaseColorTexture", 0, (_a3 = material.baseColorTexture) != null ? _a3 : white],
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
      this._geometryCache = /* @__PURE__ */ new WeakMap();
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

  // packages/renderer-webgl/src/index.ts
  function createWebGLRenderer() {
    return (_options) => new WebGLRenderer();
  }

  // packages/engine/src/pipeline/RenderCollector.ts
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

  // packages/engine/src/control/World.ts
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
      var _a3, _b;
      return (_b = (_a3 = this.mainCameraNode) == null ? void 0 : _a3.camera) != null ? _b : null;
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

  // packages/engine/src/control/xiaomoVmm.ts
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
    var _a3, _b;
    const g = globalThis;
    return (_b = (_a3 = g.EventTarget) == null ? void 0 : _a3.prototype) != null ? _b : globalThis;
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

  // packages/engine/src/control/Engine.ts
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
      this._updateCallbacks = /* @__PURE__ */ new Set();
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
      var _a3, _b;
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
        ...(_a3 = options.platformOptions) != null ? _a3 : {},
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
      var _a3;
      const factory = (_a3 = this._options.rendererFactory) != null ? _a3 : createWebGLRenderer();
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
      const canvas2 = await this._resolveCanvas();
      const initOptions = {
        canvas: canvas2.native,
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
      this._bindInput(canvas2);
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
    _bindInput(canvas2) {
      this._lastCanvas = canvas2;
      this._inputHandlers.add(this._platform.addTouchListener(canvas2, (e) => {
        this.onTouch.emit(e);
      }));
      this._inputHandlers.add(this._platform.addPointerListener(canvas2, (e) => {
        this.onPointer.emit(e);
      }));
      this._inputHandlers.add(this._platform.addKeyListener((type, code) => {
        this.onKey.emit(type, code);
      }));
    }
    resize() {
      var _a3, _b, _c, _d, _e, _f, _g;
      const screen = this._platform.getScreen();
      const fixed = this._options.fixedSize;
      const canvas2 = (_a3 = this._lastCanvas) != null ? _a3 : this._platform.getCanvas();
      const element = (_b = canvas2 == null ? void 0 : canvas2.native) != null ? _b : canvas2;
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
        (_g = canvas2 == null ? void 0 : canvas2.setStyleSize) == null ? void 0 : _g.call(canvas2, this._cssWidth, this._cssHeight);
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
      var _a3, _b;
      if (this._platform.kind !== "web") return;
      if (typeof window === "undefined") return;
      this._resizeHandler = () => this.resize();
      window.addEventListener("resize", this._resizeHandler);
      if (this._options.sizeMode === "canvas" && typeof ResizeObserver === "function") {
        const canvas2 = (_a3 = this._lastCanvas) != null ? _a3 : this._platform.getCanvas();
        const element = (_b = canvas2 == null ? void 0 : canvas2.native) != null ? _b : canvas2;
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
      var _a3;
      return (_a3 = this._extraCameras) != null ? _a3 : [];
    }
    _render() {
      var _a3, _b;
      const cameraNode = this.world.mainCameraNode;
      if (!cameraNode) return;
      const camera = cameraNode.camera;
      camera.setAspect(this._cssWidth / this._cssHeight);
      camera.updateFromWorldMatrix(cameraNode.worldMatrix);
      const items = this._collector.collect(
        this.world.root,
        camera,
        (_a3 = this._options.frustumCulling) != null ? _a3 : true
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
      var _a3, _b, _c, _d;
      const camera = new Camera("MainCamera");
      camera.setPerspective(
        (_a3 = options.fov) != null ? _a3 : 50,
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
      var _a3;
      if (this._disposed) return;
      this._disposed = true;
      this.stop();
      this.events.emit("dispose", {});
      this._inputHandlers.dispose();
      this._unbindResize();
      (_a3 = this._visibilityOff) == null ? void 0 : _a3.call(this);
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

  // packages/engine/src/workflow/SceneSpec.ts
  function validateSceneSpec(spec) {
    const errors = [];
    const warnings = [];
    if (spec === null || typeof spec !== "object" || Array.isArray(spec)) {
      return { ok: false, errors: ["\u573A\u666F\u5FC5\u987B\u662F JSON \u5BF9\u8C61"], warnings };
    }
    const s = spec;
    const validGeometries = /* @__PURE__ */ new Set([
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
    const validLights = /* @__PURE__ */ new Set(["ambient", "directional", "point"]);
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

  // packages/engine/src/workflow/adapters.ts
  var DEG_TO_RAD = Math.PI / 180;
  var DEFAULT_MAX_OBJECTS = 128;
  var GEOMETRY_ARGS = {
    box: [1, 1, 1],
    sphere: [0.5],
    icosphere: [0.5],
    capsule: [0.35, 0.3, 4, 10],
    cylinder: [0.5, 0.5, 1],
    cone: [0.5, 1.05],
    torus: [0.4, 0.13],
    pyramid: [0.5, 1.05],
    wedge: [1, 1, 1],
    ribbon: [10]
  };
  function finiteOr(value, fallback) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
  }
  function convertGeneratedScene(scene, options = {}) {
    var _a3, _b;
    const maxObjects = Math.max(1, Math.floor(finiteOr((_a3 = options.maxObjects) != null ? _a3 : DEFAULT_MAX_OBJECTS, DEFAULT_MAX_OBJECTS)));
    const warnings = [];
    const source = Array.isArray(scene.objects) ? scene.objects.slice(0, maxObjects) : [];
    if (((_b = scene.objects) == null ? void 0 : _b.length) > source.length) {
      warnings.push(`objects \u8D85\u8FC7 ${maxObjects} \u4E2A\uFF0C\u5DF2\u622A\u65AD`);
    }
    if (scene.mesh !== void 0 && scene.mesh !== null) {
      warnings.push("scene.mesh\uFF08\u5916\u90E8 GLB\uFF09\u65E0\u6CD5\u5728 SceneSpec \u8868\u8FBE\uFF0C\u5DF2\u5FFD\u7565\uFF0C\u8BF7\u7531\u5BBF\u4E3B\u81EA\u884C\u52A0\u8F7D");
    }
    const nodes = source.map((object, i) => {
      const preset = GEOMETRY_ARGS[object.geometry];
      if (!preset) warnings.push(`objects[${i}].geometry "${String(object.geometry)}" \u672A\u77E5\uFF0C\u5DF2\u964D\u7EA7\u4E3A box`);
      const emissive = typeof object.emissive === "string" ? object.emissive : "#000000";
      return {
        name: `${String(object.geometry)}_${i}`,
        position: [...object.position],
        rotation: object.rotation.map((deg) => finiteOr(deg, 0) * DEG_TO_RAD),
        scale: [...object.scale],
        mesh: {
          geometry: {
            type: preset ? object.geometry : "box",
            args: [...preset != null ? preset : GEOMETRY_ARGS.box]
          },
          material: {
            color: object.color,
            metallic: finiteOr(object.metallic, 0),
            roughness: finiteOr(object.roughness, 0.8),
            emissive,
            emissiveIntensity: emissive.toUpperCase() === "#000000" ? 0 : 0.28
          }
        }
      };
    });
    const cd = Math.max(4, Math.min(18, finiteOr(scene.cameraDistance, 8)));
    const spec = {
      version: 1,
      name: scene.title,
      background: scene.background,
      fog: { color: scene.fog, near: Math.max(8, cd * 1.5), far: Math.max(24, cd * 4.3) },
      ambient: { color: "#ffffff", intensity: finiteOr(scene.ambient, 0.4) },
      lights: [{ type: "directional", color: "#ffe6cc", intensity: 1.1, position: [4, 7, 3] }],
      camera: {
        position: [cd * 0.45, cd * 0.42, cd * 0.72],
        target: [0, 1.2, 0],
        fov: 50
      },
      nodes
    };
    const validation = validateSceneSpec(spec);
    warnings.push(...validation.warnings);
    warnings.push(...validation.errors.map((error) => `\u5951\u7EA6\u6821\u9A8C\u5931\u8D25: ${error}`));
    return {
      spec,
      animations: source.map((object) => object.animation),
      warnings
    };
  }
  var RAD_TO_DEG = 180 / Math.PI;
  function toVec3(value, fallback) {
    if (Array.isArray(value)) {
      return [finiteOr(value[0], fallback), finiteOr(value[1], fallback), finiteOr(value[2], fallback)];
    }
    const scalar = finiteOr(value, fallback);
    return [scalar, scalar, scalar];
  }
  function projectSceneToMeshPool(scene, options = {}) {
    var _a3;
    const { spec, animations, warnings } = convertGeneratedScene(scene, options);
    const objects = ((_a3 = spec.nodes) != null ? _a3 : []).map((node, index) => {
      var _a4, _b, _c, _d, _e, _f;
      const material = (_a4 = node.mesh) == null ? void 0 : _a4.material;
      return {
        geometry: (_c = (_b = node.mesh) == null ? void 0 : _b.geometry.type) != null ? _c : "box",
        position: toVec3(node.position, 0),
        scale: toVec3(node.scale, 1),
        rotation: toVec3(node.rotation, 0).map(
          (rad) => Math.round(rad * RAD_TO_DEG * 100) / 100
        ),
        color: (_d = material == null ? void 0 : material.color) != null ? _d : "#FFFFFF",
        metallic: finiteOr(material == null ? void 0 : material.metallic, 0),
        roughness: finiteOr(material == null ? void 0 : material.roughness, 0.8),
        emissive: (_e = material == null ? void 0 : material.emissive) != null ? _e : "#000000",
        animation: (_f = animations[index]) != null ? _f : "static"
      };
    });
    return { objects, animations, warnings };
  }

  // packages/engine/src/control/OrbitControls.ts
  var OrbitControls = class {
    constructor(cameraNode, options = {}) {
      this.roll = 0;
      this._rollAxis = new Vec3(0, 0, 1);
      this._rollQuat = new Quat();
      this.minDistance = 0.5;
      this.maxDistance = 500;
      this.minPolar = 0.01;
      this.maxPolar = Math.PI - 0.01;
      this.rotateSpeed = 5e-3;
      this.zoomSpeed = 0.1;
      this.enableDamping = true;
      this.dampingFactor = 8;
      this.autoRotate = false;
      this.autoRotateSpeed = 0.4;
      this._cinematicMode = "static";
      this._cinematicSpeed = 1;
      this._cinematicTime = 0;
      this._cinematicBase = { azimuth: 0, polar: 0, distance: 0 };
      this.enabled = true;
      this._dragging = false;
      this._lastX = 0;
      this._lastY = 0;
      this._pinchDistance = 0;
      this._lookUp = new Vec3(0, 1, 0);
      var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m;
      this.cameraNode = cameraNode;
      this.target = options.target ? options.target.clone() : new Vec3(0, 0, 0);
      this.distance = (_a3 = options.distance) != null ? _a3 : 6;
      this.azimuth = (_b = options.azimuth) != null ? _b : Math.PI / 4;
      this.polar = (_c = options.polar) != null ? _c : Math.PI / 3;
      this.minDistance = (_d = options.minDistance) != null ? _d : this.minDistance;
      this.maxDistance = (_e = options.maxDistance) != null ? _e : this.maxDistance;
      this.minPolar = (_f = options.minPolar) != null ? _f : this.minPolar;
      this.maxPolar = (_g = options.maxPolar) != null ? _g : this.maxPolar;
      this.rotateSpeed = (_h = options.rotateSpeed) != null ? _h : this.rotateSpeed;
      this.zoomSpeed = (_i = options.zoomSpeed) != null ? _i : this.zoomSpeed;
      this.enableDamping = (_j = options.enableDamping) != null ? _j : this.enableDamping;
      this.dampingFactor = (_k = options.dampingFactor) != null ? _k : this.dampingFactor;
      this.autoRotate = (_l = options.autoRotate) != null ? _l : false;
      this.autoRotateSpeed = (_m = options.autoRotateSpeed) != null ? _m : this.autoRotateSpeed;
      this._targetAzimuth = this.azimuth;
      this._targetPolar = this.polar;
      this._targetDistance = this.distance;
      this.apply(true);
    }
    onPointerDown(x, y) {
      if (!this.enabled) return;
      if (this._cinematicMode !== "static") this.setCinematic("static");
      this._dragging = true;
      this._lastX = x;
      this._lastY = y;
    }
    onPointerMove(x, y) {
      if (!this.enabled || !this._dragging) return;
      const dx = x - this._lastX;
      const dy = y - this._lastY;
      this._lastX = x;
      this._lastY = y;
      this._targetAzimuth -= dx * this.rotateSpeed;
      this._targetPolar = MathUtils.clamp(
        this._targetPolar - dy * this.rotateSpeed,
        this.minPolar,
        this.maxPolar
      );
    }
    onPointerUp() {
      this._dragging = false;
    }
    onWheel(delta, deltaMode = 0) {
      if (!this.enabled) return;
      const pixels = deltaMode === 1 ? delta * 16 : deltaMode === 2 ? delta * 400 : delta;
      if (!Number.isFinite(pixels) || pixels === 0) return;
      const step = MathUtils.clamp(
        pixels * 2e-3 * (this.zoomSpeed / 0.1),
        -0.5,
        0.5
      );
      this._targetDistance = MathUtils.clamp(
        this._targetDistance * Math.exp(step),
        this.minDistance,
        this.maxDistance
      );
    }
    onWheelRotate(delta, deltaMode = 0, tilt = false) {
      if (!this.enabled) return;
      const pixels = deltaMode === 1 ? delta * 16 : deltaMode === 2 ? delta * 400 : delta;
      if (!Number.isFinite(pixels) || pixels === 0) return;
      const step = MathUtils.clamp(pixels * this.rotateSpeed * 0.6, -0.5, 0.5);
      if (tilt) {
        this._targetPolar = MathUtils.clamp(this._targetPolar - step, this.minPolar, this.maxPolar);
      } else {
        this._targetAzimuth -= step;
      }
    }
    setDistance(distance) {
      this._targetDistance = MathUtils.clamp(distance, this.minDistance, this.maxDistance);
      return this;
    }
    setOrientation(azimuth, polar) {
      this.azimuth = azimuth;
      this.polar = MathUtils.clamp(polar, this.minPolar, this.maxPolar);
      this._targetAzimuth = this.azimuth;
      this._targetPolar = this.polar;
      this.apply(false);
      return this;
    }
    setViewFrame(target, azimuth, polar, distance) {
      this.target.copy(target);
      this.azimuth = azimuth;
      this.polar = MathUtils.clamp(polar, this.minPolar, this.maxPolar);
      this.distance = MathUtils.clamp(distance, this.minDistance, this.maxDistance);
      this._targetAzimuth = this.azimuth;
      this._targetPolar = this.polar;
      this._targetDistance = this.distance;
      this.apply(false);
      return this;
    }
    setRoll(roll) {
      this.roll = MathUtils.clamp(roll, -Math.PI / 2, Math.PI / 2);
      this.apply(false);
      return this;
    }
    setCinematic(mode = "static", speed = 1) {
      this._cinematicMode = mode;
      this._cinematicSpeed = MathUtils.clamp(Number.isFinite(speed) ? speed : 1, 0.2, 2);
      this._cinematicTime = 0;
      this._cinematicBase = {
        azimuth: this._targetAzimuth,
        polar: this._targetPolar,
        distance: this._targetDistance
      };
      if (mode !== "static") this.autoRotate = false;
      return this;
    }
    get cinematicMode() {
      return this._cinematicMode;
    }
    onTouch(touches) {
      if (!this.enabled) return;
      if (touches.length === 1) {
        const t = touches[0];
        this.onPointerMove(t.x, t.y);
      } else if (touches.length === 2) {
        const dist = Math.hypot(
          touches[0].x - touches[1].x,
          touches[0].y - touches[1].y
        );
        if (this._pinchDistance > 0) {
          const ratio = this._pinchDistance / dist;
          this._targetDistance = MathUtils.clamp(
            this._targetDistance * ratio,
            this.minDistance,
            this.maxDistance
          );
        }
        this._pinchDistance = dist;
      }
    }
    onTouchStart(touches) {
      if (!this.enabled) return;
      if (touches.length === 1) {
        this._dragging = true;
        this._lastX = touches[0].x;
        this._lastY = touches[0].y;
      } else if (touches.length === 2) {
        this._pinchDistance = Math.hypot(
          touches[0].x - touches[1].x,
          touches[0].y - touches[1].y
        );
      }
    }
    onTouchEnd() {
      this._dragging = false;
      this._pinchDistance = 0;
    }
    update(deltaTime) {
      if (this.autoRotate && !this._dragging) {
        this._targetAzimuth -= this.autoRotateSpeed * deltaTime;
      }
      if (this._cinematicMode !== "static" && !this._dragging) {
        this._cinematicTime += deltaTime * this._cinematicSpeed;
        const t = this._cinematicTime;
        const base = this._cinematicBase;
        switch (this._cinematicMode) {
          case "orbit":
            this._targetAzimuth = base.azimuth - t * 0.45;
            break;
          case "dolly":
            this._targetDistance = MathUtils.clamp(
              base.distance * (1 + 0.16 * Math.sin(t * 0.55)),
              this.minDistance,
              this.maxDistance
            );
            break;
          case "crane":
            this._targetPolar = MathUtils.clamp(
              base.polar + 0.28 * Math.sin(t * 0.5),
              this.minPolar,
              this.maxPolar
            );
            break;
          case "sway":
            this._targetAzimuth = base.azimuth + 0.22 * Math.sin(t * 0.7);
            break;
        }
      }
      if (this.enableDamping) {
        const t = 1 - Math.exp(-this.dampingFactor * deltaTime);
        this.azimuth += (this._targetAzimuth - this.azimuth) * t;
        this.polar += (this._targetPolar - this.polar) * t;
        this.distance += (this._targetDistance - this.distance) * t;
      } else {
        this.azimuth = this._targetAzimuth;
        this.polar = this._targetPolar;
        this.distance = this._targetDistance;
      }
      this.apply(false);
    }
    apply(immediate) {
      if (immediate) {
        this.azimuth = this._targetAzimuth;
        this.polar = this._targetPolar;
        this.distance = this._targetDistance;
      }
      const sinPolar = Math.sin(this.polar);
      const x = this.target.x + this.distance * sinPolar * Math.sin(this.azimuth);
      const y = this.target.y + this.distance * Math.cos(this.polar);
      const z = this.target.z + this.distance * sinPolar * Math.cos(this.azimuth);
      this.cameraNode.transform.position.set(x, y, z);
      if (Math.abs(sinPolar) < 1e-3) {
        this._lookUp.set(0, 0, this.polar <= Math.PI / 2 ? -1 : 1);
      } else {
        this._lookUp.set(0, 1, 0);
      }
      this.cameraNode.transform.lookAt(this.target, this._lookUp);
      if (Math.abs(this.roll) > 1e-6) {
        this._rollQuat.setFromAxisAngle(this._rollAxis, this.roll);
        this.cameraNode.transform.rotation.multiply(this._rollQuat);
      }
      this.cameraNode.transform.markDirty();
    }
    setTarget(target) {
      this.target.copy(target);
      return this;
    }
    copyPoseFrom(other) {
      this.target.copy(other.target);
      this.distance = other.distance;
      this.azimuth = other.azimuth;
      this.polar = other.polar;
      this.roll = other.roll;
      this._targetDistance = other._targetDistance;
      this._targetAzimuth = other._targetAzimuth;
      this._targetPolar = other._targetPolar;
      this.apply(true);
      return this;
    }
    setView(view) {
      if (view === "perspective") {
        this.cameraNode.camera.setPerspective(this.cameraNode.camera.fov, this.cameraNode.camera.near, this.cameraNode.camera.far);
        this._targetPolar = Math.PI / 3.1;
        this._targetAzimuth = Math.PI / 5;
        this.apply(false);
        return this;
      }
      this.cameraNode.camera.setOrthographic(6.5, this.cameraNode.camera.near, this.cameraNode.camera.far);
      if (view === "top") {
        this._targetPolar = 1e-4;
        this._targetAzimuth = 0;
        this.apply(true);
      } else if (view === "front") {
        this._targetPolar = Math.PI / 2;
        this._targetAzimuth = 0;
        this.apply(true);
      } else if (view === "left") {
        this._targetPolar = Math.PI / 2;
        this._targetAzimuth = -Math.PI / 2;
        this.apply(true);
      } else {
        this._targetPolar = Math.PI / 2;
        this._targetAzimuth = Math.PI / 2;
        this.apply(true);
      }
      return this;
    }
  };

  // packages/engine/src/mesh/editMesh.ts
  var VERTEX_KEY_MUL = 268435456;
  function vertexPairKey(u, v) {
    return u < v ? u * VERTEX_KEY_MUL + v : v * VERTEX_KEY_MUL + u;
  }
  var EditMesh = class _EditMesh {
    constructor(positions, indices) {
      this.customNormals = /* @__PURE__ */ new Map();
      this.positions = positions;
      this.indices = indices;
      this.edgesByVertex = [];
      this.faces = new Array(indices.length / 3);
      for (let i = 0; i < this.faces.length; i++) {
        this.faces[i] = {
          dead: false,
          a: indices[i * 3],
          b: indices[i * 3 + 1],
          c: indices[i * 3 + 2]
        };
      }
      this.edges = [];
      this.rebuildTopology();
    }
    static fromGeometry(geometry) {
      const attr2 = geometry.data.attributes.position;
      const indices = geometry.data.indices;
      if (!attr2 || attr2.data.length < 9 || !indices || indices.length < 3) {
        throw new Error("\u7F51\u683C\u5FC5\u987B\u5305\u542B position \u5C5E\u6027\u4E0E\u4E09\u89D2\u5F62\u7D22\u5F15");
      }
      const positions = attr2.data.slice(0, attr2.data.length);
      const editIndices = new Uint32Array(indices.length);
      for (let i = 0; i < indices.length; i++) {
        editIndices[i] = indices[i];
      }
      return new _EditMesh(positions, editIndices);
    }
    get vertexCount() {
      return this.positions.length / 3;
    }
    get triangleCount() {
      return this.faces.reduce((acc, f) => f.dead ? acc : acc + 1, 0);
    }
    rebuildTopology() {
      var _a3, _b;
      const edgeMap = /* @__PURE__ */ new Map();
      this.edges = [];
      this.edgesByVertex = new Array(this.vertexCount);
      for (let fi = 0; fi < this.faces.length; fi++) {
        const f = this.faces[fi];
        if (f.dead) continue;
        const trips = [[f.a, f.b], [f.b, f.c], [f.c, f.a]];
        for (const [u, v] of trips) {
          const k = vertexPairKey(u, v);
          let edge = edgeMap.get(k);
          if (!edge) {
            edge = { a: u, b: v, faces: [] };
            edgeMap.set(k, edge);
            this.edges.push(edge);
          }
          edge.faces.push(fi);
        }
      }
      for (let v = 0; v < this.edges.length; v++) {
        const edge = this.edges[v];
        ((_a3 = this.edgesByVertex[edge.a]) != null ? _a3 : this.edgesByVertex[edge.a] = []).push(v);
        ((_b = this.edgesByVertex[edge.b]) != null ? _b : this.edgesByVertex[edge.b] = []).push(v);
      }
      for (let fi = 0; fi < this.faces.length; fi++) {
        const f = this.faces[fi];
        if (f.dead) continue;
        this.indices[fi * 3] = f.a;
        this.indices[fi * 3 + 1] = f.b;
        this.indices[fi * 3 + 2] = f.c;
      }
    }
    buildRenderIndices() {
      let alive = 0;
      for (const f of this.faces) if (!f.dead) alive++;
      const out = new Uint32Array(alive * 3);
      let k = 0;
      for (const f of this.faces) {
        if (f.dead) continue;
        out[k++] = f.a;
        out[k++] = f.b;
        out[k++] = f.c;
      }
      return out;
    }
    snapshot() {
      return {
        positions: this.positions.slice(0, this.positions.length),
        indices: this.indices.slice(0, this.indices.length)
      };
    }
    restore(snapshot) {
      this.positions = snapshot.positions.slice(0, snapshot.positions.length);
      this.indices = snapshot.indices.slice(0, snapshot.indices.length);
      const faceCount = this.indices.length / 3;
      this.faces.length = faceCount;
      for (let fi = 0; fi < faceCount; fi++) {
        const f = this.faces[fi];
        f.dead = false;
        f.a = this.indices[fi * 3];
        f.b = this.indices[fi * 3 + 1];
        f.c = this.indices[fi * 3 + 2];
      }
      this.rebuildTopology();
    }
    position(index, out = new Vec3()) {
      return out.set(
        this.positions[index * 3],
        this.positions[index * 3 + 1],
        this.positions[index * 3 + 2]
      );
    }
    setPosition(index, value) {
      this.positions[index * 3] = value.x;
      this.positions[index * 3 + 1] = value.y;
      this.positions[index * 3 + 2] = value.z;
    }
    growPositions(extra) {
      if (extra <= 0) return this.positions;
      const newV = this.vertexCount + extra;
      const next = new Float32Array(newV * 3);
      next.set(this.positions);
      this.positions = next;
      return next;
    }
    appendFace(v0, v1, v2) {
      this.faces.push({ dead: false, a: v0, b: v1, c: v2 });
      const fi = this.faces.length - 1;
      this.indices[fi * 3] = v0;
      this.indices[fi * 3 + 1] = v1;
      this.indices[fi * 3 + 2] = v2;
      return fi;
    }
  };
  function selectCoplanarFaces(mesh, seedTriangleId, angleEps = 1e-4) {
    var _a3, _b;
    const seed = mesh.faces[seedTriangleId];
    if (!seed || seed.dead) return [];
    const group = /* @__PURE__ */ new Set([seedTriangleId]);
    const normals = /* @__PURE__ */ new Map();
    const normalOf = (fi) => {
      let n = normals.get(fi);
      if (!n) {
        const f = mesh.faces[fi];
        n = mesh.position(f.b).clone().sub(mesh.position(f.a)).cross(mesh.position(f.c).clone().sub(mesh.position(f.a))).normalize();
        normals.set(fi, n);
      }
      return n;
    };
    const fans = new Array(mesh.vertexCount);
    for (let fi = 0; fi < mesh.faces.length; fi++) {
      if (mesh.faces[fi].dead) continue;
      for (const v of [mesh.faces[fi].a, mesh.faces[fi].b, mesh.faces[fi].c]) {
        ((_a3 = fans[v]) != null ? _a3 : fans[v] = []).push(fi);
      }
    }
    const pending = [seedTriangleId];
    const seedNormal = normalOf(seedTriangleId);
    while (pending.length) {
      const fi = pending.pop();
      for (const v of [mesh.faces[fi].a, mesh.faces[fi].b, mesh.faces[fi].c]) {
        const neighbours = (_b = fans[v]) != null ? _b : [];
        for (const other of neighbours) {
          if (group.has(other)) continue;
          const n = normalOf(other);
          if (n.dot(seedNormal) < 1 - angleEps) continue;
          group.add(other);
          pending.push(other);
        }
      }
    }
    return [...group];
  }
  function extrudeFaces(mesh, triangleIds) {
    var _a3, _b, _c, _d, _e;
    const alive = [...triangleIds].filter((fi) => {
      var _a4;
      return !((_a4 = mesh.faces[fi]) == null ? void 0 : _a4.dead);
    });
    if (!alive.length) return null;
    const aliveSet = new Set(alive);
    const vertexList = [];
    const seen = /* @__PURE__ */ new Set();
    for (const fi of alive) {
      const f = mesh.faces[fi];
      for (const v of [f.a, f.b, f.c]) {
        if (seen.has(v)) continue;
        seen.add(v);
        vertexList.push(v);
      }
    }
    const clonedVertices = [];
    {
      const base = mesh.vertexCount;
      mesh.growPositions(vertexList.length);
      for (let k = 0; k < vertexList.length; k++) {
        const c = base + k;
        clonedVertices.push(c);
        mesh.positions[c * 3] = mesh.positions[vertexList[k] * 3];
        mesh.positions[c * 3 + 1] = mesh.positions[vertexList[k] * 3 + 1];
        mesh.positions[c * 3 + 2] = mesh.positions[vertexList[k] * 3 + 2];
      }
    }
    const mapOldToClone = /* @__PURE__ */ new Map();
    for (let k = 0; k < vertexList.length; k++) mapOldToClone.set(vertexList[k], clonedVertices[k]);
    const boundaryPairs = [];
    for (const edge of mesh.edges) {
      const f0In = edge.faces.some((fi) => aliveSet.has(fi) && !mesh.faces[fi].dead);
      if (edge.faces.length === 1) {
        const fi = edge.faces[0];
        const f = mesh.faces[fi];
        const pair = orientedTriplet(f, edge);
        if (pair) boundaryPairs.push(pair);
      } else if (edge.faces.length === 2) {
        const oneIn = edge.faces.filter((fib) => aliveSet.has(fib) && !mesh.faces[fib].dead).length;
        if (oneIn === 1) {
          const fi = edge.faces.find((fib) => aliveSet.has(fib) && !mesh.faces[fib].dead);
          const f = mesh.faces[fi];
          const pair = orientedTriplet(f, edge);
          if (pair) boundaryPairs.push(pair);
        }
      } else {
        void f0In;
      }
    }
    for (const fi of alive) {
      const f = mesh.faces[fi];
      f.a = (_a3 = mapOldToClone.get(f.a)) != null ? _a3 : f.a;
      f.b = (_b = mapOldToClone.get(f.b)) != null ? _b : f.b;
      f.c = (_c = mapOldToClone.get(f.c)) != null ? _c : f.c;
    }
    const sideFaceIds = [];
    for (const [u, v] of boundaryPairs) {
      const cu = (_d = mapOldToClone.get(u)) != null ? _d : u;
      const cv = (_e = mapOldToClone.get(v)) != null ? _e : v;
      sideFaceIds.push(mesh.appendFace(u, v, cv));
      sideFaceIds.push(mesh.appendFace(u, cv, cu));
    }
    mesh.rebuildTopology();
    return { clonedVertices, sideFaceIds };
  }
  function orientedTriplet(f, edge) {
    const trips = [[f.a, f.b], [f.b, f.c], [f.c, f.a]];
    for (const [u, v] of trips) {
      if (u === edge.a && v === edge.b || u === edge.b && v === edge.a) return [u, v];
    }
    return null;
  }
  function subdivideFaces(mesh, triangleIds) {
    const alive = [...triangleIds].filter((fi) => {
      var _a3;
      return !((_a3 = mesh.faces[fi]) == null ? void 0 : _a3.dead);
    });
    if (!alive.length) return;
    const triangles = alive.map((fi) => {
      const f = mesh.faces[fi];
      return [f.a, f.b, f.c];
    });
    const edgeList = [];
    const edgeSeen = /* @__PURE__ */ new Set();
    for (const [a, b, c] of triangles) {
      for (const [u, v] of [[a, b], [b, c], [c, a]]) {
        const k = vertexPairKey(u, v);
        if (edgeSeen.has(k)) continue;
        edgeSeen.add(k);
        edgeList.push([u, v]);
      }
    }
    const base = mesh.vertexCount;
    mesh.growPositions(edgeList.length);
    edgeList.forEach(([u, v], k) => {
      const mid = base + k;
      mesh.positions[mid * 3] = (mesh.positions[u * 3] + mesh.positions[v * 3]) / 2;
      mesh.positions[mid * 3 + 1] = (mesh.positions[u * 3 + 1] + mesh.positions[v * 3 + 1]) / 2;
      mesh.positions[mid * 3 + 2] = (mesh.positions[u * 3 + 2] + mesh.positions[v * 3 + 2]) / 2;
    });
    const midOf = /* @__PURE__ */ new Map();
    edgeList.forEach(([u, v], k) => {
      midOf.set(vertexPairKey(u, v), base + k);
    });
    const midpointOf = (u, v) => midOf.get(vertexPairKey(u, v));
    alive.forEach((fi, index) => {
      const [a, b, c] = triangles[index];
      const ab = midpointOf(a, b);
      const bc = midpointOf(b, c);
      const ca = midpointOf(c, a);
      const f = mesh.faces[fi];
      f.a = ab;
      f.b = bc;
      f.c = ca;
      mesh.appendFace(a, ab, ca);
      mesh.appendFace(ab, b, bc);
      mesh.appendFace(ca, bc, c);
    });
    mesh.rebuildTopology();
  }
  function deleteFacesMesh(mesh, triangleIds) {
    for (const fi of triangleIds) {
      const f = mesh.faces[fi];
      if (f) f.dead = true;
    }
    mesh.rebuildTopology();
  }
  function applyTransformToVertices(mesh, vertexIds, matrix) {
    for (const v of vertexIds) {
      mesh.setPosition(v, matrix.transformPoint(mesh.position(v)));
    }
  }
  function weldVertices(mesh, eps, onlyIds) {
    const inv = eps > 0 ? 1 / eps : 1e9;
    const bucket = /* @__PURE__ */ new Map();
    const remap = /* @__PURE__ */ new Map();
    const quant = (x) => Math.round(x * inv);
    for (let v = mesh.vertexCount - 1; v >= 0; v--) {
      if (onlyIds && !onlyIds.has(v)) continue;
      const x = mesh.positions[v * 3];
      const y = mesh.positions[v * 3 + 1];
      const z = mesh.positions[v * 3 + 2];
      const k = `${quant(x)},${quant(y)},${quant(z)}`;
      const existing = bucket.get(k);
      if (existing === void 0) {
        bucket.set(k, v);
      } else {
        remap.set(v, existing);
      }
    }
    const merged = remap.size;
    if (merged === 0) return 0;
    for (const f of mesh.faces) {
      if (f.dead) continue;
      if (remap.has(f.a)) f.a = remap.get(f.a);
      if (remap.has(f.b)) f.b = remap.get(f.b);
      if (remap.has(f.c)) f.c = remap.get(f.c);
    }
    mesh.rebuildTopology();
    return merged;
  }
  function recomputeNormals(mesh) {
    const normals = new Float32Array(mesh.positions.length);
    const accumulate = (ia, ib, ic) => {
      const ax = mesh.positions[ia * 3], ay = mesh.positions[ia * 3 + 1], az = mesh.positions[ia * 3 + 2];
      const bx = mesh.positions[ib * 3], by = mesh.positions[ib * 3 + 1], bz = mesh.positions[ib * 3 + 2];
      const cx = mesh.positions[ic * 3], cy = mesh.positions[ic * 3 + 1], cz = mesh.positions[ic * 3 + 2];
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
    for (const f of mesh.faces) {
      if (f.dead) continue;
      accumulate(f.a, f.b, f.c);
    }
    for (let i = 0; i < normals.length; i += 3) {
      const v = i / 3;
      const custom = mesh.customNormals.get(v);
      if (custom) {
        const len2 = Math.hypot(custom.x, custom.y, custom.z) || 1;
        normals[i] = custom.x / len2;
        normals[i + 1] = custom.y / len2;
        normals[i + 2] = custom.z / len2;
        continue;
      }
      const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    }
    return normals;
  }
  function deleteVerticesMesh(mesh, vertexIds) {
    let removed = 0;
    for (let fi = 0; fi < mesh.faces.length; fi++) {
      const f = mesh.faces[fi];
      if (f.dead) continue;
      if (vertexIds.has(f.a) || vertexIds.has(f.b) || vertexIds.has(f.c)) {
        f.dead = true;
        removed++;
        for (const v of [f.a, f.b, f.c]) mesh.customNormals.delete(v);
      }
    }
    mesh.rebuildTopology();
    return removed;
  }
  function rotateNormals(mesh, vertexIds, axis, angle, center) {
    const q = new Quat().setFromAxisAngle(axis, angle);
    for (const v of vertexIds) {
      const n = mesh.customNormals.get(v);
      if (!n) continue;
      if (center) {
        const rel = n.clone().sub(center).applyQuat(q).add(center);
        n.copy(rel);
      } else {
        n.applyQuat(q);
      }
    }
  }

  // examples/web/src/gltfLoader.ts
  var textureSourceDataMap = /* @__PURE__ */ new WeakMap();
  function textureSourceData(texture) {
    return textureSourceDataMap.get(texture);
  }
  var COMPONENT_TYPES = {
    5120: { size: 1, ctor: Int8Array },
    5121: { size: 1, ctor: Uint8Array },
    5122: { size: 2, ctor: Int16Array },
    5123: { size: 2, ctor: Uint16Array },
    5125: { size: 4, ctor: Uint32Array },
    5126: { size: 4, ctor: Float32Array }
  };
  var TYPE_COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  var UNSUPPORTED_EXTENSIONS = /* @__PURE__ */ new Set([
    "KHR_draco_mesh_compression",
    "EXT_meshopt_compression",
    "KHR_mesh_quantization"
  ]);
  function decodeDataUri(uri) {
    const comma = uri.indexOf(",");
    const metadata = uri.slice(0, comma);
    const body = uri.slice(comma + 1);
    const binary2 = /;base64/i.test(metadata);
    if (!binary2) return new TextEncoder().encode(decodeURIComponent(body)).buffer;
    const decoded = atob(body);
    const bytes = new Uint8Array(decoded.length);
    for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
    return bytes.buffer;
  }
  async function fetchBuffer(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`\u8D44\u6E90\u4E0B\u8F7D\u5931\u8D25 HTTP ${response.status}: ${url}`);
    return response.arrayBuffer();
  }
  function parseGlb(buffer) {
    const view = new DataView(buffer);
    if (buffer.byteLength < 20 || view.getUint32(0, true) !== 1179937895) {
      throw new Error("\u4E0D\u662F\u6709\u6548\u7684 GLB \u6587\u4EF6");
    }
    if (view.getUint32(4, true) !== 2) throw new Error("\u4EC5\u652F\u6301 glTF 2.0 / GLB 2.0");
    if (view.getUint32(8, true) !== buffer.byteLength) throw new Error("GLB \u6587\u4EF6\u957F\u5EA6\u4E0E\u5934\u90E8\u8BB0\u5F55\u4E0D\u4E00\u81F4");
    let json;
    let binary2;
    let offset = 12;
    while (offset + 8 <= buffer.byteLength) {
      const length = view.getUint32(offset, true);
      const type = view.getUint32(offset + 4, true);
      const start = offset + 8;
      if (start + length > buffer.byteLength) throw new Error("GLB \u6570\u636E\u5757\u8D8A\u754C");
      if (type === 1313821514) {
        json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, start, length)).replace(/\0+$/, ""));
      } else if (type === 5130562) {
        binary2 = buffer.slice(start, start + length);
      }
      offset = start + length;
    }
    if (!json) throw new Error("GLB \u7F3A\u5C11 JSON \u6570\u636E\u5757");
    return { json, binary: binary2 };
  }
  async function readGltf(source) {
    var _a3, _b, _c, _d, _e, _f;
    if (source instanceof ArrayBuffer) {
      const parsed = parseGlb(source);
      return { ...parsed, baseUrl: "" };
    }
    const absoluteUrl = new URL(source, (_b = (_a3 = globalThis.location) == null ? void 0 : _a3.href) != null ? _b : "http://localhost/").href;
    const response = await fetch(absoluteUrl);
    if (!response.ok) throw new Error(`\u6A21\u578B\u4E0B\u8F7D\u5931\u8D25 HTTP ${response.status}`);
    const isGlb = absoluteUrl.split("?")[0].toLowerCase().endsWith(".glb");
    if (isGlb) return { ...parseGlb(await response.arrayBuffer()), baseUrl: new URL(".", absoluteUrl).href };
    const json = await response.json();
    const baseUrl = new URL(".", absoluteUrl).href;
    if (((_d = (_c = json.buffers) == null ? void 0 : _c.length) != null ? _d : 0) > 1) throw new Error("\u6682\u4E0D\u652F\u6301\u591A\u4E2A\u5916\u7F6E .bin \u7F13\u51B2\uFF0C\u8BF7\u5408\u5E76\u540E\u5BFC\u51FA");
    const uri = (_f = (_e = json.buffers) == null ? void 0 : _e[0]) == null ? void 0 : _f.uri;
    const binary2 = uri ? uri.startsWith("data:") ? decodeDataUri(uri) : await fetchBuffer(new URL(uri, baseUrl).href) : void 0;
    return { json, binary: binary2, baseUrl };
  }
  function checkExtensions(json, warnings) {
    var _a3, _b, _c;
    for (const extension of (_a3 = json.extensionsRequired) != null ? _a3 : []) {
      if (UNSUPPORTED_EXTENSIONS.has(extension)) {
        throw new Error(`\u6A21\u578B\u4F7F\u7528\u4E86\u5F53\u524D\u5C1A\u4E0D\u652F\u6301\u7684\u5FC5\u9700\u6269\u5C55 ${extension}\uFF0C\u8BF7\u5148\u5728\u5EFA\u6A21\u5DE5\u5177\u4E2D\u89E3\u538B/\u5BFC\u51FA\u4E3A\u666E\u901A glTF`);
      }
    }
    if ((_b = json.animations) == null ? void 0 : _b.length) warnings.push("\u68C0\u6D4B\u5230\u52A8\u753B\uFF1A\u5F53\u524D\u52A0\u8F7D\u9759\u6001\u6A21\u578B\uFF0C\u4E0D\u81EA\u52A8\u64AD\u653E");
    else if ((_c = json.nodes) == null ? void 0 : _c.some((node) => node.skin !== void 0)) warnings.push("\u68C0\u6D4B\u5230\u8499\u76AE\uFF1A\u5DF2\u542F\u7528\u5173\u8282\u8C03\u6574\u6A21\u5F0F\uFF0C\u9AA8\u9ABC\u6309\u7ED1\u5B9A\u59FF\u6001\u8F7D\u5165");
  }
  async function decodeImage(blob) {
    if (typeof createImageBitmap === "function") return createImageBitmap(blob);
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("\u6A21\u578B\u8D34\u56FE\u89E3\u7801\u5931\u8D25"));
      };
      image.src = url;
    });
  }
  async function loadImage(image, json, binary2, baseUrl) {
    var _a3, _b, _c, _d;
    if (image.bufferView !== void 0) {
      const bufferView = (_a3 = json.bufferViews) == null ? void 0 : _a3[image.bufferView];
      if (!bufferView || bufferView.buffer !== 0 || !binary2) throw new Error("\u5185\u5D4C\u8D34\u56FE\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u4E8C\u8FDB\u5236\u7F13\u51B2");
      const start = (_b = bufferView.byteOffset) != null ? _b : 0;
      return new Blob([binary2.slice(start, start + bufferView.byteLength)], { type: (_c = image.mimeType) != null ? _c : "application/octet-stream" });
    }
    if (!image.uri) throw new Error("\u8D34\u56FE\u7F3A\u5C11 uri \u6216 bufferView");
    if (image.uri.startsWith("data:")) {
      return new Blob([decodeDataUri(image.uri)], { type: (_d = image.mimeType) != null ? _d : "application/octet-stream" });
    }
    const response = await fetch(new URL(image.uri, baseUrl || void 0).href);
    if (!response.ok) throw new Error(`\u8D34\u56FE\u4E0B\u8F7D\u5931\u8D25 HTTP ${response.status}: ${image.uri}`);
    return response.blob();
  }
  function textureTransform(info) {
    var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const transform = (_a3 = info == null ? void 0 : info.extensions) == null ? void 0 : _a3.KHR_texture_transform;
    if (!transform) return void 0;
    return [
      (_c = (_b = transform.scale) == null ? void 0 : _b[0]) != null ? _c : 1,
      (_e = (_d = transform.scale) == null ? void 0 : _d[1]) != null ? _e : 1,
      (_g = (_f = transform.offset) == null ? void 0 : _f[0]) != null ? _g : 0,
      (_i = (_h = transform.offset) == null ? void 0 : _h[1]) != null ? _i : 0,
      ((_j = transform.rotation) != null ? _j : 0) * Math.PI / 180
    ];
  }
  async function buildMaterials(json, binary2, baseUrl, renderer, warnings) {
    var _a3, _b;
    const textures = [];
    const texturePromises = ((_a3 = json.textures) != null ? _a3 : []).map(async (texture, index) => {
      var _a4, _b2, _c;
      const imageIndex = texture.source;
      if (imageIndex === void 0 || !((_a4 = json.images) == null ? void 0 : _a4[imageIndex])) throw new Error(`textures[${index}] \u7F3A\u5C11\u56FE\u50CF\u6E90`);
      const blob = await loadImage(json.images[imageIndex], json, binary2, baseUrl);
      const source = await decodeImage(blob);
      const sampler = (_c = json.samplers) == null ? void 0 : _c[(_b2 = texture.sampler) != null ? _b2 : -1];
      const wrap = (value) => value === 33648 ? "mirror" : value === 33071 ? "clamp" : "repeat";
      const result = renderer.createTexture().fromImage(source, {
        flipY: false,
        wrap: wrap(sampler == null ? void 0 : sampler.wrapS),
        filter: (sampler == null ? void 0 : sampler.minFilter) === 9728 || (sampler == null ? void 0 : sampler.magFilter) === 9728 ? "nearest" : "mipmap",
        srgb: true,
        generateMipmaps: true
      });
      textures.push(result);
      textureSourceDataMap.set(result, {
        bytes: await blob.arrayBuffer(),
        mimeType: blob.type && blob.type.includes("jpeg") ? "image/jpeg" : "image/png"
      });
      if (source instanceof ImageBitmap) source.close();
      return result;
    });
    const loadedTextures = await Promise.all(texturePromises);
    const materials = ((_b = json.materials) != null ? _b : []).map((source, index) => {
      var _a4, _b2, _c, _d, _e, _f, _g, _h, _i;
      const pbr = (_a4 = source.pbrMetallicRoughness) != null ? _a4 : {};
      const factor = (_b2 = pbr.baseColorFactor) != null ? _b2 : [1, 1, 1, 1];
      const material = new Material({
        name: (_c = source.name) != null ? _c : `glTF_Material_${index}`,
        baseColor: new Color(factor[0], factor[1], factor[2]),
        metallic: (_d = pbr.metallicFactor) != null ? _d : 1,
        roughness: (_e = pbr.roughnessFactor) != null ? _e : 1,
        opacity: (_f = factor[3]) != null ? _f : 1,
        alphaMode: source.alphaMode === "MASK" ? "mask" : source.alphaMode === "BLEND" || ((_g = factor[3]) != null ? _g : 1) < 1 ? "blend" : "opaque",
        alphaCutoff: (_h = source.alphaCutoff) != null ? _h : 0.5,
        side: source.doubleSided ? "double" : "front",
        emissive: source.emissiveFactor ? new Color(source.emissiveFactor[0], source.emissiveFactor[1], source.emissiveFactor[2]) : Color.black(),
        baseColorTexture: pbr.baseColorTexture ? loadedTextures[pbr.baseColorTexture.index] : void 0,
        normalTexture: source.normalTexture ? loadedTextures[source.normalTexture.index] : void 0,
        metallicRoughnessTexture: pbr.metallicRoughnessTexture ? loadedTextures[pbr.metallicRoughnessTexture.index] : void 0,
        emissiveTexture: source.emissiveTexture ? loadedTextures[source.emissiveTexture.index] : void 0,
        baseColorTextureTransform: textureTransform(pbr.baseColorTexture)
      });
      if (((_i = source.normalTexture) == null ? void 0 : _i.scale) !== void 0) {
        warnings.push(`\u6750\u8D28 ${material.name} \u7684\u6CD5\u7EBF\u5F3A\u5EA6\u6682\u6309 1.0 \u6E32\u67D3`);
      }
      return material;
    });
    if (materials.length === 0) {
      materials.push(new Material({ name: "glTF_DefaultMaterial", metallic: 0, roughness: 0.8 }));
    }
    return { materials, textures };
  }
  function accessorData(accessor, json, binary2) {
    var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const components = TYPE_COMPONENTS[accessor.type];
    const component = COMPONENT_TYPES[accessor.componentType];
    if (!components || !component) throw new Error(`\u4E0D\u652F\u6301\u7684 accessor \u7C7B\u578B ${accessor.type}/${accessor.componentType}`);
    const result = new Float32Array(accessor.count * components);
    if (accessor.bufferView !== void 0) {
      const bufferView = (_a3 = json.bufferViews) == null ? void 0 : _a3[accessor.bufferView];
      if (!bufferView || bufferView.buffer !== 0 || !binary2) throw new Error("accessor \u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u7F13\u51B2");
      const dataView = new DataView(binary2);
      const start = ((_b = bufferView.byteOffset) != null ? _b : 0) + ((_c = accessor.byteOffset) != null ? _c : 0);
      const stride = (_d = bufferView.byteStride) != null ? _d : component.size * components;
      const read = (offset) => {
        switch (accessor.componentType) {
          case 5120:
            return dataView.getInt8(offset);
          case 5121:
            return dataView.getUint8(offset);
          case 5122:
            return dataView.getInt16(offset, true);
          case 5123:
            return dataView.getUint16(offset, true);
          case 5125:
            return dataView.getUint32(offset, true);
          default:
            return dataView.getFloat32(offset, true);
        }
      };
      const divisor = accessor.normalized ? accessor.componentType === 5120 ? 127 : accessor.componentType === 5121 ? 255 : accessor.componentType === 5122 ? 32767 : 65535 : 1;
      for (let vertex2 = 0; vertex2 < accessor.count; vertex2++) {
        for (let c = 0; c < components; c++) {
          result[vertex2 * components + c] = read(start + vertex2 * stride + c * component.size) / divisor;
        }
      }
    }
    if (accessor.sparse) {
      const sparse = accessor.sparse;
      const indexType = COMPONENT_TYPES[sparse.indices.componentType];
      const indexView = (_e = json.bufferViews) == null ? void 0 : _e[sparse.indices.bufferView];
      const valueView = (_f = json.bufferViews) == null ? void 0 : _f[sparse.values.bufferView];
      if (!indexType || !indexView || !valueView || !binary2) throw new Error("\u7A00\u758F accessor \u6570\u636E\u4E0D\u5B8C\u6574");
      const indices = new indexType.ctor(binary2, ((_g = indexView.byteOffset) != null ? _g : 0) + ((_h = sparse.indices.byteOffset) != null ? _h : 0), sparse.count);
      const values = new component.ctor(binary2, ((_i = valueView.byteOffset) != null ? _i : 0) + ((_j = sparse.values.byteOffset) != null ? _j : 0), sparse.count * components);
      for (let i = 0; i < sparse.count; i++) {
        for (let c = 0; c < components; c++) result[indices[i] * components + c] = values[i * components + c];
      }
    }
    return result;
  }
  function primitiveIndices(values, mode) {
    if (mode === 4) {
      let max2 = 0;
      for (const value of values) max2 = Math.max(max2, value);
      const ctor2 = max2 <= 65535 ? Uint16Array : Uint32Array;
      return new ctor2(values);
    }
    const triangles = [];
    const emit2 = (a, b, c) => {
      if (a !== b && b !== c && a !== c) triangles.push(a, b, c);
    };
    if (mode === 5) {
      for (let i = 2; i < values.length; i++) {
        if (i % 2 === 0) emit2(values[i - 2], values[i - 1], values[i]);
        else emit2(values[i - 1], values[i - 2], values[i]);
      }
    } else if (mode === 6) {
      for (let i = 2; i < values.length; i++) emit2(values[0], values[i - 1], values[i]);
    } else {
      throw new Error(`\u6682\u4E0D\u652F\u6301\u56FE\u5143\u6A21\u5F0F ${mode}\uFF0C\u4EC5\u652F\u6301 triangles/strip/fan`);
    }
    let max = 0;
    for (const value of triangles) max = Math.max(max, value);
    const ctor = max <= 65535 ? Uint16Array : Uint32Array;
    return new ctor(triangles);
  }
  function computeNormals(positions, indices) {
    const normals = new Float32Array(positions.length);
    const add2 = (ia, ib, ic) => {
      const ax = positions[ia * 3], ay = positions[ia * 3 + 1], az = positions[ia * 3 + 2];
      const bx = positions[ib * 3], by = positions[ib * 3 + 1], bz = positions[ib * 3 + 2];
      const cx = positions[ic * 3], cy = positions[ic * 3 + 1], cz = positions[ic * 3 + 2];
      const abx = bx - ax, aby = by - ay, abz = bz - az;
      const acx = cx - ax, acy = cy - ay, acz = cz - az;
      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;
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
      for (let i = 0; i < indices.length; i += 3) add2(indices[i], indices[i + 1], indices[i + 2]);
    } else {
      for (let i = 0; i < positions.length / 3; i += 3) add2(i, i + 1, i + 2);
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= length;
      normals[i + 1] /= length;
      normals[i + 2] /= length;
    }
    return normals;
  }
  function computeTangents(positions, normals, uvs, indices) {
    const tangents = new Float32Array(positions.length / 3 * 4);
    const accumulate = (ia, ib, ic) => {
      const p0 = [positions[ia * 3], positions[ia * 3 + 1], positions[ia * 3 + 2]];
      const p1 = [positions[ib * 3], positions[ib * 3 + 1], positions[ib * 3 + 2]];
      const p2 = [positions[ic * 3], positions[ic * 3 + 1], positions[ic * 3 + 2]];
      const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
      const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
      const s1 = uvs[ib * 2 + 1] - uvs[ic * 2 + 1];
      const s2 = uvs[ic * 2 + 1] - uvs[ia * 2 + 1];
      const t1 = uvs[ic * 2] - uvs[ib * 2];
      const t2 = uvs[ia * 2] - uvs[ib * 2];
      const det = s1 * t2 - t1 * s2;
      if (Math.abs(det) < 1e-8) return;
      const r = 1 / det;
      const tx = (e1[0] * s2 + e2[0] * s1) * r;
      const ty = (e1[1] * s2 + e2[1] * s1) * r;
      const tz = (e1[2] * s2 + e2[2] * s1) * r;
      const bx = (e1[0] * t2 + e2[0] * t1) * r;
      const by = (e1[1] * t2 + e2[1] * t1) * r;
      const bz = (e1[2] * t2 + e2[2] * t1) * r;
      for (const index of [ia, ib, ic]) {
        tangents[index * 4] += tx;
        tangents[index * 4 + 1] += ty;
        tangents[index * 4 + 2] += tz;
        const nx = normals[index * 3], ny = normals[index * 3 + 1], nz = normals[index * 3 + 2];
        const handedness = nx * (ty * bz - tz * by) + ny * (tz * bx - tx * bz) + nz * (tx * by - ty * bx);
        tangents[index * 4 + 3] += handedness < 0 ? -1 : 1;
      }
    };
    if (indices) {
      for (let i = 0; i < indices.length; i += 3) accumulate(indices[i], indices[i + 1], indices[i + 2]);
    } else {
      for (let i = 0; i < positions.length / 3; i += 3) accumulate(i, i + 1, i + 2);
    }
    for (let i = 0; i < positions.length / 3; i++) {
      const nx = normals[i * 3], ny = normals[i * 3 + 1], nz = normals[i * 3 + 2];
      let tx = tangents[i * 4], ty = tangents[i * 4 + 1], tz = tangents[i * 4 + 2];
      const dot2 = tx * nx + ty * ny + tz * nz;
      tx -= nx * dot2;
      ty -= ny * dot2;
      tz -= nz * dot2;
      const length = Math.hypot(tx, ty, tz);
      if (length < 1e-8) {
        tx = 1;
        ty = 0;
        tz = 0;
      } else {
        tx /= length;
        ty /= length;
        tz /= length;
      }
      tangents[i * 4] = tx;
      tangents[i * 4 + 1] = ty;
      tangents[i * 4 + 2] = tz;
      tangents[i * 4 + 3] = tangents[i * 4 + 3] < 0 ? -1 : 1;
    }
    return tangents;
  }
  function buildGeometry(primitive, meshIndex, primitiveIndex, json, binary2) {
    var _a3, _b;
    const positionIndex = primitive.attributes.POSITION;
    if (positionIndex === void 0) throw new Error(`meshes[${meshIndex}].primitives[${primitiveIndex}] \u7F3A\u5C11 POSITION`);
    const positions = accessorData(json.accessors[positionIndex], json, binary2);
    const normalIndex = primitive.attributes.NORMAL;
    const mode = (_a3 = primitive.mode) != null ? _a3 : 4;
    const indices = primitive.indices !== void 0 ? primitiveIndices(accessorData(json.accessors[primitive.indices], json, binary2), mode) : mode === 4 ? void 0 : primitiveIndices(
      Float32Array.from({ length: positions.length / 3 }, (_, index) => index),
      mode
    );
    const normals = normalIndex !== void 0 ? accessorData(json.accessors[normalIndex], json, binary2) : computeNormals(positions, indices);
    const attributes = {
      position: { size: 3, data: positions },
      normal: { size: 3, data: normals }
    };
    const uvIndex = primitive.attributes.TEXCOORD_0;
    const uvs = uvIndex !== void 0 ? accessorData(json.accessors[uvIndex], json, binary2) : new Float32Array(positions.length / 3 * 2);
    attributes.uv = { size: 2, data: uvs };
    const tangentIndex = primitive.attributes.TANGENT;
    attributes.tangent = {
      size: 4,
      data: tangentIndex !== void 0 ? accessorData(json.accessors[tangentIndex], json, binary2) : computeTangents(positions, normals, uvs, indices)
    };
    const colorIndex = primitive.attributes.COLOR_0;
    if (colorIndex !== void 0) {
      const accessor = json.accessors[colorIndex];
      const raw = accessorData(accessor, json, binary2);
      const components = (_b = TYPE_COMPONENTS[accessor.type]) != null ? _b : 0;
      if (components === 3) {
        attributes.color = { size: 3, data: raw };
      } else if (components === 4) {
        const rgb = new Float32Array(accessor.count * 3);
        for (let i = 0; i < accessor.count; i++) {
          rgb[i * 3] = raw[i * 4];
          rgb[i * 3 + 1] = raw[i * 4 + 1];
          rgb[i * 3 + 2] = raw[i * 4 + 2];
        }
        attributes.color = { size: 3, data: rgb };
      }
    }
    const jointsIndex = primitive.attributes.JOINTS_0;
    const weightsIndex = primitive.attributes.WEIGHTS_0;
    if (jointsIndex !== void 0 && weightsIndex !== void 0) {
      const jointAccessor = json.accessors[jointsIndex];
      const weightAccessor = json.accessors[weightsIndex];
      const joints = accessorData(jointAccessor, json, binary2);
      const weights = accessorData(weightAccessor, json, binary2);
      const vertexCount = jointAccessor.count;
      if (TYPE_COMPONENTS[jointAccessor.type] === 4 && TYPE_COMPONENTS[weightAccessor.type] === 4) {
        let needsNormalize = false;
        for (let i = 0; i < vertexCount && !needsNormalize; i++) {
          const sum = weights[i * 4] + weights[i * 4 + 1] + weights[i * 4 + 2] + weights[i * 4 + 3];
          if (sum > 0.01 && Math.abs(sum - 1) > 0.05) needsNormalize = true;
        }
        if (needsNormalize) {
          for (let i = 0; i < vertexCount; i++) {
            const sum = weights[i * 4] + weights[i * 4 + 1] + weights[i * 4 + 2] + weights[i * 4 + 3];
            if (sum > 1e-6) {
              const inv = 1 / sum;
              weights[i * 4] *= inv;
              weights[i * 4 + 1] *= inv;
              weights[i * 4 + 2] *= inv;
              weights[i * 4 + 3] *= inv;
            }
          }
        }
        attributes.joints = { size: 4, data: joints };
        attributes.weights = { size: 4, data: weights };
      }
    }
    return new Geometry({ attributes, indices });
  }
  function applyNodeTransform(node, source) {
    if (source.matrix) {
      const matrix = new Mat4();
      matrix.elements.set(source.matrix);
      node.transform.localMatrix.copy(matrix);
      matrix.decompose(node.transform.position, node.transform.rotation, node.transform.scale);
      node.transform.markDirty();
    } else {
      if (source.translation) node.transform.setPosition(source.translation[0], source.translation[1], source.translation[2]);
      if (source.rotation) node.transform.rotation.set(source.rotation[0], source.rotation[1], source.rotation[2], source.rotation[3]);
      if (source.scale) node.transform.setScale(source.scale[0], source.scale[1], source.scale[2]);
      node.transform.markDirty();
    }
  }
  function normalizeModel(root, meshes) {
    if (meshes.length === 0) return;
    root.updateWorldMatrix(null);
    const box2 = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
    const point = new Vec3();
    for (const mesh of meshes) {
      mesh.updateWorldMatrix(root.worldMatrix);
      const bounds = mesh.geometry.boundingBox;
      const m = mesh.worldMatrix.elements;
      for (let corner = 0; corner < 8; corner++) {
        const x = corner & 1 ? bounds.max.x : bounds.min.x;
        const y = corner & 2 ? bounds.max.y : bounds.min.y;
        const z = corner & 4 ? bounds.max.z : bounds.min.z;
        point.set(
          m[0] * x + m[4] * y + m[8] * z + m[12],
          m[1] * x + m[5] * y + m[9] * z + m[13],
          m[2] * x + m[6] * y + m[10] * z + m[14]
        );
        box2.minX = Math.min(box2.minX, point.x);
        box2.maxX = Math.max(box2.maxX, point.x);
        box2.minY = Math.min(box2.minY, point.y);
        box2.maxY = Math.max(box2.maxY, point.y);
        box2.minZ = Math.min(box2.minZ, point.z);
        box2.maxZ = Math.max(box2.maxZ, point.z);
      }
    }
    const height = box2.maxY - box2.minY;
    const scale = height > 0 ? 3.8 / height : 1;
    root.transform.setScale(scale);
    root.transform.setPosition(-(box2.minX + box2.maxX) * 0.5 * scale, -box2.minY * scale, -(box2.minZ + box2.maxZ) * 0.5 * scale);
  }
  async function loadGltf(source, renderer, options = {}) {
    var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
    const { json, binary: binary2, baseUrl } = await readGltf(source);
    if (!json.accessors || !json.bufferViews) throw new Error("glTF \u7F3A\u5C11 accessor/bufferView \u6570\u636E");
    const warnings = [];
    checkExtensions(json, warnings);
    const { materials, textures } = await buildMaterials(json, binary2, baseUrl, renderer, warnings);
    const vertexColorMaterials = /* @__PURE__ */ new Set();
    for (const mesh of (_a3 = json.meshes) != null ? _a3 : []) {
      for (const primitive of mesh.primitives) {
        if (primitive.attributes.COLOR_0 !== void 0) vertexColorMaterials.add((_b = primitive.material) != null ? _b : 0);
      }
    }
    for (const index of vertexColorMaterials) {
      const material = materials[index];
      if (material && material.metallic > 0.5) {
        material.metallic = 0;
        material.roughness = Math.max(material.roughness, 0.85);
      }
    }
    const root = new Node("GLTF_Model");
    const meshes = [];
    const geometries = [];
    const nodeByGltfIndex = /* @__PURE__ */ new Map();
    const skinMeshMap = /* @__PURE__ */ new Map();
    let nodes = 0;
    let triangles = 0;
    const buildNode = (index, parent) => {
      var _a4, _b2, _c2, _d2, _e2, _f2, _g2;
      const sourceNode = (_a4 = json.nodes) == null ? void 0 : _a4[index];
      if (!sourceNode) return;
      const node = new Node((_b2 = sourceNode.name) != null ? _b2 : `Node_${index}`);
      applyNodeTransform(node, sourceNode);
      parent.add(node);
      nodeByGltfIndex.set(index, node);
      nodes++;
      if (sourceNode.mesh !== void 0) {
        const sourceMesh = (_c2 = json.meshes) == null ? void 0 : _c2[sourceNode.mesh];
        if (sourceMesh) {
          for (const [primitiveIndex, primitive] of sourceMesh.primitives.entries()) {
            try {
              const geometry = buildGeometry(primitive, sourceNode.mesh, primitiveIndex, json, binary2);
              geometries.push(geometry);
              triangles += geometry.indexCount / 3;
              const mesh = new Mesh(geometry, materials[(_d2 = primitive.material) != null ? _d2 : 0], (_e2 = sourceMesh.name) != null ? _e2 : `Mesh_${meshes.length}`);
              node.add(mesh);
              meshes.push(mesh);
              if (sourceNode.skin !== void 0) {
                const list = (_f2 = skinMeshMap.get(sourceNode.skin)) != null ? _f2 : [];
                list.push(mesh);
                skinMeshMap.set(sourceNode.skin, list);
              }
            } catch (error) {
              warnings.push(`\u8DF3\u8FC7\u56FE\u5143 ${sourceNode.mesh}/${primitiveIndex}: ${error.message}`);
            }
          }
        }
      }
      for (const child of (_g2 = sourceNode.children) != null ? _g2 : []) buildNode(child, node);
    };
    const sceneNodes = (_g = (_e = (_d = json.scenes) == null ? void 0 : _d[(_c = json.scene) != null ? _c : 0]) == null ? void 0 : _e.nodes) != null ? _g : ((_f = json.nodes) == null ? void 0 : _f.length) ? json.nodes.map((_, index) => index) : [];
    for (const index of sceneNodes) buildNode(index, root);
    if (meshes.length === 0) throw new Error("\u6A21\u578B\u4E2D\u6CA1\u6709\u53EF\u6E32\u67D3\u7684\u4E09\u89D2\u7F51\u683C");
    const skeletons = [];
    for (const [skinIndex, skin] of ((_h = json.skins) != null ? _h : []).entries()) {
      const jointNodes = ((_i = skin.joints) != null ? _i : []).map((ji) => nodeByGltfIndex.get(ji)).filter((node) => !!node);
      if (jointNodes.length === 0) continue;
      const ibmAccessor = skin.inverseBindMatrices !== void 0 ? (_j = json.accessors) == null ? void 0 : _j[skin.inverseBindMatrices] : void 0;
      let ibm = ibmAccessor ? accessorData(ibmAccessor, json, binary2) : void 0;
      if (!ibm || ibm.length < jointNodes.length * 16) {
        ibm = new Float32Array(jointNodes.length * 16);
        for (let i = 0; i < jointNodes.length; i++) ibm[i * 16] = ibm[i * 16 + 5] = ibm[i * 16 + 10] = ibm[i * 16 + 15] = 1;
        warnings.push(`skins[${skinIndex}] \u7F3A\u5C11\u9006\u7ED1\u5B9A\u77E9\u9635\uFF0C\u6309\u5355\u4F4D\u9635\u515C\u5E95`);
      }
      skeletons.push({
        name: (_k = skin.name) != null ? _k : `Skin_${skinIndex}`,
        joints: jointNodes,
        inverseBindMatrices: ibm,
        meshes: (_l = skinMeshMap.get(skinIndex)) != null ? _l : [],
        modelRoot: root
      });
    }
    if (options.normalize !== false) normalizeModel(root, meshes);
    return {
      root,
      meshes,
      geometries,
      textures,
      skeletons,
      warnings,
      stats: { nodes, meshes: meshes.length, triangles: Math.floor(triangles), textures: textures.length },
      dispose() {
        root.destroy();
        for (const geometry of geometries) renderer.disposeGeometry(geometry);
        for (const texture of textures) texture.dispose();
      }
    };
  }

  // examples/web/src/sceneTextures.ts
  var TEX_SIZE = 256;
  function hash2(ix, iy, seed) {
    let h = (ix | 0) * 374761393 + (iy | 0) * 668265263 + seed * 2246822519 | 0;
    h = h ^ h >>> 13 | 0;
    h = h * 1274126177 | 0;
    h = (h ^ h >>> 16) >>> 0;
    return h / 4294967295;
  }
  function smooth(t) {
    return t * t * (3 - 2 * t);
  }
  function clamp01(value) {
    return value < 0 ? 0 : value > 1 ? 1 : value;
  }
  function tileableNoise(x, y, period, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const wrap = (n, p) => (n % p + p) % p;
    const a = hash2(wrap(ix, period), wrap(iy, period), seed);
    const b = hash2(wrap(ix + 1, period), wrap(iy, period), seed);
    const c = hash2(wrap(ix, period), wrap(iy + 1, period), seed);
    const d = hash2(wrap(ix + 1, period), wrap(iy + 1, period), seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function tileableFbm(x, y, period, seed, octaves) {
    let value = 0;
    let amplitude = 0.5;
    let total = 0;
    let scale = 1;
    for (let octave = 0; octave < octaves; octave++) {
      value += tileableNoise(x * scale, y * scale, period * scale, seed + octave * 131) * amplitude;
      total += amplitude;
      scale *= 2;
      amplitude *= 0.5;
    }
    return value / total;
  }
  function buildWood(u, v) {
    const warp = tileableFbm(u * 3, v * 1.5, 3, 17, 3);
    const stripe = 0.5 + 0.5 * Math.sin((v * 6 + warp * 0.9) * Math.PI * 2);
    const grain = tileableFbm(u * 4, v * 44, 8, 53, 3);
    let value = 0.88 + (stripe - 0.5) * 0.15 + (grain - 0.5) * 0.13;
    const d = v * 2 % 1;
    const seam = clamp01(Math.min(d, 1 - d) / 0.014);
    value *= 0.74 + 0.26 * seam;
    return value;
  }
  function buildMarble(u, v) {
    const turb = tileableFbm(u * 4, v * 4, 4, 91, 5);
    const vein = Math.pow(Math.abs(Math.sin((u * 1.6 + turb * 2.4) * Math.PI * 2)), 0.55);
    const mottle = tileableFbm(u * 9, v * 9, 8, 37, 3);
    let value = 0.96 - (1 - vein) * 0.24 + (mottle - 0.5) * 0.09;
    return value;
  }
  function buildFabric(u, v) {
    const cellU = Math.floor(u * 12);
    const cellV = Math.floor(v * 12);
    const thread = (cellU + cellV) % 2 === 0 ? Math.sin(((u * 12 - cellU) * 0.85 + cellV) * Math.PI * 2) : Math.sin(((v * 12 - cellV) * 0.85 + cellU) * Math.PI * 2);
    const fuzz = tileableFbm(u * 34, v * 34, 16, 77, 2);
    return 0.92 + thread * 0.07 + (fuzz - 0.5) * 0.1;
  }
  function buildBrushed(u, v) {
    const streak = tileableFbm(u * 56, v * 2.4, 16, 29, 3);
    const blotch = tileableFbm(u * 5, v * 5, 4, 61, 2);
    return 0.95 + (streak - 0.5) * 0.13 + (blotch - 0.5) * 0.05;
  }
  function buildFoliage(u, v) {
    const patch = tileableFbm(u * 6, v * 6, 6, 43, 4);
    const px = Math.floor(u * TEX_SIZE);
    const py = Math.floor(v * TEX_SIZE);
    const speck = hash2(px, py, 7);
    let value = 0.9 + (patch - 0.5) * 0.34;
    if (speck < 0.09) value -= 0.26;
    if (speck > 0.965) value += 0.1;
    return value;
  }
  function buildGround(u, v) {
    const mottle = tileableFbm(u * 7, v * 7, 7, 67, 4);
    const px = Math.floor(u * TEX_SIZE);
    const py = Math.floor(v * TEX_SIZE);
    const speck = hash2(px, py, 23);
    let value = 0.96 + (mottle - 0.5) * 0.11;
    if (speck < 0.04) value -= 0.12;
    if (speck > 0.98) value += 0.06;
    return value;
  }
  var BUILDERS = {
    wood: buildWood,
    marble: buildMarble,
    fabric: buildFabric,
    brushed: buildBrushed,
    foliage: buildFoliage,
    ground: buildGround
  };
  function buildTextureData(kind) {
    const data = new Uint8Array(TEX_SIZE * TEX_SIZE * 4);
    const builder2 = BUILDERS[kind];
    let index = 0;
    for (let py = 0; py < TEX_SIZE; py++) {
      for (let px = 0; px < TEX_SIZE; px++) {
        const value = clamp01(builder2((px + 0.5) / TEX_SIZE, (py + 0.5) / TEX_SIZE));
        const byte = Math.round(value * 255);
        data[index] = byte;
        data[index + 1] = byte;
        data[index + 2] = byte;
        data[index + 3] = 255;
        index += 4;
      }
    }
    return data;
  }
  var textureCache = /* @__PURE__ */ new Map();
  function getSceneTexture(renderer, kind) {
    let texture = textureCache.get(kind);
    if (!texture) {
      texture = renderer.createTexture().fromData(buildTextureData(kind), TEX_SIZE, TEX_SIZE, {
        wrap: "repeat",
        filter: "mipmap"
      });
      textureCache.set(kind, texture);
    }
    return texture;
  }
  function colorToHsl(hex) {
    const value = parseInt(hex.slice(1), 16);
    const r = (value >> 16 & 255) / 255;
    const g = (value >> 8 & 255) / 255;
    const b = (value & 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const range = max - min;
    const s = l > 0.5 ? range / (2 - max - min) : range / (max + min);
    let h;
    if (max === r) h = ((g - b) / range + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / range + 2) * 60;
    else h = ((r - g) / range + 4) * 60;
    return [h, s, l];
  }
  function classifySceneMaterial(object) {
    if (object.emissive !== "#000000") return null;
    if (object.metallic >= 0.55) return "brushed";
    const [h, s, l] = colorToHsl(object.color);
    if (h >= 10 && h <= 48 && s >= 0.2 && l <= 0.68) return "wood";
    if (h >= 70 && h <= 170 && s >= 0.25) return "foliage";
    if (object.roughness >= 0.78) return "fabric";
    if (object.roughness <= 0.45 && s <= 0.24 && l >= 0.55) return "marble";
    return null;
  }
  function sceneTextureTiling(kind, scale) {
    const extent = Math.max(scale[0], scale[2]);
    const metersPerTile = kind === "wood" ? 1.4 : kind === "marble" ? 1.6 : kind === "fabric" ? 0.7 : kind === "ground" ? 3.5 : 1.1;
    return Math.min(8, Math.max(1, Math.round(extent / metersPerTile)));
  }

  // examples/web/src/viewportKit.ts
  function createGridGeometry(size, step) {
    const positions = [];
    for (let offset = -size; offset <= size; offset += step) {
      positions.push(-size, 0, offset, size, 0, offset);
      positions.push(offset, 0, -size, offset, 0, size);
    }
    const vertexCount = positions.length / 3;
    const normals = new Float32Array(vertexCount * 3);
    for (let index = 0; index < vertexCount; index++) normals[index * 3 + 1] = 1;
    return new Geometry({
      attributes: {
        position: { size: 3, data: new Float32Array(positions) },
        normal: { size: 3, data: normals },
        uv: { size: 2, data: new Float32Array(vertexCount * 2) }
      },
      drawMode: "lines"
    });
  }
  function hslToColor(hue, saturation, lightness) {
    const h = (hue % 360 + 360) % 360 / 360;
    const s = saturation / 100;
    const l = lightness / 100;
    const chroma = (1 - Math.abs(2 * l - 1)) * s;
    const segment = h * 6;
    const x = chroma * (1 - Math.abs(segment % 2 - 1));
    let r = 0;
    let g = 0;
    let b = 0;
    if (segment < 1) [r, g, b] = [chroma, x, 0];
    else if (segment < 2) [r, g, b] = [x, chroma, 0];
    else if (segment < 3) [r, g, b] = [0, chroma, x];
    else if (segment < 4) [r, g, b] = [0, x, chroma];
    else if (segment < 5) [r, g, b] = [x, 0, chroma];
    else [r, g, b] = [chroma, 0, x];
    const match = l - chroma / 2;
    return new Color(r + match, g + match, b + match);
  }
  function shortGPUName(renderer) {
    const cleaned = renderer.replace(/ANGLE\s*\(/gi, "").replace(/Direct3D11 vs_5_0 ps_5_0/gi, "").replace(/,\s*driver.*$/i, "").replace(/\)$/, "").trim();
    return cleaned.length > 28 ? `${cleaned.slice(0, 27)}\u2026` : cleaned;
  }
  function createStageEnvironment(engine2) {
    const ground = new Mesh(
      GeometryFactory.plane(60, 60, 1, 1),
      new Material({ name: "GeneratedGround", metallic: 0.05, roughness: 0.95 }),
      "GeneratedGround"
    );
    ground.transform.position.set(0, -0.03, 0);
    engine2.addMesh(ground);
    const minorGrid = new Mesh(
      createGridGeometry(40, 1),
      new Material({
        name: "PerspectiveGridMinor",
        baseColor: "#1A2636",
        emissive: "#0E1622",
        emissiveIntensity: 0.1,
        metallic: 0,
        roughness: 1,
        opacity: 0.08,
        alphaMode: "blend",
        depthWrite: false
      }),
      "PerspectiveGridMinor"
    );
    minorGrid.renderOrder = 2;
    engine2.addMesh(minorGrid);
    const majorGrid = new Mesh(
      createGridGeometry(40, 5),
      new Material({
        name: "PerspectiveGridMajor",
        baseColor: "#2A3D52",
        emissive: "#162536",
        emissiveIntensity: 0.16,
        metallic: 0,
        roughness: 1,
        opacity: 0.16,
        alphaMode: "blend",
        depthWrite: false
      }),
      "PerspectiveGridMajor"
    );
    majorGrid.renderOrder = 3;
    engine2.addMesh(majorGrid);
    return { ground, minorGrid, majorGrid };
  }
  function createAxesHelper(engine2, length = 3) {
    function axis(name, color, end) {
      const geometry = new Geometry({
        attributes: {
          position: { size: 3, data: new Float32Array([0, 0, 0, end[0], end[1], end[2]]) },
          normal: { size: 3, data: new Float32Array([0, 1, 0, 0, 1, 0]) },
          uv: { size: 2, data: new Float32Array(4) }
        },
        drawMode: "lines"
      });
      const mesh = new Mesh(
        geometry,
        new Material({
          name,
          baseColor: color,
          emissive: color,
          emissiveIntensity: 1.4,
          metallic: 0,
          roughness: 1,
          opacity: 0.95,
          alphaMode: "blend",
          depthWrite: false
        }),
        name
      );
      mesh.renderOrder = 4;
      engine2.addMesh(mesh);
      return mesh;
    }
    const x = axis("AxisX", "#FF4D4F", [length, 0, 0]);
    const y = axis("AxisY", "#52C41A", [0, length, 0]);
    const z = axis("AxisZ", "#4A8CFF", [0, 0, length]);
    return { x, y, z, meshes: [x, y, z] };
  }
  function createLogoBillboard(engine2, position = new Vec3(0, 2.6, -4.2), width = 5.4) {
    const aspect = 261 / 297;
    const height = width * aspect;
    const material = new Material({
      name: "Nova3DLogoBillboard",
      type: "standard",
      baseColor: new Color(1, 1, 1),
      metallic: 0,
      roughness: 1,
      emissive: new Color(1, 1, 1),
      emissiveIntensity: 1,
      opacity: 1,
      alphaMode: "blend",
      alphaCutoff: 0.5,
      side: "double",
      depthWrite: false
    });
    const mesh = new Mesh(
      GeometryFactory.plane(width, height, 1, 1),
      material,
      "Nova3DLogoBillboard"
    );
    mesh.transform.setEuler(-90, 0, 0);
    mesh.transform.position.copy(position);
    mesh.renderOrder = 4;
    engine2.addMesh(mesh);
    const image = new Image();
    image.onload = () => {
      try {
        const texture = engine2.renderer.createTexture().fromImage(image, {
          flipY: true,
          wrap: "clamp",
          filter: "linear",
          generateMipmaps: false,
          srgb: true
        });
        material.baseColorTexture = texture;
      } catch (e) {
        material.baseColorTexture = void 0;
      }
    };
    image.src = "./nova3d-logo-white.png";
    return mesh;
  }
  function paintModelWhite(meshes) {
    let count2 = 0;
    for (const mesh of meshes) {
      const material = mesh.material;
      if (!material) continue;
      material.baseColorTexture = void 0;
      material.metallicRoughnessTexture = void 0;
      material.normalTexture = void 0;
      material.emissiveTexture = void 0;
      material.baseColor = new Color(1, 1, 1);
      material.metallic = 0;
      material.roughness = 1;
      material.emissive = new Color(1, 1, 1);
      material.emissiveIntensity = 1;
      count2++;
    }
    return count2;
  }
  function createMeshPool(engine2, geometries, capacity) {
    const motions = [];
    const contactShadows = [];
    const shadowGeometry = GeometryFactory.cylinder(0.5, 0.5, 0.01, 24);
    const shadowMaterial = new Material({
      name: "ContactShadow",
      type: "unlit",
      baseColor: "#000000",
      opacity: 0.28,
      alphaMode: "blend",
      depthWrite: false
    });
    for (let index = 0; index < capacity; index++) {
      const mesh = new Mesh(geometries[index % geometries.length], new Material({
        name: `GeneratedObject_${index}`,
        metallic: 0.4,
        roughness: 0.4
      }), `GeneratedObject_${index}`);
      engine2.addMesh(mesh);
      const shadow = new Mesh(shadowGeometry, shadowMaterial, `ContactShadow_${index}`);
      shadow.visible = false;
      shadow.renderOrder = 1;
      engine2.addMesh(shadow);
      contactShadows.push(shadow);
      motions.push({
        mesh,
        index,
        targetPosition: new Vec3(),
        targetScale: new Vec3(1, 1, 1),
        basePosition: new Vec3(),
        baseRotation: new Vec3(),
        mode: "procedural",
        animation: "static",
        phase: index * 0.7
      });
    }
    return { motions, contactShadows, shadowMaterial };
  }
  function updateContactShadow(mesh, shadow, shadowVisible) {
    const scale = mesh.transform.scale;
    const grounded = mesh.transform.position.y - scale.y / 2 <= 0.4;
    shadow.visible = mesh.visible && shadowVisible && grounded && scale.y >= 0.35;
    if (!shadow.visible) return;
    shadow.transform.position.set(mesh.transform.position.x, 0.012, mesh.transform.position.z);
    shadow.transform.scale.set(
      Math.max(0.3, Math.min(4.6, scale.x * 1.18)),
      1,
      Math.max(0.3, Math.min(4.6, scale.z * 1.18))
    );
  }
  function createQuadView(engine2, canvas2, cameraNode, mainControls, overlayId) {
    const satelliteControlOptions = {
      target: new Vec3(0, 0.9, 0),
      distance: 8,
      enableDamping: true,
      minDistance: 3,
      maxDistance: 60
    };
    const satelliteNodes = {
      top: new CameraNode(new Camera("ViewTop"), "ViewTop"),
      front: new CameraNode(new Camera("ViewFront"), "ViewFront"),
      left: new CameraNode(new Camera("ViewLeft"), "ViewLeft")
    };
    const satelliteControls = {
      top: new OrbitControls(satelliteNodes.top, satelliteControlOptions),
      front: new OrbitControls(satelliteNodes.front, satelliteControlOptions),
      left: new OrbitControls(satelliteNodes.left, satelliteControlOptions)
    };
    satelliteControls.top.setView("top");
    satelliteControls.front.setView("front");
    satelliteControls.left.setView("left");
    const overlay = document.getElementById(overlayId);
    const quadCells = overlay ? Array.from(overlay.querySelectorAll(".quad-cell")) : [];
    let quadViewEnabled = false;
    let activePane = "main";
    const paneControls = {
      main: mainControls,
      top: satelliteControls.top,
      front: satelliteControls.front,
      left: satelliteControls.left
    };
    function setActivePane(pane) {
      activePane = pane;
      overlay == null ? void 0 : overlay.classList.toggle("show", quadViewEnabled);
      for (const cell of quadCells) {
        cell.classList.toggle("active", cell.dataset.pane === pane);
      }
    }
    function refreshSatelliteCameras(deltaTime, advance) {
      const aspect = (canvas2.clientWidth || 1) / Math.max(1, canvas2.clientHeight);
      for (const key of ["top", "front", "left"]) {
        const orbit = satelliteControls[key];
        if (advance) orbit.update(deltaTime);
        const node = orbit.cameraNode;
        node.updateWorldMatrix(null);
        const cam = node.camera;
        cam.setAspect(aspect);
        cam.setOrthographic(orbit.distance * 1.35, cam.near, cam.far);
        cam.updateFromWorldMatrix(node.worldMatrix);
      }
    }
    function applyQuadViewLayout() {
      const mainCamera = cameraNode.camera;
      const hiddenViewport = { x: 0, y: 0, width: 0, height: 0 };
      mainCamera.viewport = quadViewEnabled ? { x: 0.5, y: 0.5, width: 0.5, height: 0.5 } : { x: 0, y: 0, width: 1, height: 1 };
      satelliteNodes.top.camera.viewport = quadViewEnabled ? { x: 0, y: 0.5, width: 0.5, height: 0.5 } : hiddenViewport;
      satelliteNodes.front.camera.viewport = quadViewEnabled ? { x: 0, y: 0, width: 0.5, height: 0.5 } : hiddenViewport;
      satelliteNodes.left.camera.viewport = quadViewEnabled ? { x: 0.5, y: 0, width: 0.5, height: 0.5 } : hiddenViewport;
      engine2.setViewportCameras(
        quadViewEnabled ? [satelliteNodes.top.camera, satelliteNodes.front.camera, satelliteNodes.left.camera] : null
      );
      setActivePane(quadViewEnabled ? activePane : "main");
      if (quadViewEnabled) refreshSatelliteCameras(0, false);
    }
    function paneAt(x, y) {
      if (!quadViewEnabled) return "main";
      const width = canvas2.clientWidth || 1;
      const height = canvas2.clientHeight || 1;
      const onLeft = x < width / 2;
      const onTop = y < height / 2;
      if (onTop) return onLeft ? "top" : "main";
      return onLeft ? "front" : "left";
    }
    return {
      get enabled() {
        return quadViewEnabled;
      },
      toggle(enabled) {
        quadViewEnabled = enabled;
        applyQuadViewLayout();
      },
      paneAt,
      controlsAt(x, y) {
        if (!quadViewEnabled) return mainControls;
        const pane = paneAt(x, y);
        if (pane !== activePane) setActivePane(pane);
        return paneControls[pane];
      },
      currentControls() {
        return quadViewEnabled ? paneControls[activePane] : mainControls;
      },
      refreshSatelliteCameras
    };
  }
  function bindViewportControls(engine2, canvas2, controlsAt, currentControls, options = {}) {
    var _a3;
    const wheelScope = (_a3 = options.wheelScope) != null ? _a3 : "window";
    let dragging = false;
    let active = null;
    let cursorOwned = false;
    engine2.onPointer.push((event) => {
      var _a4, _b;
      switch (event.type) {
        case "pointerdown":
          active = controlsAt(event.x, event.y);
          dragging = true;
          active.onPointerDown(event.x, event.y);
          if (active.enabled && !cursorOwned) {
            canvas2.style.cursor = "grabbing";
            cursorOwned = true;
          }
          break;
        case "pointermove":
          if (dragging) active == null ? void 0 : active.onPointerMove(event.x, event.y);
          break;
        case "pointerup":
          dragging = false;
          active == null ? void 0 : active.onPointerUp();
          if (cursorOwned) {
            canvas2.style.cursor = "default";
            cursorOwned = false;
          }
          break;
      }
      if (((_a4 = event.raw) == null ? void 0 : _a4.deltaY) !== void 0) {
        controlsAt(event.x, event.y).onWheel(event.raw.deltaY, (_b = event.raw.deltaMode) != null ? _b : 0);
      }
    });
    if (wheelScope === "canvas") {
    } else {
      window.addEventListener("wheel", (event) => {
        if (event.target === canvas2 || event.deltaY === 0) return;
        if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], .no-orbit-wheel")) return;
        event.preventDefault();
        currentControls().onWheel(event.deltaY, event.deltaMode);
      }, { passive: false });
    }
    engine2.onTouch.push((event) => {
      var _a4;
      switch (event.type) {
        case "touchstart": {
          const point = (_a4 = event.touches) == null ? void 0 : _a4[0];
          active = point ? controlsAt(point.x, point.y) : currentControls();
          if (event.touches) active.onTouchStart(event.touches);
          break;
        }
        case "touchmove":
          if (event.touches) active == null ? void 0 : active.onTouch(event.touches);
          break;
        case "touchend":
        case "touchcancel":
          active == null ? void 0 : active.onTouchEnd();
          break;
      }
    });
    engine2.onKey.push((type, code) => {
      const focused = document.activeElement;
      const editing = focused instanceof HTMLInputElement || focused instanceof HTMLTextAreaElement;
      if (type === "down" && code === "Space" && !editing) {
        const target = currentControls();
        target.autoRotate = !target.autoRotate;
      }
    });
  }
  function updateHud(engine2, gpuBadge, hudId = "hud") {
    const hud = document.getElementById(hudId);
    if (!hud) return;
    const stats = engine2.stats;
    hud.textContent = `FPS ${engine2.clock.fps.toFixed(0)}  |  \u7ED8\u5236 ${stats.drawCalls}  |  \u4E09\u89D2\u9762 ${stats.triangles}  |  GPU \u5BF9\u8C61 ${stats.gpuObjects}  |  WebGL${engine2.renderer.capabilities.glVersion}  |  ${gpuBadge}`;
  }
  function gpuBadgeInfo(engine2) {
    var _a3;
    const gpuInfo = engine2.renderer.capabilities.gpu;
    if (!gpuInfo) return "GPU ?";
    const kind = (_a3 = gpuInfo.kind) != null ? _a3 : "unknown";
    const label = kind === "discrete" ? "\u72EC\u663E" : kind === "integrated" ? "\u96C6\u663E" : kind === "software" ? "\u26A0 \u8F6F\u4EF6" : "GPU";
    const hudEl = document.getElementById("hud");
    if (hudEl) {
      hudEl.title = `${gpuInfo.vendor} / ${gpuInfo.renderer}
\u8F6F\u4EF6\u6E32\u67D3: ${gpuInfo.software ? "\u662F" : "\u5426"}` + (kind === "discrete" ? "" : "\n\u26A0 Windows \u4E0B\u7F51\u9875\u65E0\u6CD5\u5F3A\u5236\u5207\u5361\uFF0C\u8FD0\u884C npm run gpu:high \u5E76\u91CD\u542F\u6D4F\u89C8\u5668\u53EF\u5F3A\u5236\u7528\u72EC\u663E");
    }
    return `${label} ${shortGPUName(gpuInfo.renderer)}`;
  }

  // examples/web/src/gpuOnboarding.ts
  var STORAGE_KEY = "nova3d.gpuPreference";
  var PREFS = ["high-performance", "low-power", "default"];
  function isValidPref(value) {
    return value !== null && PREFS.includes(value);
  }
  function readSavedGPUPreference() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return isValidPref(saved) ? saved : null;
    } catch (e) {
      return null;
    }
  }
  function saveGPUPreference(pref) {
    try {
      localStorage.setItem(STORAGE_KEY, pref);
    } catch (e) {
    }
  }
  function clearGPUPreference() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
    }
  }
  function probeGPU(preference) {
    var _a3, _b, _c, _d, _e, _f;
    if (typeof document === "undefined") return null;
    const canvas2 = document.createElement("canvas");
    const attrs = {
      powerPreference: preference === "default" ? "default" : preference,
      failIfMajorPerformanceCaveat: false
    };
    let gl = null;
    try {
      gl = (_a3 = canvas2.getContext("webgl2", attrs)) != null ? _a3 : canvas2.getContext("webgl", attrs);
      if (!gl) return null;
      const UNMASKED_VENDOR = 37445;
      const UNMASKED_RENDERER = 37446;
      let vendor = String((_b = gl.getParameter(gl.VENDOR)) != null ? _b : "unknown");
      let renderer = String((_c = gl.getParameter(gl.RENDERER)) != null ? _c : "unknown");
      let unmasked = false;
      try {
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        if (ext) {
          const rv = String((_d = gl.getParameter(UNMASKED_VENDOR)) != null ? _d : vendor);
          const rr = String((_e = gl.getParameter(UNMASKED_RENDERER)) != null ? _e : renderer);
          if (rr !== renderer || rv !== vendor) {
            vendor = rv;
            renderer = rr;
            unmasked = true;
          }
        }
      } catch (e) {
      }
      const label = `${vendor} ${renderer}`;
      const software = /swiftshader|llvmpipe|softpipe|software\s*rasterizer|basic\s*render/i.test(label);
      const kind = software ? "software" : classifyGPU(renderer, vendor);
      return { vendor, renderer, unmasked, software, kind };
    } catch (e) {
      return null;
    } finally {
      try {
        (_f = gl == null ? void 0 : gl.getExtension("WEBGL_lose_context")) == null ? void 0 : _f.loseContext();
      } catch (e) {
      }
    }
  }
  function resolveInitialGPUPreference() {
    const params = new URLSearchParams(location.search);
    if (params.get("gpu_setup") === "1") return null;
    const urlPref = params.get("gpu");
    if (isValidPref(urlPref)) {
      saveGPUPreference(urlPref);
      return urlPref;
    }
    return readSavedGPUPreference();
  }
  function restartGPUOnboarding() {
    clearGPUPreference();
    const url = new URL(location.href);
    url.searchParams.delete("gpu");
    url.searchParams.set("gpu_setup", "1");
    location.replace(url.toString());
  }

  // examples/web/src/videoStage.ts
  var MAX_STAGE_OBJECTS = 96;
  var MAX_ACTORS = 8;
  var MAX_PROPS = 12;
  var MAX_PRACTICALS = 1;
  var MAX_GENERATED_MESHES = 128;
  function stageObjects(primitives) {
    return primitives.slice(0, MAX_STAGE_OBJECTS).map((prim) => {
      var _a3;
      return {
        geometry: prim.shape === "plane" ? "box" : prim.shape,
        position: prim.position,
        scale: prim.shape === "plane" ? [prim.scale[0], 0.04, prim.scale[1]] : prim.scale,
        rotation: (_a3 = prim.rotation) != null ? _a3 : [0, 0, 0],
        color: prim.color,
        metallic: 0.12,
        roughness: 0.62,
        emissive: prim.emissive && prim.emissive > 0 ? "#ffffff" : "#000000",
        animation: "static"
      };
    });
  }
  function lerp2(a, b, t) {
    return a + (b - a) * Math.min(1, Math.max(0, t));
  }
  function sampleCameraRig(shot, localFrame) {
    var _a3, _b, _c, _d;
    const keys = shot.camera.keyframes;
    if (keys.length === 0) {
      return { position: shot.camera.position, target: shot.camera.target, fov: shot.camera.fov };
    }
    const ordered = [...keys].sort((a, b) => a.frame - b.frame);
    if (localFrame <= ordered[0].frame) {
      const key = ordered[0];
      return { position: key.position, target: key.target, fov: (_a3 = key.fov) != null ? _a3 : shot.camera.fov };
    }
    const last = ordered[ordered.length - 1];
    if (localFrame >= last.frame) {
      return { position: last.position, target: last.target, fov: (_b = last.fov) != null ? _b : shot.camera.fov };
    }
    let left = ordered[0];
    let right = ordered[1];
    for (let i = 0; i < ordered.length - 1; i++) {
      if (localFrame >= ordered[i].frame && localFrame <= ordered[i + 1].frame) {
        left = ordered[i];
        right = ordered[i + 1];
        break;
      }
    }
    const t = (localFrame - left.frame) / Math.max(1, right.frame - left.frame);
    return {
      position: [
        lerp2(left.position[0], right.position[0], t),
        lerp2(left.position[1], right.position[1], t),
        lerp2(left.position[2], right.position[2], t)
      ],
      target: [
        lerp2(left.target[0], right.target[0], t),
        lerp2(left.target[1], right.target[1], t),
        lerp2(left.target[2], right.target[2], t)
      ],
      fov: lerp2((_c = left.fov) != null ? _c : shot.camera.fov, (_d = right.fov) != null ? _d : shot.camera.fov, t)
    };
  }
  function adoptCameraPose(controls, cameraNode, target) {
    const pos = cameraNode.transform.position;
    const dx = pos.x - target.x;
    const dy = pos.y - target.y;
    const dz = pos.z - target.z;
    const distance = Math.max(0.5, Math.hypot(dx, dy, dz));
    const polar = Math.acos(Math.min(1, Math.max(-1, dy / distance)));
    const azimuth = Math.atan2(dx, dz);
    controls.setTarget(target);
    controls.setOrientation(azimuth, polar);
    controls.setDistance(distance);
    controls.apply(true);
  }
  async function createVideoStage(canvasId) {
    var _a3;
    const powerPreference = (_a3 = resolveInitialGPUPreference()) != null ? _a3 : "default";
    installXiaomoVmm();
    const engine2 = createEngine({
      canvasId,
      antialias: true,
      maxPixelRatio: 2,
      frustumCulling: true,
      powerPreference,
      sizeMode: "canvas"
    });
    await engine2.init();
    const cameraNode = engine2.createDefaultScene({
      fov: 45,
      position: new Vec3(4, 3.4, 6),
      target: new Vec3(0, 0.8, 0)
    });
    const controls = new OrbitControls(cameraNode, {
      target: new Vec3(0, 0.9, 0),
      distance: 8,
      polar: Math.PI / 3.1,
      azimuth: Math.PI / 5,
      enableDamping: true,
      minDistance: 3,
      maxDistance: 60
    });
    const canvas2 = document.getElementById(canvasId);
    const environment = createStageEnvironment(engine2);
    const { ground } = environment;
    createAxesHelper(engine2);
    const boxGeometry = GeometryFactory.box({ width: 1.05, height: 1.05, depth: 1.05 });
    const roundedBoxGeometry = GeometryFactory.roundedBox({
      width: 1.05,
      height: 1.05,
      depth: 1.05,
      radius: 0.05,
      segments: 3
    });
    const flatPyramidGeometry = GeometryFactory.flatNormals(GeometryFactory.cone(0.5, 1.05, 4));
    const geometries = [
      roundedBoxGeometry,
      GeometryFactory.sphere(0.52, 28, 18),
      GeometryFactory.icosphere(0.52),
      GeometryFactory.capsule(0.35, 0.3, 4, 10),
      GeometryFactory.cylinder(0.5, 0.5, 1, 28),
      GeometryFactory.cone(0.5, 1.05, 28),
      GeometryFactory.torus(0.4, 0.13, 10, 40),
      flatPyramidGeometry,
      GeometryFactory.wedge(1.05, 1.05, 1.05),
      GeometryFactory.ribbon(10)
    ];
    const geometryByKind = {
      box: boxGeometry,
      sphere: geometries[1],
      icosphere: geometries[2],
      capsule: geometries[3],
      cylinder: geometries[4],
      cone: geometries[5],
      torus: geometries[6],
      pyramid: geometries[7],
      wedge: geometries[8],
      ribbon: geometries[9]
    };
    const SOLID_MIN_SIDE = 0.2;
    const SOLID_MAX_ASPECT = 8;
    function resolveSceneGeometry(object) {
      var _a4;
      if (object.geometry === "box") {
        const sides = object.scale.map((value) => Math.abs(value));
        const minSide = Math.min(...sides);
        const maxSide = Math.max(...sides);
        const solid = minSide >= SOLID_MIN_SIDE && maxSide / Math.max(minSide, 1e-4) <= SOLID_MAX_ASPECT;
        return solid ? roundedBoxGeometry : boxGeometry;
      }
      if (object.geometry === "pyramid") return flatPyramidGeometry;
      return (_a4 = geometryByKind[object.geometry]) != null ? _a4 : boxGeometry;
    }
    const coreMesh = new Mesh(geometries[0], new Material({
      name: "GeneratedCore",
      metallic: 0.9,
      roughness: 0.2
    }), "GeneratedCore");
    coreMesh.transform.position.set(0, 0.9, 0);
    engine2.addMesh(coreMesh);
    const ring = new Mesh(
      GeometryFactory.torus(1.9, 0.045, 10, 64),
      new Material({ name: "GeneratedRing", metallic: 1, roughness: 0.25 }),
      "GeneratedRing"
    );
    ring.transform.position.set(0, 0.9, 0);
    engine2.addMesh(ring);
    const pointLight = Light.point("#7aa2ff", 14, 9);
    const pointNode = new LightNode(pointLight, "GeneratedMovingLight");
    pointNode.transform.position.set(3, 2.4, 0);
    engine2.world.addLight(pointNode);
    const { motions, contactShadows, shadowMaterial } = createMeshPool(engine2, geometries, MAX_GENERATED_MESHES);
    const coreShadow = new Mesh(
      GeometryFactory.cylinder(0.5, 0.5, 0.01, 24),
      shadowMaterial,
      "CoreContactShadow"
    );
    coreShadow.visible = false;
    coreShadow.renderOrder = 1;
    engine2.addMesh(coreShadow);
    const keyLightNode = new LightNode(Light.directional("#FFF1D6", 2.2), "StageKey");
    const fillLightNode = new LightNode(Light.directional("#9db4ff", 0.6), "StageFill");
    const rimLightNode = new LightNode(Light.point("#ffffff", 1.2, 26), "StageRim");
    const practicalNodes = Array.from(
      { length: MAX_PRACTICALS },
      (_, i) => new LightNode(Light.point("#ffd9a0", 0.8, 10), `StagePractical${i}`)
    );
    for (const node of [keyLightNode, fillLightNode, rimLightNode, ...practicalNodes]) {
      engine2.world.addLight(node);
    }
    const actorMeshes = Array.from({ length: MAX_ACTORS }, (_, i) => {
      const mesh = new Mesh(
        GeometryFactory.capsule(0.22, 0.62, 4, 10),
        new Material({ name: `StageActor${i}`, metallic: 0.05, roughness: 0.55 }),
        `StageActor${i}`
      );
      mesh.visible = false;
      engine2.addMesh(mesh);
      return mesh;
    });
    const propMeshes = Array.from({ length: MAX_PROPS }, (_, i) => {
      const mesh = new Mesh(GeometryFactory.box({ width: 1, height: 1, depth: 1 }), new Material({ name: `StageProp${i}` }), `StageProp${i}`);
      mesh.visible = false;
      engine2.addMesh(mesh);
      return mesh;
    });
    const quad2 = createQuadView(engine2, canvas2, cameraNode, controls, "quad-overlay");
    bindViewportControls(engine2, canvas2, (x, y) => quad2.controlsAt(x, y), () => quad2.currentControls(), {
      wheelScope: "canvas"
    });
    const gpuBadge = gpuBadgeInfo(engine2);
    let hudAccumulator = 0;
    let builtSceneId = "";
    let appliedShotId = "";
    let follow = true;
    let animationTime = 0;
    let activeCameraMotion = "static";
    let activeCameraSpeed = 1;
    let selected;
    let highlighted;
    let objectMeta = [];
    let placedShot;
    let placedProject;
    let lastScene = null;
    let externalRoot = null;
    let cameraMotionEnabled = true;
    let cameraMotionOverride = "auto";
    function effectiveCameraMotion() {
      if (!cameraMotionEnabled) return "static";
      return cameraMotionOverride === "auto" ? activeCameraMotion : cameraMotionOverride;
    }
    function syncCinematic() {
      controls.setCinematic(follow ? "static" : effectiveCameraMotion(), activeCameraSpeed);
    }
    function clearStageObjects() {
      coreMesh.visible = false;
      coreShadow.visible = false;
      ring.visible = false;
      for (const motion of motions) motion.mesh.visible = false;
      for (const shadow of contactShadows) shadow.visible = false;
      for (const mesh of actorMeshes) mesh.visible = false;
      for (const mesh of propMeshes) mesh.visible = false;
    }
    function showIdleProcedural() {
      if (externalRoot) return;
      coreMesh.visible = true;
      ring.visible = true;
      coreMesh.geometry = geometries[0];
      coreMesh.material.setBaseColor(hslToColor(218, 58, 62));
      coreMesh.material.emissive.copy(hslToColor(286, 85, 30));
      coreMesh.material.emissiveIntensity = 0.35;
      coreMesh.material.metallic = 0.9;
      coreMesh.material.roughness = 0.2;
      coreMesh.material.baseColorTexture = void 0;
      coreMesh.material.markDirty();
      ring.material.setBaseColor(hslToColor(286, 42, 58));
      ring.material.markDirty();
      for (const motion of motions) {
        if (motion.index >= 9) {
          motion.mesh.visible = false;
          continue;
        }
        motion.mode = "procedural";
        motion.animation = "static";
        motion.mesh.visible = true;
        motion.mesh.geometry = geometries[motion.index % geometries.length];
        motion.mesh.transform.setEuler(0, 0, 0);
        const hueOffset = motion.index % 2 === 0 ? 0 : 45;
        motion.mesh.material.setBaseColor(hslToColor(218 + hueOffset, 62, 54 + motion.index % 3 * 6));
        motion.mesh.material.emissive.copy(hslToColor(286 + motion.index * 9, 88, 24));
        motion.mesh.material.emissiveIntensity = 0.25 + motion.index % 4 * 0.12;
        motion.mesh.material.baseColorTexture = void 0;
        motion.mesh.material.baseColorTextureTransform = [1, 1, 0, 0];
        motion.mesh.material.markDirty();
        const scale = 0.9 * (0.72 + motion.index % 4 * 0.14);
        motion.targetScale.set(scale, scale, scale);
      }
      ground.material.setBaseColor(hslToColor(218, 18, 9));
      ground.material.baseColorTexture = void 0;
      ground.material.reflection = 0;
      ground.material.markDirty();
      pointLight.color.copy(hslToColor(286, 90, 72));
      engine2.world.clearColor = hslToColor(218, 28, 5);
      engine2.world.fogColor = hslToColor(218, 30, 6);
      engine2.world.fogNear = 11;
      engine2.world.fogFar = 30;
    }
    function applyStageObjects(objects, palette, renderer) {
      var _a4, _b, _c;
      clearStageObjects();
      clearHighlight();
      selected = void 0;
      objectMeta = objects.map((item) => ({ geometry: String(item.geometry), color: item.color }));
      const projection = projectSceneToMeshPool({
        title: "stage",
        background: (_a4 = palette[0]) != null ? _a4 : "#14171c",
        fog: (_b = palette[0]) != null ? _b : "#14171c",
        cameraDistance: 8,
        ambient: 0.25,
        objects: objects.slice(0, MAX_STAGE_OBJECTS)
      });
      for (const warning of projection.warnings) console.warn("[video stage]", warning);
      projection.objects.forEach((object, index) => {
        const motion = motions[index];
        if (!motion) return;
        const mesh = motion.mesh;
        motion.mode = "generated";
        motion.animation = object.animation;
        motion.phase = motion.index * 0.73;
        motion.mesh.visible = true;
        motion.mesh.geometry = resolveSceneGeometry(object);
        mesh.material.setBaseColor(object.color);
        mesh.material.emissive.copy(Color.fromString(object.emissive));
        mesh.material.emissiveIntensity = object.emissive === "#000000" ? 0 : 0.28;
        mesh.material.metallic = object.metallic;
        mesh.material.roughness = object.roughness;
        mesh.material.opacity = 1;
        mesh.material.alphaMode = "opaque";
        mesh.material.depthWrite = true;
        const materialKind = classifySceneMaterial(object);
        if (materialKind) {
          mesh.material.baseColorTexture = getSceneTexture(renderer, materialKind);
          const tile = sceneTextureTiling(materialKind, object.scale);
          mesh.material.baseColorTextureTransform = [tile, tile, 0, 0];
          mesh.material.reflection = materialKind === "marble" ? 0.45 : materialKind === "brushed" ? 0.3 : 0;
        } else {
          mesh.material.baseColorTexture = void 0;
          mesh.material.baseColorTextureTransform = [1, 1, 0, 0];
          mesh.material.reflection = 0;
        }
        mesh.material.markDirty();
        motion.targetPosition.set(...object.position);
        motion.targetScale.set(...object.scale);
        motion.basePosition.set(...object.position);
        motion.baseRotation.set(...object.rotation);
        mesh.transform.setEuler(...object.rotation);
      });
      const fog = Color.fromString((_c = palette[0]) != null ? _c : "#14171c");
      engine2.world.clearColor = fog;
      engine2.world.fogColor = fog;
      engine2.world.fogNear = 12;
      engine2.world.fogFar = 34;
      ground.material.setBaseColor(new Color(fog.r * 0.32, fog.g * 0.32, fog.b * 0.32));
      ground.material.baseColorTexture = getSceneTexture(renderer, "ground");
      ground.material.baseColorTextureTransform = [16, 16, 0, 0];
      ground.material.reflection = 0.85;
      ground.material.markDirty();
      pointLight.color.copy(fog);
      pointLight.intensity = 0.6;
    }
    function rebuildScene(scene, renderer) {
      logoBillboard.visible = false;
      applyStageObjects(stageObjects(scene.geometry), scene.palette, renderer);
    }
    function applyGeneratedScene(scene) {
      var _a4, _b, _c;
      lastScene = scene;
      clearExternalModel();
      releaseFollow();
      logoBillboard.visible = false;
      applyStageObjects(scene.objects, [scene.background, scene.fog], engine2.renderer);
      const extent = scene.objects.reduce(
        (max, object) => Math.max(
          max,
          Math.abs(object.position[0]) + object.scale[0] / 2,
          Math.abs(object.position[2]) + object.scale[2] / 2
        ),
        0
      );
      controls.setDistance(Math.max(scene.cameraDistance || 8, extent * 2));
      activeCameraMotion = (_a4 = scene.cameraMotion) != null ? _a4 : "static";
      activeCameraSpeed = (_b = scene.cameraSpeed) != null ? _b : 1;
      engine2.world.ambientIntensity = Math.min((_c = scene.ambient) != null ? _c : 0.25, 0.45);
      syncCinematic();
    }
    function showExternalModel(root) {
      if (externalRoot && externalRoot !== root) engine2.world.root.remove(externalRoot);
      externalRoot = root;
      engine2.world.root.add(root);
      clearStageObjects();
      clearHighlight();
      selected = void 0;
      objectMeta = [];
      lastScene = null;
    }
    function clearExternalModel() {
      if (!externalRoot) return;
      engine2.world.root.remove(externalRoot);
      externalRoot = null;
    }
    function xrayTargets() {
      const targets = [coreMesh, ring];
      for (const motion of motions) {
        if (motion.mesh.visible) targets.push(motion.mesh);
      }
      for (const mesh of actorMeshes) if (mesh.visible) targets.push(mesh);
      for (const mesh of propMeshes) if (mesh.visible) targets.push(mesh);
      if (externalRoot) {
        externalRoot.traverse((node) => {
          if (node instanceof Mesh && node.geometry.data.drawMode !== "lines") targets.push(node);
        });
      }
      return targets;
    }
    function currentLayers() {
      const items = [];
      if (externalRoot) {
        externalRoot.traverse((node) => {
          if (node instanceof Mesh && node.geometry.data.drawMode !== "lines") {
            const customName = typeof node.userData.layerName === "string" ? node.userData.layerName : "";
            items.push({ node, name: customName || node.name || "\u7F51\u683C" });
          }
        });
        return items;
      }
      const hiddenPrefixes = ["GeneratedGround", "PerspectiveGrid", "Axis", "ContactShadow", "CoreContactShadow", "GeneratedMovingLight", "Stage", "Nova3DLogoBillboard"];
      const motionSet = new Set(motions.map((motion) => motion.mesh));
      for (const child of engine2.world.root.children) {
        if (!(child instanceof Mesh)) continue;
        if (hiddenPrefixes.some((prefix) => child.name.startsWith(prefix))) continue;
        const isPoolMesh = motionSet.has(child);
        if (isPoolMesh && !child.visible && !child.userData.layerHiddenByUser) continue;
        if (!isPoolMesh && (child.name === "GeneratedCore" || child.name === "GeneratedRing") && !child.visible) continue;
        const customName = typeof child.userData.layerName === "string" ? child.userData.layerName : "";
        const displayName = customName || (child.name === "GeneratedCore" ? "\u6838\u5FC3\u4E3B\u4F53" : child.name === "GeneratedRing" ? "\u73AF\u5883\u73AF" : child.name.replace(/^GeneratedObject_(\d+)/, (_, index) => `\u7269\u4EF6 ${Number(index) + 1}`));
        items.push({ node: child, name: displayName });
      }
      return items;
    }
    function applyLighting(shot) {
      const rig = shot.lighting;
      engine2.world.ambientColor = Color.fromString(rig.ambientColor);
      engine2.world.ambientIntensity = Math.min(rig.ambient, 0.45);
      const dimmer = rig.preset === "night" ? 0.55 : rig.preset === "golden-hour" ? 0.9 : 1;
      keyLightNode.light.color = Color.fromString(rig.key.color);
      keyLightNode.light.intensity = Math.min(rig.key.intensity * dimmer, 1);
      keyLightNode.transform.setPosition(...rig.key.position);
      keyLightNode.transform.lookAt(new Vec3(0, 0.8, 0));
      if (rig.fill) {
        fillLightNode.light.color = Color.fromString(rig.fill.color);
        fillLightNode.light.intensity = rig.fill.intensity;
        fillLightNode.transform.setPosition(...rig.fill.position);
        fillLightNode.transform.lookAt(new Vec3(0, 0.8, 0));
      }
      if (rig.rim) {
        rimLightNode.light.color = Color.fromString(rig.rim.color);
        rimLightNode.light.intensity = rig.rim.intensity;
        rimLightNode.light.range = 26;
        rimLightNode.transform.setPosition(...rig.rim.position);
      }
      practicalNodes.forEach((node, i) => {
        const practical = rig.practicals[i];
        if (!practical) {
          node.light.intensity = 0;
          return;
        }
        node.light.color = Color.fromString(practical.color);
        node.light.intensity = practical.intensity;
        node.light.range = 10;
        node.transform.setPosition(...practical.position);
      });
    }
    function placeActors(project, shot, localFrame) {
      shot.actors.forEach((placement, index) => {
        var _a4, _b, _c;
        const mesh = actorMeshes[index];
        if (!mesh) return;
        const actor = project.actors.find((item) => item.id === placement.actorId);
        const resolved = linearBlockingSolver.solve(placement.blocking, localFrame);
        const visible = localFrame >= placement.entry && localFrame <= placement.exit;
        mesh.visible = visible;
        if (!visible) return;
        const height = (_a4 = actor == null ? void 0 : actor.height) != null ? _a4 : 1.7;
        const scale = height / 1.7;
        mesh.material.setBaseColor((_b = actor == null ? void 0 : actor.color) != null ? _b : "#c8cede");
        mesh.material.markDirty();
        mesh.transform.setScale(scale, scale, scale);
        mesh.transform.setPosition(resolved.position[0], resolved.position[1] + height * 0.5 * scale, resolved.position[2]);
        mesh.transform.setEuler(0, -((_c = resolved.facing) != null ? _c : 0), 0);
      });
      for (let i = shot.actors.length; i < actorMeshes.length; i++) actorMeshes[i].visible = false;
    }
    function placeProps(shot) {
      shot.props.forEach((placement, index) => {
        var _a4, _b;
        const mesh = propMeshes[index];
        if (!mesh) return;
        mesh.visible = true;
        mesh.transform.setPosition(...placement.position);
        mesh.transform.setScale(...(_a4 = placement.scale) != null ? _a4 : [0.3, 0.3, 0.3]);
        mesh.transform.setEuler(...(_b = placement.rotation) != null ? _b : [0, 0, 0]);
      });
      for (let i = shot.props.length; i < propMeshes.length; i++) propMeshes[i].visible = false;
    }
    function followCamera(shot, localFrame) {
      const rig = sampleCameraRig(shot, localFrame);
      cameraNode.camera.setPerspective(rig.fov, cameraNode.camera.near, cameraNode.camera.far);
      cameraNode.transform.setPosition(...rig.position);
      cameraNode.transform.lookAt(new Vec3(...rig.target));
    }
    function frameAt(project, frame) {
      var _a4;
      return (_a4 = project.shots.find((shot) => frame >= shot.start && frame < shot.start + shot.duration)) != null ? _a4 : project.shots[project.shots.length - 1];
    }
    function clearHighlight() {
      if (!highlighted) return;
      highlighted.mesh.material.emissive.copy(highlighted.emissive);
      highlighted.mesh.material.emissiveIntensity = highlighted.intensity;
      highlighted.mesh.material.markDirty();
      highlighted = void 0;
    }
    function applyHighlight(mesh) {
      highlighted = { mesh, emissive: mesh.material.emissive.clone(), intensity: mesh.material.emissiveIntensity };
      mesh.material.emissive.copy(hslToColor(222, 90, 66));
      mesh.material.emissiveIntensity = 0.9;
      mesh.material.markDirty();
    }
    function meshFor2(selection) {
      if (selection.kind === "object") {
        const motion = motions[selection.index];
        return (motion == null ? void 0 : motion.mode) === "generated" ? motion.mesh : void 0;
      }
      if (selection.kind === "actor") return actorMeshes[selection.index];
      return propMeshes[selection.index];
    }
    function labelFor(selection) {
      if (selection.kind === "object") {
        const meta = objectMeta[selection.index];
        return `\u7269\u4F53 #${selection.index + 1}${meta ? ` \xB7 ${meta.geometry}` : ""}`;
      }
      if (selection.kind === "actor") {
        const placement = placedShot == null ? void 0 : placedShot.actors[selection.index];
        const actor = placedProject == null ? void 0 : placedProject.actors.find((item) => item.id === (placement == null ? void 0 : placement.actorId));
        return actor ? `\u6F14\u5458 ${actor.name}` : `\u6F14\u5458 #${selection.index + 1}`;
      }
      const propPlacement = placedShot == null ? void 0 : placedShot.props[selection.index];
      const prop = placedProject == null ? void 0 : placedProject.props.find((item) => item.id === (propPlacement == null ? void 0 : propPlacement.propId));
      return prop ? `\u9053\u5177 ${prop.name}` : `\u9053\u5177 #${selection.index + 1}`;
    }
    function setSelectedInternal(selection) {
      clearHighlight();
      selected = selection;
      if (selection) {
        const mesh = meshFor2(selection);
        if (mesh == null ? void 0 : mesh.visible) applyHighlight(mesh);
      }
    }
    function pickAt(clientX, clientY) {
      const rect = canvas2.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) return void 0;
      const camera = cameraNode.camera;
      const vp = camera.viewProjectionMatrix.elements;
      const px = (clientX - rect.left) / rect.width * 2 - 1;
      const py = 1 - (clientY - rect.top) / rect.height * 2;
      const tanHalf = Math.tan(camera.fov * Math.PI / 180 / 2);
      const world = new Vec3();
      let best;
      const test = (mesh, kind, index) => {
        if (!mesh.visible) return;
        mesh.getWorldPosition(world);
        const clipX = vp[0] * world.x + vp[4] * world.y + vp[8] * world.z + vp[12];
        const clipY = vp[1] * world.x + vp[5] * world.y + vp[9] * world.z + vp[13];
        const clipW = vp[3] * world.x + vp[7] * world.y + vp[11] * world.z + vp[15];
        if (clipW <= 0.05) return;
        const scale = Math.max(Math.abs(mesh.transform.scale.x), Math.abs(mesh.transform.scale.y), Math.abs(mesh.transform.scale.z));
        const radiusNdc = mesh.geometry.boundingRadius * scale / (clipW * tanHalf);
        const dx = (px - clipX / clipW) * rect.width * 0.5;
        const dy = (py - clipY / clipW) * rect.height * 0.5;
        const hitRadius = Math.max(10, radiusNdc * rect.height * 0.5);
        if (Math.hypot(dx, dy) <= hitRadius && (!best || clipW < best.depth)) {
          best = { selection: { kind, index, label: "" }, depth: clipW };
        }
      };
      for (const motion of motions) {
        if (motion.mode === "generated") test(motion.mesh, "object", motion.index);
      }
      if (placedShot) {
        placedShot.actors.forEach((_, index) => test(actorMeshes[index], "actor", index));
        placedShot.props.forEach((_, index) => test(propMeshes[index], "prop", index));
      }
      if (!best) return void 0;
      best.selection.label = labelFor(best.selection);
      return best.selection;
    }
    let pressPos = { x: 0, y: 0, time: 0 };
    canvas2 == null ? void 0 : canvas2.addEventListener("pointerdown", (event) => {
      pressPos = { x: event.clientX, y: event.clientY, time: performance.now() };
    });
    canvas2 == null ? void 0 : canvas2.addEventListener("pointerup", (event) => {
      const moved = Math.hypot(event.clientX - pressPos.x, event.clientY - pressPos.y);
      if (moved > 5 || performance.now() - pressPos.time > 450) return;
      const hit = pickAt(event.clientX, event.clientY);
      setSelectedInternal(hit);
      if (hit) {
        console.info("[video stage] \u9009\u4E2D", hit.label);
      }
      canvas2 == null ? void 0 : canvas2.dispatchEvent(new CustomEvent("stagepick", { detail: hit != null ? hit : null }));
    });
    function releaseFollow() {
      follow = false;
      syncCinematic();
      adoptCameraPose(controls, cameraNode, new Vec3(0, 0.9, 0));
      canvas2 == null ? void 0 : canvas2.dispatchEvent(new CustomEvent("stagefollow", { detail: false }));
    }
    canvas2 == null ? void 0 : canvas2.addEventListener("pointerdown", () => {
      if (follow) releaseFollow();
    });
    engine2.onUpdate((deltaTime) => {
      animationTime += deltaTime;
      const blend2 = 1 - Math.exp(-7 * deltaTime);
      for (const motion of motions) {
        const shadow = contactShadows[motion.index];
        if (!motion.mesh.visible) {
          shadow.visible = false;
          continue;
        }
        if (motion.mode === "generated") {
          if (motion.animation === "float") {
            motion.targetPosition.copy(motion.basePosition);
            motion.targetPosition.y += Math.sin(animationTime * 1.6 + motion.phase) * 0.16;
          } else if (motion.animation === "orbit") {
            const radius2 = Math.hypot(motion.basePosition.x, motion.basePosition.z);
            const angle2 = Math.atan2(motion.basePosition.z, motion.basePosition.x) + animationTime * 0.35;
            motion.targetPosition.set(Math.cos(angle2) * radius2, motion.basePosition.y, Math.sin(angle2) * radius2);
          } else {
            motion.targetPosition.copy(motion.basePosition);
          }
          motion.mesh.transform.position.lerp(motion.targetPosition, blend2);
          const scale = motion.mesh.transform.scale;
          scale.set(
            scale.x + (motion.targetScale.x - scale.x) * blend2,
            scale.y + (motion.targetScale.y - scale.y) * blend2,
            scale.z + (motion.targetScale.z - scale.z) * blend2
          );
          if (motion.animation === "spin" || motion.animation === "orbit") {
            motion.mesh.transform.rotateY(deltaTime * 0.8);
          }
          updateContactShadow(motion.mesh, shadow, true);
          continue;
        }
        const index = motion.index;
        const count2 = 9;
        const angle = index * 2.399 + animationTime * 0.42;
        const radius = 3.4 * (0.42 + (index + 1) / count2 * 0.58);
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const y = 0.35 + index / Math.max(1, count2 - 1) * 2.35 + Math.sin(animationTime * 1.4 + index) * 0.12;
        motion.targetPosition.set(x, y, z);
        motion.mesh.transform.position.lerp(motion.targetPosition, blend2);
        const currentScale = motion.mesh.transform.scale.x;
        const nextScale = currentScale + (motion.targetScale.x - currentScale) * blend2;
        motion.mesh.transform.setScale(nextScale);
        motion.mesh.transform.rotateY(deltaTime * (0.45 + index * 0.035));
        updateContactShadow(motion.mesh, shadow, true);
      }
      if (coreMesh.visible) coreMesh.transform.rotateY(deltaTime * 0.55);
      updateContactShadow(coreMesh, coreShadow, true);
      if (ring.visible) ring.transform.setEuler(Math.PI / 2, animationTime * 0.6, 0);
      pointNode.transform.position.set(
        Math.cos(animationTime * 0.8) * 3.4,
        2.2 + Math.sin(animationTime * 1.3) * 0.6,
        Math.sin(animationTime * 0.8) * 3.4
      );
      pointNode.transform.markDirty();
      if (!follow) controls.update(deltaTime);
      if (quad2.enabled) quad2.refreshSatelliteCameras(deltaTime, true);
    });
    engine2.onUpdate((deltaTime) => {
      hudAccumulator += deltaTime;
      if (hudAccumulator < 0.25) return;
      hudAccumulator = 0;
      updateHud(engine2, gpuBadge);
    });
    const logoBillboard = createLogoBillboard(engine2);
    showIdleProcedural();
    logoBillboard.visible = true;
    coreMesh.visible = false;
    ring.visible = false;
    for (const motion of motions) motion.mesh.visible = false;
    controls.setOrientation(0.18, 1.32);
    void (async () => {
      try {
        const model = await loadGltf("./default-model.glb", engine2.renderer);
        paintModelWhite(model.meshes);
        showExternalModel(model.root);
        logoBillboard.visible = false;
      } catch (error) {
        console.warn("\u9ED8\u8BA4\u6A21\u578B\u52A0\u8F7D\u5931\u8D25\uFF0C\u4FDD\u7559\u6807\u5FD7\u62DB\u724C", error);
      }
    })();
    engine2.start();
    const stage2 = {
      refresh(project, frame) {
        var _a4;
        const shot = frameAt(project, frame);
        const scene = (_a4 = project.scenes.find((item) => item.id === (shot == null ? void 0 : shot.sceneId))) != null ? _a4 : project.scenes[0];
        if (scene && scene.id !== builtSceneId) {
          builtSceneId = scene.id;
          appliedShotId = "";
          rebuildScene(scene, engine2.renderer);
        }
        stage2.update(project, frame);
      },
      update(project, frame) {
        const shot = frameAt(project, frame);
        if (!shot) {
          showIdleProcedural();
          if (!externalRoot) {
            logoBillboard.visible = true;
            coreMesh.visible = false;
            ring.visible = false;
            for (const motion of motions) motion.mesh.visible = false;
          }
          return;
        }
        if (shot.id !== appliedShotId) {
          appliedShotId = shot.id;
          applyLighting(shot);
        }
        placedShot = shot;
        placedProject = project;
        const localFrame = frame - shot.start;
        placeActors(project, shot, localFrame);
        placeProps(shot);
        if (follow) followCamera(shot, localFrame);
      },
      getSelected() {
        return selected;
      },
      setSelected(selection) {
        setSelectedInternal(selection);
      },
      isHighlighted() {
        return !!highlighted;
      },
      setFollow(enabled) {
        if (enabled) {
          follow = true;
          syncCinematic();
        } else if (follow) {
          releaseFollow();
        }
      },
      isFollow() {
        return follow;
      },
      setQuadView(enabled) {
        quad2.toggle(enabled);
      },
      getCore() {
        return {
          engine: engine2,
          renderer: engine2.renderer,
          canvas: canvas2,
          controls,
          cameraNode,
          motions,
          contactShadows,
          shadowMaterial,
          keyLightNode,
          pointLight,
          applyGeneratedScene,
          showExternalModel,
          clearExternalModel,
          getExternalRoot: () => externalRoot,
          xrayTargets,
          currentLayers,
          getLastScene: () => lastScene,
          setLastScene(scene) {
            lastScene = scene;
          },
          setCinematicOverride(enabled, mode) {
            cameraMotionEnabled = enabled;
            cameraMotionOverride = mode;
            syncCinematic();
          },
          releaseFollow
        };
      },
      dispose() {
        engine2.stop();
        engine2.dispose();
      }
    };
    return stage2;
  }

  // examples/web/src/gltfExporter.ts
  var COMPONENT_FLOAT = 5126;
  var COMPONENT_U16 = 5123;
  var COMPONENT_U32 = 5125;
  var BinaryBuilder = class {
    constructor(bufferViews) {
      this.bufferViews = bufferViews;
      this.chunks = [];
      this.length = 0;
      this.views = 0;
    }
    addView(bytes) {
      const pad = (4 - this.length % 4) % 4;
      if (pad > 0) {
        this.chunks.push(new Uint8Array(pad));
        this.length += pad;
      }
      this.chunks.push(bytes);
      this.length += bytes.byteLength;
      this.bufferViews.push({ buffer: 0, byteLength: bytes.byteLength });
      return this.views++;
    }
    padEnd() {
      const pad = (4 - this.length % 4) % 4;
      if (pad > 0) {
        this.chunks.push(new Uint8Array(pad));
        this.length += pad;
      }
    }
    concat() {
      const out = new Uint8Array(this.length);
      let offset = 0;
      for (const chunk2 of this.chunks) {
        out.set(chunk2, offset);
        offset += chunk2.byteLength;
      }
      return out;
    }
  };
  function floatBytes(values) {
    const out = new Float32Array(values.length);
    for (let i = 0; i < values.length; i++) out[i] = values[i];
    return new Uint8Array(out.buffer);
  }
  function positionBounds(data) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < data.length; i += 3) {
      for (let c = 0; c < 3; c++) {
        const value = data[i + c];
        if (value < min[c]) min[c] = value;
        if (value > max[c]) max[c] = value;
      }
    }
    if (!Number.isFinite(min[0])) {
      min[0] = 0;
      min[1] = 0;
      min[2] = 0;
      max[0] = 0;
      max[1] = 0;
      max[2] = 0;
    }
    return { min, max };
  }
  function indicesBytes(indices) {
    let max = 0;
    for (let i = 0; i < indices.length; i++) if (indices[i] > max) max = indices[i];
    if (indices instanceof Uint16Array || max <= 65535) {
      return { bytes: new Uint8Array(new Uint16Array(indices).buffer), componentType: COMPONENT_U16 };
    }
    return { bytes: new Uint8Array(new Uint32Array(indices).buffer), componentType: COMPONENT_U32 };
  }
  function buildSceneGlb(root, shouldSkip) {
    const warnings = [];
    const meshes = [];
    const walk = (node, parentWorld) => {
      node.updateWorldMatrix(parentWorld);
      if (node instanceof Mesh && node.visible && node.enabled && node.geometry.drawMode === "triangles" && node.geometry.vertexCount > 0 && !(shouldSkip == null ? void 0 : shouldSkip(node))) {
        meshes.push(node);
      }
      for (const child of node.children) walk(child, node.worldMatrix);
    };
    walk(root, null);
    const json = {
      asset: { version: "2.0", generator: "Nova3D scene exporter" },
      scene: 0,
      scenes: [{ nodes: [] }],
      nodes: [],
      meshes: [],
      materials: [],
      textures: [],
      images: [],
      samplers: [{ wrapS: 10497, wrapT: 10497, magFilter: 9729, minFilter: 9987 }],
      accessors: [],
      bufferViews: [],
      buffers: []
    };
    const bin = new BinaryBuilder(json.bufferViews);
    const geometryIds = /* @__PURE__ */ new Map();
    const materialIndices = /* @__PURE__ */ new Map();
    const textureIndices = /* @__PURE__ */ new Map();
    const textureIndex = (texture) => {
      const existing = textureIndices.get(texture);
      if (existing !== void 0) return existing;
      const source = textureSourceData(texture);
      if (!source || source.bytes.byteLength === 0) {
        if (!warnings.includes("\u90E8\u5206\u8D34\u56FE\u7F3A\u5C11\u539F\u59CB\u56FE\u50CF\u6570\u636E\uFF0C\u5DF2\u56DE\u9000\u4E3A\u7EAF\u8272")) {
          warnings.push("\u90E8\u5206\u8D34\u56FE\u7F3A\u5C11\u539F\u59CB\u56FE\u50CF\u6570\u636E\uFF0C\u5DF2\u56DE\u9000\u4E3A\u7EAF\u8272");
        }
        return void 0;
      }
      const view = bin.addView(new Uint8Array(source.bytes));
      const imageIndex = json.images.length;
      json.images.push({ mimeType: source.mimeType, bufferView: view });
      const index = json.textures.length;
      json.textures.push({ source: imageIndex, sampler: 0 });
      textureIndices.set(texture, index);
      return index;
    };
    const materialIndex = (material) => {
      var _a3;
      const existing = materialIndices.get(material);
      if (existing !== void 0) return existing;
      const index = json.materials.length;
      materialIndices.set(material, index);
      const gltf = {
        name: material.name,
        doubleSided: material.side === "double",
        pbrMetallicRoughness: {
          baseColorFactor: [material.baseColor.r, material.baseColor.g, material.baseColor.b, material.opacity],
          metallicFactor: material.metallic,
          roughnessFactor: material.roughness
        }
      };
      if (material.alphaMode === "mask") {
        gltf.alphaMode = "MASK";
        gltf.alphaCutoff = material.alphaCutoff;
      } else if (material.alphaMode === "blend" || material.opacity < 1) {
        gltf.alphaMode = "BLEND";
      }
      if (material.baseColorTexture) {
        const index2 = textureIndex(material.baseColorTexture);
        if (index2 !== void 0) {
          gltf.pbrMetallicRoughness.baseColorTexture = { index: index2 };
          const transform = material.baseColorTextureTransform;
          if (transform) {
            gltf.extensions = {
              KHR_texture_transform: {
                scale: [transform[0], transform[1]],
                offset: [transform[2], transform[3]],
                rotation: ((_a3 = transform[4]) != null ? _a3 : 0) * 180 / Math.PI
              }
            };
          }
        }
      }
      if (material.metallicRoughnessTexture) {
        const index2 = textureIndex(material.metallicRoughnessTexture);
        if (index2 !== void 0) gltf.pbrMetallicRoughness.metallicRoughnessTexture = { index: index2 };
      }
      if (material.normalTexture) {
        const index2 = textureIndex(material.normalTexture);
        if (index2 !== void 0) gltf.normalTexture = { index: index2 };
      }
      if (material.emissiveTexture) {
        const index2 = textureIndex(material.emissiveTexture);
        if (index2 !== void 0) gltf.emissiveTexture = { index: index2 };
      }
      const er = material.emissive.r * material.emissiveIntensity;
      const eg = material.emissive.g * material.emissiveIntensity;
      const eb = material.emissive.b * material.emissiveIntensity;
      if (er > 0 || eg > 0 || eb > 0) gltf.emissiveFactor = [er, eg, eb];
      json.materials.push(gltf);
      return index;
    };
    const geometryEntry = (geometry) => {
      const existing = geometryIds.get(geometry);
      if (existing !== void 0) return existing;
      const meshIndex = json.meshes.length;
      geometryIds.set(geometry, meshIndex);
      const data = geometry.data;
      const position2 = data.attributes.position;
      const primitive = { attributes: {} };
      if (position2) {
        const bytes = floatBytes(position2.data);
        const bounds = positionBounds(new Float32Array(bytes.buffer));
        primitive.attributes.POSITION = json.accessors.length;
        json.accessors.push({
          bufferView: bin.addView(bytes),
          componentType: COMPONENT_FLOAT,
          count: position2.data.length / position2.size,
          type: "VEC3",
          min: bounds.min,
          max: bounds.max
        });
      }
      const normal = data.attributes.normal;
      if (normal) {
        primitive.attributes.NORMAL = json.accessors.length;
        json.accessors.push({
          bufferView: bin.addView(floatBytes(normal.data)),
          componentType: COMPONENT_FLOAT,
          count: normal.data.length / normal.size,
          type: normal.size === 3 ? "VEC3" : normal.size === 4 ? "VEC4" : "VEC2"
        });
      }
      const uv = data.attributes.uv;
      if (uv && uv.size === 2) {
        primitive.attributes.TEXCOORD_0 = json.accessors.length;
        json.accessors.push({
          bufferView: bin.addView(floatBytes(uv.data)),
          componentType: COMPONENT_FLOAT,
          count: uv.data.length / 2,
          type: "VEC2"
        });
      }
      const tangent = data.attributes.tangent;
      if (tangent && tangent.size === 4) {
        primitive.attributes.TANGENT = json.accessors.length;
        json.accessors.push({
          bufferView: bin.addView(floatBytes(tangent.data)),
          componentType: COMPONENT_FLOAT,
          count: tangent.data.length / 4,
          type: "VEC4"
        });
      }
      if (data.indices && data.indices.length > 0) {
        const { bytes, componentType } = indicesBytes(data.indices);
        primitive.indices = json.accessors.length;
        json.accessors.push({
          bufferView: bin.addView(bytes),
          componentType,
          count: data.indices.length,
          type: "SCALAR"
        });
      }
      json.meshes.push({ name: geometry.id, primitives: [primitive] });
      return meshIndex;
    };
    const position = new Vec3();
    const rotation = new Quat();
    const scale = new Vec3();
    const usedNames = /* @__PURE__ */ new Set();
    let triangles = 0;
    for (const mesh of meshes) {
      mesh.worldMatrix.decompose(position, rotation, scale);
      let name = mesh.name || "Mesh";
      for (let suffix = 2; usedNames.has(name); suffix++) name = `${mesh.name || "Mesh"}_${suffix}`;
      usedNames.add(name);
      const meshIndex = geometryEntry(mesh.geometry);
      materialIndex(mesh.material);
      const nodeIndex = json.nodes.length;
      json.nodes.push({
        name,
        mesh: meshIndex,
        translation: [position.x, position.y, position.z],
        rotation: [rotation.x, rotation.y, rotation.z, rotation.w],
        scale: [Math.abs(scale.x) < 1e-8 ? 1e-8 : scale.x, Math.abs(scale.y) < 1e-8 ? 1e-8 : scale.y, Math.abs(scale.z) < 1e-8 ? 1e-8 : scale.z]
      });
      json.scenes[0].nodes.push(nodeIndex);
      triangles += mesh.geometry.indexCount / 3;
    }
    if (json.materials.length === 0) {
      json.materials.push({ name: "Default", pbrMetallicRoughness: { baseColorFactor: [0.8, 0.8, 0.8, 1], metallicFactor: 0, roughnessFactor: 0.8 } });
    }
    if (json.materials.some((material) => {
      var _a3;
      return (_a3 = material.extensions) == null ? void 0 : _a3.KHR_texture_transform;
    })) {
      json.extensionsUsed = ["KHR_texture_transform"];
    }
    if (json.scenes[0].nodes.length === 0) {
      throw new Error("\u573A\u666F\u4E2D\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u4E09\u89D2\u7F51\u683C");
    }
    bin.padEnd();
    const binaryChunk = bin.concat();
    json.buffers.push({ byteLength: binaryChunk.length });
    let jsonBytes = new Uint8Array(new TextEncoder().encode(JSON.stringify(json)));
    const jsonPad = (4 - jsonBytes.length % 4) % 4;
    if (jsonPad > 0) {
      const padded = new Uint8Array(jsonBytes.length + jsonPad);
      padded.set(jsonBytes);
      padded.fill(32, jsonBytes.length);
      jsonBytes = padded;
    }
    const total = 12 + 8 + jsonBytes.length + 8 + binaryChunk.length;
    const glb = new ArrayBuffer(total);
    const header = new DataView(glb);
    header.setUint32(0, 1179937895, true);
    header.setUint32(4, 2, true);
    header.setUint32(8, total, true);
    header.setUint32(12, jsonBytes.length, true);
    header.setUint32(16, 1313821514, true);
    new Uint8Array(glb, 20, jsonBytes.length).set(jsonBytes);
    const binHeaderOffset = 20 + jsonBytes.length;
    header.setUint32(binHeaderOffset, binaryChunk.length, true);
    header.setUint32(binHeaderOffset + 4, 5130562, true);
    new Uint8Array(glb, binHeaderOffset + 8).set(binaryChunk);
    return {
      glb,
      stats: {
        nodes: json.nodes.length,
        meshes: json.meshes.length,
        triangles: Math.floor(triangles),
        materials: json.materials.length,
        textures: json.textures.length,
        bytes: total
      },
      warnings
    };
  }

  // examples/web/src/cadExporter.ts
  function sanitizeName(name, fallback) {
    const clean = (name || fallback).replace(/[^\w\-.\u4e00-\u9fa5]/g, "_");
    return clean.length ? clean : fallback;
  }
  function collectSceneMeshes(root, shouldSkip) {
    const records = [];
    const usedNames = /* @__PURE__ */ new Set();
    const walk = (node) => {
      if (node instanceof Mesh && node.visible && node.enabled && node.geometry.drawMode === "triangles" && node.geometry.vertexCount > 0 && !(shouldSkip == null ? void 0 : shouldSkip(node))) {
        let name = sanitizeName(node.name, "Mesh");
        for (let suffix = 2; usedNames.has(name); suffix++) name = `${sanitizeName(node.name, "Mesh")}_${suffix}`;
        usedNames.add(name);
        records.push({ name, geometry: node.geometry, material: node.material });
      }
      for (const child of node.children) walk(child);
    };
    walk(root);
    return records;
  }
  function geometryTriangles(geometry) {
    const data = geometry.data;
    const attr2 = data.attributes.position;
    if (!attr2) return [];
    const indices = data.indices;
    const read = (i) => [
      attr2.data[i * 3],
      attr2.data[i * 3 + 1],
      attr2.data[i * 3 + 2]
    ];
    const tris = [];
    if (indices && indices.length >= 3) {
      for (let i = 0; i + 2 < indices.length; i += 3) {
        tris.push({ a: read(indices[i]), b: read(indices[i + 1]), c: read(indices[i + 2]) });
      }
    } else {
      for (let i = 0; i * 3 + 2 < attr2.data.length / 3; i += 1) {
        tris.push({ a: read(i * 3), b: read(i * 3 + 1), c: read(i * 3 + 2) });
      }
    }
    return tris;
  }
  function buildObjMtl(meshes) {
    const objLines = ["# Nova3D CAD export (Wavefront OBJ)", "mtllib nova3d.mtl"];
    const mtlLines = ["# Nova3D CAD export (Wavefront MTL)"];
    const vertexBase = { count: 1 };
    const materialNames = /* @__PURE__ */ new Map();
    const usedMaterialNames = /* @__PURE__ */ new Set();
    let triangles = 0;
    for (const record of meshes) {
      objLines.push(`o ${record.name}`);
      let materialName = materialNames.get(record.material);
      if (!materialName) {
        const base = sanitizeName(record.material.name, "Mat");
        materialName = base;
        for (let suffix = 2; usedMaterialNames.has(materialName); suffix++) materialName = `${base}_${suffix}`;
        usedMaterialNames.add(materialName);
        materialNames.set(record.material, materialName);
        const c = record.material.baseColor;
        mtlLines.push(
          `newmtl ${materialName}`,
          `Kd ${c.r.toFixed(6)} ${c.g.toFixed(6)} ${c.b.toFixed(6)}`,
          `Ka 0 0 0`,
          `Ks ${(record.material.metallic * 0.5).toFixed(6)} ${(record.material.metallic * 0.5).toFixed(6)} ${(record.material.metallic * 0.5).toFixed(6)}`,
          `Ns ${((1 - record.material.roughness) * 128).toFixed(2)}`,
          "illum 2"
        );
      }
      objLines.push(`usemtl ${materialName}`);
      const tris = geometryTriangles(record.geometry);
      for (const tri2 of tris) {
        for (const p of [tri2.a, tri2.b, tri2.c]) {
          objLines.push(`v ${p[0].toFixed(6)} ${p[1].toFixed(6)} ${p[2].toFixed(6)}`);
        }
      }
      const start = vertexBase.count;
      for (let t = 0; t < tris.length; t++) {
        const i0 = start + t * 3;
        objLines.push(`f ${i0} ${i0 + 1} ${i0 + 2}`);
      }
      vertexBase.count = start + tris.length * 3;
      triangles += tris.length;
    }
    if (mtlLines.length === 1) mtlLines.push("newmtl Default", "Kd 0.8 0.8 0.8", "Ka 0 0 0", "Ks 0 0 0", "Ns 10", "illum 1");
    return { obj: objLines.join("\n") + "\n", mtl: mtlLines.join("\n") + "\n", triangles };
  }
  function buildStl(meshes) {
    const header = new ArrayBuffer(80);
    new Uint8Array(header).fill(0);
    const countArr = new Uint32Array(1);
    let total = 0;
    for (const record of meshes) total += geometryTriangles(record.geometry).length;
    countArr[0] = total;
    const body = new ArrayBuffer(total * 50);
    const view = new DataView(body);
    let offset = 0;
    for (const record of meshes) {
      for (const tri2 of geometryTriangles(record.geometry)) {
        const ux = tri2.b[0] - tri2.a[0], uy = tri2.b[1] - tri2.a[1], uz = tri2.b[2] - tri2.a[2];
        const vx = tri2.c[0] - tri2.a[0], vy = tri2.c[1] - tri2.a[1], vz = tri2.c[2] - tri2.a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
        view.setFloat32(offset, nx, true);
        view.setFloat32(offset + 4, ny, true);
        view.setFloat32(offset + 8, nz, true);
        offset += 12;
        for (const p of [tri2.a, tri2.b, tri2.c]) {
          view.setFloat32(offset, p[0], true);
          view.setFloat32(offset + 4, p[1], true);
          view.setFloat32(offset + 8, p[2], true);
          offset += 12;
        }
        view.setUint16(offset, 0, true);
        offset += 2;
      }
    }
    const out = new Uint8Array(84 + total * 50);
    out.set(new Uint8Array(header), 0);
    new Uint8Array(out.buffer, 80, 4).set(new Uint8Array(countArr.buffer));
    out.set(new Uint8Array(body), 84);
    return out.buffer;
  }
  function xmlEscape(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function buildDae(meshes) {
    const materialIds = /* @__PURE__ */ new Map();
    const usedIds = /* @__PURE__ */ new Set();
    let triangles = 0;
    const geometries = [];
    const sceneNodes = [];
    let geometryIdCounter = 0;
    for (const record of meshes) {
      let mat = materialIds.get(record.material);
      if (!mat) {
        let id = sanitizeName(record.material.name, "Mat").replace(/\s+/g, "_");
        for (let suffix = 2; usedIds.has(id); suffix++) id = `${sanitizeName(record.material.name, "Mat").replace(/\s+/g, "_")}_${suffix}`;
        usedIds.add(id);
        const c = record.material.baseColor;
        mat = { id, color: [c.r, c.g, c.b, record.material.opacity] };
        materialIds.set(record.material, mat);
      }
      geometryIdCounter++;
      const geomId = `geom-${geometryIdCounter}`;
      const tris = geometryTriangles(record.geometry);
      triangles += tris.length;
      const positions = new Float32Array(tris.length * 9);
      let k = 0;
      for (const tri2 of tris) {
        for (const p of [tri2.a, tri2.b, tri2.c]) {
          positions[k++] = p[0];
          positions[k++] = p[1];
          positions[k++] = p[2];
        }
      }
      const floatStr = Array.from(positions).map((f) => f.toFixed(6)).join(" ");
      geometries.push(`    <geometry id="${geomId}" name="${xmlEscape(record.name)}">
      <mesh>
        <source id="${geomId}-pos">
          <float_array id="${geomId}-pos-array" count="${positions.length}">${floatStr}</float_array>
          <technique_common>
            <accessor source="#${geomId}-pos-array" count="${tris.length * 3}" stride="3">
              <param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/>
            </accessor>
          </technique_common>
        </source>
        <vertices id="${geomId}-verts">
          <input semantic="POSITION" source="#${geomId}-pos"/>
        </vertices>
        <triangles material="#mat-${mat.id}" count="${tris.length}">
          <input semantic="VERTEX" source="#${geomId}-verts" offset="0"/>
          <p>${Array.from({ length: tris.length * 3 }, (_, i) => i).join(" ")}</p>
        </triangles>
      </mesh>
    </geometry>`);
      sceneNodes.push(`      <node id="node-${geometryIdCounter}" name="${xmlEscape(record.name)}">
        <instance_geometry url="#${geomId}">
          <bind_material>
            <technique_common>
              <instance_material symbol="mat-${mat.id}" target="#mat-${mat.id}"/>
            </technique_common>
          </bind_material>
        </instance_geometry>
      </node>`);
    }
    const materialsXml = [];
    for (const [, mat] of materialIds) {
      const [r, g, b, a] = mat.color;
      materialsXml.push(`    <material id="mat-${mat.id}" name="${xmlEscape(mat.id)}">
      <instance_effect url="#fx-${mat.id}"/>
    </material>`);
      materialsXml.push(`    <effect id="fx-${mat.id}">
      <technique sid="common">
        <lambert>
          <diffuse><color>${r.toFixed(6)} ${g.toFixed(6)} ${b.toFixed(6)} ${a.toFixed(6)}</color></diffuse>
        </lambert>
      </technique>
    </effect>`);
    }
    if (!materialsXml.length) {
      materialsXml.push(
        '    <material id="mat-Default" name="Default"><instance_effect url="#fx-Default"/></material>',
        '    <effect id="fx-Default"><technique sid="common"><lambert><diffuse><color>0.8 0.8 0.8 1</color></diffuse></lambert></technique></effect>'
      );
    }
    const dae = `<?xml version="1.0" encoding="utf-8"?>
<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">
  <asset><contributor><authoring_tool>Nova3D CAD exporter</authoring_tool></contributor><unit name="meter" meter="1"/><up_axis>Y_UP</up_axis></asset>
  <library_effects>
${materialsXml.filter((s) => s.includes("<effect")).join("\n")}
  </library_effects>
  <library_materials>
${materialsXml.filter((s) => s.includes("<material")).join("\n")}
  </library_materials>
  <library_geometries>
${geometries.join("\n")}
  </library_geometries>
  <library_visual_scenes>
    <visual_scene id="Scene" name="Nova3D">
${sceneNodes.join("\n")}
    </visual_scene>
  </library_visual_scenes>
  <scene><instance_visual_scene url="#Scene"/></scene>
</COLLADA>
`;
    return { dae, triangles };
  }
  var FORMAT_META = {
    obj: { ext: "obj", mime: "text/plain", label: "OBJ" },
    stl: { ext: "stl", mime: "application/octet-stream", label: "STL" },
    dae: { ext: "dae", mime: "model/vnd.collada+xml", label: "DAE" }
  };
  function exportSceneAs(root, format, shouldSkip) {
    const meshes = collectSceneMeshes(root, shouldSkip);
    if (!meshes.length) throw new Error("\u573A\u666F\u4E2D\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u4E09\u89D2\u7F51\u683C");
    const meta = FORMAT_META[format];
    if (format === "obj") {
      const { obj: obj2, mtl, triangles: triangles2 } = buildObjMtl(meshes);
      const bytes2 = new TextEncoder().encode(obj2);
      return {
        format,
        main: bytes2.buffer.slice(bytes2.byteOffset, bytes2.byteOffset + bytes2.byteLength),
        mainName: `nova3d-scene-${Date.now()}.${meta.ext}`,
        mainMime: meta.mime,
        mtl,
        mtlName: "nova3d.mtl",
        stats: {
          objects: meshes.length,
          triangles: triangles2,
          materials: materialCountOf(meshes),
          bytes: bytes2.byteLength + new TextEncoder().encode(mtl).byteLength
        }
      };
    }
    if (format === "stl") {
      const stl = buildStl(meshes);
      return {
        format,
        main: stl,
        mainName: `nova3d-scene-${Date.now()}.${meta.ext}`,
        mainMime: meta.mime,
        stats: {
          objects: meshes.length,
          triangles: meshes.reduce((acc, m) => acc + geometryTriangles(m.geometry).length, 0),
          materials: 1,
          bytes: stl.byteLength
        }
      };
    }
    const { dae, triangles } = buildDae(meshes);
    const bytes = new TextEncoder().encode(dae);
    return {
      format,
      main: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      mainName: `nova3d-scene-${Date.now()}.${meta.ext}`,
      mainMime: meta.mime,
      stats: {
        objects: meshes.length,
        triangles,
        materials: materialCountOf(meshes),
        bytes: bytes.byteLength
      }
    };
  }
  function materialCountOf(meshes) {
    const seen = /* @__PURE__ */ new Set();
    for (const m of meshes) seen.add(m.material);
    return seen.size || 1;
  }

  // examples/web/src/gallery.ts
  var KIND_LABEL = {
    model: "\u6A21\u578B",
    page: "\u9875\u9762",
    image: "\u56FE\u7247",
    other: "\u6587\u4EF6"
  };
  function formatBytes(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${bytes} B`;
  }
  function formatTime(mtimeMs) {
    const date = new Date(mtimeMs);
    const pad = (value) => String(value).padStart(2, "0");
    return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  function el(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }
  function miniButton(label, danger = false) {
    const button = el("button", danger ? "mini-btn danger" : "mini-btn");
    button.type = "button";
    button.textContent = label;
    return button;
  }
  function setupGalleryPanel(options) {
    const gallerySettings = document.getElementById("gallery-settings");
    const galleryRefresh = document.getElementById("gallery-refresh");
    const galleryCount = document.getElementById("gallery-count");
    const galleryList = document.getElementById("gallery-list");
    const composeList = document.getElementById("compose-list");
    const composeClear = document.getElementById("compose-clear");
    const composeExport = document.getElementById("compose-export");
    const composeBlender = document.getElementById("compose-blender");
    if (!gallerySettings || !galleryRefresh || !galleryCount || !galleryList || !composeList || !composeClear || !composeExport) {
      throw new Error("\u627E\u4E0D\u5230\u4F5C\u54C1\u5E93/\u7EC4\u88C5\u9762\u677F\u5143\u7D20");
    }
    const exportButton = composeExport;
    const refreshButton = galleryRefresh;
    const countLabel = galleryCount;
    const listEl = galleryList;
    const composeEl = composeList;
    const clearButton = composeClear;
    const composition = [];
    const EXPORT_SKIP = /* @__PURE__ */ new Set(["GeneratedGround", "PerspectiveGridMinor", "PerspectiveGridMajor", "AxisX", "AxisY", "AxisZ"]);
    function buildCurrentSceneGlb() {
      return buildSceneGlb(options.sceneRoot, (mesh) => EXPORT_SKIP.has(mesh.name));
    }
    function triggerDownload(buffer, filename, mime = "model/gltf-binary") {
      const url = URL.createObjectURL(new Blob([buffer], { type: mime }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5e3);
    }
    async function exportScene() {
      var _a3, _b;
      exportButton.disabled = true;
      const formatSelect = document.getElementById("compose-export-format");
      const format = (_a3 = formatSelect == null ? void 0 : formatSelect.value) != null ? _a3 : "glb";
      options.notify(`\u6B63\u5728\u5BFC\u51FA\u573A\u666F ${format.toUpperCase()}\u2026`);
      try {
        if (format === "glb") {
          const result2 = buildCurrentSceneGlb();
          const filename = `nova3d-scene-${Date.now()}.glb`;
          triggerDownload(result2.glb, filename);
          const response = await fetch("/api/save-glb", { method: "POST", body: result2.glb });
          if (!response.ok) {
            const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
            throw new Error((_b = payload.error) != null ? _b : `HTTP ${response.status}`);
          }
          const saved = await response.json();
          void saved;
          const suffix = result2.warnings.length > 0 ? `\uFF08\u6CE8\u610F\uFF1A${result2.warnings[0]}\uFF09` : "";
          options.notify(
            `\u5DF2\u5BFC\u51FA ${filename}\uFF08${result2.stats.nodes} \u8282\u70B9 / ${Math.floor(result2.stats.triangles)} \u4E09\u89D2\u9762 / ${formatBytes(result2.stats.bytes)}\uFF09\u5E76\u5DF2\u5B58\u5165\u4F5C\u54C1\u5E93${suffix}`
          );
          void refreshGallery();
          return;
        }
        const result = exportSceneAs(options.sceneRoot, format, (mesh) => EXPORT_SKIP.has(mesh.name));
        triggerDownload(result.main, result.mainName, result.mainMime);
        if (result.mtl && result.mtlName) triggerDownload(new TextEncoder().encode(result.mtl).buffer, result.mtlName, "text/plain");
        options.notify(
          `\u5DF2\u5BFC\u51FA ${result.mainName}\uFF08${result.stats.objects} \u5BF9\u8C61 / ${Math.floor(result.stats.triangles)} \u4E09\u89D2\u9762 / ${formatBytes(result.stats.bytes)}\uFF09${format === "dae" ? "\uFF0CSketchUp \u53EF\u76F4\u63A5\u5BFC\u5165" : ""}`
        );
      } catch (error) {
        options.notify(`\u5BFC\u51FA\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      } finally {
        exportButton.disabled = false;
      }
    }
    async function pushToBlender() {
      var _a3, _b;
      if (!composeBlender) {
        options.notify("\u627E\u4E0D\u5230\u300C\u5BFC\u51FA\u5230 Blender\u300D\u6309\u94AE", true);
        return;
      }
      composeBlender.disabled = true;
      options.notify("\u6B63\u5728\u5BFC\u51FA\u573A\u666F\u5E76\u63A8\u9001\u5230 Blender 5.3\u2026");
      try {
        const result = buildCurrentSceneGlb();
        const glbBytes = new Uint8Array(result.glb);
        const response = await fetch("/api/blender/push?name=" + encodeURIComponent("Nova3D \u573A\u666F"), {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: glbBytes
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || payload.ok === false) {
          throw new Error((_a3 = payload.error) != null ? _a3 : `HTTP ${response.status}`);
        }
        const ackNote = payload.warning ? `\uFF08${payload.warning}\uFF09` : ((_b = payload.ack) == null ? void 0 : _b.message) ? `\u2014\u2014Blender \u56DE\u6267\uFF1A${payload.ack.message}` : "";
        options.notify(
          `\u5DF2\u63A8\u9001\u5230 Blender 5.3\uFF08${result.stats.nodes} \u8282\u70B9 / ${Math.floor(result.stats.triangles)} \u4E09\u89D2\u9762 / ${formatBytes(glbBytes.byteLength)}\uFF09${ackNote}`
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        options.notify(
          `\u63A8\u9001 Blender \u5931\u8D25\uFF1A${message}\u3002\u8BF7\u786E\u8BA4 Blender \u5DF2\u542F\u52A8\u3001Nova3D Bridge \u63D2\u4EF6\u5DF2\u542F\u7528\uFF0C\u4E14\u300C\u6865\u63A5\u670D\u52A1\u300D\u9762\u677F\u91CC\u670D\u52A1\u5DF2\u542F\u52A8\uFF08\u9ED8\u8BA4\u7AEF\u53E3 9571\uFF09\u3002`,
          true
        );
      } finally {
        composeBlender.disabled = false;
      }
    }
    function applyTransform(entry) {
      const x = Number(entry.xInput.value);
      const z = Number(entry.zInput.value);
      const scale = Number(entry.scaleInput.value);
      entry.model.root.transform.setPosition(
        Number.isFinite(x) ? x : 0,
        0,
        Number.isFinite(z) ? z : 0
      );
      entry.model.root.transform.setScale(Number.isFinite(scale) && scale > 0 ? scale : 1);
    }
    function removeEntry(entry) {
      options.sceneRoot.remove(entry.model.root);
      entry.model.dispose();
      entry.row.remove();
      const index = composition.indexOf(entry);
      if (index >= 0) composition.splice(index, 1);
    }
    function clearComposition() {
      for (const entry of [...composition]) removeEntry(entry);
    }
    async function addToComposition(item, trigger) {
      trigger.disabled = true;
      options.notify(`\u6B63\u5728\u628A\u300C${item.name}\u300D\u52A0\u5165\u7EC4\u5408\u2026`);
      try {
        const model = await loadGltf(item.url, options.renderer);
        const slot = composition.length;
        const angle = (slot - 1) * Math.PI / 3;
        const radius = 4.5;
        const x = slot === 0 ? 0 : Math.cos(angle) * radius;
        const z = slot === 0 ? 0 : Math.sin(angle) * radius;
        model.root.transform.setPosition(x, 0, z);
        model.root.transform.setScale(1);
        options.sceneRoot.add(model.root);
        const row = el("div", "compose-row");
        const name = el("span", "c-name");
        name.textContent = item.name;
        name.title = item.name;
        const xInput = el("input");
        xInput.type = "number";
        xInput.step = "0.5";
        xInput.value = x.toFixed(1);
        const zInput = el("input");
        zInput.type = "number";
        zInput.step = "0.5";
        zInput.value = z.toFixed(1);
        const scaleInput = el("input");
        scaleInput.type = "number";
        scaleInput.step = "0.05";
        scaleInput.min = "0.05";
        scaleInput.value = "1";
        const removeButton = miniButton("\u79FB\u9664", true);
        removeButton.addEventListener("click", () => removeEntry(entry));
        row.append(name, xInput, zInput, scaleInput, removeButton);
        composeEl.append(row);
        const entry = { model, name: item.name, row, xInput, zInput, scaleInput };
        for (const input of [xInput, zInput, scaleInput]) {
          input.addEventListener("change", () => applyTransform(entry));
        }
        composition.push(entry);
        options.notify(`\u5DF2\u52A0\u5165\u7EC4\u5408\uFF08\u7B2C ${composition.length} \u4EF6\uFF09\uFF1A${item.name}`);
      } catch (error) {
        options.notify(`\u52A0\u5165\u7EC4\u5408\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      } finally {
        trigger.disabled = false;
      }
    }
    function buildRow(item) {
      var _a3;
      const row = el("div", "gallery-row");
      const kind = el("span", `g-kind ${item.kind}`);
      kind.textContent = (_a3 = KIND_LABEL[item.kind]) != null ? _a3 : item.kind;
      const name = el("span", "g-name");
      name.textContent = item.name;
      name.title = `${item.name} \xB7 ${formatTime(item.mtimeMs)}`;
      const meta = el("span", "g-meta");
      meta.textContent = formatBytes(item.bytes);
      row.append(kind, name, meta);
      if (item.kind === "model") {
        const loadButton = miniButton("\u52A0\u8F7D");
        loadButton.addEventListener("click", () => {
          loadButton.disabled = true;
          options.loadSingle(item.url).catch((error) => options.notify(`\u52A0\u8F7D\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true)).finally(() => {
            loadButton.disabled = false;
          });
        });
        const composeButton = miniButton("+\u7EC4\u5408");
        composeButton.addEventListener("click", () => void addToComposition(item, composeButton));
        row.append(loadButton, composeButton);
      }
      const openAnchor = el("a", "mini-btn");
      openAnchor.href = item.url;
      openAnchor.target = "_blank";
      openAnchor.rel = "noreferrer";
      openAnchor.textContent = item.kind === "model" ? "\u2B07" : "\u6253\u5F00";
      if (item.kind === "model") openAnchor.download = item.name;
      row.append(openAnchor);
      const deleteButton = miniButton("\u5220", true);
      deleteButton.addEventListener("click", async () => {
        var _a4;
        if (!window.confirm(`\u786E\u5B9A\u5220\u9664\u300C${item.name}\u300D\uFF1F\u6B64\u64CD\u4F5C\u4E0D\u53EF\u6062\u590D\u3002`)) return;
        deleteButton.disabled = true;
        try {
          const response = await fetch(`/api/gallery?name=${encodeURIComponent(item.name)}`, { method: "DELETE" });
          if (!response.ok) {
            const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
            throw new Error((_a4 = payload.error) != null ? _a4 : `HTTP ${response.status}`);
          }
          options.notify(`\u5DF2\u5220\u9664 ${item.name}`);
          void refreshGallery();
        } catch (error) {
          options.notify(`\u5220\u9664\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
        } finally {
          deleteButton.disabled = false;
        }
      });
      row.append(deleteButton);
      return row;
    }
    async function refreshGallery() {
      refreshButton.disabled = true;
      try {
        const response = await fetch("/api/gallery");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        listEl.replaceChildren(...result.items.map(buildRow));
        const models = result.items.filter((item) => item.kind === "model").length;
        countLabel.textContent = `${result.items.length} \u4E2A\u6587\u4EF6 \xB7 ${models} \u4E2A\u6A21\u578B`;
      } catch (error) {
        listEl.replaceChildren();
        countLabel.textContent = "";
        options.notify(`\u4F5C\u54C1\u5E93\u8BFB\u53D6\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      } finally {
        refreshButton.disabled = false;
      }
    }
    refreshButton.addEventListener("click", () => void refreshGallery());
    exportButton.addEventListener("click", () => void exportScene());
    composeBlender == null ? void 0 : composeBlender.addEventListener("click", () => void pushToBlender());
    window.novaExport = { buildSceneGlb: buildCurrentSceneGlb, pushToBlender };
    clearButton.addEventListener("click", () => {
      if (composition.length === 0) return;
      clearComposition();
      options.notify("\u7EC4\u5408\u5DF2\u6E05\u7A7A");
    });
    gallerySettings.addEventListener("toggle", () => {
      if (gallerySettings.open && listEl.childElementCount === 0) void refreshGallery();
    });
  }

  // examples/web/src/meshEditor.ts
  var SEL_COLOR = "#ff8c1a";
  var SEL_WIRE_COLOR = "#ff5f1f";
  var WIRE_COLOR = "#2c3038";
  var HOVER_COLOR = "#2f9bff";
  function overlayLineMaterial(color, opacity = 1) {
    return new Material({
      name: "OverlayLine",
      type: "overlay",
      baseColor: color,
      side: "double",
      depthTest: false,
      depthWrite: false,
      opacity,
      pointSize: 6
    });
  }
  function overlayPointMaterial(color, pointSize = 10) {
    return new Material({
      name: "OverlayPoint",
      type: "overlay",
      baseColor: color,
      side: "double",
      depthTest: false,
      depthWrite: false,
      opacity: 1,
      pointSize
    });
  }
  function overlayTriMaterial(color, opacity = 0.45) {
    return new Material({
      name: "OverlayTri",
      type: "overlay",
      baseColor: color,
      side: "double",
      depthTest: false,
      depthWrite: false,
      opacity
    });
  }
  function writeEditToGeometry(editMesh, meshNode, normals) {
    const posAttr = meshNode.geometry.data.attributes.position;
    const normAttr = meshNode.geometry.data.attributes.normal;
    const uvAttr = meshNode.geometry.data.attributes.uv;
    const data = {
      attributes: {
        position: { size: 3, data: editMesh.positions.slice(0, editMesh.positions.length) },
        ...normAttr ? { normal: { size: 3, data: normals } } : {},
        ...uvAttr ? {
          uv: {
            size: uvAttr.size,
            data: (() => {
              const src = uvAttr.data;
              const next2 = new Float32Array(editMesh.positions.length / 3 * uvAttr.size);
              const shared = Math.min(next2.length, src.length);
              next2.set(src.subarray(0, shared));
              return next2;
            })()
          }
        } : {}
      },
      indices: editMesh.buildRenderIndices(),
      drawMode: "triangles"
    };
    const next = new Geometry(data);
    meshNode.geometry = next;
  }
  function linesGeometryOf(editMesh, includeSelected, selected) {
    const pairs = [];
    const emitted = /* @__PURE__ */ new Set();
    const push = (u, v) => {
      const k2 = u < v ? u * 268435456 + v : v * 268435456 + u;
      if (emitted.has(k2)) return;
      emitted.add(k2);
      pairs.push(u, v);
    };
    for (const edge of editMesh.edges) {
      if (includeSelected) {
        const sel = edge.faces.some((fi) => {
          var _a3;
          return selected.has(fi) && !((_a3 = editMesh.faces[fi]) == null ? void 0 : _a3.dead);
        });
        if (!sel) continue;
      }
      push(edge.a, edge.b);
    }
    const positions = new Float32Array(pairs.length * 3);
    let k = 0;
    for (let i = 0; i < pairs.length; i++) {
      const p = editMesh.position(pairs[i]);
      positions[k++] = p.x;
      positions[k++] = p.y;
      positions[k++] = p.z;
    }
    return GeometryFactory.fromData(
      { attributes: { position: { size: 3, data: positions } }, drawMode: "lines" },
      false
    );
  }
  function pointsGeometryOf(editMesh) {
    const positions = new Float32Array(editMesh.vertexCount * 3);
    positions.set(editMesh.positions.subarray(0, editMesh.positions.length));
    return GeometryFactory.fromData(
      { attributes: { position: { size: 3, data: positions } }, drawMode: "points" },
      false
    );
  }
  function selectedTrisGeometryOf(editMesh, selected) {
    const verts = [];
    for (const fi of selected) {
      const f = editMesh.faces[fi];
      if (!f || f.dead) continue;
      verts.push(f.a, f.b, f.c);
    }
    const positions = new Float32Array(verts.length * 3);
    let k = 0;
    for (const v of verts) {
      const p = editMesh.position(v);
      positions[k++] = p.x;
      positions[k++] = p.y;
      positions[k++] = p.z;
    }
    return GeometryFactory.fromData(
      { attributes: { position: { size: 3, data: positions } }, drawMode: "triangles" },
      false
    );
  }
  var MeshEditor = class {
    constructor(options) {
      this.ray = new Ray();
      this.invWorld = new Mat4();
      this.target = null;
      this._active = false;
      this.selectMode = "face";
      this.selectedFaces = /* @__PURE__ */ new Set();
      this.selectedEdges = /* @__PURE__ */ new Set();
      this.selectedVertices = /* @__PURE__ */ new Set();
      this.selectedObjects = /* @__PURE__ */ new Set();
      this.overlays = [];
      this.undoStack = [];
      this.shiftDown = false;
      this.ctrlDown = false;
      this.metaDown = false;
      this.grab = {
        active: false,
        lastX: 0,
        lastY: 0,
        startWorld: new Mat4(),
        startHit: new Vec3(),
        vertexIds: []
      };
      this.mergeHistory = [];
      this.hoverFace = -1;
      this.hoverEdge = -1;
      this.hoverVertex = -1;
      this.hoverX = -1;
      this.hoverY = -1;
      this.hoverHit = false;
      this.handleKey = (type, code) => {
        if (code === "ShiftLeft" || code === "ShiftRight") {
          this.shiftDown = type === "down";
        }
        if (code === "ControlLeft" || code === "ControlRight") {
          this.ctrlDown = type === "down";
        }
        if (code === "MetaLeft" || code === "MetaRight") {
          this.metaDown = type === "down";
        }
        if (!this._active) return;
        if (type === "down" && code === "KeyZ" && (this.ctrlDown || this.metaDown)) {
          this.undo();
        }
      };
      this.handlePointer = (event) => {
        var _a3;
        if (!this._active || !this.target) return;
        if (((_a3 = event.raw) == null ? void 0 : _a3.deltaY) !== void 0) return;
        if (event.type === "pointerdown") {
          this.onPointerDown(event.x, event.y);
          if (this.grab.active) {
            this.options.canvas.style.cursor = "grabbing";
          }
        } else if (event.type === "pointermove") {
          if (this.grab.active) {
            this.options.canvas.style.cursor = "grabbing";
            this.onPointerDrag(event.x, event.y);
          } else {
            this.updateHover(event.x, event.y);
          }
        } else if (event.type === "pointerup") {
          if (this.grab.active) {
            this.finishGrab();
            this.hoverX = -1;
            this.hoverY = -1;
          }
          this.updateHover(event.x, event.y);
        }
      };
      this.options = options;
      this.engine = options.engine;
    }
    get active() {
      return this._active;
    }
    get selectModeValue() {
      return this.selectMode;
    }
    get vertexCount() {
      var _a3, _b;
      return (_b = (_a3 = this.target) == null ? void 0 : _a3.editMesh.vertexCount) != null ? _b : 0;
    }
    get triangleCount() {
      var _a3, _b;
      return (_b = (_a3 = this.target) == null ? void 0 : _a3.editMesh.triangleCount) != null ? _b : 0;
    }
    get editTarget() {
      return this.target;
    }
    enter() {
      var _a3, _b;
      if (this._active) return;
      this.target = null;
      const root = this.options.getActiveModelRoot();
      if (!root) {
        this.options.notify("\u8BF7\u5148\u8F7D\u5165 GLB/GLTF \u6A21\u578B\u6216\u751F\u6210\u573A\u666F\u540E\u518D\u8FDB\u5165\u7F16\u8F91\u6A21\u5F0F", true);
        return;
      }
      const visited = [];
      root.traverse((node) => {
        if (node instanceof Mesh && node.visible !== false) visited.push(node);
      });
      const first = visited.find(
        (m) => {
          var _a4, _b2;
          return m.geometry.data.drawMode !== "lines" && m.geometry.data.drawMode !== "points" && ((_b2 = (_a4 = m.geometry.data.indices) == null ? void 0 : _a4.length) != null ? _b2 : 0) >= 3 && !m.name.startsWith("ContactShadow");
        }
      );
      if (!first) {
        this.options.notify("\u573A\u666F\u91CC\u6CA1\u6709\u53EF\u7F16\u8F91\u7684\u4E09\u89D2\u7F51\u683C", true);
        return;
      }
      this.target = {
        editMesh: EditMesh.fromGeometry(first.geometry),
        meshNode: first,
        originalVertexCount: first.geometry.data.attributes.position.data.length / 3
      };
      this._active = true;
      this.options.controls.enabled = false;
      this.clearSelection();
      this.clearHover();
      this.rebuildOverlays();
      (_b = (_a3 = this.options).onActiveChanged) == null ? void 0 : _b.call(_a3, true);
      this.options.notify("\u7F16\u8F91\u6A21\u5F0F\u5DF2\u5F00\u542F\uFF1A\u70B9\u51FB\u9762/\u8FB9/\u70B9\u9009\u62E9\uFF0C\u9009\u4E2D\u540E\u62D6\u62FD\u79FB\u52A8\u6216\u4F7F\u7528\u7B97\u5B50");
    }
    exit() {
      var _a3, _b;
      if (!this._active) return;
      this.clearSelection();
      this._active = false;
      this.clearOverlays();
      this.clearHover();
      this.target = null;
      this.options.controls.enabled = true;
      (_b = (_a3 = this.options).onActiveChanged) == null ? void 0 : _b.call(_a3, false);
      this.options.notify("\u7F16\u8F91\u6A21\u5F0F\u5DF2\u9000\u51FA");
    }
    setSelectMode(mode) {
      this.selectMode = mode;
      if (this._active) {
        this.clearHover();
        this.rebuildOverlays();
      }
    }
    clearSelection() {
      this.selectedFaces.clear();
      this.selectedEdges.clear();
      this.selectedVertices.clear();
    }
    updateRay(x, y) {
      const cameraNode = this.engine.world.mainCameraNode;
      if (!cameraNode) throw new Error("\u6CA1\u6709\u4E3B\u76F8\u673A");
      cameraNode.camera.screenPointToRay(
        x,
        y,
        this.options.canvas.clientWidth,
        this.options.canvas.clientHeight,
        this.ray.origin,
        this.ray.direction
      );
    }
    pickTriangle() {
      if (!this.target) return null;
      const meshNode = this.target.meshNode;
      this.invWorld.copy(meshNode.worldMatrix).invert();
      const localOrigin = this.invWorld.transformPoint(this.ray.origin);
      const localDir = this.invWorld.transformDirection(this.ray.direction).normalize();
      const localRay = new Ray(localOrigin, localDir);
      const editMesh = this.target.editMesh;
      let best = null;
      const hit = { t: 0, u: 0, v: 0 };
      for (let fi = 0; fi < editMesh.faces.length; fi++) {
        const f = editMesh.faces[fi];
        if (f.dead) continue;
        const res = localRay.intersectTriangle(
          editMesh.position(f.a),
          editMesh.position(f.b),
          editMesh.position(f.c),
          { backfaceCulling: false, out: hit }
        );
        if (!res) continue;
        if (!best || res.t < best.t) {
          const point = localRay.at(res.t).clone();
          best = { faceId: fi, point, t: res.t };
        }
      }
      return best ? { faceId: best.faceId, point: best.point } : null;
    }
    pickEdge() {
      if (!this.target) return null;
      const meshNode = this.target.meshNode;
      this.invWorld.copy(meshNode.worldMatrix).invert();
      const localOrigin = this.invWorld.transformPoint(this.ray.origin);
      const localDir = this.invWorld.transformDirection(this.ray.direction).normalize();
      const localRay = new Ray(localOrigin, localDir);
      const editMesh = this.target.editMesh;
      const cameraNode = this.engine.world.mainCameraNode;
      if (!cameraNode) return null;
      let best = null;
      const hit = { t: 0, u: 0, v: 0 };
      for (let fi = 0; fi < editMesh.faces.length; fi++) {
        const f = editMesh.faces[fi];
        if (f.dead) continue;
        const res = localRay.intersectTriangle(
          editMesh.position(f.a),
          editMesh.position(f.b),
          editMesh.position(f.c),
          { backfaceCulling: false, out: hit }
        );
        if (!res) continue;
        const point = localRay.at(res.t).clone();
        const edges = [[f.a, f.b], [f.b, f.c], [f.c, f.a]];
        for (let e = 0; e < 3; e++) {
          const [u, v] = edges[e];
          const screenDist = this.distanceToEdgeOnScreen(point, u, v, cameraNode);
          if (best === null || screenDist < best.dist) {
            const edgeId = this.edgeIndexFor(u, v);
            if (edgeId < 0) continue;
            best = { edgeId, point, dist: screenDist };
          }
        }
      }
      return best && best.dist <= 8 ? { edgeId: best.edgeId, point: best.point } : null;
    }
    distanceToEdgeOnScreen(worldPoint, u, v, cameraNode) {
      const cam = cameraNode.camera;
      const w = this.options.canvas.clientWidth;
      const h = this.options.canvas.clientHeight;
      const project = (p2) => {
        const vp = cam.viewProjectionMatrix.transformPoint(p2);
        return {
          x: (vp.x * 0.5 + 0.5) * w,
          y: (-vp.y * 0.5 + 0.5) * h,
          z: vp.z
        };
      };
      const a = project(editMeshPos(this.target, u));
      const b = project(editMeshPos(this.target, v));
      const p = project(worldPoint);
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const len = Math.hypot(abx, aby) || 1;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / (len * len)));
      return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
    }
    edgeIndexFor(u, v) {
      var _a3;
      const key = u < v ? u * 268435456 + v : v * 268435456 + u;
      const editMesh = (_a3 = this.target) == null ? void 0 : _a3.editMesh;
      if (!editMesh) return -1;
      for (let i = 0; i < editMesh.edges.length; i++) {
        const e = editMesh.edges[i];
        const k = e.a < e.b ? e.a * 268435456 + e.b : e.b * 268435456 + e.a;
        if (k === key) return i;
      }
      return -1;
    }
    pickVertex(x, y) {
      if (!this.target) return null;
      const tri2 = this.pickTriangle();
      if (tri2) {
        const editMesh2 = this.target.editMesh;
        const f = editMesh2.faces[tri2.faceId];
        const cameraNode2 = this.engine.world.mainCameraNode;
        const cam2 = cameraNode2 == null ? void 0 : cameraNode2.camera;
        const w2 = this.options.canvas.clientWidth;
        const h2 = this.options.canvas.clientHeight;
        let best = null;
        for (const v of [f.a, f.b, f.c]) {
          const p = editMesh2.position(v);
          let screenDist = Infinity;
          if (cam2) {
            const world = this.target.meshNode.worldMatrix.transformPoint(p);
            const vp = cam2.viewProjectionMatrix.transformPoint(world);
            const sx = (vp.x * 0.5 + 0.5) * w2;
            const sy = (-vp.y * 0.5 + 0.5) * h2;
            screenDist = Math.hypot(sx - x, sy - y);
          }
          if (screenDist <= 16 && (best === null || screenDist < best.dist)) {
            best = { vertexId: v, dist: screenDist };
          }
        }
        if (best) return { vertexId: best.vertexId, point: editMesh2.position(best.vertexId) };
      }
      const editMesh = this.target.editMesh;
      const meshNode = this.target.meshNode;
      const cameraNode = this.engine.world.mainCameraNode;
      if (!cameraNode) return null;
      const cam = cameraNode.camera;
      const w = this.options.canvas.clientWidth;
      const h = this.options.canvas.clientHeight;
      let fallback = null;
      for (let v = 0; v < editMesh.vertexCount; v++) {
        const world = meshNode.worldMatrix.transformPoint(editMesh.position(v));
        const vp = cam.viewProjectionMatrix.transformPoint(world);
        if (vp.z < 0 || vp.z > 1.05) continue;
        const sx = (vp.x * 0.5 + 0.5) * w;
        const sy = (-vp.y * 0.5 + 0.5) * h;
        const dist = Math.hypot(sx - x, sy - y);
        if (fallback === null || dist < fallback.dist) fallback = { vertexId: v, dist };
      }
      return fallback && fallback.dist <= 16 ? { vertexId: fallback.vertexId, point: editMesh.position(fallback.vertexId) } : null;
    }
    updateHover(x, y) {
      var _a3, _b, _c;
      if (!this.target) return;
      if (Math.hypot(x - this.hoverX, y - this.hoverY) < 4 && this.hoverX >= 0) return;
      this.hoverX = x;
      this.hoverY = y;
      this.updateRay(x, y);
      let hit = false;
      const mode = this.selectMode;
      if (mode === "face") {
        const tri2 = this.pickTriangle();
        const group = tri2 ? this.coplanarGroupOf(tri2.faceId) : null;
        const first = group ? (_a3 = group.values().next().value) != null ? _a3 : -1 : -1;
        hit = tri2 !== null;
        const changed = first !== this.hoverFace;
        this.hoverFace = first;
        this.hoverEdge = -1;
        this.hoverVertex = -1;
        if (changed) this.rebuildOverlays();
      } else if (mode === "edge") {
        const edge = this.pickEdge();
        hit = edge !== null;
        const id = (_b = edge == null ? void 0 : edge.edgeId) != null ? _b : -1;
        const changed = id !== this.hoverEdge;
        this.hoverEdge = id;
        this.hoverFace = -1;
        this.hoverVertex = -1;
        if (changed) this.rebuildOverlays();
      } else if (mode === "vertex") {
        const vert = this.pickVertex(x, y);
        hit = vert !== null;
        const id = (_c = vert == null ? void 0 : vert.vertexId) != null ? _c : -1;
        const changed = id !== this.hoverVertex;
        this.hoverVertex = id;
        this.hoverFace = -1;
        this.hoverEdge = -1;
        if (changed) this.rebuildOverlays();
      } else {
        hit = this.findObjectMeshAt(x, y) !== null;
        this.hoverFace = -1;
        this.hoverEdge = -1;
        this.hoverVertex = -1;
      }
      this.options.canvas.style.cursor = hit ? "pointer" : "default";
      this.hoverHit = hit;
    }
    clearHover() {
      this.hoverFace = -1;
      this.hoverEdge = -1;
      this.hoverVertex = -1;
      this.hoverHit = false;
      this.hoverX = -1;
      this.hoverY = -1;
      this.options.canvas.style.cursor = "default";
    }
    onPointerDown(x, y) {
      this.updateRay(x, y);
      if (this.selectMode === "object") {
        this.pickObjectAt(x, y);
        return;
      }
      if (this.selectMode === "face") {
        const hit2 = this.pickTriangle();
        if (!hit2) {
          if (!this.shift()) this.clearSelection();
          return;
        }
        const group = new Set(this.coplanarGroupOf(hit2.faceId));
        if (this.shift()) {
          for (const fi of group) this.selectedFaces.add(fi);
        } else {
          this.selectedFaces.clear();
          for (const fi of group) this.selectedFaces.add(fi);
        }
        this.beginGrabFromFace(hit2.point, group);
        this.rebuildOverlays();
        return;
      }
      if (this.selectMode === "edge") {
        const hit2 = this.pickEdge();
        if (!hit2) {
          if (!this.shift()) this.clearSelection();
          return;
        }
        if (this.shift()) this.selectedEdges.add(hit2.edgeId);
        else {
          this.selectedEdges.clear();
          this.selectedEdges.add(hit2.edgeId);
        }
        this.beginGrabFromVertices([this.target.editMesh.edges[hit2.edgeId].a, this.target.editMesh.edges[hit2.edgeId].b], hit2.point);
        this.rebuildOverlays();
        return;
      }
      const hit = this.pickVertex(x, y);
      if (!hit) {
        if (!this.shift()) this.clearSelection();
        return;
      }
      if (this.shift()) this.selectedVertices.add(hit.vertexId);
      else {
        this.selectedVertices.clear();
        this.selectedVertices.add(hit.vertexId);
      }
      this.beginGrabFromVertices([hit.vertexId], hit.point);
      this.rebuildOverlays();
    }
    shift() {
      return this.shiftDown;
    }
    findObjectMeshAt(x, y) {
      var _a3;
      this.updateRay(x, y);
      const root = this.options.getActiveModelRoot();
      if (!root) return null;
      const meshes = [];
      root.traverse((node) => {
        if (node instanceof Mesh) meshes.push(node);
      });
      let best = null;
      const hit = { t: 0, u: 0, v: 0 };
      for (const mesh of meshes) {
        const geometry = mesh.geometry;
        const attr2 = geometry.data.attributes.position;
        const indices = geometry.data.indices;
        if (!attr2 || !indices || indices.length < 3) continue;
        const inv = new Mat4().copy(mesh.worldMatrix).invert();
        const localRay = new Ray(
          inv.transformPoint(this.ray.origin),
          inv.transformDirection(this.ray.direction).normalize()
        );
        let closest = Infinity;
        for (let i = 0; i < indices.length; i += 3) {
          const res = localRay.intersectTriangle(
            vecFromAttr(attr2, indices[i]),
            vecFromAttr(attr2, indices[i + 1]),
            vecFromAttr(attr2, indices[i + 2]),
            { backfaceCulling: false, out: hit }
          );
          if (res && res.t < closest) closest = res.t;
        }
        if (closest === Infinity) continue;
        if (!best || closest < best.dist) best = { mesh, dist: closest };
      }
      return (_a3 = best == null ? void 0 : best.mesh) != null ? _a3 : null;
    }
    pickObjectAt(x, y) {
      const mesh = this.findObjectMeshAt(x, y);
      if (!mesh) {
        if (!this.shift()) {
          this.selectedObjects.clear();
          this.rebuildOverlays();
        }
        return;
      }
      if (this.shift()) {
        if (this.selectedObjects.has(mesh)) this.selectedObjects.delete(mesh);
        else this.selectedObjects.add(mesh);
      } else {
        this.selectedObjects.clear();
        this.selectedObjects.add(mesh);
      }
      this.rebuildOverlays();
    }
    duplicateSelected() {
      var _a3;
      if (!this.selectedObjects.size) {
        this.options.notify("\u8BF7\u5148\u5728\u300C\u5BF9\u8C61\u300D\u6A21\u5F0F\u9009\u4E2D\u4E00\u4E2A\u5BF9\u8C61", true);
        return;
      }
      const copies = [];
      for (const mesh of this.selectedObjects) {
        const attr2 = mesh.geometry.data.attributes.position;
        const indices = mesh.geometry.data.indices;
        if (!attr2 || !indices) continue;
        const positions = new Float32Array(attr2.data.length);
        positions.set(attr2.data);
        const outIndices = new Uint32Array(indices.length);
        outIndices.set(indices);
        const copy = new Mesh(
          GeometryFactory.fromData(
            { attributes: { position: { size: 3, data: positions } }, indices: outIndices, drawMode: "triangles" },
            true
          ),
          mesh.material.clone(),
          `${mesh.name}-Copy-${Date.now().toString(36)}`
        );
        copy.transform.setPosition(
          mesh.transform.position.x + 1.5,
          mesh.transform.position.y,
          mesh.transform.position.z
        );
        ((_a3 = mesh.parent) != null ? _a3 : this.options.sceneRoot).add(copy);
        copies.push(copy);
      }
      if (!copies.length) return;
      this.rebuildOverlays();
      this.options.notify(`\u5DF2\u590D\u5236 ${copies.length} \u4E2A\u5BF9\u8C61\uFF08+X \u504F\u79FB 1.5\uFF09`);
    }
    mergeSelected() {
      var _a3;
      if (this.selectedObjects.size < 2) {
        this.options.notify("\u8BF7\u5148\u5728\u300C\u5BF9\u8C61\u300D\u6A21\u5F0F\u9009\u4E2D\u81F3\u5C11 2 \u4E2A\u5BF9\u8C61\uFF08Shift \u591A\u9009\uFF09", true);
        return;
      }
      const parts = [...this.selectedObjects].map((mesh) => ({
        mesh,
        matrix: mesh.worldMatrix.clone(),
        material: mesh.material
      }));
      const root = parts[0].mesh.parent;
      if (!root) return;
      let vertexTotal = 0;
      let indexTotal = 0;
      for (const p of parts) {
        vertexTotal += p.mesh.geometry.data.attributes.position.data.length / 3;
        indexTotal += p.mesh.geometry.data.indices.length;
      }
      const positions = new Float32Array(vertexTotal * 3);
      const indices = new Uint32Array(indexTotal);
      let vOff = 0;
      let iOff = 0;
      for (const p of parts) {
        const attr2 = p.mesh.geometry.data.attributes.position;
        const srcIndices = p.mesh.geometry.data.indices;
        const count2 = attr2.data.length / 3;
        for (let v = 0; v < count2; v++) {
          const world = p.matrix.transformPoint(vecFromAttr(attr2, v));
          positions[(vOff + v) * 3] = world.x;
          positions[(vOff + v) * 3 + 1] = world.y;
          positions[(vOff + v) * 3 + 2] = world.z;
        }
        for (let i = 0; i < srcIndices.length; i++) {
          indices[iOff + i] = srcIndices[i] + vOff;
        }
        vOff += count2;
        iOff += srcIndices.length;
      }
      const merged = new Mesh(
        GeometryFactory.fromData(
          { attributes: { position: { size: 3, data: positions } }, indices, drawMode: "triangles" },
          true
        ),
        parts[0].material.clone(),
        `Merged-${Date.now().toString(36)}`
      );
      merged.transform.setPosition(0, 0, 0);
      root.add(merged);
      for (const p of parts) {
        (_a3 = p.mesh.parent) == null ? void 0 : _a3.remove(p.mesh);
      }
      this.mergeHistory.push({ merged, parts });
      this.selectedObjects.clear();
      this.selectedObjects.add(merged);
      this.rebuildOverlays();
      this.options.notify(`\u5DF2\u7EC4\u5408 ${parts.length} \u4E2A\u5BF9\u8C61\u4E3A 1 \u4E2A`);
    }
    unmergeLast() {
      const entry = this.mergeHistory.pop();
      if (!entry) {
        this.options.notify("\u6CA1\u6709\u53EF\u53D6\u6D88\u7684\u7EC4\u5408", true);
        return;
      }
      const root = entry.merged.parent;
      if (root) root.remove(entry.merged);
      for (const p of entry.parts) {
        root == null ? void 0 : root.add(p.mesh);
      }
      this.selectedObjects.clear();
      for (const p of entry.parts) this.selectedObjects.add(p.mesh);
      this.rebuildOverlays();
      this.options.notify(`\u5DF2\u53D6\u6D88\u7EC4\u5408\uFF1A\u6062\u590D ${entry.parts.length} \u4E2A\u5BF9\u8C61`);
    }
    coplanarGroupOf(faceId) {
      var _a3;
      const editMesh = (_a3 = this.target) == null ? void 0 : _a3.editMesh;
      if (!editMesh) return [];
      return selectCoplanarFaces(editMesh, faceId);
    }
    beginGrabFromFace(startLocalPoint, faceGroup) {
      if (!this.target) return;
      const editMesh = this.target.editMesh;
      const verts = /* @__PURE__ */ new Set();
      for (const fi of faceGroup) {
        const f = editMesh.faces[fi];
        if (!f || f.dead) continue;
        verts.add(f.a);
        verts.add(f.b);
        verts.add(f.c);
      }
      for (const v of verts) this.selectedVertices.add(v);
      this.beginGrabFromVertices([...verts], startLocalPoint);
    }
    beginGrabFromVertices(vertexIds, startLocalPoint) {
      if (!this.target) return;
      this.pushUndo("\u79FB\u52A8\u9876\u70B9");
      const worldPoint = this.target.meshNode.worldMatrix.transformPoint(startLocalPoint).clone();
      this.grab = {
        active: true,
        lastX: 0,
        lastY: 0,
        startWorld: this.target.meshNode.worldMatrix.clone(),
        startHit: worldPoint,
        vertexIds
      };
      this.options.controls.enabled = false;
    }
    onPointerDrag(x, y) {
      if (!this.grab.active || !this.target) return;
      if (this.grab.lastX === 0 && this.grab.lastY === 0) {
        this.grab.lastX = x;
        this.grab.lastY = y;
        this.updateRay(x, y);
        return;
      }
      this.grab.lastX = x;
      this.grab.lastY = y;
      this.updateRay(x, y);
      const planePoint = this.grab.startHit.clone();
      const cameraNode = this.engine.world.mainCameraNode;
      if (!cameraNode) return;
      const cam = cameraNode.camera;
      const invView = cam.viewMatrix.clone().invert();
      const normal = new Vec3(-invView.elements[8], -invView.elements[9], -invView.elements[10]).normalize();
      const denom = this.ray.direction.dot(normal);
      if (Math.abs(denom) < 1e-6) return;
      const t = planePoint.clone().sub(this.ray.origin).dot(normal) / denom;
      const worldNow = this.ray.at(t);
      const startWorldInv = this.grab.startWorld.clone().invert();
      const startLocal = startWorldInv.transformPoint(this.grab.startHit);
      const nowLocal = startWorldInv.transformPoint(worldNow);
      const delta = nowLocal.clone().sub(startLocal);
      const moveMatrix = new Mat4().compose(
        delta,
        new Quat(),
        new Vec3(1, 1, 1)
      );
      applyTransformToVertices(this.target.editMesh, this.grab.vertexIds, moveMatrix);
      this.syncTargetGeometry();
      this.rebuildOverlays();
    }
    finishGrab() {
      this.grab.active = false;
      this.grab.vertexIds = [];
      if (this._active) this.options.controls.enabled = false;
      else this.options.controls.enabled = true;
    }
    extrudeFaces() {
      if (!this.target || !this.selectedFaces.size) return;
      this.pushUndo("\u6324\u51FA\u9762");
      const result = extrudeFaces(this.target.editMesh, new Set(this.selectedFaces));
      this.clearSelection();
      if (result) {
        for (const fi of result.sideFaceIds) this.selectedFaces.add(fi);
        for (const c of result.clonedVertices) this.selectedVertices.add(c);
      }
      this.syncTargetGeometry();
      this.rebuildOverlays();
      this.options.notify("\u5DF2\u6324\u51FA\u9009\u4E2D\u9762\uFF1A\u73B0\u5728\u53EF\u4EE5\u76F4\u63A5\u62D6\u62FD\u62C9\u51FA\u5916\u58F3");
    }
    subdivideFaces() {
      if (!this.target || !this.selectedFaces.size) return;
      this.pushUndo("\u7EC6\u5206\u9762");
      subdivideFaces(this.target.editMesh, new Set(this.selectedFaces));
      this.clearSelection();
      this.syncTargetGeometry();
      this.rebuildOverlays();
      this.options.notify("\u5DF2\u7EC6\u5206\u9009\u4E2D\u9762");
    }
    deleteFaces() {
      if (!this.target || !this.selectedFaces.size) return;
      this.pushUndo("\u5220\u9664\u9762");
      deleteFacesMesh(this.target.editMesh, new Set(this.selectedFaces));
      this.clearSelection();
      this.syncTargetGeometry();
      this.rebuildOverlays();
      this.options.notify("\u5DF2\u5220\u9664\u9009\u4E2D\u9762");
    }
    deleteVertices() {
      if (!this.target || !this.selectedVertices.size) return;
      this.pushUndo("\u5220\u9664\u9876\u70B9");
      const removed = deleteVerticesMesh(this.target.editMesh, new Set(this.selectedVertices));
      this.clearSelection();
      this.syncTargetGeometry();
      this.rebuildOverlays();
      this.options.notify(`\u5DF2\u5220\u9664\u9009\u4E2D\u9876\u70B9\uFF1A\u79FB\u9664 ${removed} \u4E2A\u4E09\u89D2\u9762`);
    }
    seedNormals() {
      if (!this.target) return;
      const normals = recomputeNormals(this.target.editMesh);
      const ids = this.selectedVertices.size ? [...this.selectedVertices] : [...Array(this.target.editMesh.vertexCount).keys()];
      for (const v of ids) {
        if (this.target.editMesh.customNormals.has(v)) continue;
        this.target.editMesh.customNormals.set(
          v,
          new Vec3(normals[v * 3], normals[v * 3 + 1], normals[v * 3 + 2])
        );
      }
    }
    rotateNormals(angle) {
      if (!this.target) return;
      this.seedNormals();
      const cameraNode = this.engine.world.mainCameraNode;
      if (!cameraNode) return;
      const invView = cameraNode.camera.viewMatrix.clone().invert();
      const viewAxis = new Vec3(-invView.elements[8], -invView.elements[9], -invView.elements[10]).normalize();
      const ids = this.selectedVertices.size ? [...this.selectedVertices] : [...Array(this.target.editMesh.vertexCount).keys()];
      rotateNormals(this.target.editMesh, ids, viewAxis, angle);
      this.pushUndo("\u65CB\u8F6C\u6CD5\u7EBF");
      this.syncTargetGeometry();
    }
    resetNormals() {
      if (!this.target) return;
      this.pushUndo("\u91CD\u7F6E\u6CD5\u7EBF");
      this.target.editMesh.customNormals.clear();
      this.syncTargetGeometry();
      this.options.notify("\u5DF2\u91CD\u7F6E\u6CD5\u7EBF\u4E3A\u81EA\u52A8\u8BA1\u7B97");
    }
    weld(eps = 1e-5) {
      if (!this.target) return;
      this.pushUndo("\u710A\u63A5\u9876\u70B9");
      const merged = weldVertices(this.target.editMesh, eps, void 0);
      this.clearSelection();
      this.syncTargetGeometry();
      this.rebuildOverlays();
      this.options.notify(`\u710A\u63A5\u5B8C\u6210\uFF1A\u5408\u5E76 ${merged} \u4E2A\u9876\u70B9`);
    }
    undo() {
      if (!this.target || !this.undoStack.length) return;
      const entry = this.undoStack.pop();
      this.target.editMesh.restore(entry.snapshot);
      this.clearSelection();
      this.syncTargetGeometry();
      this.rebuildOverlays();
      this.options.notify(`\u5DF2\u64A4\u9500\uFF1A${entry.label}`);
    }
    pushUndo(label) {
      if (!this.target) return;
      this.undoStack.push({ snapshot: this.target.editMesh.snapshot(), label });
      if (this.undoStack.length > 32) this.undoStack.shift();
    }
    syncTargetGeometry() {
      if (!this.target) return;
      const normals = recomputeNormals(this.target.editMesh);
      writeEditToGeometry(this.target.editMesh, this.target.meshNode, normals);
    }
    clearOverlays() {
      var _a3;
      for (const mesh of this.overlays) {
        (_a3 = mesh.parent) == null ? void 0 : _a3.remove(mesh);
      }
      this.overlays = [];
    }
    rebuildOverlays() {
      this.clearOverlays();
      if (!this.target || !this._active) return;
      const editMesh = this.target.editMesh;
      const renderer = this.options.renderer;
      const parent = this.target.meshNode;
      {
        const geo = linesGeometryOf(editMesh, false, /* @__PURE__ */ new Set());
        const mesh = new Mesh(geo, overlayLineMaterial(WIRE_COLOR, 0.6), "EditorWireframe");
        mesh.renderOrder = 100;
        parent.add(mesh);
        this.overlays.push(mesh);
      }
      if (this.selectedFaces.size) {
        const geo = selectedTrisGeometryOf(editMesh, this.selectedFaces);
        const mesh = new Mesh(geo, overlayTriMaterial(SEL_COLOR, 0.45), "EditorSelectedFaces");
        mesh.renderOrder = 101;
        parent.add(mesh);
        this.overlays.push(mesh);
        const edgeGeo = linesGeometryOf(editMesh, true, this.selectedFaces);
        const edgeMesh = new Mesh(edgeGeo, overlayLineMaterial(SEL_WIRE_COLOR, 1), "EditorSelectedEdges");
        edgeMesh.renderOrder = 102;
        parent.add(edgeMesh);
        this.overlays.push(edgeMesh);
      }
      {
        const geo = pointsGeometryOf(editMesh);
        const selected = this.selectedVertices.size ? this.selectedVertices : /* @__PURE__ */ new Set();
        const mesh = new Mesh(geo, overlayPointMaterial(WIRE_COLOR, 6), "EditorVertices");
        mesh.renderOrder = 103;
        parent.add(mesh);
        this.overlays.push(mesh);
        if (selected.size) {
          const verts = new Float32Array(selected.size * 3);
          let k = 0;
          for (const v of selected) {
            const p = editMesh.position(v);
            verts[k++] = p.x;
            verts[k++] = p.y;
            verts[k++] = p.z;
          }
          const selGeo = GeometryFactory.fromData(
            { attributes: { position: { size: 3, data: verts } }, drawMode: "points" },
            false
          );
          const selMesh = new Mesh(selGeo, overlayPointMaterial(SEL_COLOR, 12), "EditorSelectedVertices");
          selMesh.renderOrder = 104;
          parent.add(selMesh);
          this.overlays.push(selMesh);
        }
      }
      if (this.hoverFace >= 0) {
        const group = new Set(this.coplanarGroupOf(this.hoverFace));
        const geo = selectedTrisGeometryOf(editMesh, group);
        const mesh = new Mesh(geo, overlayTriMaterial(HOVER_COLOR, 0.28), "EditorHoverFaces");
        mesh.renderOrder = 99;
        parent.add(mesh);
        this.overlays.push(mesh);
      }
      if (this.hoverEdge >= 0) {
        const e = editMesh.edges[this.hoverEdge];
        if (e) {
          const p1 = editMesh.position(e.a);
          const p2 = editMesh.position(e.b);
          const geo = GeometryFactory.fromData(
            { attributes: { position: { size: 3, data: new Float32Array([p1.x, p1.y, p1.z, p2.x, p2.y, p2.z]) } }, drawMode: "lines" },
            false
          );
          const mesh = new Mesh(geo, overlayLineMaterial(HOVER_COLOR, 1), "EditorHoverEdge");
          mesh.renderOrder = 99;
          parent.add(mesh);
          this.overlays.push(mesh);
        }
      }
      if (this.hoverVertex >= 0) {
        const p = editMesh.position(this.hoverVertex);
        const geo = GeometryFactory.fromData(
          { attributes: { position: { size: 3, data: new Float32Array([p.x, p.y, p.z]) } }, drawMode: "points" },
          false
        );
        const mesh = new Mesh(geo, overlayPointMaterial(HOVER_COLOR, 13), "EditorHoverVertex");
        mesh.renderOrder = 99;
        parent.add(mesh);
        this.overlays.push(mesh);
      }
      void renderer;
    }
  };
  function editMeshPos(target, v) {
    return target.editMesh.position(v);
  }
  function vecFromAttr(attr2, v) {
    return new Vec3(attr2.data[v * 3], attr2.data[v * 3 + 1], attr2.data[v * 3 + 2]);
  }
  function setupMeshEditorPanel(options) {
    const editor = new MeshEditor(options);
    options.engine.onPointer.push(editor.handlePointer);
    options.engine.onKey.push(editor.handleKey);
    return editor;
  }

  // examples/web/src/layers.ts
  var MAX_SPLIT_PARTS = 200;
  var MAX_SPLIT_VERTICES = 6e5;
  var WELD_SCALE = 1e4;
  function triangleCount(mesh) {
    const indices = mesh.geometry.data.indices;
    return indices ? Math.floor(indices.length / 3) : 0;
  }
  function splitLooseParts(mesh) {
    var _a3;
    const geometry = mesh.geometry;
    const position = geometry.data.attributes.position;
    const indices = geometry.data.indices;
    if (!position || !indices || indices.length < 6) {
      throw new Error("\u8BE5\u56FE\u5C42\u6CA1\u6709\u53EF\u5206\u5272\u7684\u4E09\u89D2\u7F51\u683C");
    }
    const vertexCount = (_a3 = geometry.data.vertexCount) != null ? _a3 : Math.floor(position.data.length / position.size);
    if (vertexCount > MAX_SPLIT_VERTICES) {
      throw new Error(`\u7F51\u683C\u8FC7\u5927\uFF08${vertexCount.toLocaleString()} \u9876\u70B9\uFF09\uFF0C\u6682\u4E0D\u652F\u6301\u5206\u5272`);
    }
    const welded = new Uint32Array(vertexCount);
    const keyToVertex = /* @__PURE__ */ new Map();
    for (let v = 0; v < vertexCount; v++) {
      const x = Math.round(position.data[v * position.size] * WELD_SCALE);
      const y = Math.round(position.data[v * position.size + 1] * WELD_SCALE);
      const z = Math.round(position.data[v * position.size + 2] * WELD_SCALE);
      const key = `${x},${y},${z}`;
      const existing = keyToVertex.get(key);
      if (existing === void 0) {
        keyToVertex.set(key, v);
        welded[v] = v;
      } else {
        welded[v] = existing;
      }
    }
    const parent = new Uint32Array(vertexCount);
    for (let i = 0; i < vertexCount; i++) parent[i] = i;
    const find = (value) => {
      let root = value;
      while (parent[root] !== root) root = parent[root];
      while (parent[value] !== root) {
        const next = parent[value];
        parent[value] = root;
        value = next;
      }
      return root;
    };
    const union = (a, b) => {
      const rootA = find(welded[a]);
      const rootB = find(welded[b]);
      if (rootA !== rootB) parent[rootB] = rootA;
    };
    const triangles = indices.length / 3;
    for (let t = 0; t < triangles; t++) {
      union(indices[t * 3], indices[t * 3 + 1]);
      union(indices[t * 3 + 1], indices[t * 3 + 2]);
    }
    const groups = /* @__PURE__ */ new Map();
    for (let t = 0; t < triangles; t++) {
      const root = find(welded[indices[t * 3]]);
      let list = groups.get(root);
      if (!list) {
        list = [];
        groups.set(root, list);
      }
      list.push(indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]);
    }
    if (groups.size <= 1) return 0;
    if (groups.size > MAX_SPLIT_PARTS) {
      throw new Error(`\u5206\u5272\u7ED3\u679C\u8FC7\u591A\uFF08${groups.size} \u4E2A\u90E8\u4EF6\uFF09\uFF0C\u8BF7\u5148\u7B80\u5316\u7F51\u683C`);
    }
    const parentNode = mesh.parent;
    if (!parentNode) throw new Error("\u8BE5\u56FE\u5C42\u4E0D\u5728\u573A\u666F\u4E2D\uFF0C\u65E0\u6CD5\u5206\u5272");
    const customName = typeof mesh.userData.layerName === "string" ? mesh.userData.layerName : "";
    const baseName = (customName || mesh.name).replace(/\s*·\s*部件\s*\d+$/, "");
    let partIndex = 0;
    for (const triangleList of groups.values()) {
      partIndex += 1;
      const partGeometry = new Geometry({
        ...geometry.data,
        indices: new Uint32Array(triangleList)
      });
      const part = new Mesh(partGeometry, mesh.material, `${baseName} \xB7 \u90E8\u4EF6 ${partIndex}`);
      part.visible = mesh.visible;
      part.transform.position.copy(mesh.transform.position);
      part.transform.rotation.copy(mesh.transform.rotation);
      part.transform.scale.copy(mesh.transform.scale);
      part.transform.markDirty();
      parentNode.add(part);
    }
    parentNode.remove(mesh);
    return groups.size;
  }
  function setupLayersPanel(options) {
    const list = document.getElementById("layer-list");
    const refreshButton = document.getElementById("layers-refresh");
    const splitButton = document.getElementById("layer-split");
    const materialWindow = document.getElementById("material-window");
    const materialClose = document.getElementById("material-close");
    const materialHead = materialWindow == null ? void 0 : materialWindow.querySelector(".mat-head");
    const colorInput = document.getElementById("mat-color");
    const emissiveInput = document.getElementById("mat-emissive");
    const metallicInput = document.getElementById("mat-metallic");
    const metallicValue = document.getElementById("mat-metallic-value");
    const roughnessInput = document.getElementById("mat-roughness");
    const roughnessValue = document.getElementById("mat-roughness-value");
    const emissiveIntensityInput = document.getElementById("mat-emissive-intensity");
    const emissiveIntensityValue = document.getElementById("mat-emissive-value");
    const opacityInput = document.getElementById("mat-opacity");
    const opacityValue = document.getElementById("mat-opacity-value");
    if (!list) return { refresh: () => {
    } };
    let selected = null;
    let previewEngine = null;
    let previewSphere = null;
    let previewPending = false;
    async function ensurePreview() {
      var _a3;
      if (previewEngine || previewPending) return;
      if (!document.getElementById("material-preview")) return;
      previewPending = true;
      try {
        installXiaomoVmm();
        const engine2 = createEngine({
          canvasId: "material-preview",
          antialias: true,
          maxPixelRatio: 2,
          frustumCulling: false,
          fixedSize: { width: 234, height: 126 }
        });
        await engine2.init();
        engine2.world.clearColor = Color.fromString("#14181e");
        engine2.world.ambientIntensity = 0.32;
        engine2.createDefaultScene({
          fov: 32,
          position: new Vec3(0, 0.45, 3.1),
          target: new Vec3(0, 0, 0)
        });
        const sphere2 = new Mesh(
          GeometryFactory.sphere(1, 48, 32),
          (_a3 = selected == null ? void 0 : selected.node.material) != null ? _a3 : new Material({ baseColor: "#9aa4b2", roughness: 0.6 }),
          "MaterialPreview"
        );
        engine2.addMesh(sphere2);
        engine2.onUpdate((deltaTime) => {
          sphere2.transform.rotateY(deltaTime * 0.5);
        });
        engine2.start();
        previewEngine = engine2;
        previewSphere = sphere2;
        if (selected) sphere2.material = selected.node.material;
      } catch (e) {
        options.notify("\u6750\u8D28\u9884\u89C8\u521D\u59CB\u5316\u5931\u8D25", true);
      } finally {
        previewPending = false;
      }
    }
    const toHex = (color) => `#${color.getHex().toString(16).padStart(6, "0")}`;
    const formatNumber = (value) => value.toFixed(2);
    function syncMaterial(layer) {
      if (!materialWindow) return;
      if (!layer) {
        materialWindow.hidden = true;
        return;
      }
      const material = layer.node.material;
      materialWindow.hidden = false;
      void ensurePreview();
      if (previewSphere) previewSphere.material = material;
      if (colorInput) colorInput.value = toHex(material.baseColor);
      if (emissiveInput) emissiveInput.value = toHex(material.emissive);
      if (metallicInput) metallicInput.value = String(material.metallic);
      if (metallicValue) metallicValue.textContent = formatNumber(material.metallic);
      if (roughnessInput) roughnessInput.value = String(material.roughness);
      if (roughnessValue) roughnessValue.textContent = formatNumber(material.roughness);
      if (emissiveIntensityInput) emissiveIntensityInput.value = String(material.emissiveIntensity);
      if (emissiveIntensityValue) emissiveIntensityValue.textContent = formatNumber(material.emissiveIntensity);
      if (opacityInput) opacityInput.value = String(material.opacity);
      if (opacityValue) opacityValue.textContent = formatNumber(material.opacity);
    }
    function editMaterial(edit) {
      if (!selected) return;
      let material = selected.node.material;
      const shared = options.getLayers().filter((layer) => layer.node.material === material).length > 1;
      if (shared) {
        material = material.clone();
        selected.node.material = material;
        if (previewSphere) previewSphere.material = material;
      }
      edit(material);
      material.markDirty();
    }
    function setSelected(layer) {
      selected = layer;
      for (const row of Array.from(list.children)) {
        const element = row;
        element.classList.toggle("selected", element.dataset.layerId === (layer == null ? void 0 : layer.node.id));
      }
      syncMaterial(layer);
    }
    function startRename(layer, nameEl) {
      const input = document.createElement("input");
      input.type = "text";
      input.className = "layer-rename";
      input.value = layer.name;
      input.maxLength = 48;
      nameEl.replaceWith(input);
      input.focus();
      input.select();
      let finished = false;
      const finish = (save) => {
        if (finished) return;
        finished = true;
        const value = input.value.trim();
        if (save && value) {
          layer.node.userData.layerName = value;
          layer.name = value;
        }
        input.replaceWith(nameEl);
        nameEl.textContent = layer.name;
        nameEl.title = layer.name;
      };
      input.addEventListener("pointerdown", (event) => event.stopPropagation());
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        }
      });
      input.addEventListener("blur", () => finish(true));
    }
    function refresh() {
      list.textContent = "";
      const layers = options.getLayers();
      if (selected && !layers.some((layer) => layer.node === (selected == null ? void 0 : selected.node))) {
        setSelected(null);
      }
      if (layers.length === 0) {
        const empty = document.createElement("div");
        empty.id = "layers-empty";
        empty.textContent = "\u6682\u65E0\u53EF\u7F16\u8F91\u56FE\u5C42";
        list.appendChild(empty);
        return;
      }
      for (const layer of layers) {
        const row = document.createElement("div");
        row.className = "layer-row";
        row.dataset.layerId = layer.node.id;
        row.classList.toggle("selected", layer.node === (selected == null ? void 0 : selected.node));
        const toggle = document.createElement("input");
        toggle.type = "checkbox";
        toggle.checked = layer.node.visible;
        toggle.title = layer.node.visible ? "\u9690\u85CF\u56FE\u5C42" : "\u663E\u793A\u56FE\u5C42";
        toggle.addEventListener("click", (event) => event.stopPropagation());
        toggle.addEventListener("change", () => {
          layer.node.setVisible(toggle.checked);
          layer.node.userData.layerHiddenByUser = !toggle.checked;
          toggle.title = toggle.checked ? "\u9690\u85CF\u56FE\u5C42" : "\u663E\u793A\u56FE\u5C42";
        });
        const name = document.createElement("span");
        name.className = "layer-name";
        name.textContent = layer.name;
        name.title = `${layer.name}\uFF08\u53CC\u51FB\u91CD\u547D\u540D\uFF09`;
        name.addEventListener("dblclick", (event) => {
          event.stopPropagation();
          startRename(layer, name);
        });
        const meta = document.createElement("span");
        meta.className = "layer-meta";
        meta.textContent = `${triangleCount(layer.node).toLocaleString()} \u9762`;
        row.append(toggle, name, meta);
        row.addEventListener("click", () => setSelected(layer));
        list.appendChild(row);
      }
    }
    colorInput == null ? void 0 : colorInput.addEventListener("input", () => {
      editMaterial((material) => material.setBaseColor(colorInput.value));
    });
    emissiveInput == null ? void 0 : emissiveInput.addEventListener("input", () => {
      editMaterial((material) => material.emissive.copy(Color.fromString(emissiveInput.value)));
    });
    metallicInput == null ? void 0 : metallicInput.addEventListener("input", () => {
      const value = Number(metallicInput.value);
      if (metallicValue) metallicValue.textContent = formatNumber(value);
      editMaterial((material) => {
        material.metallic = value;
      });
    });
    roughnessInput == null ? void 0 : roughnessInput.addEventListener("input", () => {
      const value = Number(roughnessInput.value);
      if (roughnessValue) roughnessValue.textContent = formatNumber(value);
      editMaterial((material) => {
        material.roughness = value;
      });
    });
    emissiveIntensityInput == null ? void 0 : emissiveIntensityInput.addEventListener("input", () => {
      const value = Number(emissiveIntensityInput.value);
      if (emissiveIntensityValue) emissiveIntensityValue.textContent = formatNumber(value);
      editMaterial((material) => {
        material.emissiveIntensity = value;
      });
    });
    opacityInput == null ? void 0 : opacityInput.addEventListener("input", () => {
      const value = Number(opacityInput.value);
      if (opacityValue) opacityValue.textContent = formatNumber(value);
      editMaterial((material) => {
        material.setOpacity(value);
        material.alphaMode = value < 1 ? "blend" : "opaque";
        material.depthWrite = value >= 1;
      });
    });
    materialClose == null ? void 0 : materialClose.addEventListener("click", () => {
      if (materialWindow) materialWindow.hidden = true;
    });
    materialHead == null ? void 0 : materialHead.addEventListener("pointerdown", (event) => {
      if (!materialWindow || !materialHead || event.target.closest(".mat-close")) return;
      event.preventDefault();
      const handle = materialHead;
      const rect = materialWindow.getBoundingClientRect();
      const offsetX = event.clientX - rect.left;
      const offsetY = event.clientY - rect.top;
      materialWindow.style.left = `${rect.left}px`;
      materialWindow.style.top = `${rect.top}px`;
      materialWindow.style.right = "auto";
      materialWindow.style.bottom = "auto";
      const onMove = (moveEvent) => {
        if (!materialWindow) return;
        const maxX = window.innerWidth - materialWindow.offsetWidth;
        const maxY = window.innerHeight - materialWindow.offsetHeight;
        materialWindow.style.left = `${Math.min(Math.max(0, moveEvent.clientX - offsetX), maxX)}px`;
        materialWindow.style.top = `${Math.min(Math.max(0, moveEvent.clientY - offsetY), maxY)}px`;
      };
      const onUp = () => {
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        handle.removeEventListener("pointercancel", onUp);
      };
      handle.setPointerCapture(event.pointerId);
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onUp);
      handle.addEventListener("pointercancel", onUp);
    });
    refreshButton == null ? void 0 : refreshButton.addEventListener("click", refresh);
    splitButton == null ? void 0 : splitButton.addEventListener("click", () => {
      if (!selected) {
        options.notify("\u8BF7\u5148\u5728\u56FE\u5C42\u5217\u8868\u4E2D\u9009\u4E2D\u4E00\u4E2A\u56FE\u5C42", true);
        return;
      }
      try {
        const parts = splitLooseParts(selected.node);
        if (parts === 0) {
          options.notify(`\u300C${selected.name}\u300D\u672C\u8EAB\u662F\u5355\u4E00\u8FDE\u901A\u4F53\uFF0C\u65E0\u9700\u5206\u5272`);
          return;
        }
        options.notify(`\u56FE\u5C42\u5206\u5272\u5B8C\u6210\uFF1A\u300C${selected.name}\u300D\u62C6\u5206\u4E3A ${parts} \u4E2A\u90E8\u4EF6`);
        setSelected(null);
        refresh();
      } catch (error) {
        options.notify(`\u56FE\u5C42\u5206\u5272\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      }
    });
    refresh();
    return { refresh };
  }

  // examples/web/src/poster.ts
  var LAYOUTS = {
    portrait: { width: 1080, height: 1440 },
    square: { width: 1200, height: 1200 },
    wide: { width: 1920, height: 1080 },
    long: { width: 1080, height: 1920 }
  };
  var FONT_STACK = '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  var MONO_STACK = 'Consolas, "Courier New", monospace';
  var ORANGE_ACCENT = "#FF8A3D";
  function withAlpha(hex, alpha) {
    const raw = hex.replace("#", "");
    const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
    const value = Number.parseInt(full, 16);
    if (!Number.isFinite(value)) return `rgba(87, 196, 255, ${alpha})`;
    return `rgba(${value >> 16 & 255}, ${value >> 8 & 255}, ${value & 255}, ${alpha})`;
  }
  function drawCover(ctx2, image, x, y, width, height) {
    if (!image.width || !image.height) return;
    const scale = Math.max(width / image.width, height / image.height);
    const sw = width / scale;
    const sh = height / scale;
    ctx2.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, width, height);
  }
  function paintFallback(ctx2, x, y, width, height, accent) {
    const gradient = ctx2.createLinearGradient(x, y, x + width, y + height);
    gradient.addColorStop(0, "#101A28");
    gradient.addColorStop(1, withAlpha(accent, 0.35));
    ctx2.fillStyle = gradient;
    ctx2.fillRect(x, y, width, height);
  }
  function paintBackdrop(ctx2, width, height, snapshot) {
    if (snapshot) {
      drawCover(ctx2, snapshot, 0, 0, width, height);
      return;
    }
    const gradient = ctx2.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#0C1522");
    gradient.addColorStop(1, "#05080D");
    ctx2.fillStyle = gradient;
    ctx2.fillRect(0, 0, width, height);
  }
  function wrapText(ctx2, text, maxWidth, maxLines) {
    const lines = [];
    let line = "";
    let truncated = false;
    for (const char of text) {
      if (char === "\n") {
        lines.push(line);
        line = "";
        if (lines.length >= maxLines) break;
        continue;
      }
      const candidate = line + char;
      if (line && ctx2.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = char;
        if (lines.length >= maxLines) {
          truncated = true;
          break;
        }
      } else {
        line = candidate;
      }
    }
    if (lines.length < maxLines && line) lines.push(line);
    if (truncated && lines.length > 0) {
      let last = lines[lines.length - 1];
      while (last.length && ctx2.measureText(`${last}\u2026`).width > maxWidth) last = last.slice(0, -1);
      lines[lines.length - 1] = `${last}\u2026`;
    }
    return lines;
  }
  function fitText(ctx2, text, maxWidth) {
    if (ctx2.measureText(text).width <= maxWidth) return text;
    let cut = text;
    while (cut.length && ctx2.measureText(`${cut}\u2026`).width > maxWidth) cut = cut.slice(0, -1);
    return `${cut}\u2026`;
  }
  function dateText() {
    const now = /* @__PURE__ */ new Date();
    const pad = (value) => String(value).padStart(2, "0");
    return `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
  }
  function drawDeepSpace(ctx2, width, height, snapshot, state) {
    const unit = Math.min(width, height);
    const margin = width * 0.07;
    paintBackdrop(ctx2, width, height, snapshot);
    const bottom = ctx2.createLinearGradient(0, height * 0.3, 0, height);
    bottom.addColorStop(0, "rgba(3, 6, 11, 0)");
    bottom.addColorStop(0.6, "rgba(3, 6, 11, 0.78)");
    bottom.addColorStop(1, "rgba(2, 5, 9, 0.97)");
    ctx2.fillStyle = bottom;
    ctx2.fillRect(0, 0, width, height);
    const top = ctx2.createLinearGradient(0, 0, 0, height * 0.22);
    top.addColorStop(0, "rgba(3, 6, 11, 0.7)");
    top.addColorStop(1, "rgba(3, 6, 11, 0)");
    ctx2.fillStyle = top;
    ctx2.fillRect(0, 0, width, height * 0.25);
    ctx2.strokeStyle = withAlpha(state.accent, 0.45);
    ctx2.lineWidth = Math.max(1.5, unit * 2e-3);
    ctx2.strokeRect(margin * 0.55, margin * 0.55, width - margin * 1.1, height - margin * 1.1);
    const kicker = unit * 0.019;
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
    ctx2.font = `600 ${kicker}px ${FONT_STACK}`;
    ctx2.fillStyle = state.accent;
    ctx2.fillText(state.tag, margin, margin * 1.42 + kicker);
    ctx2.fillRect(width - margin - kicker * 0.7, margin * 1.33 + kicker * 0.18, kicker * 0.7, kicker * 0.7);
    const titleSize = unit * 0.084;
    const subtitleSize = unit * 0.031;
    ctx2.font = `700 ${titleSize}px ${FONT_STACK}`;
    const lines = wrapText(ctx2, state.title, width - margin * 2 - titleSize * 0.5, 2);
    const lineHeight = titleSize * 1.16;
    const firstBaseline = height - margin * 1.35 - subtitleSize * 2.6 - (lines.length - 1) * lineHeight;
    ctx2.fillStyle = state.accent;
    ctx2.fillRect(margin, firstBaseline - titleSize * 0.86, titleSize * 0.16, titleSize * 0.96);
    ctx2.font = `700 ${titleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = "#F5F9FF";
    lines.forEach((line, index) => {
      ctx2.fillText(line, margin + titleSize * 0.42, firstBaseline + index * lineHeight);
    });
    const subtitleBaseline = firstBaseline + (lines.length - 1) * lineHeight + subtitleSize * 2.1;
    ctx2.font = `400 ${subtitleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = "rgba(226, 237, 250, 0.78)";
    ctx2.fillText(fitText(ctx2, state.subtitle, width - margin * 2), margin, subtitleBaseline);
    const foot = unit * 0.016;
    ctx2.font = `500 ${foot}px ${FONT_STACK}`;
    ctx2.fillStyle = "rgba(190, 205, 225, 0.55)";
    ctx2.fillText("NOVA3D \xB7 \u751F\u6210\u5F0F\u4E09\u7EF4\u89C6\u89C9", margin, height - margin * 0.72);
    ctx2.textAlign = "right";
    ctx2.fillText(dateText(), width - margin, height - margin * 0.72);
    ctx2.textAlign = "left";
  }
  function drawMinimal(ctx2, width, height, snapshot, state) {
    const unit = Math.min(width, height);
    const margin = width * 0.07;
    ctx2.fillStyle = "#F1EEE8";
    ctx2.fillRect(0, 0, width, height);
    const photoY = margin * 1.45;
    const photoHeight = height - photoY - height * 0.3;
    if (snapshot) drawCover(ctx2, snapshot, margin, photoY, width - margin * 2, photoHeight);
    else paintFallback(ctx2, margin, photoY, width - margin * 2, photoHeight, state.accent);
    ctx2.strokeStyle = "rgba(22, 25, 31, 0.16)";
    ctx2.lineWidth = Math.max(1, width * 12e-4);
    ctx2.strokeRect(margin + 0.5, photoY + 0.5, width - margin * 2 - 1, photoHeight - 1);
    const kicker = unit * 0.018;
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
    ctx2.font = `600 ${kicker}px ${FONT_STACK}`;
    ctx2.fillStyle = "#6C737C";
    ctx2.fillText(state.tag, margin, margin * 0.95);
    const base = photoY + photoHeight;
    const titleSize = unit * 0.06;
    const subtitleSize = unit * 0.026;
    const titleBaseline = base + titleSize * 1.9;
    const square = titleSize * 0.3;
    ctx2.fillStyle = state.accent;
    ctx2.fillRect(margin, titleBaseline - titleSize * 0.74, square, square);
    ctx2.font = `700 ${titleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = "#16191F";
    const lines = wrapText(ctx2, state.title, width - margin * 2 - square * 1.9, 2);
    lines.forEach((line, index) => {
      ctx2.fillText(line, margin + square * 1.9, titleBaseline + index * titleSize * 1.14);
    });
    const subtitleBaseline = titleBaseline + (lines.length - 1) * titleSize * 1.14 + subtitleSize * 2.3;
    ctx2.font = `400 ${subtitleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = "#6C737C";
    ctx2.fillText(fitText(ctx2, state.subtitle, width - margin * 2), margin, subtitleBaseline);
    const foot = unit * 0.015;
    const hairlineY = height - margin * 0.95 - foot * 1.8;
    ctx2.fillStyle = "rgba(22, 25, 31, 0.18)";
    ctx2.fillRect(margin, hairlineY, width - margin * 2, Math.max(1, width * 9e-4));
    ctx2.font = `500 ${foot}px ${FONT_STACK}`;
    ctx2.fillStyle = "#8B9199";
    ctx2.fillText("NOVA3D \xB7 \u751F\u6210\u5F0F\u4E09\u7EF4\u89C6\u89C9", margin, height - margin * 0.78);
    ctx2.textAlign = "right";
    ctx2.fillText(dateText(), width - margin, height - margin * 0.78);
    ctx2.textAlign = "left";
  }
  function drawNeon(ctx2, width, height, snapshot, state) {
    const unit = Math.min(width, height);
    const margin = width * 0.07;
    paintBackdrop(ctx2, width, height, snapshot);
    ctx2.fillStyle = "rgba(5, 7, 14, 0.38)";
    ctx2.fillRect(0, 0, width, height);
    const glow = ctx2.createRadialGradient(
      width * 0.18,
      height * 0.88,
      0,
      width * 0.18,
      height * 0.88,
      Math.max(width, height) * 0.72
    );
    glow.addColorStop(0, withAlpha(state.accent, 0.34));
    glow.addColorStop(0.55, withAlpha(state.accent, 0.08));
    glow.addColorStop(1, withAlpha(state.accent, 0));
    ctx2.fillStyle = glow;
    ctx2.fillRect(0, 0, width, height);
    const top = ctx2.createLinearGradient(0, 0, 0, height * 0.25);
    top.addColorStop(0, "rgba(4, 6, 12, 0.82)");
    top.addColorStop(1, "rgba(4, 6, 12, 0)");
    ctx2.fillStyle = top;
    ctx2.fillRect(0, 0, width, height * 0.3);
    const lineWidth = Math.max(2, unit * 26e-4);
    ctx2.fillStyle = withAlpha(state.accent, 0.85);
    ctx2.fillRect(margin, margin * 0.7, width - margin * 2, lineWidth);
    ctx2.fillRect(margin, height - margin * 0.7 - lineWidth, width - margin * 2, lineWidth);
    const kicker = unit * 0.018;
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
    ctx2.font = `600 ${kicker}px ${FONT_STACK}`;
    ctx2.fillStyle = state.accent;
    ctx2.fillText(state.tag, margin, margin * 1.5 + kicker);
    const titleSize = unit * 0.088;
    const subtitleSize = unit * 0.03;
    ctx2.font = `700 ${titleSize}px ${FONT_STACK}`;
    const lines = wrapText(ctx2, state.title, width - margin * 2, 2);
    const lineHeight = titleSize * 1.14;
    const firstBaseline = height - margin * 1.3 - subtitleSize * 2.6 - (lines.length - 1) * lineHeight;
    ctx2.save();
    ctx2.shadowColor = state.accent;
    ctx2.shadowBlur = unit * 0.055;
    ctx2.fillStyle = "#FFFFFF";
    lines.forEach((line, index) => {
      ctx2.fillText(line, margin, firstBaseline + index * lineHeight);
    });
    ctx2.restore();
    const subtitleBaseline = firstBaseline + (lines.length - 1) * lineHeight + subtitleSize * 2.15;
    ctx2.save();
    ctx2.shadowColor = state.accent;
    ctx2.shadowBlur = unit * 0.02;
    ctx2.font = `500 ${subtitleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = withAlpha(state.accent, 0.95);
    ctx2.fillText(fitText(ctx2, state.subtitle, width - margin * 2), margin, subtitleBaseline);
    ctx2.restore();
    const foot = unit * 0.016;
    ctx2.font = `500 ${foot}px ${FONT_STACK}`;
    ctx2.fillStyle = "rgba(196, 214, 236, 0.55)";
    ctx2.fillText("NOVA3D \xB7 \u751F\u6210\u5F0F\u4E09\u7EF4\u89C6\u89C9", margin, height - margin * 0.95);
    ctx2.textAlign = "right";
    ctx2.fillText(dateText(), width - margin, height - margin * 0.95);
    ctx2.textAlign = "left";
  }
  function drawFilm(ctx2, width, height, snapshot, state) {
    const unit = Math.min(width, height);
    const margin = width * 0.065;
    const titleSize = unit * 0.058;
    const subtitleSize = unit * 0.024;
    const foot = unit * 0.015;
    ctx2.fillStyle = "#08090B";
    ctx2.fillRect(0, 0, width, height);
    const captionReserve = Math.max(
      height * 0.26,
      titleSize * 4.4 + subtitleSize * 3.4 + foot * 3
    );
    const frameX = margin;
    const frameY = margin * 1.2;
    const frameWidth = width - margin * 2;
    const frameHeight = height - frameY - captionReserve;
    if (snapshot) drawCover(ctx2, snapshot, frameX, frameY, frameWidth, frameHeight);
    else paintFallback(ctx2, frameX, frameY, frameWidth, frameHeight, state.accent);
    const arm = Math.min(frameWidth, frameHeight) * 0.06;
    ctx2.strokeStyle = "rgba(245, 245, 240, 0.85)";
    ctx2.lineWidth = Math.max(2, unit * 18e-4);
    const corners = [
      [frameX, frameY, 1, 1],
      [frameX + frameWidth, frameY, -1, 1],
      [frameX, frameY + frameHeight, 1, -1],
      [frameX + frameWidth, frameY + frameHeight, -1, -1]
    ];
    for (const [x, y, dx, dy] of corners) {
      ctx2.beginPath();
      ctx2.moveTo(x + dx * arm, y);
      ctx2.lineTo(x, y);
      ctx2.lineTo(x, y + dy * arm);
      ctx2.stroke();
    }
    const kicker = unit * 0.017;
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
    ctx2.font = `500 ${kicker}px ${MONO_STACK}`;
    ctx2.fillStyle = "rgba(240, 240, 235, 0.6)";
    ctx2.fillText("NOVA3D / 35MM", margin, margin * 0.85 + kicker);
    const footerBaseline = height - margin * 0.85;
    const lineY = footerBaseline - foot * 2.4;
    const subtitleBaseline = lineY - subtitleSize * 1.7;
    ctx2.font = `700 ${titleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = "#F4F2EC";
    const lines = wrapText(ctx2, state.title, width - margin * 2, 2);
    const titleBaseline = subtitleBaseline - subtitleSize * 2.6 - (lines.length - 1) * titleSize * 1.16;
    lines.forEach((line, index) => {
      ctx2.fillText(line, margin, titleBaseline + index * titleSize * 1.16);
    });
    ctx2.font = `400 ${subtitleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = "rgba(228, 228, 222, 0.6)";
    ctx2.fillText(fitText(ctx2, state.subtitle, width - margin * 2), margin, subtitleBaseline);
    ctx2.fillStyle = "rgba(240, 240, 235, 0.22)";
    ctx2.fillRect(margin, lineY, width - margin * 2, Math.max(1, unit * 12e-4));
    ctx2.font = `500 ${foot}px ${MONO_STACK}`;
    ctx2.fillStyle = withAlpha(state.accent, 0.9);
    ctx2.fillText("\u25CF", margin, footerBaseline);
    ctx2.fillStyle = "rgba(240, 240, 235, 0.55)";
    ctx2.fillText(state.tag, margin + foot * 1.2, footerBaseline);
    ctx2.textAlign = "right";
    ctx2.fillText(dateText(), width - margin, footerBaseline);
    ctx2.textAlign = "left";
  }
  function drawCrop(ctx2, image, cx, cy, frac, x, y, width, height) {
    if (!image.width || !image.height) return;
    const base = Math.min(image.width, image.height) * frac;
    let sw = base;
    let sh = base;
    const aspect = width / height;
    if (sw / sh < aspect) sw = sh * aspect;
    else sh = sw / aspect;
    sw = Math.min(sw, image.width);
    sh = Math.min(sh, image.height);
    const sx = Math.min(Math.max(image.width * cx - sw / 2, 0), image.width - sw);
    const sy = Math.min(Math.max(image.height * cy - sh / 2, 0), image.height - sh);
    ctx2.drawImage(image, sx, sy, sw, sh, x, y, width, height);
  }
  function drawTechFrame(ctx2, x, y, width, height, accent, unit) {
    ctx2.strokeStyle = withAlpha(accent, 0.32);
    ctx2.lineWidth = Math.max(1, unit * 11e-4);
    ctx2.strokeRect(x, y, width, height);
    const arm = Math.min(width, height) * 0.1;
    ctx2.strokeStyle = withAlpha(accent, 0.85);
    ctx2.lineWidth = Math.max(1.5, unit * 16e-4);
    const corners = [
      [x, y, 1, 1],
      [x + width, y, -1, 1],
      [x, y + height, 1, -1],
      [x + width, y + height, -1, -1]
    ];
    for (const [px, py, dx, dy] of corners) {
      ctx2.beginPath();
      ctx2.moveTo(px + dx * arm, py);
      ctx2.lineTo(px, py);
      ctx2.lineTo(px, py + dy * arm);
      ctx2.stroke();
    }
  }
  function drawCropPanel(ctx2, snapshot, panel, crop, accent, unit) {
    const { x, y, w, h } = panel;
    ctx2.fillStyle = "#091420";
    ctx2.fillRect(x, y, w, h);
    if (snapshot) drawCrop(ctx2, snapshot, crop.cx, crop.cy, crop.frac, x, y, w, h);
    else paintFallback(ctx2, x, y, w, h, accent);
    const shade = ctx2.createLinearGradient(0, y + h * 0.55, 0, y + h);
    shade.addColorStop(0, "rgba(4, 10, 18, 0)");
    shade.addColorStop(1, "rgba(4, 10, 18, 0.85)");
    ctx2.fillStyle = shade;
    ctx2.fillRect(x, y, w, h);
    drawTechFrame(ctx2, x, y, w, h, accent, unit);
    const labelSize = unit * 0.0115;
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
    ctx2.font = `500 ${labelSize}px ${MONO_STACK}`;
    ctx2.fillStyle = "rgba(190, 225, 245, 0.4)";
    ctx2.fillText(crop.code, x + labelSize * 1.2, y + labelSize * 2.2);
    ctx2.fillStyle = withAlpha(accent, 0.85);
    ctx2.fillText(crop.label, x + labelSize * 1.2, y + h - labelSize * 1.5);
    ctx2.fillStyle = ORANGE_ACCENT;
    ctx2.beginPath();
    ctx2.arc(x + w - labelSize * 2, y + h - labelSize * 1.8, labelSize * 0.34, 0, Math.PI * 2);
    ctx2.fill();
  }
  function drawDialPanel(ctx2, panel, accent, unit) {
    const { x, y, w, h } = panel;
    ctx2.fillStyle = "#091420";
    ctx2.fillRect(x, y, w, h);
    drawTechFrame(ctx2, x, y, w, h, accent, unit);
    const cx = x + w / 2;
    const cy = y + h / 2;
    const radius = Math.min(w, h) * 0.32;
    ctx2.strokeStyle = withAlpha(accent, 0.55);
    ctx2.lineWidth = Math.max(1, unit * 12e-4);
    ctx2.beginPath();
    ctx2.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx2.stroke();
    ctx2.strokeStyle = withAlpha(accent, 0.25);
    ctx2.beginPath();
    ctx2.arc(cx, cy, radius * 0.7, 0, Math.PI * 2);
    ctx2.stroke();
    ctx2.strokeStyle = withAlpha(accent, 0.75);
    ctx2.lineWidth = Math.max(1, unit * 9e-4);
    for (let index = 0; index < 36; index++) {
      const angle = index / 36 * Math.PI * 2;
      const inner = index % 3 === 0 ? radius * 0.8 : radius * 0.9;
      ctx2.beginPath();
      ctx2.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx2.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx2.stroke();
    }
    ctx2.strokeStyle = withAlpha(accent, 0.22);
    ctx2.beginPath();
    ctx2.moveTo(cx - radius * 1.2, cy);
    ctx2.lineTo(cx + radius * 1.2, cy);
    ctx2.moveTo(cx, cy - radius * 1.2);
    ctx2.lineTo(cx, cy + radius * 1.2);
    ctx2.stroke();
    const needle = -Math.PI * 0.32;
    ctx2.strokeStyle = ORANGE_ACCENT;
    ctx2.lineWidth = Math.max(2, unit * 22e-4);
    ctx2.beginPath();
    ctx2.moveTo(cx, cy);
    ctx2.lineTo(cx + Math.cos(needle) * radius * 0.78, cy + Math.sin(needle) * radius * 0.78);
    ctx2.stroke();
    ctx2.fillStyle = ORANGE_ACCENT;
    ctx2.beginPath();
    ctx2.arc(cx + Math.cos(needle) * radius * 0.78, cy + Math.sin(needle) * radius * 0.78, unit * 32e-4, 0, Math.PI * 2);
    ctx2.fill();
    const labelSize = unit * 0.0115;
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
    ctx2.font = `500 ${labelSize}px ${MONO_STACK}`;
    ctx2.fillStyle = "rgba(190, 225, 245, 0.4)";
    ctx2.fillText("SPEC", x + labelSize * 1.2, y + labelSize * 2.2);
    ctx2.fillStyle = withAlpha(accent, 0.8);
    ctx2.fillText("SCAN 360\xB0", x + labelSize * 1.2, y + h - labelSize * 1.5);
  }
  function drawBlueprint(ctx2, width, height, snapshot, state) {
    const unit = Math.min(width, height);
    const accent = state.accent;
    const margin = unit * 0.05;
    const gap = unit * 0.018;
    const titleSize = unit * 0.05;
    const bandHeight = Math.max(height * 0.17, Math.min(height * 0.3, titleSize * 5.2));
    ctx2.fillStyle = "#060C15";
    ctx2.fillRect(0, 0, width, height);
    ctx2.strokeStyle = withAlpha(accent, 0.055);
    ctx2.lineWidth = Math.max(1, unit * 8e-4);
    const grid = unit * 0.06;
    ctx2.beginPath();
    for (let gx = margin * 0.6; gx < width - margin * 0.4; gx += grid) {
      ctx2.moveTo(gx, margin * 0.4);
      ctx2.lineTo(gx, height - margin * 0.4);
    }
    for (let gy = margin * 0.4; gy < height - margin * 0.4; gy += grid) {
      ctx2.moveTo(margin * 0.4, gy);
      ctx2.lineTo(width - margin * 0.4, gy);
    }
    ctx2.stroke();
    const glow = ctx2.createRadialGradient(width * 0.5, height * 0.42, 0, width * 0.5, height * 0.42, Math.max(width, height) * 0.6);
    glow.addColorStop(0, withAlpha(accent, 0.1));
    glow.addColorStop(0.55, withAlpha(accent, 0.03));
    glow.addColorStop(1, withAlpha(accent, 0));
    ctx2.fillStyle = glow;
    ctx2.fillRect(0, 0, width, height);
    const vignette = ctx2.createRadialGradient(width / 2, height * 0.45, Math.min(width, height) * 0.22, width / 2, height * 0.45, Math.max(width, height) * 0.8);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(0, 0, 0, 0.55)");
    ctx2.fillStyle = vignette;
    ctx2.fillRect(0, 0, width, height);
    const topStrip = unit * 0.062;
    const contentTop = margin + topStrip;
    const contentBottom = height - margin - bandHeight;
    const contentHeight = contentBottom - contentTop;
    const sideWidth = Math.min(width * 0.21, height * 0.3);
    const heroWidth = width - margin * 2 - (sideWidth + gap) * 2;
    const heroX = margin + sideWidth + gap;
    const leftX = margin;
    const rightX = width - margin - sideWidth;
    const panelHeight = (contentHeight - gap * 2) / 3;
    ctx2.save();
    ctx2.shadowColor = withAlpha(accent, 0.5);
    ctx2.shadowBlur = unit * 0.055;
    ctx2.fillStyle = "#0A1622";
    ctx2.fillRect(heroX, contentTop, heroWidth, contentHeight);
    ctx2.restore();
    if (snapshot) drawCover(ctx2, snapshot, heroX, contentTop, heroWidth, contentHeight);
    else paintFallback(ctx2, heroX, contentTop, heroWidth, contentHeight, accent);
    ctx2.strokeStyle = withAlpha(accent, 0.5);
    ctx2.lineWidth = Math.max(1.5, unit * 16e-4);
    ctx2.strokeRect(heroX, contentTop, heroWidth, contentHeight);
    const heroCx = heroX + heroWidth / 2;
    const heroCy = contentTop + contentHeight / 2;
    const cross2 = unit * 0.022;
    ctx2.strokeStyle = withAlpha(accent, 0.3);
    ctx2.lineWidth = Math.max(1, unit * 9e-4);
    ctx2.beginPath();
    ctx2.moveTo(heroCx - cross2, heroCy);
    ctx2.lineTo(heroCx + cross2, heroCy);
    ctx2.moveTo(heroCx, heroCy - cross2);
    ctx2.lineTo(heroCx, heroCy + cross2);
    ctx2.stroke();
    ctx2.strokeStyle = withAlpha(accent, 0.18);
    ctx2.beginPath();
    ctx2.arc(heroCx, heroCy, unit * 0.012, 0, Math.PI * 2);
    ctx2.stroke();
    ctx2.strokeStyle = withAlpha(accent, 0.26);
    ctx2.lineWidth = Math.max(1, unit * 9e-4);
    for (const ratio of [0.22, 0.62]) {
      const guideY = contentTop + contentHeight * ratio;
      ctx2.beginPath();
      ctx2.moveTo(heroX, guideY);
      ctx2.lineTo(leftX + sideWidth, guideY);
      ctx2.moveTo(heroX + heroWidth, guideY);
      ctx2.lineTo(rightX, guideY);
      ctx2.stroke();
      ctx2.fillStyle = ORANGE_ACCENT;
      for (const dotX of [heroX, heroX + heroWidth]) {
        ctx2.beginPath();
        ctx2.arc(dotX, guideY, unit * 22e-4, 0, Math.PI * 2);
        ctx2.fill();
      }
    }
    const crops = [
      { cx: 0.3, cy: 0.26, frac: 0.36, code: "01", label: "FRONT VIEW" },
      { cx: 0.66, cy: 0.5, frac: 0.36, code: "02", label: "DETAIL A" },
      { cx: 0.4, cy: 0.76, frac: 0.34, code: "03", label: "DETAIL B" },
      { cx: 0.26, cy: 0.58, frac: 0.32, code: "04", label: "SIDE VIEW" },
      { cx: 0.62, cy: 0.28, frac: 0.32, code: "05", label: "TOP VIEW" },
      { cx: 0.74, cy: 0.78, frac: 0.32, code: "06", label: "DETAIL C" }
    ];
    for (let index = 0; index < 3; index++) {
      const panelY = contentTop + index * (panelHeight + gap);
      drawCropPanel(ctx2, snapshot, { x: leftX, y: panelY, w: sideWidth, h: panelHeight }, crops[index], accent, unit);
      const rightPanel = { x: rightX, y: panelY, w: sideWidth, h: panelHeight };
      if (index === 1) drawDialPanel(ctx2, rightPanel, accent, unit);
      else drawCropPanel(ctx2, snapshot, rightPanel, crops[index === 0 ? 3 : 5], accent, unit);
    }
    const badgeHeight = unit * 0.038;
    const badgeWidth = unit * 0.105;
    const badgeY = contentTop - topStrip * 0.72;
    const badgeRadius = badgeHeight / 2;
    ctx2.strokeStyle = withAlpha(accent, 0.65);
    ctx2.lineWidth = Math.max(1, unit * 12e-4);
    ctx2.beginPath();
    ctx2.moveTo(margin + badgeRadius, badgeY);
    ctx2.lineTo(margin + badgeWidth - badgeRadius, badgeY);
    ctx2.arc(margin + badgeWidth - badgeRadius, badgeY + badgeRadius, badgeRadius, -Math.PI / 2, Math.PI / 2);
    ctx2.lineTo(margin + badgeRadius, badgeY + badgeHeight);
    ctx2.arc(margin + badgeRadius, badgeY + badgeRadius, badgeRadius, Math.PI / 2, Math.PI * 1.5);
    ctx2.stroke();
    const badgeSize = unit * 0.0145;
    ctx2.font = `500 ${badgeSize}px ${FONT_STACK}`;
    ctx2.textAlign = "left";
    ctx2.textBaseline = "middle";
    ctx2.fillStyle = withAlpha(accent, 0.9);
    ctx2.fillText("AI \u751F\u6210", margin + badgeRadius * 1.1, badgeY + badgeHeight / 2);
    ctx2.textBaseline = "alphabetic";
    const stripSize = unit * 0.0125;
    ctx2.font = `500 ${stripSize}px ${MONO_STACK}`;
    ctx2.fillStyle = "rgba(160, 220, 255, 0.45)";
    ctx2.textAlign = "right";
    ctx2.fillText("NOVA3D / CONCEPT SHEET", width - margin, contentTop - topStrip * 0.34);
    ctx2.textAlign = "left";
    ctx2.fillStyle = withAlpha(accent, 0.22);
    ctx2.fillRect(margin, contentBottom + gap * 0.3, width - margin * 2, Math.max(1, unit * 1e-3));
    const foot = unit * 0.014;
    const subtitleSize = unit * 0.019;
    const footerBaseline = height - margin * 1.2;
    const subtitleBaseline = footerBaseline - subtitleSize * 2;
    ctx2.font = `700 ${titleSize}px ${FONT_STACK}`;
    const lines = wrapText(ctx2, state.title, width - margin * 2 - unit * 0.22, 2);
    const lineHeight = titleSize * 1.12;
    const lastBaseline = subtitleBaseline - subtitleSize * 2.2;
    const firstBaseline = lastBaseline - (lines.length - 1) * lineHeight;
    const kicker = unit * 0.0145;
    const kickerBaseline = firstBaseline - titleSize * 1.02;
    ctx2.fillStyle = ORANGE_ACCENT;
    ctx2.fillRect(margin, kickerBaseline - kicker * 0.75, kicker * 0.62, kicker * 0.62);
    ctx2.font = `500 ${kicker}px ${MONO_STACK}`;
    ctx2.fillStyle = withAlpha(accent, 0.85);
    ctx2.fillText(state.tag, margin + kicker, kickerBaseline);
    ctx2.font = `700 ${titleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = "#EAF7FF";
    lines.forEach((line, index) => {
      ctx2.fillText(line, margin, firstBaseline + index * lineHeight);
    });
    ctx2.font = `400 ${subtitleSize}px ${FONT_STACK}`;
    ctx2.fillStyle = "rgba(180, 214, 238, 0.7)";
    ctx2.fillText(fitText(ctx2, state.subtitle, width - margin * 2 - unit * 0.2), margin, subtitleBaseline);
    ctx2.textAlign = "right";
    ctx2.font = `600 ${unit * 0.018}px ${FONT_STACK}`;
    ctx2.fillStyle = withAlpha(accent, 0.9);
    ctx2.fillText("NOVA3D", width - margin, footerBaseline - unit * 0.026);
    ctx2.font = `500 ${foot}px ${MONO_STACK}`;
    ctx2.fillStyle = "rgba(150, 190, 220, 0.5)";
    ctx2.fillText(dateText(), width - margin, footerBaseline);
    ctx2.textAlign = "left";
  }
  var PAPER_BASE = "#EFE3C6";
  var PAPER_LIGHT = "#F6ECD6";
  var INK_BROWN = "#6E2A1F";
  var SEAL_RED = "#8E3427";
  var GOLD_INK = "#B98A47";
  var ROOF_GREEN = "#3C5A4A";
  function createRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = value * 1664525 + 1013904223 >>> 0;
      return value / 4294967296;
    };
  }
  function drawPaperBackground(ctx2, width, height) {
    ctx2.fillStyle = PAPER_BASE;
    ctx2.fillRect(0, 0, width, height);
    const random = createRandom(20261201);
    const unit = Math.min(width, height);
    for (let index = 0; index < 7; index++) {
      const radius = unit * (0.08 + random() * 0.18);
      const cx = random() * width;
      const cy = random() * height;
      const stain = ctx2.createRadialGradient(cx, cy, 0, cx, cy, radius);
      stain.addColorStop(0, "rgba(126, 96, 52, 0.06)");
      stain.addColorStop(1, "rgba(126, 96, 52, 0)");
      ctx2.fillStyle = stain;
      ctx2.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }
    ctx2.lineWidth = 1;
    for (let index = 0; index < 90; index++) {
      const x = random() * width;
      const y = random() * height;
      const length = 8 + random() * unit * 0.08;
      ctx2.strokeStyle = `rgba(120, 92, 52, ${0.02 + random() * 0.035})`;
      ctx2.beginPath();
      ctx2.moveTo(x, y);
      ctx2.lineTo(x + length, y + (random() - 0.5) * 2);
      ctx2.stroke();
    }
    for (let index = 0; index < 260; index++) {
      const x = random() * width;
      const y = random() * height;
      ctx2.fillStyle = `rgba(110, 82, 46, ${0.03 + random() * 0.06})`;
      ctx2.beginPath();
      ctx2.arc(x, y, 0.6 + random() * 1.4, 0, Math.PI * 2);
      ctx2.fill();
    }
    const edge = ctx2.createRadialGradient(width / 2, height * 0.45, unit * 0.35, width / 2, height * 0.45, Math.max(width, height) * 0.78);
    edge.addColorStop(0, "rgba(120, 90, 50, 0)");
    edge.addColorStop(1, "rgba(120, 90, 50, 0.16)");
    ctx2.fillStyle = edge;
    ctx2.fillRect(0, 0, width, height);
  }
  function drawPaperCorners(ctx2, width, height, margin, unit) {
    const arm = unit * 0.05;
    const inner = unit * 0.012;
    const corners = [
      [margin, margin, 1, 1],
      [width - margin, margin, -1, 1],
      [margin, height - margin, 1, -1],
      [width - margin, height - margin, -1, -1]
    ];
    for (const [x, y, dx, dy] of corners) {
      ctx2.strokeStyle = withAlpha(INK_BROWN, 0.55);
      ctx2.lineWidth = Math.max(1.5, unit * 14e-4);
      ctx2.beginPath();
      ctx2.moveTo(x + dx * arm, y);
      ctx2.lineTo(x, y);
      ctx2.lineTo(x, y + dy * arm);
      ctx2.stroke();
      ctx2.strokeStyle = withAlpha(GOLD_INK, 0.55);
      ctx2.lineWidth = Math.max(1, unit * 9e-4);
      ctx2.beginPath();
      ctx2.moveTo(x + dx * arm * 0.64, y + dy * inner * 1.6);
      ctx2.lineTo(x + dx * inner * 1.6, y + dy * inner * 1.6);
      ctx2.lineTo(x + dx * inner * 1.6, y + dy * arm * 0.64);
      ctx2.stroke();
    }
  }
  function drawPaperTone(ctx2, x, y, width, height) {
    ctx2.fillStyle = "rgba(239, 227, 198, 0.13)";
    ctx2.fillRect(x, y, width, height);
  }
  function drawPlaque(ctx2, cx, y, width, height, title, unit) {
    const x = cx - width / 2;
    ctx2.fillStyle = "rgba(90, 60, 30, 0.18)";
    ctx2.fillRect(x + unit * 4e-3, y + unit * 4e-3, width, height);
    ctx2.fillStyle = SEAL_RED;
    ctx2.fillRect(x, y, width, height);
    ctx2.strokeStyle = withAlpha(GOLD_INK, 0.85);
    ctx2.lineWidth = Math.max(2, unit * 2e-3);
    ctx2.strokeRect(x + unit * 6e-3, y + unit * 6e-3, width - unit * 0.012, height - unit * 0.012);
    ctx2.strokeStyle = withAlpha(PAPER_LIGHT, 0.32);
    ctx2.lineWidth = Math.max(1, unit * 1e-3);
    ctx2.strokeRect(x + unit * 0.014, y + unit * 0.014, width - unit * 0.028, height - unit * 0.028);
    const nub = unit * 0.012;
    ctx2.fillStyle = withAlpha(GOLD_INK, 0.9);
    for (const [nx, ny] of [[x, y], [x + width, y], [x, y + height], [x + width, y + height]]) {
      ctx2.fillRect(nx - nub / 2, ny - nub / 2, nub, nub);
    }
    const maxTextWidth = width - unit * 0.09;
    let size = unit * 0.055;
    ctx2.font = `700 ${size}px ${FONT_STACK}`;
    while (size > unit * 0.028 && ctx2.measureText(title).width > maxTextWidth) {
      size *= 0.94;
      ctx2.font = `700 ${size}px ${FONT_STACK}`;
    }
    ctx2.textAlign = "center";
    ctx2.textBaseline = "middle";
    ctx2.fillStyle = PAPER_LIGHT;
    ctx2.fillText(fitText(ctx2, title, maxTextWidth), cx, y + height / 2 + unit * 4e-3);
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
  }
  function drawSealMark(ctx2, x, y, size, text) {
    ctx2.fillStyle = withAlpha(SEAL_RED, 0.92);
    ctx2.fillRect(x, y, size, size);
    ctx2.strokeStyle = withAlpha(PAPER_LIGHT, 0.8);
    ctx2.lineWidth = Math.max(1, size * 0.045);
    ctx2.strokeRect(x + size * 0.08, y + size * 0.08, size * 0.84, size * 0.84);
    ctx2.fillStyle = PAPER_LIGHT;
    ctx2.font = `700 ${size * 0.5}px ${FONT_STACK}`;
    ctx2.textAlign = "center";
    ctx2.textBaseline = "middle";
    ctx2.fillText(text, x + size / 2, y + size / 2 + size * 0.03);
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
  }
  function drawCircleDetail(ctx2, snapshot, crop, cx, cy, radius, label, unit) {
    ctx2.save();
    ctx2.beginPath();
    ctx2.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx2.clip();
    ctx2.fillStyle = PAPER_BASE;
    ctx2.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    if (snapshot) {
      drawCrop(ctx2, snapshot, crop.cx, crop.cy, crop.frac, cx - radius, cy - radius, radius * 2, radius * 2);
    }
    drawPaperTone(ctx2, cx - radius, cy - radius, radius * 2, radius * 2);
    ctx2.restore();
    ctx2.strokeStyle = withAlpha(SEAL_RED, 0.85);
    ctx2.lineWidth = Math.max(2, radius * 0.035);
    ctx2.beginPath();
    ctx2.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx2.stroke();
    ctx2.strokeStyle = withAlpha(GOLD_INK, 0.6);
    ctx2.lineWidth = Math.max(1, unit * 1e-3);
    ctx2.beginPath();
    ctx2.arc(cx, cy, radius * 0.92, 0, Math.PI * 2);
    ctx2.stroke();
    ctx2.textAlign = "center";
    ctx2.font = `500 ${unit * 0.014}px ${FONT_STACK}`;
    ctx2.fillStyle = withAlpha(INK_BROWN, 0.75);
    ctx2.fillText(label, cx, cy + radius + unit * 0.03);
    ctx2.textAlign = "left";
  }
  function drawVerticalSteps(ctx2, snapshot, x, top, width, bottom, unit) {
    const arrow = unit * 0.045;
    const stepHeight = (bottom - top - arrow * 2) / 3;
    if (stepHeight < unit * 0.04) return;
    const stepWidth = width * 0.72;
    const stepX = x + (width - stepWidth) / 2;
    const crops = [
      { cx: 0.42, cy: 0.2, frac: 0.34 },
      { cx: 0.5, cy: 0.5, frac: 0.3 },
      { cx: 0.4, cy: 0.78, frac: 0.34 }
    ];
    const labels = ["\u58F9", "\u8D30", "\u53C1"];
    crops.forEach((crop, index) => {
      const y = top + index * (stepHeight + arrow);
      ctx2.fillStyle = withAlpha(PAPER_LIGHT, 0.75);
      ctx2.fillRect(stepX, y, stepWidth, stepHeight);
      if (snapshot) drawCrop(ctx2, snapshot, crop.cx, crop.cy, crop.frac, stepX, y, stepWidth, stepHeight);
      drawPaperTone(ctx2, stepX, y, stepWidth, stepHeight);
      ctx2.strokeStyle = withAlpha(INK_BROWN, 0.3);
      ctx2.lineWidth = Math.max(1, unit * 1e-3);
      ctx2.strokeRect(stepX, y, stepWidth, stepHeight);
      const badge = unit * 0.016;
      ctx2.fillStyle = SEAL_RED;
      ctx2.beginPath();
      ctx2.arc(stepX + badge * 0.95, y + badge * 0.95, badge, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = PAPER_LIGHT;
      ctx2.font = `600 ${badge * 1.02}px ${FONT_STACK}`;
      ctx2.textAlign = "center";
      ctx2.textBaseline = "middle";
      ctx2.fillText(labels[index], stepX + badge * 0.95, y + badge * 0.95 + badge * 0.05);
      ctx2.textAlign = "left";
      ctx2.textBaseline = "alphabetic";
      if (index < 2) {
        const baseY = y + stepHeight;
        const centerX = stepX + stepWidth / 2;
        ctx2.strokeStyle = withAlpha(SEAL_RED, 0.55);
        ctx2.lineWidth = Math.max(1.5, unit * 14e-4);
        ctx2.beginPath();
        ctx2.moveTo(centerX, baseY + arrow * 0.16);
        ctx2.lineTo(centerX, baseY + arrow * 0.74);
        ctx2.stroke();
        ctx2.fillStyle = withAlpha(SEAL_RED, 0.65);
        ctx2.beginPath();
        ctx2.moveTo(centerX, baseY + arrow * 0.9);
        ctx2.lineTo(centerX - unit * 8e-3, baseY + arrow * 0.68);
        ctx2.lineTo(centerX + unit * 8e-3, baseY + arrow * 0.68);
        ctx2.closePath();
        ctx2.fill();
      }
    });
  }
  function drawInfoCard(ctx2, snapshot, panel, crop, header, unit) {
    const { x, y, w, h } = panel;
    ctx2.fillStyle = withAlpha(PAPER_LIGHT, 0.92);
    ctx2.fillRect(x, y, w, h);
    ctx2.strokeStyle = withAlpha(INK_BROWN, 0.42);
    ctx2.lineWidth = Math.max(1.2, unit * 13e-4);
    ctx2.strokeRect(x, y, w, h);
    const headerHeight = unit * 0.036;
    ctx2.fillStyle = SEAL_RED;
    ctx2.fillRect(x, y, w, headerHeight);
    ctx2.font = `600 ${unit * 0.015}px ${FONT_STACK}`;
    ctx2.fillStyle = PAPER_LIGHT;
    ctx2.textAlign = "center";
    ctx2.textBaseline = "middle";
    ctx2.fillText(header, x + w / 2, y + headerHeight / 2 + unit * 2e-3);
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
    const padding = unit * 8e-3;
    const imageX = x + padding;
    const imageY = y + headerHeight + padding;
    const imageW = w - padding * 2;
    const imageH = h - headerHeight - padding * 2;
    if (imageW <= 0 || imageH <= 0) return;
    ctx2.fillStyle = PAPER_BASE;
    ctx2.fillRect(imageX, imageY, imageW, imageH);
    if (snapshot) drawCrop(ctx2, snapshot, crop.cx, crop.cy, crop.frac, imageX, imageY, imageW, imageH);
    drawPaperTone(ctx2, imageX, imageY, imageW, imageH);
    ctx2.strokeStyle = withAlpha(INK_BROWN, 0.25);
    ctx2.lineWidth = 1;
    ctx2.strokeRect(imageX + 0.5, imageY + 0.5, imageW - 1, imageH - 1);
  }
  function drawRouteStrip(ctx2, x, y, width, height, unit) {
    ctx2.fillStyle = withAlpha(PAPER_LIGHT, 0.7);
    ctx2.fillRect(x, y, width, height);
    ctx2.strokeStyle = withAlpha(INK_BROWN, 0.3);
    ctx2.lineWidth = Math.max(1, unit * 11e-4);
    ctx2.strokeRect(x, y, width, height);
    const lineY = y + height * 0.42;
    const startX = x + width * 0.12;
    const endX = x + width * 0.88;
    ctx2.strokeStyle = withAlpha(SEAL_RED, 0.6);
    ctx2.lineWidth = Math.max(2, unit * 18e-4);
    ctx2.beginPath();
    ctx2.moveTo(startX, lineY);
    ctx2.lineTo(endX, lineY);
    ctx2.stroke();
    const labels = ["\u5168\u666F \xB7 OVERVIEW", "\u5F62\u5236 \xB7 FORM", "\u5DE5\u827A \xB7 CRAFT"];
    for (let index = 0; index < 3; index++) {
      const dotX = startX + (endX - startX) * index / 2;
      ctx2.fillStyle = PAPER_LIGHT;
      ctx2.beginPath();
      ctx2.arc(dotX, lineY, unit * 0.011, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.strokeStyle = withAlpha(SEAL_RED, 0.8);
      ctx2.lineWidth = Math.max(1.5, unit * 16e-4);
      ctx2.beginPath();
      ctx2.arc(dotX, lineY, unit * 0.011, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.fillStyle = SEAL_RED;
      ctx2.beginPath();
      ctx2.arc(dotX, lineY, unit * 45e-4, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.textAlign = "center";
      ctx2.font = `500 ${unit * 0.0115}px ${FONT_STACK}`;
      ctx2.fillStyle = withAlpha(INK_BROWN, 0.78);
      ctx2.fillText(labels[index], dotX, lineY + unit * 0.034);
      ctx2.textAlign = "left";
    }
  }
  function drawParagraph(ctx2, x, y, width, height, text, unit) {
    ctx2.fillStyle = withAlpha(PAPER_LIGHT, 0.55);
    ctx2.fillRect(x, y, width, height);
    ctx2.strokeStyle = withAlpha(INK_BROWN, 0.28);
    ctx2.lineWidth = Math.max(1, unit * 11e-4);
    ctx2.strokeRect(x, y, width, height);
    const padding = unit * 0.016;
    const fontSize = unit * 0.0125;
    const lineHeight = fontSize * 1.85;
    ctx2.font = `400 ${fontSize}px ${FONT_STACK}`;
    ctx2.fillStyle = withAlpha(INK_BROWN, 0.72);
    const maxLines = Math.min(3, Math.max(1, Math.floor((height - padding * 2) / lineHeight)));
    const lines = wrapText(ctx2, text, width - padding * 2, maxLines);
    lines.forEach((line, index) => {
      ctx2.fillText(line, x + padding, y + padding + fontSize + index * lineHeight);
    });
  }
  function drawGuofeng(ctx2, width, height, snapshot, state) {
    const unit = Math.min(width, height);
    const margin = unit * 0.045;
    const gap = unit * 0.016;
    drawPaperBackground(ctx2, width, height);
    ctx2.strokeStyle = withAlpha(INK_BROWN, 0.35);
    ctx2.lineWidth = Math.max(1, unit * 12e-4);
    ctx2.strokeRect(margin * 0.6, margin * 0.6, width - margin * 1.2, height - margin * 1.2);
    drawPaperCorners(ctx2, width, height, margin, unit);
    const plaqueWidth = Math.min(width * 0.62, width - margin * 4);
    const plaqueHeight = unit * 0.075;
    const plaqueY = margin * 1.25;
    const plaqueMidY = plaqueY + plaqueHeight / 2;
    ctx2.strokeStyle = withAlpha(GOLD_INK, 0.6);
    ctx2.lineWidth = Math.max(1, unit * 1e-3);
    ctx2.beginPath();
    ctx2.moveTo(margin * 1.4, plaqueMidY);
    ctx2.lineTo(width / 2 - plaqueWidth / 2 - unit * 0.03, plaqueMidY);
    ctx2.moveTo(width / 2 + plaqueWidth / 2 + unit * 0.03, plaqueMidY);
    ctx2.lineTo(width - margin * 1.4, plaqueMidY);
    ctx2.stroke();
    ctx2.fillStyle = withAlpha(GOLD_INK, 0.8);
    for (const diamondX of [width / 2 - plaqueWidth / 2 - unit * 0.02, width / 2 + plaqueWidth / 2 + unit * 0.02]) {
      ctx2.beginPath();
      ctx2.moveTo(diamondX, plaqueMidY - unit * 6e-3);
      ctx2.lineTo(diamondX + unit * 8e-3, plaqueMidY);
      ctx2.lineTo(diamondX, plaqueMidY + unit * 6e-3);
      ctx2.lineTo(diamondX - unit * 8e-3, plaqueMidY);
      ctx2.closePath();
      ctx2.fill();
    }
    drawPlaque(ctx2, width / 2, plaqueY, plaqueWidth, plaqueHeight, state.title, unit);
    const subtitleBaseline = plaqueY + plaqueHeight + unit * 0.045;
    ctx2.textAlign = "center";
    ctx2.textBaseline = "alphabetic";
    ctx2.font = `500 ${unit * 0.02}px ${FONT_STACK}`;
    ctx2.fillStyle = withAlpha(INK_BROWN, 0.85);
    ctx2.fillText(fitText(ctx2, state.subtitle, width - margin * 4), width / 2, subtitleBaseline);
    ctx2.font = `600 ${unit * 0.0125}px ${MONO_STACK}`;
    ctx2.fillStyle = withAlpha(ROOF_GREEN, 0.85);
    ctx2.fillText(state.tag, width / 2, subtitleBaseline + unit * 0.03);
    ctx2.textAlign = "left";
    const contentTop = subtitleBaseline + unit * 0.07;
    const bottomArea = height * 0.245;
    const heroBottom = height - margin - bottomArea;
    const heroHeight = heroBottom - contentTop;
    const sideWidth = Math.min(width * 0.19, height * 0.26);
    const heroWidth = width - margin * 2 - (sideWidth + gap) * 2;
    const heroX = margin + sideWidth + gap;
    const rightX = width - margin - sideWidth;
    ctx2.fillStyle = withAlpha(PAPER_LIGHT, 0.7);
    ctx2.fillRect(heroX, contentTop, heroWidth, heroHeight);
    if (snapshot) drawCover(ctx2, snapshot, heroX, contentTop, heroWidth, heroHeight);
    drawPaperTone(ctx2, heroX, contentTop, heroWidth, heroHeight);
    ctx2.strokeStyle = withAlpha(INK_BROWN, 0.55);
    ctx2.lineWidth = Math.max(2, unit * 18e-4);
    ctx2.strokeRect(heroX, contentTop, heroWidth, heroHeight);
    ctx2.strokeStyle = withAlpha(GOLD_INK, 0.5);
    ctx2.lineWidth = Math.max(1, unit * 1e-3);
    ctx2.strokeRect(heroX + unit * 8e-3, contentTop + unit * 8e-3, heroWidth - unit * 0.016, heroHeight - unit * 0.016);
    const radius = Math.min(sideWidth * 0.46, heroHeight * 0.176);
    const circleCx = margin + sideWidth / 2;
    const circles = [
      {
        cy: contentTop + radius + unit * 0.012,
        crop: { cx: 0.32, cy: 0.32, frac: 0.4 },
        label: "\u7EC6\u90E8 \xB7 \u6784\u4EF6"
      }
    ];
    const secondCircleY = contentTop + radius * 3 + unit * 0.09;
    if (secondCircleY + radius + unit * 0.05 < heroBottom) {
      circles.push({
        cy: secondCircleY,
        crop: { cx: 0.7, cy: 0.62, frac: 0.4 },
        label: "\u7EB9\u6837 \xB7 \u88C5\u9970"
      });
    }
    for (const circle of circles) {
      drawCircleDetail(ctx2, snapshot, circle.crop, circleCx, circle.cy, radius, circle.label, unit);
      ctx2.strokeStyle = withAlpha(INK_BROWN, 0.4);
      ctx2.lineWidth = Math.max(1, unit * 9e-4);
      ctx2.setLineDash([unit * 8e-3, unit * 7e-3]);
      ctx2.beginPath();
      ctx2.moveTo(circleCx + radius, circle.cy);
      ctx2.lineTo(heroX, circle.cy);
      ctx2.stroke();
      ctx2.setLineDash([]);
      ctx2.fillStyle = withAlpha(SEAL_RED, 0.8);
      ctx2.beginPath();
      ctx2.arc(circleCx + radius, circle.cy, unit * 26e-4, 0, Math.PI * 2);
      ctx2.fill();
    }
    const lastCircle = circles[circles.length - 1];
    drawVerticalSteps(
      ctx2,
      snapshot,
      margin,
      lastCircle.cy + radius + unit * 0.1,
      sideWidth,
      heroBottom,
      unit
    );
    const cardGap = gap;
    const cardHeight = (heroHeight - cardGap * 2) / 3;
    const cards = [
      { header: "\u6B63\u7ACB\u9762 \xB7 FRONT", crop: { cx: 0.5, cy: 0.4, frac: 0.42 } },
      { header: "\u4FA7\u7ACB\u9762 \xB7 SIDE", crop: { cx: 0.28, cy: 0.55, frac: 0.4 } },
      { header: "\u7EC6\u90E8 \xB7 DETAIL", crop: { cx: 0.72, cy: 0.62, frac: 0.38 } }
    ];
    cards.forEach((card, index) => {
      drawInfoCard(
        ctx2,
        snapshot,
        { x: rightX, y: contentTop + index * (cardHeight + cardGap), w: sideWidth, h: cardHeight },
        card.crop,
        card.header,
        unit
      );
    });
    const routeY = heroBottom + gap * 1.3;
    const routeHeight = unit * 0.085;
    drawRouteStrip(ctx2, margin, routeY, width - margin * 2, routeHeight, unit);
    const paragraphY = routeY + routeHeight + gap;
    const footerBaseline = height - margin * 1.35;
    const paragraphHeight = footerBaseline - unit * 0.055 - paragraphY;
    if (paragraphHeight > unit * 0.05) {
      drawParagraph(
        ctx2,
        margin,
        paragraphY,
        width - margin * 2,
        paragraphHeight,
        `\u672C\u56FE\u7531 NOVA3D \u5B9E\u65F6\u4E09\u7EF4\u573A\u666F\u53D6\u666F\u5408\u6210\uFF0C\u7248\u5F0F\u53D6\u81EA\u590D\u53E4\u6587\u65C5\u79D1\u666E\u957F\u56FE \xB7 ${state.tag}`,
        unit
      );
    }
    ctx2.textAlign = "left";
    ctx2.textBaseline = "alphabetic";
    ctx2.font = `500 ${unit * 0.013}px ${FONT_STACK}`;
    ctx2.fillStyle = withAlpha(INK_BROWN, 0.6);
    ctx2.fillText("NOVA3D \xB7 \u751F\u6210\u5F0F\u4E09\u7EF4\u89C6\u89C9", margin, footerBaseline);
    ctx2.textAlign = "right";
    ctx2.fillStyle = withAlpha(INK_BROWN, 0.55);
    ctx2.fillText(dateText(), width - margin - unit * 0.075, footerBaseline);
    ctx2.textAlign = "left";
    drawSealMark(ctx2, width - margin - unit * 0.058, footerBaseline - unit * 0.046, unit * 0.058, "\u5370");
  }
  function drawPoster(ctx2, width, height, snapshot, template, state) {
    ctx2.clearRect(0, 0, width, height);
    switch (template) {
      case "minimal":
        drawMinimal(ctx2, width, height, snapshot, state);
        break;
      case "neon":
        drawNeon(ctx2, width, height, snapshot, state);
        break;
      case "film":
        drawFilm(ctx2, width, height, snapshot, state);
        break;
      case "blueprint":
        drawBlueprint(ctx2, width, height, snapshot, state);
        break;
      case "guofeng":
        drawGuofeng(ctx2, width, height, snapshot, state);
        break;
      default:
        drawDeepSpace(ctx2, width, height, snapshot, state);
    }
  }
  function setupPosterPanel(options) {
    const titleInput = document.getElementById("poster-title");
    const subtitleInput = document.getElementById("poster-subtitle");
    const tagInput = document.getElementById("poster-tag");
    const layoutSelect = document.getElementById("poster-layout");
    const templateSelect = document.getElementById("poster-template");
    const accentInput = document.getElementById("poster-accent");
    const preview = document.getElementById("poster-preview");
    const refreshButton = document.getElementById("poster-refresh");
    const downloadButton2 = document.getElementById("poster-download");
    const status2 = document.getElementById("poster-status");
    const menuButton = document.getElementById("poster-menu-btn");
    const noop = { render: () => void 0 };
    if (!titleInput || !subtitleInput || !tagInput || !layoutSelect || !templateSelect || !accentInput || !preview) {
      return noop;
    }
    const ctx2 = preview.getContext("2d");
    if (!ctx2) return noop;
    const canvasContext = ctx2;
    const titleField = titleInput;
    const subtitleField = subtitleInput;
    const tagField = tagInput;
    const layoutField = layoutSelect;
    const templateField = templateSelect;
    const accentField = accentInput;
    const previewCanvas = preview;
    let timer = 0;
    function renderNow() {
      var _a3, _b;
      const layout = (_a3 = LAYOUTS[layoutField.value]) != null ? _a3 : LAYOUTS.portrait;
      const template = (_b = templateField.value) != null ? _b : "deepspace";
      const state = {
        title: titleField.value.trim() || "\u672A\u547D\u540D\u6D77\u62A5",
        subtitle: subtitleField.value.trim(),
        tag: tagField.value.trim(),
        accent: accentField.value || "#57C4FF"
      };
      const snapshot = options.captureScene();
      if (previewCanvas.width !== layout.width) previewCanvas.width = layout.width;
      if (previewCanvas.height !== layout.height) previewCanvas.height = layout.height;
      drawPoster(canvasContext, layout.width, layout.height, snapshot, template, state);
      if (status2) {
        status2.textContent = snapshot ? `\u5DF2\u5408\u6210 ${layout.width}\xD7${layout.height} \u6D77\u62A5 \xB7 \u573A\u666F\u6E90\u56FE ${snapshot.width}\xD7${snapshot.height}` : `\u672A\u8BFB\u53D6\u5230 3D \u753B\u9762\uFF0C\u5DF2\u7528\u7EAF\u8272\u80CC\u666F\u5408\u6210 ${layout.width}\xD7${layout.height} \u6D77\u62A5`;
      }
    }
    function schedule() {
      window.clearTimeout(timer);
      timer = window.setTimeout(renderNow, 120);
    }
    for (const input of [titleField, subtitleField, tagField]) {
      input.addEventListener("input", schedule);
    }
    for (const select of [layoutField, templateField]) {
      select.addEventListener("change", schedule);
    }
    accentField.addEventListener("change", schedule);
    refreshButton == null ? void 0 : refreshButton.addEventListener("click", renderNow);
    menuButton == null ? void 0 : menuButton.addEventListener("click", () => {
      window.setTimeout(renderNow, 0);
    });
    downloadButton2 == null ? void 0 : downloadButton2.addEventListener("click", () => {
      renderNow();
      previewCanvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `nova3d-poster-${Date.now()}.png`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 2e3);
        if (status2) status2.textContent = `\u5DF2\u5BFC\u51FA ${previewCanvas.width}\xD7${previewCanvas.height} \u6D77\u62A5 PNG`;
      }, "image/png");
    });
    return { render: renderNow };
  }

  // packages/xiaomo/src/data/sceneSchema.ts
  var GEOMETRIES = /* @__PURE__ */ new Set(["box", "sphere", "icosphere", "capsule", "cylinder", "cone", "pyramid", "wedge", "torus", "ribbon"]);
  var ANIMATIONS = /* @__PURE__ */ new Set(["static", "float", "spin", "orbit"]);
  var CAMERA_MOTIONS = /* @__PURE__ */ new Set(["static", "orbit", "dolly", "crane", "sway"]);
  var COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
  function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function clamp2(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
  function requireRecord(value, label) {
    if (!isRecord(value)) throw new Error(`${label} \u5FC5\u987B\u662F\u5BF9\u8C61`);
    return value;
  }
  function requireString(value, label) {
    if (typeof value !== "string" || !value.trim()) throw new Error(`${label} \u5FC5\u987B\u662F\u975E\u7A7A\u5B57\u7B26\u4E32`);
    return value.trim();
  }
  function requireNumber(value, label) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`${label} \u5FC5\u987B\u662F\u6709\u9650\u6570\u503C`);
    }
    return value;
  }
  function requireColor(value, label) {
    if (typeof value !== "string" || !COLOR_PATTERN.test(value)) {
      throw new Error(`${label} \u5FC5\u987B\u662F #RRGGBB \u683C\u5F0F`);
    }
    return value.toUpperCase();
  }
  function requireVec3(value, label) {
    if (!Array.isArray(value) || value.length !== 3) throw new Error(`${label} \u5FC5\u987B\u5305\u542B 3 \u4E2A\u6570\u503C`);
    return value.map((item) => requireNumber(item, label));
  }
  function normalizePosition(value, bounds) {
    return [
      clamp2(value[0], ...bounds.positionX),
      clamp2(value[1], ...bounds.positionY),
      clamp2(value[2], ...bounds.positionZ)
    ];
  }
  function normalizeScale(value, bounds) {
    return value.map((item) => clamp2(item, ...bounds.scale));
  }
  function normalizeRotation(value) {
    return value.map((item) => {
      const wrapped = ((item + 180) % 360 + 360) % 360 - 180;
      return Math.round(wrapped * 100) / 100;
    });
  }
  var SCENE_BOUNDS = {
    llm: {
      positionX: [-5, 5],
      positionY: [0, 6],
      positionZ: [-5, 5],
      scale: [0.12, 2.5],
      cameraDistance: [4, 18],
      ambient: [0.05, 1]
    },
    template: {
      positionX: [-8, 8],
      positionY: [-1, 8],
      positionZ: [-13, 13],
      scale: [0.01, 30],
      cameraDistance: [4, 18],
      ambient: [0.05, 1]
    }
  };
  function validateGeneratedScene(value, options = {}) {
    var _a3, _b;
    const preset = (_a3 = options.preset) != null ? _a3 : "llm";
    const bounds = { ...SCENE_BOUNDS[preset], ...options.bounds };
    const maxObjects = Math.max(1, Math.floor((_b = options.maxObjects) != null ? _b : preset === "template" ? 128 : 24));
    const root = requireRecord(value, "\u573A\u666F");
    const title = requireString(root.title, "title").slice(0, 80);
    const background = requireColor(root.background, "background");
    const fog = requireColor(root.fog, "fog");
    const cameraDistance = clamp2(requireNumber(root.cameraDistance, "cameraDistance"), ...bounds.cameraDistance);
    const ambient = clamp2(requireNumber(root.ambient, "ambient"), ...bounds.ambient);
    const cameraMotion = typeof root.cameraMotion === "string" && CAMERA_MOTIONS.has(root.cameraMotion) ? root.cameraMotion : "static";
    const cameraSpeed = typeof root.cameraSpeed === "number" && Number.isFinite(root.cameraSpeed) ? clamp2(root.cameraSpeed, 0.2, 2) : 1;
    if (!Array.isArray(root.objects) || root.objects.length === 0) {
      throw new Error("objects \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4");
    }
    const objects = root.objects.slice(0, maxObjects).map((item, index) => {
      const label = `objects[${index}]`;
      const object = requireRecord(item, label);
      if (typeof object.geometry !== "string" || !GEOMETRIES.has(object.geometry)) {
        throw new Error(`${label}.geometry \u4E0D\u53D7\u652F\u6301`);
      }
      if (typeof object.animation !== "string" || !ANIMATIONS.has(object.animation)) {
        throw new Error(`${label}.animation \u4E0D\u53D7\u652F\u6301`);
      }
      return {
        geometry: object.geometry,
        position: normalizePosition(requireVec3(object.position, `${label}.position`), bounds),
        scale: normalizeScale(requireVec3(object.scale, `${label}.scale`), bounds),
        rotation: normalizeRotation(requireVec3(object.rotation, `${label}.rotation`)),
        color: requireColor(object.color, `${label}.color`),
        metallic: clamp2(requireNumber(object.metallic, `${label}.metallic`), 0, 1),
        roughness: clamp2(requireNumber(object.roughness, `${label}.roughness`), 0, 1),
        emissive: requireColor(object.emissive, `${label}.emissive`),
        animation: object.animation
      };
    });
    return { title, background, fog, cameraDistance, ambient, objects, cameraMotion, cameraSpeed };
  }

  // examples/web/src/codeEditor.ts
  var MAX_OBJECTS = 128;
  var DEFAULT_CODE = `// scene.objects\uFF1A\u5F53\u524D\u6A21\u578B\u7684\u90E8\u4EF6\u6570\u7EC4
// \u5B57\u6BB5\uFF1Ageometry / position / scale / rotation / color / metallic / roughness / emissive / animation
// \u793A\u4F8B\uFF1A\u628A\u65B9\u4F53\u90E8\u4EF6\u6539\u6210\u62C9\u4E1D\u94A2\uFF0C\u5E76\u65B0\u589E\u4E00\u4E2A\u6DF1\u8272\u5E95\u5EA7
for (const part of scene.objects) {
  if (part.geometry === 'box') {
    part.metallic = 0.7;
    part.roughness = 0.3;
  }
}

api.add('cylinder', [0, 0.05, 0], [3.2, 0.1, 2.2], '#101820', {
  metallic: 0.2,
  roughness: 0.5
});`;
  function cloneScene(scene) {
    return JSON.parse(JSON.stringify(scene));
  }
  function validateEditedScene(value) {
    return validateGeneratedScene(value, { preset: "template", maxObjects: MAX_OBJECTS });
  }
  function createApi(scene) {
    return {
      add(geometry, position, scale, color = "#C9D4E0", options = {}) {
        var _a3, _b, _c, _d, _e;
        if (scene.objects.length >= MAX_OBJECTS) throw new Error(`\u90E8\u4EF6\u6570\u91CF\u5DF2\u8FBE\u4E0A\u9650 ${MAX_OBJECTS}`);
        scene.objects.push({
          geometry,
          position: [...position],
          scale: [...scale],
          rotation: (_a3 = options.rotation) != null ? _a3 : [0, 0, 0],
          color,
          metallic: (_b = options.metallic) != null ? _b : 0.05,
          roughness: (_c = options.roughness) != null ? _c : 0.8,
          emissive: (_d = options.emissive) != null ? _d : "#000000",
          animation: (_e = options.animation) != null ? _e : "static"
        });
        return scene.objects.length - 1;
      },
      update(index, patch) {
        const target = scene.objects[index];
        if (!target) throw new Error(`\u6CA1\u6709\u7B2C ${index} \u4E2A\u90E8\u4EF6`);
        Object.assign(target, patch);
        return target;
      },
      remove(index) {
        if (!scene.objects[index]) throw new Error(`\u6CA1\u6709\u7B2C ${index} \u4E2A\u90E8\u4EF6`);
        scene.objects.splice(index, 1);
      },
      clear() {
        scene.objects.length = 0;
      },
      background(color) {
        scene.background = color;
        scene.fog = color;
      },
      cameraDistance(distance) {
        scene.cameraDistance = distance;
      },
      get count() {
        return scene.objects.length;
      }
    };
  }
  function setupCodeEditorPanel(options) {
    const editor = document.getElementById("code-editor");
    const runButton = document.getElementById("code-run");
    const syncButton = document.getElementById("code-sync");
    const resetButton = document.getElementById("code-reset");
    const status2 = document.getElementById("code-status");
    const menuButton = document.getElementById("code-menu-btn");
    const noop = { sync: () => void 0 };
    if (!editor) return noop;
    const editorField = editor;
    let baseline = null;
    function setStatus(message, isError = false) {
      if (!status2) return;
      status2.textContent = message;
      status2.classList.toggle("error", isError);
    }
    function sync() {
      const scene = options.getScene();
      baseline = scene ? cloneScene(scene) : null;
      if (baseline) {
        setStatus(`\u5DF2\u8F7D\u5165\u5F53\u524D\u6A21\u578B\uFF1A${baseline.objects.length} \u4E2A\u90E8\u4EF6\uFF0C\u53EF\u8FD0\u884C\u4EE3\u7801\u4FEE\u6539`);
      } else {
        setStatus("\u5F53\u524D\u6CA1\u6709\u53EF\u7F16\u8F91\u7684\u751F\u6210\u573A\u666F\uFF0C\u8BF7\u5148\u751F\u6210\u4E00\u4E2A 3D \u573A\u666F", true);
      }
    }
    function run2() {
      if (!baseline) sync();
      if (!baseline) return;
      const source = editorField.value.trim();
      if (!source) {
        setStatus("\u4EE3\u7801\u4E3A\u7A7A\uFF0C\u8BF7\u5148\u7F16\u5199\u811A\u672C", true);
        return;
      }
      try {
        const working = cloneScene(baseline);
        const api = createApi(working);
        const factory = new Function("scene", "api", `"use strict";
${source}`);
        const returned = factory(working, api);
        const result = returned && typeof returned === "object" && Array.isArray(returned.objects) ? returned : working;
        const normalized = validateEditedScene(result);
        options.applyScene(normalized);
        setStatus(`\u5DF2\u5E94\u7528 \xB7 ${normalized.objects.length} \u4E2A\u90E8\u4EF6`);
      } catch (error) {
        setStatus(`\u4EE3\u7801\u8FD0\u884C\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      }
    }
    function reset() {
      if (!baseline) {
        setStatus("\u8FD8\u6CA1\u6709\u53EF\u8FD8\u539F\u7684\u6A21\u578B\uFF0C\u8BF7\u5148\u540C\u6B65\u5F53\u524D\u573A\u666F", true);
        return;
      }
      editorField.value = DEFAULT_CODE;
      options.applyScene(cloneScene(baseline));
      setStatus(`\u5DF2\u8FD8\u539F\u6A21\u578B \xB7 ${baseline.objects.length} \u4E2A\u90E8\u4EF6`);
    }
    editorField.value = DEFAULT_CODE;
    runButton == null ? void 0 : runButton.addEventListener("click", run2);
    syncButton == null ? void 0 : syncButton.addEventListener("click", sync);
    resetButton == null ? void 0 : resetButton.addEventListener("click", reset);
    menuButton == null ? void 0 : menuButton.addEventListener("click", () => {
      window.setTimeout(sync, 0);
    });
    editorField.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        run2();
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        const start = editorField.selectionStart;
        const end = editorField.selectionEnd;
        editorField.setRangeText("  ", start, end, "end");
      }
    });
    setStatus("\u6253\u5F00\u83DC\u5355\u4F1A\u81EA\u52A8\u8F7D\u5165\u5F53\u524D\u6A21\u578B\uFF1B\u70B9\u51FB\u300C\u8FD0\u884C\u300D\u5E94\u7528\u4FEE\u6539");
    return { sync };
  }

  // examples/web/src/materialManager.ts
  var MATERIAL_PRESETS = [
    { id: "steel", name: "\u62C9\u4E1D\u94A2", color: "#C3CBD3", metallic: 0.9, roughness: 0.35, opacity: 1, emissive: "#000000" },
    { id: "chrome", name: "\u629B\u5149\u94EC", color: "#E8EEF5", metallic: 1, roughness: 0.08, opacity: 1, emissive: "#000000" },
    { id: "brass", name: "\u9EC4\u94DC", color: "#C9A24A", metallic: 0.95, roughness: 0.25, opacity: 1, emissive: "#000000" },
    { id: "copper", name: "\u7D2B\u94DC", color: "#B8734A", metallic: 0.9, roughness: 0.3, opacity: 1, emissive: "#000000" },
    { id: "blackmetal", name: "\u54D1\u5149\u9ED1\u91D1\u5C5E", color: "#24282E", metallic: 0.25, roughness: 0.72, opacity: 1, emissive: "#000000" },
    { id: "walnut", name: "\u80E1\u6843\u6728", color: "#8A5A3B", metallic: 0.02, roughness: 0.78, opacity: 1, emissive: "#000000" },
    { id: "oak", name: "\u6D45\u6A61\u6728", color: "#C9A57A", metallic: 0.02, roughness: 0.8, opacity: 1, emissive: "#000000" },
    { id: "marble", name: "\u5927\u7406\u77F3", color: "#E9E6E0", metallic: 0.05, roughness: 0.22, opacity: 1, emissive: "#000000" },
    { id: "concrete", name: "\u6E05\u6C34\u6DF7\u51DD\u571F", color: "#9E9B94", metallic: 0.02, roughness: 0.95, opacity: 1, emissive: "#000000" },
    { id: "ceramic", name: "\u767D\u9676\u74F7", color: "#F3F1EC", metallic: 0.05, roughness: 0.18, opacity: 1, emissive: "#000000" },
    { id: "glass", name: "\u73BB\u7483", color: "#BFD8E6", metallic: 0.1, roughness: 0.05, opacity: 0.35, emissive: "#000000" },
    { id: "rubber", name: "\u6A61\u80F6", color: "#2A2D31", metallic: 0, roughness: 0.95, opacity: 1, emissive: "#000000" },
    { id: "leather", name: "\u76AE\u9769", color: "#6B4A36", metallic: 0.05, roughness: 0.75, opacity: 1, emissive: "#000000" },
    { id: "fabric", name: "\u7EC7\u7269", color: "#B9AA92", metallic: 0, roughness: 1, opacity: 1, emissive: "#000000" },
    { id: "glow-cyan", name: "\u51B7\u5149", color: "#2BE3F2", metallic: 0.2, roughness: 0.3, opacity: 1, emissive: "#2BE3F2" },
    { id: "glow-warm", name: "\u6696\u5149", color: "#FFD9A0", metallic: 0.2, roughness: 0.3, opacity: 1, emissive: "#FFD9A0" }
  ];
  function cloneScene2(scene) {
    return JSON.parse(JSON.stringify(scene));
  }
  function setupMaterialManager(options) {
    const container = document.getElementById("material-presets");
    const scopeSelect = document.getElementById("material-scope");
    const indicesInput = document.getElementById("material-indices");
    const colorInput = document.getElementById("material-color");
    const metallicInput = document.getElementById("material-metallic");
    const roughnessInput = document.getElementById("material-roughness");
    const opacityInput = document.getElementById("material-opacity");
    const emissiveInput = document.getElementById("material-emissive");
    const applyButton = document.getElementById("material-apply");
    const restoreButton = document.getElementById("material-restore");
    const status2 = document.getElementById("material-status");
    const menuButton = document.getElementById("material-menu-btn");
    const noop = { sync: () => void 0 };
    if (!container || !scopeSelect || !indicesInput || !colorInput || !metallicInput || !roughnessInput || !opacityInput || !emissiveInput) {
      return noop;
    }
    const containerField = container;
    const scopeField = scopeSelect;
    const indicesField = indicesInput;
    const colorField = colorInput;
    const metallicField = metallicInput;
    const roughnessField = roughnessInput;
    const opacityField = opacityInput;
    const emissiveField = emissiveInput;
    let baseline = null;
    let working = null;
    let baseOpacities = [];
    let opacities = [];
    function setStatus(message, isError = false) {
      if (!status2) return;
      status2.textContent = message;
      status2.classList.toggle("error", isError);
    }
    function markActive(id) {
      containerField.querySelectorAll(".material-swatch").forEach((button) => {
        button.classList.toggle("active", button.dataset.materialId === id);
      });
    }
    function sync() {
      const scene = options.getScene();
      baseline = scene ? cloneScene2(scene) : null;
      working = scene ? cloneScene2(scene) : null;
      baseOpacities = options.getOpacities().slice();
      opacities = baseOpacities.slice();
      if (scene) setStatus(`\u5DF2\u8F7D\u5165\u5F53\u524D\u6A21\u578B\uFF1A${scene.objects.length} \u4E2A\u90E8\u4EF6\uFF0C\u70B9\u51FB\u6750\u8D28\u5373\u53EF\u5E94\u7528`);
      else setStatus("\u5F53\u524D\u6CA1\u6709\u53EF\u7F16\u8F91\u7684\u751F\u6210\u573A\u666F\uFF0C\u8BF7\u5148\u751F\u6210\u4E00\u4E2A 3D \u573A\u666F", true);
      markActive("");
    }
    function parseIndices() {
      const raw = indicesField.value.trim();
      if (!raw) return [];
      const result = /* @__PURE__ */ new Set();
      for (const token of raw.split(/[,，\s]+/)) {
        if (!token) continue;
        const range = token.match(/^(\d+)\s*[-~]\s*(\d+)$/);
        if (range) {
          const start = Number(range[1]);
          const end = Number(range[2]);
          for (let index = Math.min(start, end); index <= Math.max(start, end); index += 1) {
            if (index >= 1) result.add(index - 1);
          }
        } else if (/^\d+$/.test(token)) {
          const value = Number(token);
          if (value >= 1) result.add(value - 1);
        }
      }
      return [...result].sort((a, b) => a - b);
    }
    function applyPreset(preset, targets) {
      if (!working) sync();
      if (!working) return;
      const scene = working;
      const list = targets.length ? targets : scene.objects.map((_, index) => index);
      let applied = 0;
      for (const index of list) {
        const part = scene.objects[index];
        if (!part) continue;
        part.color = preset.color;
        part.metallic = preset.metallic;
        part.roughness = preset.roughness;
        part.emissive = preset.emissive;
        opacities[index] = preset.opacity;
        applied += 1;
      }
      if (applied === 0) {
        setStatus("\u6CA1\u6709\u5339\u914D\u5230\u53EF\u5E94\u7528\u7684\u90E8\u4EF6\uFF0C\u8BF7\u68C0\u67E5\u7F16\u53F7", true);
        return;
      }
      options.apply(cloneScene2(scene), opacities.slice());
      setStatus(`\u5DF2\u5E94\u7528\u300C${preset.name}\u300D\u5230 ${applied} \u4E2A\u90E8\u4EF6`);
    }
    function fillInputs(preset) {
      colorField.value = preset.color;
      metallicField.value = String(preset.metallic);
      roughnessField.value = String(preset.roughness);
      opacityField.value = String(preset.opacity);
      emissiveField.value = preset.emissive;
    }
    function resolveTargets() {
      if (scopeField.value !== "indices") return [];
      const targets = parseIndices();
      if (targets.length === 0) {
        setStatus("\u8BF7\u8F93\u5165\u6709\u6548\u7684\u90E8\u4EF6\u7F16\u53F7\uFF0C\u4F8B\u5982 1-5,8", true);
        return null;
      }
      return targets;
    }
    function selectPreset(preset) {
      fillInputs(preset);
      markActive(preset.id);
      const targets = resolveTargets();
      if (targets) applyPreset(preset, targets);
    }
    for (const preset of MATERIAL_PRESETS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "material-swatch";
      button.dataset.materialId = preset.id;
      button.title = `${preset.name} \xB7 \u91D1\u5C5E\u5EA6 ${preset.metallic} / \u7C97\u7CD9\u5EA6 ${preset.roughness}`;
      const dot2 = document.createElement("span");
      dot2.className = "material-dot";
      dot2.style.background = `linear-gradient(140deg, ${preset.color} 0%, ${preset.color} 58%, #0b0e13 100%)`;
      if (preset.opacity < 1) dot2.style.opacity = "0.72";
      if (preset.emissive !== "#000000") dot2.style.boxShadow = `0 0 8px ${preset.emissive}`;
      const label = document.createElement("span");
      label.textContent = preset.name;
      button.append(dot2, label);
      button.addEventListener("click", () => selectPreset(preset));
      container.append(button);
    }
    applyButton == null ? void 0 : applyButton.addEventListener("click", () => {
      const targets = resolveTargets();
      if (!targets) return;
      applyPreset(
        {
          id: "custom",
          name: "\u81EA\u5B9A\u4E49\u6750\u8D28",
          color: colorField.value,
          metallic: Number(metallicField.value),
          roughness: Number(roughnessField.value),
          opacity: Number(opacityField.value),
          emissive: emissiveField.value
        },
        targets
      );
    });
    restoreButton == null ? void 0 : restoreButton.addEventListener("click", () => {
      if (!baseline) {
        setStatus("\u8FD8\u6CA1\u6709\u53EF\u8FD8\u539F\u7684\u6750\u8D28\uFF0C\u8BF7\u5148\u540C\u6B65\u5F53\u524D\u6A21\u578B", true);
        return;
      }
      working = cloneScene2(baseline);
      opacities = baseOpacities.slice();
      options.apply(cloneScene2(working), opacities.slice());
      markActive("");
      setStatus(`\u5DF2\u8FD8\u539F\u540C\u6B65\u65F6\u7684\u6750\u8D28 \xB7 ${working.objects.length} \u4E2A\u90E8\u4EF6`);
    });
    scopeField.addEventListener("change", () => {
      indicesField.disabled = scopeField.value !== "indices";
    });
    indicesField.disabled = true;
    menuButton == null ? void 0 : menuButton.addEventListener("click", () => {
      window.setTimeout(sync, 0);
    });
    setStatus("\u6253\u5F00\u83DC\u5355\u4F1A\u81EA\u52A8\u8F7D\u5165\u5F53\u524D\u6A21\u578B\uFF1B\u70B9\u51FB\u6750\u8D28\u5373\u53EF\u5E94\u7528\u5230\u5168\u90E8\u90E8\u4EF6");
    return { sync };
  }

  // examples/web/src/sceneTemplates.ts
  var TEMPLATE_TOTAL = 1e3;
  function mulberry32(seed) {
    let state = seed >>> 0;
    return () => {
      state = state + 1831565813 >>> 0;
      let value = state;
      value = Math.imul(value ^ value >>> 15, value | 1);
      value ^= value + Math.imul(value ^ value >>> 7, value | 61);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }
  function hslToHex(h, s, l) {
    const hue = (h % 360 + 360) % 360;
    const sat = Math.min(1, Math.max(0, s));
    const light = Math.min(1, Math.max(0, l));
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(hue / 60 % 2 - 1));
    const m = light - c / 2;
    let r = 0;
    let g = 0;
    let b = 0;
    if (hue < 60) {
      r = c;
      g = x;
    } else if (hue < 120) {
      r = x;
      g = c;
    } else if (hue < 180) {
      g = c;
      b = x;
    } else if (hue < 240) {
      g = x;
      b = c;
    } else if (hue < 300) {
      r = x;
      b = c;
    } else {
      r = c;
      b = x;
    }
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }
  function makePalette(baseHue, accent, rng2) {
    const drift = (rng2() - 0.5) * 46;
    const hue = baseHue + drift;
    return {
      primary: hslToHex(hue, 0.42 + rng2() * 0.16, 0.48 + rng2() * 0.1),
      secondary: hslToHex(hue + 28, 0.3 + rng2() * 0.12, 0.62 + rng2() * 0.08),
      accent: hslToHex(hue + 190, 0.72, 0.6),
      dark: hslToHex(hue - 16, 0.3, 0.13),
      glow: accent
    };
  }
  function obj(geometry, position, scale, color, options = {}) {
    var _a3, _b, _c, _d, _e;
    return {
      geometry,
      position,
      scale,
      rotation: (_a3 = options.rotation) != null ? _a3 : [0, 0, 0],
      color,
      metallic: (_b = options.metallic) != null ? _b : 0.05,
      roughness: (_c = options.roughness) != null ? _c : 0.78,
      emissive: (_d = options.emissive) != null ? _d : "#000000",
      animation: (_e = options.animation) != null ? _e : "static"
    };
  }
  var METAL = { metallic: 0.62, roughness: 0.32 };
  var GLASS = { metallic: 0.35, roughness: 0.16 };
  var SOFT = { roughness: 0.94 };
  function vary(base, rng2, amount = 0.3) {
    return base * (1 + (rng2() - 0.5) * 2 * amount);
  }
  function jitter(value, rng2, amount = 0.16) {
    return value + (rng2() - 0.5) * 2 * amount;
  }
  function count(rng2, min, max) {
    return min + Math.floor(rng2() * (max - min + 1));
  }
  var FAMILIES = {
    garden: {
      name: "\u60AC\u6D6E\u82B1\u56ED",
      background: "#101A26",
      accent: "#7FD1C1",
      build: (p, rng2) => {
        const objects = [
          obj("box", [0, -0.3, 0], [vary(3.8, rng2, 0.12), 0.5, vary(3.8, rng2, 0.12)], p.dark, { roughness: 0.92 }),
          obj("box", [0, 0.02, 0], [3.5, 0.22, 3.5], p.secondary, SOFT),
          obj("cylinder", [0, 0.2, 0], [vary(1, rng2, 0.2), 0.16, vary(1, rng2, 0.2)], p.glow, { ...GLASS, emissive: p.glow })
        ];
        const trees = count(rng2, 2, 5);
        for (let i = 0; i < trees; i += 1) {
          const angle = i / trees * Math.PI * 2 + jitter(0, rng2, 0.3);
          const radius = vary(1.3, rng2, 0.18);
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          const trunk = vary(0.7, rng2, 0.3);
          const crown = vary(0.6, rng2, 0.28);
          objects.push(
            obj("cylinder", [x, 0.2 + trunk / 2, z], [0.2, trunk, 0.2], "#6B4F2A"),
            obj("icosphere", [x, 0.35 + trunk + crown / 2, z], [crown, crown * 0.95, crown], i % 2 ? p.primary : p.secondary, SOFT)
          );
        }
        if (rng2() > 0.35) {
          objects.push(obj("torus", [0, vary(0.9, rng2, 0.3), 0], [0.62, 0.62, 0.62], p.accent, { ...METAL, emissive: p.glow, animation: "spin" }));
        }
        return objects;
      }
    },
    street: {
      name: "\u57CE\u5E02\u8857\u666F",
      background: "#A9BACB",
      accent: "#E8B33A",
      build: (p, rng2) => {
        const objects = [
          obj("box", [0, 0.05, 0], [6.8, 0.1, 24], "#3B4048", { roughness: 0.95 }),
          obj("box", [-3.9, 0.12, 0], [1.2, 0.24, 24], "#B7BEC6"),
          obj("box", [3.9, 0.12, 0], [1.2, 0.24, 24], "#B7BEC6")
        ];
        const dashes = count(rng2, 7, 12);
        for (let i = 0; i < dashes; i += 1) {
          objects.push(obj("box", [0, 0.11, -11 + i / (dashes - 1) * 22], [0.18, 0.02, vary(1.2, rng2, 0.35)], p.glow));
        }
        const buildingsPerSide = count(rng2, 2, 4);
        const floors = count(rng2, 2, 4);
        for (const side of [-1, 1]) {
          for (let i = 0; i < buildingsPerSide; i += 1) {
            const z = -8 + i / Math.max(1, buildingsPerSide - 1) * 16 + jitter(0, rng2, 0.5);
            const height = vary(3.2, rng2, 0.4);
            const width = vary(3.2, rng2, 0.15);
            const x = side * vary(5.7, rng2, 0.08);
            objects.push(
              obj("box", [x, height / 2, z], [width, height, vary(4.2, rng2, 0.15)], i % 2 ? p.dark : p.primary, { roughness: 0.86 }),
              obj("box", [x, height + 0.1, z], [width + 0.1, 0.2, 4.3], "#0C0F12")
            );
            for (let f = 0; f < floors; f += 1) {
              objects.push(obj("box", [x - side * (width / 2 + 0.06), height * (0.28 + f * 0.22), z], [0.1, 0.5, vary(0.7, rng2, 0.25)], p.glow, { ...GLASS, emissive: p.glow }));
            }
          }
        }
        return objects;
      }
    },
    forest: {
      name: "\u4F4E\u591A\u8FB9\u5F62\u68EE\u6797",
      background: "#16281E",
      accent: "#8FD46A",
      build: (p, rng2) => {
        const objects = [];
        const trees = count(rng2, 5, 9);
        for (let i = 0; i < trees; i += 1) {
          const x = jitter(0, rng2, 3.5);
          const z = jitter(0, rng2, 3.5);
          const scale = vary(1, rng2, 0.35);
          const layers = count(rng2, 1, 3);
          objects.push(obj("cylinder", [x, 0.6 * scale, z], [0.32 * scale, 1.2 * scale, 0.32 * scale], "#6B4F2A"));
          for (let l = 0; l < layers; l += 1) {
            const coneScale = scale * (1 - l * 0.2);
            objects.push(obj("cone", [x, (1.45 + l * 0.6) * scale, z], [1.3 * coneScale, 1.5 * coneScale, 1.3 * coneScale], (i + l) % 2 ? p.primary : p.secondary, SOFT));
          }
        }
        const rocks = count(rng2, 1, 3);
        for (let i = 0; i < rocks; i += 1) {
          objects.push(obj("icosphere", [jitter(0, rng2, 2), 0.28, jitter(0, rng2, 2)], [vary(0.55, rng2, 0.3), vary(0.42, rng2, 0.3), vary(0.5, rng2, 0.3)], p.dark, { roughness: 0.96 }));
        }
        return objects;
      }
    },
    castle: {
      name: "\u57CE\u5821\u8981\u585E",
      background: "#2A3040",
      accent: "#67E8F9",
      build: (p, rng2) => {
        const objects = [
          obj("box", [0, 0.2, 0], [4.8, 0.4, 4], p.dark),
          obj("box", [0, vary(1.4, rng2, 0.2), 0], [vary(2.2, rng2, 0.15), vary(2.4, rng2, 0.2), 2], p.primary, { roughness: 0.82 }),
          obj("box", [0, 0.9, 1.04], [0.8, 1.4, 0.14], "#1F2937")
        ];
        const towers = count(rng2, 2, 4);
        const positions = [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]];
        for (let i = 0; i < towers; i += 1) {
          const [px, pz] = positions[i];
          const height = vary(2.4, rng2, 0.25);
          objects.push(
            obj("cylinder", [px, height / 2, pz], [0.9, height, 0.9], p.secondary),
            obj("cone", [px, height + 0.55, pz], [vary(1.15, rng2, 0.15), 1.2, vary(1.15, rng2, 0.15)], p.accent, METAL),
            obj("box", [px, height * 0.55, pz + 0.48], [0.24, 0.38, 0.08], p.glow, { emissive: p.glow })
          );
        }
        const flags = count(rng2, 1, 2);
        for (let i = 0; i < flags; i += 1) {
          objects.push(obj("box", [i ? 0.6 : -0.6, 3.6 + i * 0.2, 0], [vary(0.7, rng2, 0.2), 0.4, 0.06], p.accent, { emissive: p.glow }));
        }
        return objects;
      }
    },
    snow: {
      name: "\u96EA\u539F\u8425\u5730",
      background: "#C7D6E5",
      accent: "#FFD27A",
      build: (p, rng2) => {
        const scale = vary(1, rng2, 0.18);
        const objects = [
          obj("sphere", [0, 0.85 * scale, 0], [1.7 * scale, 1.7 * scale, 1.7 * scale], "#F8FAFC", SOFT),
          obj("sphere", [jitter(0, rng2, 0.1), 1.9 * scale, 0], [vary(1.25, rng2, 0.12) * scale, 1.25 * scale, 1.25 * scale], "#F8FAFC", SOFT),
          obj("sphere", [jitter(0, rng2, 0.1), 2.75 * scale, 0], [0.92 * scale, 0.92 * scale, 0.92 * scale], "#F8FAFC", SOFT),
          obj("cone", [0, 2.65 * scale, 0.72 * scale], [0.18, vary(0.55, rng2, 0.25), 0.18], "#FB923C", { rotation: [90, 0, 0] }),
          obj("sphere", [-0.18 * scale, 2.9 * scale, 0.45 * scale], [0.12, 0.12, 0.12], "#111827"),
          obj("sphere", [0.18 * scale, 2.9 * scale, 0.45 * scale], [0.12, 0.12, 0.12], "#111827"),
          obj("torus", [0, 2.4 * scale, 0], [1.05 * scale, 1.05 * scale, 1.05 * scale], "#DC2626")
        ];
        const trees = count(rng2, 1, 3);
        for (let i = 0; i < trees; i += 1) {
          const x = (i - 1) * vary(2.1, rng2, 0.15);
          objects.push(obj("cone", [x, vary(1.1, rng2, 0.25), -2.4], [vary(0.9, rng2, 0.2), vary(1.9, rng2, 0.2), vary(0.9, rng2, 0.2)], p.primary, SOFT));
        }
        return objects;
      }
    },
    robot: {
      name: "\u673A\u7532\u673A\u5668\u4EBA",
      background: "#1A2230",
      accent: "#FBBF24",
      build: (p, rng2) => {
        const bodyScale = vary(1, rng2, 0.18);
        const objects = [
          obj("box", [0, 1.5 * bodyScale, 0], [vary(1.2, rng2, 0.15), 1.3 * bodyScale, 0.8], p.primary, METAL),
          obj("box", [0, 2.6 * bodyScale, 0], [vary(0.9, rng2, 0.18), 0.72, 0.72], p.secondary, METAL),
          obj("box", [-0.24, 2.65 * bodyScale, 0.38], [0.18, 0.12, 0.06], p.glow, { emissive: p.glow }),
          obj("box", [0.24, 2.65 * bodyScale, 0.38], [0.18, 0.12, 0.06], p.glow, { emissive: p.glow }),
          obj("box", [0, 1.5 * bodyScale, 0.42], [0.44, 0.44, 0.08], p.accent, { emissive: p.glow })
        ];
        for (const side of [-1, 1]) {
          const tilt = jitter(0, rng2, 22);
          objects.push(
            obj("cylinder", [side * vary(0.86, rng2, 0.1), 1.45 * bodyScale, 0], [0.28, vary(1.1, rng2, 0.2), 0.28], p.secondary, { ...METAL, rotation: [0, 0, tilt * side] }),
            obj("cylinder", [side * 0.34, 0.44, 0], [0.34, vary(0.88, rng2, 0.2), 0.34], p.secondary, METAL)
          );
        }
        if (rng2() > 0.6) objects.push(obj("cone", [0, 3.15 * bodyScale, 0], [0.3, 0.6, 0.3], p.accent, METAL));
        return objects;
      }
    },
    car: {
      name: "\u6982\u5FF5\u8DD1\u8F66",
      background: "#20262E",
      accent: "#93C5FD",
      build: (p, rng2) => {
        const length = vary(2.7, rng2, 0.14);
        const objects = [
          obj("box", [0, 0.7, 0], [length, vary(0.62, rng2, 0.15), vary(1.3, rng2, 0.12)], p.primary, { metallic: 0.5, roughness: 0.28 }),
          obj("box", [jitter(0, rng2, 0.12), 1.2, -0.05], [vary(1.4, rng2, 0.15), 0.6, 1.1], p.secondary, GLASS),
          obj("box", [0, 1.24, 0.52], [1.1, 0.38, 0.06], p.glow, { ...GLASS, emissive: p.glow })
        ];
        for (const x of [-length / 2 + 0.37, length / 2 - 0.37]) {
          for (const z of [-0.7, 0.7]) {
            objects.push(obj("cylinder", [x, 0.4, z], [vary(0.46, rng2, 0.12), 0.26, vary(0.46, rng2, 0.12)], "#111827", { rotation: [0, 0, 90], roughness: 0.9 }));
          }
          objects.push(obj("box", [x * 0.9, 0.76, 0.66], [0.26, 0.18, 0.08], p.glow, { emissive: p.glow }));
        }
        if (rng2() > 0.5) objects.push(obj("box", [0, vary(1.6, rng2, 0.1), -0.05], [vary(1.5, rng2, 0.2), 0.05, 1.1], p.accent, METAL));
        return objects;
      }
    },
    rocket: {
      name: "\u6DF1\u7A7A\u706B\u7BAD",
      background: "#0C1424",
      accent: "#38BDF8",
      build: (p, rng2) => {
        const bodyHeight = vary(2.6, rng2, 0.18);
        const objects = [
          obj("cylinder", [0, bodyHeight / 2 + 0.5, 0], [0.9, bodyHeight, 0.9], "#E5E7EB", METAL),
          obj("cone", [0, bodyHeight + 0.9, 0], [0.9, vary(1.2, rng2, 0.2), 0.9], p.primary, METAL),
          obj("sphere", [0, vary(2.4, rng2, 0.2), 0.44], [0.42, 0.42, 0.16], p.glow, { ...GLASS, emissive: p.glow }),
          obj("cone", [0, 0.05, 0], [0.62, vary(1, rng2, 0.2), 0.62], p.accent, { rotation: [180, 0, 0], emissive: p.accent, animation: "float" })
        ];
        const fins = count(rng2, 2, 4);
        for (let i = 0; i < fins; i += 1) {
          const angle = i / fins * Math.PI * 2;
          objects.push(obj("box", [Math.cos(angle) * 0.58, 0.72, Math.sin(angle) * 0.58], [0.16, vary(1.1, rng2, 0.2), 0.8], p.primary, { rotation: [0, angle * 180 / Math.PI, 18] }));
        }
        return objects;
      }
    },
    spaceship: {
      name: "\u661F\u9645\u98DE\u8239",
      background: "#0A1020",
      accent: "#22D3EE",
      build: (p, rng2) => {
        const length = vary(2.4, rng2, 0.15);
        const objects = [
          obj("sphere", [0, 1.6, 0], [vary(1.3, rng2, 0.12), 0.95, length], p.primary, METAL),
          obj("sphere", [0, 1.9, 0.8], [0.75, 0.5, vary(0.85, rng2, 0.2)], p.glow, { ...GLASS, emissive: p.glow }),
          obj("wedge", [-1.15, 1.4, -0.15], [vary(1.7, rng2, 0.15), 0.34, 1.6], p.secondary, { ...METAL, rotation: [0, 0, -vary(12, rng2, 0.4)] }),
          obj("wedge", [1.15, 1.4, -0.15], [vary(1.7, rng2, 0.15), 0.34, 1.6], p.secondary, { ...METAL, rotation: [0, 0, vary(12, rng2, 0.4)] })
        ];
        const engines = count(rng2, 1, 3);
        for (let i = 0; i < engines; i += 1) {
          const x = engines === 1 ? 0 : (i - (engines - 1) / 2) * 0.6;
          objects.push(
            obj("cylinder", [x, 1.3, -1.4], [0.36, 0.7, 0.36], p.dark, { ...METAL, rotation: [90, 0, 0] }),
            obj("cone", [x, 1.3, -1.85], [0.26, vary(0.6, rng2, 0.25), 0.26], p.glow, { rotation: [-90, 0, 0], emissive: p.glow, animation: "float" })
          );
        }
        return objects;
      }
    },
    windmill: {
      name: "\u7530\u56ED\u98CE\u8F66",
      background: "#DCE7E6",
      accent: "#7C3AED",
      build: (p, rng2) => {
        const towerHeight = vary(3, rng2, 0.18);
        const objects = [
          obj("cylinder", [0, towerHeight / 2, 0], [vary(1, rng2, 0.15), towerHeight, vary(1, rng2, 0.15)], "#D6C7A1"),
          obj("cone", [0, towerHeight + 0.4, 0], [1.4, vary(1.1, rng2, 0.2), 1.4], p.accent),
          obj("box", [0, 0.8, 0.6], [0.45, 0.9, 0.12], "#6B4F2A")
        ];
        const blades = count(rng2, 2, 4);
        for (let i = 0; i < blades; i += 1) {
          objects.push(obj("box", [0, towerHeight, 0.82], [vary(0.2, rng2, 0.3), vary(2.5, rng2, 0.15), 0.14], "#8B5E34", { rotation: [0, 0, 360 / blades * i] }));
        }
        objects.push(obj("sphere", [0, towerHeight - 0.4, 0.7], [0.3, 0.3, 0.24], p.glow, { emissive: p.glow, animation: "spin" }));
        return objects;
      }
    },
    cabin: {
      name: "\u6797\u95F4\u6728\u5C4B",
      background: "#B9C7B2",
      accent: "#FFD27A",
      build: (p, rng2) => {
        const width = vary(2.6, rng2, 0.15);
        const objects = [
          obj("box", [0, 0.15, 0], [3.1, 0.3, 2.8], "#6B7280"),
          obj("box", [0, 1, 0], [width, 1.6, 2.2], "#A86B3D"),
          obj("wedge", [0, 2, 0], [vary(3.3, rng2, 0.12), vary(1.1, rng2, 0.2), 2.8], "#5B3427"),
          obj("box", [0, 0.74, 1.16], [0.62, 1.18, 0.12], "#4A2C1A")
        ];
        for (const x of [-0.82, 0.82]) {
          objects.push(obj("box", [x, 1.2, 1.16], [vary(0.5, rng2, 0.2), 0.5, 0.12], p.glow, { emissive: p.glow, roughness: 0.35 }));
        }
        const trees = count(rng2, 1, 3);
        for (let i = 0; i < trees; i += 1) {
          const x = jitter((i - 1) * 2.4, rng2, 0.2);
          objects.push(
            obj("cylinder", [x, 0.5, -0.4], [0.24, vary(1, rng2, 0.25), 0.24], "#6B4F2A"),
            obj("cone", [x, vary(1.25, rng2, 0.2), -0.4], [vary(0.9, rng2, 0.2), vary(1.2, rng2, 0.2), vary(0.9, rng2, 0.2)], p.primary, SOFT)
          );
        }
        return objects;
      }
    },
    camera: {
      name: "\u590D\u53E4\u76F8\u673A",
      background: "#C9CDD2",
      accent: "#C73E35",
      build: (p, rng2) => {
        const lensLength = vary(0.8, rng2, 0.25);
        const objects = [
          obj("box", [0, 1.15, 0], [vary(2.7, rng2, 0.12), 1.6, 1], p.primary, METAL),
          obj("box", [0, 2.02, 0], [2.85, 0.16, 1.05], p.secondary, METAL),
          obj("cylinder", [0, 1.15, 0.72], [1.45, 0.18, 1.45], "#363B40", METAL),
          obj("cylinder", [0, 1.15, 0.72 + lensLength / 2], [vary(1.2, rng2, 0.15), lensLength, vary(1.2, rng2, 0.15)], "#171B20", METAL),
          obj("torus", [0, 1.15, 0.72 + lensLength], [1.2, 1.2, 1.2], p.secondary, METAL),
          obj("cylinder", [0, 1.15, 0.75 + lensLength], [0.82, 0.06, 0.82], p.glow, { ...GLASS, emissive: p.glow })
        ];
        if (rng2() > 0.5) objects.push(obj("sphere", [vary(1.05, rng2, 0.15), 1.7, 0.55], [0.12, 0.12, 0.08], p.accent, METAL));
        objects.push(obj("box", [-1, 1.9, 0.6], [0.3, 0.24, 0.05], "#22384A", GLASS));
        return objects;
      }
    },
    cat: {
      name: "\u6A58\u732B\u4E0E\u623F\u95F4",
      background: "#2A1D15",
      accent: "#F0A05A",
      build: (p, rng2) => {
        const catScale = vary(1, rng2, 0.18);
        const objects = [
          obj("box", [0, -0.08, 0], [8, 0.16, 6], "#B98E5E", SOFT),
          obj("box", [0, 2, -2.7], [8, 4, 0.2], "#E9D6B8", SOFT),
          obj("cylinder", [0, 0.05, 0.5], [2.6, 0.1, 2], "#EFDCC0", SOFT),
          obj("icosphere", [0, 1 * catScale, -0.08], [1.1 * catScale, 0.92 * catScale, 0.95 * catScale], "#E07A2F", SOFT),
          obj("icosphere", [jitter(0, rng2, 0.12), 1.9 * catScale, 0.12], [0.9 * catScale, 0.82 * catScale, 0.82 * catScale], "#E07A2F", SOFT),
          obj("icosphere", [-0.34, 2 * catScale, 0.78], [0.17, 0.19, 0.12], "#332217", { roughness: 0.3 }),
          obj("icosphere", [0.34, 2 * catScale, 0.78], [0.17, 0.19, 0.12], "#332217", { roughness: 0.3 }),
          obj("icosphere", [0, 1.75 * catScale, 0.9], [0.11, 0.08, 0.07], "#E58F80", SOFT)
        ];
        for (const x of [-0.5, 0.5]) {
          objects.push(
            obj("cone", [x * 1.1, 2.6 * catScale, 0.02], [0.3, vary(0.46, rng2, 0.25), 0.28], "#E07A2F", SOFT),
            obj("cylinder", [x, 0.32, 0.5], [0.24, vary(0.64, rng2, 0.2), 0.24], "#E07A2F", SOFT)
          );
        }
        if (rng2() > 0.5) objects.push(obj("torus", [vary(0.85, rng2, 0.2), 0.3, -0.1], [0.6, 0.45, 0.3], p.accent, { rotation: [90, 0, 0], ...SOFT }));
        return objects;
      }
    },
    interior: {
      name: "\u6781\u7B80\u5BA2\u5385",
      background: "#E9EFF1",
      accent: "#FFD9A0",
      build: (p, rng2) => {
        const sofaWidth = vary(1.6, rng2, 0.18);
        const objects = [
          obj("box", [0, -0.08, 0], [10, 0.16, 8], "#C9AC83"),
          obj("box", [0, 1.6, -4], [10, 3.2, 0.12], "#F1EDE6", SOFT),
          obj("box", [-5, 1.6, 0], [0.12, 3.2, 8], "#F1EDE6", SOFT),
          obj("box", [0, 0.03, 0.8], [vary(6.4, rng2, 0.12), 0.06, 4.6], "#D8CDBD", SOFT),
          obj("cylinder", [-1.4, 0.4, 1.3], [sofaWidth, 0.5, 1.3], p.primary, SOFT),
          obj("cylinder", [1.9, 0.4, 0.7], [0.9, 0.4, 0.8], p.secondary, SOFT),
          obj("cylinder", [0.3, 0.5, 0.6], [1.3, 0.12, 1.3], "#E8DDCB", { roughness: 0.35 }),
          obj("box", [-2, 2.5, -3.93], [2.4, 1.8, 0.08], p.glow, { ...GLASS, emissive: p.glow })
        ];
        const plants = count(rng2, 1, 3);
        for (let i = 0; i < plants; i += 1) {
          const x = i === 0 ? -4 : i === 1 ? 3.6 : jitter(0, rng2, 3);
          objects.push(
            obj("cylinder", [x, 0.3, -3], [0.5, vary(0.6, rng2, 0.25), 0.5], "#8A6A4F"),
            obj("icosphere", [x, vary(1, rng2, 0.2), -3], [vary(0.8, rng2, 0.2), 0.85, vary(0.8, rng2, 0.2)], "#3F5C3C", SOFT)
          );
        }
        return objects;
      }
    },
    tank: {
      name: "\u4E3B\u6218\u5766\u514B",
      background: "#2A3038",
      accent: "#FFE7B0",
      build: (p, rng2) => {
        const hull = "#141A10";
        const barrelAngle = jitter(22, rng2, 14);
        const hullWidth = vary(2.5, rng2, 0.16);
        const hullLength = vary(4, rng2, 0.12);
        const turretYaw = jitter(0, rng2, 18);
        const objects = [
          obj("box", [0, 0.92, 0], [hullWidth, vary(0.9, rng2, 0.15), hullLength], hull, { roughness: 0.88, rotation: [jitter(0, rng2, 4), 0, 0] }),
          obj("box", [0, 0.98, 1.9], [2.3, 0.6, 0.5], hull, { rotation: [barrelAngle, 0, 0] }),
          obj("cylinder", [0, 1.4, -0.15], [vary(1.55, rng2, 0.16), 0.26, vary(1.55, rng2, 0.16)], "#0E120B", METAL),
          obj("box", [0, vary(1.75, rng2, 0.12), -0.18], [vary(1.9, rng2, 0.18), vary(0.78, rng2, 0.2), vary(1.9, rng2, 0.18)], "#171E12", { rotation: [0, turretYaw, 0] }),
          obj("cylinder", [0, 1.92, 1.9], [0.18, vary(2.6, rng2, 0.25), 0.18], "#0E120B", { ...METAL, rotation: [90, 0, 0] }),
          obj("box", [-0.88, 1, 2.02], [0.28, 0.18, 0.1], p.glow, { emissive: p.glow }),
          obj("box", [0.88, 1, 2.02], [0.28, 0.18, 0.1], p.glow, { emissive: p.glow })
        ];
        if (rng2() > 0.5) objects.push(obj("box", [jitter(0, rng2, 0.3), 2.3, -0.18], [0.9, 0.16, 0.5], p.accent, METAL));
        const wheels = count(rng2, 3, 5);
        for (const side of [-1, 1]) {
          const x = side * 1.45;
          objects.push(obj("box", [x, 0.6, 0], [0.52, 0.86, 4.2], "#080A07", { roughness: 0.95 }));
          for (let i = 0; i < wheels; i += 1) {
            objects.push(obj("cylinder", [x + side * 0.3, 0.58, -1.5 + i / (wheels - 1) * 3], [0.56, 0.16, 0.56], "#0A0D08", { rotation: [0, 0, 90] }));
          }
        }
        return objects;
      }
    },
    knife: {
      name: "\u6218\u672F\u5315\u9996",
      background: "#0D141B",
      accent: "#2BE3F2",
      build: (p, rng2) => {
        const steel = "#B9C6D2";
        const bladeLength = vary(1.4, rng2, 0.22);
        const objects = [
          obj("cylinder", [0, 0.09, 0], [2.4, 0.18, 1.5], "#12181F", METAL),
          obj("torus", [0, 0.55, 0], [0.5, 0.66, 0.66], "#5A6672", METAL),
          obj("box", [0, 2, 0], [0.6, 1.8, 0.36], "#22282F", METAL),
          obj("box", [0, 2, 0.24], [0.05, 1.1, 0.012], p.glow, { emissive: p.glow }),
          obj("box", [0, 3.05, 0], [vary(1.5, rng2, 0.15), 0.22, 0.44], "#22282F", METAL),
          obj("box", [0, 3.1 + bladeLength / 2, 0], [0.95, bladeLength, 0.14], steel, { metallic: 0.88, roughness: 0.18 }),
          obj("wedge", [0, 3.1 + bladeLength, 0], [0.95, vary(1.3, rng2, 0.2), 0.14], steel, { metallic: 0.88, roughness: 0.18 })
        ];
        const teeth = count(rng2, 3, 6);
        for (let i = 0; i < teeth; i += 1) {
          objects.push(obj("wedge", [-0.48, 3.3 + i * (bladeLength / teeth), 0], [0.15, 0.13, 0.1], steel, { rotation: [0, 0, 90], metallic: 0.88 }));
        }
        return objects;
      }
    },
    badge: {
      name: "\u8363\u8000\u5FBD\u7AE0",
      background: "#3A3F45",
      accent: "#DDB247",
      build: (p, rng2) => {
        const gold = "#AD7C16";
        const shieldScale = vary(1, rng2, 0.15);
        const objects = [
          obj("cylinder", [0, 1.9, 0], [2.8, 0.34, 3.5], "#6F4E0C", { ...METAL, rotation: [90, 0, 0] }),
          obj("sphere", [0, 2.15, 0.24], [1.4 * shieldScale, 1.7 * shieldScale, 0.58], "#0E9A3C", { metallic: 0.12, roughness: 0.08, emissive: "#0A4A20" }),
          obj("torus", [0, 2.15, 0.34], [1.45 * shieldScale, 1.75 * shieldScale, 1], gold, METAL),
          obj("torus", [0, 1.95, 0.16], [1.85, 2.2, 1], gold, METAL),
          obj("box", [0, 0.95, 0.1], [1.1, 0.95, 0.22], "#6F4E0C", METAL),
          obj("sphere", [0, 3.5, 0.08], [0.22, 0.22, 0.18], p.accent, METAL)
        ];
        const curls = count(rng2, 1, 3);
        for (let i = 0; i < curls; i += 1) {
          const x = (i - (curls - 1) / 2) * vary(1.15, rng2, 0.15);
          objects.push(obj("torus", [x, 1.6, 0.2], [0.58, 0.58, 0.85], p.accent, METAL));
        }
        return objects;
      }
    },
    tree: {
      name: "\u82F9\u679C\u6811",
      background: "#C5D8C0",
      accent: "#EF4444",
      build: (p, rng2) => {
        const trunkHeight = vary(1.4, rng2, 0.25);
        const objects = [
          obj("cylinder", [0, trunkHeight / 2, 0], [vary(0.4, rng2, 0.2), trunkHeight, vary(0.4, rng2, 0.2)], "#6B4F2A"),
          obj("cone", [0, 1.7, 0], [vary(1.7, rng2, 0.15), vary(1.7, rng2, 0.15), vary(1.7, rng2, 0.15)], "#2F7D4A", SOFT),
          obj("cone", [0, 2.5, 0], [vary(1.3, rng2, 0.15), vary(1.45, rng2, 0.15), vary(1.3, rng2, 0.15)], "#3C9658", SOFT),
          obj("cone", [0, 3.2, 0], [vary(0.85, rng2, 0.2), vary(1.15, rng2, 0.2), vary(0.85, rng2, 0.2)], "#4CAF50", SOFT)
        ];
        const apples = count(rng2, 2, 6);
        for (let i = 0; i < apples; i += 1) {
          const angle = i / apples * Math.PI * 2 + jitter(0, rng2, 0.4);
          const radius = vary(0.8, rng2, 0.25);
          objects.push(obj("sphere", [Math.cos(angle) * radius, jitter(1.6, rng2, 1.2), Math.sin(angle) * radius], [0.2, 0.2, 0.2], p.accent, { roughness: 0.42 }));
        }
        return objects;
      }
    }
  };
  var FAMILY_KEYS = Object.keys(FAMILIES);
  var THEME_WORDS = [
    "\u6668\u66E6",
    "\u8584\u66AE",
    "\u5348\u591C",
    "\u9713\u8679",
    "\u971C\u767D",
    "\u96E8\u5B63",
    "\u66AE\u5149",
    "\u6DF1\u7A7A",
    "\u590D\u53E4",
    "\u672A\u6765",
    "\u9759\u8C27",
    "\u70BD\u70C8",
    "\u8584\u96FE",
    "\u66DC\u91D1",
    "\u7FE1\u7FE0",
    "\u8D64\u971E",
    "\u9752\u5C9A",
    "\u7425\u73C0",
    "\u6708\u8680",
    "\u661F\u5C18",
    "\u7409\u7483",
    "\u58A8\u5F71",
    "\u6696\u9633",
    "\u5BD2\u94A2",
    "\u7FE0\u5FAE",
    "\u5E7B\u5F69",
    "\u4E91\u9699",
    "\u96FE\u51C7",
    "\u938F\u91D1",
    "\u82CD\u7A79"
  ];
  function sceneSignature(scene) {
    const objects = scene.objects;
    if (objects.length === 0) return "empty";
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const object of objects) {
      minX = Math.min(minX, object.position[0]);
      maxX = Math.max(maxX, object.position[0]);
      minY = Math.min(minY, object.position[1]);
      maxY = Math.max(maxY, object.position[1]);
      minZ = Math.min(minZ, object.position[2]);
      maxZ = Math.max(maxZ, object.position[2]);
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const cz = (minZ + maxZ) / 2;
    const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-3);
    const q = (value) => Math.round(value / (span * 0.02));
    const tokens = objects.map((object) => `${object.geometry}:${q(object.position[0] - cx)},${q(object.position[1] - cy)},${q(object.position[2] - cz)}:${q(object.scale[0] / span)},${q(object.scale[1] / span)},${q(object.scale[2] / span)}:${Math.round(object.rotation[0] / 10)},${Math.round(object.rotation[1] / 10)},${Math.round(object.rotation[2] / 10)}`);
    tokens.sort();
    return `${objects.length}|${tokens.join(";")}`;
  }
  function createTemplateCatalog(total = TEMPLATE_TOTAL) {
    const safeTotal = Math.max(1, Math.floor(total));
    const catalog = [];
    const seen = /* @__PURE__ */ new Set();
    const maxCandidates = safeTotal * 24;
    let candidate = 0;
    while (catalog.length < safeTotal && candidate < maxCandidates) {
      const family = FAMILY_KEYS[candidate % FAMILY_KEYS.length];
      const spec = FAMILIES[family];
      const seed = (2654435769 ^ Math.imul(candidate + 1, 2246822507) ^ Math.imul(candidate + 7, 3266489909)) >>> 0;
      const accepted = catalog.length;
      const theme = THEME_WORDS[accepted % THEME_WORDS.length];
      const variant = Math.floor(accepted / FAMILY_KEYS.length) + 1;
      const meta = {
        id: `tpl-${String(accepted + 1).padStart(4, "0")}`,
        index: accepted,
        name: `${theme}\xB7${spec.name} ${String(variant).padStart(3, "0")}`,
        family,
        familyName: spec.name,
        seed,
        tags: `${theme} ${spec.name} ${family} ${spec.background} ${spec.accent}`
      };
      const signature = sceneSignature(materializeTemplate(meta));
      if (!seen.has(signature)) {
        seen.add(signature);
        catalog.push(meta);
      }
      candidate += 1;
    }
    return catalog;
  }
  function materializeTemplate(meta) {
    const spec = FAMILIES[meta.family];
    if (!spec) throw new Error(`\u672A\u77E5\u573A\u666F\u65CF\uFF1A${meta.family}`);
    const rng2 = mulberry32(meta.seed);
    const baseHue = meta.index * 137.508 % 360;
    const palette = makePalette(baseHue, spec.accent, rng2);
    const objects = spec.build(palette, rng2);
    const motionPool = ["orbit", "dolly", "crane", "sway"];
    const cameraMotion = motionPool[meta.seed % motionPool.length];
    const cameraSpeed = 0.6 + rng2() * 0.7;
    const scene = {
      title: meta.name,
      background: spec.background,
      fog: spec.background,
      cameraDistance: 9 + rng2() * 4,
      ambient: 0.36 + rng2() * 0.18,
      cameraMotion,
      cameraSpeed,
      objects
    };
    return validateGeneratedScene(scene, { preset: "template" });
  }
  function filterTemplates(catalog, query) {
    const needle = query.trim().toLowerCase();
    if (!needle) return [...catalog];
    return catalog.filter((meta) => meta.name.toLowerCase().includes(needle) || meta.familyName.toLowerCase().includes(needle) || meta.tags.toLowerCase().includes(needle) || meta.id.toLowerCase().includes(needle));
  }

  // examples/web/src/scenePanel.ts
  var PAGE_SIZE = 50;
  function el2(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }
  function miniButton2(label, danger = false) {
    const button = el2("button", danger ? "mini-btn danger" : "mini-btn");
    button.type = "button";
    button.textContent = label;
    return button;
  }
  function setupScenePanel(options) {
    var _a3;
    const sceneSettings = document.getElementById("scene-settings");
    const sceneList = document.getElementById("scene-list");
    const sceneLoad = document.getElementById("scene-load");
    const sceneClear = document.getElementById("scene-clear");
    const sceneCount = document.getElementById("scene-count");
    const sceneSearch = document.getElementById("scene-search");
    const scenePrev = document.getElementById("scene-prev");
    const sceneNext = document.getElementById("scene-next");
    const scenePage = document.getElementById("scene-page");
    if (!sceneSettings || !sceneList || !sceneLoad || !sceneClear || !sceneCount || !sceneSearch || !scenePrev || !sceneNext || !scenePage) {
      throw new Error("\u627E\u4E0D\u5230\u573A\u666F\u9762\u677F\u5143\u7D20");
    }
    const listEl = sceneList;
    const loadEl = sceneLoad;
    const countEl = sceneCount;
    const catalog = createTemplateCatalog((_a3 = options.total) != null ? _a3 : TEMPLATE_TOTAL);
    let filtered = catalog;
    let page = 0;
    let selectedId = null;
    const totalPages = () => Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    function refreshSceneList() {
      const pages = totalPages();
      if (page >= pages) page = pages - 1;
      const start = page * PAGE_SIZE;
      const visible = filtered.slice(start, start + PAGE_SIZE);
      countEl.textContent = `${filtered.length} / ${catalog.length} \u4E2A\u573A\u666F\u6A21\u677F`;
      if (scenePage) scenePage.textContent = `${page + 1} / ${pages}`;
      if (scenePrev) scenePrev.disabled = page <= 0;
      if (sceneNext) sceneNext.disabled = page >= pages - 1;
      listEl.innerHTML = "";
      if (visible.length === 0) {
        const empty = el2("div", "scene-empty");
        empty.textContent = "\u6CA1\u6709\u5339\u914D\u7684\u573A\u666F\u6A21\u677F";
        listEl.appendChild(empty);
        return;
      }
      for (const meta of visible) {
        const item = el2("div", "scene-item");
        if (meta.id === selectedId) item.classList.add("selected");
        item.dataset.id = meta.id;
        const nameLabel = el2("span", "scene-name");
        nameLabel.textContent = meta.name;
        nameLabel.dataset.id = meta.id;
        const versionLabel = el2("span", "scene-version");
        versionLabel.textContent = meta.familyName;
        const loadButton = miniButton2("\u52A0\u8F7D");
        item.appendChild(nameLabel);
        item.appendChild(versionLabel);
        item.appendChild(loadButton);
        listEl.appendChild(item);
      }
    }
    function selectScene(id) {
      selectedId = id;
      for (const item of Array.from(listEl.children)) {
        item.classList.toggle("selected", item.dataset.id === id);
      }
    }
    function loadScene(id) {
      const meta = catalog.find((item) => item.id === id);
      if (!meta) {
        options.notify(`\u573A\u666F\u6A21\u677F "${id}" \u4E0D\u5B58\u5728`, true);
        return;
      }
      selectedId = id;
      loadEl.disabled = true;
      loadEl.textContent = "\u52A0\u8F7D\u4E2D...";
      try {
        const scene = materializeTemplate(meta);
        options.onLoadScene(scene);
        options.notify(`\u5DF2\u52A0\u8F7D\u573A\u666F\u6A21\u677F\uFF1A${meta.name}\uFF08${scene.objects.length} \u4E2A\u7269\u4EF6\uFF09`, false);
      } catch (error) {
        options.notify(`\u52A0\u8F7D\u5931\u8D25\uFF1A${(error == null ? void 0 : error.message) || "\u672A\u77E5\u9519\u8BEF"}`, true);
      } finally {
        loadEl.disabled = false;
        loadEl.textContent = "\u52A0\u8F7D\u573A\u666F";
        refreshSceneList();
      }
    }
    sceneList.addEventListener("click", (event) => {
      const target = event.target;
      const item = target.closest(".scene-item");
      if (!item) return;
      const id = item.dataset.id;
      if (!id) return;
      if (target.classList.contains("mini-btn")) {
        loadScene(id);
        return;
      }
      selectScene(id);
    });
    sceneList.addEventListener("dblclick", (event) => {
      const target = event.target;
      const item = target.closest(".scene-item");
      const id = item == null ? void 0 : item.dataset.id;
      if (id) loadScene(id);
    });
    sceneLoad.addEventListener("click", () => {
      if (selectedId) loadScene(selectedId);
      else options.notify("\u8BF7\u5148\u9009\u62E9\u4E00\u4E2A\u573A\u666F\u6A21\u677F", true);
    });
    sceneClear.addEventListener("click", () => {
      options.notify("\u573A\u666F\u6A21\u677F\u4E3A\u5185\u7F6E\u8D44\u6E90\uFF0C\u4E0D\u80FD\u5220\u9664\uFF1B\u5982\u9700\u6E05\u7A7A\u89C6\u53E3\u8BF7\u4F7F\u7528\u5176\u5B83\u9762\u677F", false);
    });
    sceneSearch == null ? void 0 : sceneSearch.addEventListener("input", () => {
      filtered = filterTemplates(catalog, sceneSearch.value);
      page = 0;
      selectedId = null;
      refreshSceneList();
    });
    scenePrev == null ? void 0 : scenePrev.addEventListener("click", () => {
      if (page > 0) {
        page -= 1;
        refreshSceneList();
      }
    });
    sceneNext == null ? void 0 : sceneNext.addEventListener("click", () => {
      if (page < totalPages() - 1) {
        page += 1;
        refreshSceneList();
      }
    });
    refreshSceneList();
  }

  // examples/web/src/algorithmMode.ts
  var ALGORITHM_PARAMS = {
    uAlgoDx: 1,
    uAlgoDy: 1,
    uAlgoI: 1,
    uAlgoX1: 0,
    uAlgoGain: 32e3
  };
  function setupAlgorithmMode(options) {
    const snapshots = /* @__PURE__ */ new Map();
    let enabled = false;
    let elapsedTime = 0;
    function applyMaterial(material) {
      if (!snapshots.has(material)) snapshots.set(material, material.clone());
      material.type = "algorithm";
      material.uniforms.uAlgoTime = Math.max(elapsedTime, 1);
      material.uniforms.uAlgoDx = ALGORITHM_PARAMS.uAlgoDx;
      material.uniforms.uAlgoDy = ALGORITHM_PARAMS.uAlgoDy;
      material.uniforms.uAlgoI = ALGORITHM_PARAMS.uAlgoI;
      material.uniforms.uAlgoX1 = ALGORITHM_PARAMS.uAlgoX1;
      material.uniforms.uAlgoGain = ALGORITHM_PARAMS.uAlgoGain;
      material.markDirty();
    }
    function applyAll() {
      for (const mesh of options.getTargets()) applyMaterial(mesh.material);
    }
    function restoreAll() {
      for (const [material, snapshot] of snapshots) {
        material.type = snapshot.type;
        material.baseColor.copy(snapshot.baseColor);
        material.emissive.copy(snapshot.emissive);
        material.emissiveIntensity = snapshot.emissiveIntensity;
        material.opacity = snapshot.opacity;
        material.alphaMode = snapshot.alphaMode;
        material.depthWrite = snapshot.depthWrite;
        material.depthTest = snapshot.depthTest;
        material.side = snapshot.side;
        material.uniforms = { ...snapshot.uniforms };
        material.markDirty();
      }
      snapshots.clear();
    }
    function setEnabled(next) {
      if (next === enabled) {
        if (next) applyAll();
        return;
      }
      enabled = next;
      if (next) {
        elapsedTime = 0;
        applyAll();
      } else {
        restoreAll();
      }
    }
    function update(deltaTime) {
      if (!enabled) return;
      elapsedTime += deltaTime;
      for (const material of snapshots.keys()) {
        material.uniforms.uAlgoTime = Math.max(elapsedTime, 1);
      }
    }
    return {
      isEnabled: () => enabled,
      setEnabled,
      update
    };
  }

  // examples/web/src/lens.ts
  var DEG = Math.PI / 180;
  var HALF_SENSOR = 18;
  var EFFECTS = {
    none: { contrast: 1, saturate: 1, sepia: 0, grayscale: 0, hue: 0, brightness: 1, vignette: 0 },
    cinema: { contrast: 1.12, saturate: 0.94, sepia: 0.1, grayscale: 0, hue: -6, brightness: 1, vignette: 0.45 },
    mono: { contrast: 1.18, saturate: 1, sepia: 0, grayscale: 1, hue: 0, brightness: 1, vignette: 0.35 },
    retro: { contrast: 1.06, saturate: 0.85, sepia: 0.42, grayscale: 0, hue: 0, brightness: 0.98, vignette: 0.5 },
    cool: { contrast: 1.05, saturate: 1.15, sepia: 0, grayscale: 0, hue: -12, brightness: 1.02, vignette: 0.25 },
    punch: { contrast: 1.4, saturate: 1.08, sepia: 0, grayscale: 0, hue: 0, brightness: 1, vignette: 0.15 }
  };
  function clamp3(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
  function normalizeDegrees(radians) {
    const degrees = radians / DEG;
    return ((degrees + 180) % 360 + 360) % 360 - 180;
  }
  function buildFilter(recipe, amount) {
    const parts = [];
    const contrast = 1 + (recipe.contrast - 1) * amount;
    const saturate = 1 + (recipe.saturate - 1) * amount;
    const brightness = 1 + (recipe.brightness - 1) * amount;
    if (Math.abs(contrast - 1) > 1e-3) parts.push(`contrast(${contrast.toFixed(3)})`);
    if (Math.abs(saturate - 1) > 1e-3) parts.push(`saturate(${saturate.toFixed(3)})`);
    if (Math.abs(brightness - 1) > 1e-3) parts.push(`brightness(${brightness.toFixed(3)})`);
    if (recipe.sepia > 0) parts.push(`sepia(${(recipe.sepia * amount).toFixed(3)})`);
    if (recipe.grayscale > 0) parts.push(`grayscale(${(recipe.grayscale * amount).toFixed(3)})`);
    if (Math.abs(recipe.hue) > 0.1) parts.push(`hue-rotate(${(recipe.hue * amount).toFixed(1)}deg)`);
    return parts.length ? parts.join(" ") : "none";
  }
  function setupLensPanel(options) {
    const menuButton = document.getElementById("lens-menu-btn");
    const yawInput = document.getElementById("lens-yaw");
    const pitchInput = document.getElementById("lens-pitch");
    const rollInput = document.getElementById("lens-roll");
    const distanceInput = document.getElementById("lens-distance");
    const focalInput = document.getElementById("lens-focal");
    const presetSelect = document.getElementById("lens-preset");
    const effectInput = document.getElementById("lens-effect");
    const resetButton = document.getElementById("lens-reset");
    const syncButton = document.getElementById("lens-sync");
    const overlay = document.getElementById("lens-overlay");
    const yawValue = document.getElementById("lens-yaw-value");
    const pitchValue = document.getElementById("lens-pitch-value");
    const rollValue = document.getElementById("lens-roll-value");
    const distanceValue = document.getElementById("lens-distance-value");
    const focalValue = document.getElementById("lens-focal-value");
    const effectValue = document.getElementById("lens-effect-value");
    const status2 = document.getElementById("lens-status");
    const noop = { sync: () => void 0 };
    if (!yawInput || !pitchInput || !rollInput || !distanceInput || !focalInput || !presetSelect || !effectInput || !resetButton || !syncButton) {
      return noop;
    }
    const controls = options.controls;
    const camera = options.cameraNode.camera;
    const yawField = yawInput;
    const pitchField = pitchInput;
    const rollField = rollInput;
    const distanceField = distanceInput;
    const focalField = focalInput;
    const presetField = presetSelect;
    const effectField = effectInput;
    function updateLabels() {
      if (yawValue) yawValue.textContent = `${Math.round(Number(yawField.value))}\xB0`;
      if (pitchValue) pitchValue.textContent = `${Math.round(Number(pitchField.value))}\xB0`;
      if (rollValue) rollValue.textContent = `${Math.round(Number(rollField.value))}\xB0`;
      if (distanceValue) distanceValue.textContent = `${Number(distanceField.value).toFixed(1)}`;
      if (focalValue) focalValue.textContent = `${Math.round(Number(focalField.value))}mm`;
      if (effectValue) effectValue.textContent = `${Math.round(Number(effectField.value))}%`;
    }
    function applyEffect() {
      var _a3;
      const recipe = (_a3 = EFFECTS[presetField.value]) != null ? _a3 : EFFECTS.none;
      const amount = clamp3(Number(effectField.value) / 100, 0, 1);
      options.canvas.style.filter = buildFilter(recipe, amount);
      if (overlay) overlay.style.opacity = String(recipe.vignette * amount);
      if (status2) {
        status2.textContent = `\u89C6\u89D2 ${camera.fov.toFixed(0)}\xB0 \xB7 \u8DDD\u79BB ${controls.distance.toFixed(1)} \xB7 \u6548\u679C\u5F3A\u5EA6 ${Math.round(amount * 100)}%`;
      }
      updateLabels();
    }
    function applyDirection() {
      const azimuth = Number(yawField.value) * DEG;
      const polar = (90 - Number(pitchField.value)) * DEG;
      controls.setOrientation(azimuth, polar);
      updateLabels();
    }
    function applyFocal() {
      const focal = clamp3(Number(focalField.value), 8, 200);
      const fov = clamp3(2 * Math.atan(HALF_SENSOR / focal) / DEG, 8, 120);
      camera.setPerspective(fov, camera.near, camera.far);
      applyEffect();
    }
    function sync() {
      const elevation = 90 - controls.polar / DEG;
      yawField.value = String(Math.round(normalizeDegrees(controls.azimuth)));
      pitchField.value = String(Math.round(clamp3(elevation, -89, 89)));
      rollField.value = String(Math.round(controls.roll / DEG));
      distanceField.value = controls.distance.toFixed(1);
      const focal = HALF_SENSOR / Math.tan(camera.fov * DEG / 2);
      focalField.value = String(Math.round(clamp3(focal, 8, 200)));
      applyEffect();
    }
    yawField.addEventListener("input", applyDirection);
    pitchField.addEventListener("input", applyDirection);
    rollField.addEventListener("input", () => {
      controls.setRoll(Number(rollField.value) * DEG);
      applyEffect();
    });
    distanceField.addEventListener("input", () => {
      controls.setDistance(Number(distanceField.value));
      applyEffect();
    });
    focalField.addEventListener("input", applyFocal);
    presetField.addEventListener("change", applyEffect);
    effectField.addEventListener("input", applyEffect);
    syncButton.addEventListener("click", sync);
    resetButton.addEventListener("click", () => {
      yawField.value = "45";
      pitchField.value = "30";
      rollField.value = "0";
      distanceField.value = "10.5";
      focalField.value = "35";
      presetField.value = "none";
      effectField.value = "60";
      applyDirection();
      controls.setRoll(0);
      controls.setDistance(10.5);
      applyFocal();
    });
    menuButton == null ? void 0 : menuButton.addEventListener("click", () => {
      window.setTimeout(sync, 0);
    });
    return { sync };
  }

  // examples/web/src/radialMenu.ts
  var MENU_SIZE = 380;
  var RADIUS = 158;
  function clamp4(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }
  function setupRadialMenu(canvasId = "scene") {
    const canvas2 = document.getElementById(canvasId);
    const menubar = document.getElementById("menubar");
    if (!canvas2 || !menubar) return { close: () => void 0 };
    const canvasField = canvas2;
    const menubarField = menubar;
    function openMenu(label) {
      var _a3;
      const menu = Array.from(menubarField.querySelectorAll(".menu")).find((item) => {
        var _a4, _b;
        return ((_b = (_a4 = item.querySelector(".menu-btn")) == null ? void 0 : _a4.textContent) != null ? _b : "").trim() === label;
      });
      if (menu && !menu.classList.contains("open")) {
        (_a3 = menu.querySelector(".menu-btn")) == null ? void 0 : _a3.click();
      }
    }
    function clickById(id) {
      var _a3;
      (_a3 = document.getElementById(id)) == null ? void 0 : _a3.click();
    }
    function setSelect(id, value) {
      const select = document.getElementById(id);
      if (!select) return;
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function applyMaterial(presetId) {
      var _a3;
      (_a3 = document.querySelector(`.material-swatch[data-material-id="${presetId}"]`)) == null ? void 0 : _a3.click();
    }
    const ITEMS = [
      {
        label: "\u751F\u6210",
        children: [
          { label: "\u6253\u5F00\u751F\u6210", run: () => openMenu("\u751F\u6210") },
          { label: "\u5F00\u59CB\u751F\u6210", run: () => clickById("generate") },
          { label: "\u56FE\u7247\u8F6C 3D", run: () => clickById("reverse-generate") }
        ]
      },
      {
        label: "\u6A21\u578B",
        children: [
          { label: "\u6253\u5F00\u914D\u7F6E", run: () => openMenu("\u6A21\u578B") }
        ]
      },
      {
        label: "\u6982\u5FF5\u56FE",
        children: [
          { label: "\u6253\u5F00\u914D\u7F6E", run: () => openMenu("\u6982\u5FF5\u56FE") }
        ]
      },
      {
        label: "\u5BFC\u5165",
        children: [
          { label: "\u6253\u5F00\u5BFC\u5165", run: () => openMenu("\u5BFC\u5165") },
          { label: "\u52A0\u8F7D\u6A21\u578B", run: () => clickById("load-model") },
          { label: "\u7F13\u6162\u65CB\u8F6C", run: () => clickById("model-rotate") }
        ]
      },
      {
        label: "\u4F5C\u54C1",
        children: [
          { label: "\u6253\u5F00\u4F5C\u54C1\u5E93", run: () => openMenu("\u4F5C\u54C1") },
          { label: "\u5237\u65B0\u5217\u8868", run: () => clickById("gallery-refresh") },
          { label: "\u5BFC\u51FA\u573A\u666F GLB", run: () => clickById("compose-export") },
          { label: "\u5BFC\u51FA\u5230 Blender 5.3", run: () => clickById("compose-blender") },
          { label: "\u6E05\u7A7A\u7EC4\u5408", run: () => clickById("compose-clear") }
        ]
      },
      {
        label: "\u7F51\u683C",
        children: [
          { label: "\u7F16\u8F91\u6A21\u5F0F", run: () => clickById("meshedit-toggle") },
          { label: "\u70B9", run: () => clickById("meshedit-mode-vertex") },
          { label: "\u7EBF", run: () => clickById("meshedit-mode-edge") },
          { label: "\u9762", run: () => clickById("meshedit-mode-face") },
          { label: "\u6324\u51FA", run: () => clickById("meshedit-extrude") },
          { label: "\u64A4\u9500", run: () => clickById("meshedit-undo") }
        ]
      },
      {
        label: "\u955C\u5934",
        children: [
          { label: "\u9876\u89C6\u56FE", run: () => clickById("view-top") },
          { label: "\u524D\u89C6\u56FE", run: () => clickById("view-front") },
          { label: "\u5DE6\u89C6\u56FE", run: () => clickById("view-left") },
          { label: "\u53F3\u89C6\u56FE", run: () => clickById("view-right") },
          { label: "\u900F\u89C6\u56FE", run: () => clickById("view-perspective") },
          { label: "\u56DB\u89C6\u7A97", run: () => clickById("view-quad") },
          { label: "\u91CD\u7F6E\u955C\u5934", run: () => clickById("lens-reset") }
        ]
      },
      {
        label: "\u5149\u5F71",
        children: [
          { label: "X \u5149\u900F\u89C6", run: () => clickById("xray-toggle") },
          { label: "\u6CD5\u7EBF\u8FFD\u8E2A", run: () => clickById("normal-toggle") },
          { label: "\u6253\u5F00\u8C03\u8282", run: () => openMenu("\u5149\u5F71") }
        ]
      },
      {
        label: "\u63D2\u4EF6",
        children: [
          { label: "\u72EC\u7ACB\u7B97\u6CD5", run: () => clickById("algorithm-toggle") },
          { label: "\u6BDB\u576F\u89C6\u89C9", run: () => clickById("roughcast-toggle") },
          { label: "\u7C92\u5B50\u8FD0\u52A8", run: () => clickById("particle-toggle") },
          { label: "\u5934\u53D1", run: () => clickById("hair-mode-hair") },
          { label: "\u6BDB\u53D1", run: () => clickById("hair-mode-fur") },
          { label: "\u7EC6\u7EBF", run: () => clickById("hair-mode-fiber") },
          { label: "\u6253\u5F00\u63D2\u4EF6", run: () => openMenu("\u63D2\u4EF6") }
        ]
      },
      {
        label: "\u6D77\u62A5",
        children: [
          { label: "\u6253\u5F00\u6D77\u62A5", run: () => openMenu("\u6D77\u62A5") },
          { label: "\u66F4\u65B0\u9884\u89C8", run: () => clickById("poster-refresh") },
          { label: "\u4E0B\u8F7D PNG", run: () => clickById("poster-download") }
        ]
      },
      {
        label: "\u6750\u8D28",
        children: [
          { label: "\u62C9\u4E1D\u94A2", run: () => applyMaterial("steel") },
          { label: "\u73BB\u7483", run: () => applyMaterial("glass") },
          { label: "\u80E1\u6843\u6728", run: () => applyMaterial("walnut") },
          { label: "\u5927\u7406\u77F3", run: () => applyMaterial("marble") },
          { label: "\u51B7\u5149", run: () => applyMaterial("glow-cyan") },
          { label: "\u8FD8\u539F\u6750\u8D28", run: () => clickById("material-restore") }
        ]
      },
      {
        label: "\u4EE3\u7801",
        children: [
          { label: "\u6253\u5F00\u4EE3\u7801", run: () => openMenu("\u4EE3\u7801") },
          { label: "\u8FD0\u884C\u4EE3\u7801", run: () => clickById("code-run") },
          { label: "\u540C\u6B65\u573A\u666F", run: () => clickById("code-sync") },
          { label: "\u8FD8\u539F\u6A21\u578B", run: () => clickById("code-reset") }
        ]
      },
      {
        label: "\u573A\u666F",
        children: [
          { label: "\u6253\u5F00\u573A\u666F", run: () => openMenu("\u573A\u666F") }
        ]
      },
      {
        label: "\u663E\u5361",
        children: [
          { label: "\u6253\u5F00\u663E\u5361", run: () => openMenu("\u663E\u5361") }
        ]
      }
    ];
    const root = document.createElement("div");
    root.className = "radial-menu";
    root.setAttribute("role", "menu");
    root.style.display = "none";
    const ringOuter = document.createElement("div");
    ringOuter.className = "radial-ring radial-ring-outer";
    const ringInner = document.createElement("div");
    ringInner.className = "radial-ring radial-ring-inner";
    const hub = document.createElement("div");
    hub.className = "radial-hub";
    const hubTitle = document.createElement("strong");
    hubTitle.textContent = "NOVA";
    const hubHint = document.createElement("span");
    hubHint.textContent = "MENU";
    hub.append(hubTitle, hubHint);
    const primaryLayer = document.createElement("div");
    primaryLayer.className = "radial-layer radial-primary";
    const subLayer = document.createElement("div");
    subLayer.className = "radial-layer radial-sub";
    root.append(ringOuter, ringInner, hub, primaryLayer, subLayer);
    document.body.append(root);
    function makeItem(label, index, total, onClick) {
      const angle = total === 1 ? -Math.PI / 2 : index / total * Math.PI * 2 - Math.PI / 2;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "radial-item";
      button.textContent = label;
      button.style.setProperty("--x", `${(Math.cos(angle) * RADIUS).toFixed(2)}px`);
      button.style.setProperty("--y", `${(Math.sin(angle) * RADIUS).toFixed(2)}px`);
      button.style.transitionDelay = `${index * 22}ms`;
      button.addEventListener("click", onClick);
      return button;
    }
    ITEMS.forEach((entry, index) => {
      primaryLayer.append(makeItem(entry.label, index, ITEMS.length, () => enterSubmenu(entry)));
    });
    function enterSubmenu(entry) {
      subLayer.replaceChildren();
      entry.children.forEach((child, index) => {
        subLayer.append(makeItem(child.label, index, entry.children.length, () => {
          close();
          child.run();
          openMenu(entry.label);
        }));
      });
      hubTitle.textContent = entry.label;
      hubHint.textContent = "\u8FD4\u56DE";
      root.classList.add("sub-open");
    }
    function resetToPrimary() {
      root.classList.remove("sub-open");
      subLayer.replaceChildren();
      hubTitle.textContent = "NOVA";
      hubHint.textContent = "MENU";
    }
    function open(clientX, clientY) {
      resetToPrimary();
      const half = MENU_SIZE / 2;
      const x = clamp4(clientX, half + 4, window.innerWidth - half - 4);
      const y = clamp4(clientY, half + 4, window.innerHeight - half - 4);
      root.style.left = `${x.toFixed(1)}px`;
      root.style.top = `${y.toFixed(1)}px`;
      root.style.display = "block";
      root.getBoundingClientRect();
      root.classList.add("open");
    }
    function close() {
      if (!root.classList.contains("open")) return;
      root.classList.remove("open");
      window.setTimeout(() => {
        if (root.classList.contains("open")) return;
        root.style.display = "none";
        resetToPrimary();
      }, 260);
    }
    hub.addEventListener("click", () => {
      if (root.classList.contains("sub-open")) resetToPrimary();
    });
    canvasField.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      if (root.classList.contains("open")) {
        close();
        return;
      }
      open(event.clientX, event.clientY);
    });
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
    document.addEventListener("pointerdown", (event) => {
      if (!root.classList.contains("open")) return;
      if (root.contains(event.target)) return;
      close();
    });
    window.addEventListener("blur", close);
    window.addEventListener("resize", close);
    return { close };
  }

  // examples/web/src/plugins/roughcastPlugin.ts
  var ON_TEXT = "\u5173\u95ED\u6BDB\u576F\u89C6\u89C9";
  var OFF_TEXT = "\u5F00\u542F\u6BDB\u576F\u89C6\u89C9";
  function installRoughcastPlugin(options) {
    const snapshots = /* @__PURE__ */ new Map();
    let enabled = false;
    const button = document.createElement("button");
    button.id = "roughcast-toggle";
    button.type = "button";
    button.className = "mini-btn";
    button.textContent = OFF_TEXT;
    options.mount.append(button);
    function applyMaterial(material) {
      if (!snapshots.has(material)) snapshots.set(material, material.clone());
      material.type = "roughcast";
      material.opacity = 1;
      material.alphaMode = "opaque";
      material.depthWrite = true;
      material.depthTest = true;
      material.markDirty();
    }
    function applyAll() {
      for (const mesh of options.getTargets()) applyMaterial(mesh.material);
    }
    function restoreAll() {
      for (const [material, snapshot] of snapshots) {
        material.type = snapshot.type;
        material.baseColor.copy(snapshot.baseColor);
        material.emissive.copy(snapshot.emissive);
        material.emissiveIntensity = snapshot.emissiveIntensity;
        material.opacity = snapshot.opacity;
        material.alphaMode = snapshot.alphaMode;
        material.depthWrite = snapshot.depthWrite;
        material.depthTest = snapshot.depthTest;
        material.side = snapshot.side;
        material.markDirty();
      }
      snapshots.clear();
    }
    function setEnabled(next) {
      if (next === enabled) {
        if (next) applyAll();
        button.textContent = ON_TEXT;
        button.classList.add("active");
        return;
      }
      enabled = next;
      if (next) applyAll();
      else restoreAll();
      button.textContent = next ? ON_TEXT : OFF_TEXT;
      button.classList.toggle("active", next);
    }
    button.addEventListener("click", () => {
      const next = !enabled;
      if (next) options.onRequestExclusive();
      setEnabled(next);
    });
    return {
      id: "roughcast",
      isEnabled: () => enabled,
      setEnabled,
      dispose: () => {
        setEnabled(false);
        button.remove();
      }
    };
  }

  // packages/xiaomo/src/spatial/field.ts
  function field(rows, cols, fill = 0) {
    const data = new Float64Array(rows * cols);
    if (fill !== 0) data.fill(fill);
    return { data, rows, cols };
  }
  function cloneField(X) {
    return { data: new Float64Array(X.data), rows: X.rows, cols: X.cols };
  }
  function meanByChannel(X) {
    const out = new Array(X.cols).fill(0);
    if (X.rows === 0) return out;
    for (let i = 0; i < X.rows; i++) {
      for (let c = 0; c < X.cols; c++) out[c] += X.data[i * X.cols + c];
    }
    for (let c = 0; c < X.cols; c++) out[c] /= X.rows;
    return out;
  }
  function energy(X) {
    if (X.data.length === 0) return 0;
    let sum = 0;
    for (let i = 0; i < X.data.length; i++) sum += X.data[i] * X.data[i];
    return sum / X.data.length;
  }
  function rowNorm(X) {
    const out = new Float64Array(X.rows);
    for (let i = 0; i < X.rows; i++) {
      let sum = 0;
      for (let c = 0; c < X.cols; c++) {
        const v = X.data[i * X.cols + c];
        sum += v * v;
      }
      out[i] = Math.sqrt(sum);
    }
    return out;
  }

  // packages/xiaomo/src/spatial/graphs.ts
  var graphs_exports = {};
  __export(graphs_exports, {
    denseLaplacian: () => denseLaplacian,
    gridEdges: () => gridEdges,
    knnGraph: () => knnGraph,
    laplacianApply: () => laplacianApply,
    nSpatialEdges: () => nSpatialEdges,
    spatiotemporalEdges: () => spatiotemporalEdges
  });
  function mirrorEdges(from, to) {
    const n = from.length;
    const mf = new Int32Array(n * 2);
    const mt = new Int32Array(n * 2);
    for (let k = 0; k < n; k++) {
      mf[k] = from[k];
      mt[k] = to[k];
      mf[n + k] = to[k];
      mt[n + k] = from[k];
    }
    return { from: mf, to: mt, count: n * 2 };
  }
  function gridEdges(h, w, connectivity = 4) {
    const id = (r, c) => r * w + c;
    const from = [];
    const to = [];
    for (let r = 0; r < h - 1; r++) {
      for (let c = 0; c < w; c++) {
        from.push(id(r, c));
        to.push(id(r + 1, c));
      }
    }
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w - 1; c++) {
        from.push(id(r, c));
        to.push(id(r, c + 1));
      }
    }
    if (connectivity === 8) {
      for (let r = 0; r < h - 1; r++) {
        for (let c = 0; c < w - 1; c++) {
          from.push(id(r, c));
          to.push(id(r + 1, c + 1));
        }
      }
      for (let r = 0; r < h - 1; r++) {
        for (let c = 1; c < w; c++) {
          from.push(id(r, c));
          to.push(id(r + 1, c - 1));
        }
      }
    }
    return mirrorEdges(from, to);
  }
  function spatiotemporalEdges(h, w, T, connectivity = 4) {
    const spatial = gridEdges(h, w, connectivity);
    const hw = h * w;
    const from = [];
    const to = [];
    for (let t = 0; t < T; t++) {
      for (let k = 0; k < spatial.count; k++) {
        from.push(spatial.from[k] + t * hw);
        to.push(spatial.to[k] + t * hw);
      }
    }
    if (T > 1) {
      for (let t = 0; t < T - 1; t++) {
        for (let q = 0; q < hw; q++) {
          from.push(q + t * hw);
          to.push(q + (t + 1) * hw);
        }
      }
      for (let t = 0; t < T - 1; t++) {
        for (let q = 0; q < hw; q++) {
          from.push(q + (t + 1) * hw);
          to.push(q + t * hw);
        }
      }
    }
    return { from: Int32Array.from(from), to: Int32Array.from(to), count: from.length };
  }
  function nSpatialEdges(h, w, T, connectivity = 4) {
    const base = h * (w - 1) + (h - 1) * w;
    const perFrame = 2 * base * (connectivity === 8 ? 2 : 1);
    return T * perFrame;
  }
  function knnGraph(points, k = 12) {
    if (points.cols < 3) throw new Error("knnGraph: \u70B9\u573A\u5FC5\u987B\u81F3\u5C11 3 \u5217");
    const N = points.rows;
    const kk = Math.max(1, Math.min(k | 0, N - 1));
    if (kk < 1) return { from: new Int32Array(0), to: new Int32Array(0), count: 0 };
    const pairSet = /* @__PURE__ */ new Set();
    const encode = (a, b) => a * N + b;
    const chunk2 = Math.max(1, Math.floor(4e6 / Math.max(N, 1)));
    for (let s = 0; s < N; s += chunk2) {
      const end = Math.min(s + chunk2, N);
      const rows = end - s;
      for (let r = 0; r < rows; r++) {
        const i = s + r;
        const px = points.data[i * 3];
        const py = points.data[i * 3 + 1];
        const pz = points.data[i * 3 + 2];
        const d2 = new Float64Array(N);
        for (let j = 0; j < N; j++) {
          const dx = px - points.data[j * 3];
          const dy = py - points.data[j * 3 + 1];
          const dz = pz - points.data[j * 3 + 2];
          d2[j] = dx * dx + dy * dy + dz * dz;
        }
        const limit = Math.min(kk + 1, N);
        const best = new Int32Array(limit);
        const bestD = new Float64Array(limit).fill(Infinity);
        for (let j = 0; j < N; j++) {
          const d = d2[j];
          let pos = limit;
          for (let p = limit - 1; p >= 0; p--) {
            if (bestD[p] > d) pos = p;
            else break;
          }
          if (pos < limit) {
            for (let p = limit - 1; p > pos; p--) {
              bestD[p] = bestD[p - 1];
              best[p] = best[p - 1];
            }
            bestD[pos] = d;
            best[pos] = j;
          }
        }
        let added = 0;
        for (let p = 0; p < limit && added < kk; p++) {
          const j = best[p];
          if (j === i) continue;
          const a = Math.min(i, j);
          const b = Math.max(i, j);
          pairSet.add(encode(a, b));
          added++;
        }
      }
    }
    const from = [];
    const to = [];
    for (const code of pairSet) {
      const a = Math.floor(code / N);
      const b = code - a * N;
      from.push(a);
      to.push(b);
    }
    return mirrorEdges(from, to);
  }
  function laplacianApply(X, edges, weights) {
    const N = X.rows;
    const n = X.cols;
    const w = weights != null ? weights : null;
    const deg = new Float64Array(N);
    for (let k = 0; k < edges.count; k++) {
      const weight = w ? w[k] : 1;
      deg[edges.from[k]] += weight;
    }
    const out = fieldLike(X);
    const acc = new Float64Array(N);
    for (let c = 0; c < n; c++) {
      acc.fill(0);
      for (let k = 0; k < edges.count; k++) {
        const i = edges.from[k];
        const j = edges.to[k];
        const weight = w ? w[k] : 1;
        acc[i] += X.data[j * n + c] * weight;
      }
      for (let i = 0; i < N; i++) {
        out.data[i * n + c] = deg[i] * X.data[i * n + c] - acc[i];
      }
    }
    return out;
  }
  function fieldLike(X) {
    return { data: new Float64Array(X.data.length), rows: X.rows, cols: X.cols };
  }
  function denseLaplacian(edges, N, weights) {
    const L = new Float64Array(N * N);
    const w = weights != null ? weights : null;
    for (let k = 0; k < edges.count; k++) {
      const i = edges.from[k];
      const j = edges.to[k];
      const weight = w ? w[k] : 1;
      L[i * N + j] += weight;
    }
    const out = new Float64Array(N * N);
    for (let i = 0; i < N; i++) {
      let rowSum = 0;
      for (let j = 0; j < N; j++) rowSum += L[i * N + j];
      for (let j = 0; j < N; j++) {
        out[i * N + j] = (i === j ? rowSum : 0) - L[i * N + j];
      }
    }
    return out;
  }

  // packages/xiaomo/src/spatial/ops.ts
  var ops_exports = {};
  __export(ops_exports, {
    denoise: () => denoise,
    denoisePoints: () => denoisePoints,
    denoiseVideo: () => denoiseVideo,
    edgeMagnitude: () => edgeMagnitude,
    edgeResponse: () => edgeResponse,
    evolve: () => evolve,
    inpaint: () => inpaint,
    makeTemporalWeightFn: () => makeTemporalWeightFn,
    nSpatialEdges: () => nSpatialEdges,
    smooth: () => smooth2,
    smoothPoints: () => smoothPoints,
    stableDt: () => stableDt
  });
  function stableDt(edges, kappa = 1, safety = 0.6) {
    let maxNode = 0;
    for (let k = 0; k < edges.count; k++) {
      if (edges.from[k] > maxNode) maxNode = edges.from[k];
    }
    const deg = new Int32Array(maxNode + 1);
    for (let k = 0; k < edges.count; k++) deg[edges.from[k]]++;
    let maxDeg = 0;
    for (let i = 0; i <= maxNode; i++) if (deg[i] > maxDeg) maxDeg = deg[i];
    return safety * 2.7 / Math.max(kappa * 2 * maxDeg, 1e-12);
  }
  function scaledAdd(X, k, scale) {
    const out = field(X.rows, X.cols);
    for (let i = 0; i < X.data.length; i++) out.data[i] = X.data[i] + scale * k.data[i];
    return out;
  }
  function derivative(X, edges, weights, kappa, mu, mask, anchor, weightFn) {
    const w = weightFn ? weightFn(X) : weights;
    const out = laplacianApply(X, edges, w != null ? w : void 0);
    for (let i = 0; i < out.data.length; i++) out.data[i] *= -kappa;
    if (mu > 0 && anchor) {
      const n = X.cols;
      for (let i = 0; i < X.rows; i++) {
        const masked = mask ? mask[i] !== 0 : true;
        if (!masked) continue;
        for (let c = 0; c < n; c++) {
          const p = i * n + c;
          out.data[p] += mu * (anchor.data[p] - X.data[p]);
        }
      }
    }
    return out;
  }
  function evolve(X0, edges, options = {}) {
    var _a3, _b;
    const {
      kappa = 1,
      mu = 0,
      anchor = null,
      dt: dtOpt = null,
      c0 = 1,
      c1 = 0,
      T0 = 1,
      weights = null,
      pin = false,
      weightFn = null,
      observer = null,
      snapshotEvery = 0
    } = options;
    const steps = Math.max(0, Math.floor((_a3 = options.steps) != null ? _a3 : 50));
    const mask = (_b = options.mask) != null ? _b : null;
    const dt = dtOpt != null ? dtOpt : stableDt(edges, kappa);
    let X = cloneField(X0);
    let executed = 0;
    let aborted = false;
    for (let step = 0; step < steps; step++) {
      const f = (XX) => derivative(XX, edges, weights, kappa, mu, mask, anchor, weightFn);
      const k1 = f(X);
      const k2 = f(scaledAdd(X, k1, dt / 2));
      const k3 = f(scaledAdd(X, k2, dt / 2));
      const k4 = f(scaledAdd(X, k3, dt));
      let maxDelta = 0;
      for (let i = 0; i < X.data.length; i++) {
        const d = dt / 6 * (k1.data[i] + 2 * k2.data[i] + 2 * k3.data[i] + k4.data[i]);
        X.data[i] += d;
        const ad = Math.abs(d);
        if (ad > maxDelta) maxDelta = ad;
      }
      if (pin && mask && anchor) {
        for (let i = 0; i < X.rows; i++) {
          if (mask[i]) {
            for (let c = 0; c < X.cols; c++) X.data[i * X.cols + c] = anchor.data[i * X.cols + c];
          }
        }
      }
      executed = step + 1;
      if (observer) {
        const takeSnapshot = snapshotEvery > 0 && (step + 1) % snapshotEvery === 0;
        const cont = observer({
          step,
          maxDelta,
          energy: energy(X),
          mean: meanByChannel(X),
          snapshot: takeSnapshot ? cloneField(X) : void 0
        });
        if (cont === false) {
          aborted = true;
          break;
        }
      }
    }
    const Xdot = derivative(X, edges, weights, kappa, mu, mask, anchor, weightFn);
    const O = field(X.rows, X.cols);
    for (let i = 0; i < X.data.length; i++) {
      O.data[i] = c0 * X.data[i] + c1 * T0 * Xdot.data[i];
    }
    return { X, Xdot, O, steps: executed, aborted };
  }
  function smooth2(X, edges, steps = 100, kappa = 1, extra = {}) {
    return evolve(X, edges, { ...extra, steps, kappa, mu: 0 }).X;
  }
  function denoise(X0, edges, steps = 60, kappa = 1, mu = 2, extra = {}) {
    return evolve(X0, edges, { ...extra, steps, kappa, mu, anchor: X0 }).X;
  }
  function inpaint(X0, edges, knownMask, steps = 200, kappa = 1, mu = 20, extra = {}) {
    return evolve(X0, edges, { ...extra, steps, kappa, mu, anchor: X0, mask: knownMask, pin: true }).X;
  }
  function edgeResponse(X0, edges, kappa = 1, c1 = 1, T0 = 1, steps = 1, extra = {}) {
    return evolve(X0, edges, { ...extra, steps, kappa, mu: 0, c0: 0, c1, T0 }).O;
  }
  function edgeMagnitude(X0, edges, extra = {}) {
    return rowNorm(edgeResponse(X0, edges, 1, 1, 1, 1, extra));
  }
  function smoothPoints(points, edges, steps = 30, kappa = 1, extra = {}) {
    return evolve(points, edges, { ...extra, steps, kappa, mu: 0 }).X;
  }
  function denoisePoints(points, edges, steps = 30, kappa = 1, mu = 1, extra = {}) {
    return evolve(points, edges, { ...extra, steps, kappa, mu, anchor: points }).X;
  }
  function makeTemporalWeightFn(edges, nSpatial, sigma = 0.3) {
    return (X) => {
      const w = new Float64Array(edges.count);
      w.fill(1);
      const n = X.cols;
      for (let k = nSpatial; k < edges.count; k++) {
        const i = edges.from[k];
        const j = edges.to[k];
        let d2 = 0;
        for (let c = 0; c < n; c++) {
          const d = X.data[i * n + c] - X.data[j * n + c];
          d2 += d * d;
        }
        w[k] = Math.exp(-d2 / (sigma * sigma));
      }
      return w;
    };
  }
  function denoiseVideo(X, stEdges, nSpatial, steps = 30, kappa = 1, mu = 1, sigma = 0.3, extra = {}) {
    return evolve(X, stEdges, {
      ...extra,
      steps,
      kappa,
      mu,
      anchor: X,
      weightFn: makeTemporalWeightFn(stEdges, nSpatial, sigma)
    }).X;
  }

  // examples/web/src/plugins/particlePlugin.ts
  var PARTICLE_COUNT = 84;
  var COLD_COUNT = 60;
  var K_NEIGHBORS = 8;
  var KAPPA = 3.2;
  var MU = 4.5;
  var ON_TEXT2 = "\u5173\u95ED\u7C92\u5B50\u8FD0\u52A8";
  var OFF_TEXT2 = "\u5F00\u542F\u7C92\u5B50\u8FD0\u52A8";
  function makeMaterial(name, color, emissive) {
    const material = new Material({
      name,
      baseColor: color,
      metallic: 0.1,
      roughness: 0.35
    });
    material.emissive.copy(Color.fromString(emissive));
    material.emissiveIntensity = 1.5;
    material.markDirty();
    return material;
  }
  function installParticlePlugin(options) {
    let enabled = false;
    let time = 0;
    let frames = 0;
    let lastMaxDelta = 0;
    const geometry = GeometryFactory.sphere(0.05, 8, 6);
    const coldMaterial = makeMaterial("ParticleCold", "#9BE7FF", "#2BE3F2");
    const warmMaterial = makeMaterial("ParticleWarm", "#FFD9A0", "#FFB86B");
    const particles = [];
    for (let index = 0; index < PARTICLE_COUNT; index++) {
      const material = index < COLD_COUNT ? coldMaterial : warmMaterial;
      const mesh = new Mesh(geometry, material, `Particle_${index}`);
      mesh.visible = false;
      options.addMesh(mesh);
      const seed = index * 0.6180339887 % 1;
      particles.push({
        mesh,
        phase: seed * Math.PI * 2,
        speed: 0.35 + index % 7 * 0.06,
        radiusFactor: 0.45 + index * 37 % 100 / 130,
        riseSpeed: 0.08 + index * 17 % 100 / 420,
        bobSpeed: 1.2 + index % 5 * 0.35,
        bobAmp: 0.08 + index * 4 % 4 * 0.05,
        seed
      });
    }
    const button = document.createElement("button");
    button.id = "particle-toggle";
    button.type = "button";
    button.className = "mini-btn";
    button.textContent = OFF_TEXT2;
    options.mount.append(button);
    function setEnabled(next) {
      enabled = next;
      for (const particle of particles) particle.mesh.visible = next;
      button.textContent = next ? ON_TEXT2 : OFF_TEXT2;
      button.classList.toggle("active", next);
      if (next) {
        time = 0;
        frames = 0;
        resetField();
      }
    }
    let X = field(PARTICLE_COUNT, 3);
    let edges = { from: new Int32Array(0), to: new Int32Array(0), count: 0 };
    let graphReady = false;
    function resetField() {
      X = field(PARTICLE_COUNT, 3);
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const a = particles[i].phase;
        X.data[i * 3] = Math.cos(a) * 0.5;
        X.data[i * 3 + 1] = particles[i].seed * 2 - 0.5;
        X.data[i * 3 + 2] = Math.sin(a) * 0.5;
      }
      if (!graphReady) {
        edges = graphs_exports.knnGraph(X, K_NEIGHBORS);
        graphReady = true;
      }
    }
    function targetField(anchor, baseRadius, t) {
      const target = field(PARTICLE_COUNT, 3);
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        const a = t * p.speed + p.phase;
        const rise = (t * p.riseSpeed + p.seed) % 1;
        const radius = baseRadius * p.radiusFactor * (1.1 - rise * 0.5) + Math.sin(a * 1.7) * 0.12;
        target.data[i * 3] = anchor.x + Math.cos(a) * radius;
        target.data[i * 3 + 1] = anchor.y + 0.2 + rise * 2.6 + Math.sin(t * p.bobSpeed + p.phase) * p.bobAmp;
        target.data[i * 3 + 2] = anchor.z + Math.sin(a) * radius;
      }
      return target;
    }
    function update(deltaTime) {
      if (!enabled) return;
      time += deltaTime;
      if (!graphReady) resetField();
      const anchor = options.getAnchor();
      const baseRadius = Math.max(1.2, options.getRadius());
      const target = targetField(anchor, baseRadius, time);
      const dt = Math.max(0.016, Math.min(0.06, deltaTime * 3));
      const before = X.data.slice();
      const res = ops_exports.evolve(X, edges, {
        steps: 1,
        kappa: KAPPA,
        mu: MU,
        anchor: target,
        dt
      });
      X = res.X;
      let maxDelta = 0;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        const scale = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(time * 3.1 + p.phase * 5));
        const x = X.data[i * 3];
        const y = X.data[i * 3 + 1];
        const z = X.data[i * 3 + 2];
        const d = Math.hypot(x - before[i * 3], y - before[i * 3 + 1], z - before[i * 3 + 2]);
        if (d > maxDelta) maxDelta = d;
        const mesh = p.mesh;
        mesh.transform.position.set(x, y, z);
        mesh.transform.scale.set(scale, scale, scale);
        mesh.transform.markDirty();
      }
      lastMaxDelta = maxDelta;
      frames++;
    }
    button.addEventListener("click", () => setEnabled(!enabled));
    return {
      id: "particle",
      isEnabled: () => enabled,
      setEnabled,
      update,
      stats: () => ({
        count: PARTICLE_COUNT,
        edges: edges.count / 2,
        energy: fieldEnergy(X),
        maxDelta: lastMaxDelta,
        frames,
        kappa: KAPPA,
        mu: MU
      }),
      dispose: () => {
        setEnabled(false);
        button.remove();
      }
    };
  }
  function fieldEnergy(X) {
    let sum = 0;
    for (let i = 0; i < X.data.length; i++) sum += X.data[i] * X.data[i];
    return sum / Math.max(1, X.rows);
  }

  // examples/web/src/plugins/hairPlugin.ts
  var MODES = [
    { id: "hair", label: "\u5934\u53D1", color: "#E8C27A", emissive: "#8A5A1E", count: 220, segments: 9 },
    { id: "fur", label: "\u6BDB\u53D1", color: "#DDE7F0", emissive: "#456080", count: 380, segments: 5 },
    { id: "fiber", label: "\u7EC6\u7EBF", color: "#8FE3FF", emissive: "#2BE3F2", count: 150, segments: 13 }
  ];
  var TAU = Math.PI * 2;
  function createRandom2(seed) {
    let state = seed >>> 0;
    return () => {
      state = state * 1664525 + 1013904223 >>> 0;
      return state / 4294967296;
    };
  }
  function normalize2(x, y, z) {
    const len = Math.hypot(x, y, z) || 1;
    return [x / len, y / len, z / len];
  }
  function buildStrandGeometry(points, segments) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    for (const strand of points) {
      const base = positions.length / 3;
      for (let index = 0; index < strand.length / 3; index++) {
        positions.push(strand[index * 3], strand[index * 3 + 1], strand[index * 3 + 2]);
        normals.push(0, 1, 0);
        uvs.push(index / segments, 0);
        if (index > 0) indices.push(base + index - 1, base + index);
      }
    }
    return new Geometry({
      attributes: {
        position: { size: 3, data: new Float32Array(positions) },
        normal: { size: 3, data: new Float32Array(normals) },
        uv: { size: 2, data: new Float32Array(uvs) }
      },
      indices: new Uint32Array(indices),
      drawMode: "lines"
    });
  }
  function buildHair(radius) {
    const random = createRandom2(1374496523);
    const strands = [];
    for (let i = 0; i < MODES[0].count; i++) {
      const angle = random() * TAU;
      const ring = 0.32 * radius * (0.45 + random() * 0.55);
      const startX = Math.cos(angle) * ring;
      const startZ = Math.sin(angle) * ring;
      let x = startX;
      let y = 0.58 * radius + (random() - 0.5) * 0.16 * radius;
      let z = startZ;
      let [dx, dy, dz] = normalize2(startX * 0.35, -1, startZ * 0.35);
      const length = (0.9 + random() * 0.7) * radius;
      const step = length / MODES[0].segments;
      const strand = [x, y, z];
      for (let k = 0; k < MODES[0].segments; k++) {
        dx += Math.sin(k * 1.3 + angle) * 0.08;
        dz += Math.cos(k * 1.1 + angle) * 0.08;
        dy -= 0.015;
        [dx, dy, dz] = normalize2(dx, dy, dz);
        x += dx * step;
        y += dy * step;
        z += dz * step;
        strand.push(x, y, z);
      }
      strands.push(strand);
    }
    return buildStrandGeometry(strands, MODES[0].segments);
  }
  function buildFur(radius) {
    const random = createRandom2(2654435769);
    const strands = [];
    const centerY = 0.3 * radius;
    for (let i = 0; i < MODES[1].count; i++) {
      const angle = random() * TAU;
      const cosPhi = random() * 2 - 1;
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
      const shell = (0.55 + random() * 0.45) * radius;
      const px = shell * sinPhi * Math.cos(angle);
      const py = centerY + shell * cosPhi * 0.65;
      const pz = shell * sinPhi * Math.sin(angle);
      let [dx, dy, dz] = normalize2(
        px + (random() - 0.5) * 0.4,
        py - centerY + (random() - 0.5) * 0.4,
        pz + (random() - 0.5) * 0.4
      );
      const length = (0.16 + random() * 0.22) * radius;
      const step = length / MODES[1].segments;
      let x = px;
      let y = py;
      let z = pz;
      const strand = [x, y, z];
      for (let k = 0; k < MODES[1].segments; k++) {
        dx += (random() - 0.5) * 0.12;
        dy += (random() - 0.5) * 0.12;
        dz += (random() - 0.5) * 0.12;
        [dx, dy, dz] = normalize2(dx, dy, dz);
        x += dx * step;
        y += dy * step;
        z += dz * step;
        strand.push(x, y, z);
      }
      strands.push(strand);
    }
    return buildStrandGeometry(strands, MODES[1].segments);
  }
  function buildFiber(radius) {
    const random = createRandom2(625341585);
    const strands = [];
    const centerY = 0.2 * radius;
    for (let i = 0; i < MODES[2].count; i++) {
      const angle = random() * TAU;
      const spread = 0.4 * radius * Math.sqrt(random());
      let x = Math.cos(angle) * spread;
      let y = centerY + (random() - 0.5) * 0.5 * radius;
      let z = Math.sin(angle) * spread;
      let [dx, dy, dz] = normalize2(random() - 0.5, 0.2 + random() * 0.5, random() - 0.5);
      const length = (1 + random() * 0.9) * radius;
      const step = length / MODES[2].segments;
      const strand = [x, y, z];
      for (let k = 0; k < MODES[2].segments; k++) {
        const spin = 0.22;
        const nx = dx * Math.cos(spin) - dz * Math.sin(spin);
        const nz = dx * Math.sin(spin) + dz * Math.cos(spin);
        dx = nx;
        dz = nz;
        dy += 0.03;
        [dx, dy, dz] = normalize2(dx, dy, dz);
        x += dx * step;
        y += dy * step;
        z += dz * step;
        strand.push(x, y, z);
      }
      strands.push(strand);
    }
    return buildStrandGeometry(strands, MODES[2].segments);
  }
  function installHairPlugin(options) {
    let active = null;
    let time = 0;
    const buttons = /* @__PURE__ */ new Map();
    const meshes = /* @__PURE__ */ new Map();
    for (const spec of MODES) {
      const material = new Material({
        name: `Hair_${spec.id}`,
        baseColor: spec.color,
        metallic: 0,
        roughness: 0.85
      });
      material.emissive.copy(Color.fromString(spec.emissive));
      material.emissiveIntensity = 0.9;
      material.opacity = spec.id === "fiber" ? 0.75 : 0.92;
      material.alphaMode = "blend";
      material.depthWrite = false;
      material.markDirty();
      const mesh = new Mesh(new Geometry({ attributes: { position: { size: 3, data: new Float32Array(0) } } }), material, `Hair_${spec.id}`);
      mesh.visible = false;
      mesh.renderOrder = 4;
      options.addMesh(mesh);
      meshes.set(spec.id, mesh);
      const button = document.createElement("button");
      button.id = `hair-mode-${spec.id}`;
      button.type = "button";
      button.className = "mini-btn";
      button.textContent = spec.label;
      button.addEventListener("click", () => setMode(active === spec.id ? null : spec.id));
      options.mount.append(button);
      buttons.set(spec.id, button);
    }
    for (const spec of MODES) rebuild(spec.id);
    function rebuild(mode) {
      const radius = Math.max(1.2, options.getRadius());
      const geometry = mode === "hair" ? buildHair(radius) : mode === "fur" ? buildFur(radius) : buildFiber(radius);
      const mesh = meshes.get(mode);
      if (!mesh) return;
      mesh.geometry = geometry;
      const anchor = options.getAnchor();
      mesh.transform.position.set(anchor.x, anchor.y, anchor.z);
      mesh.transform.markDirty();
    }
    function setMode(mode) {
      var _a3;
      active = mode;
      for (const spec of MODES) {
        const enabled = mode === spec.id;
        const mesh = meshes.get(spec.id);
        if (mesh) mesh.visible = enabled;
        (_a3 = buttons.get(spec.id)) == null ? void 0 : _a3.classList.toggle("active", enabled);
        if (enabled) rebuild(spec.id);
      }
      if (mode) time = 0;
    }
    function update(deltaTime) {
      if (!active) return;
      time += deltaTime;
      const mesh = meshes.get(active);
      if (!mesh) return;
      mesh.transform.setEuler(0, Math.sin(time * 0.6) * 2.2, Math.sin(time * 0.45) * 1.2);
      mesh.transform.markDirty();
    }
    return {
      id: "hair",
      activeMode: () => active,
      setMode,
      update,
      dispose: () => {
        for (const mesh of meshes.values()) mesh.visible = false;
        for (const button of buttons.values()) button.remove();
      }
    };
  }

  // examples/web/src/videoHomeFeatures.ts
  var MAX_REVERSE_IMAGE_BYTES = 8 * 1024 * 1024;
  var XRAY_TINT = "#57C4FF";
  var XRAY_RIM = "#A8ECFF";
  var REMOTE_STORAGE_KEYS = {
    url: "nova3d.remote.url",
    model: "nova3d.remote.model",
    visionModel: "nova3d.remote.visionModel",
    timeout: "nova3d.remote.timeout",
    localVision: "nova3d.remote.localVision",
    imageModel: "nova3d.remote.imageModel",
    meshProvider: "nova3d.mesh3d.provider",
    tripoModel: "nova3d.mesh3d.tripoModel",
    hunyuanModel: "nova3d.mesh3d.hunyuanModel"
  };
  var TOKEASE_BASE_URL = "https://tokease.cn/v1";
  var TOKEASE_DEFAULT_TEXT_MODEL = "deepseek-v4.1-flash-1017";
  function dom(id) {
    return document.getElementById(id);
  }
  function readImageDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") resolve(reader.result);
        else reject(new Error("\u56FE\u7247\u8BFB\u53D6\u5931\u8D25"));
      };
      reader.onerror = () => {
        var _a3;
        return reject((_a3 = reader.error) != null ? _a3 : new Error("\u56FE\u7247\u8BFB\u53D6\u5931\u8D25"));
      };
      reader.readAsDataURL(file);
    });
  }
  function describeGeneration(result) {
    var _a3;
    const source = result.source === "concept+operators" ? "3D LoRA \u6982\u5FF5\u56FE + \u7B97\u5B50\u7F51\u7EDC" : result.source === "remote+operators" ? "\u8FDC\u7A0B\u5927\u6A21\u578B + \u7B97\u5B50\u7F51\u7EDC" : result.source === "qwen+operators" ? "\u672C\u5730 Qwen + \u7B97\u5B50\u7F51\u7EDC" : result.source === "template+operators" ? "\u8BED\u4E49\u6A21\u677F + \u7B97\u5B50\u7F51\u7EDC" : result.source === "inference+operators" ? "\u5C0F\u9ED8\u63A8\u7406 + \u7B97\u5B50\u7F51\u7EDC" : result.source === "vision+operators" ? "\u89C6\u89C9\u6A21\u578B\u76F4\u51FA\u573A\u666F + \u7B97\u5B50\u7F51\u7EDC" : result.source === "vision+qwen+operators" ? "\u89C6\u89C9\u8BC6\u522B + \u672C\u5730 Qwen + \u7B97\u5B50\u7F51\u7EDC" : "\u5C0F\u9ED8\u7B97\u5B50\u7F51\u7EDC";
    const lines = [
      `${result.source === "qwen+operators" || result.source === "remote+operators" || result.source === "vision+operators" || result.source === "vision+qwen+operators" ? "\u63A8\u7406\u751F\u6210\u5B8C\u6210" : "\u751F\u6210\u5B8C\u6210"} \xB7 ${source}`,
      `seed ${result.seed} \xB7 \u603B\u8017\u65F6 ${result.latencyMs}ms \xB7 \u7B97\u5B50 ${result.diagnostics.operatorElapsedMs}ms`
    ];
    if (result.scene) {
      const modelLabel = result.diagnostics.modelProvider === "remote" ? "\u8FDC\u7A0B\u6A21\u578B" : "Qwen";
      const modelInfo = result.source === "qwen+operators" || result.source === "remote+operators" ? ` \xB7 ${modelLabel} ${(_a3 = result.diagnostics.qwenElapsedMs) != null ? _a3 : 0}ms` : "";
      const modelName = result.diagnostics.modelName ? ` \xB7 ${result.diagnostics.modelName}` : "";
      lines.push(`${result.scene.title} \xB7 ${result.scene.objects.length} \u4E2A\u5F62\u72B6${modelInfo}${modelName}`);
    } else {
      lines.push(`${result.params.objectCount} \u4E2A\u5BF9\u8C61 \xB7 ${result.params.layout} \xB7 \u8272\u76F8 ${result.params.hue.toFixed(0)}\xB0 \xB7 \u901F\u5EA6 ${result.params.animationSpeed.toFixed(2)}`);
    }
    if (result.conceptImage) {
      lines.push(`\u6982\u5FF5\u56FE ${result.conceptImage.elapsedMs}ms \xB7 ${result.conceptImage.loraName}`);
    }
    if (result.diagnostics.conceptError) {
      lines.push(`\u6982\u5FF5\u56FE\u672A\u751F\u6210\uFF0C\u5DF2\u56DE\u9000\u573A\u666F\u6784\u9020\uFF1A${result.diagnostics.conceptError}`);
    }
    if (result.diagnostics.inferenceOutput) {
      lines.push(`\u63A8\u7406\u8F93\u51FA\uFF1A${result.diagnostics.inferenceOutput}`);
    }
    if (result.diagnostics.inferenceError) {
      lines.push(`\u63A8\u7406\u672A\u542F\u7528\uFF0C\u5DF2\u56DE\u9000\u7B97\u5B50\u7F51\u7EDC\uFF1A${result.diagnostics.inferenceError}`);
    }
    if (result.diagnostics.qwenError) {
      lines.push(`\u5927\u6A21\u578B\u4E0D\u53EF\u7528\uFF0C\u5DF2\u56DE\u9000\u53EF\u7528\u751F\u6210\u65B9\u5F0F\uFF1A${result.diagnostics.qwenError}`);
    }
    return lines.join("\n");
  }
  function bindMeshEditorPanel(doc, editor) {
    var _a3, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const toggle = doc.getElementById("meshedit-toggle");
    const state = doc.getElementById("meshedit-state");
    const modeButtons = [
      ["meshedit-mode-vertex", "vertex"],
      ["meshedit-mode-edge", "edge"],
      ["meshedit-mode-face", "face"],
      ["meshedit-mode-object", "object"]
    ];
    const refresh = () => {
      if (state) state.textContent = editor.active ? `\u7F16\u8F91\u4E2D \xB7 ${editor.vertexCount} \u9876\u70B9 / ${editor.triangleCount} \u9762` : "";
      if (toggle) toggle.textContent = editor.active ? "\u9000\u51FA\u7F16\u8F91\u6A21\u5F0F" : "\u8FDB\u5165\u7F16\u8F91\u6A21\u5F0F";
    };
    toggle == null ? void 0 : toggle.addEventListener("click", () => {
      if (editor.active) editor.exit();
      else editor.enter();
      refresh();
    });
    for (const [id, mode] of modeButtons) {
      const button = doc.getElementById(id);
      if (!button) continue;
      button.addEventListener("click", () => {
        var _a4;
        editor.setSelectMode(mode);
        for (const [otherId] of modeButtons) {
          (_a4 = doc.getElementById(otherId)) == null ? void 0 : _a4.classList.remove("active");
        }
        button.classList.add("active");
      });
    }
    (_a3 = doc.getElementById("meshedit-extrude")) == null ? void 0 : _a3.addEventListener("click", () => {
      editor.extrudeFaces();
      refresh();
    });
    (_b = doc.getElementById("meshedit-subdivide")) == null ? void 0 : _b.addEventListener("click", () => {
      editor.subdivideFaces();
      refresh();
    });
    (_c = doc.getElementById("meshedit-delete")) == null ? void 0 : _c.addEventListener("click", () => {
      editor.deleteFaces();
      refresh();
    });
    (_d = doc.getElementById("meshedit-delete-vertex")) == null ? void 0 : _d.addEventListener("click", () => {
      editor.deleteVertices();
      refresh();
    });
    (_e = doc.getElementById("meshedit-weld")) == null ? void 0 : _e.addEventListener("click", () => {
      editor.weld();
      refresh();
    });
    (_f = doc.getElementById("meshedit-undo")) == null ? void 0 : _f.addEventListener("click", () => {
      editor.undo();
      refresh();
    });
    (_g = doc.getElementById("meshedit-rotate-normal")) == null ? void 0 : _g.addEventListener("click", () => {
      editor.rotateNormals(0.3);
      refresh();
    });
    (_h = doc.getElementById("meshedit-reset-normal")) == null ? void 0 : _h.addEventListener("click", () => {
      editor.resetNormals();
      refresh();
    });
    (_i = doc.getElementById("meshedit-merge")) == null ? void 0 : _i.addEventListener("click", () => {
      editor.mergeSelected();
      refresh();
    });
    (_j = doc.getElementById("meshedit-unmerge")) == null ? void 0 : _j.addEventListener("click", () => {
      editor.unmergeLast();
      refresh();
    });
  }
  function setupVideoHomeFeatures(stage2, notify) {
    var _a3, _b, _c, _d;
    const core = stage2.getCore();
    const { engine: engine2, controls, cameraNode, canvas: canvas2, renderer } = core;
    const status2 = dom("generation-status");
    function setStatus(message, isError = false) {
      if (status2) {
        status2.classList.toggle("error", isError);
        status2.textContent = message;
      }
      notify(message, isError);
    }
    const menubar = document.getElementById("menubar");
    if (menubar) {
      const menus = Array.from(menubar.querySelectorAll(".menu"));
      const closeAll = (except) => {
        for (const menu of menus) menu.classList.toggle("open", menu === except);
      };
      for (const menu of menus) {
        const button = menu.querySelector(".menu-btn");
        if (!button) continue;
        button.addEventListener("click", () => {
          closeAll(menu.classList.contains("open") ? null : menu);
        });
      }
      document.addEventListener("pointerdown", (event) => {
        if (!(event.target instanceof Element) || !event.target.closest("#menubar")) {
          closeAll(null);
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeAll(null);
      });
    }
    let layersPanel = null;
    function applyScene(scene) {
      core.applyGeneratedScene(scene);
      layersPanel == null ? void 0 : layersPanel.refresh();
    }
    setupScenePanel({
      onLoadScene: (scene) => applyScene(scene),
      notify
    });
    {
      const cameraMotionToggle = dom("camera-motion-toggle");
      const cameraMotionModeSelect = dom("camera-motion-mode");
      const applyCameraMotionUI = () => {
        var _a4, _b2;
        core.setCinematicOverride(
          (_a4 = cameraMotionToggle == null ? void 0 : cameraMotionToggle.checked) != null ? _a4 : true,
          (_b2 = cameraMotionModeSelect == null ? void 0 : cameraMotionModeSelect.value) != null ? _b2 : "auto"
        );
      };
      cameraMotionToggle == null ? void 0 : cameraMotionToggle.addEventListener("change", applyCameraMotionUI);
      cameraMotionModeSelect == null ? void 0 : cameraMotionModeSelect.addEventListener("change", applyCameraMotionUI);
      applyCameraMotionUI();
    }
    const modelProvider = dom("model-provider");
    const remoteSettings = dom("remote-settings");
    const remoteUrlInput = dom("remote-url");
    const remoteModelInput = dom("remote-model");
    const remoteApiKeyInput = dom("remote-api-key");
    const remoteTimeoutInput = dom("remote-timeout");
    const conceptSettings = dom("concept-settings");
    const conceptUrlInput = dom("concept-url");
    const conceptLoraInput = dom("concept-lora");
    const conceptStrengthInput = dom("concept-strength");
    const conceptStepsInput = dom("concept-steps");
    const conceptPreview = dom("concept-preview");
    function restoreRemoteSettings() {
      try {
        const url = localStorage.getItem(REMOTE_STORAGE_KEYS.url);
        const model = localStorage.getItem(REMOTE_STORAGE_KEYS.model);
        const visionModel = localStorage.getItem(REMOTE_STORAGE_KEYS.visionModel);
        const timeout = localStorage.getItem(REMOTE_STORAGE_KEYS.timeout);
        const localVision = localStorage.getItem(REMOTE_STORAGE_KEYS.localVision);
        const imageModel = localStorage.getItem(REMOTE_STORAGE_KEYS.imageModel);
        const meshProvider = localStorage.getItem(REMOTE_STORAGE_KEYS.meshProvider);
        const tripoModel = localStorage.getItem(REMOTE_STORAGE_KEYS.tripoModel);
        const hunyuanModel = localStorage.getItem(REMOTE_STORAGE_KEYS.hunyuanModel);
        if (url) remoteUrlInput.value = url;
        if (model) remoteModelInput.value = model;
        if (visionModel) reverseVisionModelInput.value = visionModel;
        if (timeout) remoteTimeoutInput.value = timeout;
        if (localVision) reverseLocalVisionInput.checked = localVision === "1";
        if (imageModel) t2iModelInput.value = imageModel;
        if (meshProvider) mesh3dProviderSelect.value = meshProvider === "local" ? "local" : meshProvider === "hunyuan" ? "hunyuan" : "tripo";
        if (tripoModel) tripoModelInput.value = tripoModel;
        if (hunyuanModel) hunyuanModelInput.value = hunyuanModel;
      } catch (e) {
      }
    }
    function persistRemoteSettings() {
      try {
        localStorage.setItem(REMOTE_STORAGE_KEYS.url, remoteUrlInput.value.trim());
        localStorage.setItem(REMOTE_STORAGE_KEYS.model, remoteModelInput.value.trim());
        localStorage.setItem(REMOTE_STORAGE_KEYS.visionModel, reverseVisionModelInput.value.trim());
        localStorage.setItem(REMOTE_STORAGE_KEYS.timeout, remoteTimeoutInput.value);
        localStorage.setItem(REMOTE_STORAGE_KEYS.localVision, reverseLocalVisionInput.checked ? "1" : "0");
        if (t2iModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.imageModel, t2iModelInput.value.trim());
        if (mesh3dProviderSelect) localStorage.setItem(REMOTE_STORAGE_KEYS.meshProvider, mesh3dProviderSelect.value === "local" ? "local" : mesh3dProviderSelect.value === "hunyuan" ? "hunyuan" : "tripo");
        if (tripoModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.tripoModel, tripoModelInput.value.trim());
        if (hunyuanModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.hunyuanModel, hunyuanModelInput.value.trim());
      } catch (e) {
      }
    }
    modelProvider == null ? void 0 : modelProvider.addEventListener("change", () => {
      if (remoteSettings) remoteSettings.open = modelProvider.value === "remote";
      if (conceptSettings) conceptSettings.open = modelProvider.value === "concept";
    });
    const xrayToggle = dom("xray-toggle");
    const normalToggle = dom("normal-toggle");
    const algorithmToggle = dom("algorithm-toggle");
    let xrayEnabled = false;
    let normalEnabled = false;
    const xraySnapshots = /* @__PURE__ */ new Map();
    const normalSnapshots = /* @__PURE__ */ new Map();
    let algorithmMode = null;
    let roughcastPlugin = null;
    let particlePlugin = null;
    let hairPlugin = null;
    function stopRoughcast() {
      roughcastPlugin == null ? void 0 : roughcastPlugin.setEnabled(false);
    }
    function applyXrayMaterial(material) {
      if (!xraySnapshots.has(material)) xraySnapshots.set(material, material.clone());
      material.type = "xray";
      material.baseColor.copy(Color.fromString(XRAY_TINT));
      material.emissive.copy(Color.fromString(XRAY_RIM));
      material.emissiveIntensity = 1;
      material.opacity = 0.14;
      material.alphaMode = "blend";
      material.depthWrite = false;
      material.depthTest = false;
      material.side = "double";
      material.markDirty();
    }
    function restoreFromSnapshots(snapshots) {
      for (const [material, snapshot] of snapshots) {
        material.type = snapshot.type;
        material.baseColor.copy(snapshot.baseColor);
        material.emissive.copy(snapshot.emissive);
        material.emissiveIntensity = snapshot.emissiveIntensity;
        material.opacity = snapshot.opacity;
        material.alphaMode = snapshot.alphaMode;
        material.depthWrite = snapshot.depthWrite;
        material.depthTest = snapshot.depthTest;
        material.side = snapshot.side;
        material.markDirty();
      }
      snapshots.clear();
    }
    function applyXray() {
      for (const mesh of core.xrayTargets()) applyXrayMaterial(mesh.material);
    }
    function setXrayEnabled(enabled) {
      if (enabled) {
        if (normalEnabled) {
          if (normalToggle) normalToggle.checked = false;
          setNormalEnabled(false);
        }
        if (algorithmMode == null ? void 0 : algorithmMode.isEnabled()) {
          algorithmMode.setEnabled(false);
          if (algorithmToggle) {
            algorithmToggle.textContent = "\u5F00\u542F\u72EC\u7ACB\u7B97\u6CD5";
            algorithmToggle.classList.remove("active");
          }
        }
        stopRoughcast();
        if (xrayEnabled) {
          applyXray();
          return;
        }
      }
      if (enabled === xrayEnabled) return;
      xrayEnabled = enabled;
      if (enabled) applyXray();
      else restoreFromSnapshots(xraySnapshots);
    }
    function applyNormalMaterial(material) {
      if (!normalSnapshots.has(material)) normalSnapshots.set(material, material.clone());
      material.type = "normal";
      material.opacity = 1;
      material.alphaMode = "opaque";
      material.depthWrite = true;
      material.depthTest = true;
      material.side = "double";
      material.markDirty();
    }
    function applyNormal() {
      for (const mesh of core.xrayTargets()) applyNormalMaterial(mesh.material);
    }
    function setNormalEnabled(enabled) {
      if (enabled) {
        if (xrayEnabled) {
          if (xrayToggle) xrayToggle.checked = false;
          setXrayEnabled(false);
        }
        if (algorithmMode == null ? void 0 : algorithmMode.isEnabled()) {
          algorithmMode.setEnabled(false);
          if (algorithmToggle) {
            algorithmToggle.textContent = "\u5F00\u542F\u72EC\u7ACB\u7B97\u6CD5";
            algorithmToggle.classList.remove("active");
          }
        }
        stopRoughcast();
        if (normalEnabled) {
          applyNormal();
          return;
        }
      }
      if (enabled === normalEnabled) return;
      normalEnabled = enabled;
      if (enabled) applyNormal();
      else restoreFromSnapshots(normalSnapshots);
    }
    xrayToggle == null ? void 0 : xrayToggle.addEventListener("change", () => setXrayEnabled(xrayToggle.checked));
    normalToggle == null ? void 0 : normalToggle.addEventListener("change", () => setNormalEnabled(normalToggle.checked));
    const ambientLightInput = dom("ambient-light");
    const keyLightInput = dom("key-light");
    const lightAngleInput = dom("light-angle");
    const pointLightInput = dom("point-light");
    const shadowStrengthInput = dom("shadow-strength");
    const exposureInput = dom("exposure");
    const envIntensityInput = dom("env-intensity");
    const realShadowInput = dom("real-shadow-strength");
    const aoIntensityInput = dom("ao-intensity");
    const reflectionInput = dom("reflection-strength");
    function updateLighting() {
      var _a4, _b2, _c2, _d2, _e, _f, _g, _h, _i, _j, _k;
      const ambient = Number((_a4 = ambientLightInput == null ? void 0 : ambientLightInput.value) != null ? _a4 : 0.4);
      const keyIntensity = Number((_b2 = keyLightInput == null ? void 0 : keyLightInput.value) != null ? _b2 : 2.2);
      const pointIntensity = Number((_c2 = pointLightInput == null ? void 0 : pointLightInput.value) != null ? _c2 : 14);
      const shadowStrength = Number((_d2 = shadowStrengthInput == null ? void 0 : shadowStrengthInput.value) != null ? _d2 : 0.28);
      const exposure = Number((_e = exposureInput == null ? void 0 : exposureInput.value) != null ? _e : 1.15);
      const envIntensity = Number((_f = envIntensityInput == null ? void 0 : envIntensityInput.value) != null ? _f : 0.9);
      const realShadowStrength = Number((_g = realShadowInput == null ? void 0 : realShadowInput.value) != null ? _g : 0.75);
      const aoIntensity = Number((_h = aoIntensityInput == null ? void 0 : aoIntensityInput.value) != null ? _h : 0.55);
      const reflectionStrength = Number((_i = reflectionInput == null ? void 0 : reflectionInput.value) != null ? _i : 0.6);
      const angle = Number((_j = lightAngleInput == null ? void 0 : lightAngleInput.value) != null ? _j : 35) * Math.PI / 180;
      engine2.world.ambientIntensity = ambient;
      core.keyLightNode.light.intensity = keyIntensity;
      core.keyLightNode.transform.position.set(Math.cos(angle) * 6, 7, Math.sin(angle) * 6);
      core.keyLightNode.transform.lookAt(new Vec3(0, 0, 0));
      core.pointLight.intensity = pointIntensity;
      core.shadowMaterial.setOpacity(shadowStrength);
      const webglRenderer = renderer;
      webglRenderer.setEnvironment({ exposure, envIntensity });
      webglRenderer.setShadows({ enabled: realShadowStrength > 0.01, strength: realShadowStrength });
      webglRenderer.setSSAO({ enabled: aoIntensity > 0.01, intensity: aoIntensity });
      webglRenderer.setReflection({ enabled: reflectionStrength > 0.01, strength: reflectionStrength });
      const setOut = (id, value) => {
        const node = dom(id);
        if (node) node.textContent = value;
      };
      setOut("ambient-light-value", ambient.toFixed(2));
      setOut("key-light-value", keyIntensity.toFixed(1));
      setOut("point-light-value", pointIntensity.toFixed(0));
      setOut("shadow-strength-value", shadowStrength.toFixed(2));
      setOut("exposure-value", exposure.toFixed(2));
      setOut("env-intensity-value", envIntensity.toFixed(2));
      setOut("real-shadow-strength-value", realShadowStrength.toFixed(2));
      setOut("ao-intensity-value", aoIntensity.toFixed(2));
      setOut("reflection-strength-value", reflectionStrength.toFixed(2));
      setOut("light-angle-value", `${(_k = lightAngleInput == null ? void 0 : lightAngleInput.value) != null ? _k : 35}\xB0`);
    }
    for (const input of [ambientLightInput, keyLightInput, lightAngleInput, pointLightInput, shadowStrengthInput, exposureInput, envIntensityInput, realShadowInput, aoIntensityInput, reflectionInput]) {
      input == null ? void 0 : input.addEventListener("input", updateLighting);
    }
    updateLighting();
    const promptInput = dom("prompt");
    const generateButton = dom("generate");
    const generateForm = dom("generate-form");
    const modelDownload = dom("model-download");
    const reverseImageInput = dom("reverse-image-file");
    const reverseVisionModelInput = dom("reverse-vision-model");
    const reverseLocalVisionInput = dom("reverse-local-vision");
    const reversePreview = dom("reverse-preview");
    const reverseGenerateButton = dom("reverse-generate");
    const t2iPromptInput = dom("t2i-prompt");
    const t2iModelInput = dom("t2i-model");
    const t2iGenerateButton = dom("t2i-generate");
    const remoteModelList = dom("remote-model-list");
    const remoteTokeasePresetButton = dom("remote-tokease-preset");
    const remoteFetchModelsButton = dom("remote-fetch-models");
    const mesh3dProviderSelect = dom("mesh3d-provider");
    const tripoApiKeyInput = dom("tripo-api-key");
    const tripoModelInput = dom("tripo-model");
    const hunyuanApiKeyInput = dom("hunyuan-api-key");
    const hunyuanModelInput = dom("hunyuan-model");
    restoreRemoteSettings();
    for (const input of [remoteUrlInput, remoteModelInput, reverseVisionModelInput, remoteTimeoutInput, reverseLocalVisionInput, t2iModelInput, mesh3dProviderSelect, tripoModelInput]) {
      input == null ? void 0 : input.addEventListener("change", persistRemoteSettings);
    }
    remoteTokeasePresetButton == null ? void 0 : remoteTokeasePresetButton.addEventListener("click", () => {
      if (remoteUrlInput) remoteUrlInput.value = TOKEASE_BASE_URL;
      if (remoteModelInput && !remoteModelInput.value.trim()) remoteModelInput.value = TOKEASE_DEFAULT_TEXT_MODEL;
      persistRemoteSettings();
      if (remoteSettings) remoteSettings.open = true;
      setStatus("\u5DF2\u586B\u5165\u8BCD\u6613 tokease \u914D\u7F6E\uFF1A\u8BF7\u5728 API Key \u6846\u7C98\u8D34 sk- \u5F00\u5934\u7684\u5BC6\u94A5\uFF0C\u53EF\u70B9\u300C\u62C9\u53D6\u6A21\u578B\u5217\u8868\u300D\u9009\u62E9\u6A21\u578B\u540E\u5F00\u59CB\u751F\u6210\u3002");
    });
    remoteFetchModelsButton == null ? void 0 : remoteFetchModelsButton.addEventListener("click", () => {
      void (async () => {
        var _a4, _b2, _c2, _d2;
        const baseUrl = (_a4 = remoteUrlInput == null ? void 0 : remoteUrlInput.value.trim()) != null ? _a4 : "";
        if (!baseUrl) {
          setStatus("\u8BF7\u5148\u586B\u5199 Base URL \u518D\u62C9\u53D6\u6A21\u578B\u5217\u8868", true);
          return;
        }
        if (remoteFetchModelsButton) remoteFetchModelsButton.disabled = true;
        setStatus("\u6B63\u5728\u62C9\u53D6\u8FDC\u7A0B\u6A21\u578B\u5217\u8868\u2026");
        try {
          const response = await fetch("/api/remote/models", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ baseUrl, apiKey: (_b2 = remoteApiKeyInput == null ? void 0 : remoteApiKeyInput.value.trim()) != null ? _b2 : "" })
          });
          const payload = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error((_c2 = payload.error) != null ? _c2 : `HTTP ${response.status}`);
          const models = (_d2 = payload.models) != null ? _d2 : [];
          if (remoteModelList) {
            remoteModelList.innerHTML = "";
            for (const id of models) {
              const option = document.createElement("option");
              option.value = id;
              remoteModelList.appendChild(option);
            }
          }
          setStatus(`\u5DF2\u62C9\u53D6 ${models.length} \u4E2A\u6A21\u578B\uFF1A\u70B9\u51FB\u300C\u6A21\u578B ID\u300D\u8F93\u5165\u6846\u5373\u53EF\u4ECE\u4E0B\u62C9\u5217\u8868\u9009\u62E9\u3002`);
        } catch (error) {
          setStatus(`\u62C9\u53D6\u6A21\u578B\u5217\u8868\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
        } finally {
          if (remoteFetchModelsButton) remoteFetchModelsButton.disabled = false;
        }
      })();
    });
    function remoteConfig() {
      var _a4, _b2, _c2, _d2;
      if ((modelProvider == null ? void 0 : modelProvider.value) !== "remote") return void 0;
      return {
        baseUrl: (_a4 = remoteUrlInput == null ? void 0 : remoteUrlInput.value.trim()) != null ? _a4 : "",
        model: (_b2 = remoteModelInput == null ? void 0 : remoteModelInput.value.trim()) != null ? _b2 : "",
        apiKey: (_c2 = remoteApiKeyInput == null ? void 0 : remoteApiKeyInput.value.trim()) != null ? _c2 : "",
        timeoutMs: Number((_d2 = remoteTimeoutInput == null ? void 0 : remoteTimeoutInput.value) != null ? _d2 : 24e4)
      };
    }
    function conceptConfig() {
      var _a4, _b2, _c2, _d2;
      if ((modelProvider == null ? void 0 : modelProvider.value) !== "concept") return void 0;
      return {
        baseUrl: (_a4 = conceptUrlInput == null ? void 0 : conceptUrlInput.value.trim()) != null ? _a4 : "",
        loraName: (_b2 = conceptLoraInput == null ? void 0 : conceptLoraInput.value.trim()) != null ? _b2 : "",
        strength: Number((_c2 = conceptStrengthInput == null ? void 0 : conceptStrengthInput.value) != null ? _c2 : 0.9),
        steps: Number((_d2 = conceptStepsInput == null ? void 0 : conceptStepsInput.value) != null ? _d2 : 25)
      };
    }
    async function attachSceneMesh(mesh) {
      var _a4, _b2, _c2;
      if (modelDownload) {
        modelDownload.href = mesh.url;
        modelDownload.setAttribute("download", `xiaomo-${Date.now()}.glb`);
        modelDownload.hidden = false;
      }
      try {
        const model = await loadGltf(mesh.url, renderer);
        core.showExternalModel(model.root);
        setStatus([
          (_a4 = status2 == null ? void 0 : status2.textContent) != null ? _a4 : "",
          `Xiaomo \u7F51\u683C\uFF1A${(((_b2 = mesh.bytes) != null ? _b2 : 0) / 1024 / 1024).toFixed(2)} MB \xB7 ${(((_c2 = mesh.elapsedMs) != null ? _c2 : 0) / 1e3).toFixed(1)} s \xB7 ${mesh.device || "device \u672A\u77E5"}${mesh.triangles ? ` \xB7 ${mesh.triangles.toLocaleString()} \u4E2A\u4E09\u89D2\u9762` : ""}`
        ].join("\n"));
      } catch (error) {
        setStatus(`\u7F51\u683C\u52A0\u8F7D\u5931\u8D25\uFF0C\u5DF2\u4FDD\u7559\u7B97\u5B50\u573A\u666F\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      }
    }
    async function generateScene(prompt, options = {}) {
      var _a4, _b2, _c2, _d2;
      if (promptInput) promptInput.value = prompt;
      if (modelDownload) modelDownload.hidden = true;
      const forceInference = (_a4 = options.forceInference) != null ? _a4 : true;
      const allowTemplateFallback = (_b2 = options.allowTemplateFallback) != null ? _b2 : !forceInference;
      const provider = (_c2 = modelProvider == null ? void 0 : modelProvider.value) != null ? _c2 : "local";
      generateButton.disabled = true;
      setStatus(provider === "concept" ? "\u6B63\u5728\u901A\u8FC7 Qwen-Image-2.1 \u4E0E 3D LoRA \u751F\u6210\u6982\u5FF5\u56FE\uFF0C\u5E76\u51C6\u5907\u573A\u666F\u53C2\u6570\u2026" : forceInference ? provider === "remote" ? "\u6B63\u5728\u8C03\u7528\u8FDC\u7A0B\u5927\u6A21\u578B\u63A8\u7406 3D \u5F62\u72B6\u4E0E\u7ED3\u6784\uFF0C\u7B97\u5B50\u7F51\u7EDC\u51C6\u5907\u573A\u666F\u53C2\u6570\u2026" : "\u6B63\u5728\u8C03\u7528\u672C\u5730 Qwen \u63A8\u7406 3D \u5F62\u72B6\u4E0E\u7ED3\u6784\uFF0C\u7B97\u5B50\u7F51\u7EDC\u51C6\u5907\u573A\u666F\u53C2\u6570\u2026" : provider === "remote" ? "\u6B63\u5728\u8C03\u7528\u8FDC\u7A0B\u5927\u6A21\u578B\u751F\u6210\u5F62\u72B6\u6E05\u5355\uFF0C\u7B97\u5B50\u7F51\u7EDC\u51C6\u5907\u573A\u666F\u53C2\u6570\u2026" : "\u6B63\u5728\u7406\u89E3\u5173\u952E\u8BCD\u5E76\u751F\u6210\u5F62\u72B6\u6E05\u5355\uFF0C\u7B97\u5B50\u7F51\u7EDC\u51C6\u5907\u573A\u666F\u53C2\u6570\u2026");
      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, provider, remote: remoteConfig(), concept: conceptConfig(), forceInference, allowTemplateFallback })
        });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
          throw new Error((_d2 = payload.error) != null ? _d2 : `HTTP ${response.status}`);
        }
        const result = await response.json();
        if (result.scene) {
          applyScene(result.scene);
          if (result.scene.mesh) await attachSceneMesh(result.scene.mesh);
        }
        if (result.conceptImage && conceptPreview) {
          conceptPreview.src = result.conceptImage.url;
          conceptPreview.hidden = false;
        }
        setStatus(describeGeneration(result));
      } catch (error) {
        setStatus(`\u751F\u6210\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      } finally {
        if (generateButton) generateButton.disabled = false;
      }
    }
    generateForm == null ? void 0 : generateForm.addEventListener("submit", (event) => {
      var _a4;
      event.preventDefault();
      void generateScene((_a4 = promptInput == null ? void 0 : promptInput.value) != null ? _a4 : "");
    });
    let reversePreviewUrl = null;
    function refreshReversePreview() {
      var _a4;
      const file = (_a4 = reverseImageInput == null ? void 0 : reverseImageInput.files) == null ? void 0 : _a4[0];
      if (!reversePreview) return;
      if (reversePreviewUrl) {
        URL.revokeObjectURL(reversePreviewUrl);
        reversePreviewUrl = null;
      }
      if (!file) {
        reversePreview.hidden = true;
        reversePreview.removeAttribute("src");
        return;
      }
      reversePreviewUrl = URL.createObjectURL(file);
      reversePreview.src = reversePreviewUrl;
      reversePreview.hidden = false;
    }
    function revealRemoteSettings() {
      const menu = remoteSettings == null ? void 0 : remoteSettings.closest(".menu");
      const menus = document.querySelectorAll("#menubar .menu");
      menus.forEach((item) => item.classList.toggle("open", item === menu));
      if (remoteSettings) remoteSettings.open = true;
      remoteUrlInput == null ? void 0 : remoteUrlInput.focus();
    }
    async function generateFromImage(options = null) {
      var _a4, _b2, _c2, _d2, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r;
      let image;
      let sourceLabel;
      if (options) {
        image = options.image;
        sourceLabel = options.sourceLabel;
      } else {
        const file = (_a4 = reverseImageInput == null ? void 0 : reverseImageInput.files) == null ? void 0 : _a4[0];
        if (!file) {
          setStatus("\u8BF7\u5148\u9009\u62E9\u4E00\u5F20\u53C2\u8003\u56FE\u7247", true);
          return;
        }
        if (file.size > MAX_REVERSE_IMAGE_BYTES) {
          setStatus("\u53C2\u8003\u56FE\u7247\u8D85\u8FC7 8 MB\uFF0C\u8BF7\u5148\u538B\u7F29\u540E\u518D\u8BD5", true);
          return;
        }
        try {
          image = await readImageDataUrl(file);
        } catch (error) {
          setStatus(`\u8BFB\u53D6\u56FE\u7247\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
          return;
        }
        sourceLabel = file.name;
      }
      if (reverseGenerateButton) reverseGenerateButton.disabled = true;
      if (modelDownload) modelDownload.hidden = true;
      const useLocalVision = (_b2 = reverseLocalVisionInput == null ? void 0 : reverseLocalVisionInput.checked) != null ? _b2 : true;
      const meshProvider = (mesh3dProviderSelect == null ? void 0 : mesh3dProviderSelect.value) === "local" ? "local" : (mesh3dProviderSelect == null ? void 0 : mesh3dProviderSelect.value) === "hunyuan" ? "hunyuan" : "tripo";
      const tripoKey = (_c2 = tripoApiKeyInput == null ? void 0 : tripoApiKeyInput.value.trim()) != null ? _c2 : "";
      const hunyuanKey = (_d2 = hunyuanApiKeyInput == null ? void 0 : hunyuanApiKeyInput.value.trim()) != null ? _d2 : "";
      if (meshProvider === "tripo" && !tripoKey) {
        setStatus("\u4E91\u7AEF Tripo \u9700\u8981\u5148\u586B\u5199 Tripo API Key\uFF08tsk_ \u5F00\u5934\uFF0C\u53EF\u5728\u4E0B\u65B9 Tripo API Key \u6846\u7C98\u8D34\uFF09", true);
        return;
      }
      if (meshProvider === "hunyuan" && !hunyuanKey) {
        setStatus("\u817E\u8BAF\u6DF7\u5143 3D \u9700\u8981\u5148\u586B\u5199\u817E\u8BAF\u4E91 API Key\uFF08sk- \u5F00\u5934\uFF0C\u53EF\u5728\u4E0B\u65B9\u817E\u8BAF\u6DF7\u5143 API Key \u6846\u7C98\u8D34\uFF09", true);
        return;
      }
      setStatus(meshProvider === "tripo" ? "\u6B63\u5728\u8C03\u7528\u4E91\u7AEF Tripo \u751F\u6210\u9AD8\u7CBE\u5EA6 3D \u6A21\u578B\uFF08\u5E26 PBR \u7EB9\u7406\uFF0C\u7EA6 20-90 \u79D2\uFF09\u2026" : meshProvider === "hunyuan" ? "\u6B63\u5728\u8C03\u7528\u817E\u8BAF\u6DF7\u5143 3D\uFF08\u4E13\u4E1A\u7248\uFF09\u751F\u6210\u9AD8\u7CBE\u5EA6 3D \u6A21\u578B\uFF08\u5E26\u7EB9\u7406\uFF0C\u7EA6 30-120 \u79D2\uFF09\u2026" : useLocalVision ? "\u6B63\u5728\u8C03\u7528\u672C\u5730 MiniCPM-V \u8BC6\u56FE\uFF0C\u5E76\u7531 Xiaomo \u7BA1\u7EBF\u91CD\u5EFA\u7F51\u683C\uFF08\u9996\u6B21\u52A0\u8F7D\u6A21\u578B\u9700\u8981\u7B49\u5F85\uFF09\u2026" : "\u6B63\u5728\u8BC6\u522B\u56FE\u7247\uFF0C\u5E76\u7531 Xiaomo \u7BA1\u7EBF\u91CD\u5EFA\u7F51\u683C\u2026");
      try {
        const response = await fetch("/api/image-to-scene", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image,
            withMesh: true,
            localVision: useLocalVision,
            meshProvider,
            tripoApiKey: meshProvider === "tripo" ? tripoKey : "",
            tripoModel: (_e = tripoModelInput == null ? void 0 : tripoModelInput.value.trim()) != null ? _e : "",
            hunyuanApiKey: meshProvider === "hunyuan" ? hunyuanKey : "",
            hunyuanModel: (_f = hunyuanModelInput == null ? void 0 : hunyuanModelInput.value.trim()) != null ? _f : "",
            visionModel: (_g = reverseVisionModelInput == null ? void 0 : reverseVisionModelInput.value.trim()) != null ? _g : "",
            remote: {
              baseUrl: (_h = remoteUrlInput == null ? void 0 : remoteUrlInput.value.trim()) != null ? _h : "",
              model: (_i = remoteModelInput == null ? void 0 : remoteModelInput.value.trim()) != null ? _i : "",
              apiKey: (_j = remoteApiKeyInput == null ? void 0 : remoteApiKeyInput.value.trim()) != null ? _j : "",
              timeoutMs: Number((_k = remoteTimeoutInput == null ? void 0 : remoteTimeoutInput.value) != null ? _k : 24e4)
            }
          })
        });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
          if (response.status === 503 && !useLocalVision) revealRemoteSettings();
          throw new Error((_l = payload.error) != null ? _l : `HTTP ${response.status}`);
        }
        const result = await response.json();
        if (result.scene && result.params && typeof result.seed === "number" && result.diagnostics) {
          const plan = result;
          const scene = plan.scene;
          if (!scene) throw new Error("\u89C6\u89C9\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u53EF\u7528\u7684\u573A\u666F");
          applyScene(scene);
          if (plan.source === "vision+operators" || plan.source === "vision+qwen+operators" || plan.source === "mesh+operators") {
            engine2.world.ambientColor = Color.fromString("#B9C6D4");
            core.pointLight.color.copy(Color.fromString("#FFFFFF"));
          }
          setStatus([
            describeGeneration(plan),
            `\u56FE\u7247\u6765\u6E90\uFF1A${sourceLabel} \xB7 \u89C6\u89C9\u6A21\u578B ${(_n = (_m = result.model) != null ? _m : plan.diagnostics.modelName) != null ? _n : "vision"} \xB7 ${scene.objects.length} \u4E2A\u90E8\u4EF6`,
            result.visionError ? `\u89C6\u89C9\u6A21\u578B\u4E0D\u53EF\u7528\uFF0C\u5DF2\u7531 Xiaomo \u7F51\u683C\u5B8C\u6210\u91CD\u5EFA\uFF1A${result.visionError}` : ""
          ].filter(Boolean).join("\n"));
          if (scene.mesh) await attachSceneMesh(scene.mesh);
          else if (result.meshError) setStatus(`${(_o = status2 == null ? void 0 : status2.textContent) != null ? _o : ""}
\u7F51\u683C\u91CD\u5EFA\u5931\u8D25\uFF0C\u5DF2\u56DE\u9000\u7B97\u5B50\u573A\u666F\uFF1A${result.meshError}`);
          return;
        }
        if (!result.prompt) throw new Error("\u89C6\u89C9\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u53EF\u7528\u7684\u573A\u666F\u63CF\u8FF0");
        setStatus(`\u56FE\u7247\u8BC6\u522B\u5B8C\u6210\uFF08${(_p = result.model) != null ? _p : "\u89C6\u89C9\u6A21\u578B"}\uFF09\uFF1A${result.prompt}
\u6B63\u5728\u8BA1\u7B97\u7B97\u5B50\u5E76\u6E32\u67D3\u2026`);
        await generateScene(result.prompt, { forceInference: true, allowTemplateFallback: true });
        setStatus(`${(_q = status2 == null ? void 0 : status2.textContent) != null ? _q : ""}
\u56FE\u7247\u6765\u6E90\uFF1A${sourceLabel} \xB7 \u8BC6\u522B\uFF1A${result.prompt}`);
        if (result.mesh) await attachSceneMesh(result.mesh);
        else if (result.meshError) setStatus(`${(_r = status2 == null ? void 0 : status2.textContent) != null ? _r : ""}
\u7F51\u683C\u91CD\u5EFA\u5931\u8D25\uFF1A${result.meshError}`);
      } catch (error) {
        setStatus(`\u56FE\u7247\u53CD\u5411\u63A8\u7406\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      } finally {
        if (reverseGenerateButton) reverseGenerateButton.disabled = false;
      }
    }
    reverseImageInput == null ? void 0 : reverseImageInput.addEventListener("change", refreshReversePreview);
    reverseGenerateButton == null ? void 0 : reverseGenerateButton.addEventListener("click", () => {
      void generateFromImage();
    });
    async function textToImageThenScene() {
      var _a4, _b2, _c2, _d2, _e, _f;
      const prompt = (_a4 = t2iPromptInput == null ? void 0 : t2iPromptInput.value.trim()) != null ? _a4 : "";
      if (!prompt) {
        setStatus("\u8BF7\u5148\u8F93\u5165\u6587\u751F\u56FE\u63D0\u793A\u8BCD", true);
        return;
      }
      const imageModel = (_b2 = t2iModelInput == null ? void 0 : t2iModelInput.value.trim()) != null ? _b2 : "";
      if (!imageModel) {
        setStatus("\u8BF7\u586B\u5199\u56FE\u7247\u6A21\u578B ID\uFF08\u5982 doubao-seedream-5-0-flash\uFF09", true);
        return;
      }
      const apiKey = (_c2 = remoteApiKeyInput == null ? void 0 : remoteApiKeyInput.value.trim()) != null ? _c2 : "";
      if (!(remoteUrlInput == null ? void 0 : remoteUrlInput.value.trim()) || !apiKey) {
        setStatus("\u6587\u751F\u56FE\u9700\u8981\u5728\u300C\u6A21\u578B\u300D\u83DC\u5355\u586B\u5199\u8FDC\u7A0B Base URL \u4E0E API Key\uFF08\u53EF\u7528\u300C\u8BCD\u6613 tokease \u9884\u8BBE\u300D\u5FEB\u901F\u586B\u5165\uFF09", true);
        revealRemoteSettings();
        return;
      }
      if (t2iGenerateButton) t2iGenerateButton.disabled = true;
      setStatus(`\u6B63\u5728\u8C03\u7528 ${imageModel} \u751F\u6210\u53C2\u8003\u56FE\u2026`);
      try {
        const response = await fetch("/api/text-to-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            remote: {
              baseUrl: remoteUrlInput.value.trim(),
              model: imageModel,
              apiKey,
              timeoutMs: Number((_d2 = remoteTimeoutInput == null ? void 0 : remoteTimeoutInput.value) != null ? _d2 : 24e4)
            }
          })
        });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
          if (response.status === 503) revealRemoteSettings();
          throw new Error((_e = payload.error) != null ? _e : `HTTP ${response.status}`);
        }
        const result = await response.json();
        if (reversePreviewUrl) {
          URL.revokeObjectURL(reversePreviewUrl);
          reversePreviewUrl = null;
        }
        if (reversePreview) {
          reversePreview.src = result.url;
          reversePreview.hidden = false;
        }
        setStatus(`\u6982\u5FF5\u56FE\u751F\u6210\u5B8C\u6210\uFF08${result.model} \xB7 ${(result.elapsedMs / 1e3).toFixed(1)} s\uFF09\uFF0C\u6B63\u5728\u8BC6\u522B\u5E76\u751F\u6210 3D \u6A21\u578B\u2026`);
        await generateFromImage({ image: result.dataUrl, sourceLabel: `\u6587\u751F\u56FE\uFF08${result.model}\uFF09` });
        setStatus(`${(_f = status2 == null ? void 0 : status2.textContent) != null ? _f : ""}
\u6982\u5FF5\u56FE\u5DF2\u4FDD\u5B58\uFF1A${result.url}`);
      } catch (error) {
        setStatus(`\u6587\u751F\u56FE\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      } finally {
        if (t2iGenerateButton) t2iGenerateButton.disabled = false;
      }
    }
    t2iGenerateButton == null ? void 0 : t2iGenerateButton.addEventListener("click", () => {
      void textToImageThenScene();
    });
    const modelFileInput = dom("model-file");
    const modelUrlInput = dom("model-url");
    const loadModelButton = dom("load-model");
    const modelRotateInput = dom("model-rotate");
    let modelRotate = (_a3 = modelRotateInput == null ? void 0 : modelRotateInput.checked) != null ? _a3 : false;
    modelRotateInput == null ? void 0 : modelRotateInput.addEventListener("change", () => {
      modelRotate = modelRotateInput.checked;
    });
    async function loadExternalModel(source) {
      var _a4;
      const input = source != null ? source : ((_a4 = modelFileInput == null ? void 0 : modelFileInput.files) == null ? void 0 : _a4[0]) ? await modelFileInput.files[0].arrayBuffer() : modelUrlInput == null ? void 0 : modelUrlInput.value.trim();
      if (!input) throw new Error("\u8BF7\u9009\u62E9 GLB/GLTF \u6587\u4EF6\uFF0C\u6216\u586B\u5199\u6A21\u578B URL");
      if (loadModelButton) loadModelButton.disabled = true;
      try {
        setStatus("\u6B63\u5728\u89E3\u6790\u6A21\u578B\u7F51\u683C\u3001\u6750\u8D28\u4E0E\u8D34\u56FE\u2026");
        const model = await loadGltf(input, renderer);
        core.showExternalModel(model.root);
        layersPanel == null ? void 0 : layersPanel.refresh();
        setStatus([
          "GLB/GLTF \u6A21\u578B\u52A0\u8F7D\u5B8C\u6210",
          `${model.stats.nodes} \u4E2A\u8282\u70B9 \xB7 ${model.stats.meshes} \u4E2A\u7F51\u683C \xB7 ${model.stats.triangles.toLocaleString()} \u4E2A\u4E09\u89D2\u9762 \xB7 ${model.stats.textures} \u5F20\u8D34\u56FE`,
          ...model.warnings
        ].join("\n"));
      } finally {
        if (loadModelButton) loadModelButton.disabled = false;
      }
    }
    loadModelButton == null ? void 0 : loadModelButton.addEventListener("click", () => {
      void loadExternalModel().catch((error) => {
        setStatus(`\u6A21\u578B\u52A0\u8F7D\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, true);
      });
    });
    engine2.onUpdate((deltaTime) => {
      const root = core.getExternalRoot();
      if (root && modelRotate) root.transform.rotateY(deltaTime * 0.28);
    });
    setupGalleryPanel({
      renderer,
      sceneRoot: engine2.world.root,
      loadSingle: (source) => loadExternalModel(source),
      notify
    });
    let editorActive = false;
    const editor = setupMeshEditorPanel({
      engine: engine2,
      renderer,
      canvas: canvas2,
      sceneRoot: engine2.world.root,
      getActiveModelRoot: () => {
        var _a4;
        return (_a4 = core.getExternalRoot()) != null ? _a4 : engine2.world.root;
      },
      controls,
      notify,
      onActiveChanged: (active) => {
        editorActive = active;
      }
    });
    bindMeshEditorPanel(document, editor);
    const lensPanel = setupLensPanel({ controls, cameraNode, canvas: canvas2 });
    setupPosterPanel({
      captureScene: () => {
        engine2.renderOnce();
        const snapshot = document.createElement("canvas");
        snapshot.width = canvas2.width;
        snapshot.height = canvas2.height;
        const snapshotContext = snapshot.getContext("2d");
        if (!snapshotContext) return null;
        snapshotContext.drawImage(canvas2, 0, 0);
        return snapshot;
      }
    });
    setupMaterialManager({
      getScene: () => core.getLastScene(),
      getOpacities: () => core.motions.map((motion) => motion.mesh.material.opacity),
      apply: (scene, opacities) => {
        var _a4;
        applyScene(scene);
        for (let index = 0; index < opacities.length; index += 1) {
          const motion = core.motions[index];
          if (!motion) continue;
          const material = motion.mesh.material;
          const opacity = (_a4 = opacities[index]) != null ? _a4 : 1;
          material.opacity = opacity;
          material.alphaMode = opacity < 1 ? "blend" : "opaque";
          material.depthWrite = opacity >= 1;
          material.markDirty();
        }
        core.setLastScene(scene);
      }
    });
    setupCodeEditorPanel({
      getScene: () => core.getLastScene(),
      applyScene: (scene) => {
        applyScene(scene);
        core.setLastScene(scene);
      }
    });
    layersPanel = setupLayersPanel({
      getLayers: () => core.currentLayers(),
      notify
    });
    algorithmMode = setupAlgorithmMode({
      getTargets: () => core.xrayTargets()
    });
    algorithmToggle == null ? void 0 : algorithmToggle.addEventListener("click", () => {
      if (!algorithmMode) return;
      const next = !algorithmMode.isEnabled();
      if (next) {
        if (xrayEnabled) {
          if (xrayToggle) xrayToggle.checked = false;
          setXrayEnabled(false);
        }
        if (normalEnabled) {
          if (normalToggle) normalToggle.checked = false;
          setNormalEnabled(false);
        }
        stopRoughcast();
      }
      algorithmMode.setEnabled(next);
      if (algorithmToggle) {
        algorithmToggle.textContent = next ? "\u5173\u95ED\u72EC\u7ACB\u7B97\u6CD5" : "\u5F00\u542F\u72EC\u7ACB\u7B97\u6CD5";
        algorithmToggle.classList.toggle("active", next);
      }
    });
    const pluginSlot = dom("visual-plugins");
    if (pluginSlot) {
      particlePlugin = installParticlePlugin({
        mount: pluginSlot,
        addMesh: (mesh) => engine2.addMesh(mesh),
        getAnchor: () => controls.target,
        getRadius: () => Math.max(1.6, controls.distance * 0.5)
      });
      hairPlugin = installHairPlugin({
        mount: pluginSlot,
        addMesh: (mesh) => engine2.addMesh(mesh),
        getAnchor: () => controls.target,
        getRadius: () => Math.max(1.2, controls.distance * 0.28)
      });
      roughcastPlugin = installRoughcastPlugin({
        mount: pluginSlot,
        getTargets: () => core.xrayTargets(),
        onRequestExclusive: () => {
          if (xrayEnabled) {
            if (xrayToggle) xrayToggle.checked = false;
            setXrayEnabled(false);
          }
          if (normalEnabled) {
            if (normalToggle) normalToggle.checked = false;
            setNormalEnabled(false);
          }
          if (algorithmMode == null ? void 0 : algorithmMode.isEnabled()) {
            algorithmMode.setEnabled(false);
            if (algorithmToggle) {
              algorithmToggle.textContent = "\u5F00\u542F\u72EC\u7ACB\u7B97\u6CD5";
              algorithmToggle.classList.remove("active");
            }
          }
        }
      });
    }
    const toolbar = dom("view-tools");
    if (toolbar) {
      toolbar.classList.add("show");
      const quadButton = toolbar.querySelector("#view-quad");
      const setActive = (view) => {
        const buttons = Array.from(toolbar.querySelectorAll("button"));
        for (const button of buttons) {
          button.classList.toggle("active", button.dataset.view === view);
        }
      };
      for (const button of Array.from(toolbar.querySelectorAll("button"))) {
        if (button === quadButton) {
          button.addEventListener("click", () => {
            var _a4;
            (_a4 = dom("video-quad")) == null ? void 0 : _a4.click();
          });
          continue;
        }
        button.addEventListener("click", () => {
          const view = button.dataset.view;
          if (!view) return;
          core.releaseFollow();
          controls.setView(view);
          setActive(view);
        });
      }
    }
    {
      const preference = (_b = resolveInitialGPUPreference()) != null ? _b : "default";
      const info = probeGPU(preference);
      const kind = info ? (_c = info.kind) != null ? _c : classifyGPU(info.renderer, info.vendor) : "unknown";
      const current = dom("gpu-current");
      if (current) {
        const label = preference === "high-performance" ? "\u9AD8\u6027\u80FD\u663E\u5361\uFF08\u72EC\u663E\u4F18\u5148\uFF09" : preference === "low-power" ? "\u7701\u7535\u663E\u5361\uFF08\u96C6\u663E\u4F18\u5148\uFF09" : "\u7CFB\u7EDF\u81EA\u52A8";
        if (info) {
          const name = info.unmasked ? info.renderer : `${info.renderer}\uFF08\u6D4F\u89C8\u5668\u672A\u62AB\u9732\u578B\u53F7\uFF09`;
          current.textContent = `\u504F\u597D\uFF1A${label} \xB7 \u5B9E\u9645\uFF1A${gpuKindLabel(kind)} \xB7 ${name}`;
        } else {
          current.textContent = `\u504F\u597D\uFF1A${label} \xB7 \u672A\u80FD\u63A2\u6D4B\u663E\u5361`;
        }
      }
      const fix = dom("gpu-fix");
      if (fix) {
        if (kind === "discrete") {
          fix.hidden = true;
        } else {
          fix.hidden = false;
          fix.textContent = "\u5F53\u524D\u672A\u4F7F\u7528\u72EC\u7ACB\u663E\u5361\u3002Windows \u4E0B\u7F51\u9875\u65E0\u6CD5\u5F3A\u5236\u5207\u5361\uFF0C\u8BF7\u5728\u9879\u76EE\u6839\u76EE\u5F55\u8FD0\u884C ";
          const code = document.createElement("code");
          code.textContent = "npm run gpu:high";
          fix.appendChild(code);
          fix.appendChild(document.createTextNode(
            "\uFF0C\u7136\u540E\u5B8C\u5168\u5173\u95ED\u6D4F\u89C8\u5668\u518D\u6253\u5F00\u3002\u53EF\u7528 npm run gpu:status \u67E5\u8BE2\u72B6\u6001\u3002"
          ));
        }
      }
      (_d = dom("gpu-reconfigure")) == null ? void 0 : _d.addEventListener("click", () => restartGPUOnboarding());
    }
    setupRadialMenu(canvas2.id);
    const globalWindow = window;
    globalWindow.__videoHome = {
      generate: generateScene,
      generateFromImage,
      loadModel: loadExternalModel,
      applyScene,
      editor,
      lens: lensPanel,
      get core() {
        return core;
      }
    };
    setStatus("\u9996\u9875\u529F\u80FD\u5957\u4EF6\u5DF2\u63A5\u5165\u89C6\u9891\u821E\u53F0\uFF1A\u573A\u666F / \u751F\u6210 / \u5BFC\u5165 / \u4F5C\u54C1 / \u7F51\u683C / \u955C\u5934 / \u5149\u5F71 / \u63D2\u4EF6 / \u6D77\u62A5 / \u6750\u8D28 / \u4EE3\u7801 \u5747\u53EF\u76F4\u63A5\u4F7F\u7528");
  }

  // examples/web/src/videoPane.ts
  function need(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`[video pane] \u7F3A\u5C11\u5143\u7D20 #${id}`);
    return node;
  }
  var VIDEO_EXT = /\.(mp4|webm|mov|mkv|m4v|avi|ogv|3gp)$/i;
  function fmtBytes(n) {
    if (n >= 1048576) return `${(n / 1048576).toFixed(2)} MB`;
    if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${n} B`;
  }
  function fmtTime(t) {
    if (!Number.isFinite(t)) return "0.00";
    return t.toFixed(2);
  }
  function setupVideoPane(log2) {
    const pane = need("pane-video");
    const video = need("video-pane-el");
    const drop = need("video-pane-drop");
    const fileInput = need("video-pane-file");
    const info = need("video-pane-info");
    const edit = need("video-pane-edit");
    const playBtn = need("vp-play");
    const seek = need("vp-seek");
    const timeLabel = need("vp-time");
    const inBtn = need("vp-in");
    const outBtn = need("vp-out");
    const trimResetBtn = need("vp-trim-reset");
    const trimLabel = need("vp-trim-label");
    const rateSel = need("vp-rate");
    const volume = need("vp-volume");
    const volumeValue = need("vp-volume-value");
    const loopBox = need("vp-loop");
    const rotateBtn = need("vp-rotate");
    const flipHBtn = need("vp-fliph");
    const flipVBtn = need("vp-flipv");
    const brightness = need("vp-brightness");
    const contrast = need("vp-contrast");
    const saturation = need("vp-saturation");
    const brightnessValue = need("vp-brightness-value");
    const contrastValue = need("vp-contrast-value");
    const saturationValue = need("vp-saturation-value");
    const snapshotBtn = need("vp-snapshot");
    const resetBtn = need("vp-reset");
    let currentFile;
    let objectUrl;
    let trimIn = 0;
    let trimOut = 0;
    let rotation = 0;
    let flipH = false;
    let flipV = false;
    let fpsEstimate = "\u2014";
    let audioLabel = "\u2014";
    let scrubbing2 = false;
    function applyTransform() {
      video.style.transform = `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`;
      rotateBtn.textContent = `\u65CB\u8F6C ${rotation}\xB0`;
    }
    function filterString() {
      return `brightness(${brightness.value}) contrast(${contrast.value}) saturate(${saturation.value})`;
    }
    function applyFilters() {
      video.style.filter = filterString();
      brightnessValue.textContent = Number(brightness.value).toFixed(2);
      contrastValue.textContent = Number(contrast.value).toFixed(2);
      saturationValue.textContent = Number(saturation.value).toFixed(2);
    }
    function updateTrimLabel() {
      trimLabel.textContent = `\u533A\u95F4 ${fmtTime(trimIn)} \u2013 ${fmtTime(trimOut)}s`;
    }
    function bufferedText() {
      return `\u7F13\u51B2 ${video.buffered.length} \u6BB5 / \u53EF\u62D6\u62FD ${video.seekable.length} \u6BB5`;
    }
    function renderInfo() {
      if (!currentFile) return;
      const lines = [
        `\u6587\u4EF6     ${currentFile.name}`,
        `\u7C7B\u578B     ${currentFile.type || "\u672A\u77E5"}`,
        `\u5927\u5C0F     ${fmtBytes(currentFile.size)}\uFF08${currentFile.size.toLocaleString()} \u5B57\u8282\uFF09`,
        `\u4FEE\u6539\u65F6\u95F4 ${new Date(currentFile.lastModified).toLocaleString()}`,
        `\u5206\u8FA8\u7387   ${video.videoWidth}\xD7${video.videoHeight}`,
        `\u65F6\u957F     ${fmtTime(video.duration)}s`,
        `\u5E27\u7387     ${fpsEstimate}`,
        `\u97F3\u9891     ${audioLabel}`,
        bufferedText()
      ];
      info.textContent = lines.join("\n");
    }
    function syncTimeLabel() {
      timeLabel.textContent = `${fmtTime(video.currentTime)} / ${fmtTime(video.duration)}s`;
      trimLabel.textContent = `\u533A\u95F4 ${fmtTime(trimIn)} \u2013 ${fmtTime(trimOut)}s`;
    }
    function syncSeek() {
      if (scrubbing2 || !Number.isFinite(video.duration) || video.duration <= 0) return;
      seek.value = String(video.currentTime / video.duration * 100);
    }
    function enforceTrim() {
      if (trimOut <= 0 || video.currentTime < trimOut) return;
      if (loopBox.checked && trimIn < trimOut) video.currentTime = trimIn;
      else {
        video.pause();
        video.currentTime = Math.max(trimIn, trimOut - 0.05);
      }
    }
    function probeAudio() {
      const v = video;
      if (typeof v.mozHasAudio === "boolean") audioLabel = v.mozHasAudio ? "\u6709\u97F3\u8F68" : "\u65E0\u97F3\u8F68";
      else if (typeof v.webkitAudioDecodedByteCount === "number") {
        audioLabel = v.webkitAudioDecodedByteCount > 0 ? "\u6709\u97F3\u8F68" : "\u65E0\u97F3\u8F68";
      } else if (v.audioTracks) {
        audioLabel = v.audioTracks.length > 0 ? `\u6709\u97F3\u8F68\uFF08${v.audioTracks.length}\uFF09` : "\u65E0\u97F3\u8F68";
      } else audioLabel = "\u672A\u77E5";
      renderInfo();
    }
    function estimateFps() {
      const rv = video.requestVideoFrameCallback;
      if (!rv) {
        fpsEstimate = "\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u4F30\u8BA1";
        renderInfo();
        probeAudio();
        return;
      }
      let count2 = 0;
      const startedAt = performance.now();
      let handle = 0;
      let done2 = false;
      const finish = () => {
        var _a3;
        if (done2) return;
        done2 = true;
        (_a3 = video.cancelVideoFrameCallback) == null ? void 0 : _a3.call(video, handle);
        video.pause();
        video.muted = false;
        video.currentTime = 0;
        const secs = (performance.now() - startedAt) / 1e3;
        fpsEstimate = secs > 0 && count2 > 1 ? `\u2248 ${Math.round(count2 / secs)} fps` : "\u2014";
        renderInfo();
        probeAudio();
      };
      const tick = () => {
        count2 += 1;
        if (performance.now() - startedAt < 700) handle = rv.call(video, tick);
        else finish();
      };
      video.muted = true;
      handle = rv.call(video, tick);
      void video.play().catch(() => {
        fpsEstimate = "\u2014";
        finish();
      });
    }
    function resetEditDefaults() {
      trimIn = 0;
      trimOut = Number.isFinite(video.duration) ? video.duration : 0;
      rotation = 0;
      flipH = false;
      flipV = false;
      rateSel.value = "1";
      video.playbackRate = 1;
      volume.value = "1";
      video.volume = 1;
      volumeValue.textContent = "1.00";
      loopBox.checked = false;
      video.loop = false;
      brightness.value = "1";
      contrast.value = "1";
      saturation.value = "1";
      seek.value = "0";
      applyTransform();
      applyFilters();
      updateTrimLabel();
      syncTimeLabel();
    }
    function loadFile(file) {
      if (!file.type.startsWith("video/") && !VIDEO_EXT.test(file.name)) {
        log2 == null ? void 0 : log2(`\u4E0D\u662F\u89C6\u9891\u6587\u4EF6\uFF1A${file.name}`, "warn");
        return;
      }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(file);
      currentFile = file;
      fpsEstimate = "\u4F30\u8BA1\u4E2D\u2026";
      audioLabel = "\u68C0\u6D4B\u4E2D\u2026";
      drop.hidden = true;
      video.hidden = false;
      info.hidden = false;
      edit.hidden = false;
      info.textContent = "\u8BFB\u53D6\u5143\u6570\u636E\u2026";
      video.src = objectUrl;
      video.load();
      log2 == null ? void 0 : log2(`\u5DF2\u8F7D\u5165\u89C6\u9891\uFF1A${file.name}\uFF08${fmtBytes(file.size)}\uFF09`);
    }
    for (const target of [pane, drop]) {
      target.addEventListener("dragover", (event) => {
        event.preventDefault();
        drop.classList.add("dragover");
      });
      target.addEventListener("dragleave", () => drop.classList.remove("dragover"));
    }
    pane.addEventListener("drop", (event) => {
      var _a3, _b;
      event.preventDefault();
      drop.classList.remove("dragover");
      const file = (_b = (_a3 = event.dataTransfer) == null ? void 0 : _a3.files) == null ? void 0 : _b[0];
      if (file) loadFile(file);
      else log2 == null ? void 0 : log2("\u62D6\u5165\u7684\u5185\u5BB9\u4E0D\u662F\u6587\u4EF6", "warn");
    });
    const browse = () => fileInput.click();
    drop.addEventListener("click", browse);
    need("video-pane-browse").addEventListener("click", (e) => {
      e.stopPropagation();
      browse();
    });
    fileInput.addEventListener("change", () => {
      var _a3;
      const file = (_a3 = fileInput.files) == null ? void 0 : _a3[0];
      if (file) loadFile(file);
      fileInput.value = "";
    });
    video.addEventListener("loadedmetadata", () => {
      trimOut = video.duration;
      resetEditDefaults();
      renderInfo();
      estimateFps();
      log2 == null ? void 0 : log2(`\u5143\u6570\u636E\u5C31\u7EEA\uFF1A${video.videoWidth}\xD7${video.videoHeight}\uFF0C${fmtTime(video.duration)}s`);
    });
    video.addEventListener("timeupdate", () => {
      syncSeek();
      syncTimeLabel();
      enforceTrim();
    });
    video.addEventListener("play", () => {
      playBtn.textContent = "\u6682\u505C";
    });
    video.addEventListener("pause", () => {
      playBtn.textContent = "\u64AD\u653E";
    });
    video.addEventListener("ended", () => {
      playBtn.textContent = "\u64AD\u653E";
    });
    video.addEventListener("progress", renderInfo);
    playBtn.addEventListener("click", () => {
      if (video.paused) void video.play().catch((err) => log2 == null ? void 0 : log2(`\u64AD\u653E\u5931\u8D25\uFF1A${String(err)}`, "error"));
      else video.pause();
    });
    seek.addEventListener("pointerdown", () => {
      scrubbing2 = true;
    });
    seek.addEventListener("pointerup", () => {
      scrubbing2 = false;
    });
    seek.addEventListener("input", () => {
      if (video.duration > 0) video.currentTime = Number(seek.value) / 100 * video.duration;
      syncTimeLabel();
    });
    inBtn.addEventListener("click", () => {
      trimIn = Math.min(Math.max(0, video.currentTime), trimOut > 0 ? trimOut - 0.05 : video.currentTime);
      updateTrimLabel();
      log2 == null ? void 0 : log2(`\u5165\u70B9 ${fmtTime(trimIn)}s`);
    });
    outBtn.addEventListener("click", () => {
      const dur = Number.isFinite(video.duration) ? video.duration : video.currentTime;
      trimOut = Math.min(Math.max(video.currentTime, trimIn + 0.05), dur);
      updateTrimLabel();
      log2 == null ? void 0 : log2(`\u51FA\u70B9 ${fmtTime(trimOut)}s`);
    });
    trimResetBtn.addEventListener("click", () => {
      trimIn = 0;
      trimOut = Number.isFinite(video.duration) ? video.duration : 0;
      updateTrimLabel();
    });
    rateSel.addEventListener("change", () => {
      video.playbackRate = Number(rateSel.value);
    });
    volume.addEventListener("input", () => {
      video.volume = Number(volume.value);
      volumeValue.textContent = Number(volume.value).toFixed(2);
    });
    loopBox.addEventListener("change", () => {
      video.loop = loopBox.checked;
    });
    rotateBtn.addEventListener("click", () => {
      rotation = (rotation + 90) % 360;
      applyTransform();
    });
    flipHBtn.addEventListener("click", () => {
      flipH = !flipH;
      applyTransform();
    });
    flipVBtn.addEventListener("click", () => {
      flipV = !flipV;
      applyTransform();
    });
    for (const slider of [brightness, contrast, saturation]) {
      slider.addEventListener("input", applyFilters);
    }
    snapshotBtn.addEventListener("click", () => {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) {
        log2 == null ? void 0 : log2("\u5C1A\u672A\u8F7D\u5165\u53EF\u622A\u53D6\u7684\u89C6\u9891\u5E27", "warn");
        return;
      }
      const swap = rotation % 180 !== 0;
      const canvas2 = document.createElement("canvas");
      canvas2.width = swap ? h : w;
      canvas2.height = swap ? w : h;
      const g = canvas2.getContext("2d");
      if (!g) return;
      g.filter = filterString();
      g.translate(canvas2.width / 2, canvas2.height / 2);
      g.rotate(rotation * Math.PI / 180);
      g.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      g.drawImage(video, -w / 2, -h / 2, w, h);
      canvas2.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `frame-${fmtTime(video.currentTime)}s.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5e3);
        log2 == null ? void 0 : log2(`\u5DF2\u622A\u53D6\u5F53\u524D\u5E27 \u2192 ${a.download}\uFF08${fmtBytes(blob.size)}\uFF09`);
      }, "image/png");
    });
    resetBtn.addEventListener("click", resetEditDefaults);
    applyTransform();
    applyFilters();
  }

  // packages/neural3d/src/tensor/Tensor.ts
  var _nextId = 1;
  function prod(shape) {
    let n = 1;
    for (const d of shape) {
      if (!Number.isInteger(d) || d < 0) throw new Error(`\u975E\u6CD5\u7EF4\u5EA6 ${d}`);
      n *= d;
    }
    return n;
  }
  var Tensor = class _Tensor {
    constructor(data, shape, opts = {}) {
      this.grad = null;
      this._backward = null;
      this._parents = [];
      this._visited = false;
      var _a3;
      const n = prod(shape);
      const arr = data instanceof Float64Array ? data : Float64Array.from(data);
      if (arr.length !== n) {
        throw new Error(`Tensor \u6570\u636E\u957F\u5EA6 ${arr.length} \u4E0E shape [${shape}] \u671F\u671B ${n} \u4E0D\u4E00\u81F4`);
      }
      this.id = _nextId++;
      this.data = arr;
      this.shape = shape.slice();
      this.requiresGrad = (_a3 = opts.requiresGrad) != null ? _a3 : false;
      this.name = opts.name;
    }
    get size() {
      return this.data.length;
    }
    get ndim() {
      return this.shape.length;
    }
    get isScalar() {
      return this.shape.length === 0;
    }
    value(index = []) {
      if (index.length !== this.shape.length) {
        throw new Error(`\u7D22\u5F15\u7EF4\u5EA6 ${index.length} \u4E0E\u5F20\u91CF\u7EF4\u5EA6 ${this.shape.length} \u4E0D\u7B26`);
      }
      let off = 0;
      for (let i = 0; i < index.length; i++) {
        if (index[i] < 0 || index[i] >= this.shape[i]) throw new Error(`\u7D22\u5F15\u8D8A\u754C\uFF1A${index[i]} \u8D85\u51FA ${this.shape[i]}`);
        off = off * this.shape[i] + index[i];
      }
      return this.data[off];
    }
    assign(indices, values) {
      if (indices.length !== values.length) throw new Error("assign indices/values \u957F\u5EA6\u4E0D\u4E00\u81F4");
      for (let k = 0; k < indices.length; k++) this.data[indices[k]] = values[k];
    }
    zeroGrad() {
      if (this.grad) this.grad.fill(0);
      else this.grad = new Float64Array(this.size);
    }
    detach() {
      return new _Tensor(this.data, this.shape, { requiresGrad: false, name: this.name ? `${this.name}#detached` : void 0 });
    }
    clone() {
      return new _Tensor(Float64Array.from(this.data), this.shape, { requiresGrad: this.requiresGrad, name: this.name });
    }
    toString() {
      const vals = Array.from(this.data.slice(0, 12)).map((v) => Number(v.toFixed(4)));
      const tail = this.size > 12 ? ", \u2026" : "";
      return `Tensor([${this.shape.join(",")}]) [${vals.join(", ")}${tail}]`;
    }
    backward(upstream) {
      if (!this.requiresGrad) throw new Error("backward() \u53EA\u80FD\u5BF9 requiresGrad=true \u7684\u5F20\u91CF\u8C03\u7528");
      let seed;
      if (upstream instanceof _Tensor) {
        if (!sameShapeLoose(upstream.shape, this.shape)) throw new Error(`\u4E0A\u6E38\u68AF\u5EA6\u5F62\u72B6 [${upstream.shape}] \u4E0E [${this.shape}] \u4E0D\u7B26`);
        seed = Float64Array.from(upstream.data);
      } else if (upstream) {
        if (upstream.length !== this.size) throw new Error(`\u4E0A\u6E38\u68AF\u5EA6\u957F\u5EA6 ${upstream.length} \u4E0E ${this.size} \u4E0D\u7B26`);
        seed = Float64Array.from(upstream);
      } else {
        seed = new Float64Array(this.size).fill(1);
      }
      if (!this.grad) this.grad = new Float64Array(this.size);
      for (let i = 0; i < this.size; i++) this.grad[i] += seed[i];
      const order = [];
      const stack = [{ t: this, expanded: false }];
      while (stack.length) {
        const top = stack[stack.length - 1];
        if (!top.expanded) {
          top.expanded = true;
          if (top.t._visited) {
            stack.pop();
            continue;
          }
          top.t._visited = true;
          for (const p of top.t._parents) {
            if (p.requiresGrad) stack.push({ t: p, expanded: false });
          }
        } else {
          order.push(top.t);
          stack.pop();
        }
      }
      order.reverse();
      for (const t of order) {
        if (t._backward) t._backward();
      }
      for (const t of order) t._visited = false;
      this._visited = false;
    }
  };
  function sameShapeLoose(a, b) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }
  function tensor(data, shape, opts) {
    return new Tensor(data, shape, opts);
  }
  function zeros(shape, opts) {
    return new Tensor(new Float64Array(prod(shape)), shape, opts);
  }
  function uniform(shape, rng2, scale = 1, opts) {
    const t = zeros(shape, opts);
    for (let i = 0; i < t.size; i++) t.data[i] = (rng2() * 2 - 1) * scale;
    return t;
  }

  // packages/neural3d/src/tensor/ops.ts
  function prod2(shape) {
    let n = 1;
    for (const d of shape) n *= d;
    return n;
  }
  function needGrad(...ts) {
    return ts.some((t) => t.requiresGrad);
  }
  function ensureGrad(t) {
    if (!t.grad) t.grad = new Float64Array(t.size);
    return t.grad;
  }
  function offsets(shape, full) {
    const n = prod2(full);
    const pad = full.length - shape.length;
    const out = new Array(n);
    const fullIdx = new Array(full.length);
    for (let f = 0; f < n; f++) {
      let rem = f;
      for (let i = full.length - 1; i >= 0; i--) {
        fullIdx[i] = rem % full[i];
        rem = Math.floor(rem / full[i]);
      }
      let off = 0;
      for (let i = 0; i < full.length; i++) {
        const si = i - pad;
        const dim = si < 0 ? 1 : shape[si];
        const iv = si < 0 ? 0 : fullIdx[i];
        off = off * full[i] + (dim === 1 ? 0 : iv);
      }
      out[f] = off;
    }
    return out;
  }
  function broadcastShape(a, b) {
    var _a3, _b;
    const n = Math.max(a.length, b.length);
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const av = (_a3 = a[a.length - n + i]) != null ? _a3 : 1;
      const bv = (_b = b[b.length - n + i]) != null ? _b : 1;
      if (av === bv) out[i] = av;
      else if (av === 1) out[i] = bv;
      else if (bv === 1) out[i] = av;
      else return null;
    }
    return out;
  }
  function binary(a, b, kind) {
    if (!(a instanceof Tensor) || !(b instanceof Tensor)) throw new Error(`${kind} \u53C2\u6570\u5FC5\u987B\u662F Tensor`);
    const full = broadcastShape(a.shape, b.shape);
    if (!full) throw new Error(`${kind} \u5F62\u72B6\u4E0D\u53EF\u5E7F\u64AD\uFF1A[${a.shape}] vs [${b.shape}]`);
    const data = new Float64Array(prod2(full));
    const oa = offsets(a.shape, full);
    const ob = offsets(b.shape, full);
    for (let i = 0; i < data.length; i++) {
      const av = a.data[oa[i]];
      const bv = b.data[ob[i]];
      switch (kind) {
        case "add":
          data[i] = av + bv;
          break;
        case "sub":
          data[i] = av - bv;
          break;
        case "mul":
          data[i] = av * bv;
          break;
        case "div":
          if (bv === 0) throw new Error(`${kind} \u9664\u96F6`);
          data[i] = av / bv;
          break;
      }
    }
    const out = tensor(data, full, { requiresGrad: needGrad(a, b), name: `${kind}` });
    if (out.requiresGrad) {
      out._parents = [a, b];
      out._backward = () => {
        const g = out.grad;
        if (a.requiresGrad) {
          const ga = ensureGrad(a);
          for (let i = 0; i < g.length; i++) {
            const bv = b.data[ob[i]];
            let local = 1;
            if (kind === "mul") local = bv;
            else if (kind === "div") local = 1 / bv;
            else if (kind === "sub") local = 1;
            ga[oa[i]] += g[i] * local;
          }
        }
        if (b.requiresGrad) {
          const gb = ensureGrad(b);
          for (let i = 0; i < g.length; i++) {
            const av = a.data[oa[i]];
            const bv = b.data[ob[i]];
            let local = 1;
            if (kind === "add") local = 1;
            else if (kind === "sub") local = -1;
            else if (kind === "mul") local = av;
            else if (kind === "div") local = -av / (bv * bv);
            gb[ob[i]] += g[i] * local;
          }
        }
      };
    }
    return out;
  }
  function add(a, b) {
    return binary(a, typeof b === "number" ? tensor([b], []) : b, "add");
  }
  function unary(a, fwd, bwd, name) {
    const data = new Float64Array(a.size);
    for (let i = 0; i < a.size; i++) data[i] = fwd(a.data[i]);
    const out = tensor(data, a.shape, { requiresGrad: a.requiresGrad, name });
    if (out.requiresGrad) {
      out._parents = [a];
      out._backward = () => {
        const g = out.grad;
        const ga = ensureGrad(a);
        for (let i = 0; i < a.size; i++) ga[i] += g[i] * bwd(a.data[i], data[i]);
      };
    }
    return out;
  }
  function relu(a) {
    return unary(a, (x) => Math.max(0, x), (x) => x > 0 ? 1 : 0, "relu");
  }
  function reshape(a, shape) {
    const n = prod2(shape);
    if (n !== a.size) throw new Error(`reshape [${a.shape}] -> [${shape}] \u5143\u7D20\u6570\u4E0D\u4E00\u81F4 ${a.size} vs ${n}`);
    const out = tensor(a.data, shape, { requiresGrad: a.requiresGrad, name: "reshape" });
    out._parents = a.requiresGrad ? [a] : [];
    if (out.requiresGrad) out._backward = () => {
      const g = out.grad;
      const ga = ensureGrad(a);
      for (let i = 0; i < g.length; i++) ga[i] += g[i];
    };
    return out;
  }
  function transpose2d(a) {
    if (a.ndim !== 2) throw new Error("transpose2d \u9700\u8981 2 \u7EF4\u5F20\u91CF");
    const [r, c] = a.shape;
    const data = new Float64Array(a.size);
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) data[j * r + i] = a.data[i * c + j];
    const out = tensor(data, [c, r], { requiresGrad: a.requiresGrad, name: "transpose" });
    if (out.requiresGrad) {
      out._parents = [a];
      out._backward = () => {
        const g = out.grad;
        const ga = ensureGrad(a);
        for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) ga[i * c + j] += g[j * r + i];
      };
    }
    return out;
  }
  function matmul(a, b) {
    if (a.ndim !== 2 || b.ndim !== 2) throw new Error("matmul \u4EC5\u652F\u6301 2 \u7EF4\u5F20\u91CF");
    const [m, k] = a.shape;
    const [k2, n] = b.shape;
    if (k !== k2) throw new Error(`matmul \u5F62\u72B6\u4E0D\u5339\u914D [${a.shape}] x [${b.shape}]`);
    const data = new Float64Array(m * n);
    for (let i = 0; i < m; i++) {
      for (let t = 0; t < k; t++) {
        const av = a.data[i * k + t];
        if (av === 0) continue;
        for (let j = 0; j < n; j++) data[i * n + j] += av * b.data[t * n + j];
      }
    }
    const out = tensor(data, [m, n], { requiresGrad: needGrad(a, b), name: "matmul" });
    if (out.requiresGrad) {
      out._parents = [a, b];
      out._backward = () => {
        const g = out.grad;
        if (a.requiresGrad) {
          const ga = ensureGrad(a);
          for (let i = 0; i < m; i++) for (let t = 0; t < k; t++) {
            let s = 0;
            for (let j = 0; j < n; j++) s += g[i * n + j] * b.data[t * n + j];
            ga[i * k + t] += s;
          }
        }
        if (b.requiresGrad) {
          const gb = ensureGrad(b);
          for (let t = 0; t < k; t++) for (let j = 0; j < n; j++) {
            let s = 0;
            for (let i = 0; i < m; i++) s += a.data[i * k + t] * g[i * n + j];
            gb[t * n + j] += s;
          }
        }
      };
    }
    return out;
  }
  function embedding(indices, table) {
    if (indices.ndim !== 1 && indices.ndim !== 2 || table.ndim !== 2) {
      throw new Error("embedding \u9700\u8981 indices[1D|2D] \u4E0E table[2D]");
    }
    const dim = table.shape[1];
    const outShape = [...indices.shape, dim];
    const data = new Float64Array(indices.size * dim);
    for (let i = 0; i < indices.size; i++) {
      const idx = Math.round(indices.data[i]);
      if (idx < 0 || idx >= table.shape[0]) throw new Error(`embedding \u7D22\u5F15\u8D8A\u754C ${idx}`);
      for (let d = 0; d < dim; d++) data[i * dim + d] = table.data[idx * dim + d];
    }
    const out = tensor(data, outShape, { requiresGrad: table.requiresGrad, name: "embedding" });
    if (out.requiresGrad) {
      out._parents = [table];
      out._backward = () => {
        const g = out.grad;
        const gt = ensureGrad(table);
        for (let i = 0; i < indices.size; i++) {
          const idx = Math.round(indices.data[i]);
          for (let d = 0; d < dim; d++) gt[idx * dim + d] += g[i * dim + d];
        }
      };
    }
    return out;
  }
  function concat(list, axis = 0) {
    if (list.length < 2) throw new Error("concat \u81F3\u5C11\u9700\u8981 2 \u4E2A\u5F20\u91CF");
    if (axis < 0) axis += list[0].ndim;
    const ndim = list[0].ndim;
    const outShape = list[0].shape.slice();
    outShape[axis] = 0;
    for (const t of list) {
      if (t.ndim !== ndim) throw new Error("concat \u7EF4\u5EA6\u4E0D\u4E00\u81F4");
      for (let i = 0; i < ndim; i++) if (i !== axis && t.shape[i] !== list[0].shape[i]) throw new Error("concat \u975E\u62FC\u63A5\u8F74\u5F62\u72B6\u4E0D\u4E00\u81F4");
      outShape[axis] += t.shape[axis];
    }
    const out = zeros(outShape, { requiresGrad: list.some((t) => t.requiresGrad), name: "concat" });
    let offset = 0;
    const slices = [];
    for (const t of list) {
      const before = prod2(t.shape.slice(0, axis));
      const chunk2 = prod2(t.shape.slice(axis));
      for (let b = 0; b < before; b++) {
        for (let c = 0; c < chunk2; c++) {
          const oi = (b * outShape[axis] + offset + Math.floor(c / prod2(t.shape.slice(axis + 1)))) * prod2(outShape.slice(axis + 1)) + c % prod2(t.shape.slice(axis + 1));
          out.data[oi] = t.data[b * chunk2 + c];
        }
      }
      slices.push(offset);
      offset += t.shape[axis];
    }
    if (out.requiresGrad) {
      out._parents = list.filter((t) => t.requiresGrad);
      out._backward = () => {
        const g = out.grad;
        let off2 = 0;
        for (const t of list) {
          if (t.requiresGrad) {
            const gt = ensureGrad(t);
            const before = prod2(t.shape.slice(0, axis));
            const chunk2 = prod2(t.shape.slice(axis));
            const inner = prod2(t.shape.slice(axis + 1));
            for (let b = 0; b < before; b++) for (let c = 0; c < chunk2; c++) {
              const oi = (b * outShape[axis] + off2 + Math.floor(c / inner)) * prod2(outShape.slice(axis + 1)) + c % inner;
              gt[b * chunk2 + c] += g[oi];
            }
          }
          off2 += t.shape[axis];
        }
      };
    }
    return out;
  }
  function conv2d(x, w, bias, stride = 1, pad = 0) {
    const [ic, h, width] = x.shape;
    const [oc, icw, kh, kw] = w.shape;
    if (ic !== icw) throw new Error(`conv2d \u8F93\u5165\u901A\u9053 ${ic} \u4E0E\u6743\u91CD\u901A\u9053 ${icw} \u4E0D\u7B26`);
    const oh = Math.floor((h + 2 * pad - kh) / stride) + 1;
    const ow = Math.floor((width + 2 * pad - kw) / stride) + 1;
    if (oh <= 0 || ow <= 0) throw new Error("conv2d \u8F93\u51FA\u5C3A\u5BF8\u975E\u6CD5");
    const data = new Float64Array(oc * oh * ow);
    for (let o = 0; o < oc; o++) {
      for (let y = 0; y < oh; y++) {
        for (let xx = 0; xx < ow; xx++) {
          let s = bias ? bias.data[o] : 0;
          for (let c = 0; c < ic; c++) {
            for (let ky = 0; ky < kh; ky++) {
              for (let kx = 0; kx < kw; kx++) {
                const iy = y * stride + ky - pad;
                const ix = xx * stride + kx - pad;
                if (iy < 0 || iy >= h || ix < 0 || ix >= width) continue;
                s += x.data[c * h * width + iy * width + ix] * w.data[o * ic * kh * kw + c * kh * kw + ky * kw + kx];
              }
            }
          }
          data[o * oh * ow + y * ow + xx] = s;
        }
      }
    }
    const parents = [x, w, ...bias ? [bias] : []].filter((t) => t.requiresGrad);
    const out = tensor(data, [oc, oh, ow], { requiresGrad: parents.length > 0, name: "conv2d" });
    if (out.requiresGrad) {
      out._parents = parents;
      out._backward = () => {
        const g = out.grad;
        const gx = x.requiresGrad ? ensureGrad(x) : null;
        const gw = w.requiresGrad ? ensureGrad(w) : null;
        const gb = bias && bias.requiresGrad ? ensureGrad(bias) : null;
        for (let o = 0; o < oc; o++) {
          for (let y = 0; y < oh; y++) {
            for (let xx = 0; xx < ow; xx++) {
              const grad = g[o * oh * ow + y * ow + xx];
              if (gb) gb[o] += grad;
              for (let c = 0; c < ic; c++) {
                for (let ky = 0; ky < kh; ky++) {
                  for (let kx = 0; kx < kw; kx++) {
                    const iy = y * stride + ky - pad;
                    const ix = xx * stride + kx - pad;
                    if (iy < 0 || iy >= h || ix < 0 || ix >= width) continue;
                    const wi = o * ic * kh * kw + c * kh * kw + ky * kw + kx;
                    if (gw) gw[wi] += grad * x.data[c * h * width + iy * width + ix];
                    if (gx) gx[c * h * width + iy * width + ix] += grad * w.data[wi];
                  }
                }
              }
            }
          }
        }
      };
    }
    return out;
  }
  function maxpool2d(x, k = 2, stride = 2) {
    const [c, h, w] = x.shape;
    const oh = Math.floor((h - k) / stride) + 1;
    const ow = Math.floor((w - k) / stride) + 1;
    if (oh <= 0 || ow <= 0) throw new Error("maxpool2d \u8F93\u51FA\u5C3A\u5BF8\u975E\u6CD5");
    const data = new Float64Array(c * oh * ow);
    const argmax = new Int32Array(c * oh * ow);
    for (let ch = 0; ch < c; ch++) for (let y = 0; y < oh; y++) for (let xx = 0; xx < ow; xx++) {
      let best = -Infinity, bi = 0;
      for (let ky = 0; ky < k; ky++) for (let kx = 0; kx < k; kx++) {
        const iy = y * stride + ky, ix = xx * stride + kx;
        const v = x.data[ch * h * w + iy * w + ix];
        if (v > best) {
          best = v;
          bi = iy * w + ix;
        }
      }
      const oi = ch * oh * ow + y * ow + xx;
      data[oi] = best;
      argmax[oi] = bi;
    }
    const out = tensor(data, [c, oh, ow], { requiresGrad: x.requiresGrad, name: "maxpool2d" });
    if (out.requiresGrad) {
      out._parents = [x];
      out._backward = () => {
        const g = out.grad;
        const gx = ensureGrad(x);
        for (let ch = 0; ch < c; ch++) for (let y = 0; y < oh; y++) for (let xx = 0; xx < ow; xx++) {
          const oi = ch * oh * ow + y * ow + xx;
          gx[ch * h * w + argmax[oi]] += g[oi];
        }
      };
    }
    return out;
  }

  // packages/neural3d/src/nn/Module.ts
  var _rngState = 49734321;
  function rng() {
    _rngState ^= _rngState << 13;
    _rngState ^= _rngState >>> 17;
    _rngState ^= _rngState << 5;
    return (_rngState >>> 0) % 1e6 / 1e6;
  }
  function seedRng(seed) {
    _rngState = seed | 0 || 49734321;
  }
  var Module = class {
    constructor() {
      this._params = /* @__PURE__ */ new Map();
      this._children = /* @__PURE__ */ new Map();
      this.training = true;
      this._prefix = "";
    }
    register(name, p) {
      this._params.set(name, p);
      return p;
    }
    add(name, m) {
      this._children.set(name, m);
      return m;
    }
    forward(_x) {
      throw new Error(`${this.constructor.name} \u672A\u5B9E\u73B0 forward`);
    }
    __call__(x) {
      return this.forward(x);
    }
    parameters() {
      const out = [];
      for (const [name, p] of this._params) out.push({ name: this._prefix + name, param: p });
      for (const [name, child] of this._children) {
        child._prefix = this._prefix + name + ".";
        out.push(...child.parameters());
      }
      return out;
    }
    stateDict() {
      const out = {};
      for (const { name, param } of this.parameters()) {
        out[name] = { shape: param.shape.slice(), data: Array.from(param.data) };
      }
      return out;
    }
    loadStateDict(dict) {
      var _a3;
      const params = new Map(this.parameters().map((p) => [p.name, p.param]));
      for (const [name, entry] of Object.entries(dict)) {
        const p = params.get(name);
        if (!p) throw new Error(`\u6743\u91CD\u5305\u542B\u672A\u77E5\u53C2\u6570 ${name}`);
        if (!Array.isArray(entry.data) || entry.data.length !== p.size) {
          throw new Error(`\u6743\u91CD ${name} \u957F\u5EA6 ${(_a3 = entry.data) == null ? void 0 : _a3.length} \u4E0E\u53C2\u6570 ${p.size} \u4E0D\u7B26`);
        }
        for (let i = 0; i < p.size; i++) p.data[i] = entry.data[i];
      }
    }
    zeroGrad() {
      for (const { param } of this.parameters()) param.zeroGrad();
    }
    train() {
      this.training = true;
      for (const m of this._children.values()) m.train();
    }
    eval() {
      this.training = false;
      for (const m of this._children.values()) m.eval();
    }
  };
  function xavier(shape) {
    const fanIn = shape.length >= 2 ? shape[1] : shape[0];
    const fanOut = shape.length >= 2 ? shape[0] : shape[0];
    return uniform(shape, rng, Math.sqrt(6 / (fanIn + fanOut)), { requiresGrad: true });
  }
  function he(shape) {
    const fanIn = shape.length >= 2 ? shape[1] : shape[0];
    return uniform(shape, rng, Math.sqrt(2 / fanIn), { requiresGrad: true });
  }
  function paramZeros(shape) {
    return zeros(shape, { requiresGrad: true });
  }

  // packages/neural3d/src/nn/layers.ts
  var Linear = class extends Module {
    constructor(inFeatures, outFeatures, useBias = true) {
      super();
      this.inFeatures = inFeatures;
      this.outFeatures = outFeatures;
      this.W = this.register("W", xavier([outFeatures, inFeatures]));
      this.b = this.register("b", useBias ? paramZeros([outFeatures]) : zeros([outFeatures]));
      if (!useBias) this.b.requiresGrad = false;
    }
    forward(x) {
      const y = matmul(x, transpose2d(this.W));
      return add(y, reshape(this.b, [1, this.outFeatures]));
    }
  };
  var Embedding = class extends Module {
    constructor(numEmbeddings, embeddingDim) {
      super();
      this.numEmbeddings = numEmbeddings;
      this.embeddingDim = embeddingDim;
      this.weight = this.register("weight", zeros([numEmbeddings, embeddingDim], { requiresGrad: true }));
      for (let i = 0; i < this.weight.size; i++) this.weight.data[i] = (rng() * 2 - 1) * 0.1;
    }
    forward(x) {
      return embedding(x, this.weight);
    }
  };
  var ReLU = class extends Module {
    forward(x) {
      return relu(x);
    }
  };
  var Conv2D = class extends Module {
    constructor(inChannels, outChannels, kernel, stride = 1, pad = 0, useBias = true) {
      super();
      this.outChannels = outChannels;
      this.stride = stride;
      this.pad = pad;
      this.W = this.register("W", he([outChannels, inChannels, kernel, kernel]));
      this.b = this.register("b", useBias ? paramZeros([outChannels]) : zeros([outChannels]));
      if (!useBias) this.b.requiresGrad = false;
    }
    forward(x) {
      if (x.ndim !== 4) throw new Error("Conv2D \u8F93\u5165\u5FC5\u987B\u662F [B,C,H,W]");
      const [b, , h, w] = x.shape;
      const kh = this.W.shape[2], kw = this.W.shape[3];
      const oh = Math.floor((h + 2 * this.pad - kh) / this.stride) + 1;
      const ow = Math.floor((w + 2 * this.pad - kw) / this.stride) + 1;
      const inputs = [];
      const sampleSize = x.shape[1] * h * w;
      for (let i = 0; i < b; i++) {
        const xi = tensor(x.data.slice(i * sampleSize, (i + 1) * sampleSize), [x.shape[1], h, w], { requiresGrad: x.requiresGrad });
        if (x.requiresGrad) {
          xi._parents = [x];
          const off = i * sampleSize;
          xi._backward = () => {
            if (!xi.grad) return;
            if (!x.grad) x.grad = new Float64Array(x.size);
            const pg = x.grad;
            for (let k = 0; k < xi.grad.length; k++) pg[off + k] += xi.grad[k];
          };
        }
        inputs.push(xi);
      }
      const outs = [];
      for (const xi of inputs) {
        let o = conv2d(xi, this.W, this.b.requiresGrad ? this.b : void 0, this.stride, this.pad);
        outs.push(reshape(o, [1, this.outChannels * oh * ow]));
      }
      let y = outs[0];
      for (let i = 1; i < outs.length; i++) y = concat([y, outs[i]], 0);
      return reshape(y, [b, this.outChannels, oh, ow]);
    }
  };
  var MaxPool2D = class extends Module {
    constructor(k = 2, stride = 2) {
      super();
      this.k = k;
      this.stride = stride;
    }
    forward(x) {
      if (x.ndim !== 4) throw new Error("MaxPool2D \u8F93\u5165\u5FC5\u987B\u662F [B,C,H,W]");
      const [b, c, h, w] = x.shape;
      const oh = Math.floor((h - this.k) / this.stride) + 1;
      const ow = Math.floor((w - this.k) / this.stride) + 1;
      const outs = [];
      for (let i = 0; i < b; i++) {
        const xi = tensor(x.data.slice(i * c * h * w, (i + 1) * c * h * w), [c, h, w], { requiresGrad: x.requiresGrad });
        if (x.requiresGrad) {
          xi._parents = [x];
          const off = i * c * h * w;
          xi._backward = () => {
            if (!xi.grad) return;
            if (!x.grad) x.grad = new Float64Array(x.size);
            const pg = x.grad;
            for (let k = 0; k < xi.grad.length; k++) pg[off + k] += xi.grad[k];
          };
        }
        const o = maxpool2d(xi, this.k, this.stride);
        outs.push(reshape(o, [1, c * oh * ow]));
      }
      let y = outs[0];
      for (let i = 1; i < outs.length; i++) y = concat([y, outs[i]], 0);
      return reshape(y, [b, c, oh, ow]);
    }
  };

  // packages/neural3d/src/data/text.ts
  var VOCAB = [
    "<pad>",
    "<unk>",
    "sphere",
    "ball",
    "\u7403",
    "\u7403\u4F53",
    "\u5706\u7403",
    "box",
    "cube",
    "\u7ACB\u65B9\u4F53",
    "\u65B9\u5757",
    "\u76D2\u5B50",
    "icosphere",
    "\u4E8C\u5341\u9762\u4F53",
    "capsule",
    "\u80F6\u56CA",
    "cylinder",
    "\u5706\u67F1",
    "\u5706\u67F1\u4F53",
    "cone",
    "\u5706\u9525",
    "pyramid",
    "\u91D1\u5B57\u5854",
    "wedge",
    "\u6954\u5F62",
    "torus",
    "ring",
    "\u5706\u73AF",
    "\u73AF",
    "ribbon",
    "\u5E26",
    "\u98D8\u5E26",
    "red",
    "\u7EA2",
    "\u7EA2\u8272",
    "\u8D64",
    "blue",
    "\u84DD",
    "\u84DD\u8272",
    "green",
    "\u7EFF",
    "\u7EFF\u8272",
    "yellow",
    "\u9EC4",
    "\u9EC4\u8272",
    "black",
    "\u9ED1",
    "\u9ED1\u8272",
    "white",
    "\u767D",
    "\u767D\u8272",
    "purple",
    "\u7D2B",
    "\u7D2B\u8272",
    "orange",
    "\u6A59",
    "\u6A59\u8272",
    "big",
    "large",
    "\u5927",
    "\u5DE8\u5927",
    "small",
    "tiny",
    "\u5C0F",
    "\u8FF7\u4F60",
    "tall",
    "\u9AD8",
    "\u4FEE\u957F",
    "wide",
    "\u5BBD",
    "a",
    "an",
    "the",
    "one",
    "\u4E00\u4E2A",
    "\u4E00\u53EA",
    "\u7684",
    "model",
    "object",
    "3d",
    "shape",
    "\u6A21\u578B",
    "\u7269\u4F53"
  ];
  var TOKEN_TO_ID = new Map(VOCAB.map((t, i) => [t, i]));
  var VOCAB_SIZE = VOCAB.length;
  var MAX_TOKENS = 12;
  function graphemes(text) {
    const seg = Intl.Segmenter;
    if (seg) {
      const s = new seg("zh", { granularity: "grapheme" });
      return Array.from(s.segment(text)).map((x) => x.segment);
    }
    return Array.from(text);
  }
  function tokenize(text) {
    var _a3;
    const lower = text.toLowerCase().replace(/[\s,，。.!！?？_\-—"'“”]/g, "");
    const chars = graphemes(lower);
    const ids = [];
    let i = 0;
    const byLen = VOCAB.map((w, id) => ({ w, id })).filter((x) => x.w.length > 1).sort((a, b) => b.w.length - a.w.length);
    while (i < chars.length) {
      let matched = false;
      for (const { w, id } of byLen) {
        const wchars = graphemes(w);
        if (i + wchars.length <= chars.length && wchars.every((c, k) => c === chars[i + k])) {
          ids.push(id);
          i += wchars.length;
          matched = true;
          break;
        }
      }
      if (!matched) {
        ids.push((_a3 = TOKEN_TO_ID.get(chars[i])) != null ? _a3 : 1);
        i++;
      }
    }
    return ids.length ? ids : [1];
  }
  function encodeText(text) {
    const ids = tokenize(text).slice(0, MAX_TOKENS);
    const out = new Array(MAX_TOKENS).fill(0);
    for (let i = 0; i < ids.length; i++) out[i] = ids[i];
    return out;
  }
  function keywordColor(text) {
    const lower = text.toLowerCase();
    const rules = [
      [/红|red|赤/, [0.9, 0.15, 0.12]],
      [/蓝|blue/, [0.12, 0.4, 0.92]],
      [/绿|green/, [0.15, 0.78, 0.3]],
      [/黄|yellow/, [0.95, 0.85, 0.12]],
      [/黑|black/, [0.08, 0.08, 0.1]],
      [/白|white/, [0.95, 0.95, 0.95]],
      [/紫|purple/, [0.6, 0.25, 0.85]],
      [/橙|orange/, [0.98, 0.55, 0.1]]
    ];
    for (const [re, color] of rules) if (re.test(lower)) return color;
    return null;
  }
  function keywordScale(text) {
    const lower = text.toLowerCase();
    if (/巨大|big|large|大/.test(lower)) return [2.2, 2.2, 2.2];
    if (/迷你|小|small|tiny/.test(lower)) return [0.6, 0.6, 0.6];
    if (/修长|高|tall/.test(lower)) return [0.8, 2.4, 0.8];
    if (/宽|wide/.test(lower)) return [2.4, 0.8, 1.2];
    return [1.2, 1.2, 1.2];
  }

  // packages/neural3d/src/models/shapeSpec.ts
  var SHAPE_TYPES = [
    "box",
    "sphere",
    "icosphere",
    "capsule",
    "cylinder",
    "cone",
    "pyramid",
    "wedge",
    "torus",
    "ribbon"
  ];
  var MAX_PARTS = 3;
  var TYPE_DIM = SHAPE_TYPES.length;
  var PART_DIM = TYPE_DIM + 3 + 3 + 3 + 1;
  var CODE_DIM = MAX_PARTS * PART_DIM;
  function sigmoid2(x) {
    return 1 / (1 + Math.exp(-x));
  }
  function tanh2(x) {
    return Math.tanh(x);
  }
  function decodeShapeCode(code, presenceThreshold = 0.42) {
    if (code.length < CODE_DIM) throw new Error(`\u5F62\u72B6\u7801\u957F\u5EA6 ${code.length} < ${CODE_DIM}`);
    const parts = [];
    for (let p = 0; p < MAX_PARTS; p++) {
      const base = p * PART_DIM;
      let best = 0, bestLogit = -Infinity;
      for (let t = 0; t < TYPE_DIM; t++) {
        const v = code[base + t];
        if (v > bestLogit) {
          bestLogit = v;
          best = t;
        }
      }
      const presence = sigmoid2(code[base + 19]);
      const part = {
        type: SHAPE_TYPES[best],
        position: [tanh2(code[base + 10]) * 2, tanh2(code[base + 11]) * 1.5, tanh2(code[base + 12]) * 2],
        scale: [
          Math.max(0.12, sigmoid2(code[base + 13]) * 3),
          Math.max(0.12, sigmoid2(code[base + 14]) * 3),
          Math.max(0.12, sigmoid2(code[base + 15]) * 3)
        ],
        color: [sigmoid2(code[base + 16]), sigmoid2(code[base + 17]), sigmoid2(code[base + 18])],
        presence
      };
      if (presence >= presenceThreshold) parts.push(part);
    }
    if (parts.length === 0) {
      const base = 0;
      let best = 0, bestLogit = -Infinity;
      for (let t = 0; t < TYPE_DIM; t++) if (code[base + t] > bestLogit) {
        bestLogit = code[base + t];
        best = t;
      }
      parts.push({
        type: SHAPE_TYPES[best],
        position: [tanh2(code[base + 10]) * 2, tanh2(code[base + 11]) * 1.5, tanh2(code[base + 12]) * 2],
        scale: [
          Math.max(0.12, sigmoid2(code[base + 13]) * 3),
          Math.max(0.12, sigmoid2(code[base + 14]) * 3),
          Math.max(0.12, sigmoid2(code[base + 15]) * 3)
        ],
        color: [sigmoid2(code[base + 16]), sigmoid2(code[base + 17]), sigmoid2(code[base + 18])],
        presence: 1
      });
    }
    return { parts };
  }

  // packages/neural3d/src/models/textModel.ts
  var TextTo3DModel = class extends Module {
    constructor(cfg = {}) {
      var _a3, _b, _c;
      super();
      this.extra = [];
      this.extraActs = [];
      seedRng(1369948382);
      this.embedDim = (_a3 = cfg.embedDim) != null ? _a3 : 32;
      this.hidden = (_b = cfg.hidden) != null ? _b : 128;
      this.layers = Math.max(2, Math.floor((_c = cfg.layers) != null ? _c : 2));
      this.embed = this.add("embed", new Embedding(VOCAB_SIZE, this.embedDim));
      this.fc1 = this.add("fc1", new Linear(MAX_TOKENS * this.embedDim, this.hidden));
      this.act1 = this.add("act1", new ReLU());
      this.fc2 = this.add("fc2", new Linear(this.hidden, this.hidden));
      this.act2 = this.add("act2", new ReLU());
      for (let i = 0; i < this.layers - 2; i++) {
        this.extra.push(this.add(`fcx${i}`, new Linear(this.hidden, this.hidden)));
        this.extraActs.push(this.add(`actx${i}`, new ReLU()));
      }
      this.fc3 = this.add("fc3", new Linear(this.hidden, CODE_DIM));
    }
    forward(tokenIds) {
      const embedded = this.embed.forward(tokenIds);
      const b = embedded.shape[0];
      const flat = reshape(embedded, [b, embedded.size / b]);
      let h = this.act1.forward(this.fc1.forward(flat));
      h = this.act2.forward(this.fc2.forward(h));
      for (let i = 0; i < this.extra.length; i++) h = this.extraActs[i].forward(this.extra[i].forward(h));
      return this.fc3.forward(h);
    }
  };
  var SlotHead = class extends Module {
    constructor(inDim, hidden) {
      super();
      this.fc1 = this.add("fc1", new Linear(inDim, hidden));
      this.act = this.add("act", new ReLU());
      this.fc2 = this.add("fc2", new Linear(hidden, CODE_DIM / MAX_PARTS));
    }
    forward(x) {
      return this.fc2.forward(this.act.forward(this.fc1.forward(x)));
    }
  };
  var SlotHeadTextModel = class extends Module {
    constructor(cfg = {}) {
      var _a3, _b, _c;
      super();
      this.extra = [];
      this.extraActs = [];
      this.heads = [];
      seedRng(1369948382);
      this.embedDim = (_a3 = cfg.embedDim) != null ? _a3 : 32;
      this.hidden = (_b = cfg.hidden) != null ? _b : 128;
      this.layers = Math.max(2, Math.floor((_c = cfg.layers) != null ? _c : 2));
      this.embed = this.add("embed", new Embedding(VOCAB_SIZE, this.embedDim));
      this.fc1 = this.add("fc1", new Linear(MAX_TOKENS * this.embedDim, this.hidden));
      this.act1 = this.add("act1", new ReLU());
      this.fc2 = this.add("fc2", new Linear(this.hidden, this.hidden));
      this.act2 = this.add("act2", new ReLU());
      for (let i = 0; i < this.layers - 2; i++) {
        this.extra.push(this.add(`fcx${i}`, new Linear(this.hidden, this.hidden)));
        this.extraActs.push(this.add(`actx${i}`, new ReLU()));
      }
      for (let k = 0; k < MAX_PARTS; k++) {
        this.heads.push(this.add(`head${k}`, new SlotHead(2 * this.embedDim + this.hidden, this.hidden)));
      }
    }
    forward(tokenIds) {
      const embedded = this.embed.forward(tokenIds);
      const b = embedded.shape[0];
      const flat = reshape(embedded, [b, embedded.size / b]);
      let h = this.act1.forward(this.fc1.forward(flat));
      h = this.act2.forward(this.fc2.forward(h));
      for (let i = 0; i < this.extra.length; i++) h = this.extraActs[i].forward(this.extra[i].forward(h));
      const tok = tokenIds.data;
      const outs = [];
      for (let k = 0; k < this.heads.length; k++) {
        const ids0 = new Float64Array(b);
        const ids1 = new Float64Array(b);
        for (let i = 0; i < b; i++) {
          ids0[i] = tok[i * MAX_TOKENS + 2 * k];
          ids1[i] = tok[i * MAX_TOKENS + 2 * k + 1];
        }
        const e0 = reshape(embedding(tensor(ids0, [b, 1]), this.embed.weight), [b, this.embedDim]);
        const e1 = reshape(embedding(tensor(ids1, [b, 1]), this.embed.weight), [b, this.embedDim]);
        outs.push(this.heads[k].forward(concat([e0, e1, h], 1)));
      }
      return concat(outs, 1);
    }
  };
  function createTextModel(cfg) {
    return (cfg == null ? void 0 : cfg.slotHeads) ? new SlotHeadTextModel(cfg) : new TextTo3DModel(cfg);
  }

  // packages/neural3d/src/data/constants.ts
  var IMG_SIZE = 32;
  var IMG_CHANNELS = 3;

  // packages/neural3d/src/models/imageModel.ts
  var ImageTo3DModel = class extends Module {
    constructor(cfg = {}) {
      var _a3, _b;
      super();
      seedRng(1744402);
      this.base = (_a3 = cfg.baseChannels) != null ? _a3 : 16;
      this.hidden = (_b = cfg.hidden) != null ? _b : 128;
      this.conv1 = this.add("conv1", new Conv2D(3, this.base, 3, 1, 1));
      this.r1 = this.add("r1", new ReLU());
      this.pool = this.add("pool", new MaxPool2D(2, 2));
      this.conv2 = this.add("conv2", new Conv2D(this.base, this.base * 2, 3, 1, 1));
      this.r2 = this.add("r2", new ReLU());
      this.conv3 = this.add("conv3", new Conv2D(this.base * 2, this.base * 4, 3, 1, 1));
      this.r3 = this.add("r3", new ReLU());
      const finalSize = Math.floor(IMG_SIZE / 4);
      const flatDim = this.base * 4 * finalSize * finalSize;
      this.fc1 = this.add("fc1", new Linear(flatDim, this.hidden));
      this.r4 = this.add("r4", new ReLU());
      this.fc2 = this.add("fc2", new Linear(this.hidden, CODE_DIM));
    }
    forward(x) {
      let h = this.pool.forward(this.r1.forward(this.conv1.forward(x)));
      h = this.pool.forward(this.r2.forward(this.conv2.forward(h)));
      h = this.r3.forward(this.conv3.forward(h));
      const b = h.shape[0];
      const flat = reshape(h, [b, h.size / b]);
      return this.fc2.forward(this.r4.forward(this.fc1.forward(flat)));
    }
  };

  // packages/neural3d/src/weights.ts
  var NBW_MAGIC = 827802190;
  var NBW_FORMAT = "nova3d-neural3d-weights-bin";
  var NBW_VERSION = 1;
  function f16BitsToFloat32(h) {
    const sign = h >>> 15 & 1;
    const exp = h >>> 10 & 31;
    const frac = h & 1023;
    let f32;
    if (exp === 0) f32 = frac * 2 ** -24;
    else if (exp === 31) f32 = frac ? NaN : Infinity;
    else f32 = (1 + frac / 1024) * 2 ** (exp - 15);
    return sign ? -f32 : f32;
  }
  function decodeNbw(bytes) {
    var _a3;
    if (bytes.length < 12) throw new Error("NBW\uFF1A\u6587\u4EF6\u8FC7\u5C0F\uFF0C\u4E0D\u662F\u6709\u6548\u7684\u4E8C\u8FDB\u5236\u6743\u91CD");
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const magic = dv.getUint32(0, true);
    if (magic !== NBW_MAGIC) throw new Error("NBW\uFF1Amagic \u4E0D\u5339\u914D\uFF0C\u4E0D\u662F .nbw \u6743\u91CD\u6587\u4EF6");
    const headerLen = dv.getUint32(4, true);
    if (8 + headerLen > bytes.length) throw new Error("NBW\uFF1Aheader \u957F\u5EA6\u8D8A\u754C");
    let header;
    try {
      header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + headerLen)));
    } catch (e) {
      throw new Error(`NBW\uFF1Aheader JSON \u89E3\u6790\u5931\u8D25\uFF1A${String(e)}`);
    }
    if (header.format !== NBW_FORMAT) throw new Error(`NBW\uFF1Aformat \u4E0D\u5339\u914D\uFF1A${header.format}`);
    if (header.version !== NBW_VERSION) throw new Error(`NBW\uFF1A\u4E0D\u652F\u6301\u7684\u7248\u672C ${header.version}`);
    const payloadBase = 8 + headerLen;
    const encoding = (_a3 = header.encoding) != null ? _a3 : "f32";
    const bytesPerElement = encoding === "f16" ? 2 : 4;
    const payloadLen = Math.floor((bytes.byteLength - payloadBase) / bytesPerElement);
    let params;
    if (encoding === "f16") {
      params = {};
      for (const [name, entry] of Object.entries(header.params)) {
        if (entry.offset + entry.length > payloadLen) {
          throw new Error(`NBW\uFF1A\u53C2\u6570 ${name} \u8F7D\u8377\u8D8A\u754C\uFF08${entry.offset}+${entry.length} > ${payloadLen}\uFF09`);
        }
        const data = new Float32Array(entry.length);
        const base = payloadBase + entry.offset * 2;
        for (let i = 0; i < entry.length; i++) data[i] = f16BitsToFloat32(dv.getUint16(base + i * 2, true));
        params[name] = { shape: entry.shape, data };
      }
      return { architecture: header.architecture, params };
    }
    let payloadF32;
    if (payloadLen > 0) {
      payloadF32 = payloadBase % 4 === bytes.byteOffset % 4 ? new Float32Array(bytes.buffer, bytes.byteOffset + payloadBase, payloadLen) : Float32Array.from({ length: payloadLen }, (_, i) => dv.getFloat32(payloadBase + i * 4, true));
    } else {
      payloadF32 = new Float32Array(0);
    }
    params = {};
    for (const [name, entry] of Object.entries(header.params)) {
      if (entry.offset + entry.length > payloadF32.length) {
        throw new Error(`NBW\uFF1A\u53C2\u6570 ${name} \u8F7D\u8377\u8D8A\u754C\uFF08${entry.offset}+${entry.length} > ${payloadF32.length}\uFF09`);
      }
      params[name] = {
        shape: entry.shape,
        data: payloadF32.slice(entry.offset, entry.offset + entry.length)
      };
    }
    return { architecture: header.architecture, params };
  }
  function isNbw(bytes) {
    if (bytes.length < 8) return false;
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true) === NBW_MAGIC;
  }

  // packages/neural3d/src/data/image.ts
  function resizeRGBA(img, size = IMG_SIZE) {
    const out = new Float64Array(size * size * 3);
    const { width: w, height: h, rgba } = img;
    for (let y = 0; y < size; y++) {
      const sy = (y + 0.5) / size * h - 0.5;
      const y0 = Math.max(0, Math.min(h - 1, Math.floor(sy)));
      const y1 = Math.max(0, Math.min(h - 1, y0 + 1));
      const fy = Math.max(0, Math.min(1, sy - y0));
      for (let x = 0; x < size; x++) {
        const sx = (x + 0.5) / size * w - 0.5;
        const x0 = Math.max(0, Math.min(w - 1, Math.floor(sx)));
        const x1 = Math.max(0, Math.min(w - 1, x0 + 1));
        const fx = Math.max(0, Math.min(1, sx - x0));
        for (let c = 0; c < 3; c++) {
          const a = rgba[(y0 * w + x0) * 4 + c], b = rgba[(y0 * w + x1) * 4 + c];
          const cc = rgba[(y1 * w + x0) * 4 + c], d = rgba[(y1 * w + x1) * 4 + c];
          const top = a + (b - a) * fx, bot = cc + (d - cc) * fx;
          out[(y * size + x) * 3 + c] = (top + (bot - top) * fy) / 255;
        }
      }
    }
    return out;
  }
  function foregroundColor(rgb) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < rgb.length; i += 3) {
      const lum = 0.3 * rgb[i] + 0.59 * rgb[i + 1] + 0.11 * rgb[i + 2];
      if (lum > 0.12) {
        r += rgb[i];
        g += rgb[i + 1];
        b += rgb[i + 2];
        n++;
      }
    }
    if (!n) return [0.6, 0.6, 0.6];
    return [r / n, g / n, b / n];
  }

  // packages/neural3d/src/engine.ts
  function toNumbers(t) {
    const out = new Array(t.data.length);
    for (let i = 0; i < t.data.length; i++) out[i] = t.data[i];
    return out;
  }
  function nbwToStateDict(params) {
    const out = {};
    for (const [name, t] of Object.entries(params)) out[name] = { shape: t.shape, data: toNumbers(t) };
    return out;
  }
  function imageToInput(img) {
    const rgb = resizeRGBA(img, IMG_SIZE);
    const data = new Float64Array(IMG_CHANNELS * IMG_SIZE * IMG_SIZE);
    let hasAlpha = false;
    for (let i = 3; i < img.rgba.length; i += 4) if (img.rgba[i] < 250) {
      hasAlpha = true;
      break;
    }
    for (let y = 0; y < IMG_SIZE; y++) for (let x = 0; x < IMG_SIZE; x++) {
      for (let c = 0; c < 3; c++) {
        let v = rgb[(y * IMG_SIZE + x) * 3 + c];
        if (hasAlpha) {
          const sx = Math.max(0, Math.min(img.width - 1, Math.round((x + 0.5) / IMG_SIZE * img.width)));
          const sy = Math.max(0, Math.min(img.height - 1, Math.round((y + 0.5) / IMG_SIZE * img.height)));
          if (img.rgba[(sy * img.width + sx) * 4 + 3] < 128) v = 0;
        }
        data[c * IMG_SIZE * IMG_SIZE + y * IMG_SIZE + x] = v;
      }
    }
    return { input: tensor(data, [1, IMG_CHANNELS, IMG_SIZE, IMG_SIZE]), rgb };
  }
  function parseWeights(source) {
    if (typeof source === "string") {
      const payload2 = JSON.parse(source);
      return { params: null, json: source, architecture: payload2.architecture };
    }
    const bytes = source instanceof ArrayBuffer ? new Uint8Array(source) : source;
    if (isNbw(bytes)) {
      const decoded = decodeNbw(bytes);
      return { architecture: decoded.architecture, params: decoded.params };
    }
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    return { params: null, json: new TextDecoder().decode(bytes), architecture: payload.architecture };
  }
  function isNode() {
    var _a3;
    return typeof process !== "undefined" && typeof ((_a3 = process.versions) == null ? void 0 : _a3.node) === "string";
  }
  function paramStats(params) {
    const names = Object.keys(params);
    return { paramCount: names.reduce((s, n) => s + params[n].data.length, 0), paramNames: names };
  }
  var NeuralEngine = class _NeuralEngine {
    constructor(info, presenceThreshold = 0.42) {
      this.textModel = null;
      this.imageModel = null;
      this.info = info;
      this.presenceThreshold = presenceThreshold;
    }
    static fromWeights(source, presenceThreshold = 0.42) {
      var _a3, _b;
      const { architecture, params, json } = parseWeights(source);
      const model = (architecture == null ? void 0 : architecture.model) === "image" || (architecture == null ? void 0 : architecture.model) === "image-to-3d" ? "image-to-3d" : "text-to-3d";
      if (model === "image-to-3d") {
        if (!params) throw new Error("NeuralEngine\uFF1Aimage-to-3d \u9700\u8981 NBW \u4E8C\u8FDB\u5236\u6743\u91CD\u6216 v2 JSON\uFF08\u542B architecture\uFF09");
        if (!json && !params) throw new Error("NeuralEngine\uFF1A\u6743\u91CD\u4E3A\u7A7A");
        const m2 = new ImageTo3DModel((_a3 = architecture == null ? void 0 : architecture.config) != null ? _a3 : {});
        if (params) m2.loadStateDict(nbwToStateDict(params));
        else if (json) m2.loadStateDict(JSON.parse(json).params);
        m2.eval();
        const engine3 = new _NeuralEngine(
          { architecture, ...paramStats(params != null ? params : {}) },
          presenceThreshold
        );
        engine3.imageModel = m2;
        return engine3;
      }
      const m = createTextModel((_b = architecture == null ? void 0 : architecture.config) != null ? _b : {});
      if (params) {
        m.loadStateDict(nbwToStateDict(params));
      } else if (json) {
        const payload = JSON.parse(json);
        if (!payload.params) throw new Error("NeuralEngine\uFF1AJSON \u6743\u91CD\u7F3A\u5C11 params \u5B57\u6BB5");
        m.loadStateDict(payload.params);
      } else {
        throw new Error("NeuralEngine\uFF1A\u6743\u91CD\u4E3A\u7A7A");
      }
      m.eval();
      const engine2 = new _NeuralEngine(
        { architecture, ...paramStats(params != null ? params : {}) },
        presenceThreshold
      );
      engine2.textModel = m;
      return engine2;
    }
    static async fromUrl(url, presenceThreshold = 0.42) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`NeuralEngine\uFF1A\u6743\u91CD\u4E0B\u8F7D\u5931\u8D25 ${res.status} ${url}`);
      const buf = await res.arrayBuffer();
      return _NeuralEngine.fromWeights(new Uint8Array(buf), presenceThreshold);
    }
    static async fromFile(path, presenceThreshold = 0.42) {
      if (!isNode()) throw new Error("NeuralEngine.fromFile \u4EC5\u5728 Node \u73AF\u5883\u53EF\u7528\uFF0C\u6D4F\u89C8\u5668\u8BF7\u7528 fromUrl/fromWeights");
      const { readFile: readFile2 } = await Promise.resolve().then(() => (init_nodeStubs(), nodeStubs_exports));
      const buf = await readFile2(path);
      return _NeuralEngine.fromWeights(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength), presenceThreshold);
    }
    textToSpec(prompt) {
      if (!this.textModel) throw new Error("NeuralEngine\uFF1A\u5F53\u524D\u5F15\u64CE\u4E0D\u662F text-to-3d \u6A21\u578B");
      const x = tensor(encodeText(prompt), [1, MAX_TOKENS]);
      const out = this.textModel.forward(x);
      const spec = decodeShapeCode(out.data, this.presenceThreshold);
      const color = keywordColor(prompt);
      const scale = keywordScale(prompt);
      for (const part of spec.parts) {
        if (color) part.color = color;
        part.scale = scale;
      }
      return spec;
    }
    imageToSpec(img) {
      if (!this.imageModel) throw new Error("NeuralEngine\uFF1A\u5F53\u524D\u5F15\u64CE\u4E0D\u662F image-to-3d \u6A21\u578B");
      const { input, rgb } = imageToInput(img);
      const out = this.imageModel.forward(input);
      const spec = decodeShapeCode(out.data, this.presenceThreshold);
      const fg = foregroundColor(rgb);
      for (const part of spec.parts) part.color = fg;
      return spec;
    }
    static isNbwBytes(bytes) {
      return isNbw(bytes);
    }
  };

  // packages/neural3d/src/geometry/primitives.ts
  function builder() {
    return { pos: [], nor: [], idx: [], col: [] };
  }
  function vertex(b, x, y, z, nx, ny, nz, color) {
    const i = b.pos.length / 3;
    b.pos.push(x, y, z);
    b.nor.push(nx, ny, nz);
    b.col.push(color[0], color[1], color[2]);
    return i;
  }
  function tri(b, a, c, d) {
    b.idx.push(a, c, d);
  }
  function quad(b, a, c, d, e) {
    tri(b, a, c, d);
    tri(b, a, d, e);
  }
  function done(b) {
    return {
      positions: Float32Array.from(b.pos),
      normals: Float32Array.from(b.nor),
      indices: Uint32Array.from(b.idx),
      colors: Float32Array.from(b.col)
    };
  }
  function norm(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function box(color) {
    const b = builder();
    const faces = [
      { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
      { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
      { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
      { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
      { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
      { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] }
    ];
    for (const f of faces) {
      const base = b.pos.length / 3;
      const corners = [
        [-1, -1, 1],
        [1, -1, 1],
        [1, 1, 1],
        [-1, 1, 1]
      ];
      for (const [cu, cv] of corners) {
        const x = (f.u[0] * cu + f.v[0] * cv + f.n[0]) * 0.5;
        const y = (f.u[1] * cu + f.v[1] * cv + f.n[1]) * 0.5;
        const z = (f.u[2] * cu + f.v[2] * cv + f.n[2]) * 0.5;
        vertex(b, x, y, z, f.n[0], f.n[1], f.n[2], color);
      }
      quad(b, base, base + 1, base + 2, base + 3);
    }
    return done(b);
  }
  function sphere(color, seg = 32, rings = 20) {
    const b = builder();
    const grid = [];
    for (let r = 0; r <= rings; r++) {
      const theta = Math.PI * r / rings;
      const row = [];
      for (let s = 0; s <= seg; s++) {
        const phi = 2 * Math.PI * s / seg;
        const nx = Math.sin(theta) * Math.cos(phi);
        const ny = Math.cos(theta);
        const nz = Math.sin(theta) * Math.sin(phi);
        row.push(vertex(b, nx * 0.5, ny * 0.5, nz * 0.5, nx, ny, nz, color));
      }
      grid.push(row);
    }
    for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
      quad(b, grid[r][s], grid[r][s + 1], grid[r + 1][s + 1], grid[r + 1][s]);
    }
    return done(b);
  }
  function icosphere(color, subdiv = 2) {
    const t = (1 + Math.sqrt(5)) / 2;
    let verts = [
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
    ].map(norm);
    let faces = [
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
    const midCache = /* @__PURE__ */ new Map();
    const midpoint = (a, c) => {
      const key = a < c ? `${a}_${c}` : `${c}_${a}`;
      const hit = midCache.get(key);
      if (hit !== void 0) return hit;
      const va = verts[a], vc = verts[c];
      const m = norm([(va[0] + vc[0]) / 2, (va[1] + vc[1]) / 2, (va[2] + vc[2]) / 2]);
      const idx = verts.push(m) - 1;
      midCache.set(key, idx);
      return idx;
    };
    for (let it = 0; it < subdiv; it++) {
      const next = [];
      for (const [a, c, d] of faces) {
        const ab = midpoint(a, c), bc = midpoint(c, d), ca = midpoint(d, a);
        next.push([a, ab, ca], [c, bc, ab], [d, ca, bc], [ab, bc, ca]);
      }
      faces = next;
    }
    const b = builder();
    const ids = verts.map((v) => vertex(b, v[0] * 0.5, v[1] * 0.5, v[2] * 0.5, v[0], v[1], v[2], color));
    for (const [a, c, d] of faces) tri(b, ids[a], ids[c], ids[d]);
    return done(b);
  }
  function cylinder(color, seg = 32, topR = 0.5, botR = 0.5, height = 1) {
    const b = builder();
    const bottom = [], top = [];
    for (let s = 0; s <= seg; s++) {
      const phi = 2 * Math.PI * s / seg;
      const cx = Math.cos(phi), cz = Math.sin(phi);
      bottom.push(vertex(b, cx * botR, -height / 2, cz * botR, cx, 0, cz, color));
      top.push(vertex(b, cx * topR, height / 2, cz * topR, cx, 0, cz, color));
    }
    for (let s = 0; s < seg; s++) quad(b, bottom[s], bottom[s + 1], top[s + 1], top[s]);
    const tc = vertex(b, 0, height / 2, 0, 0, 1, 0, color);
    for (let s = 0; s < seg; s++) tri(b, tc, top[s], top[s + 1]);
    const bc = vertex(b, 0, -height / 2, 0, 0, -1, 0, color);
    for (let s = 0; s < seg; s++) tri(b, bc, bottom[s + 1], bottom[s]);
    return done(b);
  }
  function cone(color) {
    return cylinder(color, 16, 0, 0.5, 1);
  }
  function capsule(color) {
    const b = builder();
    const body = cylinder(color, 16, 0.35, 0.35, 0.5);
    appendMesh(b, body, [0, 0, 0]);
    const top = sphere(color, 16, 6);
    appendMesh(b, scaleMesh(top, [0.7, 0.7, 0.7]), [0, 0.25, 0]);
    const bot = sphere(color, 16, 6);
    appendMesh(b, scaleMesh(bot, [0.7, 0.7, 0.7]), [0, -0.25, 0]);
    return done(b);
  }
  function pyramid(color) {
    const b = builder();
    const base = [
      vertex(b, -0.5, -0.5, -0.5, 0, -1, 0, color),
      vertex(b, 0.5, -0.5, -0.5, 0, -1, 0, color),
      vertex(b, 0.5, -0.5, 0.5, 0, -1, 0, color),
      vertex(b, -0.5, -0.5, 0.5, 0, -1, 0, color)
    ];
    quad(b, base[0], base[1], base[2], base[3]);
    const apex = vertex(b, 0, 0.6, 0, 0, 1, 0, color);
    for (let i = 0; i < 4; i++) {
      const p0 = base[i], p1 = base[(i + 1) % 4];
      tri(b, p0, p1, apex);
    }
    return done(b);
  }
  function wedge(color) {
    const b = builder();
    const v = [
      vertex(b, -0.5, -0.5, -0.5, 0, -1, 0, color),
      vertex(b, 0.5, -0.5, -0.5, 0, -1, 0, color),
      vertex(b, 0.5, -0.5, 0.5, 0, -1, 0, color),
      vertex(b, -0.5, -0.5, 0.5, 0, -1, 0, color),
      vertex(b, -0.5, 0.5, -0.5, 0, 0, -1, color),
      vertex(b, 0.5, -0.5, -0.5, 0, 0, -1, color)
    ];
    quad(b, v[0], v[1], v[2], v[3]);
    tri(b, v[0], v[4], v[5]);
    tri(b, v[0], v[5], v[1]);
    tri(b, v[4], v[3], v[2]);
    tri(b, v[4], v[2], v[5]);
    return done(b);
  }
  function torus(color, seg = 48, tubeSeg = 24, R = 0.35, r = 0.14) {
    const b = builder();
    const grid = [];
    for (let i = 0; i <= seg; i++) {
      const u = 2 * Math.PI * i / seg;
      const row = [];
      for (let j = 0; j <= tubeSeg; j++) {
        const v = 2 * Math.PI * j / tubeSeg;
        const nx = Math.cos(u) * Math.cos(v), ny = Math.sin(v), nz = Math.sin(u) * Math.cos(v);
        row.push(vertex(b, (R + r * Math.cos(v)) * Math.cos(u) * 2, r * Math.sin(v) * 2, (R + r * Math.cos(v)) * Math.sin(u) * 2, nx, ny, nz, color));
      }
      grid.push(row);
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < tubeSeg; j++) {
      quad(b, grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
    }
    return done(b);
  }
  function ribbon(color, waves = 8) {
    const b = builder();
    const grid = [];
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t - 0.5;
      const z = Math.sin(t * Math.PI * waves) * 0.15;
      const y = Math.cos(t * Math.PI * waves) * 0.05;
      const row = [];
      row.push(vertex(b, x, y, z - 0.15, 0, 1, 0, color));
      row.push(vertex(b, x, y, z + 0.15, 0, 1, 0, color));
      grid.push(row);
    }
    for (let i = 0; i < steps; i++) quad(b, grid[i][0], grid[i + 1][0], grid[i + 1][1], grid[i][1]);
    return done(b);
  }
  function scaleMesh(m, s) {
    const p = new Float32Array(m.positions.length);
    for (let i = 0; i < m.positions.length; i += 3) {
      p[i] = m.positions[i] * s[0];
      p[i + 1] = m.positions[i + 1] * s[1];
      p[i + 2] = m.positions[i + 2] * s[2];
    }
    return { ...m, positions: p };
  }
  function appendMesh(b, m, offset) {
    const base = b.pos.length / 3;
    for (let i = 0; i < m.positions.length; i += 3) {
      vertex(
        b,
        m.positions[i] + offset[0],
        m.positions[i + 1] + offset[1],
        m.positions[i + 2] + offset[2],
        m.normals[i],
        m.normals[i + 1],
        m.normals[i + 2],
        [m.colors[i], m.colors[i + 1], m.colors[i + 2]]
      );
    }
    for (let i = 0; i < m.indices.length; i++) b.idx.push(base + m.indices[i]);
  }
  function generatePrimitive(type, color) {
    switch (type) {
      case "box":
        return box(color);
      case "sphere":
        return sphere(color);
      case "icosphere":
        return icosphere(color, 1);
      case "capsule":
        return capsule(color);
      case "cylinder":
        return cylinder(color);
      case "cone":
        return cone(color);
      case "pyramid":
        return pyramid(color);
      case "wedge":
        return wedge(color);
      case "torus":
        return torus(color);
      case "ribbon":
        return ribbon(color);
      default:
        return box(color);
    }
  }
  function transformMesh2(m, position, scale) {
    const p = new Float32Array(m.positions.length);
    for (let i = 0; i < m.positions.length; i += 3) {
      p[i] = m.positions[i] * scale[0] + position[0];
      p[i + 1] = m.positions[i + 1] * scale[1] + position[1];
      p[i + 2] = m.positions[i + 2] * scale[2] + position[2];
    }
    return { ...m, positions: p };
  }
  function mergeMeshes(meshes) {
    const pos = [], nor = [], idx = [], col = [];
    for (const m of meshes) {
      const base = pos.length / 3;
      for (let i = 0; i < m.positions.length; i++) {
        pos.push(m.positions[i]);
        nor.push(m.normals[i]);
        col.push(m.colors[i]);
      }
      for (let i = 0; i < m.indices.length; i++) idx.push(base + m.indices[i]);
    }
    return {
      positions: Float32Array.from(pos),
      normals: Float32Array.from(nor),
      indices: Uint32Array.from(idx),
      colors: Float32Array.from(col)
    };
  }

  // packages/neural3d/src/geometry/glb.ts
  function align4(n) {
    return n + 3 & ~3;
  }
  function f32Bytes(arr) {
    const out = new Uint8Array(arr.length * 4);
    const dv = new DataView(out.buffer);
    for (let i = 0; i < arr.length; i++) dv.setFloat32(i * 4, arr[i], true);
    return out;
  }
  function u32Bytes(arr) {
    const out = new Uint8Array(arr.length * 4);
    const dv = new DataView(out.buffer);
    for (let i = 0; i < arr.length; i++) dv.setUint32(i * 4, arr[i], true);
    return out;
  }
  function encodeGLB(mesh, name = "Neural3D") {
    const vertexCount = mesh.positions.length / 3;
    const triangleCount2 = mesh.indices.length / 3;
    const posBytes = f32Bytes(mesh.positions);
    const norBytes = f32Bytes(mesh.normals);
    const srgbToLinear = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.2);
    const linearColors = new Float32Array(mesh.colors.length);
    for (let i = 0; i < mesh.colors.length; i++) linearColors[i] = srgbToLinear(mesh.colors[i]);
    const colBytes = f32Bytes(linearColors);
    const idxBytes = u32Bytes(mesh.indices);
    const bin = new Uint8Array(posBytes.length + norBytes.length + colBytes.length + idxBytes.length);
    let off = 0;
    bin.set(posBytes, off);
    const posOff = off;
    off += posBytes.length;
    bin.set(norBytes, off);
    const norOff = off;
    off += norBytes.length;
    bin.set(colBytes, off);
    const colOff = off;
    off += colBytes.length;
    bin.set(idxBytes, off);
    const idxOff = off;
    off += idxBytes.length;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < mesh.positions.length; i += 3) {
      for (let c = 0; c < 3; c++) {
        min[c] = Math.min(min[c], mesh.positions[i + c]);
        max[c] = Math.max(max[c], mesh.positions[i + c]);
      }
    }
    const gltf = {
      asset: { version: "2.0", generator: `Nova3D-Neural3D (self-developed inference engine)` },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0, name }],
      meshes: [{
        name,
        primitives: [{
          attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 },
          indices: 3,
          material: 0
        }]
      }],
      materials: [{
        name: `${name}-mat`,
        pbrMetallicRoughness: {
          baseColorFactor: [1, 1, 1, 1],
          metallicFactor: 0,
          roughnessFactor: 0.85
        },
        doubleSided: true
      }],
      buffers: [{ byteLength: bin.length }],
      bufferViews: [
        { buffer: 0, byteOffset: posOff, byteLength: posBytes.length, target: 34962 },
        { buffer: 0, byteOffset: norOff, byteLength: norBytes.length, target: 34962 },
        { buffer: 0, byteOffset: colOff, byteLength: colBytes.length, target: 34962 },
        { buffer: 0, byteOffset: idxOff, byteLength: idxBytes.length, target: 34963 }
      ],
      accessors: [
        { bufferView: 0, componentType: 5126, count: vertexCount, type: "VEC3", min, max },
        { bufferView: 1, componentType: 5126, count: vertexCount, type: "VEC3" },
        { bufferView: 2, componentType: 5126, count: vertexCount, type: "VEC3" },
        { bufferView: 3, componentType: 5125, count: mesh.indices.length, type: "SCALAR" }
      ]
    };
    const jsonBytes = new TextEncoder().encode(JSON.stringify(gltf));
    const jsonPadded = new Uint8Array(align4(jsonBytes.length));
    jsonPadded.set(jsonBytes);
    jsonPadded.fill(32, jsonBytes.length);
    const binPadded = new Uint8Array(align4(bin.length));
    binPadded.set(bin);
    const total = 12 + 8 + jsonPadded.length + 8 + binPadded.length;
    const out = new Uint8Array(total);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, 1179937895, true);
    dv.setUint32(4, 2, true);
    dv.setUint32(8, total, true);
    dv.setUint32(12, jsonPadded.length, true);
    dv.setUint32(16, 1313821514, true);
    out.set(jsonPadded, 20);
    const binChunkOff = 20 + jsonPadded.length;
    dv.setUint32(binChunkOff, binPadded.length, true);
    dv.setUint32(binChunkOff + 4, 5130562, true);
    out.set(binPadded, binChunkOff + 8);
    return { bytes: out, triangles: triangleCount2, vertices: vertexCount };
  }

  // packages/neural3d/src/geometry/ddpdmField.ts
  var DDPDM_C0 = 0.03241826826;
  var DDPDM_K_DENOM = 0.01275921;
  var DEFAULT_PART_DOMAIN_PARAMS = {
    sx: 0.018,
    sy: 0.012,
    P: 1.2,
    Pc: 0.5,
    k: 0.6,
    eta: 0.02,
    rho: 0.35,
    alpha: 1,
    beta: 1,
    S0: 1,
    P0: 1,
    theta: 0,
    fuseRadius: 0.55,
    fusePerStep: 0,
    respawn: false,
    seed: 20261205
  };
  var DEFAULT_SURFACE_PARAMS = {
    sx: 6e-3,
    sy: 4e-3,
    P: 1.3,
    Pc: 0.5,
    k: 0.5,
    eta: 0.018,
    rho: 0.4,
    alpha: 1,
    beta: 1,
    S0: 1,
    P0: 1,
    theta: 0,
    fuseRadius: 0.02,
    fusePerStep: 0,
    respawn: false,
    seed: 31415926
  };
  var clamp5 = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  var clamp012 = (v) => clamp5(v, 0, 1);
  var finite = (v) => typeof v === "number" && Number.isFinite(v);
  function normalizeParams(input) {
    const num = (v, name) => {
      if (!finite(v)) throw new Error(`DDPDM: \u53C2\u6570 ${name} \u5FC5\u987B\u662F\u6709\u9650\u6570\u503C`);
      return v;
    };
    const sx = num(input.sx, "sx");
    const sy = num(input.sy, "sy");
    const P = num(input.P, "P");
    const Pc = num(input.Pc, "Pc");
    const k = num(input.k, "k");
    const eta = num(input.eta, "eta");
    const rho = num(input.rho, "rho");
    const alpha = num(input.alpha, "alpha");
    const beta = num(input.beta, "beta");
    const S0 = num(input.S0, "S0");
    const P0 = num(input.P0, "P0");
    const theta = num(input.theta, "theta");
    const C0 = input.C0 === void 0 ? DDPDM_C0 : num(input.C0, "C0");
    const maxParticles = input.maxParticles === void 0 ? 8192 : Math.floor(num(input.maxParticles, "maxParticles"));
    const fuseRadius = input.fuseRadius === void 0 ? 1e-3 : num(input.fuseRadius, "fuseRadius");
    const fusePerStep = input.fusePerStep === void 0 ? 1 : Math.max(0, Math.floor(num(input.fusePerStep, "fusePerStep")));
    const targetCount = input.targetCount === void 0 ? 0 : Math.max(0, Math.floor(num(input.targetCount, "targetCount")));
    if (S0 <= 0) throw new Error("DDPDM: S0 \u5FC5\u987B > 0");
    if (P0 <= 0) throw new Error("DDPDM: P0 \u5FC5\u987B > 0");
    if (rho <= 0 || rho > 1) throw new Error("DDPDM: \u03C1 \u5FC5\u987B \u2208 (0,1]");
    if (alpha < 0 || beta < 0) throw new Error("DDPDM: \u03B1\u3001\u03B2 \u5FC5\u987B \u2265 0");
    if (k < 0 || eta < 0) throw new Error("DDPDM: k\u3001\u03B7 \u5FC5\u987B \u2265 0");
    if (fuseRadius < 0) throw new Error("DDPDM: fuseRadius \u5FC5\u987B \u2265 0");
    if (maxParticles < 1) throw new Error("DDPDM: maxParticles \u5FC5\u987B \u2265 1");
    return {
      sx,
      sy,
      P,
      Pc,
      k,
      eta,
      rho,
      alpha,
      beta,
      S0,
      P0,
      theta,
      C0,
      maxParticles,
      fuseRadius,
      fusePerStep,
      respawn: input.respawn !== false,
      targetCount,
      seed: input.seed === void 0 ? 2654435769 : Math.floor(num(input.seed, "seed")),
      strictPressureGate: input.strictPressureGate === true
    };
  }
  function nextRandom(state) {
    state.seed = Math.imul(state.seed, 1664525) + 1013904223 >>> 0;
    return state.seed / 4294967296;
  }
  function createDdpdmState(particles, params) {
    const p = normalizeParams(params);
    if (!Array.isArray(particles)) throw new Error("DDPDM: particles \u5FC5\u987B\u662F\u6570\u7EC4");
    if (particles.length > p.maxParticles) throw new Error(`DDPDM: \u7C92\u5B50\u6570 ${particles.length} \u8D85\u8FC7 N_max=${p.maxParticles}`);
    const seedRef = { seed: p.seed >>> 0 };
    const list = particles.map((src, i) => {
      if (!finite(src.id) || !finite(src.x) || !finite(src.y)) {
        throw new Error(`DDPDM: \u7C92\u5B50 ${i} \u7684 id/x/y \u5FC5\u987B\u662F\u6709\u9650\u6570\u503C`);
      }
      if (src.w !== void 0 && (!finite(src.w) || src.w < 0 || src.w > 1)) {
        throw new Error(`DDPDM: \u7C92\u5B50 ${i} \u7684 w \u5FC5\u987B \u2208 [0,1]`);
      }
      return {
        id: Math.floor(src.id),
        x: src.x,
        y: src.y,
        w: src.w === void 0 ? 0.5 : clamp012(src.w),
        b: src.b ? 1 : 0
      };
    });
    const diag = {
      Ds: 0,
      Dp: 0,
      VoStar: p.C0,
      GP: 0,
      sampleIndex: -1,
      ri: 1,
      K: 0,
      gamma: 0,
      B_OR: 0,
      B_AND: list.length > 0 ? 1 : 0,
      fused: 0,
      split1: 0,
      split2: list.length,
      N: list.length
    };
    return { particles: list, Vo: p.C0, step: 0, seed: seedRef.seed, diag };
  }
  function logicalBits(particles) {
    let or = 0;
    let and = 1;
    for (const p of particles) {
      or = or | p.b;
      and = and & p.b;
    }
    return { B_OR: or, B_AND: and };
  }
  function fuseParticles(a, b) {
    return {
      id: Math.max(a.id, b.id) + 1,
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      w: clamp012((a.w + b.w) / 2),
      b: a.b | b.b
    };
  }
  function splitDomain(particles, theta, sx, sy) {
    const n = particles.length;
    if (n === 0) return { V1: [], V2: [], d: [] };
    let mx = 0, my = 0;
    for (const p of particles) {
      mx += p.x;
      my += p.y;
    }
    mx /= n;
    my /= n;
    const V1 = [];
    const V2 = [];
    const d = new Array(n);
    for (let i = 0; i < n; i++) {
      const p = particles[i];
      d[i] = (p.x - mx) * sx + (p.y - my) * sy;
      (d[i] < theta ? V1 : V2).push(i);
    }
    return { V1, V2, d };
  }
  function sampleRadius(particles, i) {
    let mx = 0, my = 0;
    for (const p of particles) {
      mx += p.x;
      my += p.y;
    }
    mx /= particles.length;
    my /= particles.length;
    const pi = particles[i];
    const dist = Math.hypot(pi.x - mx, pi.y - my);
    return Math.max(1e-6, dist * 0.5 + pi.w);
  }
  function closestPair(particles, seedRef, candidates) {
    const n = particles.length;
    if (n < 2) return null;
    let bestI = -1, bestJ = -1, bestD = Infinity;
    const tries = Math.min(candidates, n * 8);
    for (let t = 0; t < tries; t++) {
      const i = Math.floor(nextRandom(seedRef) * n) % n;
      const j = Math.floor(nextRandom(seedRef) * n) % n;
      if (i === j) continue;
      const a = particles[i], b = particles[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < bestD) {
        bestD = d;
        bestI = i;
        bestJ = j;
      }
    }
    return bestI < 0 ? null : [bestI, bestJ, bestD];
  }
  function stepDdpdm(state, params) {
    const p = normalizeParams(params);
    const source = state.particles;
    const n0 = source.length;
    const seedRef = { seed: state.seed >>> 0 };
    if (n0 === 0) return { ...state, step: state.step + 1, seed: seedRef.seed };
    const Ds = Math.hypot(p.sx, p.sy) / p.S0;
    const Dp = Math.max(p.P - p.Pc, 0) / p.P0;
    const VoStar = p.C0 + p.alpha * Ds + p.beta * Dp;
    const GP = p.P > p.Pc ? 1 : 0;
    const Vo = GP === 1 ? (1 - p.rho) * state.Vo + p.rho * VoStar : state.Vo;
    const i = Math.floor(nextRandom(seedRef) * n0) % n0;
    const wi = clamp012(source[i].w);
    const ri = sampleRadius(source, i);
    const K = Math.max(0, p.k * Vo * wi / (DDPDM_K_DENOM * ri));
    const gamma = clamp5(1 - Math.exp(-p.eta * K), 0, 1 - Number.EPSILON);
    const particles = source.map((pj) => ({
      id: pj.id,
      x: pj.x,
      y: pj.y,
      w: GP === 1 || !p.strictPressureGate ? clamp012((1 - gamma) * pj.w + gamma * wi) : pj.w,
      b: pj.b
    }));
    let fused = 0, split1 = 0, split2 = particles.length;
    if (GP === 1) {
      for (const pj of particles) {
        pj.x += p.sx;
        pj.y += p.sy;
      }
      const split = splitDomain(particles, p.theta, p.sx, p.sy);
      split1 = split.V1.length;
      split2 = split.V2.length;
      for (const idx of split.V1) particles[idx].b = 0;
      for (const idx of split.V2) particles[idx].b = 1;
      for (let f = 0; f < p.fusePerStep && particles.length > 2; f++) {
        const pair = closestPair(particles, seedRef, 24);
        if (!pair || pair[2] > p.fuseRadius) break;
        const [a, b] = pair;
        const merged = fuseParticles(particles[a], particles[b]);
        particles.splice(Math.max(a, b), 1);
        particles.splice(Math.min(a, b), 1, merged);
        fused++;
      }
      const target = p.targetCount > 0 ? p.targetCount : n0;
      if (p.respawn && particles.length < target && particles.length < p.maxParticles) {
        const need4 = Math.min(target - particles.length, p.maxParticles - particles.length);
        for (let r = 0; r < need4; r++) {
          const base = particles[Math.floor(nextRandom(seedRef) * particles.length) % particles.length];
          const ang = nextRandom(seedRef) * Math.PI * 2;
          const rad = Math.max(p.fuseRadius * 2, 1e-3) * (0.5 + nextRandom(seedRef));
          let maxId = 0;
          for (const q of particles) maxId = Math.max(maxId, q.id);
          particles.push({
            id: maxId + 1,
            x: base.x + Math.cos(ang) * rad,
            y: base.y + Math.sin(ang) * rad,
            w: clamp012(base.w * (0.85 + nextRandom(seedRef) * 0.3)),
            b: base.b
          });
        }
      }
    }
    const bits = logicalBits(particles);
    return {
      particles,
      Vo: clamp5(Vo, 0, Number.MAX_SAFE_INTEGER),
      step: state.step + 1,
      seed: seedRef.seed >>> 0,
      diag: { Ds, Dp, VoStar, GP, sampleIndex: i, ri, K, gamma, ...bits, fused, split1, split2, N: particles.length }
    };
  }
  function partBit(type) {
    return type === "sphere" || type === "icosphere" || type === "capsule" ? 0 : 1;
  }
  function fuseShapeParts(a, b, wa, wb) {
    const sum = wa + wb || 1;
    const t = wa / sum;
    return {
      type: wa >= wb ? a.type : b.type,
      position: [
        a.position[0] * t + b.position[0] * (1 - t),
        a.position[1] * t + b.position[1] * (1 - t),
        a.position[2] * t + b.position[2] * (1 - t)
      ],
      scale: [
        Math.max(a.scale[0], b.scale[0]),
        Math.max(a.scale[1], b.scale[1]),
        Math.max(a.scale[2], b.scale[2])
      ],
      color: [
        clamp012(a.color[0] * t + b.color[0] * (1 - t)),
        clamp012(a.color[1] * t + b.color[1] * (1 - t)),
        clamp012(a.color[2] * t + b.color[2] * (1 - t))
      ],
      presence: clamp012((wa + wb) / 2)
    };
  }
  function refineShapeSpec(spec, options = {}) {
    var _a3, _b, _c, _d;
    const steps = Math.max(0, Math.min(256, Math.floor((_a3 = options.steps) != null ? _a3 : 8)));
    const N0 = spec.parts.length;
    const emptyDiag = {
      steps: 0,
      N0,
      N1: N0,
      fused: 0,
      split: 0,
      Vo: DDPDM_C0,
      K: 0,
      gamma: 0,
      GP: 0,
      B_OR: 0,
      B_AND: 1,
      surfaceParticles: 0
    };
    if (!options.enabled || options.partDomain === false || N0 === 0) {
      return { spec: { ...spec, parts: spec.parts.map((p2) => ({ ...p2 })) }, diagnostics: emptyDiag };
    }
    const rawParams = {
      ...DEFAULT_PART_DOMAIN_PARAMS,
      ...options.params,
      fusePerStep: 0,
      respawn: false
    };
    const p = normalizeParams(rawParams);
    let state = createDdpdmState(
      spec.parts.map((part, i) => {
        var _a4;
        return {
          id: i,
          x: part.position[0],
          y: part.position[2],
          w: clamp012((_a4 = part.presence) != null ? _a4 : 1),
          b: partBit(part.type)
        };
      }),
      rawParams
    );
    for (let s = 0; s < steps; s++) state = stepDdpdm(state, rawParams);
    let particles = state.particles.slice();
    let parts = spec.parts.map((part) => ({ ...part, position: [...part.position], scale: [...part.scale], color: [...part.color] }));
    for (let i = 0; i < parts.length && i < particles.length; i++) {
      parts[i].position[0] = particles[i].x;
      parts[i].position[2] = particles[i].y;
    }
    let fused = 0;
    const maxParts = Math.max(1, Math.floor((_b = options.maxParts) != null ? _b : 6));
    const maxFuse = Math.max(0, parts.length - 1);
    for (let f = 0; f < maxFuse && parts.length > 1; f++) {
      let bestI = -1, bestJ = -1, bestD = Infinity;
      for (let a = 0; a < particles.length; a++) {
        for (let b = a + 1; b < particles.length; b++) {
          const d = Math.hypot(particles[a].x - particles[b].x, particles[a].y - particles[b].y);
          if (d < bestD) {
            bestD = d;
            bestI = a;
            bestJ = b;
          }
        }
      }
      if (bestI < 0 || bestD > p.fuseRadius) break;
      const mergedParticle = fuseParticles(particles[bestI], particles[bestJ]);
      const mergedPart = fuseShapeParts(parts[bestI], parts[bestJ], particles[bestI].w, particles[bestJ].w);
      parts = parts.filter((_, idx) => idx !== bestI && idx !== bestJ);
      parts.push(mergedPart);
      particles = particles.filter((_, idx) => idx !== bestI && idx !== bestJ);
      particles.push(mergedParticle);
      fused++;
    }
    let split = 0;
    const splitResult = splitDomain(particles, p.theta, p.sx, p.sy);
    const threshold = (_c = options.splitThreshold) != null ? _c : 0.6;
    const offset = (_d = options.splitOffset) != null ? _d : 0.42;
    const additions = [];
    for (const idx of splitResult.V2) {
      if (parts.length + additions.length >= maxParts) break;
      if (particles[idx].w < threshold) continue;
      const src = parts[idx];
      if (!src) continue;
      const d = splitResult.d[idx] >= 0 ? 1 : -1;
      additions.push({
        part: {
          type: src.type === "sphere" ? "icosphere" : src.type,
          position: [src.position[0] + d * offset, src.position[1] + (d > 0 ? offset * 0.5 : -offset * 0.5), src.position[2]],
          scale: [src.scale[0] * 0.55, src.scale[1] * 0.55, src.scale[2] * 0.55],
          color: [clamp012(src.color[0] * 0.85 + 0.12), clamp012(src.color[1] * 0.85 + 0.06), clamp012(src.color[2] * 0.85 + 0.02)],
          presence: clamp012(particles[idx].w * 0.8)
        },
        particle: {
          id: Math.max(...particles.map((q) => q.id), 0) + additions.length + 1,
          x: particles[idx].x + d * offset,
          y: particles[idx].y,
          w: clamp012(particles[idx].w * 0.8),
          b: 0
        }
      });
      split++;
    }
    for (const add2 of additions) {
      parts.push(add2.part);
      particles.push(add2.particle);
    }
    parts.sort((a, b) => {
      var _a4, _b2;
      return ((_a4 = b.presence) != null ? _a4 : 0) - ((_b2 = a.presence) != null ? _b2 : 0);
    });
    const finalParts = parts.slice(0, maxParts).map((part) => {
      var _a4;
      return {
        ...part,
        presence: clamp012((_a4 = part.presence) != null ? _a4 : 1)
      };
    });
    const bits = logicalBits(particles);
    return {
      spec: { ...spec, parts: finalParts },
      diagnostics: {
        steps,
        N0,
        N1: finalParts.length,
        fused,
        split,
        Vo: state.Vo,
        K: state.diag.K,
        gamma: state.diag.gamma,
        GP: state.diag.GP,
        B_OR: bits.B_OR,
        B_AND: bits.B_AND,
        surfaceParticles: 0,
        split1: splitResult.V1.length,
        split2: splitResult.V2.length
      }
    };
  }
  function surfaceDirection(type, dir) {
    const [dx, dy, dz] = dir;
    if (type === "box" || type === "pyramid" || type === "wedge") {
      const m = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) || 1;
      return [dx / m, dy / m, dz / m];
    }
    if (type === "cylinder" || type === "cone") {
      const m = Math.hypot(dx, dz) || 1;
      return [dx / m, dy * 0.9, dz / m];
    }
    return [dx, dy, dz];
  }
  function octahedron(center, radius, color, pos, nor, col, idx) {
    const base = pos.length / 3;
    const verts = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1]
    ];
    for (const v of verts) {
      pos.push(center[0] + v[0] * radius, center[1] + v[1] * radius, center[2] + v[2] * radius);
      nor.push(v[0], v[1], v[2]);
      col.push(color[0], color[1], color[2]);
    }
    const faces = [
      [4, 0, 2],
      [4, 2, 1],
      [4, 1, 3],
      [4, 3, 0],
      [5, 2, 0],
      [5, 1, 2],
      [5, 3, 1],
      [5, 0, 3]
    ];
    for (const [a, b, c] of faces) idx.push(base + a, base + b, base + c);
  }
  function surfaceDetailMesh(spec, options = {}) {
    var _a3, _b, _c, _d, _e;
    const empty = {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      indices: new Uint32Array(0),
      colors: new Float32Array(0)
    };
    if (!options.enabled || options.surfaceField === false || spec.parts.length === 0) return empty;
    const steps = Math.max(0, Math.min(256, Math.floor((_a3 = options.steps) != null ? _a3 : 8)));
    const density = Math.max(4, Math.min(512, Math.floor((_b = options.detailDensity) != null ? _b : 48)));
    const detailSize = clamp5((_c = options.detailSize) != null ? _c : 0.085, 1e-3, 0.5);
    const amplitude = clamp5((_d = options.amplitude) != null ? _d : 0.35, 0, 2);
    const maxParticles = Math.max(16, density * spec.parts.length + 16);
    const rawParams = {
      ...DEFAULT_SURFACE_PARAMS,
      ...options.params,
      maxParticles,
      fusePerStep: 0,
      respawn: false
    };
    const pos = [], nor = [], col = [], idx = [];
    for (let partIndex = 0; partIndex < spec.parts.length; partIndex++) {
      const part = spec.parts[partIndex];
      const initial = Array.from({ length: density }, (_, i) => {
        const u = ((i * 0.61803398875 + partIndex * 0.137) % 1 + 1) % 1;
        const v = ((i * 0.38196601125 + partIndex * 0.271) % 1 + 1) % 1;
        const w = 0.25 + 0.65 * (((i + 1) * 2654435761 >>> 0) / 4294967296);
        return { id: i, x: u, y: v, w: clamp012(w), b: i % 4 === 0 ? 1 : 0 };
      });
      const params = {
        ...rawParams,
        seed: ((_e = rawParams.seed) != null ? _e : 0) + partIndex * 7919 >>> 0
      };
      let state = createDdpdmState(initial, params);
      for (let s = 0; s < steps; s++) state = stepDdpdm(state, params);
      for (const particle of state.particles) {
        const u = (particle.x % 1 + 1) % 1;
        const v = clamp012(particle.y % 1);
        const theta = u * Math.PI * 2;
        const phi = v * Math.PI;
        const dir = [
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        ];
        const projected = surfaceDirection(part.type, dir);
        const radial = 1 + (particle.w - 0.5) * amplitude;
        const center = [
          part.position[0] + projected[0] * part.scale[0] * radial,
          part.position[1] + projected[1] * part.scale[1] * radial,
          part.position[2] + projected[2] * part.scale[2] * radial
        ];
        const minScale = Math.min(...part.scale);
        const radius = detailSize * minScale * (0.35 + 0.85 * particle.w);
        const tint = particle.b === 1 ? [1.08, 1.02, 0.92] : [0.88, 0.96, 1.06];
        const color = [
          clamp012(part.color[0] * tint[0]),
          clamp012(part.color[1] * tint[1]),
          clamp012(part.color[2] * tint[2])
        ];
        octahedron(center, radius, color, pos, nor, col, idx);
      }
    }
    return {
      positions: Float32Array.from(pos),
      normals: Float32Array.from(nor),
      indices: Uint32Array.from(idx),
      colors: Float32Array.from(col)
    };
  }
  function refineGeometry(spec, options = {}) {
    const refined = refineShapeSpec(spec, options);
    const surface = surfaceDetailMesh(refined.spec, options);
    const count2 = surface.positions.length / 3 / 6;
    return {
      spec: refined.spec,
      diagnostics: { ...refined.diagnostics, surfaceParticles: count2 },
      surface
    };
  }

  // packages/neural3d/src/geometry/pipeline.ts
  function specToMesh(spec, refine) {
    const refined = (refine == null ? void 0 : refine.enabled) ? refineGeometry(spec, refine) : null;
    const target = refined ? refined.spec : spec;
    const meshes = [];
    for (const part of target.parts) {
      const primitive = generatePrimitive(part.type, part.color);
      meshes.push(transformMesh2(primitive, part.position, part.scale));
    }
    const base = mergeMeshes(meshes);
    if (refined && refined.surface.positions.length > 0) {
      return mergeMeshes([base, refined.surface]);
    }
    return base;
  }
  function specToGLB(spec, name = "Neural3D", refine) {
    return encodeGLB(specToMesh(spec, refine), name);
  }

  // examples/web/src/videoLink.ts
  function need2(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`[video link] \u7F3A\u5C11\u5143\u7D20 #${id}`);
    return node;
  }
  function setupVideoLink(options) {
    const { getStage, drawFrame: drawFrame2, timelineDuration, log: log2 } = options;
    const video = need2("video-pane-el");
    const linkBtn = need2("vp-link-sync");
    const ambienceBtn = need2("vp-ambience");
    const chromaBtn = need2("vp-chroma");
    const chromaThresh = need2("vp-chroma-thresh");
    const chromaValue = need2("vp-chroma-value");
    const screenBtn = need2("vp-screen");
    const texSelectedBtn = need2("vp-tex-selected");
    const texResetBtn = need2("vp-tex-reset");
    const gen3dBtn = need2("vp-gen3d");
    const detectBtn = need2("vp-detect");
    const statusLabel = need2("vp-link-status");
    let linkOn = false;
    let ambienceOn = false;
    let chromaOn = false;
    let screenOn = false;
    let syncingFrom3D = false;
    let imageEngine = null;
    let genBusy = false;
    const sample = document.createElement("canvas");
    const sampleCtx = sample.getContext("2d", { willReadFrequently: true });
    const ambience = document.createElement("canvas");
    ambience.width = 8;
    ambience.height = 8;
    const ambienceCtx = ambience.getContext("2d", { willReadFrequently: true });
    let videoTexture = null;
    let chromaScreen;
    let virtualScreen;
    const texturedOriginals = /* @__PURE__ */ new Map();
    function ensureTexture() {
      var _a3;
      const renderer = (_a3 = getStage()) == null ? void 0 : _a3.getCore().renderer;
      if (!renderer) return void 0;
      if (!videoTexture) videoTexture = renderer.createTexture();
      return videoTexture;
    }
    function toggle(btn, on) {
      btn.classList.toggle("toggled", on);
    }
    function setStatus(text) {
      statusLabel.textContent = text;
    }
    function frameFromVideo() {
      const duration = timelineDuration();
      if (!Number.isFinite(video.duration) || video.duration <= 0 || duration <= 1) return -1;
      return Math.round(video.currentTime / video.duration * duration);
    }
    video.addEventListener("timeupdate", onVideoTimeUpdate);
    function onVideoTimeUpdate() {
      if (syncingFrom3D) {
        syncingFrom3D = false;
        return;
      }
      if (!linkOn) return;
      const frame = frameFromVideo();
      if (frame >= 1) drawFrame2(frame);
    }
    function syncFrom3D(frame) {
      if (!linkOn || syncingFrom3D) return;
      const duration = timelineDuration();
      if (!Number.isFinite(video.duration) || video.duration <= 0 || duration <= 1) return;
      const target = frame / duration * video.duration;
      if (Math.abs(video.currentTime - target) < 0.04) return;
      syncingFrom3D = true;
      video.currentTime = Math.min(video.duration - 1e-3, Math.max(0, target));
    }
    linkBtn.addEventListener("click", () => {
      linkOn = !linkOn;
      toggle(linkBtn, linkOn);
      setStatus(linkOn ? "\u8D70\u5E27\u8054\u52A8\uFF1A\u5F00\uFF08\u89C6\u9891 \u2194 3D \u65F6\u95F4\u8F74\uFF09" : "\u8D70\u5E27\u8054\u52A8\uFF1A\u5173");
      log2 == null ? void 0 : log2(linkOn ? "\u53CC\u5411\u8D70\u5E27\u8054\u52A8\u5DF2\u5F00\u542F" : "\u53CC\u5411\u8D70\u5E27\u8054\u52A8\u5DF2\u5173\u95ED");
    });
    function sampleAmbienceColor() {
      if (!ambienceCtx || video.readyState < 2) return void 0;
      try {
        ambienceCtx.drawImage(video, 0, 0, ambience.width, ambience.height);
      } catch (e) {
        return void 0;
      }
      const data = ambienceCtx.getImageData(0, 0, ambience.width, ambience.height).data;
      let r = 0;
      let g = 0;
      let b = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
      }
      const lift = (v) => Math.min(1, v / pixels / 255 * 1.6 + 0.15);
      return new Color(lift(r), lift(g), lift(b));
    }
    function chromaKeyFrame() {
      if (!sampleCtx || video.readyState < 2 || !video.videoWidth) return false;
      if (sample.width !== video.videoWidth || sample.height !== video.videoHeight) {
        sample.width = video.videoWidth;
        sample.height = video.videoHeight;
      }
      try {
        sampleCtx.drawImage(video, 0, 0);
      } catch (e) {
        return false;
      }
      const image = sampleCtx.getImageData(0, 0, sample.width, sample.height);
      const data = image.data;
      const threshold = Number(chromaThresh.value);
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (g > 60 && g > r * (1 + threshold) && g > b * (1 + threshold)) {
          data[i + 3] = 0;
        }
      }
      sampleCtx.putImageData(image, 0, 0);
      return true;
    }
    function buildScreen(name, position, scale) {
      var _a3;
      const aspect = video.videoWidth > 0 ? video.videoHeight / video.videoWidth : 0.5625;
      const geometry = GeometryFactory.plane(1, 1);
      const material = new Material({
        baseColor: "#ffffff",
        type: "standard",
        baseColorTexture: ensureTexture(),
        roughness: 1,
        metallic: 0,
        alphaMode: "blend",
        side: "double"
      });
      const mesh = new Mesh(geometry, material, name);
      mesh.transform.position.copy(position);
      mesh.transform.scale.set(scale, scale * aspect, 1);
      (_a3 = getStage()) == null ? void 0 : _a3.getCore().engine.world.root.add(mesh);
      return mesh;
    }
    function removeScreen(mesh) {
      var _a3;
      if (!mesh) return;
      (_a3 = getStage()) == null ? void 0 : _a3.getCore().engine.world.root.remove(mesh);
    }
    function applyTextureToMesh(mesh) {
      const texture = ensureTexture();
      if (!texture) return;
      if (!texturedOriginals.has(mesh)) texturedOriginals.set(mesh, mesh.material.clone());
      mesh.material.baseColorTexture = texture;
      mesh.material.emissive.set(1, 1, 1);
      mesh.material.emissiveIntensity = 0.65;
      mesh.material.markDirty();
    }
    function resetTexturedMeshes() {
      for (const [mesh, original] of texturedOriginals) {
        mesh.material.baseColorTexture = original.baseColorTexture;
        mesh.material.emissive.copy(original.emissive);
        mesh.material.emissiveIntensity = original.emissiveIntensity;
        mesh.material.markDirty();
      }
      texturedOriginals.clear();
    }
    texSelectedBtn.addEventListener("click", () => {
      var _a3;
      const stage2 = getStage();
      if (!stage2) return;
      const selection = stage2.getSelected();
      if (!selection) {
        log2 == null ? void 0 : log2("\u8BF7\u5148\u5728 3D \u89C6\u53E3\u70B9\u9009\u4E00\u4E2A\u7269\u4F53", "warn");
        return;
      }
      const mesh = (_a3 = stage2.getCore().currentLayers().find(
        (layer) => layer.name === selection.label
      )) == null ? void 0 : _a3.node;
      if (!mesh) {
        log2 == null ? void 0 : log2(`\u672A\u627E\u5230\u9009\u4E2D\u7269\u4F53\u5BF9\u5E94\u7684\u7F51\u683C\uFF1A${selection.label}`, "warn");
        return;
      }
      applyTextureToMesh(mesh);
      log2 == null ? void 0 : log2(`\u5DF2\u628A\u89C6\u9891\u8D34\u5230\u300C${selection.label}\u300D`);
    });
    texResetBtn.addEventListener("click", () => {
      resetTexturedMeshes();
      log2 == null ? void 0 : log2("\u5DF2\u6062\u590D\u88AB\u8D34\u56FE\u7269\u4F53\u7684\u539F\u6750\u8D28");
    });
    screenBtn.addEventListener("click", () => {
      screenOn = !screenOn;
      toggle(screenBtn, screenOn);
      if (screenOn) {
        if (!virtualScreen) {
          virtualScreen = buildScreen("virtual-screen", new Vec3(0, 1.8, -5.2), 6.4);
        }
        virtualScreen.visible = true;
        log2 == null ? void 0 : log2("\u865A\u62DF\u5C4F\u5E55\u5DF2\u5F00\u542F\uFF1A\u89C6\u9891\u5B9E\u65F6\u8D34\u5728 3D \u573A\u666F\u4E2D\u7684\u5927\u5C4F\u4E0A");
      } else if (virtualScreen) {
        virtualScreen.visible = false;
        log2 == null ? void 0 : log2("\u865A\u62DF\u5C4F\u5E55\u5DF2\u5173\u95ED");
      }
    });
    chromaBtn.addEventListener("click", () => {
      chromaOn = !chromaOn;
      toggle(chromaBtn, chromaOn);
      if (chromaOn) {
        if (!chromaScreen) {
          chromaScreen = buildScreen("chroma-backdrop", new Vec3(0, 2.6, -9), 14);
        }
        chromaScreen.visible = true;
        log2 == null ? void 0 : log2("\u7EFF\u5E55\u5408\u6210\u5DF2\u5F00\u542F\uFF1A\u89C6\u9891\u53BB\u7EFF\u5E55\u540E\u94FA\u5728\u573A\u666F\u540E\u65B9");
      } else if (chromaScreen) {
        chromaScreen.visible = false;
        log2 == null ? void 0 : log2("\u7EFF\u5E55\u5408\u6210\u5DF2\u5173\u95ED");
      }
    });
    chromaThresh.addEventListener("input", () => {
      chromaValue.textContent = Number(chromaThresh.value).toFixed(2);
    });
    async function loadGenWeights() {
      if (imageEngine) return true;
      try {
        const res = await fetch("/neural3d/image.nbw");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        imageEngine = NeuralEngine.fromWeights(new Uint8Array(await res.arrayBuffer()));
        log2 == null ? void 0 : log2(`\u56FE\u751F3D \u6743\u91CD\u52A0\u8F7D\u6210\u529F\uFF08${imageEngine.info.paramCount.toLocaleString()} \u53C2\u6570\uFF09`);
        return true;
      } catch (error) {
        log2 == null ? void 0 : log2(`\u56FE\u751F3D \u6743\u91CD\u4E0D\u53EF\u7528\uFF08/neural3d/image.nbw\uFF09\uFF1A${String(error)}`, "error");
        return false;
      }
    }
    gen3dBtn.addEventListener("click", () => {
      if (genBusy) return;
      if (video.readyState < 2 || !video.videoWidth) {
        log2 == null ? void 0 : log2("\u5C1A\u672A\u8F7D\u5165\u53EF\u622A\u53D6\u7684\u89C6\u9891", "warn");
        return;
      }
      genBusy = true;
      gen3dBtn.disabled = true;
      setStatus("\u622A\u5E27\u751F\u6210 3D\uFF1A\u63A8\u7406\u4E2D\u2026");
      void (async () => {
        try {
          if (!await loadGenWeights() || !imageEngine) throw new Error("\u56FE\u751F3D \u6743\u91CD\u672A\u52A0\u8F7D");
          const w = video.videoWidth;
          const h = video.videoHeight;
          const frameCanvas = document.createElement("canvas");
          frameCanvas.width = 256;
          frameCanvas.height = 256;
          const g = frameCanvas.getContext("2d");
          if (!g) throw new Error("canvas 2d \u4E0A\u4E0B\u6587\u4E0D\u53EF\u7528");
          g.drawImage(video, 0, 0, 256, 256);
          const data = g.getImageData(0, 0, 256, 256);
          const spec = imageEngine.imageToSpec({
            width: data.width,
            height: data.height,
            rgba: new Uint8Array(data.data.buffer)
          });
          const glb = specToGLB(spec, "video-frame");
          const stage2 = getStage();
          if (!stage2) throw new Error("3D \u821E\u53F0\u5C1A\u672A\u5C31\u7EEA");
          const model = await loadGltf(glb.bytes.slice().buffer, stage2.getCore().renderer);
          stage2.getCore().showExternalModel(model.root);
          log2 == null ? void 0 : log2(`\u622A\u5E27\u751F\u6210 3D \u5B8C\u6210\uFF1A${spec.parts.length} \u90E8\u4EF6 \xB7 ${glb.triangles} \u4E09\u89D2\u5F62\uFF0C\u5DF2\u88C5\u5165\u821E\u53F0`);
          setStatus("\u622A\u5E27\u751F\u6210 3D\uFF1A\u5B8C\u6210");
        } catch (error) {
          log2 == null ? void 0 : log2(`\u622A\u5E27\u751F\u6210 3D \u5931\u8D25\uFF1A${String(error)}`, "error");
          setStatus("\u622A\u5E27\u751F\u6210 3D\uFF1A\u5931\u8D25");
        } finally {
          genBusy = false;
          gen3dBtn.disabled = false;
        }
      })();
    });
    const DET_W = 128;
    const DET_H = 72;
    const CELL = 8;
    const detectedAnims = [];
    function seekTo(time) {
      return new Promise((resolve, reject) => {
        const done2 = () => {
          video.removeEventListener("seeked", done2);
          requestAnimationFrame(() => resolve());
        };
        video.addEventListener("seeked", done2);
        try {
          video.currentTime = Math.min(video.duration - 0.01, Math.max(0, time));
        } catch (error) {
          video.removeEventListener("seeked", done2);
          reject(error);
        }
      });
    }
    async function sampleFrames(count2) {
      const wasTime = video.currentTime;
      const wasPlaying = !video.paused;
      if (wasPlaying) video.pause();
      const frames = [];
      for (let i = 0; i < count2; i++) {
        await seekTo((i + 0.5) / count2 * video.duration);
        const c = document.createElement("canvas");
        c.width = DET_W;
        c.height = DET_H;
        const g = c.getContext("2d", { willReadFrequently: true });
        if (!g) throw new Error("canvas 2d \u4E0A\u4E0B\u6587\u4E0D\u53EF\u7528");
        g.drawImage(video, 0, 0, DET_W, DET_H);
        frames.push(c);
      }
      await seekTo(wasTime);
      if (wasPlaying) void video.play().catch(() => void 0);
      return frames;
    }
    function detectMotionRegions(frames, maxCount) {
      const g0 = frames[0].getContext("2d");
      if (!g0) return [];
      const bg = g0.getImageData(0, 0, DET_W, DET_H).data;
      const acc = new Float32Array(DET_W * DET_H * 3);
      const datas = [bg];
      for (let f = 1; f < frames.length; f++) {
        const g = frames[f].getContext("2d");
        if (!g) continue;
        const d = g.getImageData(0, 0, DET_W, DET_H).data;
        datas.push(d);
        for (let p = 0, q = 0; p < d.length; p += 4, q += 3) {
          acc[q] += d[p];
          acc[q + 1] += d[p + 1];
          acc[q + 2] += d[p + 2];
        }
      }
      const n = datas.length;
      const cols = DET_W / CELL;
      const rows = DET_H / CELL;
      const cellHits = new Uint8Array(cols * rows);
      const cellCount = CELL * CELL;
      for (const d of datas) {
        for (let y = 0; y < DET_H; y++) {
          for (let x = 0; x < DET_W; x++) {
            const p = (y * DET_W + x) * 4;
            const q = (y * DET_W + x) * 3;
            const br = acc[q] / n;
            const bgc = acc[q + 1] / n;
            const bb = acc[q + 2] / n;
            const diff = Math.abs(d[p] - br) + Math.abs(d[p + 1] - bgc) + Math.abs(d[p + 2] - bb);
            if (diff > 110) cellHits[Math.floor(y / CELL) * cols + Math.floor(x / CELL)]++;
          }
        }
      }
      const visited = new Uint8Array(cols * rows);
      const regions = [];
      for (let idx = 0; idx < cellHits.length; idx++) {
        if (visited[idx] || cellHits[idx] < cellCount * 0.35) continue;
        const stack = [idx];
        visited[idx] = 1;
        let minX = cols;
        let maxX = -1;
        let minY = rows;
        let maxY = -1;
        let score = 0;
        while (stack.length > 0) {
          const cur = stack.pop();
          score += cellHits[cur];
          const cx = cur % cols;
          const cy = Math.floor(cur / cols);
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
            const ni = ny * cols + nx;
            if (!visited[ni] && cellHits[ni] >= cellCount * 0.35) {
              visited[ni] = 1;
              stack.push(ni);
            }
          }
        }
        const w = (maxX - minX + 1) * CELL;
        const h = (maxY - minY + 1) * CELL;
        if (w >= 16 && h >= 16) regions.push({ x: minX * CELL, y: minY * CELL, w, h, score });
      }
      return regions.sort((a, b) => b.w * b.h - a.w * a.h).slice(0, maxCount);
    }
    function cropRegion(frame, box2) {
      const pad = 2;
      const size = Math.max(box2.w, box2.h) + pad * 2;
      const cx = box2.x + box2.w / 2;
      const cy = box2.y + box2.h / 2;
      const sx = Math.min(DET_W, Math.max(0, cx - size / 2));
      const sy = Math.min(DET_H, Math.max(0, cy - size / 2));
      const sw = Math.min(DET_W - sx, size);
      const sh = Math.min(DET_H - sy, size);
      const g = frame.getContext("2d");
      if (!g) throw new Error("canvas 2d \u4E0A\u4E0B\u6587\u4E0D\u53EF\u7528");
      const data = g.getImageData(Math.floor(sx), Math.floor(sy), Math.max(1, Math.floor(sw)), Math.max(1, Math.floor(sh)));
      return { width: data.width, height: data.height, rgba: new Uint8Array(data.data.buffer) };
    }
    async function detectAndAnimate() {
      const stage2 = getStage();
      if (!stage2) throw new Error("3D \u821E\u53F0\u5C1A\u672A\u5C31\u7EEA");
      if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error("\u5C1A\u672A\u8F7D\u5165\u89C6\u9891");
      if (!await loadGenWeights() || !imageEngine) throw new Error("\u56FE\u751F3D \u6743\u91CD\u672A\u52A0\u8F7D");
      const core = stage2.getCore();
      setStatus("\u8BC6\u522B\u4E2D\uFF1A\u91C7\u6837\u89C6\u9891\u5E27\u2026");
      const frames = await sampleFrames(6);
      setStatus("\u8BC6\u522B\u4E2D\uFF1A\u68C0\u6D4B\u8FD0\u52A8\u533A\u57DF\u2026");
      const regions = detectMotionRegions(frames, 3);
      if (regions.length === 0) {
        log2 == null ? void 0 : log2("\u672A\u68C0\u6D4B\u5230\u660E\u663E\u8FD0\u52A8\u7684\u7269\u4F53/\u4EBA\u7269\uFF08\u753B\u9762\u8FD1\u4F3C\u9759\u6B62\u6216\u5DEE\u5F02\u8FC7\u5C0F\uFF09", "warn");
        setStatus("\u8BC6\u522B\u751F\u6210\u52A8\u753B\uFF1A\u672A\u68C0\u6D4B\u5230\u76EE\u6807");
        return;
      }
      log2 == null ? void 0 : log2(`\u68C0\u6D4B\u5230 ${regions.length} \u4E2A\u8FD0\u52A8\u533A\u57DF\uFF08\u7269\u4F53/\u4EBA\u7269\uFF09\uFF0C\u9010\u4E2A\u751F\u6210 3D \u6A21\u578B\u2026`);
      const wrapper = new Node("video-detected");
      for (let i = 0; i < regions.length; i++) {
        setStatus(`\u8BC6\u522B\u4E2D\uFF1A\u751F\u6210\u6A21\u578B ${i + 1}/${regions.length}\u2026`);
        const img = cropRegion(frames[Math.min(frames.length - 1, 2 + i)], regions[i]);
        const spec = imageEngine.imageToSpec(img);
        const glb = specToGLB(spec, `detect-${i + 1}`);
        const model = await loadGltf(glb.bytes.slice().buffer, core.renderer);
        const x = (i - (regions.length - 1) / 2) * 2.2;
        model.root.transform.position.set(x, 0.9, 0);
        model.root.transform.scale.set(0.7, 0.7, 0.7);
        wrapper.add(model.root);
        detectedAnims.push({ root: model.root, phase: i * 1.7, baseY: 0.9, elapsed: 0 });
        log2 == null ? void 0 : log2(`\u533A\u57DF ${i + 1}\uFF1A${spec.parts.length} \u90E8\u4EF6 \xB7 ${glb.triangles} \u4E09\u89D2\u5F62`);
      }
      core.showExternalModel(wrapper);
      setStatus(`\u8BC6\u522B\u751F\u6210\u52A8\u753B\uFF1A\u5B8C\u6210\uFF08${regions.length} \u4E2A\u6A21\u578B\uFF09`);
      log2 == null ? void 0 : log2(`\u5DF2\u628A ${regions.length} \u4E2A\u8BC6\u522B\u6A21\u578B\u653E\u5165 3D \u573A\u666F\u5E76\u5F00\u59CB\u5F85\u673A\u52A8\u753B`);
    }
    detectBtn.addEventListener("click", () => {
      if (detectBtn.disabled) return;
      detectBtn.disabled = true;
      setStatus("\u8BC6\u522B\u751F\u6210\u52A8\u753B\uFF1A\u8FDB\u884C\u4E2D\u2026");
      void detectAndAnimate().catch((error) => {
        log2 == null ? void 0 : log2(`\u8BC6\u522B\u751F\u6210\u52A8\u753B\u5931\u8D25\uFF1A${String(error)}`, "error");
        setStatus("\u8BC6\u522B\u751F\u6210\u52A8\u753B\uFF1A\u5931\u8D25");
      }).finally(() => {
        detectBtn.disabled = false;
      });
    });
    let lastAmbience = 0;
    let lastTexture = 0;
    let raf = 0;
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const stage2 = getStage();
      if (!stage2) return;
      const core = stage2.getCore();
      tryBindAnim();
      if (ambienceOn && now - lastAmbience > 120) {
        lastAmbience = now;
        const color = sampleAmbienceColor();
        if (color) {
          core.pointLight.color.lerp(color, 0.55);
          core.keyLightNode.light.color.lerp(color, 0.35);
        }
      }
      if ((chromaOn || screenOn || texturedOriginals.size > 0) && now - lastTexture > 50) {
        lastTexture = now;
        const texture = ensureTexture();
        if (texture && video.readyState >= 2 && video.videoWidth) {
          if (chromaOn && chromaKeyFrame()) {
            texture.fromImage(sample, { filter: "linear", wrap: "clamp", flipY: true });
          } else {
            texture.fromImage(video, { filter: "linear", wrap: "clamp", flipY: true });
          }
        }
      }
    }
    raf = requestAnimationFrame(tick);
    let animUnsub;
    function tryBindAnim() {
      var _a3;
      const engine2 = (_a3 = getStage()) == null ? void 0 : _a3.getCore().engine;
      if (!engine2 || animUnsub) return;
      animUnsub = engine2.onUpdate((deltaTime) => {
        for (const anim of detectedAnims) {
          anim.elapsed += deltaTime;
          anim.root.transform.position.y = anim.baseY + Math.sin(anim.elapsed * 2 + anim.phase) * 0.12;
          anim.root.transform.rotateY(deltaTime * 0.5);
        }
      });
    }
    ambienceBtn.addEventListener("click", () => {
      var _a3;
      ambienceOn = !ambienceOn;
      toggle(ambienceBtn, ambienceOn);
      if (!ambienceOn) {
        const core = (_a3 = getStage()) == null ? void 0 : _a3.getCore();
        if (core) {
          core.pointLight.color.set(1, 0.96, 0.9);
          core.keyLightNode.light.color.set(1, 0.97, 0.92);
        }
      }
      setStatus(ambienceOn ? "\u6C1B\u56F4\u706F\uFF1A\u5F00\uFF08\u89C6\u9891\u753B\u9762\u6620\u5C04\u706F\u5149\u989C\u8272\uFF09" : "\u6C1B\u56F4\u706F\uFF1A\u5173\uFF08\u5DF2\u6062\u590D\u706F\u5149\uFF09");
      log2 == null ? void 0 : log2(ambienceOn ? "\u89C6\u9891\u6C1B\u56F4\u706F\u5DF2\u5F00\u542F" : "\u89C6\u9891\u6C1B\u56F4\u706F\u5DF2\u5173\u95ED\uFF0C\u706F\u5149\u5DF2\u6062\u590D");
    });
    setStatus("\u5F85\u547D\uFF1A\u8F7D\u5165\u89C6\u9891\u540E\u53EF\u5F00\u542F\u8054\u52A8 / \u6C1B\u56F4\u706F / \u7EFF\u5E55 / \u8D34\u5C4F / \u622A\u5E27\u751F\u6210");
    return {
      syncFrom3D,
      dispose() {
        if (raf) cancelAnimationFrame(raf);
        animUnsub == null ? void 0 : animUnsub();
        video.removeEventListener("timeupdate", onVideoTimeUpdate);
        removeScreen(virtualScreen);
        removeScreen(chromaScreen);
        videoTexture == null ? void 0 : videoTexture.dispose();
      }
    };
  }

  // examples/web/src/videoMotion.ts
  function need3(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`[video motion] \u7F3A\u5C11\u5143\u7D20 #${id}`);
    return node;
  }
  var JOINT_IDS = [0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
  var BONES = [
    [1, 2],
    [1, 7],
    [2, 8],
    [7, 8],
    [1, 3],
    [3, 5],
    [2, 4],
    [4, 6],
    [7, 9],
    [9, 11],
    [8, 10],
    [10, 12]
  ];
  var PART_DEFS = [
    { name: "\u8EAF\u5E72", a: [1, 2], b: [7, 8], widthK: 1.25, zoff: 0 },
    { name: "\u5DE6\u4E0A\u81C2", a: 1, b: 3, widthK: 0.3, zoff: 0.012 },
    { name: "\u53F3\u4E0A\u81C2", a: 2, b: 4, widthK: 0.3, zoff: 0.012 },
    { name: "\u5DE6\u524D\u81C2", a: 3, b: 5, widthK: 0.3, zoff: 0.02 },
    { name: "\u53F3\u524D\u81C2", a: 4, b: 6, widthK: 0.3, zoff: 0.02 },
    { name: "\u5DE6\u5927\u817F", a: 7, b: 9, widthK: 0.3, zoff: -0.012 },
    { name: "\u53F3\u5927\u817F", a: 8, b: 10, widthK: 0.3, zoff: -0.012 },
    { name: "\u5DE6\u5C0F\u817F", a: 9, b: 11, widthK: 0.3, zoff: -0.02 },
    { name: "\u53F3\u5C0F\u817F", a: 10, b: 12, widthK: 0.3, zoff: -0.02 },
    { name: "\u5934\u90E8", head: true, zoff: 0.03 }
  ];
  function setupVideoMotion(options) {
    const { getStage, log: log2 } = options;
    const video = need3("video-pane-el");
    const motionBtn = need3("vp-motion");
    const partsBtn = need3("vp-parts");
    const statusLabel = need3("vp-link-status");
    let detector = null;
    let busy = false;
    let tracks = [];
    let motionRoot;
    let animUnsub;
    let fallbackClock = 0;
    let partsMode = false;
    function setStatus(text) {
      statusLabel.textContent = text;
    }
    function loadScript(src) {
      return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[data-vsrc="${src}"]`);
        if (existing) {
          resolve();
          return;
        }
        const s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.dataset.vsrc = src;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error(`\u811A\u672C\u52A0\u8F7D\u5931\u8D25\uFF1A${src}`));
        document.head.appendChild(s);
      });
    }
    async function ensureModels() {
      if (detector) return;
      setStatus("AI \u6A21\u578B\u52A0\u8F7D\u4E2D\uFF08TF.js ~3 MB + \u6743\u91CD 9.5 MB\uFF09\u2026");
      await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js");
      await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js");
      await window.tf.setBackend("webgl").catch(() => window.tf.setBackend("cpu"));
      await window.tf.ready();
      detector = await window.poseDetection.createDetector(
        window.poseDetection.SupportedModels.MoveNet,
        {
          modelType: window.poseDetection.movenet.modelType.MULTIPOSE_LIGHTNING,
          modelUrl: "./ai-models/movenet-multipose.json",
          minPoseScore: 0.1,
          enableSmoothing: true
        }
      );
      log2 == null ? void 0 : log2("AI \u6A21\u578B\u5C31\u7EEA\uFF1AMoveNet Multipose\uFF08\u672C\u5730\u6743\u91CD + \u672C\u5730\u63A8\u7406\uFF09");
    }
    function seekVideoTo(time) {
      return new Promise((resolve) => {
        const done2 = () => {
          video.removeEventListener("seeked", done2);
          requestAnimationFrame(() => resolve());
        };
        video.addEventListener("seeked", done2);
        video.currentTime = Math.min(video.duration - 0.01, Math.max(0, time));
      });
    }
    async function sampleFrames(count2, width) {
      const wasTime = video.currentTime;
      const wasPlaying = !video.paused;
      if (wasPlaying) video.pause();
      const height = Math.max(
        64,
        Math.min(256, Math.round(width * (video.videoHeight || 9) / (video.videoWidth || 16)))
      );
      const out = [];
      const D = video.duration;
      let start = 0;
      let span = D;
      if (D > 20) {
        span = Math.min(12, D * 0.3);
        start = D * 0.25;
      }
      for (let i = 0; i < count2; i++) {
        const t = start + (i + 0.5) / count2 * span;
        await seekVideoTo(t);
        const c = document.createElement("canvas");
        c.width = width;
        c.height = height;
        const g = c.getContext("2d", { willReadFrequently: true });
        if (!g) throw new Error("canvas 2d \u4E0A\u4E0B\u6587\u4E0D\u53EF\u7528");
        g.drawImage(video, 0, 0, width, height);
        out.push({ t, canvas: c });
      }
      await seekVideoTo(wasTime);
      if (wasPlaying) void video.play().catch(() => void 0);
      return out;
    }
    function iou(a, b) {
      const x1 = Math.max(a[0], b[0]);
      const y1 = Math.max(a[1], b[1]);
      const x2 = Math.min(a[0] + a[2], b[0] + b[2]);
      const y2 = Math.min(a[1] + a[3], b[1] + b[3]);
      const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
      return inter / (a[2] * a[3] + b[2] * b[3] - inter || 1);
    }
    const WORLD_W = 7;
    function poseBox(pose, fw, fh) {
      var _a3;
      const kps = ((_a3 = pose.keypoints) != null ? _a3 : []).filter((kp) => {
        var _a4;
        return ((_a4 = kp.score) != null ? _a4 : 0) >= 0.2;
      });
      if (kps.length >= 2) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const kp of kps) {
          x0 = Math.min(x0, kp.x);
          y0 = Math.min(y0, kp.y);
          x1 = Math.max(x1, kp.x);
          y1 = Math.max(y1, kp.y);
        }
        return [x0, y0, x1 - x0, y1 - y0];
      }
      const b = pose.box;
      if (!b) return [0, 0, fw, fh];
      const landscape = fw > fh;
      const resW = landscape ? 256 : Math.round(256 * fw / fh);
      const resH = landscape ? Math.round(256 * fh / fw) : 256;
      const padW = Math.ceil(resW / 32) * 32;
      const padH = Math.ceil(resH / 32) * 32;
      const sx = padW * fw / resW;
      const sy = padH * fh / resH;
      return [b.xMin * sx, b.yMin * sy, b.width * sx, b.height * sy];
    }
    function makeKey(fi, pose, t, fw, fh) {
      const box2 = poseBox(pose, fw, fh);
      const cx = box2[0] + box2[2] / 2;
      const scale = Math.min(1.4, box2[3] / fh);
      const joints = new Float32Array(JOINT_IDS.length * 3).fill(NaN);
      if (pose.keypoints) {
        pose.keypoints.forEach((kp, id) => {
          var _a3;
          const slot = JOINT_IDS.indexOf(id);
          if (slot < 0 || ((_a3 = kp.score) != null ? _a3 : 0) < 0.2) return;
          const o = slot * 3;
          joints[o] = (kp.x - cx) / fw * WORLD_W;
          joints[o + 1] = (1 - kp.y / fh) * 1.75;
          joints[o + 2] = 0;
        });
      }
      return {
        t,
        x: cx / fw * WORLD_W - WORLD_W / 2,
        z: 3.5 - Math.min(1, scale * 1.6) * 5.5,
        joints
      };
    }
    function estimateCameraMotion(frames, personBoxes) {
      const FW = frames[0].canvas.width;
      const FH = frames[0].canvas.height;
      const BW = 40;
      const shifts = [];
      const data = [];
      for (const f of frames) {
        const g = f.canvas.getContext("2d");
        if (!g) return shifts;
        data.push(g.getImageData(0, 0, FW, FH));
      }
      for (let i = 0; i < frames.length - 1; i++) {
        const a = data[i];
        const b = data[i + 1];
        const dxs = [];
        const dys = [];
        for (let by = 0; by + BW <= FH; by += BW) {
          for (let bx = 0; bx + BW <= FW; bx += BW) {
            const overlaps = personBoxes.some(
              (p) => bx < p[0] + p[2] && bx + BW > p[0] && by < p[1] + p[3] && by + BW > p[1]
            );
            if (overlaps) continue;
            let bestScore = Infinity;
            let bestDx = 0;
            let bestDy = 0;
            for (let dy = -10; dy <= 10; dy += 2) {
              for (let dx = -10; dx <= 10; dx += 2) {
                let score = 0;
                for (let y = 2; y < BW; y += 6) {
                  for (let x = 2; x < BW; x += 6) {
                    const pa = ((by + y) * FW + bx + x) * 4;
                    const pb = ((by + y + dy) * FW + bx + x + dx) * 4;
                    score += Math.abs(a.data[pa] - b.data[pb]);
                  }
                }
                if (score < bestScore) {
                  bestScore = score;
                  bestDx = dx;
                  bestDy = dy;
                }
              }
            }
            dxs.push(bestDx);
            dys.push(bestDy);
          }
        }
        const median = (arr) => {
          if (arr.length === 0) return 0;
          const s = arr.slice().sort((m, n) => m - n);
          return s[Math.floor(s.length / 2)];
        };
        shifts.push({ t: frames[i + 1].t, dx: median(dxs), dy: median(dys) });
      }
      return shifts;
    }
    const TRACK_COLORS = ["#ff8856", "#56b4ff", "#7ee081", "#e07ee0", "#e0d47e", "#7ee0d4"];
    const JOINT_R = 0.055;
    const BONE_T = 0.055;
    function meshFor2(geometry, color, name) {
      return new Mesh(geometry, new Material({ baseColor: color, roughness: 0.85 }), name);
    }
    function buildAvatar(index) {
      const color = TRACK_COLORS[index % TRACK_COLORS.length];
      const root = new Node(`avatar-${index + 1}`);
      const body = meshFor2(GeometryFactory.cylinder(0.16, 0.2, 0.95), color, `avatar-body-${index + 1}`);
      body.transform.setPosition(0, 0.52, 0);
      root.add(body);
      const head = meshFor2(GeometryFactory.sphere(0.13), "#f5d6b8", `avatar-head-${index + 1}`);
      head.transform.setPosition(0, 1.18, 0);
      root.add(head);
      const jointMeshes = [];
      for (let j = 0; j < JOINT_IDS.length; j++) {
        const m = meshFor2(GeometryFactory.sphere(JOINT_R), "#2c3444", `avatar-joint-${index + 1}-${j}`);
        m.visible = false;
        root.add(m);
        jointMeshes.push(m);
      }
      const boneMeshes = [];
      for (const [a, b] of BONES) {
        const m = meshFor2(GeometryFactory.box({ width: 1, height: BONE_T, depth: BONE_T }), color, `avatar-bone-${index + 1}-${a}-${b}`);
        m.visible = false;
        root.add(m);
        boneMeshes.push({ mesh: m, a, b });
      }
      return { keys: [], root, jointMeshes, boneMeshes, color, partUpdaters: [], textures: [] };
    }
    function placeBone(bone, joints) {
      const ax = joints[bone.a * 3];
      const ay = joints[bone.a * 3 + 1];
      const az = joints[bone.a * 3 + 2];
      const bx = joints[bone.b * 3];
      const by = joints[bone.b * 3 + 1];
      const bz = joints[bone.b * 3 + 2];
      const dx = bx - ax;
      const dy = by - ay;
      const dz = bz - az;
      const len = Math.hypot(dx, dy, dz);
      if (Number.isNaN(len) || len < 0.01) {
        bone.mesh.visible = false;
        return;
      }
      bone.mesh.visible = true;
      bone.mesh.transform.setPosition((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      bone.mesh.transform.scale.set(len, 1, 1);
      const rz = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
      const ry = Math.atan2(-dz, dx) * 180 / Math.PI;
      bone.mesh.transform.setEuler(0, ry, rz);
    }
    function endWorld(ref, joints) {
      if (typeof ref === "number") return [joints[ref * 3], joints[ref * 3 + 1]];
      const a = ref[0] * 3;
      const b = ref[1] * 3;
      return [(joints[a] + joints[b]) / 2, (joints[a + 1] + joints[b + 1]) / 2];
    }
    function endPx(ref, P) {
      if (typeof ref === "number") return P(ref);
      const a = P(ref[0]);
      const b = P(ref[1]);
      if (!a || !b) return void 0;
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }
    function removeBackground(g, width, height) {
      if (width < 3 || height < 3) return;
      const img = g.getImageData(0, 0, width, height);
      const d = img.data;
      const border = [];
      for (let x = 0; x < width; x++) {
        border.push(x, (height - 1) * width + x);
      }
      for (let y = 0; y < height; y++) {
        border.push(y * width, y * width + width - 1);
      }
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (const i of border) {
        sr += d[i * 4];
        sg += d[i * 4 + 1];
        sb += d[i * 4 + 2];
      }
      sr /= border.length;
      sg /= border.length;
      sb /= border.length;
      const tol2 = 40 * 40 * 3;
      const visited = new Uint8Array(width * height);
      const ref = new Float32Array(width * height * 3);
      const queue = [];
      for (const i of border) {
        const p = i * 4;
        const dr = d[p] - sr;
        const dg = d[p + 1] - sg;
        const db = d[p + 2] - sb;
        if (dr * dr + dg * dg + db * db > tol2 * 0.5) continue;
        visited[i] = 1;
        ref[i * 3] = d[p];
        ref[i * 3 + 1] = d[p + 1];
        ref[i * 3 + 2] = d[p + 2];
        queue.push(i);
      }
      let head = 0;
      while (head < queue.length) {
        const i = queue[head++];
        const ri = i * 3;
        const x = i % width;
        const y = (i - x) / width;
        for (let k = 0; k < 4; k++) {
          const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0);
          const ny = y + (k === 2 ? -1 : k === 3 ? 1 : 0);
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const ni = ny * width + nx;
          if (visited[ni]) continue;
          const p = ni * 4;
          const dr = d[p] - ref[ri];
          const dg = d[p + 1] - ref[ri + 1];
          const db = d[p + 2] - ref[ri + 2];
          if (dr * dr + dg * dg + db * db > tol2) continue;
          visited[ni] = 1;
          ref[ni * 3] = ref[ri];
          ref[ni * 3 + 1] = ref[ri + 1];
          ref[ni * 3 + 2] = ref[ri + 2];
          d[p + 3] = 0;
          queue.push(ni);
        }
      }
      g.putImageData(img, 0, 0);
    }
    function cutPart(frame, ax, ay, bx, by, widthPx, round) {
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy);
      const w = Math.max(4, Math.ceil(widthPx));
      const c = document.createElement("canvas");
      c.width = Math.max(w, Math.ceil(len) + w);
      c.height = w;
      const g = c.getContext("2d", { willReadFrequently: true });
      if (!g) return c;
      g.translate(w / 2, w / 2);
      g.rotate(Math.atan2(dy, dx));
      g.drawImage(frame, -ax, -ay);
      g.globalCompositeOperation = "destination-in";
      g.beginPath();
      if (round) {
        g.arc(0, 0, w / 2, 0, Math.PI * 2);
      } else {
        const r = w / 2;
        g.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5);
        g.arc(len, 0, r, Math.PI * 1.5, Math.PI / 2);
        g.closePath();
      }
      g.fill();
      removeBackground(g, c.width, c.height);
      return c;
    }
    async function buildPartsForTrack(track, index, source, fw, fh) {
      var _a3, _b, _c;
      const renderer = (_a3 = getStage()) == null ? void 0 : _a3.getCore().renderer;
      if (!renderer) return 0;
      const kps = (_b = source.pose) == null ? void 0 : _b.keypoints;
      if (!kps) return 0;
      const wasTime = video.currentTime;
      const wasPlaying = !video.paused;
      if (wasPlaying) video.pause();
      try {
        await seekVideoTo(source.t);
        const W = video.videoWidth;
        const H = video.videoHeight;
        if (!W || !H) return 0;
        const frame = document.createElement("canvas");
        frame.width = W;
        frame.height = H;
        const fg = frame.getContext("2d", { willReadFrequently: true });
        if (!fg) return 0;
        fg.drawImage(video, 0, 0, W, H);
        const k = W / fw;
        const P = (slot) => {
          var _a4;
          const kp = kps[JOINT_IDS[slot]];
          if (!kp || ((_a4 = kp.score) != null ? _a4 : 0) < 0.2) return void 0;
          return [kp.x, kp.y];
        };
        const ls = P(1);
        const rs = P(2);
        if (!ls || !rs) return 0;
        const shoulderW = Math.hypot(rs[0] - ls[0], rs[1] - ls[1]);
        if (shoulderW < 2) return 0;
        const hipM = endPx([7, 8], P);
        const shoulderM = endPx([1, 2], P);
        if (!hipM || !shoulderM) return 0;
        const torsoLen = Math.hypot(hipM[0] - shoulderM[0], hipM[1] - shoulderM[1]);
        const unit = 1.75 / fh;
        let built = 0;
        for (const def of PART_DEFS) {
          try {
            let canvas2;
            let baseLen = 0;
            let partW;
            if (def.head) {
              const nose = P(0);
              if (!nose) continue;
              const r = Math.max(6, torsoLen * 0.4);
              partW = r * 2;
              canvas2 = cutPart(frame, nose[0] * k, (nose[1] - r * 0.25) * k, nose[0] * k, (nose[1] - r * 0.25) * k, partW * k, true);
            } else {
              const pa = endPx(def.a, P);
              const pb = endPx(def.b, P);
              if (!pa || !pb) continue;
              baseLen = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
              if (baseLen < 2) continue;
              partW = Math.max(shoulderW * ((_c = def.widthK) != null ? _c : 0.3), baseLen * 0.12);
              canvas2 = cutPart(frame, pa[0] * k, pa[1] * k, pb[0] * k, pb[1] * k, partW * k, false);
            }
            const texture = renderer.createTexture().fromImage(canvas2, { filter: "linear", wrap: "clamp", flipY: true, generateMipmaps: false });
            const material = new Material({
              baseColor: "#ffffff",
              type: "standard",
              baseColorTexture: texture,
              roughness: 1,
              metallic: 0,
              alphaMode: "blend",
              side: "double",
              depthWrite: false
            });
            const geometry = def.head ? GeometryFactory.plane(partW * unit, partW * unit) : GeometryFactory.plane((baseLen + partW) * unit, partW * unit);
            const mesh = new Mesh(geometry, material, `avatar-part-${index + 1}-${def.name}`);
            mesh.visible = false;
            track.root.add(mesh);
            track.textures.push(texture);
            track.partUpdaters.push((joints) => {
              if (!joints) {
                mesh.visible = false;
                return;
              }
              if (def.head) {
                const nx = joints[0];
                const ny = joints[1];
                if (Number.isNaN(nx)) {
                  mesh.visible = false;
                  return;
                }
                mesh.visible = true;
                mesh.transform.setPosition(nx, ny, def.zoff);
                mesh.transform.markDirty();
                return;
              }
              const pa = endWorld(def.a, joints);
              const pb = endWorld(def.b, joints);
              const dx = pb[0] - pa[0];
              const dy = pb[1] - pa[1];
              const len = Math.hypot(dx, dy);
              if (Number.isNaN(len) || len < 0.01) {
                mesh.visible = false;
                return;
              }
              mesh.visible = true;
              mesh.transform.setPosition((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, def.zoff);
              mesh.transform.scale.set(len / Math.max(1e-3, baseLen * unit), 1, 1);
              const rz = Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI;
              const ry = Math.atan2(0, dx) * 180 / Math.PI;
              mesh.transform.setEuler(0, ry, rz);
              mesh.transform.markDirty();
            });
            built++;
          } catch (e) {
          }
        }
        return built;
      } finally {
        await seekVideoTo(wasTime);
        if (wasPlaying) void video.play().catch(() => void 0);
      }
    }
    function lerpTrack(track, t) {
      const keys = track.keys;
      if (keys.length === 0) return void 0;
      if (t <= keys[0].t) return keys[0];
      if (t >= keys[keys.length - 1].t) {
        return keys[keys.length - 1];
      }
      for (let i = 0; i < keys.length - 1; i++) {
        const a = keys[i];
        const b = keys[i + 1];
        if (t >= a.t && t <= b.t) {
          const k = (t - a.t) / Math.max(1e-4, b.t - a.t);
          const joints = new Float32Array(a.joints.length);
          for (let j = 0; j < joints.length; j++) {
            const va = a.joints[j];
            const vb = b.joints[j];
            joints[j] = Number.isNaN(va) || Number.isNaN(vb) ? NaN : va + (vb - va) * k;
          }
          return {
            x: a.x + (b.x - a.x) * k,
            z: a.z + (b.z - a.z) * k,
            joints
          };
        }
      }
      return keys[keys.length - 1];
    }
    function bindAnim() {
      var _a3;
      const engine2 = (_a3 = getStage()) == null ? void 0 : _a3.getCore().engine;
      if (!engine2 || animUnsub) return;
      animUnsub = engine2.onUpdate((deltaTime) => {
        if (tracks.length === 0) return;
        const hasVideo = Number.isFinite(video.duration) && video.duration > 0;
        const t = hasVideo ? video.currentTime : fallbackClock = (fallbackClock + deltaTime) % 8;
        for (const track of tracks) {
          const state = lerpTrack(track, t);
          if (!state) continue;
          track.root.transform.setPosition(state.x, 0, state.z);
          track.root.transform.markDirty();
          const useParts = partsMode && track.partUpdaters.length > 0;
          track.jointMeshes.forEach((mesh, j) => {
            const o = j * 3;
            const valid = !Number.isNaN(state.joints[o]) && !useParts;
            mesh.visible = valid;
            if (valid) {
              mesh.transform.setPosition(state.joints[o], state.joints[o + 1], state.joints[o + 2]);
              mesh.transform.markDirty();
            }
          });
          for (const bone of track.boneMeshes) {
            if (useParts) {
              bone.mesh.visible = false;
            } else {
              placeBone(bone, state.joints);
            }
          }
          for (const update of track.partUpdaters) update(useParts ? state.joints : null);
        }
      });
    }
    function clearTracks() {
      var _a3, _b;
      for (const track of tracks) {
        (_a3 = track.root.parent) == null ? void 0 : _a3.remove(track.root);
        for (const tex of track.textures) tex.dispose();
      }
      tracks = [];
      partsBtn.disabled = true;
      partsBtn.classList.remove("toggled");
      partsMode = false;
      if (motionRoot) {
        (_b = getStage()) == null ? void 0 : _b.getCore().engine.world.root.remove(motionRoot);
        motionRoot = void 0;
      }
    }
    async function analyze() {
      var _a3, _b;
      const stage2 = getStage();
      if (!stage2) throw new Error("3D \u821E\u53F0\u5C1A\u672A\u5C31\u7EEA");
      if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error("\u5C1A\u672A\u8F7D\u5165\u89C6\u9891");
      await ensureModels();
      const FR = 12;
      const SW = 384;
      setStatus("AI \u5206\u6790\u4E2D\uFF1A\u91C7\u6837\u89C6\u9891\u5E27\u2026");
      const frames = await sampleFrames(FR, SW);
      const fw = frames[0].canvas.width;
      const fh = frames[0].canvas.height;
      setStatus("AI \u5206\u6790\u4E2D\uFF1A\u68C0\u6D4B\u4EBA\u7269 + \u63D0\u53D6\u9AA8\u9ABC\u2026");
      const posesPerFrame = [];
      for (const f of frames) {
        posesPerFrame.push(await detector.estimatePoses(f.canvas, { maxPoses: 6 }));
      }
      const allPersons = [];
      posesPerFrame.forEach((poses, fi) => {
        for (const pose of poses) {
          allPersons.push({ fi, pose, box: poseBox(pose, fw, fh) });
        }
      });
      if (allPersons.length === 0) {
        log2 == null ? void 0 : log2("AI \u672A\u68C0\u6D4B\u5230\u4EBA\u7269\uFF08\u53EF\u6362\u4E00\u6BB5\u4EBA\u7269\u66F4\u660E\u663E\u7684\u89C6\u9891\uFF09", "warn");
        setStatus("AI \u5206\u6790\uFF1A\u672A\u68C0\u6D4B\u5230\u4EBA\u7269");
        return;
      }
      allPersons.sort((a, b) => a.fi - b.fi);
      const rawTracks = [];
      for (const pf of allPersons) {
        let best;
        let bestScore = 0.2;
        for (const track of rawTracks) {
          const last = track.frames[track.frames.length - 1];
          if (pf.fi - last.fi > 3) continue;
          const score = iou(last.box, pf.box);
          if (score > bestScore) {
            best = track;
            bestScore = score;
          }
        }
        if (best) best.frames.push(pf);
        else rawTracks.push({ frames: [pf] });
      }
      const sorted2 = rawTracks.filter((t) => t.frames.length >= 3).sort((a, b) => b.frames.length - a.frames.length).slice(0, 2);
      if (sorted2.length === 0) {
        log2 == null ? void 0 : log2("AI \u68C0\u6D4B\u5230\u4EBA\u7269\u4F46\u672A\u5F62\u6210\u8FDE\u7EED\u8D70\u4F4D\u8F68\u8FF9\uFF08\u5EFA\u8BAE\u6362\u4E00\u6BB5\u4EBA\u7269\u52A8\u4F5C\u8F83\u8FDE\u7EED\u7684\u7247\u6BB5\uFF09", "warn");
        setStatus("AI \u5206\u6790\uFF1A\u4EBA\u7269\u8F68\u8FF9\u4E0D\u8DB3");
        return;
      }
      log2 == null ? void 0 : log2(`AI \u68C0\u6D4B\u5230 ${sorted2.length} \u4E2A\u4EBA\u7269\u7684\u8D70\u4F4D\u8F68\u8FF9\uFF08\u91C7\u6837 ${FR} \u5E27\uFF0C\u5171 ${allPersons.length} \u6B21\u68C0\u6D4B\uFF09`);
      clearTracks();
      motionRoot = new Node("video-motion");
      const personBoxes = allPersons.map((p) => p.box);
      for (let i = 0; i < sorted2.length; i++) {
        const avatar = buildAvatar(i);
        avatar.keys = sorted2[i].frames.map((pf) => makeKey(pf.fi, pf.pose, frames[pf.fi].t, fw, fh));
        const jointsCount = avatar.keys.filter((k) => !Number.isNaN(k.joints[0])).length;
        motionRoot.add(avatar.root);
        tracks.push(avatar);
        log2 == null ? void 0 : log2(
          `\u4EBA\u7269 ${i + 1}\uFF1A${avatar.keys.length} \u4E2A\u8D70\u4F4D\u5173\u952E\u70B9` + (jointsCount > 0 ? ` \xB7 ${jointsCount} \u5E27\u9AA8\u9ABC\u52A8\u4F5C` : "\uFF08\u672A\u63D0\u53D6\u5230\u9AA8\u9ABC\uFF0C\u4EC5\u8D70\u4F4D\uFF09")
        );
        let bestFrame;
        let bestValid = 0;
        for (const pf of sorted2[i].frames) {
          const valid = ((_b = (_a3 = pf.pose) == null ? void 0 : _a3.keypoints) != null ? _b : []).filter((kp) => {
            var _a4;
            return ((_a4 = kp.score) != null ? _a4 : 0) >= 0.2;
          }).length;
          if (valid > bestValid) {
            bestValid = valid;
            bestFrame = pf;
          }
        }
        if (bestFrame && bestValid >= 4) {
          setStatus("AI \u5206\u6790\u4E2D\uFF1A\u62A0\u56FE\u5207\u5272\u4EBA\u7269\u90E8\u4EF6\u2026");
          try {
            const built = await buildPartsForTrack(
              avatar,
              i,
              { t: frames[bestFrame.fi].t, pose: bestFrame.pose },
              fw,
              fh
            );
            if (built > 0) {
              partsBtn.disabled = false;
              log2 == null ? void 0 : log2(`\u4EBA\u7269 ${i + 1}\uFF1A\u5DF2\u6309\u8EAB\u4F53\u90E8\u4EF6\u62A0\u56FE\u5E76\u5BFC\u5165 ${built} \u4E2A\u8D34\u7247\uFF08\u5934/\u8EAF\u5E72/\u56DB\u80A2\uFF09\uFF0C\u53EF\u5728\u300C\u5206\u90E8\u4EF6\u300D\u4E2D\u5207\u6362\u67E5\u770B`);
            }
          } catch (error) {
            log2 == null ? void 0 : log2(`\u4EBA\u7269 ${i + 1} \u5206\u90E8\u4EF6\u62A0\u56FE\u5931\u8D25\uFF1A${String(error)}`, "warn");
          }
        }
      }
      const core = stage2.getCore();
      core.showExternalModel(motionRoot);
      bindAnim();
      setStatus("AI \u5206\u6790\u4E2D\uFF1A\u4F30\u8BA1\u8FD0\u955C\u2026");
      const shifts = estimateCameraMotion(frames, personBoxes);
      const maxDx = Math.max(...shifts.map((s) => Math.abs(s.dx)), 0);
      const maxDy = Math.max(...shifts.map((s) => Math.abs(s.dy)), 0);
      const mainBox = sorted2[0].frames.map((f) => f.box);
      const growth = mainBox[mainBox.length - 1][2] / Math.max(1, mainBox[0][2]);
      let mode = "static";
      if (maxDx > 15) mode = "orbit";
      else if (maxDy > 12) mode = "crane";
      else if (growth > 1.25 || growth < 0.8) mode = "dolly";
      core.releaseFollow();
      core.setCinematicOverride(true, mode);
      log2 == null ? void 0 : log2(
        `AI \u4F30\u8BA1\u8FD0\u955C\uFF1A${mode === "static" ? "\u56FA\u5B9A\u673A\u4F4D" : mode === "orbit" ? "\u6A2A\u5411\u79FB\u52A8" : mode === "crane" ? "\u5347\u964D" : "\u63A8\u62C9"}\uFF08\u753B\u9762\u4F4D\u79FB dx\u2248${maxDx}px dy\u2248${maxDy}px\uFF0C\u4E3B\u4F53\u5BBD\u5EA6\u53D8\u5316 ${(growth * 100).toFixed(0)}%\uFF09\u2192 \u5DF2\u5957\u7528\u5230 3D \u8FD0\u955C\u7CFB\u7EDF`
      );
      setStatus(`AI \u5206\u6790\uFF1A\u5B8C\u6210\uFF08${tracks.length} \u4E2A\u4EBA\u7269 + \u8FD0\u955C ${mode}\uFF09`);
      log2 == null ? void 0 : log2("\u89C6\u9891\u8D70\u4F4D/\u52A8\u4F5C/\u8FD0\u955C\u5DF2\u91CD\u5EFA\u5230 3D \u573A\u666F\uFF1A\u4EBA\u7269\u66FF\u8EAB\u968F\u89C6\u9891\u64AD\u653E\u79FB\u52A8\uFF0C\u52A8\u4F5C\u6309\u9AA8\u9ABC\u5173\u952E\u70B9\u91CD\u6F14");
    }
    motionBtn.addEventListener("click", () => {
      if (busy) return;
      busy = true;
      motionBtn.disabled = true;
      setStatus("AI \u5206\u6790\uFF1A\u8FDB\u884C\u4E2D\u2026");
      void analyze().catch((error) => {
        log2 == null ? void 0 : log2(`AI \u89C6\u9891\u5206\u6790\u5931\u8D25\uFF1A${String(error)}\uFF08\u6A21\u578B\u811A\u672C\u9700\u8054\u7F51\uFF0C\u6743\u91CD\u5DF2\u672C\u5730\u5316\uFF09`, "error");
        setStatus("AI \u5206\u6790\uFF1A\u5931\u8D25");
      }).finally(() => {
        busy = false;
        motionBtn.disabled = false;
      });
    });
    partsBtn.addEventListener("click", () => {
      if (partsBtn.disabled) return;
      const hasParts = tracks.some((t) => t.partUpdaters.length > 0);
      if (!hasParts) {
        log2 == null ? void 0 : log2("\u5C1A\u672A\u6784\u5EFA\u5206\u90E8\u4EF6\u8D34\u7247\uFF1A\u8BF7\u5148\u8FD0\u884C AI \u5206\u6790\uFF0C\u5E76\u786E\u4FDD\u89C6\u9891\u4EBA\u7269\u6E05\u6670\u53EF\u62A0\u56FE", "warn");
        return;
      }
      partsMode = !partsMode;
      partsBtn.classList.toggle("toggled", partsMode);
      setStatus(partsMode ? "\u5206\u90E8\u4EF6\u6A21\u5F0F\uFF1A\u4EBA\u7269\u6309\u62A0\u56FE\u8D34\u7247\u5448\u73B0" : "\u9AA8\u9ABC\u6A21\u5F0F\uFF1A\u4EBA\u7269\u6309\u5173\u8282\u7403/\u9AA8\u9ABC\u6761\u5448\u73B0");
    });
    return {
      dispose() {
        animUnsub == null ? void 0 : animUnsub();
        clearTracks();
      }
    };
  }

  // examples/web/src/videoConsole.ts
  function el3(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`[video console] \u7F3A\u5C11\u5143\u7D20 #${id}`);
    return node;
  }
  var DEFAULT_SCRIPT = `# \u9713\u8679\u591C\u5DE1\uFF1A\u4E00\u6869\u6D88\u5931\u7684\u6848\u5377
EXT. \u65E7\u57CE\u533A\u8857\u9053 - \u591C
\u96E8\u540E\u7684\u8857\u9762\u6620\u7740\u62DB\u724C\u3002\u4FA6\u63A2\u6797\u4ECE\u8857\u89D2\u8D70\u5165\u753B\u9762\u3002
\u6797\uFF1A\u8FD9\u6848\u5B50\u4ECA\u665A\u5FC5\u987B\u7ED3\u3002
\u540C\u4E8B\u5468\u7AD9\u5728\u8F66\u65C1\uFF0C\u624B\u91CC\u62FF\u7740\u4E00\u4EFD\u6587\u4EF6\u3002
\u5468\uFF1A\u53EF\u5377\u5B97\u4E0D\u89C1\u4E86\u3002

INT. \u4FA6\u63A2\u4E8B\u52A1\u6240 - \u591C
\u53F0\u706F\u7167\u7740\u684C\u9762\u3002\u6797\u628A\u6587\u4EF6\u644A\u5F00\u3002
\u6797\uFF1A\u770B\u8FD9\u91CC\uFF0C\u65F6\u95F4\u6233\u88AB\u6539\u8FC7\u3002
\u5468\uFF1A\u90A3\u6211\u4EEC\u5C31\u53BB\u73B0\u573A\u3002

EXT. \u65E7\u57CE\u533A\u8857\u9053 - \u9EC4\u660F
\u4E24\u4EBA\u5E76\u80A9\u8D70\u8FC7\u957F\u8857\u3002`;
  var storage = new MemoryStorage();
  var engine = new VideoEngine({ storage, seed: 7331 });
  var canvas = el3("video-canvas");
  var ctx = canvas.getContext("2d");
  var status = el3("video-status");
  var logBox = el3("video-log");
  var timelineBox = el3("video-timeline");
  var frameLabel = el3("video-frame");
  var downloadButton = el3("video-download");
  var currentFrame = 1;
  var aviBytes;
  var selectedClipId;
  var tlBody;
  var tlPlayhead;
  var tlFrameChip;
  var tlInfo;
  var scrubbing = false;
  var clipDrag;
  var scrubRaf = 0;
  var pending2DFrame;
  var TRACK_LABELS = { video: "\u89C6\u9891", vfx: "\u7279\u6548", title: "\u5B57\u5E55", audio: "\u97F3\u9891" };
  function findClip(clipId) {
    for (const track of engine.project.timeline.tracks) {
      const clip = track.clips.find((item) => item.id === clipId);
      if (clip) return { clip, trackId: track.id };
    }
    return void 0;
  }
  function clipLabel(clip) {
    var _a3;
    return (_a3 = clip.label) != null ? _a3 : clip.shotId ? clip.shotId.replace("shot-", "S") : clip.id;
  }
  var stage;
  var use3DView = true;
  var quadOn = false;
  var videoLink;
  var videoMotion;
  try {
    setupVideoPane((message, level) => logLine(level != null ? level : "info", message));
    videoLink = setupVideoLink({
      getStage: () => stage,
      drawFrame,
      timelineDuration: () => engine.project.timeline.duration,
      log: (message, level) => logLine(level != null ? level : "info", message)
    });
    videoMotion = setupVideoMotion({
      getStage: () => stage,
      log: (message, level) => logLine(level != null ? level : "info", message)
    });
  } catch (error) {
    logLine("error", `\u89C6\u9891\u89C6\u7A97\u521D\u59CB\u5316\u5931\u8D25\uFF1A${String(error)}`);
  }
  void createVideoStage("video-stage-3d").then((created) => {
    stage = created;
    window.__videoStage = created;
    stage.refresh(engine.project, currentFrame);
    renderPickList();
    updatePanels();
    setupVideoHomeFeatures(created, (message, isError) => logLine(isError ? "error" : "info", message));
  }).catch((error) => {
    console.error("[video console] 3D \u821E\u53F0\u521D\u59CB\u5316\u5931\u8D25", error);
    logBox.appendChild(Object.assign(document.createElement("div"), {
      className: "error",
      textContent: `3D \u821E\u53F0\u521D\u59CB\u5316\u5931\u8D25\uFF1A${String(error)}`
    }));
  });
  function setView(use3D) {
    use3DView = use3D;
    el3("video-stage-3d").hidden = !use3D;
    el3("video-canvas").hidden = use3D;
    el3("video-view-3d").classList.toggle("toggled", use3D);
    el3("video-view-2d").classList.toggle("toggled", !use3D);
    el3("hud").hidden = !use3D;
    if (use3D) {
      if (quadOn) stage == null ? void 0 : stage.setQuadView(true);
      stage == null ? void 0 : stage.refresh(engine.project, currentFrame);
    } else {
      stage == null ? void 0 : stage.setQuadView(false);
      drawFrame(currentFrame);
    }
    syncViewportInfo();
  }
  function syncViewportInfo() {
    const canvas2 = document.getElementById("video-stage-3d");
    const [w, h] = engine.project.resolution;
    const res = document.getElementById("vp-resolution");
    const fps = document.getElementById("vp-fps");
    const frame = document.getElementById("vp-frame");
    const view = document.getElementById("vp-view");
    if (res) res.textContent = `${w}\xD7${h}`;
    if (fps) fps.textContent = `${engine.project.fps} fps`;
    if (frame) frame.textContent = String(currentFrame);
    if (view) view.textContent = use3DView ? "\u900F\u89C6" : "\u6210\u7247";
    document.querySelectorAll(".vp-layer").forEach((node) => {
      node.hidden = !use3DView;
    });
    if (canvas2 && use3DView && canvas2.width > 0) {
    }
  }
  function setFollow(enabled) {
    stage == null ? void 0 : stage.setFollow(enabled);
    el3("video-follow").classList.toggle("toggled", enabled);
  }
  engine.on("log", ({ level, message }) => {
    const line = document.createElement("div");
    line.className = level === "warn" ? "warn" : level === "error" ? "error" : "";
    line.textContent = message;
    logBox.appendChild(line);
    logBox.scrollTop = logBox.scrollHeight;
  });
  function settings() {
    const [width, height] = engine.project.resolution;
    return {
      width,
      height,
      fps: engine.project.fps,
      startFrame: 1,
      endFrame: Math.max(1, engine.project.timeline.duration),
      quality: "preview",
      samples: engine.seed,
      outputDir: "output/video/web",
      writeFrames: false
    };
  }
  function setText(id, text) {
    el3(id).textContent = text || "\uFF08\u6682\u65E0\u6570\u636E\uFF09";
  }
  function updatePlayhead() {
    const duration = Math.max(1, engine.project.timeline.duration);
    const pct = `${Math.min(currentFrame, duration) / duration * 100}%`;
    if (tlPlayhead) tlPlayhead.style.left = pct;
    if (tlFrameChip) {
      tlFrameChip.style.left = pct;
      tlFrameChip.textContent = `F${currentFrame}`;
    }
  }
  function drawFrame(frame) {
    currentFrame = Math.max(1, Math.min(Math.max(1, engine.project.timeline.duration), frame));
    frameLabel.textContent = `\u5E27 ${currentFrame} / ${engine.project.timeline.duration}`;
    syncViewportInfo();
    updatePlayhead();
    videoLink == null ? void 0 : videoLink.syncFrom3D(currentFrame);
    if (use3DView) {
      stage == null ? void 0 : stage.update(engine.project, currentFrame);
      return;
    }
    if (scrubbing) {
      pending2DFrame = currentFrame;
      if (!scrubRaf) {
        scrubRaf = requestAnimationFrame(() => {
          scrubRaf = 0;
          if (pending2DFrame !== void 0) render2DFrame(pending2DFrame);
          pending2DFrame = void 0;
        });
      }
      return;
    }
    render2DFrame(currentFrame);
  }
  function render2DFrame(frame) {
    if (!ctx) return;
    if (engine.project.shots.length === 0) {
      ctx.fillStyle = "#0b0d13";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const result = engine.render.frame(engine.project, frame, settings());
    const offscreen = document.createElement("canvas");
    offscreen.width = result.image.width;
    offscreen.height = result.image.height;
    const offCtx = offscreen.getContext("2d");
    if (!offCtx) return;
    offCtx.putImageData(new ImageData(new Uint8ClampedArray(result.image.data), offscreen.width, offscreen.height), 0, 0);
    ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);
  }
  function setSelectedClip(clipId) {
    selectedClipId = clipId;
    if (tlBody) {
      for (const node of Array.from(tlBody.querySelectorAll(".tl-clip"))) {
        node.classList.toggle("selected", node.dataset.clipId === clipId);
      }
    }
    if (tlInfo) {
      const found = clipId ? findClip(clipId) : void 0;
      tlInfo.textContent = found ? `\u5DF2\u9009 ${clipLabel(found.clip)} \xB7 ${found.clip.start} \u2192 ${found.clip.start + found.clip.duration}\uFF08${found.clip.duration} \u5E27\uFF09` : "\u70B9\u51FB\u7247\u6BB5\u9009\u4E2D \xB7 \u62D6\u52A8\u79FB\u52A8\u4F4D\u7F6E \xB7 \u62D6\u6807\u5C3A/\u7A7A\u767D\u533A\u8D70\u5E27";
    }
  }
  function splitAtPlayhead() {
    var _a3, _b;
    const duration = Math.max(1, engine.project.timeline.duration);
    const frame = Math.min(currentFrame, duration);
    let target = selectedClipId ? findClip(selectedClipId) : void 0;
    if (target && !(frame > target.clip.start && frame < target.clip.start + target.clip.duration)) {
      target = void 0;
    }
    if (!target) {
      for (const track of engine.project.timeline.tracks) {
        const clip = track.clips.find((item) => frame > item.start && frame < item.start + item.duration);
        if (clip) {
          target = { clip, trackId: track.id };
          break;
        }
      }
    }
    if (!target) {
      logLine("warn", "\u64AD\u653E\u5934\u5904\u6CA1\u6709\u53EF\u5206\u5272\u7684\u7247\u6BB5\uFF08\u9700\u843D\u5728\u7247\u6BB5\u5185\u90E8\uFF09");
      return;
    }
    const label = clipLabel(target.clip);
    engine.edit.split(target.clip.id, frame);
    const left = (_a3 = findClip(target.clip.id)) == null ? void 0 : _a3.clip;
    logLine("info", `\u5206\u5272 ${label} @\u5E27 ${frame} \u2192 \u5DE6 ${(_b = left == null ? void 0 : left.duration) != null ? _b : 0} \u5E27 + \u53F3\u7247\u6BB5`);
    updatePanels();
  }
  function logLine(level, message) {
    logBox.appendChild(Object.assign(document.createElement("div"), { className: level, textContent: message }));
    logBox.scrollTop = logBox.scrollHeight;
  }
  function frameFromPointer(event, body) {
    const rect = body.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / Math.max(1, rect.width);
    const duration = Math.max(1, engine.project.timeline.duration);
    return Math.round(Math.min(1, Math.max(0, ratio)) * duration);
  }
  function drawTimeline() {
    var _a3;
    const project = engine.project;
    const duration = Math.max(1, project.timeline.duration);
    timelineBox.replaceChildren();
    tlBody = void 0;
    tlPlayhead = void 0;
    tlFrameChip = void 0;
    tlInfo = void 0;
    const tools = document.createElement("div");
    tools.className = "tl-tools";
    const splitButton = document.createElement("button");
    splitButton.className = "action";
    splitButton.textContent = "\u2702 \u64AD\u653E\u5934\u5206\u5272";
    splitButton.title = "\u5728\u5F53\u524D\u64AD\u653E\u5934\u4F4D\u7F6E\u628A\u7247\u6BB5\u5207\u6210\u4E24\u6BB5";
    splitButton.addEventListener("click", () => splitAtPlayhead());
    tools.appendChild(splitButton);
    const info = document.createElement("span");
    info.className = "tl-info";
    tools.appendChild(info);
    timelineBox.appendChild(tools);
    tlInfo = info;
    if (project.timeline.tracks.every((track) => track.clips.length === 0)) {
      const empty = document.createElement("div");
      empty.className = "tl-body empty";
      const hint = document.createElement("div");
      hint.className = "tl-empty";
      hint.textContent = "\u65F6\u95F4\u8F74\u4E3A\u7A7A\uFF1A\u751F\u6210\u5206\u955C\u540E\u81EA\u52A8\u94FA\u8BBE\u8F68\u9053";
      empty.appendChild(hint);
      timelineBox.appendChild(empty);
      setSelectedClip(selectedClipId);
      return;
    }
    const body = document.createElement("div");
    body.className = "tl-body";
    tlBody = body;
    const fps = Math.max(1, project.fps);
    const totalSec = duration / fps;
    let stepSec = 1;
    for (const candidate of [1, 2, 5, 10, 30, 60]) {
      stepSec = candidate;
      if (totalSec / candidate <= 16) break;
    }
    const ruler = document.createElement("div");
    ruler.className = "tl-ruler";
    for (let sec = 0; sec * fps <= duration; sec += stepSec) {
      const tick = document.createElement("div");
      tick.className = "tl-tick";
      tick.style.left = `${sec * fps / duration * 100}%`;
      tick.textContent = `${sec}s \xB7 ${sec * fps}f`;
      ruler.appendChild(tick);
    }
    body.appendChild(ruler);
    for (const track of project.timeline.tracks) {
      if (track.clips.length === 0) continue;
      const row = document.createElement("div");
      row.className = "tl-track";
      const label = document.createElement("div");
      label.className = "tl-track-label";
      label.textContent = (_a3 = TRACK_LABELS[track.kind]) != null ? _a3 : track.kind;
      row.appendChild(label);
      for (const clip of track.clips) {
        const node = document.createElement("div");
        node.className = `tl-clip ${track.kind}${clip.id === selectedClipId ? " selected" : ""}${clip.enabled ? "" : " disabled"}`;
        node.style.left = `${clip.start / duration * 100}%`;
        node.style.width = `calc(${clip.duration / duration * 100}% - 2px)`;
        node.textContent = `${clipLabel(clip)} ${clip.duration}f`;
        node.title = `${clipLabel(clip)} \xB7 ${clip.start} \u2192 ${clip.start + clip.duration} \u5E27\uFF08${clip.duration} \u5E27\uFF09`;
        node.dataset.clipId = clip.id;
        row.appendChild(node);
      }
      body.appendChild(row);
    }
    const playhead = document.createElement("div");
    playhead.className = "tl-playhead";
    const chip = document.createElement("div");
    chip.className = "tl-frame-chip";
    chip.textContent = `F${currentFrame}`;
    playhead.appendChild(chip);
    body.appendChild(playhead);
    tlPlayhead = playhead;
    tlFrameChip = chip;
    updatePlayhead();
    body.addEventListener("pointerdown", (event) => {
      var _a4;
      if (!(event.target instanceof Element)) return;
      try {
        body.setPointerCapture(event.pointerId);
      } catch (e) {
      }
      const clipNode = event.target.closest(".tl-clip");
      if (clipNode == null ? void 0 : clipNode.dataset.clipId) {
        const clipId = clipNode.dataset.clipId;
        const found = findClip(clipId);
        if (!found) return;
        setSelectedClip(clipId);
        const track = engine.project.timeline.tracks.find((item) => item.id === found.trackId);
        const others = ((_a4 = track == null ? void 0 : track.clips) != null ? _a4 : []).filter((item) => item.id !== clipId).sort((a, b) => a.start - b.start).map((item) => ({ id: item.id, start: item.start, duration: item.duration }));
        clipDrag = {
          clipId,
          others,
          dragDuration: found.clip.duration,
          insertIdx: others.findIndex((item) => item.start > found.clip.start),
          node: clipNode instanceof HTMLDivElement ? clipNode : null,
          body
        };
        if (clipDrag.insertIdx < 0) clipDrag.insertIdx = others.length;
      } else {
        scrubbing = true;
        drawFrame(frameFromPointer(event, body));
      }
    });
    body.addEventListener("pointermove", (event) => {
      if (clipDrag) {
        const cursorFrame = frameFromPointer(event, clipDrag.body);
        let idx = 0;
        for (const other of clipDrag.others) {
          if (cursorFrame > other.start + other.duration / 2) idx++;
          else break;
        }
        clipDrag.insertIdx = idx;
        const order = [
          ...clipDrag.others.slice(0, idx),
          { id: clipDrag.clipId, start: -1, duration: clipDrag.dragDuration },
          ...clipDrag.others.slice(idx)
        ];
        let cursor = 0;
        for (const item of order) {
          const node = item.id === clipDrag.clipId ? clipDrag.node : clipDrag.body.querySelector(`.tl-clip[data-clip-id="${item.id}"]`);
          if (node) node.style.left = `${cursor / duration * 100}%`;
          cursor += item.duration;
        }
      } else if (scrubbing) {
        drawFrame(frameFromPointer(event, body));
      }
    });
    const endDrag = () => {
      if (clipDrag) {
        const { clipId, others, insertIdx, dragDuration } = clipDrag;
        clipDrag = void 0;
        const order = [
          ...others.slice(0, insertIdx),
          { id: clipId, start: -1, duration: dragDuration },
          ...others.slice(insertIdx)
        ];
        let cursor = 0;
        let moved = 0;
        for (const item of order) {
          if (item.start !== cursor) {
            engine.edit.move(item.id, cursor);
            moved++;
          }
          cursor += item.duration;
        }
        if (moved > 0) logLine("info", `\u7247\u6BB5\u91CD\u6392\uFF1A\u63D2\u5165\u5230\u69FD\u4F4D ${insertIdx}\uFF0C\u79FB\u52A8 ${moved} \u4E2A\u7247\u6BB5`);
        updatePanels();
        return;
      }
      scrubbing = false;
      if (pending2DFrame !== void 0 && !use3DView) {
        render2DFrame(pending2DFrame);
        pending2DFrame = void 0;
      }
    };
    body.addEventListener("pointerup", endDrag);
    body.addEventListener("pointercancel", endDrag);
    timelineBox.appendChild(body);
    setSelectedClip(selectedClipId);
  }
  function updatePanels() {
    const project = engine.project;
    setText("out-script", project.screenplay.scenes.map((scene) => [
      scene.slug,
      ...scene.lines.map((line) => {
        var _a3, _b;
        const who = line.actorId ? `${(_b = (_a3 = project.actors.find((a) => a.id === line.actorId)) == null ? void 0 : _a3.name) != null ? _b : line.actorId}\uFF1A` : "";
        return `  [${line.kind}] ${who}${line.text}`;
      })
    ].join("\n")).join("\n\n"));
    drawTimeline();
    if (use3DView) {
      stage == null ? void 0 : stage.refresh(engine.project, currentFrame);
    } else {
      drawFrame(currentFrame);
    }
    renderPickList();
  }
  function run(label, task) {
    status.textContent = `${label}\u2026`;
    try {
      void Promise.resolve(task()).then(() => {
        status.textContent = `${label}\u5B8C\u6210`;
        updatePanels();
      }).catch((error) => {
        status.textContent = `${label}\u5931\u8D25`;
        logBox.appendChild(Object.assign(document.createElement("div"), { className: "error", textContent: String(error) }));
      });
    } catch (error) {
      status.textContent = `${label}\u5931\u8D25`;
      logBox.appendChild(Object.assign(document.createElement("div"), { className: "error", textContent: String(error) }));
    }
  }
  el3("video-stage").addEventListener("click", () => run("\u751F\u6210\u5206\u955C", () => {
    const scriptInput = document.getElementById("video-script");
    engine.script.stage((scriptInput == null ? void 0 : scriptInput.value) || DEFAULT_SCRIPT);
    engine.edit.rebuild();
    currentFrame = 1;
  }));
  el3("video-direct").addEventListener("click", () => run("\u81EA\u52A8\u5BFC\u6F14", () => {
    engine.director.autoDirect();
  }));
  el3("video-plan").addEventListener("click", () => run("\u5236\u7247\u9884\u7B97", () => {
    engine.producer.buildPlan();
  }));
  el3("video-render").addEventListener("click", () => run("\u9884\u6F14\u6E32\u67D3", async () => {
    await engine.render.sequence(engine.project, settings(), storage, { collect: false });
  }));
  el3("video-export").addEventListener("click", () => run("\u5BFC\u51FA\u7535\u5F71", async () => {
    var _a3;
    const report = await engine.export.export(engine.project, settings(), storage, "avi");
    aviBytes = storage.bytes((_a3 = report.videoPath) != null ? _a3 : "");
    downloadButton.disabled = !aviBytes;
  }));
  downloadButton.addEventListener("click", () => {
    if (!aviBytes) return;
    const blob = new Blob([aviBytes.slice()], { type: "video/x-msvideo" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nova3d-film.avi";
    link.click();
    URL.revokeObjectURL(url);
  });
  el3("video-prev").addEventListener("click", () => drawFrame(currentFrame - 1));
  el3("video-next").addEventListener("click", () => drawFrame(currentFrame + 1));
  el3("video-view-3d").addEventListener("click", () => setView(true));
  el3("video-view-2d").addEventListener("click", () => setView(false));
  el3("video-follow").addEventListener("click", () => {
    setFollow(!(stage == null ? void 0 : stage.isFollow()));
  });
  el3("video-quad").addEventListener("click", () => {
    const button = el3("video-quad");
    quadOn = !button.classList.contains("toggled");
    stage == null ? void 0 : stage.setQuadView(quadOn);
    button.classList.toggle("toggled", quadOn);
  });
  el3("video-stage-3d").addEventListener("stagefollow", () => setFollow(false));
  var pickInfo = document.getElementById("video-pick-info");
  var pickList = document.getElementById("video-pick-list");
  function activeSceneIndex() {
    var _a3;
    const project = engine.project;
    const shot = (_a3 = project.shots.find((item) => currentFrame >= item.start && currentFrame < item.start + item.duration)) != null ? _a3 : project.shots[project.shots.length - 1];
    const index = project.scenes.findIndex((item) => item.id === (shot == null ? void 0 : shot.sceneId));
    return index >= 0 ? index : 0;
  }
  var PICK_KIND_LABELS = { object: "\u573A\u666F", actor: "\u6F14\u5458", prop: "\u9053\u5177" };
  function selectionEquals(a, b) {
    return (a == null ? void 0 : a.kind) === (b == null ? void 0 : b.kind) && (a == null ? void 0 : a.index) === (b == null ? void 0 : b.index);
  }
  function renderPickList() {
    var _a3;
    if (!pickList) return;
    const project = engine.project;
    const selected = stage == null ? void 0 : stage.getSelected();
    const sections = [];
    const scene = project.scenes[activeSceneIndex()];
    if (scene) {
      sections.push({
        kind: "object",
        rows: scene.geometry.slice(0, 96).map((prim, index) => ({
          index,
          label: `#${index + 1} ${prim.shape}`,
          note: prim.color
        }))
      });
    }
    if (project.shots.length > 0) {
      const shot = (_a3 = project.shots.find((item) => currentFrame >= item.start && currentFrame < item.start + item.duration)) != null ? _a3 : project.shots[project.shots.length - 1];
      sections.push({
        kind: "actor",
        rows: shot.actors.map((placement, index) => {
          var _a4;
          const actor = project.actors.find((item) => item.id === placement.actorId);
          const onStage = currentFrame >= placement.entry && currentFrame <= placement.exit;
          return { index, label: (_a4 = actor == null ? void 0 : actor.name) != null ? _a4 : placement.actorId, note: onStage ? "\u5728\u53F0\u4E0A" : "\u672A\u4E0A\u573A" };
        })
      });
      sections.push({
        kind: "prop",
        rows: shot.props.map((placement, index) => {
          var _a4, _b;
          const prop = project.props.find((item) => item.id === placement.propId);
          return { index, label: (_a4 = prop == null ? void 0 : prop.name) != null ? _a4 : placement.propId, note: (_b = prop == null ? void 0 : prop.shape) != null ? _b : "" };
        })
      });
    } else {
      sections.push(
        { kind: "actor", rows: project.actors.map((actor, index) => ({ index, label: actor.name, note: actor.role })) },
        { kind: "prop", rows: project.props.map((prop, index) => ({ index, label: prop.name, note: prop.shape })) }
      );
    }
    if (pickInfo) {
      pickInfo.textContent = selected ? `\u5DF2\u9009\u4E2D\uFF1A${selected.label}\uFF08${PICK_KIND_LABELS[selected.kind]}\uFF09` : "\u5728 3D \u89C6\u53E3\u4E2D\u70B9\u51FB\u7269\u4F53\u5373\u53EF\u9009\u4E2D";
    }
    pickList.replaceChildren();
    for (const section of sections) {
      if (section.rows.length === 0) continue;
      const head = document.createElement("div");
      head.className = "pick-section";
      head.textContent = `${PICK_KIND_LABELS[section.kind]}\uFF08${section.rows.length}\uFF09`;
      pickList.appendChild(head);
      for (const row of section.rows) {
        const node = document.createElement("div");
        node.className = `model-row-item${selectionEquals(selected, { kind: section.kind, index: row.index, label: row.label }) ? " selected" : ""}`;
        const name = document.createElement("span");
        name.className = "model-name";
        name.textContent = row.label;
        const note = document.createElement("span");
        note.className = "model-family";
        note.textContent = row.note;
        node.appendChild(name);
        node.appendChild(note);
        node.addEventListener("click", () => {
          const selection = { kind: section.kind, index: row.index, label: row.label };
          stage == null ? void 0 : stage.setSelected(selection);
          if (pickInfo) pickInfo.textContent = `\u5DF2\u9009\u4E2D\uFF1A${selection.label}\uFF08${PICK_KIND_LABELS[section.kind]}\uFF09`;
          renderPickList();
        });
        pickList.appendChild(node);
      }
    }
    if (pickList.children.length === 0) {
      const empty = document.createElement("div");
      empty.className = "tl-empty";
      empty.textContent = "\u6682\u65E0\u7269\u4F53\uFF1A\u751F\u6210\u5206\u955C\u540E\u8FD9\u91CC\u5217\u51FA\u573A\u666F\u5BF9\u8C61 / \u6F14\u5458 / \u9053\u5177";
      pickList.appendChild(empty);
    }
  }
  el3("video-stage-3d").addEventListener("stagepick", (event) => {
    const detail = event.detail;
    if (detail) {
      logLine("info", `\u9009\u4E2D\u7269\u4F53\uFF1A${detail.label}`);
    } else {
      logLine("info", "\u70B9\u51FB\u7A7A\u767D\u5904\uFF0C\u53D6\u6D88\u9009\u4E2D");
    }
    renderPickList();
  });
  var _a;
  (_a = document.getElementById("video-pick-clear")) == null ? void 0 : _a.addEventListener("click", () => {
    stage == null ? void 0 : stage.setSelected(void 0);
    renderPickList();
  });
  var _a2;
  (_a2 = document.getElementById("view-tools")) == null ? void 0 : _a2.addEventListener("click", (event) => {
    var _a3;
    const target = event.target;
    if (target instanceof HTMLButtonElement && target.dataset.view) {
      const view = document.getElementById("vp-view");
      if (view) view.textContent = ((_a3 = target.textContent) == null ? void 0 : _a3.trim()) || "\u900F\u89C6";
    }
    if (target instanceof HTMLButtonElement && target.id === "view-quad") {
      const view = document.getElementById("vp-view");
      if (view) view.textContent = "\u56DB\u89C6\u7A97";
    }
  });
  var tabs = el3("video-tabs");
  tabs.addEventListener("click", (event) => {
    var _a3;
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    const panel = target.dataset.panel;
    if (!panel) return;
    for (const button of Array.from(tabs.querySelectorAll("button"))) button.classList.toggle("active", button === target);
    for (const node of Array.from(document.querySelectorAll(".panel"))) node.classList.toggle("active", node.id === `panel-${panel}`);
    const title = el3("video-panel-title");
    title.textContent = (_a3 = target.textContent) != null ? _a3 : "";
  });
  updatePanels();
  status.textContent = "\u5C31\u7EEA";
})();
//# sourceMappingURL=video.js.map
