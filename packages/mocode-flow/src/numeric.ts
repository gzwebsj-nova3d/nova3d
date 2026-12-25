export const EPS = 1e-9;
export function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${name}: 期望有限数值，实际得到 ${value}`);
  }
}
export function clamp01(value: number): number {
  assertFinite(value, 'clamp01');
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}
export function safeSqrt(value: number): number {
  assertFinite(value, 'safeSqrt');
  return value < 0 ? 0 : Math.sqrt(value);
}
export function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (const v of values) {
    assertFinite(v, 'mean');
    sum += v;
  }
  return sum / values.length;
}
