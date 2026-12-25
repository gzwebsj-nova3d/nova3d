import { type ShapeSpec } from '../models/shapeSpec';
import { generatePrimitive, transformMesh, mergeMeshes, type MeshData } from './primitives';
import { encodeGLB, type GLBResult } from './glb';
import { refineGeometry, type DdpdmRefineOptions } from './ddpdmField';
export function specToMesh(spec: ShapeSpec, refine?: DdpdmRefineOptions): MeshData {
  const refined = refine?.enabled ? refineGeometry(spec, refine) : null;
  const target = refined ? refined.spec : spec;
  const meshes: MeshData[] = [];
  for (const part of target.parts) {
    const primitive = generatePrimitive(part.type, part.color);
    meshes.push(transformMesh(primitive, part.position, part.scale));
  }
  const base = mergeMeshes(meshes);
  if (refined && refined.surface.positions.length > 0) {
    return mergeMeshes([base, refined.surface]);
  }
  return base;
}
export function specToGLB(spec: ShapeSpec, name = 'Neural3D', refine?: DdpdmRefineOptions): GLBResult {
  return encodeGLB(specToMesh(spec, refine), name);
}
