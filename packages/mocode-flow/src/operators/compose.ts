import type { FlowParticle } from '../particle';
export type ParticleOp = (input: readonly FlowParticle[]) => FlowParticle[];
export function composeOps(...ops: readonly ParticleOp[]): ParticleOp {
  return (input) => ops.reduce<FlowParticle[]>((acc, op) => op(acc), [...input]);
}
export function assertClosure(input: readonly FlowParticle[], output: readonly FlowParticle[]): void {
  if (input.length !== output.length) {
    throw new Error(`闭包违反：输入 ${input.length} 个粒子，输出 ${output.length} 个`);
  }
  const byId = new Map(input.map((p) => [p.id, p]));
  for (const q of output) {
    const p = byId.get(q.id);
    if (!p) throw new Error(`闭包违反：输出含未知 id ${q.id}`);
    if (q.tags !== p.tags && q.tags.join(',') !== p.tags.join(',')) {
      throw new Error(`闭包违反：粒子 ${q.id} 的标签集被算子修改`);
    }
    if (q.v.join(',') !== p.v.join(',')) throw new Error(`闭包违反：粒子 ${q.id} 的速度被算子修改`);
    if (q.active !== p.active) throw new Error(`闭包违反：粒子 ${q.id} 的 active 标记被算子修改`);
  }
}
