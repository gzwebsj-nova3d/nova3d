import {
  Camera,
  Mesh,
  Vec3,
  type DrawItem,
  type Node
} from '@nova3d/core';
export class RenderCollector {
  private _pool: DrawItem[] = [];
  private _poolIndex = 0;
  private _items: DrawItem[] = [];
  private _worldPos = new Vec3();
  collect(root: Node, camera: Camera | null, frustumCulling = true): DrawItem[] {
    this._poolIndex = 0;
    this._items.length = 0;
    const camPos = camera ? camera.getWorldPosition() : new Vec3();
    this._walk(root, camera, camPos, frustumCulling);
    return this._items;
  }
  private _walk(
    node: Node,
    camera: Camera | null,
    camPos: Vec3,
    frustumCulling: boolean
  ): void {
    if (!node.enabled || !node.visible) return;
    if (node instanceof Mesh) {
      this._tryAdd(node, camera, camPos, frustumCulling);
    }
    const children = node.children;
    for (let i = 0; i < children.length; i++) {
      this._walk(children[i], camera, camPos, frustumCulling);
    }
  }
  private _tryAdd(
    mesh: Mesh,
    camera: Camera | null,
    camPos: Vec3,
    frustumCulling: boolean
  ): void {
    const geometry = mesh.geometry;
    if (!geometry) return;
    if (frustumCulling && camera) {
      const center = geometry.boundingSphereCenter;
      const worldCenter = mesh.worldMatrix.transformPoint(center, this._worldPos);
      const e = mesh.worldMatrix.elements;
      const sx = Math.hypot(e[0], e[1], e[2]);
      const sy = Math.hypot(e[4], e[5], e[6]);
      const sz = Math.hypot(e[8], e[9], e[10]);
      const maxScale = Math.max(sx, sy, sz);
      const radius = geometry.boundingRadius * maxScale;
      if (!camera.isSphereVisible(worldCenter, radius)) {
        return;
      }
    }
    const item = this._acquire();
    item.geometry = geometry;
    item.material = mesh.material;
    item.worldMatrix = mesh.worldMatrix.elements as Float32Array;
    item.renderOrder = mesh.renderOrder;
    item.instanceCount = mesh.instanceCount;
    const wx = mesh.worldMatrix.elements[12];
    const wy = mesh.worldMatrix.elements[13];
    const wz = mesh.worldMatrix.elements[14];
    const dx = wx - camPos.x;
    const dy = wy - camPos.y;
    const dz = wz - camPos.z;
    item.depth = Math.sqrt(dx * dx + dy * dy + dz * dz);
    this._items.push(item);
  }
  private _acquire(): DrawItem {
    if (this._poolIndex < this._pool.length) {
      return this._pool[this._poolIndex++];
    }
    const item: DrawItem = {
      geometry: null as any,
      material: null as any,
      worldMatrix: new Float32Array(16),
      depth: 0,
      renderOrder: 0,
      instanceCount: 1
    };
    this._pool.push(item);
    this._poolIndex++;
    return item;
  }
}