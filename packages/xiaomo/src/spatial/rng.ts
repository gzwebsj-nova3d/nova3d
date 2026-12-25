const PCG_MULTIPLIER = 747796405;
const PCG_INCREMENT = 2891336453;
export class Rng {
  private state: number;
  constructor(seed = 0) {
    this.state = (seed >>> 0) || 0x9e3779b9;
    this.nextUint32();
  }
  nextUint32(): number {
    const state = this.state;
    this.state = (Math.imul(state, PCG_MULTIPLIER) + PCG_INCREMENT) >>> 0;
    let word = state;
    const count = ((word >>> 28) + 4) | 0;
    word = (word >>> count) | (word << (32 - count));
    word = (word * 277803737) >>> 0;
    return ((word >>> 22) | word) >>> 0;
  }
  random(): number {
    return this.nextUint32() / 4294967296;
  }
  uniformRange(scale: number): number {
    return this.random() * scale;
  }
  uniform(low: number, high: number): number {
    return low + (high - low) * this.random();
  }
  normal(): number {
    let u = this.random();
    if (u <= 0) u = 1 / 4294967296;
    const v = this.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  normalScale(scale: number): number {
    return this.normal() * scale;
  }
  randomArray(n: number): Float64Array {
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = this.random();
    return out;
  }
  normalArray(n: number, scale = 1): Float64Array {
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = this.normal() * scale;
    return out;
  }
}
export function shuffledIndices(n: number, rng: Rng): Int32Array {
  const idx = new Int32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng.random() * (i + 1));
    const tmp = idx[i];
    idx[i] = idx[j];
    idx[j] = tmp;
  }
  return idx;
}
