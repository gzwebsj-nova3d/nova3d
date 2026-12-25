import { describe, expect, it } from 'vitest';
import { Engine, Mesh, Material, GeometryFactory, type Node } from '@nova3d/engine';
import { collectSceneMeshes, exportSceneAs, buildObjMtl, buildStl, buildDae, type CadMeshRecord } from '../../../examples/web/src/cadExporter';
import { createPlatform } from '@nova3d/platform';
function cubeGeometry(): ReturnType<typeof GeometryFactory.fromData> {
  const v = [
    -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, -0.5
  ];
  const idx = [
    0, 1, 2, 0, 2, 3, 1, 5, 6, 1, 6, 2, 5, 4, 7, 5, 7, 6,
    4, 0, 3, 4, 3, 7, 3, 2, 6, 3, 6, 7, 4, 5, 1, 4, 1, 0
  ];
  const positions = new Float32Array(v);
  const indices = new Uint32Array(idx);
  return GeometryFactory.fromData(
    { attributes: { position: { size: 3, data: positions } }, indices, drawMode: 'triangles' },
    true
  );
}
function scene(): { root: Node, mesh: Mesh } {
  const engine = new Engine({ platform: createPlatform({ force: 'node' }) });
  const root = engine.world.root;
  const mesh = new Mesh(cubeGeometry(), new Material({ name: 'Red', baseColor: '#ff3355' }), 'TestCube');
  root.add(mesh);
  return { root, mesh };
}
describe('cadExporter', () => {
  it('collectSceneMeshes 收集三角网格并去重命名', () => {
    const { root } = scene() as any;
    const records = collectSceneMeshes(root as any);
    expect(records.length).toBe(1);
    expect(records[0].name).toBe('TestCube');
  });
  it('OBJ 输出包含对象/面/材质库引用', () => {
    const { root } = scene() as any;
    const result = exportSceneAs(root as any, 'obj');
    const text = new TextDecoder().decode(result.main);
    expect(text).toContain('o TestCube');
    expect(text).toContain('mtllib nova3d.mtl');
    expect(text).toContain('usemtl Red');
    expect((text.match(/^f /gm) ?? []).length).toBe(12);
    expect(result.mtl).toContain('newmtl Red');
    expect(result.stats.triangles).toBe(12);
  });
  it('STL 为二进制格式且三角面数正确', () => {
    const { root } = scene() as any;
    const result = exportSceneAs(root as any, 'stl');
    const view = new DataView(result.main);
    expect(view.getUint32(80, true)).toBe(12);
    expect(result.main.byteLength).toBe(84 + 50 * 12);
  });
  it('DAE 为合法 Collada XML 且含几何与材质', () => {
    const { root } = scene() as any;
    const result = exportSceneAs(root as any, 'dae');
    const text = new TextDecoder().decode(result.main);
    expect(text).toContain('<COLLADA');
    expect(text).toContain('version="1.4.1"');
    expect(text).toContain('<geometry id="geom-1"');
    expect(text).toContain('target="#mat-Red"');
    expect(text).toContain('<triangles');
  });
  it('空场景抛出错误', () => {
    const engine = new Engine({ platform: createPlatform({ force: 'node' }) });
    expect(() => exportSceneAs(engine.world.root as any, 'obj')).toThrow();
  });
  it('buildObjMtl/buildStl/buildDae 直接调用', () => {
    const { root } = scene() as any;
    const meshes = collectSceneMeshes(root as any) as CadMeshRecord[];
    const { obj, triangles } = buildObjMtl(meshes);
    expect(triangles).toBe(12);
    expect(obj.length > 0).toBe(true);
    const stl = buildStl(meshes);
    expect(stl.byteLength).toBe(84 + 50 * 12);
    const { dae } = buildDae(meshes);
    expect(dae.includes('TestCube')).toBe(true);
  });
});
