import { hashString } from '@nova3d/core';
export interface SweepConfig {
  ngl: number;
  batch: number;
  ubatch: number;
  threads: number;
  cacheType: 'f16' | 'q8_0';
  fa: boolean;
  ctx: number;
}
export const DEFAULT_CONFIG: SweepConfig = {
  ngl: 99,
  batch: 128,
  ubatch: 128,
  threads: 8,
  cacheType: 'f16',
  fa: false,
  ctx: 4096
};
export interface SweepSpec {
  fixed?: Partial<SweepConfig>;
  grid?: Partial<Record<keyof SweepConfig, unknown[]>>;
  samples?: number;
  tokens?: number;
  warmupTokens?: number;
}
export interface NormalizedSweepSpec {
  fixed: SweepConfig;
  grid: Partial<Record<keyof SweepConfig, unknown[]>>;
  samples: number;
  tokens: number;
  warmupTokens: number;
}
export const MAX_CONFIGURATIONS = 16;
const PARAM_KEYS: ReadonlyArray<keyof SweepConfig> = [
  'ngl', 'batch', 'ubatch', 'threads', 'cacheType', 'fa', 'ctx'
];
function isInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}
function validateValue(key: keyof SweepConfig, value: unknown): SweepConfig[keyof SweepConfig] {
  switch (key) {
    case 'ngl':
      if (!isInt(value) || value < 0 || value > 99) throw new RangeError('ngl must be an integer in [0, 99]');
      return value;
    case 'batch':
    case 'ubatch':
    case 'threads':
    case 'ctx':
      if (!isInt(value) || value <= 0) throw new RangeError(`${key} must be a positive integer`);
      return value;
    case 'cacheType':
      if (value !== 'f16' && value !== 'q8_0') throw new RangeError("cacheType must be 'f16' or 'q8_0'");
      return value;
    case 'fa':
      if (typeof value !== 'boolean') throw new TypeError('fa must be a boolean');
      return value;
    default:
      throw new Error(`unsupported sweep parameter: ${String(key)}`);
  }
}
function assertCrossFields(config: SweepConfig): void {
  if (config.ubatch > config.batch) throw new RangeError('ubatch must not exceed batch');
}
export function configHash(config: SweepConfig): string {
  const keys = PARAM_KEYS.slice().sort();
  const canonical: Record<string, unknown> = {};
  for (const key of keys) canonical[key] = config[key];
  return hashString(JSON.stringify(canonical)).toString(16).padStart(8, '0');
}
function dedupe<T>(values: T[]): T[] {
  return [...new Set(values)];
}
export function validateSpec(raw: SweepSpec): NormalizedSweepSpec {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new TypeError('sweep spec must be an object');
  }
  const fixed: SweepConfig = { ...DEFAULT_CONFIG };
  if (raw.fixed) {
    for (const [key, value] of Object.entries(raw.fixed)) {
      if (!(PARAM_KEYS as string[]).includes(key)) throw new Error(`unsupported fixed parameter: ${key}`);
      (fixed as unknown as Record<string, unknown>)[key] = validateValue(key as keyof SweepConfig, value);
    }
  }
  const grid: Partial<Record<keyof SweepConfig, unknown[]>> = {};
  if (raw.grid) {
    for (const [key, values] of Object.entries(raw.grid)) {
      if (!(PARAM_KEYS as string[]).includes(key)) throw new Error(`unsupported grid parameter: ${key}`);
      if (!Array.isArray(values) || values.length === 0) {
        throw new TypeError(`grid values for ${key} must be a non-empty array`);
      }
      const k = key as keyof SweepConfig;
      grid[k] = dedupe(values.map((v) => validateValue(k, v))) as SweepConfig[keyof SweepConfig][] as never;
    }
  }
  for (const key of Object.keys(grid) as Array<keyof SweepConfig>) {
    delete (fixed as unknown as Record<string, unknown>)[key];
  }
  if (Object.keys(grid).length === 0) assertCrossFields(fixed);
  const samples = raw.samples ?? 5;
  const tokens = raw.tokens ?? 128;
  const warmupTokens = raw.warmupTokens ?? 16;
  if (!isInt(samples) || samples < 5) throw new RangeError('samples must be an integer >= 5');
  if (!isInt(tokens) || tokens < 128) throw new RangeError('tokens must be an integer >= 128');
  if (!isInt(warmupTokens) || warmupTokens < 0 || warmupTokens > 32) {
    throw new RangeError('warmupTokens must be an integer in [0, 32]');
  }
  return { fixed, grid, samples, tokens, warmupTokens };
}
export function expandGrid(spec: SweepSpec): SweepConfig[] {
  const normalized = validateSpec(spec);
  const keys = (Object.keys(normalized.grid) as Array<keyof SweepConfig>).sort();
  if (keys.length === 0) return [{ ...normalized.fixed }];
  let configs: SweepConfig[] = [{ ...normalized.fixed }];
  for (const key of keys) {
    const values = normalized.grid[key]!;
    const next: SweepConfig[] = [];
    for (const config of configs) {
      for (const value of values) {
        const candidate = { ...config, [key]: value } as SweepConfig;
        if (key === 'batch' && candidate.ubatch > candidate.batch) candidate.ubatch = candidate.batch;
        assertCrossFields(candidate);
        next.push(candidate);
      }
    }
    configs = next;
  }
  const seen = new Set<string>();
  return configs.filter((config) => {
    const hash = configHash(config);
    if (seen.has(hash)) return false;
    seen.add(hash);
    return true;
  });
}
export interface SweepStages {
  coarse: SweepConfig[];
  deferred: SweepConfig[][];
}
export function createStages(spec: SweepSpec, maxConfigurations = MAX_CONFIGURATIONS): SweepStages {
  if (!isInt(maxConfigurations) || maxConfigurations < 3) {
    throw new RangeError('maxConfigurations must be an integer >= 3');
  }
  const normalized = validateSpec(spec);
  const full = expandGrid(spec);
  if (full.length <= maxConfigurations) return { coarse: full, deferred: [] };
  const coarseBudget = Math.max(3, Math.floor(maxConfigurations / 2));
  const keys = (Object.keys(normalized.grid) as Array<keyof SweepConfig>).sort();
  const centerValues: Partial<SweepConfig> = {};
  for (const key of keys) {
    const values = normalized.grid[key]!;
    (centerValues as unknown as Record<string, unknown>)[key] = values[Math.floor((values.length - 1) / 2)];
  }
  const center = { ...normalized.fixed, ...centerValues } as SweepConfig;
  assertCrossFields(center);
  const candidates: SweepConfig[] = [{ ...center }];
  for (const key of keys) {
    const values = normalized.grid[key]!;
    const centerValue = centerValues[key];
    for (const value of values) {
      if (value === centerValue) continue;
      const candidate = { ...center, [key]: value } as SweepConfig;
      try {
        assertCrossFields(candidate);
      } catch {
        continue;
      }
      candidates.push(candidate);
    }
  }
  const seen = new Set<string>();
  const coarse: SweepConfig[] = [];
  for (const config of candidates) {
    const hash = configHash(config);
    if (seen.has(hash)) continue;
    seen.add(hash);
    coarse.push(config);
    if (coarse.length >= coarseBudget) break;
  }
  const deferred = full.filter((config) => !seen.has(configHash(config)));
  return { coarse, deferred: [deferred] };
}
export function refinementCandidates(
  spec: SweepSpec,
  best: SweepConfig,
  alreadyTested: Iterable<string>,
  limit: number
): SweepConfig[] {
  if (limit <= 0) return [];
  const normalized = validateSpec(spec);
  const tested = new Set(alreadyTested);
  const result: SweepConfig[] = [];
  for (const key of (Object.keys(normalized.grid) as Array<keyof SweepConfig>).sort()) {
    const values = normalized.grid[key]!;
    const index = values.indexOf(best[key]);
    if (index < 0) continue;
    const neighbors = [index - 1, index + 1].filter((i) => i >= 0 && i < values.length);
    for (const neighbor of neighbors) {
      const candidate = { ...best, [key]: values[neighbor] } as SweepConfig;
      try {
        assertCrossFields(candidate);
      } catch {
        continue;
      }
      const hash = configHash(candidate);
      if (tested.has(hash)) continue;
      tested.add(hash);
      result.push(candidate);
      if (result.length >= limit) return result;
    }
  }
  return result;
}
export function shuffled<T>(configs: readonly T[], seed: number): T[] {
  const result = configs.slice();
  let state = seed >>> 0;
  const random = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export interface Measurement {
  config: SweepConfig;
  decodeTokensPerSecond: number;
  ttftSeconds: number;
}
export function score(measurement: Measurement): number {
  return measurement.decodeTokensPerSecond - measurement.ttftSeconds * 2;
}
export function bestOf(measurements: readonly Measurement[]): Measurement | null {
  let best: Measurement | null = null;
  let bestScore = -Infinity;
  for (const measurement of measurements) {
    const s = score(measurement);
    if (s > bestScore) {
      best = measurement;
      bestScore = s;
    }
  }
  return best;
}
