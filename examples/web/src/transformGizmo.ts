import {
  GeometryFactory,
  Material,
  Mesh,
  Node,
  Quat,
  Vec3,
  type Engine,
  type OrbitControls,
  type WebGLRenderer
} from '@nova3d/engine';
export interface GizmoOptions {
  engine: Engine;
  renderer: WebGLRenderer;
  canvas: HTMLCanvasElement;
  sceneRoot: Node;
  getActiveModelRoot: () => Node | null;
  getCameraNode: () => { camera: any; transform: any } | null;
  getControls: () => OrbitControls | null;
  notify?: (message: string, isError?: boolean) => void;
}
export interface GizmoStats {
  active: boolean;
  dragging: string | null;
  center: { x: number; y: number; z: number };
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  camera: {
    position: { x: number; y: number; z: number };
    target: { x: number; y: number; z: number };
    azimuth: number;
    polar: number;
    distance: number;
  };
  hasModel: boolean;
}
type Axis = 0 | 1 | 2;
const AXIS_COLOR = ['#FF4D4F', '#52C41A', '#4A8CFF'];
const AXIS_NAME = ['X', 'Y', 'Z'];
const HANDLE_RADIUS = 13;
function overlayMaterial(color: string, opacity: number): Material {
  return new Material({
    name: 'TransformGizmo',
    type: 'overlay',
    baseColor: color,
    side: 'double',
    depthTest: false,
    depthWrite: false,
    opacity,
    pointSize: 14
  });
}
function addLineMesh(parent: Node, name: string, points: number[], color: string, opacity = 1): Mesh {
  const geometry = GeometryFactory.fromData(
    {
      attributes: { position: { size: 3, data: new Float32Array(points) } },
      drawMode: 'lines'
    },
    false
  );
  const mesh = new Mesh(geometry, overlayMaterial(color, opacity), name);
  mesh.renderOrder = 130;
  parent.add(mesh);
  return mesh;
}
function addPointMesh(parent: Node, name: string, points: number[], color: string, opacity = 1, size = 14): Mesh {
  const geometry = GeometryFactory.fromData(
    {
      attributes: { position: { size: 3, data: new Float32Array(points) } },
      drawMode: 'points'
    },
    false
  );
  const material = overlayMaterial(color, opacity);
  material.pointSize = size;
  const mesh = new Mesh(geometry, material, name);
  mesh.renderOrder = 132;
  parent.add(mesh);
  return mesh;
}
function circlePoints(axis: Axis, segments = 64): number[] {
  const out: number[] = [];
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const put = (a: number): void => {
      const c = Math.cos(a), s = Math.sin(a);
      if (axis === 0) out.push(0, c, s);
      else if (axis === 1) out.push(c, 0, s);
      else out.push(c, s, 0);
    };
    put(a0); put(a1);
  }
  return out;
}
function spherePoints(radius = 0.2, segments = 28): number[] {
  const out: number[] = [];
  const put = (x: number, y: number, z: number): void => { out.push(x * radius, y * radius, z * radius); };
  for (let ring = 1; ring <= 3; ring++) {
    const phi = (ring / 4) * Math.PI;
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      put(Math.sin(phi) * Math.cos(a0), Math.cos(phi), Math.sin(phi) * Math.sin(a0));
      put(Math.sin(phi) * Math.cos(a1), Math.cos(phi), Math.sin(phi) * Math.sin(a1));
    }
  }
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    put(Math.cos(a0), Math.sin(a0), 0);
    put(Math.cos(a1), Math.sin(a1), 0);
  }
  return out;
}
function axisScreenDir(axis: Axis): [number, number, number] {
  if (axis === 0) return [1, 0, 0];
  if (axis === 1) return [0, 1, 0];
  return [0, 0, 1];
}
function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-8) return Math.hypot(px - ax, py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
export function installTransformGizmo(options: GizmoOptions): void {
  const { engine, canvas, sceneRoot } = options;
  const hud = document.getElementById('gizmo-hud');
  const hudInfo = document.getElementById('gizmo-hud-info');
  const resetButton = document.getElementById('gizmo-reset') as HTMLButtonElement | null;
  const root = new Node('TransformGizmo');
  sceneRoot.add(root);
  root.visible = false;
  addLineMesh(root, 'TransformGizmoSphere', spherePoints(), '#e8edf5', 0.95);
  addPointMesh(root, 'TransformGizmoCenter', [0, 0, 0], '#ffffff', 1, 16);
  const rings: Mesh[] = [];
  const axes: Mesh[] = [];
  const tips: Mesh[] = [];
  for (const a of [0, 1, 2] as Axis[]) {
    rings.push(addLineMesh(root, `TransformGizmoRing${AXIS_NAME[a]}`, circlePoints(a), AXIS_COLOR[a], 0.42));
    const d = axisScreenDir(a);
    axes.push(addLineMesh(root, `TransformGizmoAxis${AXIS_NAME[a]}`, [0, 0, 0, d[0] * 1.25, d[1] * 1.25, d[2] * 1.25], AXIS_COLOR[a], 0.95));
    tips.push(addPointMesh(root, `TransformGizmoTip${AXIS_NAME[a]}`, [d[0] * 1.25, d[1] * 1.25, d[2] * 1.25], AXIS_COLOR[a], 1, 18));
  }
  let active = false;
  let dragging: string | null = null;
  let dragAxis: Axis = 0;
  let startX = 0, startY = 0;
  let startPos = new Vec3();
  let startRot = new Quat();
  let startAngle = 0;
  let worldPerPixel = 0.01;
  let centerWorld = new Vec3();
  let radiusWorld = 1;
  const initialTransforms = new WeakMap<Node, { position: Vec3; rotation: Quat; scale: Vec3 }>();
  const startTarget = new Vec3();
  const startCamPos = new Vec3();
  let startAzimuth = 0;
  let startPolar = 0;
  let startDistance = 6;
  const initialCamera = { target: new Vec3(), azimuth: 0, polar: 0, distance: 6 };
  function captureCameraBaseline(): void {
    const controls = options.getControls();
    if (!controls) return;
    startTarget.copy(controls.target);
    startAzimuth = controls.azimuth;
    startPolar = controls.polar;
    startDistance = controls.distance;
    const camNode = options.getCameraNode();
    if (camNode?.transform?.position) startCamPos.copy(camNode.transform.position);
  }
  function syncCameraTranslation(delta: Vec3): void {
    const controls = options.getControls();
    if (!controls) return;
    const t = new Vec3(startTarget.x + delta.x, startTarget.y + delta.y, startTarget.z + delta.z);
    controls.setViewFrame(t, startAzimuth, startPolar, startDistance);
  }
  function syncCameraRotation(q: Quat, pivot: Vec3): void {
    const controls = options.getControls();
    if (!controls) return;
    const camRel = new Vec3(startCamPos.x - pivot.x, startCamPos.y - pivot.y, startCamPos.z - pivot.z).applyQuat(q);
    const tgtRel = new Vec3(startTarget.x - pivot.x, startTarget.y - pivot.y, startTarget.z - pivot.z).applyQuat(q);
    const camPos = new Vec3(pivot.x + camRel.x, pivot.y + camRel.y, pivot.z + camRel.z);
    const tgt = new Vec3(pivot.x + tgtRel.x, pivot.y + tgtRel.y, pivot.z + tgtRel.z);
    const ox = camPos.x - tgt.x, oy = camPos.y - tgt.y, oz = camPos.z - tgt.z;
    const d = Math.max(1e-5, Math.hypot(ox, oy, oz));
    const polar = Math.acos(Math.max(-1, Math.min(1, oy / d)));
    const azimuth = Math.atan2(ox, oz);
    controls.setViewFrame(tgt, azimuth, polar, d);
  }
  function modelRoot(): Node | null {
    return options.getActiveModelRoot();
  }
  function refreshBounds(): void {
    const rootNode = modelRoot();
    if (!rootNode) return;
    if (!initialTransforms.has(rootNode)) {
      initialTransforms.set(rootNode, {
        position: new Vec3(rootNode.transform.position.x, rootNode.transform.position.y, rootNode.transform.position.z),
        rotation: rootNode.transform.rotation.clone(),
        scale: new Vec3(rootNode.transform.scale.x, rootNode.transform.scale.y, rootNode.transform.scale.z)
      });
    }
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    rootNode.traverse((node: any) => {
      if (!node?.geometry?.boundingBox || node.visible === false) return;
      const box = node.geometry.boundingBox;
      node.updateWorldMatrix?.(node.parent ? node.parent.worldMatrix : null);
      const m = node.worldMatrix?.elements;
      if (!m) return;
      for (let i = 0; i < 8; i++) {
        const x = i & 1 ? box.max.x : box.min.x;
        const y = i & 2 ? box.max.y : box.min.y;
        const z = i & 4 ? box.max.z : box.min.z;
        const wx = m[0] * x + m[4] * y + m[8] * z + m[12];
        const wy = m[1] * x + m[5] * y + m[9] * z + m[13];
        const wz = m[2] * x + m[6] * y + m[10] * z + m[14];
        if (wx < minX) minX = wx;
        if (wx > maxX) maxX = wx;
        if (wy < minY) minY = wy;
        if (wy > maxY) maxY = wy;
        if (wz < minZ) minZ = wz;
        if (wz > maxZ) maxZ = wz;
      }
    });
    if (!Number.isFinite(minX)) return;
    centerWorld = new Vec3((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    radiusWorld = Math.max(0.5, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5);
  }
  function update(): void {
    const hasModel = !!modelRoot();
    root.visible = active && hasModel;
    if (!root.visible) return;
    refreshBounds();
    root.transform.position.copy(centerWorld);
    const cameraNode = options.getCameraNode();
    if (!cameraNode) return;
    const cam = cameraNode.camera;
    const dist = Math.hypot(
      cameraNode.transform.position.x - centerWorld.x,
      cameraNode.transform.position.y - centerWorld.y,
      cameraNode.transform.position.z - centerWorld.z
    );
    const scale = Math.max(0.2, dist * 0.115);
    root.transform.setScale(scale);
    const fovRad = ((cam?.fov ?? 45) * Math.PI) / 180;
    worldPerPixel = (2 * dist * Math.tan(fovRad / 2)) / Math.max(1, canvas.clientHeight || 1);
    worldPerPixel = Math.max(worldPerPixel, 1e-5);
  }
  engine.onUpdate(() => update());
  function project(p: Vec3): { x: number; y: number; depth: number } {
    const node = options.getCameraNode();
    const cam = node?.camera;
    const vp = cam?.viewProjectionMatrix?.elements as Float32Array | undefined;
    if (!vp) return { x: NaN, y: NaN, depth: Infinity };
    const x = p.x, y = p.y, z = p.z;
    const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (Math.abs(cw) < 1e-9) return { x: NaN, y: NaN, depth: Infinity };
    const inv = 1 / cw;
    const ndcX = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) * inv;
    const ndcY = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) * inv;
    const ndcZ = (vp[2] * x + vp[6] * y + vp[10] * z + vp[14]) * inv;
    return {
      x: (ndcX * 0.5 + 0.5) * (canvas.clientWidth || 1),
      y: (0.5 - ndcY * 0.5) * (canvas.clientHeight || 1),
      depth: ndcZ
    };
  }
  function ringScreenPoints(axis: Axis): Array<{ x: number; y: number }> {
    const out: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const c = Math.cos(a) * root.transform.scale.x;
      const s = Math.sin(a) * root.transform.scale.x;
      let p: Vec3;
      if (axis === 0) p = new Vec3(centerWorld.x, centerWorld.y + c, centerWorld.z + s);
      else if (axis === 1) p = new Vec3(centerWorld.x + c, centerWorld.y, centerWorld.z + s);
      else p = new Vec3(centerWorld.x + c, centerWorld.y + s, centerWorld.z);
      const q = project(p);
      if (Number.isFinite(q.x)) out.push({ x: q.x, y: q.y });
    }
    return out;
  }
  function pick(x: number, y: number): string | null {
    update();
    const c = project(centerWorld);
    if (!Number.isFinite(c.x)) return null;
    const cd = Math.hypot(x - c.x, y - c.y);
    if (cd < HANDLE_RADIUS) return 'center';
    let best: string | null = null;
    let bestD = 17;
    for (const a of [0, 1, 2] as Axis[]) {
      const d = axisScreenDir(a);
      const tip = project(new Vec3(
        centerWorld.x + d[0] * root.transform.scale.x * 1.25,
        centerWorld.y + d[1] * root.transform.scale.x * 1.25,
        centerWorld.z + d[2] * root.transform.scale.x * 1.25
      ));
      const dd = distanceToSegment(x, y, c.x, c.y, tip.x, tip.y);
      if (dd < bestD && cd > HANDLE_RADIUS * 0.8) {
        bestD = dd;
        best = `axis${AXIS_NAME[a]}`;
      }
    }
    if (best) return best;
    bestD = 9;
    for (const a of [0, 1, 2] as Axis[]) {
      const pts = ringScreenPoints(a);
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
        const dd = distanceToSegment(x, y, p0.x, p0.y, p1.x, p1.y);
        if (dd < bestD) { bestD = dd; best = `ring${AXIS_NAME[a]}`; }
      }
    }
    return best;
  }
  function cameraBasis(): { right: Vec3; up: Vec3 } {
    const node = options.getCameraNode();
    const m = node?.transform?.worldMatrix?.elements as Float32Array | undefined;
    if (!m) return { right: new Vec3(1, 0, 0), up: new Vec3(0, 1, 0) };
    return {
      right: new Vec3(m[0], m[1], m[2]).normalize(),
      up: new Vec3(m[4], m[5], m[6]).normalize()
    };
  }
  function markModelTransformed(model: Node): void {
    model.transform.markDirty();
    model.invalidateWorldMatrix();
  }
  function markModelChanged(): void {
    (window as any).__novaSelection?.invalidate?.();
    (window as any).__novaBrush?.invalidate?.();
    document.dispatchEvent(new CustomEvent('nova3d:model-transform', { detail: stats() }));
  }
  function onPointer(event: any): void {
    if (!active || event.raw?.deltaY !== undefined) return;
    if (event.type === 'pointerdown' && event.button !== 0) return;
    const x = event.x as number, y = event.y as number;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const model = modelRoot();
    if (!model) return;
    if (event.type === 'pointerdown') {
      const hit = pick(x, y);
      if (!hit) return;
      dragging = hit;
      startX = x; startY = y;
      startPos = new Vec3(model.transform.position.x, model.transform.position.y, model.transform.position.z);
      startRot = model.transform.rotation.clone();
      captureCameraBaseline();
      if (hit.startsWith('axis')) dragAxis = AXIS_NAME.indexOf(hit.slice(4)) as Axis;
      if (hit.startsWith('ring')) {
        dragAxis = AXIS_NAME.indexOf(hit.slice(4)) as Axis;
        startAngle = Math.atan2(y - project(centerWorld).y, x - project(centerWorld).x);
      }
      options.notify?.(`坐标球：拖动 ${hit}（Alt 精细、Shift 吸附）`);
      return;
    }
    if (!dragging) return;
    const dx = x - startX, dy = y - startY;
    if (event.raw?.shiftKey) {
    }
    const fine = event.raw?.altKey ? 0.2 : 1;
    if (dragging === 'center') {
      const { right, up } = cameraBasis();
      const sx = dx * worldPerPixel * fine;
      const sy = -dy * worldPerPixel * fine;
      model.transform.position.set(
        startPos.x + right.x * sx + up.x * sy,
        startPos.y + right.y * sx + up.y * sy,
        startPos.z + right.z * sx + up.z * sy
      );
      markModelTransformed(model);
      syncCameraTranslation(new Vec3(
        model.transform.position.x - startPos.x,
        model.transform.position.y - startPos.y,
        model.transform.position.z - startPos.z
      ));
    } else if (dragging.startsWith('axis')) {
      const d = axisScreenDir(dragAxis);
      const tip = project(new Vec3(
        centerWorld.x + d[0] * root.transform.scale.x,
        centerWorld.y + d[1] * root.transform.scale.x,
        centerWorld.z + d[2] * root.transform.scale.x
      ));
      const c = project(centerWorld);
      const vx = tip.x - c.x, vy = tip.y - c.y;
      const len = Math.hypot(vx, vy);
      if (len > 1e-3) {
        const move = ((dx * vx + dy * vy) / len / len) * root.transform.scale.x * fine;
        model.transform.position.set(
          startPos.x + d[0] * move,
          startPos.y + d[1] * move,
          startPos.z + d[2] * move
        );
        markModelTransformed(model);
        syncCameraTranslation(new Vec3(
          model.transform.position.x - startPos.x,
          model.transform.position.y - startPos.y,
          model.transform.position.z - startPos.z
        ));
      }
    } else if (dragging.startsWith('ring')) {
      const c = project(centerWorld);
      const angle = Math.atan2(y - c.y, x - c.x);
      let delta = angle - startAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const d = axisScreenDir(dragAxis);
      const q = new Quat().setFromAxisAngle(new Vec3(d[0], d[1], d[2]), delta * fine);
      model.transform.rotation.copy(startRot).premultiply(q);
      markModelTransformed(model);
      syncCameraRotation(q, startPos);
    }
    markModelChanged();
    updateHud();
    if (event.type === 'pointerup') {
      dragging = null;
      options.notify?.(`模型已变换：位置 (${model.transform.position.x.toFixed(2)}, ${model.transform.position.y.toFixed(2)}, ${model.transform.position.z.toFixed(2)})`);
    }
  }
  engine.onPointer.push(onPointer);
  function reset(): void {
    const model = modelRoot();
    if (!model) return;
    const init = initialTransforms.get(model);
    if (init) {
      model.transform.position.set(init.position.x, init.position.y, init.position.z);
      model.transform.rotation.copy(init.rotation);
      model.transform.scale.set(init.scale.x, init.scale.y, init.scale.z);
    } else {
      model.transform.rotation.copy(new Quat());
    }
    markModelTransformed(model);
    const controls = options.getControls();
    controls?.setViewFrame(initialCamera.target, initialCamera.azimuth, initialCamera.polar, initialCamera.distance);
    markModelChanged();
    updateHud();
    options.notify?.('模型坐标球与相机已复位');
  }
  function stats(): GizmoStats {
    const model = modelRoot();
    const pos = model?.transform.position;
    const controls = options.getControls();
    const camNode = options.getCameraNode();
    const target = controls?.target ?? camNode?.transform?.position;
    const cp = camNode?.transform?.position;
    return {
      active,
      dragging,
      center: { x: centerWorld.x, y: centerWorld.y, z: centerWorld.z },
      position: pos ? { x: pos.x, y: pos.y, z: pos.z } : { x: 0, y: 0, z: 0 },
      rotation: model ? (() => { const e = model.transform.getEuler(); return { x: e.x, y: e.y, z: e.z }; })() : { x: 0, y: 0, z: 0 },
      target: target ? { x: target.x, y: target.y, z: target.z } : { x: 0, y: 0, z: 0 },
      camera: {
        position: cp ? { x: cp.x, y: cp.y, z: cp.z } : { x: 0, y: 0, z: 0 },
        target: controls?.target ? { x: controls.target.x, y: controls.target.y, z: controls.target.z } : { x: 0, y: 0, z: 0 },
        azimuth: controls?.azimuth ?? 0,
        polar: controls?.polar ?? 0,
        distance: controls?.distance ?? 0
      },
      hasModel: !!model
    };
  }
  function updateHud(): void {
    if (!hud) return;
    hud.hidden = !active;
    if (!active || !hudInfo) return;
    const s = stats();
    hudInfo.textContent =
      `中心 ${s.center.x.toFixed(2)},${s.center.y.toFixed(2)},${s.center.z.toFixed(2)} · ` +
      `位置 ${s.position.x.toFixed(2)},${s.position.y.toFixed(2)},${s.position.z.toFixed(2)} · ` +
      `${dragging ? `拖动 ${dragging}` : '拖球平移 / 拖轴移动 / 拖环旋转'}`;
  }
  function setMode(next: boolean): void {
    active = next;
    dragging = null;
    const model = modelRoot();
    if (next && model) {
      refreshBounds();
      initialTransforms.set(model, {
        position: new Vec3(model.transform.position.x, model.transform.position.y, model.transform.position.z),
        rotation: model.transform.rotation.clone(),
        scale: new Vec3(model.transform.scale.x, model.transform.scale.y, model.transform.scale.z)
      });
      const controls = options.getControls();
      if (controls) {
        initialCamera.target.copy(controls.target);
        initialCamera.azimuth = controls.azimuth;
        initialCamera.polar = controls.polar;
        initialCamera.distance = controls.distance;
      }
    }
    root.visible = next && !!modelRoot();
    updateHud();
    if (next) options.notify?.('坐标球已启用：拖动球体平移模型，拖动轴/环移动或旋转');
  }
  resetButton?.addEventListener('click', (e) => { e.stopPropagation(); reset(); });
  document.addEventListener('nova3d:tool', (event: Event) => {
    const tool = (event as CustomEvent<{ tool: string }>).detail?.tool;
    setMode(tool === 'gizmo');
  });
  window.addEventListener('pointerup', () => { if (dragging) { dragging = null; updateHud(); } });
  Object.assign(window as unknown as Record<string, unknown>, {
    __novaGizmo: {
      get active() { return active; },
      setMode,
      stats,
      reset,
      invalidate: () => update(),
      drag: (mode: string, dx: number, dy: number) => {
        const model = modelRoot();
        if (!active || !model) return false;
        update();
        startPos = new Vec3(model.transform.position.x, model.transform.position.y, model.transform.position.z);
        startRot = model.transform.rotation.clone();
        captureCameraBaseline();
        const fine = 1;
        if (mode === 'center') {
          const { right, up } = cameraBasis();
          const sx = dx * worldPerPixel * fine;
          const sy = -dy * worldPerPixel * fine;
          model.transform.position.set(
            startPos.x + right.x * sx + up.x * sy,
            startPos.y + right.y * sx + up.y * sy,
            startPos.z + right.z * sx + up.z * sy
          );
          syncCameraTranslation(new Vec3(
            model.transform.position.x - startPos.x,
            model.transform.position.y - startPos.y,
            model.transform.position.z - startPos.z
          ));
        } else if (mode.startsWith('axis')) {
          const a = AXIS_NAME.indexOf(mode.slice(4)) as Axis;
          if (a < 0) return false;
          const d = axisScreenDir(a);
          const move = dx * worldPerPixel * fine;
          model.transform.position.set(
            startPos.x + d[0] * move,
            startPos.y + d[1] * move,
            startPos.z + d[2] * move
          );
          syncCameraTranslation(new Vec3(
            model.transform.position.x - startPos.x,
            model.transform.position.y - startPos.y,
            model.transform.position.z - startPos.z
          ));
        } else if (mode.startsWith('ring')) {
          const a = AXIS_NAME.indexOf(mode.slice(4)) as Axis;
          if (a < 0) return false;
          const d = axisScreenDir(a);
          const q = new Quat().setFromAxisAngle(new Vec3(d[0], d[1], d[2]), (dx * Math.PI / 180) * fine);
          model.transform.rotation.copy(startRot).premultiply(q);
          syncCameraRotation(q, startPos);
        } else {
          return false;
        }
        markModelTransformed(model);
        markModelChanged();
        updateHud();
        return true;
      },
      setPosition: (x: number, y: number, z: number) => {
        const model = modelRoot();
        if (!model) return false;
        startPos = new Vec3(model.transform.position.x, model.transform.position.y, model.transform.position.z);
        captureCameraBaseline();
        model.transform.position.set(x, y, z);
        markModelTransformed(model);
        syncCameraTranslation(new Vec3(x - startPos.x, y - startPos.y, z - startPos.z));
        markModelChanged();
        updateHud();
        return true;
      }
    }
  });
  updateHud();
}
