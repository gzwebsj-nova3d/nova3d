import {
  Color,
  Geometry,
  Material,
  Mat4,
  Mesh,
  Node,
  Quat,
  Vec3,
  type Texture,
  type WebGLRenderer
} from '@nova3d/engine';
interface GltfAccessor {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  normalized?: boolean;
  count: number;
  type: string;
  sparse?: {
    count: number;
    indices: { bufferView: number; byteOffset?: number; componentType: number };
    values: { bufferView: number; byteOffset?: number };
  };
}
interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  material?: number;
  mode?: number;
}
interface GltfMesh { name?: string; primitives: GltfPrimitive[] }
interface GltfSkin {
  name?: string;
  joints: number[];
  inverseBindMatrices?: number;
  skeleton?: number;
}
interface GltfNode {
  name?: string;
  mesh?: number;
  children?: number[];
  matrix?: number[];
  translation?: number[];
  rotation?: number[];
  scale?: number[];
  skin?: number;
}
interface GltfTexture { source?: number; sampler?: number }
interface GltfImage { uri?: string; mimeType?: string; bufferView?: number }
interface GltfSampler {
  magFilter?: number;
  minFilter?: number;
  wrapS?: number;
  wrapT?: number;
}
interface GltfMaterial {
  name?: string;
  doubleSided?: boolean;
  alphaMode?: 'OPAQUE' | 'MASK' | 'BLEND';
  alphaCutoff?: number;
  pbrMetallicRoughness?: {
    baseColorFactor?: number[];
    baseColorTexture?: { index: number; texCoord?: number; extensions?: unknown };
    metallicFactor?: number;
    roughnessFactor?: number;
    metallicRoughnessTexture?: { index: number };
  };
  normalTexture?: { index: number; scale?: number };
  emissiveTexture?: { index: number };
  emissiveFactor?: number[];
  extensions?: Record<string, unknown>;
}
interface GltfDocument {
  asset?: { version?: string };
  scene?: number;
  scenes?: Array<{ nodes?: number[] }>;
  nodes?: GltfNode[];
  meshes?: GltfMesh[];
  skins?: GltfSkin[];
  materials?: GltfMaterial[];
  textures?: GltfTexture[];
  images?: GltfImage[];
  samplers?: GltfSampler[];
  accessors?: GltfAccessor[];
  bufferViews?: Array<{ buffer: number; byteOffset?: number; byteLength: number; byteStride?: number }>;
  buffers?: Array<{ uri?: string; byteLength: number }>;
  extensionsRequired?: string[];
}
export interface LoadedSkin {
  name: string;
  joints: Node[];
  inverseBindMatrices: Float32Array;
  meshes: Mesh[];
  modelRoot: Node;
}
export interface LoadedGltf {
  root: Node;
  meshes: Mesh[];
  geometries: Geometry[];
  textures: Texture[];
  skeletons: LoadedSkin[];
  warnings: string[];
  stats: { nodes: number; meshes: number; triangles: number; textures: number };
  dispose(): void;
}
const textureSourceDataMap = new WeakMap<Texture, { bytes: ArrayBuffer; mimeType: string }>();
export function textureSourceData(texture: Texture): { bytes: ArrayBuffer; mimeType: string } | undefined {
  return textureSourceDataMap.get(texture);
}
const COMPONENT_TYPES: Record<number, { size: number; ctor: any }> = {
  5120: { size: 1, ctor: Int8Array },
  5121: { size: 1, ctor: Uint8Array },
  5122: { size: 2, ctor: Int16Array },
  5123: { size: 2, ctor: Uint16Array },
  5125: { size: 4, ctor: Uint32Array },
  5126: { size: 4, ctor: Float32Array }
};
const TYPE_COMPONENTS: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const UNSUPPORTED_EXTENSIONS = new Set([
  'KHR_draco_mesh_compression',
  'EXT_meshopt_compression',
  'KHR_mesh_quantization'
]);
function decodeDataUri(uri: string): ArrayBuffer {
  const comma = uri.indexOf(',');
  const metadata = uri.slice(0, comma);
  const body = uri.slice(comma + 1);
  const binary = /;base64/i.test(metadata);
  if (!binary) return new TextEncoder().encode(decodeURIComponent(body)).buffer;
  const decoded = atob(body);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);
  return bytes.buffer;
}
async function fetchBuffer(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`资源下载失败 HTTP ${response.status}: ${url}`);
  return response.arrayBuffer();
}
function parseGlb(buffer: ArrayBuffer): { json: GltfDocument; binary?: ArrayBuffer } {
  const view = new DataView(buffer);
  if (buffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) {
    throw new Error('不是有效的 GLB 文件');
  }
  if (view.getUint32(4, true) !== 2) throw new Error('仅支持 glTF 2.0 / GLB 2.0');
  if (view.getUint32(8, true) !== buffer.byteLength) throw new Error('GLB 文件长度与头部记录不一致');
  let json: GltfDocument | undefined;
  let binary: ArrayBuffer | undefined;
  let offset = 12;
  while (offset + 8 <= buffer.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (start + length > buffer.byteLength) throw new Error('GLB 数据块越界');
    if (type === 0x4e4f534a) {
      json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, start, length)).replace(/\0+$/, ''));
    } else if (type === 0x004e4942) {
      binary = buffer.slice(start, start + length);
    }
    offset = start + length;
  }
  if (!json) throw new Error('GLB 缺少 JSON 数据块');
  return { json, binary };
}
async function readGltf(source: string | ArrayBuffer): Promise<{
  json: GltfDocument;
  binary?: ArrayBuffer;
  baseUrl: string;
}> {
  if (source instanceof ArrayBuffer) {
    const parsed = parseGlb(source);
    return { ...parsed, baseUrl: '' };
  }
  const absoluteUrl = new URL(source, globalThis.location?.href ?? 'http://localhost/').href;
  const response = await fetch(absoluteUrl);
  if (!response.ok) throw new Error(`模型下载失败 HTTP ${response.status}`);
  const isGlb = absoluteUrl.split('?')[0].toLowerCase().endsWith('.glb');
  if (isGlb) return { ...parseGlb(await response.arrayBuffer()), baseUrl: new URL('.', absoluteUrl).href };
  const json = await response.json() as GltfDocument;
  const baseUrl = new URL('.', absoluteUrl).href;
  if ((json.buffers?.length ?? 0) > 1) throw new Error('暂不支持多个外置 .bin 缓冲，请合并后导出');
  const uri = json.buffers?.[0]?.uri;
  const binary = uri
    ? uri.startsWith('data:') ? decodeDataUri(uri) : await fetchBuffer(new URL(uri, baseUrl).href)
    : undefined;
  return { json, binary, baseUrl };
}
function checkExtensions(json: GltfDocument, warnings: string[]): void {
  for (const extension of json.extensionsRequired ?? []) {
    if (UNSUPPORTED_EXTENSIONS.has(extension)) {
      throw new Error(`模型使用了当前尚不支持的必需扩展 ${extension}，请先在建模工具中解压/导出为普通 glTF`);
    }
  }
  if ((json as any).animations?.length) warnings.push('检测到动画：当前加载静态模型，不自动播放');
  else if (json.nodes?.some((node) => node.skin !== undefined)) warnings.push('检测到蒙皮：已启用关节调整模式，骨骼按绑定姿态载入');
}
async function decodeImage(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('模型贴图解码失败')); };
    image.src = url;
  });
}
async function loadImage(
  image: GltfImage,
  json: GltfDocument,
  binary: ArrayBuffer | undefined,
  baseUrl: string
): Promise<Blob> {
  if (image.bufferView !== undefined) {
    const bufferView = json.bufferViews?.[image.bufferView];
    if (!bufferView || bufferView.buffer !== 0 || !binary) throw new Error('内嵌贴图引用了不存在的二进制缓冲');
    const start = (bufferView.byteOffset ?? 0);
    return new Blob([binary.slice(start, start + bufferView.byteLength)], { type: image.mimeType ?? 'application/octet-stream' });
  }
  if (!image.uri) throw new Error('贴图缺少 uri 或 bufferView');
  if (image.uri.startsWith('data:')) {
    return new Blob([decodeDataUri(image.uri)], { type: image.mimeType ?? 'application/octet-stream' });
  }
  const response = await fetch(new URL(image.uri, baseUrl || undefined).href);
  if (!response.ok) throw new Error(`贴图下载失败 HTTP ${response.status}: ${image.uri}`);
  return response.blob();
}
function textureTransform(info: any): number[] | undefined {
  const transform = info?.extensions?.KHR_texture_transform;
  if (!transform) return undefined;
  return [
    transform.scale?.[0] ?? 1,
    transform.scale?.[1] ?? 1,
    transform.offset?.[0] ?? 0,
    transform.offset?.[1] ?? 0,
    (transform.rotation ?? 0) * Math.PI / 180
  ];
}
async function buildMaterials(
  json: GltfDocument,
  binary: ArrayBuffer | undefined,
  baseUrl: string,
  renderer: WebGLRenderer,
  warnings: string[]
): Promise<{ materials: Material[]; textures: Texture[] }> {
  const textures: Texture[] = [];
  const texturePromises = (json.textures ?? []).map(async (texture, index): Promise<Texture> => {
    const imageIndex = texture.source;
    if (imageIndex === undefined || !json.images?.[imageIndex]) throw new Error(`textures[${index}] 缺少图像源`);
    const blob = await loadImage(json.images[imageIndex], json, binary, baseUrl);
    const source = await decodeImage(blob);
    const sampler = json.samplers?.[texture.sampler ?? -1];
    const wrap = (value: number | undefined): 'repeat' | 'clamp' | 'mirror' =>
      value === 33648 ? 'mirror' : value === 33071 ? 'clamp' : 'repeat';
    const result = renderer.createTexture().fromImage(source, {
      flipY: false,
      wrap: wrap(sampler?.wrapS),
      filter: sampler?.minFilter === 9728 || sampler?.magFilter === 9728 ? 'nearest' : 'mipmap',
      srgb: true,
      generateMipmaps: true
    });
    textures.push(result);
    textureSourceDataMap.set(result, {
      bytes: await blob.arrayBuffer(),
      mimeType: blob.type && blob.type.includes('jpeg') ? 'image/jpeg' : 'image/png'
    });
    if (source instanceof ImageBitmap) source.close();
    return result;
  });
  const loadedTextures = await Promise.all(texturePromises);
  const materials = (json.materials ?? []).map((source, index) => {
    const pbr = source.pbrMetallicRoughness ?? {};
    const factor = pbr.baseColorFactor ?? [1, 1, 1, 1];
    const material = new Material({
      name: source.name ?? `glTF_Material_${index}`,
      baseColor: new Color(factor[0], factor[1], factor[2]),
      metallic: pbr.metallicFactor ?? 1,
      roughness: pbr.roughnessFactor ?? 1,
      opacity: factor[3] ?? 1,
      alphaMode: source.alphaMode === 'MASK' ? 'mask' : source.alphaMode === 'BLEND' || (factor[3] ?? 1) < 1 ? 'blend' : 'opaque',
      alphaCutoff: source.alphaCutoff ?? 0.5,
      side: source.doubleSided ? 'double' : 'front',
      emissive: source.emissiveFactor
        ? new Color(source.emissiveFactor[0], source.emissiveFactor[1], source.emissiveFactor[2])
        : Color.black(),
      baseColorTexture: pbr.baseColorTexture ? loadedTextures[pbr.baseColorTexture.index] : undefined,
      normalTexture: source.normalTexture ? loadedTextures[source.normalTexture.index] : undefined,
      metallicRoughnessTexture: pbr.metallicRoughnessTexture ? loadedTextures[pbr.metallicRoughnessTexture.index] : undefined,
      emissiveTexture: source.emissiveTexture ? loadedTextures[source.emissiveTexture.index] : undefined,
      baseColorTextureTransform: textureTransform(pbr.baseColorTexture)
    });
    if (source.normalTexture?.scale !== undefined) {
      warnings.push(`材质 ${material.name} 的法线强度暂按 1.0 渲染`);
    }
    return material;
  });
  if (materials.length === 0) {
    materials.push(new Material({ name: 'glTF_DefaultMaterial', metallic: 0, roughness: 0.8 }));
  }
  return { materials, textures };
}
function accessorData(
  accessor: GltfAccessor,
  json: GltfDocument,
  binary: ArrayBuffer | undefined
): Float32Array {
  const components = TYPE_COMPONENTS[accessor.type];
  const component = COMPONENT_TYPES[accessor.componentType];
  if (!components || !component) throw new Error(`不支持的 accessor 类型 ${accessor.type}/${accessor.componentType}`);
  const result = new Float32Array(accessor.count * components);
  if (accessor.bufferView !== undefined) {
    const bufferView = json.bufferViews?.[accessor.bufferView];
    if (!bufferView || bufferView.buffer !== 0 || !binary) throw new Error('accessor 引用了不存在的缓冲');
    const dataView = new DataView(binary);
    const start = (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const stride = bufferView.byteStride ?? component.size * components;
    const read = (offset: number): number => {
      switch (accessor.componentType) {
        case 5120: return dataView.getInt8(offset);
        case 5121: return dataView.getUint8(offset);
        case 5122: return dataView.getInt16(offset, true);
        case 5123: return dataView.getUint16(offset, true);
        case 5125: return dataView.getUint32(offset, true);
        default: return dataView.getFloat32(offset, true);
      }
    };
    const divisor = accessor.normalized
      ? accessor.componentType === 5120 ? 127 : accessor.componentType === 5121 ? 255 : accessor.componentType === 5122 ? 32767 : 65535
      : 1;
    for (let vertex = 0; vertex < accessor.count; vertex++) {
      for (let c = 0; c < components; c++) {
        result[vertex * components + c] = read(start + vertex * stride + c * component.size) / divisor;
      }
    }
  }
  if (accessor.sparse) {
    const sparse = accessor.sparse;
    const indexType = COMPONENT_TYPES[sparse.indices.componentType];
    const indexView = json.bufferViews?.[sparse.indices.bufferView];
    const valueView = json.bufferViews?.[sparse.values.bufferView];
    if (!indexType || !indexView || !valueView || !binary) throw new Error('稀疏 accessor 数据不完整');
    const indices = new indexType.ctor(binary, (indexView.byteOffset ?? 0) + (sparse.indices.byteOffset ?? 0), sparse.count);
    const values = new component.ctor(binary, (valueView.byteOffset ?? 0) + (sparse.values.byteOffset ?? 0), sparse.count * components);
    for (let i = 0; i < sparse.count; i++) {
      for (let c = 0; c < components; c++) result[indices[i] * components + c] = values[i * components + c];
    }
  }
  return result;
}
function primitiveIndices(
  values: Float32Array,
  mode: number
): Uint16Array | Uint32Array {
  if (mode === 4) {
    let max = 0;
    for (const value of values) max = Math.max(max, value);
    const ctor = max <= 65535 ? Uint16Array : Uint32Array;
    return new ctor(values);
  }
  const triangles: number[] = [];
  const emit = (a: number, b: number, c: number) => {
    if (a !== b && b !== c && a !== c) triangles.push(a, b, c);
  };
  if (mode === 5) {
    for (let i = 2; i < values.length; i++) {
      if (i % 2 === 0) emit(values[i - 2], values[i - 1], values[i]);
      else emit(values[i - 1], values[i - 2], values[i]);
    }
  } else if (mode === 6) {
    for (let i = 2; i < values.length; i++) emit(values[0], values[i - 1], values[i]);
  } else {
    throw new Error(`暂不支持图元模式 ${mode}，仅支持 triangles/strip/fan`);
  }
  let max = 0;
  for (const value of triangles) max = Math.max(max, value);
  const ctor = max <= 65535 ? Uint16Array : Uint32Array;
  return new ctor(triangles);
}
function computeNormals(positions: Float32Array, indices?: Uint16Array | Uint32Array): Float32Array {
  const normals = new Float32Array(positions.length);
  const add = (ia: number, ib: number, ic: number) => {
    const ax = positions[ia * 3], ay = positions[ia * 3 + 1], az = positions[ia * 3 + 2];
    const bx = positions[ib * 3], by = positions[ib * 3 + 1], bz = positions[ib * 3 + 2];
    const cx = positions[ic * 3], cy = positions[ic * 3 + 1], cz = positions[ic * 3 + 2];
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    normals[ia * 3] += nx; normals[ia * 3 + 1] += ny; normals[ia * 3 + 2] += nz;
    normals[ib * 3] += nx; normals[ib * 3 + 1] += ny; normals[ib * 3 + 2] += nz;
    normals[ic * 3] += nx; normals[ic * 3 + 1] += ny; normals[ic * 3 + 2] += nz;
  };
  if (indices) {
    for (let i = 0; i < indices.length; i += 3) add(indices[i], indices[i + 1], indices[i + 2]);
  } else {
    for (let i = 0; i < positions.length / 3; i += 3) add(i, i + 1, i + 2);
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= length; normals[i + 1] /= length; normals[i + 2] /= length;
  }
  return normals;
}
function computeTangents(
  positions: Float32Array,
  normals: Float32Array,
  uvs: Float32Array,
  indices?: Uint16Array | Uint32Array
): Float32Array {
  const tangents = new Float32Array(positions.length / 3 * 4);
  const accumulate = (ia: number, ib: number, ic: number) => {
    const p0 = [positions[ia * 3], positions[ia * 3 + 1], positions[ia * 3 + 2]];
    const p1 = [positions[ib * 3], positions[ib * 3 + 1], positions[ib * 3 + 2]];
    const p2 = [positions[ic * 3], positions[ic * 3 + 1], positions[ic * 3 + 2]];
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const s1 = uvs[ib * 2 + 1] - uvs[ic * 2 + 1];
    const s2 = uvs[ic * 2 + 1] - uvs[ia * 2 + 1];
    const t1 = uvs[ic * 2] - uvs[ib * 2];
    const t2 = uvs[ia * 2] - uvs[ib * 2];
    const det = s1 * t2 - t1 * s2;
    if (Math.abs(det) < 1e-8) return;
    const r = 1 / det;
    const tx = (e1[0] * s2 + e2[0] * s1) * r;
    const ty = (e1[1] * s2 + e2[1] * s1) * r;
    const tz = (e1[2] * s2 + e2[2] * s1) * r;
    const bx = (e1[0] * t2 + e2[0] * t1) * r;
    const by = (e1[1] * t2 + e2[1] * t1) * r;
    const bz = (e1[2] * t2 + e2[2] * t1) * r;
    for (const index of [ia, ib, ic]) {
      tangents[index * 4] += tx;
      tangents[index * 4 + 1] += ty;
      tangents[index * 4 + 2] += tz;
      const nx = normals[index * 3], ny = normals[index * 3 + 1], nz = normals[index * 3 + 2];
      const handedness = nx * (ty * bz - tz * by) + ny * (tz * bx - tx * bz) + nz * (tx * by - ty * bx);
      tangents[index * 4 + 3] += handedness < 0 ? -1 : 1;
    }
  };
  if (indices) {
    for (let i = 0; i < indices.length; i += 3) accumulate(indices[i], indices[i + 1], indices[i + 2]);
  } else {
    for (let i = 0; i < positions.length / 3; i += 3) accumulate(i, i + 1, i + 2);
  }
  for (let i = 0; i < positions.length / 3; i++) {
    const nx = normals[i * 3], ny = normals[i * 3 + 1], nz = normals[i * 3 + 2];
    let tx = tangents[i * 4], ty = tangents[i * 4 + 1], tz = tangents[i * 4 + 2];
    const dot = tx * nx + ty * ny + tz * nz;
    tx -= nx * dot; ty -= ny * dot; tz -= nz * dot;
    const length = Math.hypot(tx, ty, tz);
    if (length < 1e-8) { tx = 1; ty = 0; tz = 0; }
    else { tx /= length; ty /= length; tz /= length; }
    tangents[i * 4] = tx; tangents[i * 4 + 1] = ty; tangents[i * 4 + 2] = tz;
    tangents[i * 4 + 3] = tangents[i * 4 + 3] < 0 ? -1 : 1;
  }
  return tangents;
}
function buildGeometry(
  primitive: GltfPrimitive,
  meshIndex: number,
  primitiveIndex: number,
  json: GltfDocument,
  binary: ArrayBuffer | undefined
): Geometry {
  const positionIndex = primitive.attributes.POSITION;
  if (positionIndex === undefined) throw new Error(`meshes[${meshIndex}].primitives[${primitiveIndex}] 缺少 POSITION`);
  const positions = accessorData(json.accessors![positionIndex], json, binary);
  const normalIndex = primitive.attributes.NORMAL;
  const mode = primitive.mode ?? 4;
  const indices = primitive.indices !== undefined
    ? primitiveIndices(accessorData(json.accessors![primitive.indices], json, binary), mode)
    : mode === 4 ? undefined : primitiveIndices(
        Float32Array.from({ length: positions.length / 3 }, (_, index) => index),
        mode
      );
  const normals = normalIndex !== undefined
    ? accessorData(json.accessors![normalIndex], json, binary)
    : computeNormals(positions, indices);
  const attributes: Geometry['data']['attributes'] = {
    position: { size: 3, data: positions },
    normal: { size: 3, data: normals }
  };
  const uvIndex = primitive.attributes.TEXCOORD_0;
  const uvs = uvIndex !== undefined
    ? accessorData(json.accessors![uvIndex], json, binary)
    : new Float32Array(positions.length / 3 * 2);
  attributes.uv = { size: 2, data: uvs };
  const tangentIndex = primitive.attributes.TANGENT;
  attributes.tangent = {
    size: 4,
    data: tangentIndex !== undefined
      ? accessorData(json.accessors![tangentIndex], json, binary)
      : computeTangents(positions, normals, uvs, indices)
  };
  const colorIndex = primitive.attributes.COLOR_0;
  if (colorIndex !== undefined) {
    const accessor = json.accessors![colorIndex];
    const raw = accessorData(accessor, json, binary);
    const components = TYPE_COMPONENTS[accessor.type] ?? 0;
    if (components === 3) {
      attributes.color = { size: 3, data: raw };
    } else if (components === 4) {
      const rgb = new Float32Array(accessor.count * 3);
      for (let i = 0; i < accessor.count; i++) {
        rgb[i * 3] = raw[i * 4];
        rgb[i * 3 + 1] = raw[i * 4 + 1];
        rgb[i * 3 + 2] = raw[i * 4 + 2];
      }
      attributes.color = { size: 3, data: rgb };
    }
  }
  const jointsIndex = primitive.attributes.JOINTS_0;
  const weightsIndex = primitive.attributes.WEIGHTS_0;
  if (jointsIndex !== undefined && weightsIndex !== undefined) {
    const jointAccessor = json.accessors![jointsIndex];
    const weightAccessor = json.accessors![weightsIndex];
    const joints = accessorData(jointAccessor, json, binary);
    const weights = accessorData(weightAccessor, json, binary);
    const vertexCount = jointAccessor.count;
    if (TYPE_COMPONENTS[jointAccessor.type] === 4 && TYPE_COMPONENTS[weightAccessor.type] === 4) {
      let needsNormalize = false;
      for (let i = 0; i < vertexCount && !needsNormalize; i++) {
        const sum = weights[i * 4] + weights[i * 4 + 1] + weights[i * 4 + 2] + weights[i * 4 + 3];
        if (sum > 0.01 && Math.abs(sum - 1) > 0.05) needsNormalize = true;
      }
      if (needsNormalize) {
        for (let i = 0; i < vertexCount; i++) {
          const sum = weights[i * 4] + weights[i * 4 + 1] + weights[i * 4 + 2] + weights[i * 4 + 3];
          if (sum > 1e-6) {
            const inv = 1 / sum;
            weights[i * 4] *= inv; weights[i * 4 + 1] *= inv;
            weights[i * 4 + 2] *= inv; weights[i * 4 + 3] *= inv;
          }
        }
      }
      attributes.joints = { size: 4, data: joints };
      attributes.weights = { size: 4, data: weights };
    }
  }
  return new Geometry({ attributes, indices });
}
function applyNodeTransform(node: Node, source: GltfNode): void {
  if (source.matrix) {
    const matrix = new Mat4();
    matrix.elements.set(source.matrix);
    node.transform.localMatrix.copy(matrix);
    matrix.decompose(node.transform.position, node.transform.rotation, node.transform.scale);
    node.transform.markDirty();
  } else {
    if (source.translation) node.transform.setPosition(source.translation[0], source.translation[1], source.translation[2]);
    if (source.rotation) node.transform.rotation.set(source.rotation[0], source.rotation[1], source.rotation[2], source.rotation[3]);
    if (source.scale) node.transform.setScale(source.scale[0], source.scale[1], source.scale[2]);
    node.transform.markDirty();
  }
}
function normalizeModel(root: Node, meshes: Mesh[]): void {
  if (meshes.length === 0) return;
  root.updateWorldMatrix(null);
  const box = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
  const point = new Vec3();
  for (const mesh of meshes) {
    mesh.updateWorldMatrix(root.worldMatrix);
    const bounds = mesh.geometry.boundingBox;
    const m = mesh.worldMatrix.elements;
    for (let corner = 0; corner < 8; corner++) {
      const x = corner & 1 ? bounds.max.x : bounds.min.x;
      const y = corner & 2 ? bounds.max.y : bounds.min.y;
      const z = corner & 4 ? bounds.max.z : bounds.min.z;
      point.set(
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14]
      );
      box.minX = Math.min(box.minX, point.x); box.maxX = Math.max(box.maxX, point.x);
      box.minY = Math.min(box.minY, point.y); box.maxY = Math.max(box.maxY, point.y);
      box.minZ = Math.min(box.minZ, point.z); box.maxZ = Math.max(box.maxZ, point.z);
    }
  }
  const height = box.maxY - box.minY;
  const scale = height > 0 ? 3.8 / height : 1;
  root.transform.setScale(scale);
  root.transform.setPosition(-(box.minX + box.maxX) * 0.5 * scale, -box.minY * scale, -(box.minZ + box.maxZ) * 0.5 * scale);
}
export async function loadGltf(
  source: string | ArrayBuffer,
  renderer: WebGLRenderer,
  options: { normalize?: boolean } = {}
): Promise<LoadedGltf> {
  const { json, binary, baseUrl } = await readGltf(source);
  if (!json.accessors || !json.bufferViews) throw new Error('glTF 缺少 accessor/bufferView 数据');
  const warnings: string[] = [];
  checkExtensions(json, warnings);
  const { materials, textures } = await buildMaterials(json, binary, baseUrl, renderer, warnings);
  const vertexColorMaterials = new Set<number>();
  for (const mesh of json.meshes ?? []) {
    for (const primitive of mesh.primitives) {
      if (primitive.attributes.COLOR_0 !== undefined) vertexColorMaterials.add(primitive.material ?? 0);
    }
  }
  for (const index of vertexColorMaterials) {
    const material = materials[index];
    if (material && material.metallic > 0.5) {
      material.metallic = 0;
      material.roughness = Math.max(material.roughness, 0.85);
    }
  }
  const root = new Node('GLTF_Model');
  const meshes: Mesh[] = [];
  const geometries: Geometry[] = [];
  const nodeByGltfIndex = new Map<number, Node>();
  const skinMeshMap = new Map<number, Mesh[]>();
  let nodes = 0;
  let triangles = 0;
  const buildNode = (index: number, parent: Node): void => {
    const sourceNode = json.nodes?.[index];
    if (!sourceNode) return;
    const node = new Node(sourceNode.name ?? `Node_${index}`);
    applyNodeTransform(node, sourceNode);
    parent.add(node);
    nodeByGltfIndex.set(index, node);
    nodes++;
    if (sourceNode.mesh !== undefined) {
      const sourceMesh = json.meshes?.[sourceNode.mesh];
      if (sourceMesh) {
        for (const [primitiveIndex, primitive] of sourceMesh.primitives.entries()) {
          try {
            const geometry = buildGeometry(primitive, sourceNode.mesh, primitiveIndex, json, binary);
            geometries.push(geometry);
            triangles += geometry.indexCount / 3;
            const mesh = new Mesh(geometry, materials[primitive.material ?? 0], sourceMesh.name ?? `Mesh_${meshes.length}`);
            node.add(mesh);
            meshes.push(mesh);
            if (sourceNode.skin !== undefined) {
              const list = skinMeshMap.get(sourceNode.skin) ?? [];
              list.push(mesh);
              skinMeshMap.set(sourceNode.skin, list);
            }
          } catch (error) {
            warnings.push(`跳过图元 ${sourceNode.mesh}/${primitiveIndex}: ${(error as Error).message}`);
          }
        }
      }
    }
    for (const child of sourceNode.children ?? []) buildNode(child, node);
  };
  const sceneNodes = json.scenes?.[json.scene ?? 0]?.nodes ?? (json.nodes?.length ? json.nodes.map((_, index) => index) : []);
  for (const index of sceneNodes) buildNode(index, root);
  if (meshes.length === 0) throw new Error('模型中没有可渲染的三角网格');
  const skeletons: LoadedSkin[] = [];
  for (const [skinIndex, skin] of (json.skins ?? []).entries()) {
    const jointNodes = (skin.joints ?? [])
      .map((ji) => nodeByGltfIndex.get(ji))
      .filter((node): node is Node => !!node);
    if (jointNodes.length === 0) continue;
    const ibmAccessor = skin.inverseBindMatrices !== undefined
      ? json.accessors?.[skin.inverseBindMatrices]
      : undefined;
    let ibm = ibmAccessor ? accessorData(ibmAccessor, json, binary) : undefined;
    if (!ibm || ibm.length < jointNodes.length * 16) {
      ibm = new Float32Array(jointNodes.length * 16);
      for (let i = 0; i < jointNodes.length; i++) ibm[i * 16] = ibm[i * 16 + 5] = ibm[i * 16 + 10] = ibm[i * 16 + 15] = 1;
      warnings.push(`skins[${skinIndex}] 缺少逆绑定矩阵，按单位阵兜底`);
    }
    skeletons.push({
      name: skin.name ?? `Skin_${skinIndex}`,
      joints: jointNodes,
      inverseBindMatrices: ibm,
      meshes: skinMeshMap.get(skinIndex) ?? [],
      modelRoot: root
    });
  }
  if (options.normalize !== false) normalizeModel(root, meshes);
  return {
    root,
    meshes,
    geometries,
    textures,
    skeletons,
    warnings,
    stats: { nodes, meshes: meshes.length, triangles: Math.floor(triangles), textures: textures.length },
    dispose() {
      root.destroy();
      for (const geometry of geometries) renderer.disposeGeometry(geometry);
      for (const texture of textures) texture.dispose();
    }
  };
}
