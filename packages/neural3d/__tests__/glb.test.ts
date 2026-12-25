import { it, expect } from 'vitest';
import { generatePrimitive, transformMesh, mergeMeshes } from '../src/geometry/primitives';
import { encodeGLB } from '../src/geometry/glb';
function parseGLB(bytes: Uint8Array) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  expect(dv.getUint32(0, true)).toBe(0x46546c67);
  expect(dv.getUint32(4, true)).toBe(2);
  expect(dv.getUint32(8, true)).toBe(bytes.length);
  const jsonLen = dv.getUint32(12, true);
  expect(dv.getUint32(16, true)).toBe(0x4e4f534a);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen)));
  const binOff = 20 + jsonLen;
  expect(dv.getUint32(binOff + 4, true)).toBe(0x004e4942);
  return json;
}
it('10 种几何体都能生成有效网格', () => {
  for (const t of ['box','sphere','icosphere','capsule','cylinder','cone','pyramid','wedge','torus','ribbon']) {
    const m = generatePrimitive(t, [0.8, 0.2, 0.3]);
    expect(m.positions.length).toBeGreaterThan(0);
    expect(m.indices.length % 3).toBe(0);
    expect(m.positions.length / 3).toBe(m.normals.length / 3);
    expect(m.positions.length).toBe(m.colors.length);
  }
});
it('GLB 结构合法且 accessor 引用的 bufferView 数据完整', () => {
  const m1 = transformMesh(generatePrimitive('sphere', [1,0,0]), [-1,0,0], [1,1,1]);
  const m2 = transformMesh(generatePrimitive('box', [0,0,1]), [1,0,0], [1,1,1]);
  const merged = mergeMeshes([m1, m2]);
  const glb = encodeGLB(merged, 'test');
  const json = parseGLB(glb.bytes);
  expect(json.meshes[0].primitives[0].attributes.POSITION).toBe(0);
  expect(json.accessors[0].count).toBe(merged.positions.length / 3);
  expect(json.accessors[3].count).toBe(merged.indices.length);
  const totalBin = json.bufferViews.reduce((s: number, v: {byteLength:number}) => s + v.byteLength, 0);
  expect(json.buffers[0].byteLength).toBe(totalBin);
  expect(glb.triangles).toBe(merged.indices.length / 3);
});
