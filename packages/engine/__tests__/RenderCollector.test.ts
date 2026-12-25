import { describe, it, expect } from 'vitest';
import { GeometryFactory, Material, Mesh, Node } from '@nova3d/core';
import { RenderCollector } from '../src/pipeline/RenderCollector';
function makeMesh(name: string): Mesh {
  return new Mesh(GeometryFactory.box(), new Material(), name);
}
describe('RenderCollector 可见性继承', () => {
  it('父节点 visible=false 时，子网格不应被收集', () => {
    const root = new Node('root');
    const group = new Node('group');
    const child = makeMesh('child');
    group.add(child);
    root.add(group);
    const collector = new RenderCollector();
    group.visible = false;
    expect(collector.collect(root, null, false).length).toBe(0);
    group.visible = true;
    expect(collector.collect(root, null, false).length).toBe(1);
  });
  it('enabled=false 依旧跳过整棵子树', () => {
    const root = new Node('root');
    const group = new Node('group');
    group.add(makeMesh('child'));
    root.add(group);
    group.enabled = false;
    const collector = new RenderCollector();
    expect(collector.collect(root, null, false).length).toBe(0);
  });
  it('单个网格自身 visible=false 时不被收集', () => {
    const root = new Node('root');
    const mesh = makeMesh('hidden');
    mesh.visible = false;
    root.add(mesh);
    const collector = new RenderCollector();
    expect(collector.collect(root, null, false).length).toBe(0);
  });
});
