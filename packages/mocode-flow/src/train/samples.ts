import { clamp01 } from '../numeric';
import { createRandom } from './random';
export interface ResponseSample {
  grad: number;
  avgG: number;
  avgV: number;
  targetE: number;
  targetQ: number;
}
export function teacherE(s: number): number {
  if (!(s >= 0 && s <= 1)) throw new Error(`教师曲线输入须落在 [0,1]，实际 ${s}`);
  return s <= 0.5 ? s / 0.5 : (1 - s) / 0.5;
}
export function teacherQ(s: number, freq = 3, decay = 1.5): number {
  if (!(s >= 0 && s <= 1)) throw new Error(`教师曲线输入须落在 [0,1]，实际 ${s}`);
  const pulse = 0.5 + 0.5 * Math.cos(2 * Math.PI * freq * s);
  return clamp01(Math.exp(-decay * s) * pulse);
}
export function generateSamples(count: number, seed: number): ResponseSample[] {
  if (!Number.isInteger(count) || count < 2) throw new Error('样本数必须是 ≥2 的整数');
  const random = createRandom(seed);
  const samples: ResponseSample[] = [];
  for (let i = 0; i < count; i++) {
    const grad = random.next();
    const avgG = random.next();
    const avgV = 0.1 + 0.9 * random.next();
    samples.push({
      grad,
      avgG,
      avgV,
      targetE: teacherE(grad),
      targetQ: teacherQ(avgG)
    });
  }
  return samples;
}
