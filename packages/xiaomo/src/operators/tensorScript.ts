import type { TensorRequest, TensorValue } from './types';
import { tensorOperatorRegistry, type TensorBuildContext } from './operatorRegistry';
const MAX_TENSOR_ELEMENTS = 1_000_000;
const MAX_TENSOR_DEPTH = 32;
interface TensorInfo {
  shape: number[];
  elements: number;
}
export interface TensorScript {
  source: string;
  inputShape: number[];
  inputElements: number;
}
function inspectTensor(value: TensorValue, depth = 0): TensorInfo {
  if (depth > MAX_TENSOR_DEPTH) throw new Error('张量嵌套层数超过 32');
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('张量只支持有限数值');
    return { shape: [], elements: 1 };
  }
  if (!Array.isArray(value)) throw new Error('张量元素必须是数字或数组');
  let childShape: number[] | undefined;
  let elements = 0;
  for (const child of value) {
    const info = inspectTensor(child, depth + 1);
    if (childShape && !sameShape(childShape, info.shape)) {
      throw new Error('张量数组必须是规则的 N 维矩形结构');
    }
    childShape = info.shape;
    elements += info.elements;
    if (elements > MAX_TENSOR_ELEMENTS) throw new Error('张量元素数量超过 1000000');
  }
  return { shape: [value.length, ...(childShape ?? [])], elements };
}
function sameShape(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
function integer(value: number, name: string, min = -2_147_483_648, max = 2_147_483_647): number {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} 必须是 ${min}..${max} 范围内的整数`);
  }
  return value;
}
function pair(value: readonly [number, number] | undefined, name: string, fallback: readonly [number, number], min: number): [number, number] {
  const result = value ?? fallback;
  if (result.length !== 2) throw new Error(`${name} 必须包含两个整数`);
  return [integer(result[0], `${name}[0]`, min), integer(result[1], `${name}[1]`, min)];
}
function requireInputs(request: TensorRequest, count: number): void {
  if (request.inputs.length !== count) {
    throw new Error(`${request.op} 需要 ${count} 个输入，实际收到 ${request.inputs.length} 个`);
  }
}
function requireTensorInput(request: TensorRequest, index: number): void {
  if (typeof request.inputs[index] === 'number') {
    throw new Error(`${request.op} 的第 ${index + 1} 个输入必须是张量数组`);
  }
}
export function buildTensorScript(request: TensorRequest): TensorScript {
  if (!request || typeof request !== 'object') throw new Error('缺少张量请求');
  if (!Array.isArray(request.inputs) || request.inputs.length === 0) {
    throw new Error('inputs 必须是非空数组');
  }
  const inputInfo = request.inputs.map((input) => inspectTensor(input));
  const declarations: string[] = [];
  const refs = request.inputs.map((input, index) => {
    if (typeof input === 'number') return JSON.stringify(input);
    const name = `__nova_input_${index}`;
    declarations.push(`void ${name} : int = tensor(${JSON.stringify(input)})`);
    return name;
  });
  const ctx: TensorBuildContext = {
    request,
    refs,
    inputInfo,
    requireInputs: (count) => requireInputs(request, count),
    requireTensorInput: (index) => requireTensorInput(request, index),
    integer,
    pair
  };
  const expression = tensorOperatorRegistry.build(request.op, ctx);
  const source = `${declarations.join('\n')}${declarations.length ? '\n' : ''}void __nova_output : int = ${expression}\n>> print >> tensor_to_array(__nova_output)\n`;
  return {
    source,
    inputShape: inputInfo[0].shape,
    inputElements: inputInfo[0].elements
  };
}
export function parseTensorOutput(stdout: string): TensorValue {
  const lines = stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (let index = lines.length - 1; index >= 0; index--) {
    try {
      const value = JSON.parse(lines[index]) as TensorValue;
      inspectTensor(value);
      return value;
    } catch {
    }
  }
  const start = stdout.indexOf('[');
  const end = stdout.lastIndexOf(']');
  if (start >= 0 && end > start) {
    try {
      const value = JSON.parse(stdout.slice(start, end + 1)) as TensorValue;
      inspectTensor(value);
      return value;
    } catch {
    }
  }
  throw new Error('无法解析小默返回的张量输出');
}
