import { describe, expect, it } from 'vitest';
import {
  GeometryFactory,
  Mat4,
  Quat,
  Vec3,
  EditMesh,
  selectCoplanarFaces,
  boundaryLoopOf,
  extrudeFaces,
  subdivideFaces,
  deleteFacesMesh,
  applyTransformToVertices,
  weldVertices,
  recomputeNormals
} from '@nova3d/engine';
function quadGeometry(op: typeof GeometryFactory = GeometryFactory) {
  return op.fromData({
    attributes: {
      position: {
        size: 3,
        data: new Float32Array([
          0, 0, 0,
          1, 0, 0,
          1, 0, 1,
          0, 0, 1
        ])
      }
    },
    indices: new Uint32Array([0, 1, 2, 0, 2, 3])
  });
}
describe('EditMesh', () => {
  it('fromGeometry 建立三角面与边拓扑', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    expect(mesh.triangleCount).toBe(2);
    expect(mesh.faces.length).toBe(2);
    expect(mesh.edges.length).toBe(5);
    expect(mesh.edges[2].faces.length).toBe(2);
  });
  it('selectCoplanarFaces 沿法线方向生长', () => {
    const geometry = GeometryFactory.box({ width: 1, height: 1, depth: 1 });
    const mesh = EditMesh.fromGeometry(geometry);
    expect(mesh.triangleCount).toBe(12);
    expect(selectCoplanarFaces(mesh, 0).length).toBe(2);
    expect(selectCoplanarFaces(mesh, 3).length).toBe(2);
  });
  it('boundaryLoopOf 求四边形外圈', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    const loops = boundaryLoopOf(mesh, new Set([0, 1]));
    expect(loops.length).toBe(1);
    expect(loops[0].length).toBe(4);
  });
  it('extrudeFaces 克隆顶点并生成侧面墙', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    const beforePositions = mesh.positions.slice();
    const result = extrudeFaces(mesh, new Set([0, 1]));
    expect(result).not.toBeNull();
    expect(result!.clonedVertices.length).toBe(4);
    expect(mesh.triangleCount).toBe(10);
    expect(result!.sideFaceIds.length).toBe(8);
    for (let k = 0; k < 4; k++) {
      const clone = result!.clonedVertices[k];
      const clonePos = new Vec3(
        mesh.positions[clone * 3],
        mesh.positions[clone * 3 + 1],
        mesh.positions[clone * 3 + 2]
      );
      const oldPos = new Vec3(
        beforePositions[k * 3],
        beforePositions[k * 3 + 1],
        beforePositions[k * 3 + 2]
      );
      expect(clonePos.equals(oldPos, 1e-6)).toBe(true);
    }
  });
  it('subdivideFaces 1 变 4', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    subdivideFaces(mesh, new Set([0, 1]));
    expect(mesh.triangleCount).toBe(8);
    expect(mesh.vertexCount).toBe(9);
  });
  it('deleteFacesMesh 让三角形失效', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    deleteFacesMesh(mesh, new Set([0]));
    expect(mesh.triangleCount).toBe(1);
    expect(mesh.buildRenderIndices().length).toBe(3);
  });
  it('applyTransformToVertices 平移选中顶点', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    const m = new Mat4().compose(new Vec3(1, 2, 3), new Quat(), new Vec3(1, 1, 1));
    applyTransformToVertices(mesh, [0, 1], m);
    expect(near(mesh.positions[0 * 3], 1)).toBe(true);
    expect(near(mesh.positions[0 * 3 + 1], 2)).toBe(true);
    expect(near(mesh.positions[0 * 3 + 2], 3)).toBe(true);
    expect(near(mesh.positions[2 * 3], 1)).toBe(true);
    expect(near(mesh.positions[3 * 3], 0)).toBe(true);
  });
  it('weldVertices 合并重合顶点', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    mesh.growPositions(1);
    mesh.positions[4 * 3] = mesh.positions[0 * 3];
    mesh.positions[4 * 3 + 1] = mesh.positions[0 * 3 + 1];
    mesh.positions[4 * 3 + 2] = mesh.positions[0 * 3 + 2];
    const merged = weldVertices(mesh, 1e-6);
    expect(merged).toBeGreaterThan(0);
  });
  it('recomputeNormals 返回单位法线', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    const normals = recomputeNormals(mesh);
    expect(normals.length).toBe(mesh.positions.length);
    const len = Math.hypot(normals[0], normals[1], normals[2]);
    expect(near(len, 1, 1e-5)).toBe(true);
  });
  it('snapshot / restore 回滚修改', () => {
    const mesh = EditMesh.fromGeometry(quadGeometry());
    const snap = mesh.snapshot();
    const before = mesh.positions[0];
    mesh.positions[0] = 999;
    deleteFacesMesh(mesh, new Set([1]));
    mesh.restore(snap);
    expect(mesh.positions[0]).toBe(before);
    expect(mesh.triangleCount).toBe(2);
  });
});
function near(a: number, b: number, eps = 1e-5) {
  return Math.abs(a - b) < eps;
}
