import type { Field } from './types';
export function field(rows: number, cols: number, fill = 0): Field {
  const data = new Float64Array(rows * cols);
  if (fill !== 0) data.fill(fill);
  return { data, rows, cols };
}
export function fieldFrom(data: ArrayLike<number>, rows: number, cols: number): Field {
  if (data.length !== rows * cols) {
    throw new Error(`fieldFrom: 数据长度 ${data.length} != ${rows}*${cols}`);
  }
  return { data: Float64Array.from(data), rows, cols };
}
export function fieldFromRows(rows: number[][]): Field {
  if (rows.length === 0) return { data: new Float64Array(0), rows: 0, cols: 0 };
  const cols = rows[0].length;
  const data = new Float64Array(rows.length * cols);
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].length !== cols) throw new Error('fieldFromRows: 行长度不一致');
    data.set(rows[i], i * cols);
  }
  return { data, rows: rows.length, cols };
}
export function cloneField(X: Field): Field {
  return { data: new Float64Array(X.data), rows: X.rows, cols: X.cols };
}
export function get(X: Field, i: number, c: number): number {
  return X.data[i * X.cols + c];
}
export function set(X: Field, i: number, c: number, value: number): void {
  X.data[i * X.cols + c] = value;
}
export function idx(X: Field, i: number, c: number): number {
  return i * X.cols + c;
}
export function allClose(a: Field, b: Field, atol = 1e-10, rtol = 1e-10): boolean {
  if (a.rows !== b.rows || a.cols !== b.cols) return false;
  for (let i = 0; i < a.data.length; i++) {
    const diff = Math.abs(a.data[i] - b.data[i]);
    if (diff > atol + rtol * Math.abs(b.data[i])) return false;
  }
  return true;
}
export function meanByChannel(X: Field): number[] {
  const out = new Array<number>(X.cols).fill(0);
  if (X.rows === 0) return out;
  for (let i = 0; i < X.rows; i++) {
    for (let c = 0; c < X.cols; c++) out[c] += X.data[i * X.cols + c];
  }
  for (let c = 0; c < X.cols; c++) out[c] /= X.rows;
  return out;
}
export function maxByChannel(X: Field): number[] {
  const out = new Array<number>(X.cols).fill(-Infinity);
  for (let i = 0; i < X.rows; i++) {
    for (let c = 0; c < X.cols; c++) {
      const v = X.data[i * X.cols + c];
      if (v > out[c]) out[c] = v;
    }
  }
  return out;
}
export function max(X: Field): number {
  let m = -Infinity;
  for (let i = 0; i < X.data.length; i++) if (X.data[i] > m) m = X.data[i];
  return m;
}
export function min(X: Field): number {
  let m = Infinity;
  for (let i = 0; i < X.data.length; i++) if (X.data[i] < m) m = X.data[i];
  return m;
}
export function energy(X: Field): number {
  if (X.data.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < X.data.length; i++) sum += X.data[i] * X.data[i];
  return sum / X.data.length;
}
export function clipInPlace(X: Field, lo = 0, hi = 1): void {
  for (let i = 0; i < X.data.length; i++) {
    if (X.data[i] < lo) X.data[i] = lo;
    else if (X.data[i] > hi) X.data[i] = hi;
  }
}
export function rowNorm(X: Field): Float64Array {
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
