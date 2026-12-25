import {
  Camera,
  CameraNode,
  Color,
  LightNode,
  Node,
  Vec3,
  type ResolvedLight
} from '@nova3d/core';
export class World {
  readonly root: Node;
  mainCameraNode: CameraNode | null = null;
  ambientColor: Color = new Color(1, 1, 1);
  ambientIntensity = 0.2;
  clearColor: Color = new Color(0.08, 0.09, 0.11, 1);
  fogColor: Color = new Color(0.08, 0.09, 0.11, 1);
  fogNear = 10;
  fogFar = 0;
  private _lights: ResolvedLight[] = [];
  private _lightNodes: LightNode[] = [];
  constructor(name = 'World') {
    this.root = new Node(name);
  }
  setMainCamera(cameraNode: CameraNode): this {
    this.mainCameraNode = cameraNode;
    cameraNode.isMain = true;
    if (cameraNode.parent !== this.root) this.root.add(cameraNode);
    return this;
  }
  get mainCamera(): Camera | null {
    return this.mainCameraNode?.camera ?? null;
  }
  add(node: Node): Node {
    this.root.add(node);
    return node;
  }
  remove(node: Node): void {
    this.root.remove(node);
  }
  addMesh(node: Node): Node {
    this.root.add(node);
    return node;
  }
  addLight(lightNode: LightNode): LightNode {
    this.root.add(lightNode);
    this._lightNodes.push(lightNode);
    return lightNode;
  }
  updateTransforms(): void {
    this._updateNodeRecursive(this.root, null);
  }
  private _updateNodeRecursive(node: Node, parentWorld: any): void {
    node.updateWorldMatrix(parentWorld);
    const world = node.worldMatrix;
    for (let i = 0; i < node.children.length; i++) {
      this._updateNodeRecursive(node.children[i], world);
    }
  }
  collectLights(): ResolvedLight[] {
    this._lights.length = 0;
    this._lights.push({
      type: 'ambient',
      color: { r: this.ambientColor.r, g: this.ambientColor.g, b: this.ambientColor.b },
      intensity: this.ambientIntensity,
      direction: { x: 0, y: 1, z: 0 },
      position: { x: 0, y: 0, z: 0 },
      range: 0,
      decay: 0,
      castShadow: false
    });
    const pos = new Vec3();
    const dir = new Vec3();
    this.root.traverse((node) => {
      if (!(node instanceof LightNode)) return;
      if (!node.enabled || !node.visible) return;
      const light = node.light;
      node.getWorldPosition(pos);
      if (light.type === 'directional') {
        node.getWorldDirection(dir);
        dir.negate().normalize();
      }
      this._lights.push({
        type: light.type,
        color: { r: light.color.r, g: light.color.g, b: light.color.b },
        intensity: light.intensity,
        direction: { x: dir.x, y: dir.y, z: dir.z },
        position: { x: pos.x, y: pos.y, z: pos.z },
        range: light.range,
        decay: light.decay,
        castShadow: light.castShadow
      });
    });
    return this._lights;
  }
  dispose(): void {
    this.root.destroy();
    this._lights.length = 0;
    this._lightNodes.length = 0;
    this.mainCameraNode = null;
  }
}