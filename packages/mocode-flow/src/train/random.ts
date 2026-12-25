export interface RandomSource {
  next(): number;
  range(min: number, max: number): number;
  shuffle<T>(values: readonly T[]): T[];
}
export function createRandom(seed: number): RandomSource {
  if (!Number.isInteger(seed)) throw new Error(`种子必须是整数，实际 ${seed}`);
  let s = seed >>> 0;
  if (s === 0) s = 0x9e3779b9;
  const next = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + (max - min) * next(),
    shuffle: <T>(values: readonly T[]): T[] => {
      const out = [...values];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    }
  };
}
