import {
  Mat4,
  Mesh,
  Quat,
  Vec3,
  type Geometry,
  type Material,
  type Node,
  type Texture
} from '@nova3d/engine';
import { textureSourceData } from './gltfLoader';
interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  type: string;
  min?: number[];
  max?: number[];
}
interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  material?: number;
}
interface GltfMesh { name?: string; primitives: GltfPrimitive[] }
interface GltfNode {
  name?: string;
  mesh?: number;
  translation?: number[];
  rotation?: number[];
  scale?: number[];
}
interface GltfMaterial {
  name?: string;
  doubleSided?: boolean;
  alphaMode?: 'OPAQUE' | 'MASK' | 'BLEND';
  alphaCutoff?: number;
  pbrMetallicRoughness?: {
    baseColorFactor?: number[];
    baseColorTexture?: { index: number };
    metallicFactor?: number;
    roughnessFactor?: number;
    metallicRoughnessTexture?: { index: number };
  };
  normalTexture?: { index: number };
  emissiveTexture?: { index: number };
  emissiveFactor?: number[];
  extensions?: Record<string, unknown>;
}
interface GltfTexture { source?: number; sampler?: number }
interface GltfImage { mimeType?: string; bufferView?: number }
interface GltfSampler { magFilter?: number; minFilter?: number; wrapS?: number; wrapT?: number }
interface GltfDocument {
  asset: { version: string; generator: string };
  scene: number;
  scenes: Array<{ nodes: number[] }>;
  nodes: GltfNode[];
  meshes: GltfMesh[];
  materials: GltfMaterial[];
  textures: GltfTexture[];
  images: GltfImage[];
  samplers: GltfSampler[];
  accessors: GltfAccessor[];
  bufferViews: Array<{ buffer: number; byteOffset?: number; byteLength: number }>;  buffers: Array<{ byteLength: number }>;
  extensionsUsed?: string[];
}
const COMPONENT_FLOAT = 5126;
const COMPONENT_U16 = 5123;
const COMPONENT_U32 = 5125;
class BinaryBuilder {
  private chunks: Uint8Array[] = [];
  private length = 0;
  private views = 0;
  constructor(private readonly bufferViews: GltfDocument['bufferViews']) {}
  addView(bytes: Uint8Array): number {
    const pad = (4 - (this.length % 4)) % 4;
    if (pad > 0) {
      this.chunks.push(new Uint8Array(pad));
      this.length += pad;
    }
    this.chunks.push(bytes);
    this.length += bytes.byteLength;
    this.bufferViews.push({ buffer: 0, byteLength: bytes.byteLength });
    return this.views++;
  }
  padEnd(): void {
    const pad = (4 - (this.length % 4)) % 4;
    if (pad > 0) {
      this.chunks.push(new Uint8Array(pad));
      this.length += pad;
    }
  }
  concat(): Uint8Array {
    const out = new Uint8Array(this.length);
    let offset = 0;
    for (const chunk of this.chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return out;
  }
}
function floatBytes(values: ArrayLike<number>): Uint8Array {
  const out = new Float32Array(values.length);
  for (let i = 0; i < values.length; i++) out[i] = values[i];
  return new Uint8Array(out.buffer);
}
function positionBounds(data: Float32Array): { min: number[]; max: number[] } {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < data.length; i += 3) {
    for (let c = 0; c < 3; c++) {
      const value = data[i + c];
      if (value < min[c]) min[c] = value;
      if (value > max[c]) max[c] = value;
    }
  }
  if (!Number.isFinite(min[0])) { min[0] = 0; min[1] = 0; min[2] = 0; max[0] = 0; max[1] = 0; max[2] = 0; }
  return { min, max };
}
function indicesBytes(indices: Uint16Array | Uint32Array): { bytes: Uint8Array; componentType: number } {
  let max = 0;
  for (let i = 0; i < indices.length; i++) if (indices[i] > max) max = indices[i];
  if (indices instanceof Uint16Array || max <= 65535) {
    return { bytes: new Uint8Array(new Uint16Array(indices).buffer), componentType: COMPONENT_U16 };
  }
  return { bytes: new Uint8Array(new Uint32Array(indices).buffer), componentType: COMPONENT_U32 };
}
export interface SceneGlbExport {
  glb: ArrayBuffer;
  stats: { nodes: number; meshes: number; triangles: number; materials: number; textures: number; bytes: number };
  warnings: string[];
}
export function buildSceneGlb(root: Node, shouldSkip?: (mesh: Mesh) => boolean): SceneGlbExport {
  const warnings: string[] = [];
  const meshes: Mesh[] = [];
  const walk = (node: Node, parentWorld: Mat4 | null): void => {
    node.updateWorldMatrix(parentWorld);
    if (
      node instanceof Mesh
      && node.visible
      && node.enabled
      && node.geometry.drawMode === 'triangles'
      && node.geometry.vertexCount > 0
      && !shouldSkip?.(node)
    ) {
      meshes.push(node);
    }
    for (const child of node.children) walk(child, node.worldMatrix);
  };
  walk(root, null);
  const json: GltfDocument = {
    asset: { version: '2.0', generator: 'Nova3D scene exporter' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    textures: [],
    images: [],
    samplers: [{ wrapS: 10497, wrapT: 10497, magFilter: 9729, minFilter: 9987 }],
    accessors: [],
    bufferViews: [],
    buffers: []
  };
  const bin = new BinaryBuilder(json.bufferViews);
  const geometryIds = new Map<Geometry, number>();
  const materialIndices = new Map<Material, number>();
  const textureIndices = new Map<Texture, number>();
  const textureIndex = (texture: Texture): number | undefined => {
    const existing = textureIndices.get(texture);
    if (existing !== undefined) return existing;
    const source = textureSourceData(texture);
    if (!source || source.bytes.byteLength === 0) {
      if (!warnings.includes('部分贴图缺少原始图像数据，已回退为纯色')) {
        warnings.push('部分贴图缺少原始图像数据，已回退为纯色');
      }
      return undefined;
    }
    const view = bin.addView(new Uint8Array(source.bytes));
    const imageIndex = json.images.length;
    json.images.push({ mimeType: source.mimeType, bufferView: view });
    const index = json.textures.length;
    json.textures.push({ source: imageIndex, sampler: 0 });
    textureIndices.set(texture, index);
    return index;
  };
  const materialIndex = (material: Material): number => {
    const existing = materialIndices.get(material);
    if (existing !== undefined) return existing;
    const index = json.materials.length;
    materialIndices.set(material, index);
    const gltf: GltfMaterial = {
      name: material.name,
      doubleSided: material.side === 'double',
      pbrMetallicRoughness: {
        baseColorFactor: [material.baseColor.r, material.baseColor.g, material.baseColor.b, material.opacity],
        metallicFactor: material.metallic,
        roughnessFactor: material.roughness
      }
    };
    if (material.alphaMode === 'mask') {
      gltf.alphaMode = 'MASK';
      gltf.alphaCutoff = material.alphaCutoff;
    } else if (material.alphaMode === 'blend' || material.opacity < 1) {
      gltf.alphaMode = 'BLEND';
    }
    if (material.baseColorTexture) {
      const index = textureIndex(material.baseColorTexture as Texture);
      if (index !== undefined) {
        gltf.pbrMetallicRoughness!.baseColorTexture = { index };
        const transform = material.baseColorTextureTransform;
        if (transform) {
          gltf.extensions = {
            KHR_texture_transform: {
              scale: [transform[0], transform[1]],
              offset: [transform[2], transform[3]],
              rotation: (transform[4] ?? 0) * 180 / Math.PI
            }
          };
        }
      }
    }
    if (material.metallicRoughnessTexture) {
      const index = textureIndex(material.metallicRoughnessTexture as Texture);
      if (index !== undefined) gltf.pbrMetallicRoughness!.metallicRoughnessTexture = { index };
    }
    if (material.normalTexture) {
      const index = textureIndex(material.normalTexture as Texture);
      if (index !== undefined) gltf.normalTexture = { index };
    }
    if (material.emissiveTexture) {
      const index = textureIndex(material.emissiveTexture as Texture);
      if (index !== undefined) gltf.emissiveTexture = { index };
    }
    const er = material.emissive.r * material.emissiveIntensity;
    const eg = material.emissive.g * material.emissiveIntensity;
    const eb = material.emissive.b * material.emissiveIntensity;
    if (er > 0 || eg > 0 || eb > 0) gltf.emissiveFactor = [er, eg, eb];
    json.materials.push(gltf);
    return index;
  };
  const geometryEntry = (geometry: Geometry): number => {
    const existing = geometryIds.get(geometry);
    if (existing !== undefined) return existing;
    const meshIndex = json.meshes.length;
    geometryIds.set(geometry, meshIndex);
    const data = geometry.data;
    const position = data.attributes.position;
    const primitive: GltfPrimitive = { attributes: {} };
    if (position) {
      const bytes = floatBytes(position.data);
      const bounds = positionBounds(new Float32Array(bytes.buffer));
      primitive.attributes.POSITION = json.accessors.length;
      json.accessors.push({
        bufferView: bin.addView(bytes),
        componentType: COMPONENT_FLOAT,
        count: position.data.length / position.size,
        type: 'VEC3',
        min: bounds.min,
        max: bounds.max
      });
    }
    const normal = data.attributes.normal;
    if (normal) {
      primitive.attributes.NORMAL = json.accessors.length;
      json.accessors.push({
        bufferView: bin.addView(floatBytes(normal.data)),
        componentType: COMPONENT_FLOAT,
        count: normal.data.length / normal.size,
        type: normal.size === 3 ? 'VEC3' : normal.size === 4 ? 'VEC4' : 'VEC2'
      });
    }
    const uv = data.attributes.uv;
    if (uv && uv.size === 2) {
      primitive.attributes.TEXCOORD_0 = json.accessors.length;
      json.accessors.push({
        bufferView: bin.addView(floatBytes(uv.data)),
        componentType: COMPONENT_FLOAT,
        count: uv.data.length / 2,
        type: 'VEC2'
      });
    }
    const tangent = data.attributes.tangent;
    if (tangent && tangent.size === 4) {
      primitive.attributes.TANGENT = json.accessors.length;
      json.accessors.push({
        bufferView: bin.addView(floatBytes(tangent.data)),
        componentType: COMPONENT_FLOAT,
        count: tangent.data.length / 4,
        type: 'VEC4'
      });
    }
    if (data.indices && data.indices.length > 0) {
      const { bytes, componentType } = indicesBytes(data.indices);
      primitive.indices = json.accessors.length;
      json.accessors.push({
        bufferView: bin.addView(bytes),
        componentType,
        count: data.indices.length,
        type: 'SCALAR'
      });
    }
    json.meshes.push({ name: geometry.id, primitives: [primitive] });
    return meshIndex;
  };
  const position = new Vec3();
  const rotation = new Quat();
  const scale = new Vec3();
  const usedNames = new Set<string>();
  let triangles = 0;
  for (const mesh of meshes) {
    mesh.worldMatrix.decompose(position, rotation, scale);
    let name = mesh.name || 'Mesh';
    for (let suffix = 2; usedNames.has(name); suffix++) name = `${mesh.name || 'Mesh'}_${suffix}`;
    usedNames.add(name);
    const meshIndex = geometryEntry(mesh.geometry);
    materialIndex(mesh.material);
    const nodeIndex = json.nodes.length;
    json.nodes.push({
      name,
      mesh: meshIndex,
      translation: [position.x, position.y, position.z],
      rotation: [rotation.x, rotation.y, rotation.z, rotation.w],
      scale: [Math.abs(scale.x) < 1e-8 ? 1e-8 : scale.x, Math.abs(scale.y) < 1e-8 ? 1e-8 : scale.y, Math.abs(scale.z) < 1e-8 ? 1e-8 : scale.z]
    });
    json.scenes[0].nodes.push(nodeIndex);
    triangles += mesh.geometry.indexCount / 3;
  }
  if (json.materials.length === 0) {
    json.materials.push({ name: 'Default', pbrMetallicRoughness: { baseColorFactor: [0.8, 0.8, 0.8, 1], metallicFactor: 0, roughnessFactor: 0.8 } });
  }
  if (json.materials.some((material) => material.extensions?.KHR_texture_transform)) {
    json.extensionsUsed = ['KHR_texture_transform'];
  }
  if (json.scenes[0].nodes.length === 0) {
    throw new Error('场景中没有可导出的三角网格');
  }
  bin.padEnd();
  const binaryChunk = bin.concat();
  json.buffers.push({ byteLength: binaryChunk.length });
  let jsonBytes = new Uint8Array(new TextEncoder().encode(JSON.stringify(json)));
  const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
  if (jsonPad > 0) {
    const padded = new Uint8Array(jsonBytes.length + jsonPad);
    padded.set(jsonBytes);
    padded.fill(0x20, jsonBytes.length);
    jsonBytes = padded;
  }
  const total = 12 + 8 + jsonBytes.length + 8 + binaryChunk.length;
  const glb = new ArrayBuffer(total);
  const header = new DataView(glb);
  header.setUint32(0, 0x46546c67, true);                
  header.setUint32(4, 2, true);
  header.setUint32(8, total, true);
  header.setUint32(12, jsonBytes.length, true);
  header.setUint32(16, 0x4e4f534a, true);          
  new Uint8Array(glb, 20, jsonBytes.length).set(jsonBytes);
  const binHeaderOffset = 20 + jsonBytes.length;
  header.setUint32(binHeaderOffset, binaryChunk.length, true);
  header.setUint32(binHeaderOffset + 4, 0x004e4942, true);         
  new Uint8Array(glb, binHeaderOffset + 8).set(binaryChunk);
  return {
    glb,
    stats: {
      nodes: json.nodes.length,
      meshes: json.meshes.length,
      triangles: Math.floor(triangles),
      materials: json.materials.length,
      textures: json.textures.length,
      bytes: total
    },
    warnings
  };
}
