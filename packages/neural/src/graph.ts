import type { OnnxGraph, OnnxNode, OnnxValueInfo } from './onnx/proto';
import { Tensor } from './tensor/Tensor';
import { OPS } from './ops';
import type { DType } from './tensor/dtype';
export interface GraphRunResult {
  outputs: Map<string, Tensor>;
  values: Map<string, Tensor>;
}
export class GraphExecutor {
  private readonly graph: OnnxGraph;
  private readonly initializers: Map<string, Tensor>;
  constructor(graph: OnnxGraph, initializers: Map<string, Tensor>) {
    this.graph = graph;
    this.initializers = initializers;
  }
  get graphInputs(): OnnxValueInfo[] {
    return this.graph.inputs;
  }
  get graphOutputs(): OnnxValueInfo[] {
    return this.graph.outputs;
  }
  run(feeds: Map<string, Tensor>): GraphRunResult {
    const values = new Map<string, Tensor>();
    for (const [name, t] of this.initializers) values.set(name, t);
    for (const [name, t] of feeds) values.set(name, t);
    const order = topoSort(this.graph.nodes);
    for (const node of order) {
      const impl = OPS[node.opType];
      if (!impl) {
        throw new Error(`未实现的算子：${node.opType}${node.name ? `（节点 ${node.name}）` : ''}。` +
          `当前支持：${Object.keys(OPS).sort().join(', ')}`);
      }
      const inputs = node.inputs.map((name) => {
        if (name === '') return null;          
        const t = values.get(name);
        if (!t) throw new Error(`算子 ${node.opType} 的输入 '${name}' 不存在（未喂入且未由前序节点产生）`);
        return t;
      }) as Tensor[];
      const outputs = impl(node, inputs);
      for (let k = 0; k < outputs.length; k++) {
        const name = node.outputs[k];
        if (name) values.set(name, outputs[k]);
      }
    }
    const outputs = new Map<string, Tensor>();
    for (const out of this.graph.outputs) {
      const t = values.get(out.name);
      if (!t) throw new Error(`图输出 '${out.name}' 未被计算`);
      outputs.set(out.name, t);
    }
    return { outputs, values };
  }
}
function topoSort(nodes: OnnxNode[]): OnnxNode[] {
  const produced = new Set<string>();
  for (const n of nodes) {
    for (const o of n.outputs) if (o) produced.add(o);
  }
  const available = new Set<string>();
  const nodeOutputs = new Set<string>();
  for (const n of nodes) for (const o of n.outputs) if (o) nodeOutputs.add(o);
  for (const n of nodes) for (const i of n.inputs) {
    if (i && !nodeOutputs.has(i)) available.add(i);
  }
  const order: OnnxNode[] = [];
  const pending = [...nodes];
  const emitted = new Set<number>();
  let progress = true;
  while (pending.length > 0 && progress) {
    progress = false;
    for (let idx = 0; idx < pending.length; idx++) {
      const node = pending[idx];
      if (emitted.has(idx)) continue;
      const ready = node.inputs.every((name) => !name || available.has(name));
      if (ready) {
        for (const o of node.outputs) if (o) available.add(o);
        order.push(node);
        emitted.add(idx);
        progress = true;
      }
    }
  }
  if (order.length !== nodes.length) {
    const stuck = pending.filter((_n, idx) => !emitted.has(idx)).map((n) => n.opType);
    throw new Error(`图存在循环依赖或输入缺失，无法拓扑排序：${stuck.join(', ')}`);
  }
  return order;
}
export function valueInfoDtype(info: OnnxValueInfo): DType {
  return info.type.dtype;
}
