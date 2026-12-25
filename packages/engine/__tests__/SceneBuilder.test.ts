import { describe, it, expect } from 'vitest';
import { World } from '../src/control/World';
import { buildScene, buildNodeTree } from '../src/workflow/SceneBuilder';
import { validateSceneSpec } from '../src/workflow/SceneSpec';
import { Mesh, CameraNode, LightNode } from '@nova3d/core';
import type { SceneSpec } from '../src/workflow/SceneSpec';
describe('validateSceneSpec', () => {
  it('合法场景通过校验', () => {
    const spec: SceneSpec = {
      version: 1,
      nodes: [{ mesh: { geometry: { type: 'box', args: [1, 1, 1] } } }],
      lights: [{ type: 'directional', intensity: 1 }],
      camera: { position: [0, 0, 5] }
    };
    const r = validateSceneSpec(spec);
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
  });
  it('拒绝非对象与非法节点', () => {
    expect(validateSceneSpec(null).ok).toBe(false);
    expect(validateSceneSpec([]).ok).toBe(false);
    const r = validateSceneSpec({ nodes: ['bad', { position: [1, 2] }] });
    expect(r.ok).toBe(false);
    expect(r.errors.length).toBeGreaterThanOrEqual(2);
  });
  it('识别未知几何体与灯光类型', () => {
    const r = validateSceneSpec({
      nodes: [{ mesh: { geometry: { type: 'dragon' } } }],
      lights: [{ type: 'laser' }]
    });
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.includes('几何体') || e.includes('geometry.type'))).toBe(true);
    expect(r.errors.some((e) => e.includes('lights'))).toBe(true);
  });
  it('层级过深产生 warning 而非 error', () => {
    let node: Record<string, unknown> = { name: 'leaf' };
    for (let i = 0; i < 20; i++) node = { children: [node] };
    const r = validateSceneSpec({ nodes: [node] });
    expect(r.warnings.some((w) => w.includes('层级'))).toBe(true);
  });
});
describe('buildScene', () => {
  it('从 JSON 字符串构建完整场景', () => {
    const world = new World('Test');
    const json = JSON.stringify({
      name: 'AI Scene',
      background: '#101010',
      ambient: { color: '#404040', intensity: 0.3 },
      lights: [
        { type: 'directional', color: '#ffffff', intensity: 1.2 },
        { type: 'point', color: '#ff8800', intensity: 2, position: [2, 3, 1], range: 10 }
      ],
      camera: { position: [0, 2, 8], target: [0, 0, 0], fov: 60 },
      nodes: [
        {
          name: 'Box',
          position: [0, 0.5, 0],
          mesh: { geometry: { type: 'box', args: [1, 1, 1] }, material: { color: '#ff6600', metallic: 0.3 } }
        },
        {
          name: 'Ball',
          position: [2, 1, 0],
          scale: 0.5,
          mesh: { geometry: { type: 'sphere', args: [1] }, material: { color: 'blue' } }
        }
      ]
    } as SceneSpec);
    const report = buildScene(world, json);
    expect(report.meshes).toBe(2);
    expect(report.lights).toBe(2);
    expect(report.camera).toBe(true);
    expect(report.skipped).toEqual([]);
    expect(world.root.children.length).toBeGreaterThanOrEqual(2);
    expect(world.mainCamera).not.toBeNull();
    expect(world.mainCamera?.fov).toBe(60);
    expect(world.clearColor.r).toBeCloseTo(16 / 255, 2);
    const meshes = world.root.children.filter((c) => c instanceof Mesh) as Mesh[];
    expect(meshes).toHaveLength(2);
    expect(meshes[0].material.baseColor.r).toBeCloseTo(1, 2);
    expect(meshes[1].transform.scale.x).toBeCloseTo(0.5, 5);
  });
  it('构建嵌套节点树', () => {
    const world = new World();
    buildScene(world, {
      nodes: [{
        name: 'Group',
        position: [1, 0, 0],
        children: [
          { name: 'A', mesh: { geometry: { type: 'box' } } },
          { name: 'B', mesh: { geometry: { type: 'torus', args: [0.5, 0.2] } } }
        ]
      }]
    });
    const group = world.root.children.find((c) => c.name === 'Group');
    expect(group).toBeDefined();
    expect(group!.children).toHaveLength(2);
    expect(group!.transform.position.x).toBeCloseTo(1, 5);
  });
  it('缺相机/灯光时补默认值', () => {
    const world = new World();
    const report = buildScene(world, { nodes: [{ mesh: { geometry: { type: 'box' } } }] });
    expect(report.camera).toBe(false);
    expect(world.mainCameraNode).toBeInstanceOf(CameraNode);
    expect(report.warnings.some((w) => w.includes('相机'))).toBe(true);
    expect(report.warnings.some((w) => w.includes('灯光'))).toBe(true);
    const lightNodes = world.root.children.filter((c) => c instanceof LightNode);
    expect(lightNodes.length).toBeGreaterThanOrEqual(1);
  });
  it('非法几何体被跳过但其他节点仍构建', () => {
    const world = new World();
    const report = buildScene(world, {
      nodes: [
        { name: 'bad', mesh: { geometry: { type: 'unknown' as never } } },
        { name: 'good', mesh: { geometry: { type: 'box' } } }
      ]
    });
    expect(report.meshes).toBe(1);
    expect(report.skipped.length).toBeGreaterThan(0);
    const meshes = world.root.children.filter((c) => c instanceof Mesh) as Mesh[];
    expect(meshes[0].name).toBe('good');
  });
  it('非法颜色回退为默认而非 NaN', () => {
    const world = new World();
    buildScene(world, {
      nodes: [{ mesh: { geometry: { type: 'box' }, material: { color: '#GGGGGG' } } }]
    });
    const mesh = world.root.children.find((c) => c instanceof Mesh) as Mesh;
    expect(Number.isFinite(mesh.material.baseColor.r)).toBe(true);
  });
  it('重复构建会清空旧场景', () => {
    const world = new World();
    buildScene(world, { nodes: [{ mesh: { geometry: { type: 'box' } } }] });
    expect(world.root.children.filter((c) => c instanceof Mesh)).toHaveLength(1);
    buildScene(world, { nodes: [{ mesh: { geometry: { type: 'sphere' } } }] });
    expect(world.root.children.filter((c) => c instanceof Mesh)).toHaveLength(1);
  });
  it('非法 JSON 不崩溃', () => {
    const world = new World();
    const report = buildScene(world, '{ not json');
    expect(report.meshes).toBe(0);
    expect(report.skipped[0]).toContain('JSON 解析失败');
  });
  it('所有六类几何体都能构建', () => {
    const types = ['box', 'sphere', 'plane', 'cylinder', 'cone', 'torus'] as const;
    const world = new World();
    const report = buildScene(world, {
      nodes: types.map((type) => ({ mesh: { geometry: { type } } }))
    });
    expect(report.meshes).toBe(types.length);
    expect(report.skipped).toEqual([]);
  });
});
describe('buildNodeTree', () => {
  it('不挂进 World 也能构建独立节点树', () => {
    const { root, report } = buildNodeTree({
      nodes: [{ name: 'A', mesh: { geometry: { type: 'box' } } }]
    });
    expect(root.name).toBe('Scene');
    expect(root.children).toHaveLength(1);
    expect(report.meshes).toBe(1);
  });
});
