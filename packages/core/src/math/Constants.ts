export const EPSILON = 1e-6;
export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;
export const PI = Math.PI;
export const TWO_PI = Math.PI * 2;
export const HALF_PI = Math.PI * 0.5;
export const MathUtils = {
  clamp(v: number, min: number, max: number): number {
    return v < min ? min : v > max ? max : v;
  },
  lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  },
  inverseLerp(a: number, b: number, v: number): number {
    return a === b ? 0 : (v - a) / (b - a);
  },
  damp(a: number, b: number, lambda: number, dt: number): number {
    return MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));
  },
  smoothstep(edge0: number, edge1: number, x: number): number {
    const t = MathUtils.clamp(MathUtils.inverseLerp(edge0, edge1, x), 0, 1);
    return t * t * (3 - 2 * t);
  },
  wrapAngle(rad: number): number {
    let r = (rad + PI) % TWO_PI;
    if (r < 0) r += TWO_PI;
    return r - PI;
  },
  approxEquals(a: number, b: number, eps = EPSILON): boolean {
    return Math.abs(a - b) <= eps;
  },
  randomRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
  },
  ceilPowerOfTwo(v: number): number {
    return Math.pow(2, Math.ceil(Math.log2(Math.max(1, v))));
  },
  isPowerOfTwo(v: number): boolean {
    return (v & (v - 1)) === 0 && v !== 0;
  },
  nextId(prefix: string): string {
    nextIdCounter++;
    return `${prefix}_${nextIdCounter}`;
  }
};
let nextIdCounter = 0;