import { SHAPE_TYPES } from '../models/shapeSpec';
export const VOCAB: string[] = [
  '<pad>', '<unk>',
  'sphere', 'ball', '球', '球体', '圆球',
  'box', 'cube', '立方体', '方块', '盒子',
  'icosphere', '二十面体',
  'capsule', '胶囊',
  'cylinder', '圆柱', '圆柱体',
  'cone', '圆锥',
  'pyramid', '金字塔',
  'wedge', '楔形',
  'torus', 'ring', '圆环', '环',
  'ribbon', '带', '飘带',
  'red', '红', '红色', '赤',
  'blue', '蓝', '蓝色',
  'green', '绿', '绿色',
  'yellow', '黄', '黄色',
  'black', '黑', '黑色',
  'white', '白', '白色',
  'purple', '紫', '紫色',
  'orange', '橙', '橙色',
  'big', 'large', '大', '巨大',
  'small', 'tiny', '小', '迷你',
  'tall', '高', '修长',
  'wide', '宽',
  'a', 'an', 'the', 'one', '一个', '一只', '的', 'model', 'object', '3d', 'shape', '模型', '物体',
];
const TOKEN_TO_ID = new Map(VOCAB.map((t, i) => [t, i]));
export const VOCAB_SIZE = VOCAB.length;
export const MAX_TOKENS = 12;
function graphemes(text: string): string[] {
  const seg = (Intl as unknown as { Segmenter?: new (loc: string, opt: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  if (seg) {
    const s = new seg('zh', { granularity: 'grapheme' });
    return Array.from(s.segment(text)).map((x) => x.segment);
  }
  return Array.from(text);
}
export function tokenize(text: string): number[] {
  const lower = text.toLowerCase().replace(/[\s,，。.!！?？_\-—"'“”]/g, '');
  const chars = graphemes(lower);
  const ids: number[] = [];
  let i = 0;
  const byLen = VOCAB.map((w, id) => ({ w, id })).filter((x) => x.w.length > 1).sort((a, b) => b.w.length - a.w.length);
  while (i < chars.length) {
    let matched = false;
    for (const { w, id } of byLen) {
      const wchars = graphemes(w);
      if (i + wchars.length <= chars.length && wchars.every((c, k) => c === chars[i + k])) {
        ids.push(id);
        i += wchars.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      ids.push(TOKEN_TO_ID.get(chars[i]) ?? 1);
      i++;
    }
  }
  return ids.length ? ids : [1];
}
export function encodeText(text: string): number[] {
  const ids = tokenize(text).slice(0, MAX_TOKENS);
  const out = new Array<number>(MAX_TOKENS).fill(0);         
  for (let i = 0; i < ids.length; i++) out[i] = ids[i];
  return out;
}
export function keywordShapeType(text: string): (typeof SHAPE_TYPES)[number] | null {
  const lower = text.toLowerCase();
  const rules: Array<[RegExp, (typeof SHAPE_TYPES)[number]]> = [
    [/球|sphere|ball|圆球/, 'sphere'],
    [/icosphere|二十面体/, 'icosphere'],
    [/立方|方块|盒子|box|cube/, 'box'],
    [/胶囊|capsule/, 'capsule'],
    [/圆柱|cylinder/, 'cylinder'],
    [/圆锥|cone/, 'cone'],
    [/金字塔|pyramid/, 'pyramid'],
    [/楔形|wedge/, 'wedge'],
    [/圆环|torus|ring|环/, 'torus'],
    [/飘带|ribbon|带/, 'ribbon'],
  ];
  for (const [re, type] of rules) if (re.test(lower)) return type;
  return null;
}
export function keywordColor(text: string): [number, number, number] | null {
  const lower = text.toLowerCase();
  const rules: Array<[RegExp, [number, number, number]]> = [
    [/红|red|赤/, [0.9, 0.15, 0.12]],
    [/蓝|blue/, [0.12, 0.4, 0.92]],
    [/绿|green/, [0.15, 0.78, 0.3]],
    [/黄|yellow/, [0.95, 0.85, 0.12]],
    [/黑|black/, [0.08, 0.08, 0.1]],
    [/白|white/, [0.95, 0.95, 0.95]],
    [/紫|purple/, [0.6, 0.25, 0.85]],
    [/橙|orange/, [0.98, 0.55, 0.1]],
  ];
  for (const [re, color] of rules) if (re.test(lower)) return color;
  return null;
}
export function keywordScale(text: string): [number, number, number] {
  const lower = text.toLowerCase();
  if (/巨大|big|large|大/.test(lower)) return [2.2, 2.2, 2.2];
  if (/迷你|小|small|tiny/.test(lower)) return [0.6, 0.6, 0.6];
  if (/修长|高|tall/.test(lower)) return [0.8, 2.4, 0.8];
  if (/宽|wide/.test(lower)) return [2.4, 0.8, 1.2];
  return [1.2, 1.2, 1.2];
}
