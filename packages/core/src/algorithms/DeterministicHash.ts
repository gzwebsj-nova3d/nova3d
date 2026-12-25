const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
export function avalanche(h: number): number {
  h = h >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
export function hashString(str: string, seed = FNV_OFFSET): number {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, FNV_PRIME) >>> 0;
  }
  return h >>> 0;
}
export function canonicalStringify(value: unknown, visiting = new WeakSet<object>()): string {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) return 'null';
    return JSON.stringify(value) ?? 'null';
  }
  if (visiting.has(value as object)) {
    throw new Error('DeterministicHash: 不支持循环引用');
  }
  visiting.add(value as object);
  try {
    if (value instanceof Date) return `"@date:${value.getTime()}"`;
    if (value instanceof Float32Array || value instanceof Float64Array) {
      return `[${Array.from(value).join(',')}]`;
    }
    if (Array.isArray(value)) {
      return `[${value.map((v) => canonicalStringify(v, visiting)).join(',')}]`;
    }
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj).sort();
    const parts: string[] = [];
    for (const key of keys) {
      if (obj[key] === undefined) continue;
      parts.push(`${JSON.stringify(key)}:${canonicalStringify(obj[key], visiting)}`);
    }
    return `{${parts.join(',')}}`;
  } finally {
    visiting.delete(value as object);
  }
}
export function toHex(value: number, width = 8): string {
  return (value >>> 0).toString(16).toUpperCase().padStart(width, '0');
}
export function stableFeature(value: unknown): string {
  const canonical = canonicalStringify(value);
  const hi = hashString(canonical, FNV_OFFSET);
  const lo = hashString(canonical, 0x9e3779b9);
  return `FEA:${toHex(hi)}${toHex(lo)}`;
}
export function featureSeed(feature: string): number {
  const hex = feature.startsWith('FEA:') ? feature.slice(4, 12) : feature.slice(0, 8);
  return parseInt(hex, 16) >>> 0;
}
export interface DriftParams {
  feature: string;
  shardId?: string;
  position?: readonly [number, number];
  timestamp?: number;
  secret?: number;
}
export const DEFAULT_DRIFT_SECRET = 0x1a2b3c4d;
export function driftCode(params: DriftParams): string {
  const secret = (params.secret ?? DEFAULT_DRIFT_SECRET) >>> 0;
  let h = hashString(params.feature, FNV_OFFSET) ^ secret;
  if (params.shardId) {
    h = avalanche(h ^ hashString(params.shardId, 0x85ebca6b));
  }
  if (params.position) {
    const [x, y] = params.position;
    h = avalanche(h ^ Math.imul(x | 0, 0x27d4eb2f) ^ Math.imul(y | 0, 0x165667b1));
  }
  if (params.timestamp !== undefined) {
    h = avalanche(h ^ Math.imul(params.timestamp | 0, 0x9e3779b1));
  }
  const hi = avalanche(h);
  const lo = avalanche(hi ^ 0xabcdef01);
  return `DRIFT:${toHex(hi)}${toHex(lo)}`;
}
export function hashCoords(x: number, y: number, seed = 0): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (x | 0), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (y | 0), 0xc2b2ae35) >>> 0;
  return avalanche(h);
}
