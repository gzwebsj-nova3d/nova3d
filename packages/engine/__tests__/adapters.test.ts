import { describe, it, expect } from 'vitest';
import { createTemplateScene } from '@nova3d/xiaomo';
import { Mesh, type Node } from '@nova3d/core';
import { buildNodeTree } from '../src/workflow/SceneBuilder';
import { validateSceneSpec } from '../src/workflow/SceneSpec';
import {
  convertGeneratedScene,
  generatedSceneToSpec,
  projectSceneToMeshPool,
  type GeneratedGeometryType,
  type GeneratedSceneLike,
  type GeneratedSceneObjectLike
} from '../src/workflow/adapters';
const TEMPLATE_PROMPTS = [
  'alpaca', 'nezha', 'doll', 'camera', 'cabin', 'snowman', 'castle', 'tree',
  'robot', 'car', 'rocket', 'spaceship', 'windmill', 'street', 'tank', 'cooler',
  'badge', 'knife', 'interior', 'cat', '客厅', 'suite'
];
const ALL_GEOMETRIES: GeneratedGeometryType[] = [
  'box', 'sphere', 'icosphere', 'capsule', 'cylinder',
  'cone', 'pyramid', 'wedge', 'torus', 'ribbon'
];
function makeObject(geometry: GeneratedGeometryType, index = 0): GeneratedSceneObjectLike {
  return {
    geometry,
    position: [index * 0.5, 1, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#FFFFFF',
    metallic: 0,
    roughness: 0.8,
    emissive: '#000000',
    animation: 'static'
  };
}
function makeScene(objects: GeneratedSceneObjectLike[]): GeneratedSceneLike {
  return {
    title: 'Test',
    background: '#101010',
    fog: '#101010',
    cameraDistance: 8,
    ambient: 0.4,
    objects
  };
}
function countMeshes(node: Node): number {
  let count = node instanceof Mesh ? 1 : 0;
  for (const child of node.children ?? []) count += countMeshes(child);
  return count;
}
describe('convertGeneratedScene', () => {
  it('22 个内置模板全部转成合法 SceneSpec，且 SceneBuilder 零跳过', () => {
    for (const prompt of TEMPLATE_PROMPTS) {
      const scene = createTemplateScene(prompt);
      expect(scene, `模板 ${prompt} 未命中`).not.toBeNull();
      const conversion = convertGeneratedScene(scene!);
      const validation = validateSceneSpec(conversion.spec);
      expect(validation.ok, `${prompt} 校验失败: ${validation.errors.join('; ')}`).toBe(true);
      expect(conversion.spec.nodes).toHaveLength(scene!.objects.length);
      const { report } = buildNodeTree(conversion.spec);
      expect(report.skipped, `${prompt} 构建跳过: ${report.skipped.join('; ')}`).toEqual([]);
      expect(report.meshes).toBe(scene!.objects.length);
    }
  });
  it('10 种几何全部无损映射并能被 SceneBuilder 构建', () => {
    const conversion = convertGeneratedScene(makeScene(ALL_GEOMETRIES.map((g, i) => makeObject(g, i))));
    const types = conversion.spec.nodes!.map((node) => node.mesh!.geometry.type);
    expect(types).toEqual(ALL_GEOMETRIES);
    const { root, report } = buildNodeTree(conversion.spec);
    expect(report.skipped).toEqual([]);
    expect(report.meshes).toBe(10);
    expect(countMeshes(root)).toBe(10);
  });
  it('欧拉角从度转换为弧度', () => {
    const object = makeObject('box');
    object.rotation = [90, -180, 45];
    const spec = generatedSceneToSpec(makeScene([object]));
    expect(spec.nodes![0].rotation![0]).toBeCloseTo(Math.PI / 2, 6);
    expect(spec.nodes![0].rotation![1]).toBeCloseTo(-Math.PI, 6);
    expect(spec.nodes![0].rotation![2]).toBeCloseTo(Math.PI / 4, 6);
  });
  it('动画按节点顺序保留，且自发光强度正确映射', () => {
    const objects = ALL_GEOMETRIES.map((g, i) => {
      const o = makeObject(g, i);
      o.animation = (['static', 'float', 'spin', 'orbit'] as const)[i % 4];
      o.emissive = i % 2 ? '#FF8800' : '#000000';
      return o;
    });
    const conversion = convertGeneratedScene(makeScene(objects));
    expect(conversion.animations).toEqual(objects.map((o) => o.animation));
    expect(conversion.spec.nodes![0].mesh!.material!.emissiveIntensity).toBe(0);
    expect(conversion.spec.nodes![1].mesh!.material!.emissiveIntensity).toBe(0.28);
  });
  it('超长对象列表被截断并记录告警', () => {
    const objects = Array.from({ length: 140 }, (_, i) => makeObject('box', i));
    const conversion = convertGeneratedScene(makeScene(objects), { maxObjects: 24 });
    expect(conversion.spec.nodes).toHaveLength(24);
    expect(conversion.animations).toHaveLength(24);
    expect(conversion.warnings.some((w) => w.includes('截断'))).toBe(true);
  });
  it('外部 GLB 字段被忽略并记录告警', () => {
    const scene = makeScene([makeObject('box')]);
    scene.mesh = { url: 'test.glb', bytes: 123 };
    const conversion = convertGeneratedScene(scene);
    expect(conversion.warnings.some((w) => w.includes('GLB'))).toBe(true);
    expect(validateSceneSpec(conversion.spec).ok).toBe(true);
  });
  it('未知几何降级为 box 而不是产出非法 spec', () => {
    const bad = makeObject('box');
    (bad as unknown as { geometry: string }).geometry = 'dragon';
    const conversion = convertGeneratedScene(makeScene([bad]));
    expect(conversion.spec.nodes![0].mesh!.geometry.type).toBe('box');
    expect(conversion.warnings.some((w) => w.includes('降级'))).toBe(true);
    expect(validateSceneSpec(conversion.spec).ok).toBe(true);
  });
});
describe('projectSceneToMeshPool', () => {
  it('22 个内置模板经 SceneSpec 往返后字段无损（含度数旋转）', () => {
    for (const prompt of TEMPLATE_PROMPTS) {
      const scene = createTemplateScene(prompt);
      expect(scene, `模板 ${prompt} 未命中`).not.toBeNull();
      const projection = projectSceneToMeshPool(scene!);
      expect(projection.objects, prompt).toHaveLength(scene!.objects.length);
      projection.objects.forEach((object, index) => {
        const source = scene!.objects[index];
        expect(object.geometry, `${prompt}[${index}].geometry`).toBe(source.geometry);
        expect(object.animation, `${prompt}[${index}].animation`).toBe(source.animation);
        expect(object.color, `${prompt}[${index}].color`).toBe(source.color);
        expect(object.emissive, `${prompt}[${index}].emissive`).toBe(source.emissive);
        expect(object.metallic, `${prompt}[${index}].metallic`).toBeCloseTo(source.metallic, 6);
        expect(object.roughness, `${prompt}[${index}].roughness`).toBeCloseTo(source.roughness, 6);
        expect(object.position, `${prompt}[${index}].position`).toEqual(source.position);
        expect(object.scale, `${prompt}[${index}].scale`).toEqual(source.scale);
        object.rotation.forEach((value, axis) => {
          expect(value, `${prompt}[${index}].rotation[${axis}]`).toBeCloseTo(source.rotation[axis], 2);
        });
      });
    }
  });
  it('沿用 maxObjects 截断策略，并把告警透出给应用层', () => {
    const objects = Array.from({ length: 140 }, (_, i) => makeObject('box', i));
    const projection = projectSceneToMeshPool(makeScene(objects), { maxObjects: 16 });
    expect(projection.objects).toHaveLength(16);
    expect(projection.animations).toHaveLength(16);
    expect(projection.warnings.some((w) => w.includes('截断'))).toBe(true);
  });
});
