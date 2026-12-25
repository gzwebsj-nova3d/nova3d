import {
  Color,
  Geometry,
  GeometryData,
  GeometryFactory,
  Mat4,
  Material,
  Mesh,
  Quat,
  Ray,
  Vec3,
  EditMesh,
  applyTransformToVertices,
  deleteFacesMesh,
  deleteVerticesMesh,
  extrudeFaces,
  recomputeNormals,
  rotateNormals,
  selectCoplanarFaces,
  subdivideFaces,
  weldVertices,
  type Engine,
  type Node,
  type WebGLRenderer
} from '@nova3d/engine';
export type MeshEditorSelectMode = 'vertex' | 'edge' | 'face' | 'object';
export interface MeshEditorPanelOptions {
  engine: Engine;
  renderer: WebGLRenderer;
  canvas: HTMLCanvasElement;
  sceneRoot: Node;
  getActiveModelRoot: () => Node | null;
  controls: { enabled: boolean };
  notify: (message: string, isError?: boolean) => void;
  onActiveChanged?: (active: boolean) => void;
}
interface EditTarget {
  editMesh: EditMesh;
  meshNode: Mesh;
  originalVertexCount: number;
}
interface UndoEntry {
  snapshot: EditMesh['snapshot'] extends never ? never : ReturnType<EditMesh['snapshot']>;
  label: string;
}
const SEL_COLOR = '#ff8c1a';
const SEL_WIRE_COLOR = '#ff5f1f';
const WIRE_COLOR = '#2c3038';
const HOVER_COLOR = '#2f9bff';
function overlayLineMaterial(color: string, opacity = 1): Material {
  return new Material({
    name: 'OverlayLine',
    type: 'overlay',
    baseColor: color,
    side: 'double',
    depthTest: false,
    depthWrite: false,
    opacity,
    pointSize: 6
  });
}
function overlayPointMaterial(color: string, pointSize = 10): Material {
  return new Material({
    name: 'OverlayPoint',
    type: 'overlay',
    baseColor: color,
    side: 'double',
    depthTest: false,
    depthWrite: false,
    opacity: 1,
    pointSize
  });
}
function overlayTriMaterial(color: string, opacity = 0.45): Material {
  return new Material({
    name: 'OverlayTri',
    type: 'overlay',
    baseColor: color,
    side: 'double',
    depthTest: false,
    depthWrite: false,
    opacity
  });
}
function writeEditToGeometry(editMesh: EditMesh, meshNode: Mesh, normals: Float32Array): void {
  const posAttr = meshNode.geometry.data.attributes.position;
  const normAttr = meshNode.geometry.data.attributes.normal;
  const uvAttr = meshNode.geometry.data.attributes.uv;
  const data: GeometryData = {
    attributes: {
      position: { size: 3, data: editMesh.positions.slice(0, editMesh.positions.length) },
      ...(normAttr ? { normal: { size: 3, data: normals } } : {}),
      ...(uvAttr
        ? {
            uv: {
              size: uvAttr.size,
              data: (() => {
                const src = uvAttr.data;
                const next = new Float32Array((editMesh.positions.length / 3) * uvAttr.size);
                const shared = Math.min(next.length, src.length);
                next.set(src.subarray(0, shared));
                return next;
              })()
            }
          }
        : {})
    },
    indices: editMesh.buildRenderIndices(),
    drawMode: 'triangles'
  };
  const next = new Geometry(data);
  meshNode.geometry = next;
}
function linesGeometryOf(editMesh: EditMesh, includeSelected: boolean, selected: Set<number>): Geometry {
  const pairs: number[] = [];
  const emitted = new Set<number>();
  const push = (u: number, v: number) => {
    const k = u < v ? u * 0x10000000 + v : v * 0x10000000 + u;
    if (emitted.has(k)) return;
    emitted.add(k);
    pairs.push(u, v);
  };
  for (const edge of editMesh.edges) {
    if (includeSelected) {
      const sel = edge.faces.some((fi) => selected.has(fi) && !editMesh.faces[fi]?.dead);
      if (!sel) continue;
    }
    push(edge.a, edge.b);
  }
  const positions = new Float32Array(pairs.length * 3);
  let k = 0;
  for (let i = 0; i < pairs.length; i++) {
    const p = editMesh.position(pairs[i]);
    positions[k++] = p.x;
    positions[k++] = p.y;
    positions[k++] = p.z;
  }
  return GeometryFactory.fromData(
    { attributes: { position: { size: 3, data: positions } }, drawMode: 'lines' },
    false
  );
}
function pointsGeometryOf(editMesh: EditMesh): Geometry {
  const positions = new Float32Array(editMesh.vertexCount * 3);
  positions.set(editMesh.positions.subarray(0, editMesh.positions.length));
  return GeometryFactory.fromData(
    { attributes: { position: { size: 3, data: positions } }, drawMode: 'points' },
    false
  );
}
function selectedTrisGeometryOf(editMesh: EditMesh, selected: Set<number>): Geometry {
  const verts: number[] = [];
  for (const fi of selected) {
    const f = editMesh.faces[fi];
    if (!f || f.dead) continue;
    verts.push(f.a, f.b, f.c);
  }
  const positions = new Float32Array(verts.length * 3);
  let k = 0;
  for (const v of verts) {
    const p = editMesh.position(v);
    positions[k++] = p.x;
    positions[k++] = p.y;
    positions[k++] = p.z;
  }
  return GeometryFactory.fromData(
    { attributes: { position: { size: 3, data: positions } }, drawMode: 'triangles' },
    false
  );
}
export class MeshEditor {
  private readonly engine: Engine;
  private readonly options: MeshEditorPanelOptions;
  private readonly ray = new Ray();
  private readonly invWorld = new Mat4();
  private target: EditTarget | null = null;
  private _active = false;
  private selectMode: MeshEditorSelectMode = 'face';
  readonly selectedFaces: Set<number> = new Set();
  readonly selectedEdges: Set<number> = new Set();
  readonly selectedVertices: Set<number> = new Set();
  readonly selectedObjects: Set<Mesh> = new Set();
  private overlays: Mesh[] = [];
  private undoStack: UndoEntry[] = [];
  private shiftDown = false;
  private ctrlDown = false;
  private metaDown = false;
  private grab = {
    active: false,
    lastX: 0,
    lastY: 0,
    startWorld: new Mat4(),
    startHit: new Vec3(),
    vertexIds: [] as number[]
  };
  private mergeHistory: Array<{ merged: Mesh; parts: Array<{ mesh: Mesh; matrix: Mat4; material: Material }> }> = [];
  private hoverFace = -1;
  private hoverEdge = -1;
  private hoverVertex = -1;
  private hoverX = -1;
  private hoverY = -1;
  private hoverHit = false;
  constructor(options: MeshEditorPanelOptions) {
    this.options = options;
    this.engine = options.engine;
  }
  get active(): boolean {
    return this._active;
  }
  get selectModeValue(): MeshEditorSelectMode {
    return this.selectMode;
  }
  get vertexCount(): number {
    return this.target?.editMesh.vertexCount ?? 0;
  }
  get triangleCount(): number {
    return this.target?.editMesh.triangleCount ?? 0;
  }
  get editTarget(): EditTarget | null {
    return this.target;
  }
  enter(): void {
    if (this._active) return;
    this.target = null;
    const root = this.options.getActiveModelRoot();
    if (!root) {
      this.options.notify('请先载入 GLB/GLTF 模型或生成场景后再进入编辑模式', true);
      return;
    }
    const visited: Mesh[] = [];
    root.traverse((node) => {
      if (node instanceof Mesh && node.visible !== false) visited.push(node);
    });
    const first = visited.find(
      (m) => m.geometry.data.drawMode !== 'lines' && m.geometry.data.drawMode !== 'points' &&
        (m.geometry.data.indices?.length ?? 0) >= 3 && !m.name.startsWith('ContactShadow')
    );
    if (!first) {
      this.options.notify('场景里没有可编辑的三角网格', true);
      return;
    }
    this.target = {
      editMesh: EditMesh.fromGeometry(first.geometry),
      meshNode: first,
      originalVertexCount: first.geometry.data.attributes.position!.data.length / 3
    };
    this._active = true;
    this.options.controls.enabled = false;
    this.clearSelection();
    this.clearHover();
    this.rebuildOverlays();
    this.options.onActiveChanged?.(true);
    this.options.notify('编辑模式已开启：点击面/边/点选择，选中后拖拽移动或使用算子');
  }
  exit(): void {
    if (!this._active) return;
    this.clearSelection();
    this._active = false;
    this.clearOverlays();
    this.clearHover();
    this.target = null;
    this.options.controls.enabled = true;
    this.options.onActiveChanged?.(false);
    this.options.notify('编辑模式已退出');
  }
  setSelectMode(mode: MeshEditorSelectMode): void {
    this.selectMode = mode;
    if (this._active) {
      this.clearHover();
      this.rebuildOverlays();
    }
  }
  clearSelection(): void {
    this.selectedFaces.clear();
    this.selectedEdges.clear();
    this.selectedVertices.clear();
  }
  handleKey = (type: string, code: string): void => {
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.shiftDown = type === 'down';
    }
    if (code === 'ControlLeft' || code === 'ControlRight') {
      this.ctrlDown = type === 'down';
    }
    if (code === 'MetaLeft' || code === 'MetaRight') {
      this.metaDown = type === 'down';
    }
    if (!this._active) return;
    if (type === 'down' && code === 'KeyZ' && (this.ctrlDown || this.metaDown)) {
      this.undo();
    }
  };
  handlePointer = (event: { type: string; x: number; y: number; raw?: unknown }): void => {
    if (!this._active || !this.target) return;
    if ((event.raw as { deltaY?: number } | undefined)?.deltaY !== undefined) return;            
    if (event.type === 'pointerdown') {
      this.onPointerDown(event.x, event.y);
      if (this.grab.active) {
        this.options.canvas.style.cursor = 'grabbing';
      }
    } else if (event.type === 'pointermove') {
      if (this.grab.active) {
        this.options.canvas.style.cursor = 'grabbing';
        this.onPointerDrag(event.x, event.y);
      } else {
        this.updateHover(event.x, event.y);
      }
    } else if (event.type === 'pointerup') {
      if (this.grab.active) {
        this.finishGrab();
        this.hoverX = -1;
        this.hoverY = -1;
      }
      this.updateHover(event.x, event.y);
    }
  };
  private updateRay(x: number, y: number): void {
    const cameraNode = this.engine.world.mainCameraNode;
    if (!cameraNode) throw new Error('没有主相机');
    cameraNode.camera.screenPointToRay(
      x,
      y,
      this.options.canvas.clientWidth,
      this.options.canvas.clientHeight,
      this.ray.origin,
      this.ray.direction
    );
  }
  private pickTriangle(): { faceId: number; point: Vec3 } | null {
    if (!this.target) return null;
    const meshNode = this.target.meshNode;
    this.invWorld.copy(meshNode.worldMatrix).invert();
    const localOrigin = this.invWorld.transformPoint(this.ray.origin);
    const localDir = this.invWorld.transformDirection(this.ray.direction).normalize();
    const localRay = new Ray(localOrigin, localDir);
    const editMesh = this.target.editMesh;
    let best: { faceId: number; point: Vec3; t: number } | null = null;
    const hit = { t: 0, u: 0, v: 0 };
    for (let fi = 0; fi < editMesh.faces.length; fi++) {
      const f = editMesh.faces[fi];
      if (f.dead) continue;
      const res = localRay.intersectTriangle(
        editMesh.position(f.a),
        editMesh.position(f.b),
        editMesh.position(f.c),
        { backfaceCulling: false, out: hit }
      );
      if (!res) continue;
      if (!best || res.t < best.t) {
        const point = localRay.at(res.t).clone();
        best = { faceId: fi, point, t: res.t };
      }
    }
    return best ? { faceId: best.faceId, point: best.point } : null;
  }
  private pickEdge(): { edgeId: number; point: Vec3 } | null {
    if (!this.target) return null;
    const meshNode = this.target.meshNode;
    this.invWorld.copy(meshNode.worldMatrix).invert();
    const localOrigin = this.invWorld.transformPoint(this.ray.origin);
    const localDir = this.invWorld.transformDirection(this.ray.direction).normalize();
    const localRay = new Ray(localOrigin, localDir);
    const editMesh = this.target.editMesh;
    const cameraNode = this.engine.world.mainCameraNode;
    if (!cameraNode) return null;
    let best: { edgeId: number; point: Vec3; dist: number } | null = null;
    const hit = { t: 0, u: 0, v: 0 };
    for (let fi = 0; fi < editMesh.faces.length; fi++) {
      const f = editMesh.faces[fi];
      if (f.dead) continue;
      const res = localRay.intersectTriangle(
        editMesh.position(f.a),
        editMesh.position(f.b),
        editMesh.position(f.c),
        { backfaceCulling: false, out: hit }
      );
      if (!res) continue;
      const point = localRay.at(res.t).clone();
      const edges: [number, number][] = [[f.a, f.b], [f.b, f.c], [f.c, f.a]];
      for (let e = 0; e < 3; e++) {
        const [u, v] = edges[e];
        const screenDist = this.distanceToEdgeOnScreen(point, u, v, cameraNode);
        if (best === null || screenDist < best.dist) {
          const edgeId = this.edgeIndexFor(u, v);
          if (edgeId < 0) continue;
          best = { edgeId, point, dist: screenDist };
        }
      }
    }
    return best && best.dist <= 8 ? { edgeId: best.edgeId, point: best.point } : null;
  }
  private distanceToEdgeOnScreen(worldPoint: Vec3, u: number, v: number, cameraNode: NonNullable<Engine['world']['mainCameraNode']>): number {
    const cam = cameraNode.camera;
    const w = this.options.canvas.clientWidth;
    const h = this.options.canvas.clientHeight;
    const project = (p: Vec3): { x: number; y: number; z: number } => {
      const vp = cam.viewProjectionMatrix.transformPoint(p);
      return {
        x: ((vp.x * 0.5 + 0.5) * w),
        y: ((-vp.y * 0.5 + 0.5) * h),
        z: vp.z
      };
    };
    const a = project(editMeshPos(this.target!, u));
    const b = project(editMeshPos(this.target!, v));
    const p = project(worldPoint);
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len = Math.hypot(abx, aby) || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / (len * len)));
    return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
  }
  private edgeIndexFor(u: number, v: number): number {
    const key = u < v ? u * 0x10000000 + v : v * 0x10000000 + u;
    const editMesh = this.target?.editMesh;
    if (!editMesh) return -1;
    for (let i = 0; i < editMesh.edges.length; i++) {
      const e = editMesh.edges[i];
      const k = e.a < e.b ? e.a * 0x10000000 + e.b : e.b * 0x10000000 + e.a;
      if (k === key) return i;
    }
    return -1;
  }
  private pickVertex(x: number, y: number): { vertexId: number; point: Vec3 } | null {
    if (!this.target) return null;
    const tri = this.pickTriangle();
    if (tri) {
      const editMesh = this.target.editMesh;
      const f = editMesh.faces[tri.faceId];
      const cameraNode = this.engine.world.mainCameraNode;
      const cam = cameraNode?.camera;
      const w = this.options.canvas.clientWidth;
      const h = this.options.canvas.clientHeight;
      let best: { vertexId: number; dist: number } | null = null;
      for (const v of [f.a, f.b, f.c]) {
        const p = editMesh.position(v);
        let screenDist = Infinity;
        if (cam) {
          const world = this.target.meshNode.worldMatrix.transformPoint(p);
          const vp = cam.viewProjectionMatrix.transformPoint(world);
          const sx = (vp.x * 0.5 + 0.5) * w;
          const sy = (-vp.y * 0.5 + 0.5) * h;
          screenDist = Math.hypot(sx - x, sy - y);
        }
        if (screenDist <= 16 && (best === null || screenDist < best.dist)) {
          best = { vertexId: v, dist: screenDist };
        }
      }
      if (best) return { vertexId: best.vertexId, point: editMesh.position(best.vertexId) };
    }
    const editMesh = this.target.editMesh;
    const meshNode = this.target.meshNode;
    const cameraNode = this.engine.world.mainCameraNode;
    if (!cameraNode) return null;
    const cam = cameraNode.camera;
    const w = this.options.canvas.clientWidth;
    const h = this.options.canvas.clientHeight;
    let fallback: { vertexId: number; dist: number } | null = null;
    for (let v = 0; v < editMesh.vertexCount; v++) {
      const world = meshNode.worldMatrix.transformPoint(editMesh.position(v));
      const vp = cam.viewProjectionMatrix.transformPoint(world);
      if (vp.z < 0 || vp.z > 1.05) continue;
      const sx = (vp.x * 0.5 + 0.5) * w;
      const sy = (-vp.y * 0.5 + 0.5) * h;
      const dist = Math.hypot(sx - x, sy - y);
      if (fallback === null || dist < fallback.dist) fallback = { vertexId: v, dist };
    }
    return fallback && fallback.dist <= 16
      ? { vertexId: fallback.vertexId, point: editMesh.position(fallback.vertexId) }
      : null;
  }
  private updateHover(x: number, y: number): void {
    if (!this.target) return;
    if (Math.hypot(x - this.hoverX, y - this.hoverY) < 4 && this.hoverX >= 0) return;
    this.hoverX = x;
    this.hoverY = y;
    this.updateRay(x, y);
    let hit = false;
    const mode = this.selectMode;
    if (mode === 'face') {
      const tri = this.pickTriangle();
      const group = tri ? this.coplanarGroupOf(tri.faceId) : null;
      const first = group ? group.values().next().value ?? -1 : -1;
      hit = tri !== null;
      const changed = first !== this.hoverFace;
      this.hoverFace = first;
      this.hoverEdge = -1;
      this.hoverVertex = -1;
      if (changed) this.rebuildOverlays();
    } else if (mode === 'edge') {
      const edge = this.pickEdge();
      hit = edge !== null;
      const id = edge?.edgeId ?? -1;
      const changed = id !== this.hoverEdge;
      this.hoverEdge = id;
      this.hoverFace = -1;
      this.hoverVertex = -1;
      if (changed) this.rebuildOverlays();
    } else if (mode === 'vertex') {
      const vert = this.pickVertex(x, y);
      hit = vert !== null;
      const id = vert?.vertexId ?? -1;
      const changed = id !== this.hoverVertex;
      this.hoverVertex = id;
      this.hoverFace = -1;
      this.hoverEdge = -1;
      if (changed) this.rebuildOverlays();
    } else {
      hit = this.findObjectMeshAt(x, y) !== null;
      this.hoverFace = -1;
      this.hoverEdge = -1;
      this.hoverVertex = -1;
    }
    this.options.canvas.style.cursor = hit ? 'pointer' : 'default';
    this.hoverHit = hit;
  }
  private clearHover(): void {
    this.hoverFace = -1;
    this.hoverEdge = -1;
    this.hoverVertex = -1;
    this.hoverHit = false;
    this.hoverX = -1;
    this.hoverY = -1;
    this.options.canvas.style.cursor = 'default';
  }
  private onPointerDown(x: number, y: number): void {
    this.updateRay(x, y);
    if (this.selectMode === 'object') {
      this.pickObjectAt(x, y);
      return;
    }
    if (this.selectMode === 'face') {
      const hit = this.pickTriangle();
      if (!hit) {
        if (!this.shift()) this.clearSelection();
        return;
      }
      const group = new Set<number>(this.coplanarGroupOf(hit.faceId));
      if (this.shift()) {
        for (const fi of group) this.selectedFaces.add(fi);
      } else {
        this.selectedFaces.clear();
        for (const fi of group) this.selectedFaces.add(fi);
      }
      this.beginGrabFromFace(hit.point, group);
      this.rebuildOverlays();
      return;
    }
    if (this.selectMode === 'edge') {
      const hit = this.pickEdge();
      if (!hit) {
        if (!this.shift()) this.clearSelection();
        return;
      }
      if (this.shift()) this.selectedEdges.add(hit.edgeId);
      else {
        this.selectedEdges.clear();
        this.selectedEdges.add(hit.edgeId);
      }
      this.beginGrabFromVertices([this.target!.editMesh.edges[hit.edgeId].a, this.target!.editMesh.edges[hit.edgeId].b], hit.point);
      this.rebuildOverlays();
      return;
    }
    const hit = this.pickVertex(x, y);
    if (!hit) {
      if (!this.shift()) this.clearSelection();
      return;
    }
    if (this.shift()) this.selectedVertices.add(hit.vertexId);
    else {
      this.selectedVertices.clear();
      this.selectedVertices.add(hit.vertexId);
    }
    this.beginGrabFromVertices([hit.vertexId], hit.point);
    this.rebuildOverlays();
  }
  private shift(): boolean {
    return this.shiftDown;
  }
  private findObjectMeshAt(x: number, y: number): Mesh | null {
    this.updateRay(x, y);
    const root = this.options.getActiveModelRoot();
    if (!root) return null;
    const meshes: Mesh[] = [];
    root.traverse((node) => {
      if (node instanceof Mesh) meshes.push(node);
    });
    let best: { mesh: Mesh; dist: number } | null = null;
    const hit = { t: 0, u: 0, v: 0 };
    for (const mesh of meshes) {
      const geometry = mesh.geometry;
      const attr = geometry.data.attributes.position;
      const indices = geometry.data.indices;
      if (!attr || !indices || indices.length < 3) continue;
      const inv = new Mat4().copy(mesh.worldMatrix).invert();
      const localRay = new Ray(
        inv.transformPoint(this.ray.origin),
        inv.transformDirection(this.ray.direction).normalize()
      );
      let closest = Infinity;
      for (let i = 0; i < indices.length; i += 3) {
        const res = localRay.intersectTriangle(
          vecFromAttr(attr, indices[i]),
          vecFromAttr(attr, indices[i + 1]),
          vecFromAttr(attr, indices[i + 2]),
          { backfaceCulling: false, out: hit }
        );
        if (res && res.t < closest) closest = res.t;
      }
      if (closest === Infinity) continue;
      if (!best || closest < best.dist) best = { mesh, dist: closest };
    }
    return best?.mesh ?? null;
  }
  private pickObjectAt(x: number, y: number): void {
    const mesh = this.findObjectMeshAt(x, y);
    if (!mesh) {
      if (!this.shift()) {
        this.selectedObjects.clear();
        this.rebuildOverlays();
      }
      return;
    }
    if (this.shift()) {
      if (this.selectedObjects.has(mesh)) this.selectedObjects.delete(mesh);
      else this.selectedObjects.add(mesh);
    } else {
      this.selectedObjects.clear();
      this.selectedObjects.add(mesh);
    }
    this.rebuildOverlays();
  }
  duplicateSelected(): void {
    if (!this.selectedObjects.size) {
      this.options.notify('请先在「对象」模式选中一个对象', true);
      return;
    }
    const copies: Mesh[] = [];
    for (const mesh of this.selectedObjects) {
      const attr = mesh.geometry.data.attributes.position;
      const indices = mesh.geometry.data.indices;
      if (!attr || !indices) continue;
      const positions = new Float32Array(attr.data.length);
      positions.set(attr.data as Float32Array);
      const outIndices = new Uint32Array(indices.length);
      outIndices.set(indices);
      const copy = new Mesh(
        GeometryFactory.fromData(
          { attributes: { position: { size: 3, data: positions } }, indices: outIndices, drawMode: 'triangles' },
          true
        ),
        mesh.material.clone(),
        `${mesh.name}-Copy-${Date.now().toString(36)}`
      );
      copy.transform.setPosition(
        mesh.transform.position.x + 1.5,
        mesh.transform.position.y,
        mesh.transform.position.z
      );
      (mesh.parent ?? this.options.sceneRoot).add(copy);
      copies.push(copy);
    }
    if (!copies.length) return;
    this.rebuildOverlays();
    this.options.notify(`已复制 ${copies.length} 个对象（+X 偏移 1.5）`);
  }
  mergeSelected(): void {
    if (this.selectedObjects.size < 2) {
      this.options.notify('请先在「对象」模式选中至少 2 个对象（Shift 多选）', true);
      return;
    }
    const parts = [...this.selectedObjects].map((mesh) => ({
      mesh,
      matrix: mesh.worldMatrix.clone(),
      material: mesh.material
    }));
    const root = parts[0].mesh.parent;
    if (!root) return;
    let vertexTotal = 0;
    let indexTotal = 0;
    for (const p of parts) {
      vertexTotal += p.mesh.geometry.data.attributes.position!.data.length / 3;
      indexTotal += p.mesh.geometry.data.indices!.length;
    }
    const positions = new Float32Array(vertexTotal * 3);
    const indices = new Uint32Array(indexTotal);
    let vOff = 0;
    let iOff = 0;
    for (const p of parts) {
      const attr = p.mesh.geometry.data.attributes.position!;
      const srcIndices = p.mesh.geometry.data.indices!;
      const count = attr.data.length / 3;
      for (let v = 0; v < count; v++) {
        const world = p.matrix.transformPoint(vecFromAttr(attr, v));
        positions[(vOff + v) * 3] = world.x;
        positions[(vOff + v) * 3 + 1] = world.y;
        positions[(vOff + v) * 3 + 2] = world.z;
      }
      for (let i = 0; i < srcIndices.length; i++) {
        indices[iOff + i] = srcIndices[i] + vOff;
      }
      vOff += count;
      iOff += srcIndices.length;
    }
    const merged = new Mesh(
      GeometryFactory.fromData(
        { attributes: { position: { size: 3, data: positions } }, indices, drawMode: 'triangles' },
        true
      ),
      parts[0].material.clone(),
      `Merged-${Date.now().toString(36)}`
    );
    merged.transform.setPosition(0, 0, 0);
    root.add(merged);
    for (const p of parts) {
      p.mesh.parent?.remove(p.mesh);
    }
    this.mergeHistory.push({ merged, parts });
    this.selectedObjects.clear();
    this.selectedObjects.add(merged);
    this.rebuildOverlays();
    this.options.notify(`已组合 ${parts.length} 个对象为 1 个`);
  }
  unmergeLast(): void {
    const entry = this.mergeHistory.pop();
    if (!entry) {
      this.options.notify('没有可取消的组合', true);
      return;
    }
    const root = entry.merged.parent;
    if (root) root.remove(entry.merged);
    for (const p of entry.parts) {
      root?.add(p.mesh);
    }
    this.selectedObjects.clear();
    for (const p of entry.parts) this.selectedObjects.add(p.mesh);
    this.rebuildOverlays();
    this.options.notify(`已取消组合：恢复 ${entry.parts.length} 个对象`);
  }
  private coplanarGroupOf(faceId: number): number[] {
    const editMesh = this.target?.editMesh;
    if (!editMesh) return [];
    return selectCoplanarFaces(editMesh, faceId);
  }
  private beginGrabFromFace(startLocalPoint: Vec3, faceGroup: Set<number>): void {
    if (!this.target) return;
    const editMesh = this.target.editMesh;
    const verts = new Set<number>();
    for (const fi of faceGroup) {
      const f = editMesh.faces[fi];
      if (!f || f.dead) continue;
      verts.add(f.a);
      verts.add(f.b);
      verts.add(f.c);
    }
    for (const v of verts) this.selectedVertices.add(v);
    this.beginGrabFromVertices([...verts], startLocalPoint);
  }
  private beginGrabFromVertices(vertexIds: number[], startLocalPoint: Vec3): void {
    if (!this.target) return;
    this.pushUndo('移动顶点');
    const worldPoint = this.target.meshNode.worldMatrix.transformPoint(startLocalPoint).clone();
    this.grab = {
      active: true,
      lastX: 0,
      lastY: 0,
      startWorld: this.target.meshNode.worldMatrix.clone(),
      startHit: worldPoint,
      vertexIds
    };
    this.options.controls.enabled = false;
  }
  private onPointerDrag(x: number, y: number): void {
    if (!this.grab.active || !this.target) return;
    if (this.grab.lastX === 0 && this.grab.lastY === 0) {
      this.grab.lastX = x;
      this.grab.lastY = y;
      this.updateRay(x, y);
      return;
    }
    this.grab.lastX = x;
    this.grab.lastY = y;
    this.updateRay(x, y);
    const planePoint = this.grab.startHit.clone();
    const cameraNode = this.engine.world.mainCameraNode;
    if (!cameraNode) return;
    const cam = cameraNode.camera;
    const invView = cam.viewMatrix.clone().invert();
    const normal = new Vec3(-invView.elements[8], -invView.elements[9], -invView.elements[10]).normalize();
    const denom = this.ray.direction.dot(normal);
    if (Math.abs(denom) < 1e-6) return;
    const t = planePoint.clone().sub(this.ray.origin).dot(normal) / denom;
    const worldNow = this.ray.at(t);
    const startWorldInv = this.grab.startWorld.clone().invert();
    const startLocal = startWorldInv.transformPoint(this.grab.startHit);
    const nowLocal = startWorldInv.transformPoint(worldNow);
    const delta = nowLocal.clone().sub(startLocal);
    const moveMatrix = new Mat4().compose(
      delta,
      new Quat(),
      new Vec3(1, 1, 1)
    );
    applyTransformToVertices(this.target.editMesh, this.grab.vertexIds, moveMatrix);
    this.syncTargetGeometry();
    this.rebuildOverlays();
  }
  private finishGrab(): void {
    this.grab.active = false;
    this.grab.vertexIds = [];
    if (this._active) this.options.controls.enabled = false;
    else this.options.controls.enabled = true;
  }
  extrudeFaces(): void {
    if (!this.target || !this.selectedFaces.size) return;
    this.pushUndo('挤出面');
    const result = extrudeFaces(this.target.editMesh, new Set(this.selectedFaces));
    this.clearSelection();
    if (result) {
      for (const fi of result.sideFaceIds) this.selectedFaces.add(fi);
      for (const c of result.clonedVertices) this.selectedVertices.add(c);
    }
    this.syncTargetGeometry();
    this.rebuildOverlays();
    this.options.notify('已挤出选中面：现在可以直接拖拽拉出外壳');
  }
  subdivideFaces(): void {
    if (!this.target || !this.selectedFaces.size) return;
    this.pushUndo('细分面');
    subdivideFaces(this.target.editMesh, new Set(this.selectedFaces));
    this.clearSelection();
    this.syncTargetGeometry();
    this.rebuildOverlays();
    this.options.notify('已细分选中面');
  }
  deleteFaces(): void {
    if (!this.target || !this.selectedFaces.size) return;
    this.pushUndo('删除面');
    deleteFacesMesh(this.target.editMesh, new Set(this.selectedFaces));
    this.clearSelection();
    this.syncTargetGeometry();
    this.rebuildOverlays();
    this.options.notify('已删除选中面');
  }
  deleteVertices(): void {
    if (!this.target || !this.selectedVertices.size) return;
    this.pushUndo('删除顶点');
    const removed = deleteVerticesMesh(this.target.editMesh, new Set(this.selectedVertices));
    this.clearSelection();
    this.syncTargetGeometry();
    this.rebuildOverlays();
    this.options.notify(`已删除选中顶点：移除 ${removed} 个三角面`);
  }
  seedNormals(): void {
    if (!this.target) return;
    const normals = recomputeNormals(this.target.editMesh);
    const ids = this.selectedVertices.size
      ? [...this.selectedVertices]
      : [...Array(this.target.editMesh.vertexCount).keys()];
    for (const v of ids) {
      if (this.target.editMesh.customNormals.has(v)) continue;
      this.target.editMesh.customNormals.set(
        v,
        new Vec3(normals[v * 3], normals[v * 3 + 1], normals[v * 3 + 2])
      );
    }
  }
  rotateNormals(angle: number): void {
    if (!this.target) return;
    this.seedNormals();
    const cameraNode = this.engine.world.mainCameraNode;
    if (!cameraNode) return;
    const invView = cameraNode.camera.viewMatrix.clone().invert();
    const viewAxis = new Vec3(-invView.elements[8], -invView.elements[9], -invView.elements[10]).normalize();
    const ids = this.selectedVertices.size
      ? [...this.selectedVertices]
      : [...Array(this.target.editMesh.vertexCount).keys()];
    rotateNormals(this.target.editMesh, ids, viewAxis, angle);
    this.pushUndo('旋转法线');
    this.syncTargetGeometry();
  }
  resetNormals(): void {
    if (!this.target) return;
    this.pushUndo('重置法线');
    this.target.editMesh.customNormals.clear();
    this.syncTargetGeometry();
    this.options.notify('已重置法线为自动计算');
  }
  weld(eps = 1e-5): void {
    if (!this.target) return;
    this.pushUndo('焊接顶点');
    const merged = weldVertices(this.target.editMesh, eps, undefined);
    this.clearSelection();
    this.syncTargetGeometry();
    this.rebuildOverlays();
    this.options.notify(`焊接完成：合并 ${merged} 个顶点`);
  }
  undo(): void {
    if (!this.target || !this.undoStack.length) return;
    const entry = this.undoStack.pop()!;
    this.target.editMesh.restore(entry.snapshot);
    this.clearSelection();
    this.syncTargetGeometry();
    this.rebuildOverlays();
    this.options.notify(`已撤销：${entry.label}`);
  }
  private pushUndo(label: string): void {
    if (!this.target) return;
    this.undoStack.push({ snapshot: this.target.editMesh.snapshot(), label });
    if (this.undoStack.length > 32) this.undoStack.shift();
  }
  private syncTargetGeometry(): void {
    if (!this.target) return;
    const normals = recomputeNormals(this.target.editMesh);
    writeEditToGeometry(this.target.editMesh, this.target.meshNode, normals);
  }
  private clearOverlays(): void {
    for (const mesh of this.overlays) {
      mesh.parent?.remove(mesh);
    }
    this.overlays = [];
  }
  private rebuildOverlays(): void {
    this.clearOverlays();
    if (!this.target || !this._active) return;
    const editMesh = this.target.editMesh;
    const renderer = this.options.renderer;
    const parent = this.target.meshNode;
    {
      const geo = linesGeometryOf(editMesh, false, new Set());
      const mesh = new Mesh(geo, overlayLineMaterial(WIRE_COLOR, 0.6), 'EditorWireframe');
      mesh.renderOrder = 100;
      parent.add(mesh);
      this.overlays.push(mesh);
    }
    if (this.selectedFaces.size) {
      const geo = selectedTrisGeometryOf(editMesh, this.selectedFaces);
      const mesh = new Mesh(geo, overlayTriMaterial(SEL_COLOR, 0.45), 'EditorSelectedFaces');
      mesh.renderOrder = 101;
      parent.add(mesh);
      this.overlays.push(mesh);
      const edgeGeo = linesGeometryOf(editMesh, true, this.selectedFaces);
      const edgeMesh = new Mesh(edgeGeo, overlayLineMaterial(SEL_WIRE_COLOR, 1), 'EditorSelectedEdges');
      edgeMesh.renderOrder = 102;
      parent.add(edgeMesh);
      this.overlays.push(edgeMesh);
    }
    {
      const geo = pointsGeometryOf(editMesh);
      const selected = this.selectedVertices.size
        ? this.selectedVertices
        : new Set<number>();
      const mesh = new Mesh(geo, overlayPointMaterial(WIRE_COLOR, 6), 'EditorVertices');
      mesh.renderOrder = 103;
      parent.add(mesh);
      this.overlays.push(mesh);
      if (selected.size) {
        const verts = new Float32Array(selected.size * 3);
        let k = 0;
        for (const v of selected) {
          const p = editMesh.position(v);
          verts[k++] = p.x;
          verts[k++] = p.y;
          verts[k++] = p.z;
        }
        const selGeo = GeometryFactory.fromData(
          { attributes: { position: { size: 3, data: verts } }, drawMode: 'points' },
          false
        );
        const selMesh = new Mesh(selGeo, overlayPointMaterial(SEL_COLOR, 12), 'EditorSelectedVertices');
        selMesh.renderOrder = 104;
        parent.add(selMesh);
        this.overlays.push(selMesh);
      }
    }
    if (this.hoverFace >= 0) {
      const group = new Set<number>(this.coplanarGroupOf(this.hoverFace));
      const geo = selectedTrisGeometryOf(editMesh, group);
      const mesh = new Mesh(geo, overlayTriMaterial(HOVER_COLOR, 0.28), 'EditorHoverFaces');
      mesh.renderOrder = 99;
      parent.add(mesh);
      this.overlays.push(mesh);
    }
    if (this.hoverEdge >= 0) {
      const e = editMesh.edges[this.hoverEdge];
      if (e) {
        const p1 = editMesh.position(e.a);
        const p2 = editMesh.position(e.b);
        const geo = GeometryFactory.fromData(
          { attributes: { position: { size: 3, data: new Float32Array([p1.x, p1.y, p1.z, p2.x, p2.y, p2.z]) } }, drawMode: 'lines' },
          false
        );
        const mesh = new Mesh(geo, overlayLineMaterial(HOVER_COLOR, 1), 'EditorHoverEdge');
        mesh.renderOrder = 99;
        parent.add(mesh);
        this.overlays.push(mesh);
      }
    }
    if (this.hoverVertex >= 0) {
      const p = editMesh.position(this.hoverVertex);
      const geo = GeometryFactory.fromData(
        { attributes: { position: { size: 3, data: new Float32Array([p.x, p.y, p.z]) } }, drawMode: 'points' },
        false
      );
      const mesh = new Mesh(geo, overlayPointMaterial(HOVER_COLOR, 13), 'EditorHoverVertex');
      mesh.renderOrder = 99;
      parent.add(mesh);
      this.overlays.push(mesh);
    }
    void renderer;
  }
}
function editMeshPos(target: EditTarget, v: number): Vec3 {
  return target.editMesh.position(v);
}
function vecFromAttr(attr: { data: ArrayLike<number> }, v: number): Vec3 {
  return new Vec3(attr.data[v * 3], attr.data[v * 3 + 1], attr.data[v * 3 + 2]);
}
export function setupMeshEditorPanel(options: MeshEditorPanelOptions): MeshEditor {
  const editor = new MeshEditor(options);
  options.engine.onPointer.push(editor.handlePointer);
  options.engine.onKey.push(editor.handleKey);
  return editor;
}
