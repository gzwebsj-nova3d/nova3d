import { describe, it, expect } from 'vitest';
import {
  SlotHeadTextModel, TextTo3DModel, createTextModel,
} from '../src/models/textModel';
import { tokenize, encodeText, MAX_TOKENS } from '../src/data/text';
import { generateHardTextDataset, generateTextDataset } from '../src/data/dataset';
import { decodeShapeCode, CODE_DIM, MAX_PARTS } from '../src/models/shapeSpec';
import { tensor } from '../src/tensor/Tensor';
import { mseLoss } from '../src/nn/loss';
const SMALL = { embedDim: 32, hidden: 64, layers: 2, slotHeads: true };
describe('hard 文本 mention-token 对齐（槽位头架构前提）', () => {
  it('每个 mention 恰好 2 token，mention k 占据 tok2k/tok2k+1', () => {
    const data = generateHardTextDataset(300, 0xFACE);
    for (const s of data) {
      const n = tokenize(s.text).length;
      expect(n).toBe(s.spec.parts.length * 2);
      expect(n).toBeLessThanOrEqual(MAX_TOKENS);
    }
  });
  it('easy 文本 token 数不超上限', () => {
    const data = generateTextDataset(200, 0xBEEF);
    for (const s of data) expect(tokenize(s.text).length).toBeLessThanOrEqual(MAX_TOKENS);
  });
});
describe('SlotHeadTextModel', () => {
  it('forward 输出 [B, 60]，与 decodeShapeCode 布局兼容', () => {
    const m = new SlotHeadTextModel(SMALL);
    const out = m.forward(tensor(encodeText('red ball blue cube green cone'), [1, MAX_TOKENS]));
    expect(out.shape).toEqual([1, CODE_DIM]);
    const spec = decodeShapeCode(out.data, 0.42);
    expect(spec.parts.length).toBeGreaterThanOrEqual(1);
    expect(spec.parts.length).toBeLessThanOrEqual(MAX_PARTS);
  });
  it('backward 梯度流通：头参数与 trunk 嵌入均有梯度', () => {
    const m = new SlotHeadTextModel(SMALL);
    const data = generateHardTextDataset(2, 0xC0DE);
    const n = data.length;
    const x = tensor(new Float64Array(data.flatMap((s) => Array.from(encodeText(s.text)))), [n, MAX_TOKENS]);
    const y = tensor(new Float64Array(n * CODE_DIM).fill(0.5), [n, CODE_DIM]);
    mseLoss(m.forward(x), y).backward();
    const grads = new Map(m.parameters().map(({ name, param }) => [name, param.grad]));
    expect(grads.get('head0.fc1.W')!.some((v) => v !== 0)).toBe(true);
    expect(grads.get('embed.weight')!.some((v) => v !== 0)).toBe(true);
  });
  it('冻结 trunk 时梯度止于头输入，trunk 参数无梯度', () => {
    const m = new SlotHeadTextModel(SMALL);
    for (const { name, param } of m.parameters()) if (!name.startsWith('head')) param.requiresGrad = false;
    const data = generateHardTextDataset(2, 0xC0DE);
    const n = data.length;
    const x = tensor(new Float64Array(data.flatMap((s) => Array.from(encodeText(s.text)))), [n, MAX_TOKENS]);
    const y = tensor(new Float64Array(n * CODE_DIM).fill(0.5), [n, CODE_DIM]);
    mseLoss(m.forward(x), y).backward();
    const grads = new Map(m.parameters().map(({ name, param }) => [name, param.grad]));
    expect(grads.get('head1.fc2.W')!.some((v) => v !== 0)).toBe(true);
    expect(grads.get('embed.weight')).toBeNull();
    expect(grads.get('fc2.W')).toBeNull();
  });
  it('热启动：加载不含 fc3 的 trunk 权重后 stateDict 含头参数', () => {
    const ref = new TextTo3DModel({ embedDim: 32, hidden: 64, layers: 2 });
    const dict = Object.fromEntries(Object.entries(ref.stateDict()).filter(([k]) => !k.startsWith('fc3.')));
    const m = new SlotHeadTextModel({ embedDim: 32, hidden: 64, layers: 2, slotHeads: true });
    expect(() => m.loadStateDict(dict)).not.toThrow();
    expect(m.stateDict().hasOwnProperty('head0.fc1.W')).toBe(true);
  });
  it('同种子构造确定性：两次初始化 forward 输出逐位一致', () => {
    const input = tensor(encodeText('red ball blue cube green cone'), [1, MAX_TOKENS]);
    const a = new SlotHeadTextModel(SMALL).forward(input).data;
    const b = new SlotHeadTextModel(SMALL).forward(input).data;
    expect(Array.from(b)).toEqual(Array.from(a));
  });
});
describe('createTextModel 分派', () => {
  it('slotHeads:true → 槽位头架构；缺省 → 平展 MLP', () => {
    expect(createTextModel({ slotHeads: true })).toBeInstanceOf(SlotHeadTextModel);
    expect(createTextModel({})).toBeInstanceOf(TextTo3DModel);
    expect(createTextModel()).toBeInstanceOf(TextTo3DModel);
  });
});
