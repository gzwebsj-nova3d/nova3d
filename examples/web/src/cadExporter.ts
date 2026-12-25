import { Mesh, type Geometry, type Material, type Node } from '@nova3d/engine';
export type CadExportFormat = 'obj' | 'stl' | 'dae';
export interface CadMeshRecord {
  name: string;
  geometry: Geometry;
  material: Material;
}
export interface CadExportResult {
  format: CadExportFormat;
  main: ArrayBuffer;
  mainName: string;
  mainMime: string;
  mtl?: string;
  mtlName?: string;
  stats: {
    objects: number;
    triangles: number;
    materials: number;
    bytes: number;
  };
}
function sanitizeName(name: string, fallback: string): string {
  const clean = (name || fallback).replace(/[^\w\-.\u4e00-\u9fa5]/g, '_');
  return clean.length ? clean : fallback;
}
export function collectSceneMeshes(root: Node, shouldSkip?: (mesh: Mesh) => boolean): CadMeshRecord[] {
  const records: CadMeshRecord[] = [];
  const usedNames = new Set<string>();
  const walk = (node: Node): void => {
    if (
      node instanceof Mesh
      && node.visible
      && node.enabled
      && node.geometry.drawMode === 'triangles'
      && node.geometry.vertexCount > 0
      && !shouldSkip?.(node)
    ) {
      let name = sanitizeName(node.name, 'Mesh');
      for (let suffix = 2; usedNames.has(name); suffix++) name = `${sanitizeName(node.name, 'Mesh')}_${suffix}`;
      usedNames.add(name);
      records.push({ name, geometry: node.geometry, material: node.material });
    }
    for (const child of node.children) walk(child);
  };
  walk(root);
  return records;
}
interface Tri {
  a: [number, number, number];
  b: [number, number, number];
  c: [number, number, number];
}
function geometryTriangles(geometry: Geometry): Tri[] {
  const data = geometry.data;
  const attr = data.attributes.position;
  if (!attr) return [];
  const indices = data.indices;
  const read = (i: number): [number, number, number] => [
    attr.data[i * 3], attr.data[i * 3 + 1], attr.data[i * 3 + 2]
  ];
  const tris: Tri[] = [];
  if (indices && indices.length >= 3) {
    for (let i = 0; i + 2 < indices.length; i += 3) {
      tris.push({ a: read(indices[i]), b: read(indices[i + 1]), c: read(indices[i + 2]) });
    }
  } else {
    for (let i = 0; i * 3 + 2 < attr.data.length / 3; i += 1) {
      tris.push({ a: read(i * 3), b: read(i * 3 + 1), c: read(i * 3 + 2) });
    }
  }
  return tris;
}
export function buildObjMtl(
  meshes: CadMeshRecord[]
): { obj: string; mtl: string; triangles: number } {
  const objLines: string[] = ['# Nova3D CAD export (Wavefront OBJ)', 'mtllib nova3d.mtl'];
  const mtlLines: string[] = ['# Nova3D CAD export (Wavefront MTL)'];
  const vertexBase = { count: 1 };                  
  const materialNames = new Map<Material, string>();
  const usedMaterialNames = new Set<string>();
  let triangles = 0;
  for (const record of meshes) {
    objLines.push(`o ${record.name}`);
    let materialName = materialNames.get(record.material);
    if (!materialName) {
      const base = sanitizeName(record.material.name, 'Mat');
      materialName = base;
      for (let suffix = 2; usedMaterialNames.has(materialName); suffix++) materialName = `${base}_${suffix}`;
      usedMaterialNames.add(materialName);
      materialNames.set(record.material, materialName);
      const c = record.material.baseColor;
      mtlLines.push(
        `newmtl ${materialName}`,
        `Kd ${c.r.toFixed(6)} ${c.g.toFixed(6)} ${c.b.toFixed(6)}`,
        `Ka 0 0 0`,
        `Ks ${(record.material.metallic * 0.5).toFixed(6)} ${(record.material.metallic * 0.5).toFixed(6)} ${(record.material.metallic * 0.5).toFixed(6)}`,
        `Ns ${((1 - record.material.roughness) * 128).toFixed(2)}`,
        'illum 2'
      );
    }
    objLines.push(`usemtl ${materialName}`);
    const tris = geometryTriangles(record.geometry);
    for (const tri of tris) {
      for (const p of [tri.a, tri.b, tri.c]) {
        objLines.push(`v ${p[0].toFixed(6)} ${p[1].toFixed(6)} ${p[2].toFixed(6)}`);
      }
    }
    const start = vertexBase.count;
    for (let t = 0; t < tris.length; t++) {
      const i0 = start + t * 3;
      objLines.push(`f ${i0} ${i0 + 1} ${i0 + 2}`);
    }
    vertexBase.count = start + tris.length * 3;
    triangles += tris.length;
  }
  if (mtlLines.length === 1) mtlLines.push('newmtl Default', 'Kd 0.8 0.8 0.8', 'Ka 0 0 0', 'Ks 0 0 0', 'Ns 10', 'illum 1');
  return { obj: objLines.join('\n') + '\n', mtl: mtlLines.join('\n') + '\n', triangles };
}
export function buildStl(meshes: CadMeshRecord[]): ArrayBuffer {
  const header = new ArrayBuffer(80);
  new Uint8Array(header).fill(0);
  const countArr = new Uint32Array(1);
  let total = 0;
  for (const record of meshes) total += geometryTriangles(record.geometry).length;
  countArr[0] = total;
  const body = new ArrayBuffer(total * 50);
  const view = new DataView(body);
  let offset = 0;
  for (const record of meshes) {
    for (const tri of geometryTriangles(record.geometry)) {
      const ux = tri.b[0] - tri.a[0], uy = tri.b[1] - tri.a[1], uz = tri.b[2] - tri.a[2];
      const vx = tri.c[0] - tri.a[0], vy = tri.c[1] - tri.a[1], vz = tri.c[2] - tri.a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      view.setFloat32(offset, nx, true); view.setFloat32(offset + 4, ny, true); view.setFloat32(offset + 8, nz, true);
      offset += 12;
      for (const p of [tri.a, tri.b, tri.c]) {
        view.setFloat32(offset, p[0], true); view.setFloat32(offset + 4, p[1], true); view.setFloat32(offset + 8, p[2], true);
        offset += 12;
      }
      view.setUint16(offset, 0, true);
      offset += 2;
    }
  }
  const out = new Uint8Array(84 + total * 50);
  out.set(new Uint8Array(header), 0);
  new Uint8Array(out.buffer, 80, 4).set(new Uint8Array(countArr.buffer));
  out.set(new Uint8Array(body), 84);
  return out.buffer;
}
function xmlEscape(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
export function buildDae(meshes: CadMeshRecord[]): { dae: string; triangles: number } {
  const materialIds = new Map<Material, { id: string; color: [number, number, number, number] }>();
  const usedIds = new Set<string>();
  let triangles = 0;
  const geometries: string[] = [];
  const sceneNodes: string[] = [];
  let geometryIdCounter = 0;
  for (const record of meshes) {
    let mat = materialIds.get(record.material);
    if (!mat) {
      let id = sanitizeName(record.material.name, 'Mat').replace(/\s+/g, '_');
      for (let suffix = 2; usedIds.has(id); suffix++) id = `${sanitizeName(record.material.name, 'Mat').replace(/\s+/g, '_')}_${suffix}`;
      usedIds.add(id);
      const c = record.material.baseColor;
      mat = { id, color: [c.r, c.g, c.b, record.material.opacity] };
      materialIds.set(record.material, mat);
    }
    geometryIdCounter++;
    const geomId = `geom-${geometryIdCounter}`;
    const tris = geometryTriangles(record.geometry);
    triangles += tris.length;
    const positions = new Float32Array(tris.length * 9);
    let k = 0;
    for (const tri of tris) {
      for (const p of [tri.a, tri.b, tri.c]) {
        positions[k++] = p[0]; positions[k++] = p[1]; positions[k++] = p[2];
      }
    }
    const floatStr = Array.from(positions).map((f) => f.toFixed(6)).join(' ');
    geometries.push(`    <geometry id="${geomId}" name="${xmlEscape(record.name)}">
      <mesh>
        <source id="${geomId}-pos">
          <float_array id="${geomId}-pos-array" count="${positions.length}">${floatStr}</float_array>
          <technique_common>
            <accessor source="#${geomId}-pos-array" count="${tris.length * 3}" stride="3">
              <param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/>
            </accessor>
          </technique_common>
        </source>
        <vertices id="${geomId}-verts">
          <input semantic="POSITION" source="#${geomId}-pos"/>
        </vertices>
        <triangles material="#mat-${mat.id}" count="${tris.length}">
          <input semantic="VERTEX" source="#${geomId}-verts" offset="0"/>
          <p>${Array.from({ length: tris.length * 3 }, (_, i) => i).join(' ')}</p>
        </triangles>
      </mesh>
    </geometry>`);
    sceneNodes.push(`      <node id="node-${geometryIdCounter}" name="${xmlEscape(record.name)}">
        <instance_geometry url="#${geomId}">
          <bind_material>
            <technique_common>
              <instance_material symbol="mat-${mat.id}" target="#mat-${mat.id}"/>
            </technique_common>
          </bind_material>
        </instance_geometry>
      </node>`);
  }
  const materialsXml: string[] = [];
  for (const [, mat] of materialIds) {
    const [r, g, b, a] = mat.color;
    materialsXml.push(`    <material id="mat-${mat.id}" name="${xmlEscape(mat.id)}">
      <instance_effect url="#fx-${mat.id}"/>
    </material>`);
    materialsXml.push(`    <effect id="fx-${mat.id}">
      <technique sid="common">
        <lambert>
          <diffuse><color>${r.toFixed(6)} ${g.toFixed(6)} ${b.toFixed(6)} ${a.toFixed(6)}</color></diffuse>
        </lambert>
      </technique>
    </effect>`);
  }
  if (!materialsXml.length) {
    materialsXml.push(
      '    <material id="mat-Default" name="Default"><instance_effect url="#fx-Default"/></material>',
      '    <effect id="fx-Default"><technique sid="common"><lambert><diffuse><color>0.8 0.8 0.8 1</color></diffuse></lambert></technique></effect>'
    );
  }
  const dae = `<?xml version="1.0" encoding="utf-8"?>
<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">
  <asset><contributor><authoring_tool>Nova3D CAD exporter</authoring_tool></contributor><unit name="meter" meter="1"/><up_axis>Y_UP</up_axis></asset>
  <library_effects>
${materialsXml.filter((s) => s.includes('<effect')).join('\n')}
  </library_effects>
  <library_materials>
${materialsXml.filter((s) => s.includes('<material')).join('\n')}
  </library_materials>
  <library_geometries>
${geometries.join('\n')}
  </library_geometries>
  <library_visual_scenes>
    <visual_scene id="Scene" name="Nova3D">
${sceneNodes.join('\n')}
    </visual_scene>
  </library_visual_scenes>
  <scene><instance_visual_scene url="#Scene"/></scene>
</COLLADA>
`;
  return { dae, triangles };
}
const FORMAT_META: Record<CadExportFormat, { ext: string; mime: string; label: string }> = {
  obj: { ext: 'obj', mime: 'text/plain', label: 'OBJ' },
  stl: { ext: 'stl', mime: 'application/octet-stream', label: 'STL' },
  dae: { ext: 'dae', mime: 'model/vnd.collada+xml', label: 'DAE' }
};
export function exportSceneAs(
  root: Node,
  format: CadExportFormat,
  shouldSkip?: (mesh: Mesh) => boolean
): CadExportResult {
  const meshes = collectSceneMeshes(root, shouldSkip);
  if (!meshes.length) throw new Error('场景中没有可导出的三角网格');
  const meta = FORMAT_META[format];
  if (format === 'obj') {
    const { obj, mtl, triangles } = buildObjMtl(meshes);
    const bytes = new TextEncoder().encode(obj);
    return {
      format,
      main: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      mainName: `nova3d-scene-${Date.now()}.${meta.ext}`,
      mainMime: meta.mime,
      mtl,
      mtlName: 'nova3d.mtl',
      stats: {
        objects: meshes.length,
        triangles,
        materials: materialCountOf(meshes),
        bytes: bytes.byteLength + new TextEncoder().encode(mtl).byteLength
      }
    };
  }
  if (format === 'stl') {
    const stl = buildStl(meshes);
    return {
      format,
      main: stl,
      mainName: `nova3d-scene-${Date.now()}.${meta.ext}`,
      mainMime: meta.mime,
      stats: {
        objects: meshes.length,
        triangles: meshes.reduce((acc, m) => acc + geometryTriangles(m.geometry).length, 0),
        materials: 1,
        bytes: stl.byteLength
      }
    };
  }
  const { dae, triangles } = buildDae(meshes);
  const bytes = new TextEncoder().encode(dae);
  return {
    format,
    main: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
    mainName: `nova3d-scene-${Date.now()}.${meta.ext}`,
    mainMime: meta.mime,
    stats: {
      objects: meshes.length,
      triangles,
      materials: materialCountOf(meshes),
      bytes: bytes.byteLength
    }
  };
}
function materialCountOf(meshes: CadMeshRecord[]): number {
  const seen = new Set<Material>();
  for (const m of meshes) seen.add(m.material);
  return seen.size || 1;
}
