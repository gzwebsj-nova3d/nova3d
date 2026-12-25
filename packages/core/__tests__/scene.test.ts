import { describe, expect, it } from 'vitest';
import {
  Camera,
  CameraNode,
  GeometryFactory,
  Light,
  LightNode,
  Material,
  Mesh,
  Node,
  Vec3,
  type NodeEvent
} from '../src';
describe('Node 场景图', () => {
  it('添加子节点并建立父子关系', () => {
    const parent = new Node('parent');
    const child = new Node('child');
    parent.add(child);
    expect(child.parent).toBe(parent);
    expect(parent.children).toHaveLength(1);
  });
  it('同一节点不能添加两次', () => {
    const parent = new Node('p');
    const child = new Node('c');
    parent.add(child);
    parent.add(child);
    expect(parent.children).toHaveLength(1);
  });
  it('不能把节点添加为自身子节点', () => {
    const n = new Node('n');
    expect(() => n.add(n)).toThrow();
  });
  it('重复添加会转移父节点', () => {
    const a = new Node('a');
    const b = new Node('b');
    const c = new Node('c');
    a.add(c);
    b.add(c);
    expect(c.parent).toBe(b);
    expect(a.children).toHaveLength(0);
    expect(b.children).toHaveLength(1);
  });
  it('remove 解除父子关系', () => {
    const parent = new Node('p');
    const child = new Node('c');
    parent.add(child);
    parent.remove(child);
    expect(child.parent).toBeNull();
    expect(parent.children).toHaveLength(0);
  });
  it('世界矩阵继承父级变换', () => {
    const parent = new Node('p');
    parent.transform.position.set(10, 0, 0);
    const child = new Node('c');
    child.transform.position.set(0, 5, 0);
    parent.add(child);
    parent.updateWorldMatrix(null);
    child.updateWorldMatrix(parent.worldMatrix);
    const worldPos = child.getWorldPosition();
    expect(worldPos.equals(new Vec3(10, 5, 0))).toBe(true);
  });
  it('三级嵌套变换正确累乘', () => {
    const a = new Node('a');
    a.transform.position.set(1, 0, 0);
    const b = new Node('b');
    b.transform.position.set(0, 2, 0);
    const c = new Node('c');
    c.transform.position.set(0, 0, 3);
    a.add(b);
    b.add(c);
    a.updateWorldMatrix(null);
    b.updateWorldMatrix(a.worldMatrix);
    c.updateWorldMatrix(b.worldMatrix);
    expect(c.getWorldPosition().equals(new Vec3(1, 2, 3))).toBe(true);
  });
  it('静止节点不会重复重算世界矩阵', () => {
    const n = new Node('n');
    expect(n.updateWorldMatrix(null)).toBe(true);          
    expect(n.updateWorldMatrix(null)).toBe(false);
    n.transform.position.set(1, 1, 1);
    expect(n.updateWorldMatrix(null)).toBe(true);
  });
  it('invalidateWorldMatrix 递归标记子树', () => {
    const root = new Node('root');
    const child = new Node('c');
    const grandchild = new Node('g');
    root.add(child);
    child.add(grandchild);
    root.updateWorldMatrix(null);
    child.updateWorldMatrix(root.worldMatrix);
    grandchild.updateWorldMatrix(child.worldMatrix);
    expect(grandchild.worldDirty).toBe(false);
    child.invalidateWorldMatrix();
    expect(child.worldDirty).toBe(true);
    expect(grandchild.worldDirty).toBe(true);
  });
  it('traverse 深度优先访问所有节点', () => {
    const root = new Node('root');
    const a = new Node('a');
    const b = new Node('b');
    const a1 = new Node('a1');
    root.add(a);
    root.add(b);
    a.add(a1);
    const visited: string[] = [];
    root.traverse((n) => {
      visited.push(n.name);
    });
    expect(visited).toEqual(['root', 'a', 'a1', 'b']);
  });
  it('traverse 返回 false 跳过子树', () => {
    const root = new Node('root');
    const a = new Node('a');
    const a1 = new Node('a1');
    root.add(a);
    a.add(a1);
    const visited: string[] = [];
    root.traverse((n) => {
      visited.push(n.name);
      if (n.name === 'a') return false;
    });
    expect(visited).toEqual(['root', 'a']);
  });
  it('findByName 能找到深层节点', () => {
    const root = new Node('root');
    const deep = new Node('target');
    root.add(new Node('x')).add(deep);
    expect(root.findByName('target')).toBe(deep);
    expect(root.findByName('missing')).toBeNull();
  });
  it('事件在添加/移除时触发', () => {
    const parent = new Node('p');
    const child = new Node('c');
    const events: NodeEvent[] = [];
    child.on('added', (e) => events.push(e));
    child.on('removed', (e) => events.push(e));
    parent.add(child);
    parent.remove(child);
    expect(events.map((e) => e.type)).toEqual(['added', 'removed']);
  });
  it('destroy 递归销毁子树', () => {
    const root = new Node('root');
    const child = new Node('c');
    const grandchild = new Node('g');
    root.add(child);
    child.add(grandchild);
    root.destroy();
    expect(root.destroyed).toBe(true);
    expect(child.destroyed).toBe(true);
    expect(grandchild.destroyed).toBe(true);
  });
});
describe('Transform', () => {
  it('setEuler 写入后可读回', () => {
    const n = new Node('n');
    n.transform.setEuler(30, 45, 60);
    const euler = n.transform.getEuler();
    expect(Math.abs(euler.x - 30)).toBeLessThan(1e-4);
    expect(Math.abs(euler.y - 45)).toBeLessThan(1e-4);
    expect(Math.abs(euler.z - 60)).toBeLessThan(1e-4);
  });
  it('lookAt 朝向目标', () => {
    const n = new Node('n');
    n.transform.position.set(0, 0, 5);
    n.transform.lookAt(new Vec3(0, 0, 0));
    n.updateWorldMatrix(null);
    const dir = n.getWorldDirection();
    expect(dir.equals(new Vec3(0, 0, -1), 1e-4)).toBe(true);
  });
  it('缩放会影响子节点世界位置', () => {
    const parent = new Node('p');
    parent.transform.setScale(2);
    const child = new Node('c');
    child.transform.position.set(1, 0, 0);
    parent.add(child);
    parent.updateWorldMatrix(null);
    child.updateWorldMatrix(parent.worldMatrix);
    expect(child.getWorldPosition().equals(new Vec3(2, 0, 0))).toBe(true);
  });
});
describe('Geometry', () => {
  it('立方体有 24 个顶点 / 36 个索引', () => {
    const box = GeometryFactory.box();
    expect(box.vertexCount).toBe(24);
    expect(box.indexCount).toBe(36);
  });
  it('立方体包围盒尺寸正确', () => {
    const box = GeometryFactory.box({ width: 2, height: 4, depth: 6 });
    const size = box.boundingBox.getSize();
    expect(Math.abs(size.x - 2)).toBeLessThan(1e-5);
    expect(Math.abs(size.y - 4)).toBeLessThan(1e-5);
    expect(Math.abs(size.z - 6)).toBeLessThan(1e-5);
  });
  it('球体所有顶点到原点距离等于半径', () => {
    const radius = 2;
    const sphere = GeometryFactory.sphere(radius, 16, 8);
    const pos = sphere.data.attributes.position!.data as Float32Array;
    for (let i = 0; i < pos.length; i += 3) {
      const d = Math.hypot(pos[i], pos[i + 1], pos[i + 2]);
      expect(Math.abs(d - radius)).toBeLessThan(1e-4);
    }
  });
  it('平面法线全部朝上', () => {
    const plane = GeometryFactory.plane(4, 4);
    const n = plane.data.attributes.normal!.data as Float32Array;
    for (let i = 0; i < n.length; i += 3) {
      expect(n[i + 1]).toBeCloseTo(1);
    }
  });
  it('法线已归一化', () => {
    for (const geo of [
      GeometryFactory.box(),
      GeometryFactory.sphere(1, 12, 8),
      GeometryFactory.cylinder(0.5, 0.5, 1, 12),
      GeometryFactory.torus(0.5, 0.2, 8, 16)
    ]) {
      const n = geo.data.attributes.normal!.data as Float32Array;
      for (let i = 0; i < n.length; i += 3) {
        const len = Math.hypot(n[i], n[i + 1], n[i + 2]);
        expect(Math.abs(len - 1)).toBeLessThan(1e-3);
      }
    }
  });
  it('markDirty 递增版本号', () => {
    const box = GeometryFactory.box();
    const v = box.version;
    box.markDirty();
    expect(box.version).toBe(v + 1);
  });
  it('包围球半径覆盖所有顶点', () => {
    const sphere = GeometryFactory.sphere(1.5, 16, 8);
    const center = sphere.boundingSphereCenter;
    const radius = sphere.boundingRadius;
    const pos = sphere.data.attributes.position!.data as Float32Array;
    for (let i = 0; i < pos.length; i += 3) {
      const d = Math.hypot(pos[i] - center.x, pos[i + 1] - center.y, pos[i + 2] - center.z);
      expect(d).toBeLessThanOrEqual(radius + 1e-4);
    }
  });
});
describe('Material', () => {
  it('默认不透明且深度写入', () => {
    const m = new Material();
    expect(m.transparent).toBe(false);
    expect(m.depthWrite).toBe(true);
  });
  it('setOpacity 小于 1 时自动切到混合模式', () => {
    const m = new Material();
    m.setOpacity(0.5);
    expect(m.alphaMode).toBe('blend');
    expect(m.transparent).toBe(true);
    expect(m.depthWrite).toBe(false);
  });
  it('支持颜色字符串解析', () => {
    const m = new Material({ baseColor: '#ff8000' });
    expect(m.baseColor.r).toBeCloseTo(1, 2);
    expect(m.baseColor.g).toBeCloseTo(0.5, 2);
    expect(m.baseColor.b).toBeCloseTo(0, 2);
  });
});
describe('Camera', () => {
  it('透视投影矩阵随宽高比变化', () => {
    const cam = new Camera();
    cam.setPerspective(45, 0.1, 100);
    cam.setAspect(1);
    const m1 = cam.updateProjectionMatrix().elements[0];
    cam.setAspect(2);
    cam.updateProjectionMatrix();
    const m2 = cam.projectionMatrix.elements[0];
    expect(m1).not.toBe(m2);
    expect(Math.abs(m1 / 2 - m2)).toBeLessThan(1e-5);
  });
  it('视锥剔除：正前方的球可见', () => {
    const camNode = new CameraNode(new Camera());
    camNode.transform.position.set(0, 0, 5);
    camNode.transform.lookAt(new Vec3(0, 0, 0));
    camNode.updateWorldMatrix(null);
    const cam = camNode.camera;
    cam.setPerspective(60, 0.1, 100);
    cam.setAspect(1);
    cam.updateFromWorldMatrix(camNode.worldMatrix);
    expect(cam.isSphereVisible(new Vec3(0, 0, 0), 1)).toBe(true);
  });
  it('视锥剔除：背后的球被剔除', () => {
    const camNode = new CameraNode(new Camera());
    camNode.transform.position.set(0, 0, 5);
    camNode.transform.lookAt(new Vec3(0, 0, 0));
    camNode.updateWorldMatrix(null);
    const cam = camNode.camera;
    cam.setPerspective(60, 0.1, 100);
    cam.setAspect(1);
    cam.updateFromWorldMatrix(camNode.worldMatrix);
    expect(cam.isSphereVisible(new Vec3(0, 0, 20), 1)).toBe(false);
  });
  it('视锥剔除：侧面很远的球被剔除', () => {
    const camNode = new CameraNode(new Camera());
    camNode.transform.position.set(0, 0, 0);
    camNode.transform.lookAt(new Vec3(0, 0, -1));
    camNode.updateWorldMatrix(null);
    const cam = camNode.camera;
    cam.setPerspective(45, 0.1, 100);
    cam.setAspect(1);
    cam.updateFromWorldMatrix(camNode.worldMatrix);
    expect(cam.isSphereVisible(new Vec3(100, 0, -10), 1)).toBe(false);
  });
  it('屏幕坐标转射线：屏幕中心射线朝向相机前方', () => {
    const camNode = new CameraNode(new Camera());
    camNode.transform.position.set(0, 0, 5);
    camNode.transform.lookAt(new Vec3(0, 0, 0));
    camNode.updateWorldMatrix(null);
    const cam = camNode.camera;
    cam.setPerspective(60, 0.1, 100);
    cam.setAspect(1);
    cam.updateFromWorldMatrix(camNode.worldMatrix);
    const origin = new Vec3();
    const dir = new Vec3();
    cam.screenPointToRay(400, 300, 800, 600, origin, dir);
    expect(dir.z).toBeLessThan(-0.9);
    expect(Math.abs(dir.x)).toBeLessThan(0.05);
  });
});
describe('Mesh & LightNode', () => {
  it('Mesh 携带几何体与材质', () => {
    const geo = GeometryFactory.box();
    const mat = new Material({ name: 'test' });
    const mesh = new Mesh(geo, mat, 'Box');
    expect(mesh.geometry).toBe(geo);
    expect(mesh.material).toBe(mat);
    expect(mesh.name).toBe('Box');
  });
  it('Light 工厂方法创建正确类型', () => {
    expect(Light.ambient().type).toBe('ambient');
    expect(Light.directional().type).toBe('directional');
    expect(Light.point().type).toBe('point');
  });
  it('LightNode 继承 Node', () => {
    const ln = new LightNode(Light.directional());
    expect(ln).toBeInstanceOf(Node);
    expect(ln.light.type).toBe('directional');
  });
});