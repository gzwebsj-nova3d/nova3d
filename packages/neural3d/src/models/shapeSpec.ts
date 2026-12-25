export const SHAPE_TYPES = [
  'box', 'sphere', 'icosphere', 'capsule', 'cylinder',
  'cone', 'pyramid', 'wedge', 'torus', 'ribbon',
] as const;
export type ShapeType = (typeof SHAPE_TYPES)[number];
export const MAX_PARTS = 3;
export const TYPE_DIM = SHAPE_TYPES.length;      
export const PART_DIM = TYPE_DIM + 3 + 3 + 3 + 1;      
export const CODE_DIM = MAX_PARTS * PART_DIM;      
export interface ShapePart {
  type: ShapeType;
  position: [number, number, number];
  scale: [number, number, number];
  color: [number, number, number];
  presence: number;
}
export interface ShapeSpec {
  parts: ShapePart[];
  source?: 'text' | 'image';
}
function sigmoid(x: number): number { return 1 / (1 + Math.exp(-x)); }
function tanh(x: number): number { return Math.tanh(x); }
export function decodeShapeCode(code: ArrayLike<number>, presenceThreshold = 0.42): ShapeSpec {
  if (code.length < CODE_DIM) throw new Error(`形状码长度 ${code.length} < ${CODE_DIM}`);
  const parts: ShapePart[] = [];
  for (let p = 0; p < MAX_PARTS; p++) {
    const base = p * PART_DIM;
    let best = 0, bestLogit = -Infinity;
    for (let t = 0; t < TYPE_DIM; t++) {
      const v = code[base + t];
      if (v > bestLogit) { bestLogit = v; best = t; }
    }
    const presence = sigmoid(code[base + 19]);
    const part: ShapePart = {
      type: SHAPE_TYPES[best],
      position: [tanh(code[base + 10]) * 2, tanh(code[base + 11]) * 1.5, tanh(code[base + 12]) * 2],
      scale: [
        Math.max(0.12, sigmoid(code[base + 13]) * 3),
        Math.max(0.12, sigmoid(code[base + 14]) * 3),
        Math.max(0.12, sigmoid(code[base + 15]) * 3),
      ],
      color: [sigmoid(code[base + 16]), sigmoid(code[base + 17]), sigmoid(code[base + 18])],
      presence,
    };
    if (presence >= presenceThreshold) parts.push(part);
  }
  if (parts.length === 0) {
    const base = 0;
    let best = 0, bestLogit = -Infinity;
    for (let t = 0; t < TYPE_DIM; t++) if (code[base + t] > bestLogit) { bestLogit = code[base + t]; best = t; }
    parts.push({
      type: SHAPE_TYPES[best],
      position: [tanh(code[base + 10]) * 2, tanh(code[base + 11]) * 1.5, tanh(code[base + 12]) * 2],
      scale: [
        Math.max(0.12, sigmoid(code[base + 13]) * 3),
        Math.max(0.12, sigmoid(code[base + 14]) * 3),
        Math.max(0.12, sigmoid(code[base + 15]) * 3),
      ],
      color: [sigmoid(code[base + 16]), sigmoid(code[base + 17]), sigmoid(code[base + 18])],
      presence: 1,
    });
  }
  return { parts };
}
export function encodeShapeSpec(spec: ShapeSpec): Float64Array {
  const code = new Float64Array(CODE_DIM);
  const invSigmoid = (y: number) => Math.log(Math.max(1e-6, Math.min(1 - 1e-6, y)) / (1 - Math.max(1e-6, Math.min(1 - 1e-6, y))));
  const invTanh = (y: number) => 0.5 * Math.log((1 + y) / (1 - y));
  for (let p = 0; p < MAX_PARTS; p++) {
    const base = p * PART_DIM;
    const part = spec.parts[p];
    if (!part) { code[base + 19] = -6; continue; }               
    const ti = SHAPE_TYPES.indexOf(part.type);
    code[base + (ti < 0 ? 0 : ti)] = 4;            
    code[base + 10] = invTanh(part.position[0] / 2);
    code[base + 11] = invTanh(part.position[1] / 1.5);
    code[base + 12] = invTanh(part.position[2] / 2);
    code[base + 13] = invSigmoid(part.scale[0] / 3);
    code[base + 14] = invSigmoid(part.scale[1] / 3);
    code[base + 15] = invSigmoid(part.scale[2] / 3);
    code[base + 16] = invSigmoid(part.color[0]);
    code[base + 17] = invSigmoid(part.color[1]);
    code[base + 18] = invSigmoid(part.color[2]);
    code[base + 19] = invSigmoid(Math.max(0.01, Math.min(0.99, part.presence ?? 1)));
  }
  return code;
}
