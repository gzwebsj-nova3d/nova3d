import { ProtoReader, asInt64 } from './reader';
import { decodeFloat16, onnxDataTypeToDType, type DType, type TensorData } from '../tensor/dtype';
export interface OnnxAttribute {
  name: string;
  f?: number;
  i?: number;
  s?: string;
  t?: ParsedTensor;
  g?: OnnxGraph;
  floats?: number[];
  ints?: number[];
  strings?: string[];
  tensors?: ParsedTensor[];
  graphs?: OnnxGraph[];
}
export interface OnnxNode {
  opType: string;
  name?: string;
  domain?: string;
  inputs: string[];
  outputs: string[];
  attributes: OnnxAttribute[];
}
export type Dim = number | string;
export interface OnnxValueType {
  dtype: DType;
  dims: Dim[] | null;
}
export interface OnnxValueInfo {
  name: string;
  type: OnnxValueType;
}
export interface ParsedTensor {
  name: string;
  dtype: DType;
  dims: number[];
  data: TensorData;
}
export interface OnnxGraph {
  name?: string;
  nodes: OnnxNode[];
  inputs: OnnxValueInfo[];
  outputs: OnnxValueInfo[];
  valueInfos: OnnxValueInfo[];
  initializers: Map<string, ParsedTensor>;
}
export interface OnnxModel {
  irVersion: number;
  producerName?: string;
  opsets: Array<{ domain: string; version: number }>;
  graph: OnnxGraph;
  metadata: Record<string, string>;
}
function parseTensorProto(r: ProtoReader): ParsedTensor {
  let name = '';
  let dataType = 0;
  let dims: number[] = [];
  let rawData: Uint8Array | null = null;
  let floatData: number[] | null = null;
  let int32Data: number[] | null = null;
  let int64Data: bigint[] | null = null;
  let doubleData: number[] | null = null;
  let uint64Data: bigint[] | null = null;
  while (!r.eof) {
    const { field, wireType } = r.tag();
    switch (field) {
      case 1: dims = r.packedVarints(wireType); break;
      case 2: dataType = r.varint(); break;
      case 4: floatData = r.packedFloats(wireType); break;
      case 5: int32Data = r.packedVarintsBig(wireType).map(asInt64).map(Number); break;
      case 7: int64Data = r.packedVarintsBig(wireType).map(asInt64); break;
      case 9: r.skip(wireType); break;              
      case 10: name = r.string(); break;
      case 11: rawData = r.bytesField(); break;
      case 12: doubleData = r.packedDoubles(wireType); break;
      case 13: uint64Data = r.packedVarintsBig(wireType); break;
      case 8: case 14: case 15:                                               
        r.skip(wireType);
        break;
      default: r.skip(wireType); break;
    }
  }
  const dtype: DType = dataType === 0 ? 'float32' : onnxDataTypeToDType(dataType);
  const n = dims.reduce((a, b) => a * b, 1);
  let data: TensorData;
  if (rawData && rawData.length > 0) {
    data = tensorDataFromRaw(rawData, dtype);
  } else if (floatData) {
    data = dtype === 'float64' ? Float64Array.from(floatData) : Float32Array.from(floatData);
  } else if (doubleData) {
    data = Float64Array.from(doubleData);
  } else if (int32Data) {
    data = dtype === 'int32' ? Int32Array.from(int32Data) : fillFromNumbers(dtype, int32Data);
  } else if (int64Data) {
    data = tensorDataFromBigInt(int64Data, dtype);
  } else if (uint64Data) {
    data = tensorDataFromBigInt(uint64Data, dtype);
  } else {
    data = fillFromNumbers(dtype, new Array<number>(n).fill(0));
  }
  if (data.length !== n) {
    throw new Error(`TensorProto '${name}' 数据长度 ${data.length} 与 dims [${dims.join(',')}] 期望 ${n} 不一致`);
  }
  return { name, dtype, dims, data };
}
function tensorDataFromRaw(raw: Uint8Array, dtype: DType): TensorData {
  const buffer = raw.slice().buffer;
  switch (dtype) {
    case 'float32': return new Float32Array(buffer);
    case 'float64': return new Float64Array(buffer);
    case 'float16': return decodeFloat16(raw);
    case 'int32': return new Int32Array(buffer);
    case 'uint32': return new Uint32Array(buffer);
    case 'int16': return new Int16Array(buffer);
    case 'uint16': return new Uint16Array(buffer);
    case 'int8': return new Int8Array(buffer);
    case 'uint8': case 'bool': return new Uint8Array(buffer);
    case 'int64': return new BigInt64Array(buffer);
    case 'uint64': return new BigUint64Array(buffer);
    default: throw new Error(`raw_data 不支持 dtype ${dtype}`);
  }
}
function tensorDataFromBigInt(values: bigint[], dtype: DType): TensorData {
  switch (dtype) {
    case 'int64': return BigInt64Array.from(values);
    case 'uint64': return BigUint64Array.from(values);
    default: return fillFromNumbers(dtype, values.map(Number));
  }
}
function fillFromNumbers(dtype: DType, values: number[]): TensorData {
  switch (dtype) {
    case 'float32': return Float32Array.from(values);
    case 'float64': return Float64Array.from(values);
    case 'float16': return Float32Array.from(values);
    case 'int32': return Int32Array.from(values);
    case 'uint32': return Uint32Array.from(values);
    case 'int16': return Int16Array.from(values);
    case 'uint16': return Uint16Array.from(values);
    case 'int8': return Int8Array.from(values);
    case 'uint8': case 'bool': return Uint8Array.from(values);
    case 'int64': return BigInt64Array.from(values.map((v) => BigInt(Math.trunc(v))));
    case 'uint64': return BigUint64Array.from(values.map((v) => BigInt(Math.trunc(v))));
    default: throw new Error(`fillFromNumbers 不支持 ${dtype}`);
  }
}
function parseTensorShape(r: ProtoReader): Dim[] {
  const dims: Dim[] = [];
  while (!r.eof) {
    const { field, wireType } = r.tag();
    if (field === 1) {
      let value: Dim | null = null;
      const sub = r.message();
      while (!sub.eof) {
        const t2 = sub.tag();
        if (t2.field === 1) value = Number(asInt64(sub.varintBig()));
        else if (t2.field === 2) value = sub.string();
        else sub.skip(t2.wireType);
      }
      dims.push(value ?? '?');
    } else {
      r.skip(wireType);
    }
  }
  return dims;
}
function parseTypeProto(r: ProtoReader): OnnxValueType {
  let elemType = 0;
  let dims: Dim[] | null = null;
  while (!r.eof) {
    const { field, wireType } = r.tag();
    if (field === 1) {
      const sub = r.message();
      while (!sub.eof) {
        const t2 = sub.tag();
        if (t2.field === 1) elemType = sub.varint();
        else if (t2.field === 2) dims = parseTensorShape(sub.message());
        else sub.skip(t2.wireType);
      }
    } else {
      r.skip(wireType);
    }
  }
  if (elemType === 8) throw new Error('不支持 STRING 张量类型（ONNX string 输入/输出未实现）');
  const dtype: DType = elemType === 0 ? 'float32' : onnxDataTypeToDType(elemType);
  return { dtype, dims };
}
function parseValueInfo(r: ProtoReader): OnnxValueInfo {
  let name = '';
  let type: OnnxValueType = { dtype: 'float32', dims: null };
  while (!r.eof) {
    const { field, wireType } = r.tag();
    if (field === 1) name = r.string();
    else if (field === 2) type = parseTypeProto(r.message());
    else r.skip(wireType);
  }
  return { name, type };
}
function parseAttribute(r: ProtoReader): OnnxAttribute {
  const attr: OnnxAttribute = { name: '' };
  while (!r.eof) {
    const { field, wireType } = r.tag();
    switch (field) {
      case 1: attr.name = r.string(); break;
      case 2: attr.f = r.float(); break;
      case 3: attr.i = Number(asInt64(r.varintBig())); break;
      case 4: attr.s = r.string(); break;
      case 5: attr.t = parseTensorProto(r.message()); break;
      case 6: attr.g = parseGraph(r.message()); break;
      case 7: attr.floats = r.packedFloats(wireType); break;
      case 8: attr.ints = r.packedVarintsBig(wireType).map(asInt64).map(Number); break;
      case 9: (attr.strings ??= []).push(r.string()); break;
      case 10: (attr.tensors ??= []).push(parseTensorProto(r.message())); break;
      case 11: (attr.graphs ??= []).push(parseGraph(r.message())); break;
      default: r.skip(wireType); break;
    }
  }
  return attr;
}
function parseNode(r: ProtoReader): OnnxNode {
  const node: OnnxNode = { opType: '', inputs: [], outputs: [], attributes: [] };
  while (!r.eof) {
    const { field, wireType } = r.tag();
    switch (field) {
      case 1: node.inputs.push(r.string()); break;
      case 2: node.outputs.push(r.string()); break;
      case 3: node.name = r.string(); break;
      case 4: node.opType = r.string(); break;
      case 5: node.attributes.push(parseAttribute(r.message())); break;
      case 6: node.domain = r.string(); break;
      default: r.skip(wireType); break;
    }
  }
  if (!node.opType) throw new Error(`NodeProto 缺少 op_type${node.name ? `（${node.name}）` : ''}`);
  return node;
}
export function parseGraph(r: ProtoReader): OnnxGraph {
  const graph: OnnxGraph = { nodes: [], inputs: [], outputs: [], valueInfos: [], initializers: new Map() };
  while (!r.eof) {
    const { field, wireType } = r.tag();
    switch (field) {
      case 1: graph.nodes.push(parseNode(r.message())); break;
      case 2: graph.name = r.string(); break;
      case 3: {
        const t = parseTensorProto(r.message());
        graph.initializers.set(t.name, t);
        break;
      }
      case 5: graph.inputs.push(parseValueInfo(r.message())); break;
      case 6: graph.outputs.push(parseValueInfo(r.message())); break;
      case 7: graph.valueInfos.push(parseValueInfo(r.message())); break;
      default: r.skip(wireType); break;
    }
  }
  return graph;
}
export function parseModel(bytes: Uint8Array | ArrayBuffer): OnnxModel {
  const r = new ProtoReader(bytes);
  const model: OnnxModel = { irVersion: 0, opsets: [], graph: { nodes: [], inputs: [], outputs: [], valueInfos: [], initializers: new Map() }, metadata: {} };
  while (!r.eof) {
    const { field, wireType } = r.tag();
    switch (field) {
      case 1: model.irVersion = r.varint(); break;
      case 2: {
        const sub = r.message();
        let domain = 'ai.onnx';
        let version = 0;
        while (!sub.eof) {
          const t2 = sub.tag();
          if (t2.field === 1) domain = sub.string();
          else if (t2.field === 2) version = sub.varint();
          else sub.skip(t2.wireType);
        }
        model.opsets.push({ domain, version });
        break;
      }
      case 3: model.producerName = r.string(); break;
      case 8: model.graph = parseGraph(r.message()); break;
      case 14: {
        const sub = r.message();
        let key = '';
        let value = '';
        while (!sub.eof) {
          const t2 = sub.tag();
          if (t2.field === 1) key = sub.string();
          else if (t2.field === 2) value = sub.string();
          else sub.skip(t2.wireType);
        }
        if (key) model.metadata[key] = value;
        break;
      }
      default: r.skip(wireType); break;
    }
  }
  if (model.graph.nodes.length === 0 && model.graph.initializers.size === 0) {
    throw new Error('不是有效的 ONNX 模型（graph 为空）：请确认文件为 protobuf 序列化的 .onnx');
  }
  return model;
}
