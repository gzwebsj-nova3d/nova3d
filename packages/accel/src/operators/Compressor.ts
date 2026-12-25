import { hashString } from '@nova3d/core';
export type BlockCategory = 'logical' | 'keyword';
export type QuantizationRegion = 'red' | 'central' | 'yellow';
export interface CompressorConfig {
  minBits: number;
  maxBits: number;
  epsMin: number;
  epsMax: number;
  nodeCount: number;
}
const DEFAULT_CONFIG: CompressorConfig = {
  minBits: 3,
  maxBits: 8,
  epsMin: 0.001,
  epsMax: 0.1,
  nodeCount: 4
};
export function hashToNode(layer: number, category: BlockCategory, nodeCount = 4): number {
  if (!Number.isInteger(layer) || layer < 0) throw new RangeError('layer must be a non-negative integer');
  if (!Number.isInteger(nodeCount) || nodeCount < 1) throw new RangeError('nodeCount must be >= 1');
  if (category !== 'logical' && category !== 'keyword') throw new TypeError('invalid block category');
  return hashString(`${layer}_${category}`) % nodeCount;
}
function validateBits(bits: number, config: CompressorConfig): void {
  if (!Number.isInteger(bits) || bits < config.minBits || bits > config.maxBits) {
    throw new RangeError(`bits must be an integer in [${config.minBits}, ${config.maxBits}]`);
  }
}
export function quantize(values: readonly number[], bits: number, config: CompressorConfig = DEFAULT_CONFIG): {
  codes: number[];
  scale: number;
} {
  validateBits(bits, config);
  if (values.some((v) => !Number.isFinite(v))) throw new TypeError('values must be finite numbers');
  const qmax = (1 << (bits - 1)) - 1;
  let peak = 0;
  for (const value of values) peak = Math.max(peak, Math.abs(value));
  const scale = peak > 0 ? peak / qmax : 1;
  const codes = values.map((value) => Math.max(-qmax, Math.min(qmax, Math.round(value / scale))));
  return { codes, scale };
}
export interface AdaptiveQuantizeResult {
  values: number[];
  codes: number[];
  scale: number;
  region: QuantizationRegion;
  bits: number;
  error: number;
}
export function adaptiveQuantize(
  values: readonly number[],
  initialBits: number,
  originalNorm: number,
  config: CompressorConfig = DEFAULT_CONFIG
): AdaptiveQuantizeResult {
  validateBits(initialBits, config);
  if (values.some((v) => !Number.isFinite(v))) throw new TypeError('values must be finite numbers');
  if (!Number.isFinite(originalNorm) || originalNorm < 0) {
    throw new RangeError('originalNorm must be finite and non-negative');
  }
  if (config.epsMin < 0 || config.epsMax <= config.epsMin) {
    throw new RangeError('require 0 <= epsMin < epsMax');
  }
  const norm = originalNorm > 0
    ? originalNorm
    : Math.sqrt(values.reduce((sum, v) => sum + v * v, 0));
  const measure = (bits: number) => {
    const { codes, scale } = quantize(values, bits, config);
    let squared = 0;
    for (let i = 0; i < values.length; i++) {
      const diff = values[i] - codes[i] * scale;
      squared += diff * diff;
    }
    const error = norm > 0 ? Math.sqrt(squared) / norm : 0;
    return { codes, scale, error };
  };
  let bits = Math.max(config.minBits, Math.min(config.maxBits, initialBits));
  let measured = measure(bits);
  if (measured.error > config.epsMax) {
    while (measured.error > config.epsMax && bits < config.maxBits) {
      bits++;
      measured = measure(bits);
    }
  } else if (measured.error < config.epsMin) {
    while (measured.error < config.epsMin && bits > config.minBits) {
      const candidate = measure(bits - 1);
      if (candidate.error > config.epsMax) break;
      bits--;
      measured = candidate;
    }
  }
  const region: QuantizationRegion =
    measured.error > config.epsMax ? 'red' : measured.error < config.epsMin ? 'yellow' : 'central';
  return {
    values: measured.codes.map((code) => code * measured.scale),
    codes: measured.codes,
    scale: measured.scale,
    region,
    bits,
    error: measured.error
  };
}
export function chunk<T>(values: readonly T[], chunkSize: number): T[][] {
  if (!Number.isInteger(chunkSize) || chunkSize < 1) throw new RangeError('chunkSize must be >= 1');
  const result: T[][] = [];
  for (let i = 0; i < values.length; i += chunkSize) {
    result.push(values.slice(i, i + chunkSize));
  }
  return result;
}
export function distribute<T>(
  blocks: readonly T[],
  categoryOf: (block: T, index: number) => BlockCategory,
  nodeCount = 4
): Map<number, Array<{ index: number; block: T }>> {
  const groups = new Map<number, Array<{ index: number; block: T }>>();
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const node = hashToNode(i, categoryOf(block, i), nodeCount);
    let list = groups.get(node);
    if (!list) {
      list = [];
      groups.set(node, list);
    }
    list.push({ index: i, block });
  }
  return groups;
}
