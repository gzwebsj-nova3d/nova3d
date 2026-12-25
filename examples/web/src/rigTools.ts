import {
  GeometryFactory,
  Mat4,
  Material,
  Mesh,
  Quat,
  Vec3,
  type Engine,
  type Node
} from '@nova3d/engine';
import type { LoadedSkin } from './gltfLoader';
export interface RigOptions {
  engine: Engine;
  canvas: HTMLCanvasElement;
  sceneRoot: Node;
  getSkeletons: () => LoadedSkin[];
  controls: { enabled: boolean } | null;
  notify: (message: string, isError?: boolean) => void;
  onActiveChanged?: (active: boolean) => void;
  onPoseChanged?: () => void;
}
export interface JointRef {
  index: number;
  skinIndex: number;
  name: string;
  depth: number;
  parent: number;
  node: Node;
}
interface SkinBinding {
  skin: LoadedSkin;
  bindWorld: Float32Array;
  ibm: Float32Array;
  meshBindings: MeshBinding[];
}
interface MeshBinding {
  mesh: Mesh;
  vertexCount: number;
  stride: number;
  offset: number;
  rest: Float32Array;
  joints: Float32Array | null;
  weights: Float32Array | null;
}
interface JointMarker {
  ref: JointRef;
  mesh: Mesh;
  geometry: any;
  material: Material;
  selectedMaterial: Material;
}
const JOINT_COLOR = '#37e6c3';
const JOINT_COLOR_SELECTED = '#ffb340';
const PICK_PIXEL_RADIUS = 18;
function identityMat(out: Float32Array, i: number): void {
  out[i * 16] = 1; out[i * 16 + 5] = 1; out[i * 16 + 10] = 1; out[i * 16 + 15] = 1;
}
function mat4Multiply(a: Float32Array | number[], b: Float32Array | number[], out: Float32Array, o: number): void {
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      out[o + col * 4 + row] =
        a[row * 4] * b[col * 4] +
        a[row * 4 + 1] * b[col * 4 + 1] +
        a[row * 4 + 2] * b[col * 4 + 2] +
        a[row * 4 + 3] * b[col * 4 + 3];
    }
  }
}
function buildJointSphereGeometry(radius: number): any {
  const rings = 5;
  const segments = 8;
  const lines: number[] = [];
  const position: number[] = [];
  const ringPoints: number[][] = [];
  for (let ring = 1; ring < rings; ring++) {
    const phi = (ring / rings) * Math.PI;
    const ringIdx: number[] = [];
    for (let seg = 0; seg < segments; seg++) {
      const theta = (seg / segments) * Math.PI * 2;
      position.push(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
      );
      ringIdx.push(position.length / 3 - 1);
    }
    ringPoints.push(ringIdx);
  }
  for (const ringIdx of ringPoints) {
    for (let s = 0; s < segments; s++) {
      lines.push(ringIdx[s], ringIdx[(s + 1) % segments]);
    }
  }
  const top = position.length / 3;
  position.push(0, radius, 0);
  const bottom = position.length / 3;
  position.push(0, -radius, 0);
  const first = ringPoints[0];
  const last = ringPoints[ringPoints.length - 1];
  for (let s = 0; s < segments; s++) {
    lines.push(top, first[s]);
    lines.push(last[s], bottom);
  }
  for (let r = 0; r < ringPoints.length - 1; r++) {
    for (let s = 0; s < segments; s++) {
      lines.push(ringPoints[r][s], ringPoints[r + 1][s]);
    }
  }
  return GeometryFactory.fromData(
    {
      attributes: { position: { size: 3, data: new Float32Array(position) } },
      indices: new Uint16Array(lines),
      drawMode: 'lines'
    },
    false
  );
}
export class RigManager {
  private readonly options: RigOptions;
  private _active = false;
  private _selected = -1;
  private bindings: SkinBinding[] = [];
  private joints: JointRef[] = [];
  private jointBindQuat: Quat[] = [];
  private jointEuler: Array<{ x: number; y: number; z: number }> = [];
  private markers: JointMarker[] = [];
  private dragIndex = -1;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragAngles = { x: 0, y: 0, z: 0 };
  private radius = 0.1;
  private scratchMat = new Mat4();
  private scratchQuat = new Quat();
  private scratchAxis = new Vec3();
  private scratchVec = new Vec3();
  private skinMats: Float32Array = new Float32Array(0);
  handlePointer = (event: { type: string; x: number; y: number; button?: number; raw?: unknown }): void => {
    if (!this._active) return;
    if ((event.raw as { deltaY?: number } | undefined)?.deltaY !== undefined) return;
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return;
      const hit = this.pickJoint(event.x, event.y);
      this.dragIndex = hit;
      if (hit >= 0) {
        this.select(hit);
        this.dragStartX = event.x;
        this.dragStartY = event.y;
        this.dragAngles = this.jointAngles(hit) ?? { x: 0, y: 0, z: 0 };
        this.options.notify(`选中关节 ${this.joints[hit].name}（拖动鼠标旋转，Shift 精细）`);
      }
    } else if (event.type === 'pointermove') {
      if (this.dragIndex < 0) return;
      const raw = event.raw as { shiftKey?: boolean } | undefined;
      const sensitivity = raw?.shiftKey ? 0.15 : 0.6;
      this.setJointAngles(this.dragIndex, {
        x: this.dragAngles.x - (event.y - this.dragStartY) * sensitivity,
        y: this.dragAngles.y + (event.x - this.dragStartX) * sensitivity,
        z: this.dragAngles.z
      });
    } else if (event.type === 'pointerup' || event.type === 'pointercancel') {
      if (this.dragIndex < 0) return;
      const a = this.jointAngles(this.dragIndex);
      if (a) this.options.notify(`关节 ${this.joints[this.dragIndex].name}：X ${a.x.toFixed(0)}° Y ${a.y.toFixed(0)}° Z ${a.z.toFixed(0)}°`);
      this.dragIndex = -1;
    }
  };
  constructor(options: RigOptions) {
    this.options = options;
    options.engine.onPointer.push(this.handlePointer);
  }
  get active(): boolean {
    return this._active;
  }
  get available(): boolean {
    return this.options.getSkeletons().some((skin) => skin.joints.length > 0 && skin.meshes.length > 0);
  }
  get selected(): number {
    return this._selected;
  }
  enter(): boolean {
    if (this._active) return true;
    const skeletons = this.options.getSkeletons().filter((skin) => skin.joints.length > 0 && skin.meshes.length > 0);
    if (!skeletons.length) {
      this.options.notify('当前模型没有骨骼蒙皮（需要带 skin 的 GLB），可先加载人物模型', true);
      return false;
    }
    if (this.bindings.length && this.bindings[0].skin !== skeletons[0]) {
      this.resetPose();
      this.clearMarkers();
      this.bindings = [];
    }
    const sceneRoot = this.options.sceneRoot;
    this.ensureUpdated();
    this.radius = this.estimateRadius(skeletons[0].modelRoot) || 1;
    this.bindAll(skeletons);
    this.buildMarkers();
    this.applyPose();
    this._active = true;
    this._selected = -1;
    if (this.options.controls) (this.options.controls as any).enabled = false;
    this.options.onActiveChanged?.(true);
    this.options.notify(`骨骼模式：${this.joints.length} 个关节，点击小球选中后旋转`);
    return true;
  }
  exit(): void {
    if (!this._active) return;
    this.resetPose();
    this._active = false;
    this.clearMarkers();
    if (this.options.controls) (this.options.controls as any).enabled = true;
    this.options.onActiveChanged?.(false);
    this.options.notify('已退出骨骼模式（姿态已复位）');
  }
  listJoints(): Array<{ index: number; name: string; depth: number; parent: number }> {
    return this.joints.map((j) => ({ index: j.index, name: j.name, depth: j.depth, parent: j.parent }));
  }
  select(index: number): void {
    if (index < 0 || index >= this.joints.length) return;
    this._selected = index;
    for (const marker of this.markers) {
      marker.mesh.material = marker.ref.index === index ? marker.selectedMaterial : marker.material;
    }
    this.options.notify(`选中关节 ${this.joints[index].name}`);
  }
  rotateJoint(index: number, axis: 'x' | 'y' | 'z', degrees: number): boolean {
    const cur = this.jointAngles(index);
    if (!cur) return false;
    cur[axis] = degrees;
    return this.setJointAngles(index, cur);
  }
  setJointAngles(index: number, angles: { x: number; y: number; z: number }): boolean {
    if (!this._active || index < 0 || index >= this.joints.length) return false;
    const joint = this.joints[index];
    const bindQuat = this.jointBindQuat[index];
    const euler = this.jointEuler[index];
    const deg = Math.PI / 180;
    euler.x = angles.x * deg;
    euler.y = angles.y * deg;
    euler.z = angles.z * deg;
    this.scratchQuat.setFromEuler(euler.x, euler.y, euler.z);
    joint.node.transform.rotation.set(bindQuat.x, bindQuat.y, bindQuat.z, bindQuat.w).multiply(this.scratchQuat);
    (joint.node.transform as any).markDirty?.();
    this.applyPose();
    this.options.onPoseChanged?.();
    return true;
  }
  jointAngles(index: number): { x: number; y: number; z: number } | null {
    const e = this.jointEuler[index];
    if (!e) return null;
    const deg = 180 / Math.PI;
    return { x: e.x * deg, y: e.y * deg, z: e.z * deg };
  }
  resetPose(): void {
    for (let i = 0; i < this.joints.length; i++) {
      const q = this.jointBindQuat[i];
      this.jointEuler[i].x = this.jointEuler[i].y = this.jointEuler[i].z = 0;
      this.joints[i].node.transform.rotation.set(q.x, q.y, q.z, q.w);
      (this.joints[i].node.transform as any).markDirty?.();
    }
    this.applyPose();
    this.options.onPoseChanged?.();
    this.options.notify('已复位全部关节');
  }
  state(): {
    available: boolean;
    active: boolean;
    selected: number;
    jointCount: number;
    skinCount: number;
    skinnedVertices: number;
    lastPoseMs: number;
  } {
    let skinnedVertices = 0;
    for (const b of this.bindings) {
      for (const mb of b.meshBindings) {
        if (mb.joints && mb.weights) skinnedVertices += mb.vertexCount;
      }
    }
    return {
      available: this.available,
      active: this._active,
      selected: this._selected,
      jointCount: this.joints.length,
      skinCount: this.bindings.length,
      skinnedVertices,
      lastPoseMs: this.lastPoseMs
    };
  }
  probeJoint(index: number): { ok: boolean; x: number; y: number; name: string } {
    const joint = this.joints[index];
    if (!joint) return { ok: false, x: 0, y: 0, name: '' };
    const cameraNode = this.options.engine.world.mainCameraNode;
    if (!cameraNode) return { ok: false, x: 0, y: 0, name: joint.name };
    const e = joint.node.worldMatrix.elements;
    this.scratchVec.set(e[12], e[13], e[14]);
    const vp = cameraNode.camera.viewProjectionMatrix.transformPoint(this.scratchVec);
    if (vp.z < 0 || vp.z > 1) return { ok: false, x: 0, y: 0, name: joint.name };
    const w = this.options.canvas.clientWidth;
    const h = this.options.canvas.clientHeight;
    return { ok: true, x: (vp.x * 0.5 + 0.5) * w, y: (-vp.y * 0.5 + 0.5) * h, name: joint.name };
  }
  private lastPoseMs = 0;
  private updateTree(node: Node, parentWorld: Mat4 | null): void {
    const updated = node.updateWorldMatrix(parentWorld);
    const childParent = updated ? node.worldMatrix : parentWorld;
    for (const child of node.children) this.updateTree(child, childParent);
  }
  private ensureUpdated(): void {
    const root = this.options.sceneRoot;
    root.traverse((node: Node) => (node.transform as any).markDirty?.());
    root.invalidateWorldMatrix();
    this.updateTree(root, null);
  }
  private estimateRadius(root: Node): number {
    let radius = 0;
    root.traverse((node: any) => {
      const mesh = node as Mesh;
      if (!mesh.geometry?.boundingBox) return;
      const bounds = mesh.geometry.boundingBox;
      const dx = bounds.max.x - bounds.min.x;
      const dy = bounds.max.y - bounds.min.y;
      const dz = bounds.max.z - bounds.min.z;
      radius = Math.max(radius, dx, dy, dz);
    });
    return radius * 0.5;
  }
  private bindAll(skeletons: LoadedSkin[]): void {
    for (const old of this.bindings) {
      for (const mb of old.meshBindings) {
        const dest = (mb.mesh.geometry as any).data.attributes.position.data as Float32Array;
        for (let i = 0; i < mb.vertexCount; i++) {
          const b0 = mb.offset + i * mb.stride;
          dest[b0] = mb.rest[i * 3];
          dest[b0 + 1] = mb.rest[i * 3 + 1];
          dest[b0 + 2] = mb.rest[i * 3 + 2];
        }
        mb.mesh.geometry.markDirty();
      }
    }
    this.bindings = [];
    this.joints = [];
    this.jointBindQuat = [];
    this.jointEuler = [];
    this.ensureUpdated();
    const bindScratch = new Float32Array(16);
    for (const skin of skeletons) {
      const bindWorld = new Float32Array(skin.joints.length * 16);
      skin.joints.forEach((node, i) => {
        bindScratch.set(node.worldMatrix.elements);
        bindWorld.set(bindScratch, i * 16);
        const index = this.joints.length;
        const parentNode = node.parent;
        const parentGlobal = parentNode ? this.joints.findIndex((j) => j.node === parentNode) : -1;
        this.joints.push({
          index,
          skinIndex: this.bindings.length,
          name: node.name || `Joint_${i}`,
          depth: 0,
          parent: parentGlobal,
          node
        });
        const q = Quat.identity();
        q.copy(node.transform.rotation);
        this.jointBindQuat.push(q);
        this.jointEuler.push({ x: 0, y: 0, z: 0 });
      });
      const ibm = new Float32Array(skin.joints.length * 16);
      const bindMat = new Mat4();
      for (let k = 0; k < skin.joints.length; k++) {
        bindMat.elements.set(bindWorld.subarray(k * 16, k * 16 + 16));
        bindMat.invert();
        ibm.set(bindMat.elements, k * 16);
      }
      const binding: SkinBinding = { skin, bindWorld, ibm, meshBindings: [] };
      for (const mesh of skin.meshes) {
        const binding2 = this.bindMesh(mesh);
        if (binding2) binding.meshBindings.push(binding2);
      }
      this.bindings.push(binding);
    }
    this.recomputeJointTree();
    this.skinMats = new Float32Array(this.joints.length * 16);
  }
  private bindMesh(mesh: Mesh): MeshBinding | null {
    const data = (mesh.geometry as any).data;
    const posAttr = data?.attributes?.position;
    const jointAttr = data?.attributes?.joints;
    const weightAttr = data?.attributes?.weights;
    if (!posAttr?.data) return null;
    const stride = posAttr.stride ? posAttr.stride / 4 : (posAttr.size || 3);
    const offset = posAttr.offset ? posAttr.offset / 4 : 0;
    const vertexCount = Math.floor((posAttr.data.length - offset) / stride);
    const rest = new Float32Array(vertexCount * 3);
    const positions = posAttr.data as Float32Array;
    for (let i = 0; i < vertexCount; i++) {
      const b = offset + i * stride;
      rest[i * 3] = positions[b];
      rest[i * 3 + 1] = positions[b + 1];
      rest[i * 3 + 2] = positions[b + 2];
    }
    let joints: Float32Array | null = null;
    let weights: Float32Array | null = null;
    if (jointAttr?.data && weightAttr?.data && jointAttr.data.length >= vertexCount * 4) {
      joints = jointAttr.data as Float32Array;
      weights = weightAttr.data as Float32Array;
    }
    return {
      mesh,
      vertexCount,
      stride,
      offset,
      rest,
      joints,
      weights
    };
  }
  private recomputeJointTree(): void {
    const nodeToGlobal = new Map<Node, number>();
    for (const j of this.joints) nodeToGlobal.set(j.node, j.index);
    for (const j of this.joints) {
      const parentNode = j.node.parent as Node | null;
      const p = parentNode ? nodeToGlobal.get(parentNode) : undefined;
      j.parent = p === undefined ? -1 : p;
      j.depth = p === undefined || p < 0 ? 0 : this.joints[p].depth + 1;
    }
  }
  private buildMarkers(): void {
    this.clearMarkers();
    const radius = Math.max(this.radius * 0.045, 0.01);
    for (const joint of this.joints) {
      const geometry = buildJointSphereGeometry(1);
      const material = new Material({
        name: 'JointMarker',
        type: 'overlay',
        baseColor: JOINT_COLOR,
        side: 'double',
        depthTest: false,
        depthWrite: false,
        opacity: 0.9
      });
      const selectedMaterial = new Material({
        name: 'JointMarkerSelected',
        type: 'overlay',
        baseColor: JOINT_COLOR_SELECTED,
        side: 'double',
        depthTest: false,
        depthWrite: false,
        opacity: 1
      });
      const mesh = new Mesh(geometry, material, `Joint_${joint.index}`);
      mesh.renderOrder = 130;
      joint.node.add(mesh);
      const scale = joint.node.transform.scale;
      const s = scale ? 1 / Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z), 1e-6) : 1;
      mesh.transform.setScale(radius * s, radius * s, radius * s);
      this.markers.push({ ref: joint, mesh, geometry, material, selectedMaterial });
    }
  }
  private clearMarkers(): void {
    for (const marker of this.markers) {
      marker.ref.node.remove(marker.mesh);
      marker.geometry.dispose?.();
    }
    this.markers = [];
  }
  applyPose(): void {
    if (!this.bindings.length) return;
    const t0 = performance.now();
    this.ensureUpdated();
    const tmp = new Float32Array(16);
    for (const binding of this.bindings) {
      const jointCount = binding.skin.joints.length;
      for (let k = 0; k < jointCount; k++) {
        const node = binding.skin.joints[k];
        tmp.set(node.worldMatrix.elements);
        const ibmMat = binding.ibm.subarray(k * 16, k * 16 + 16);
        const out = this.skinMats.subarray(k * 16, k * 16 + 16);
        mat4Multiply(tmp, ibmMat, out, 0);
      }
      for (const mb of binding.meshBindings) {
        this.applySkinToMesh(binding, mb);
      }
    }
    this.lastPoseMs = performance.now() - t0;
  }
  private localMatScratch: Float32Array = new Float32Array(0);
  private applySkinToMesh(binding: SkinBinding, mb: MeshBinding): void {
    if (!mb.joints || !mb.weights) return;
    const mesh = mb.mesh as unknown as { worldMatrix: Mat4; geometry: { markDirty(): void } };
    const meshWorld = mesh.worldMatrix.elements as unknown as number[];
    const meshWorldMat = new Mat4();
    meshWorldMat.copy(mesh.worldMatrix).invert();
    const meshWorldInv = meshWorldMat.elements as unknown as number[];
    const jointCount = binding.skin.joints.length;
    if (this.localMatScratch.length < jointCount * 16) {
      this.localMatScratch = new Float32Array(jointCount * 16);
    }
    const a = new Float32Array(16);
    const b = new Float32Array(16);
    for (let k = 0; k < jointCount; k++) {
      mat4Multiply(meshWorldInv, this.skinMats.subarray(k * 16, k * 16 + 16), a, 0);
      mat4Multiply(a, meshWorld, b, 0);
      this.localMatScratch.set(b, k * 16);
    }
    const position = mb.rest;
    const dest = (mb.mesh.geometry as any).data.attributes.position.data as Float32Array;
    const stride = mb.stride;
    const offset = mb.offset;
    const joints = mb.joints;
    const weights = mb.weights;
    for (let i = 0; i < mb.vertexCount; i++) {
      const b0 = offset + i * stride;
      const px = position[i * 3];
      const py = position[i * 3 + 1];
      const pz = position[i * 3 + 2];
      let ox = 0;
      let oy = 0;
      let oz = 0;
      const base = i * 4;
      for (let w = 0; w < 4; w++) {
        const weight = weights[base + w];
        if (weight <= 1e-4) continue;
        const j = joints[base + w] | 0;
        if (j < 0 || j >= jointCount) continue;
        const m = j * 16;
        ox += weight * (this.localMatScratch[m] * px + this.localMatScratch[m + 4] * py + this.localMatScratch[m + 8] * pz + this.localMatScratch[m + 12]);
        oy += weight * (this.localMatScratch[m + 1] * px + this.localMatScratch[m + 5] * py + this.localMatScratch[m + 9] * pz + this.localMatScratch[m + 13]);
        oz += weight * (this.localMatScratch[m + 2] * px + this.localMatScratch[m + 6] * py + this.localMatScratch[m + 10] * pz + this.localMatScratch[m + 14]);
      }
      dest[b0] = ox;
      dest[b0 + 1] = oy;
      dest[b0 + 2] = oz;
    }
    mb.mesh.geometry.markDirty();
  }
  private pickJoint(x: number, y: number): number {
    const cameraNode = this.options.engine.world.mainCameraNode;
    if (!cameraNode) return -1;
    const w = this.options.canvas.clientWidth;
    const h = this.options.canvas.clientHeight;
    let best = -1;
    let bestDist = PICK_PIXEL_RADIUS;
    for (const joint of this.joints) {
      const e = joint.node.worldMatrix.elements;
      this.scratchVec.set(e[12], e[13], e[14]);
      const vp = cameraNode.camera.viewProjectionMatrix.transformPoint(this.scratchVec);
      if (vp.z < 0 || vp.z > 1) continue;
      const jx = (vp.x * 0.5 + 0.5) * w;
      const jy = (-vp.y * 0.5 + 0.5) * h;
      const dist = Math.hypot(jx - x, jy - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = joint.index;
      }
    }
    return best;
  }
}
export function installRigTools(options: RigOptions): RigManager {
  return new RigManager(options);
}
export function bindRigPanel(doc: Document, rig: RigManager): void {
  const $ = <T extends HTMLElement>(id: string): T => doc.getElementById(id) as T;
  const toggle = $('rig-toggle');
  const stateLabel = $('rig-state');
  const jointList = $('rig-joints');
  const rotatePanel = $('rig-rotate');
  const angleInputs: Record<'x' | 'y' | 'z', HTMLInputElement> = {
    x: $('rig-angle-x') as HTMLInputElement,
    y: $('rig-angle-y') as HTMLInputElement,
    z: $('rig-angle-z') as HTMLInputElement
  };
  const outputs: Record<'x' | 'y' | 'z', HTMLElement> = {
    x: $('rig-angle-x-value'),
    y: $('rig-angle-y-value'),
    z: $('rig-angle-z-value')
  };
  const refreshToggle = (): void => {
    toggle.textContent = rig.active ? '退出骨骼模式' : '进入骨骼模式';
    const st = rig.state();
    stateLabel.textContent = rig.active
      ? `${st.jointCount} 个关节 · ${st.skinnedVertices.toLocaleString()} 蒙皮顶点`
      : st.available ? '' : '需加载带骨骼的人物 GLB';
  };
  const refreshJointList = (): void => {
    jointList.innerHTML = '';
    jointList.style.display = rig.active && rig.listJoints().length ? '' : 'none';
    for (const j of rig.listJoints()) {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-btn';
      btn.dataset.jointIndex = String(j.index);
      btn.style.marginLeft = `${Math.min(j.depth, 6) * 10}px`;
      btn.textContent = j.name;
      btn.addEventListener('click', () => {
        rig.select(j.index);
        refreshSelection();
      });
      jointList.appendChild(btn);
    }
    refreshSelection();
  };
  const syncSliders = (): void => {
    const selected = rig.selected;
    const a = selected >= 0 ? rig.jointAngles(selected) : null;
    for (const axis of ['x', 'y', 'z'] as const) {
      const v = Math.round(a?.[axis] ?? 0);
      angleInputs[axis].value = String(v);
      outputs[axis].textContent = `${v}°`;
    }
  };
  const refreshSelection = (): void => {
    const selected = rig.selected;
    for (const btn of Array.from(jointList.children) as HTMLButtonElement[]) {
      btn.classList.toggle('active', Number(btn.dataset.jointIndex) === selected);
    }
    rotatePanel.style.display = selected >= 0 ? '' : 'none';
    syncSliders();
  };
  toggle.addEventListener('click', () => {
    if (rig.active) rig.exit();
    else rig.enter();
    refreshToggle();
    refreshJointList();
  });
  const bindAxis = (axis: 'x' | 'y' | 'z'): void => {
    const input = angleInputs[axis];
    const output = outputs[axis];
    const sync = (): void => {
      const v = parseFloat(input.value);
      output.textContent = `${v.toFixed(0)}°`;
    };
    input.addEventListener('input', () => {
      sync();
      const selected = rig.selected;
      if (selected >= 0) rig.rotateJoint(selected, axis, parseFloat(input.value));
    });
    sync();
  };
  bindAxis('x');
  bindAxis('y');
  bindAxis('z');
  $('rig-reset').addEventListener('click', () => {
    rig.resetPose();
    for (const axis of ['x', 'y', 'z'] as const) {
      angleInputs[axis].value = '0';
      outputs[axis].textContent = '0°';
    }
  });
  (doc.defaultView as any)?.addEventListener('nova3d:rig', () => {
    refreshToggle();
    refreshJointList();
    refreshSelection();
  });
  (doc.defaultView as any)?.addEventListener('nova3d:rig-pose', syncSliders);
}
