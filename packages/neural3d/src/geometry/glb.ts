import type { MeshData } from './primitives';
function align4(n: number): number { return (n + 3) & ~3; }
function toLE32(n: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n >>> 0, true);
  return b;
}
function f32Bytes(arr: Float32Array): Uint8Array {
  const out = new Uint8Array(arr.length * 4);
  const dv = new DataView(out.buffer);
  for (let i = 0; i < arr.length; i++) dv.setFloat32(i * 4, arr[i], true);
  return out;
}
function u32Bytes(arr: Uint32Array): Uint8Array {
  const out = new Uint8Array(arr.length * 4);
  const dv = new DataView(out.buffer);
  for (let i = 0; i < arr.length; i++) dv.setUint32(i * 4, arr[i], true);
  return out;
}
export interface GLBResult {
  bytes: Uint8Array;
  triangles: number;
  vertices: number;
}
export function encodeGLB(mesh: MeshData, name = 'Neural3D'): GLBResult {
  const vertexCount = mesh.positions.length / 3;
  const triangleCount = mesh.indices.length / 3;
  const posBytes = f32Bytes(mesh.positions);
  const norBytes = f32Bytes(mesh.normals);
  const srgbToLinear = (c: number): number => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.2);
  const linearColors = new Float32Array(mesh.colors.length);
  for (let i = 0; i < mesh.colors.length; i++) linearColors[i] = srgbToLinear(mesh.colors[i]);
  const colBytes = f32Bytes(linearColors);
  const idxBytes = u32Bytes(mesh.indices);
  const bin = new Uint8Array(posBytes.length + norBytes.length + colBytes.length + idxBytes.length);
  let off = 0;
  bin.set(posBytes, off); const posOff = off; off += posBytes.length;
  bin.set(norBytes, off); const norOff = off; off += norBytes.length;
  bin.set(colBytes, off); const colOff = off; off += colBytes.length;
  bin.set(idxBytes, off); const idxOff = off; off += idxBytes.length;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.positions.length; i += 3) {
    for (let c = 0; c < 3; c++) {
      min[c] = Math.min(min[c], mesh.positions[i + c]);
      max[c] = Math.max(max[c], mesh.positions[i + c]);
    }
  }
  const gltf = {
    asset: { version: '2.0', generator: `Nova3D-Neural3D (self-developed inference engine)` },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name }],
    meshes: [{
      name,
      primitives: [{
        attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 },
        indices: 3,
        material: 0,
      }],
    }],
    materials: [{
      name: `${name}-mat`,
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: 0,
        roughnessFactor: 0.85,
      },
      doubleSided: true,
    }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: posOff, byteLength: posBytes.length, target: 34962 },
      { buffer: 0, byteOffset: norOff, byteLength: norBytes.length, target: 34962 },
      { buffer: 0, byteOffset: colOff, byteLength: colBytes.length, target: 34962 },
      { buffer: 0, byteOffset: idxOff, byteLength: idxBytes.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vertexCount, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5126, count: vertexCount, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: vertexCount, type: 'VEC3' },
      { bufferView: 3, componentType: 5125, count: mesh.indices.length, type: 'SCALAR' },
    ],
  };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(gltf));
  const jsonPadded = new Uint8Array(align4(jsonBytes.length));
  jsonPadded.set(jsonBytes);
  jsonPadded.fill(0x20, jsonBytes.length);                            
  const binPadded = new Uint8Array(align4(bin.length));
  binPadded.set(bin);
  const total = 12 + 8 + jsonPadded.length + 8 + binPadded.length;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true);          
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, jsonPadded.length, true);
  dv.setUint32(16, 0x4e4f534a, true);          
  out.set(jsonPadded, 20);
  const binChunkOff = 20 + jsonPadded.length;
  dv.setUint32(binChunkOff, binPadded.length, true);
  dv.setUint32(binChunkOff + 4, 0x004e4942, true);           
  out.set(binPadded, binChunkOff + 8);
  return { bytes: out, triangles: triangleCount, vertices: vertexCount };
}
export const _le32 = toLE32;
