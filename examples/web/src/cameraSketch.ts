import {
  Camera,
  CameraNode,
  Color,
  Geometry,
  Material,
  Mesh,
  OrbitControls,
  Vec3,
  createEngine,
  installXiaomoVmm,
  type Engine
} from '@nova3d/engine';
export type CameraSketchMode = 'relief' | 'slab';
export interface CameraSketchSettings {
  mode: CameraSketchMode;
  width: number;
  depth: number;
  hue: number;
  opacity: number;
  edgeAssist: boolean;
}
export interface CameraSketchStats {
  strokes: number;
  triangles: number;
  drawing: boolean;
  cameraOn: boolean;
  frozen: boolean;
  facing: 'environment' | 'user';
  edgeFps: number;
}
export interface CameraSketchOptions {
  canvasId: string;
  videoId: string;
  stillId?: string;
  edgeCanvasId: string;
  onStatus?: (message: string) => void;
}
export interface CameraSketchHandle {
  settings: CameraSketchSettings;
  stats(): CameraSketchStats;
  startCamera(facing?: 'environment' | 'user'): Promise<boolean>;
  stopCamera(): void;
  switchCamera(): Promise<void>;
  freeze(): void;
  unfreeze(): void;
  loadDemoScene(): void;
  mode(next: CameraSketchMode): void;
  setWidth(v: number): void;
  setDepth(v: number): void;
  setHue(v: number): void;
  setOpacity(v: number): void;
  setEdgeAssist(on: boolean): void;
  undo(): void;
  clear(): void;
  resetView(): void;
  destroy(): void;
}
const MAX_POINTS = 480;
const MIN_DIST = 6;        
function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
function hslToColor(hue: number, s: number, l: number): Color {
  const h = ((hue % 360) + 360) % 360 / 360;
  const ss = s / 100, ll = l / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const seg = h * 6;
  const x = c * (1 - Math.abs(seg % 2 - 1));
  let r = 0, g = 0, b = 0;
  if (seg < 1) [r, g, b] = [c, x, 0];
  else if (seg < 2) [r, g, b] = [x, c, 0];
  else if (seg < 3) [r, g, b] = [0, c, x];
  else if (seg < 4) [r, g, b] = [0, x, c];
  else if (seg < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = ll - c / 2;
  return new Color(r + m, g + m, b + m);
}
interface GeoBuf { positions: number[]; normals: number[]; }
function tri(b: GeoBuf, a: Vec3, bb: Vec3, c: Vec3, n: Vec3): void {
  b.positions.push(a.x, a.y, a.z, bb.x, bb.y, bb.z, c.x, c.y, c.z);
  for (let i = 0; i < 3; i++) b.normals.push(n.x, n.y, n.z);
}
function quad(b: GeoBuf, a: Vec3, bb: Vec3, c: Vec3, d: Vec3, n: Vec3): void {
  tri(b, a, bb, c, n); tri(b, a, c, d, n);
}
function geoFrom(b: GeoBuf): Geometry {
  return new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array(b.positions) },
      normal: { size: 3, data: new Float32Array(b.normals) }
    },
    drawMode: 'triangles'
  });
}
function buildRelief(points: Vec3[], forward: Vec3, width: number, depth: number, slab: boolean): Geometry {
  const b: GeoBuf = { positions: [], normals: [] };
  const n = points.length;
  if (n < 2) return geoFrom(b);
  const half = width / 2;
  const back = forward.clone().scale(depth);
  const frontN = forward.clone().scale(-1);        
  const backN = forward.clone();
  const sides: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(n - 1, i + 1)];
    const tangent = new Vec3().subVectors(next, prev);
    if (tangent.length() < 1e-6) tangent.set(1, 0, 0);
    tangent.normalize();
    const s = new Vec3().crossVectors(forward, tangent);
    if (s.length() < 1e-6) s.set(1, 0, 0);
    s.normalize();
    sides.push(s);
  }
  const FL: Vec3[] = [], FR: Vec3[] = [], BL: Vec3[] = [], BR: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const p = points[i], s = sides[i];
    FL.push(new Vec3(p.x + s.x * half, p.y + s.y * half, p.z + s.z * half));
    FR.push(new Vec3(p.x - s.x * half, p.y - s.y * half, p.z - s.z * half));
    BL.push(new Vec3(FL[i].x + back.x, FL[i].y + back.y, FL[i].z + back.z));
    BR.push(new Vec3(FR[i].x + back.x, FR[i].y + back.y, FR[i].z + back.z));
  }
  for (let i = 0; i < n - 1; i++) {
    quad(b, FL[i], FL[i + 1], FR[i + 1], FR[i], frontN);                   
    quad(b, BR[i], BR[i + 1], BL[i + 1], BL[i], backN);             
    quad(b, FL[i], BL[i], BL[i + 1], FL[i + 1], sides[i]);          
    quad(b, FR[i + 1], BR[i + 1], BR[i], FR[i], sides[i].clone().scale(-1));      
  }
  tri(b, FL[0], FR[0], BR[0], frontN);
  tri(b, FL[0], BR[0], BL[0], frontN);
  const e = n - 1;
  tri(b, FL[e], BR[e], FR[e], frontN);
  tri(b, FL[e], BL[e], BR[e], frontN);
  if (slab && n >= 3) {
    const center = new Vec3();
    for (const p of points) center.add(p);
    center.scale(1 / n);
    center.addScaledVector(forward, -depth * 0.5);
    for (let i = 0; i < n; i++) {
      const a = points[i], bb = points[(i + 1) % n];
      const c0 = a.clone().addScaledVector(forward, -depth * 0.5);
      const c1 = bb.clone().addScaledVector(forward, -depth * 0.5);
      tri(b, center, c1, c0, frontN);
    }
  }
  return geoFrom(b);
}
let handle: CameraSketchHandle | null = null;
export async function createCameraSketch(options: CameraSketchOptions): Promise<CameraSketchHandle> {
  installXiaomoVmm();
  const engine = createEngine({
    canvasId: options.canvasId,
    antialias: true,
    alpha: true,
    maxPixelRatio: 2,
    frustumCulling: false
  });
  await engine.init();
  engine.world.clearColor = new Color(0, 0, 0, 0);
  await buildScene(engine, options);
  return handle!;
}
async function buildScene(engine: Engine, options: CameraSketchOptions): Promise<void> {
  const canvas = document.getElementById(options.canvasId) as HTMLCanvasElement;
  const video = document.getElementById(options.videoId) as HTMLVideoElement;
  const still = options.stillId ? document.getElementById(options.stillId) as HTMLImageElement | null : null;
  const edgeCanvas = document.getElementById(options.edgeCanvasId) as HTMLCanvasElement;
  const cameraNode = engine.createDefaultScene({ fov: 55, near: 0.1, far: 500 });
  const camera = cameraNode.camera;
  const controls = new OrbitControls(cameraNode, {
    target: new Vec3(0, 0, 0),
    distance: 8,
    polar: Math.PI / 2,
    minDistance: 3,
    maxDistance: 40
  });
  controls.setViewFrame(new Vec3(0, 0, 0), 0, Math.PI / 2, 8);
  const PLANE_DIST = 8;
  const settings: CameraSketchSettings = {
    mode: 'relief', width: 0.28, depth: 0.5, hue: 190, opacity: 0.85, edgeAssist: true
  };
  const strokes: Mesh[] = [];
  let preview: Mesh | null = null;
  let drawing = false;
  let drawingPointerId: number | null = null;
  let screenPoints: Array<{ x: number; y: number }> = [];
  let forward = new Vec3(0, 0, -1);
  let planeOrigin = new Vec3(0, 0, -PLANE_DIST);
  let pinchDist = 0;
  let disposed = false;
  let facing: 'environment' | 'user' = 'environment';
  let mediaStream: MediaStream | null = null;
  let frozen = false;
  let frozenFrame: HTMLCanvasElement | null = null;
  let snapTimer = 0;
  let edgeFps = 0;
  let edgeFrameCount = 0;
  let edgeFpsTimer = 0;
  const statsSnapshot: CameraSketchStats = {
    strokes: 0, triangles: 0, drawing: false, cameraOn: false, frozen: false, facing: 'environment', edgeFps: 0
  };
  function overlayColor(): Color { return hslToColor(settings.hue, 85, 60); }
  function makeMaterial(): Material {
    return new Material({
      name: 'CamSketch',
      baseColor: overlayColor(),
      emissive: overlayColor(),
      emissiveIntensity: 0.9,
      metallic: 0.1,
      roughness: 0.5,
      opacity: settings.opacity,
      alphaMode: settings.opacity < 1 ? 'blend' : 'opaque',
      depthWrite: false,
      side: 'double'
    });
  }
  function refreshColors(): void {
    for (const m of strokes) {
      m.material.baseColor = overlayColor();
      m.material.emissive = overlayColor();
      m.material.opacity = settings.opacity;
      m.material.alphaMode = settings.opacity < 1 ? 'blend' : 'opaque';
    }
  }
  function updateStats(): void {
    let tris = 0;
    for (const s of strokes) tris += s.geometry.vertexCount / 3;
    if (preview) tris += preview.geometry.vertexCount / 3;
    statsSnapshot.strokes = strokes.length;
    statsSnapshot.triangles = Math.round(tris);
    statsSnapshot.drawing = drawing;
    statsSnapshot.cameraOn = !!mediaStream?.active;
    statsSnapshot.frozen = frozen;
    statsSnapshot.facing = facing;
    statsSnapshot.edgeFps = edgeFps;
  }
  async function startCamera(facingMode: 'environment' | 'user' = 'environment'): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia) {
      options.onStatus?.('当前环境不支持相机，请用手机浏览器或 HTTPS 打开');
      return false;
    }
    try {
      stopCamera();
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      facing = facingMode;
      video.srcObject = mediaStream;
      await video.play();
      frozen = false;
      frozenFrame = null;
      if (still) { still.style.display = 'none'; still.removeAttribute('src'); }
      video.style.visibility = '';
      edgeCanvas.style.display = settings.edgeAssist ? '' : 'none';
      options.onStatus?.(facingMode === 'user' ? '前置相机已开启' : '后置相机已开启');
      updateStats();
      return true;
    } catch (err: any) {
      const msg = err?.name === 'NotAllowedError' ? '相机权限被拒绝，请在浏览器设置中允许' : '相机开启失败：' + (err?.message ?? err);
      options.onStatus?.(msg);
      return false;
    }
  }
  function stopCamera(): void {
    if (mediaStream) { mediaStream.getTracks().forEach(t => t.stop()); mediaStream = null; }
    try { video.pause(); video.srcObject = null; } catch {            }
    updateStats();
  }
  async function switchCamera(): Promise<void> {
    facing = facing === 'environment' ? 'user' : 'environment';
    await startCamera(facing);
  }
  function freeze(): void {
    if (!mediaStream?.active || frozen) return;
    const c = document.createElement('canvas');
    c.width = video.videoWidth || 640;
    c.height = video.videoHeight || 480;
    c.getContext('2d')!.drawImage(video, 0, 0, c.width, c.height);
    frozenFrame = c;
    frozen = true;
    const url = c.toDataURL('image/jpeg', 0.9);
    if (still) { still.src = url; still.style.display = 'block'; }
    video.style.visibility = 'hidden';
    options.onStatus?.('画面已定格，可精确勾勒');
    updateStats();
  }
  function unfreeze(): void {
    if (!frozen) return;
    frozen = false;
    frozenFrame = null;
    if (still) { still.style.display = 'none'; still.removeAttribute('src'); }
    video.style.visibility = '';
    options.onStatus?.('已恢复实时取景');
    updateStats();
  }
  function loadDemoScene(): void {
    const c = document.createElement('canvas');
    c.width = 1280; c.height = 720;
    const ctx = c.getContext('2d')!;
    const sky = ctx.createLinearGradient(0, 0, 0, 720);
    sky.addColorStop(0, '#8fb8d8'); sky.addColorStop(0.55, '#cfd9dd'); sky.addColorStop(1, '#b7b0a2');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#8794a0';
    ctx.beginPath(); ctx.moveTo(0, 360);
    for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, 300 + Math.sin(x * 0.006) * 45 + Math.cos(x * 0.013) * 20);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.fill();
    const buildings = [
      [80, 300, 180, 420, '#5b6672'], [280, 220, 150, 500, '#49545f'], [450, 340, 130, 380, '#6b7783'],
      [600, 180, 170, 540, '#3f4a55'], [790, 280, 200, 440, '#58646f'], [1010, 240, 190, 480, '#4c5863']
    ] as const;
    for (const [x, y, w, h, col] of buildings) {
      ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,236,170,0.5)';
      for (let wy = y + 22; wy < y + h - 20; wy += 40) {
        for (let wx = x + 16; wx < x + w - 16; wx += 34) {
          if ((wx + wy) % 3 < 2) ctx.fillRect(wx, wy, 18, 24);
        }
      }
    }
    ctx.fillStyle = '#6f6a5f'; ctx.fillRect(0, 690, 1280, 30);
    ctx.fillStyle = '#575247'; ctx.fillRect(0, 705, 1280, 15);
    frozenFrame = c;
    frozen = true;
    const url = c.toDataURL('image/jpeg', 0.92);
    if (still) { still.src = url; still.style.display = 'block'; }
    else { video.style.backgroundImage = `url(${url})`; video.style.backgroundSize = 'cover'; }
    video.style.visibility = 'hidden';
    options.onStatus?.('已载入示例街景（设备本地生成，无需联网）');
    updateStats();
  }
  const tmp = document.createElement('canvas');
  const tmpCtx = tmp.getContext('2d', { willReadFrequently: true })!;
  const ectx = edgeCanvas.getContext('2d')!;
  const EDGE_W = 280;
  function updateEdges(): void {
    if (!settings.edgeAssist || (!mediaStream?.active && !frozen)) { ectx.clearRect(0, 0, edgeCanvas.width, edgeCanvas.height); return; }
    let src: CanvasImageSource | null = null;
    let sw = 0, sh = 0;
    if (frozen && frozenFrame) { src = frozenFrame; sw = frozenFrame.width; sh = frozenFrame.height; }
    else if (video.readyState >= 2) { src = video; sw = video.videoWidth; sh = video.videoHeight; }
    if (!src || sw === 0) return;
    const w = EDGE_W;
    const h = Math.max(1, Math.round(w * sh / sw));
    if (tmp.width !== w || tmp.height !== h) { tmp.width = w; tmp.height = h; edgeCanvas.width = w; edgeCanvas.height = h; }
    tmpCtx.drawImage(src, 0, 0, w, h);
    const img = tmpCtx.getImageData(0, 0, w, h);
    const d = img.data;
    const gray = new Float32Array(w * h);
    for (let i = 0, p = 0; i < gray.length; i++, p += 4) gray[i] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
    const out = ectx.createImageData(w, h);
    const od = out.data;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const gx = -gray[i - w - 1] - 2 * gray[i - 1] - gray[i + w - 1] + gray[i - w + 1] + 2 * gray[i + 1] + gray[i + w + 1];
        const gy = -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] + gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
        const mag = Math.abs(gx) + Math.abs(gy);
        if (mag > 110) {
          const p = i * 4;
          const a = clamp((mag - 110) * 1.6, 0, 190);
          od[p] = 80; od[p + 1] = 220; od[p + 2] = 255; od[p + 3] = a;
        }
      }
    }
    ectx.putImageData(out, 0, 0);
    edgeFrameCount++;
  }
  const ro = new Vec3(), rd = new Vec3();
  function screenToPlane(clientX: number, clientY: number): Vec3 | null {
    const rect = canvas.getBoundingClientRect();
    cameraNode.updateWorldMatrix(cameraNode.parent ? cameraNode.parent.worldMatrix : null);
    camera.updateFromWorldMatrix(cameraNode.worldMatrix);
    camera.screenPointToRay(clientX - rect.left, clientY - rect.top, rect.width, rect.height, ro, rd);
    const cro = new Vec3(), crd = new Vec3();
    camera.screenPointToRay(rect.width / 2, rect.height / 2, rect.width, rect.height, cro, crd);
    forward.copy(crd).normalize();
    planeOrigin.copy(cro).addScaledVector(forward, PLANE_DIST);
    const denom = rd.dot(forward);
    if (Math.abs(denom) < 1e-6) return null;
    const t = new Vec3().subVectors(planeOrigin, ro).dot(forward) / denom;
    if (t <= 0) return null;
    return new Vec3(ro.x + rd.x * t, ro.y + rd.y * t, ro.z + rd.z * t);
  }
  function rebuildPreview(): void {
    if (screenPoints.length < 2) return;
    const pts3 = screenPoints.map(p => screenToPlane(p.x, p.y)).filter(Boolean) as Vec3[];
    if (pts3.length < 2) return;
    const slab = settings.mode === 'slab' && screenPoints.length >= 3;
    const geo = buildRelief(pts3, forward, settings.width, settings.depth, slab);
    if (!preview) {
      preview = new Mesh(geo, makeMaterial(), 'CamPreview');
      preview.renderOrder = 10;
      engine.addMesh(preview);
    } else {
      preview.setGeometry(geo);
      preview.setMaterial(makeMaterial());
    }
    updateStats();
  }
  function commit(): void {
    if (screenPoints.length >= 2) {
      const pts3 = screenPoints.map(p => screenToPlane(p.x, p.y)).filter(Boolean) as Vec3[];
      if (pts3.length >= 2) {
        const slab = settings.mode === 'slab' && screenPoints.length >= 3;
        const geo = buildRelief(pts3, forward, settings.width, settings.depth, slab);
        const mesh = new Mesh(geo, makeMaterial(), `CamStroke_${strokes.length}`);
        mesh.renderOrder = 9;
        engine.addMesh(mesh);
        strokes.push(mesh);
        options.onStatus?.(`已生成第 ${strokes.length} 个立体轮廓 · ${(geo.vertexCount / 3) | 0} 面`);
      }
    }
    if (preview) { preview.detach(); preview = null; }
    screenPoints = [];
    drawing = false;
    updateStats();
  }
  function onPointerDown(e: PointerEvent): void {
    if (disposed) return;
    if (e.pointerType === 'mouse' && e.button === 2) { pinchDist = -1; return; }
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (drawing) return;
    if (e.pointerType === 'touch') {
      if (drawingPointerId !== null && e.pointerId !== drawingPointerId) { if (drawing) commit(); return; }
      drawingPointerId = e.pointerId;
    }
    drawing = true;
    screenPoints = [{ x: e.clientX, y: e.clientY }];
    canvas.setPointerCapture?.(e.pointerId);
    updateStats();
  }
  function onPointerMove(e: PointerEvent): void {
    if (disposed) return;
    if (pinchDist === -1 && e.pointerType === 'mouse') {
      controls.setOrientation(controls.azimuth - e.movementX * 0.006, clamp(controls.polar - e.movementY * 0.006, controls.minPolar, controls.maxPolar));
      return;
    }
    if (!drawing || (drawingPointerId !== null && e.pointerId !== drawingPointerId)) return;
    const last = screenPoints[screenPoints.length - 1];
    if (Math.hypot(e.clientX - last.x, e.clientY - last.y) < MIN_DIST) return;
    if (screenPoints.length >= MAX_POINTS) return;
    screenPoints.push({ x: e.clientX, y: e.clientY });
    rebuildPreview();
  }
  function onPointerUp(e: PointerEvent): void {
    if (disposed) return;
    if (pinchDist === -1 && e.pointerType === 'mouse') { pinchDist = 0; return; }
    if (drawing && (drawingPointerId === null || e.pointerId === drawingPointerId)) {
      commit(); drawingPointerId = null;
    }
  }
  function onTouchStart(e: TouchEvent): void {
    if (e.touches.length === 2) { if (drawing) commit(); drawingPointerId = null; pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }
  }
  function onTouchMove(e: TouchEvent): void {
    if (e.touches.length === 2 && pinchDist > 0) {
      e.preventDefault();
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      controls.setDistance(controls.distance * pinchDist / Math.max(1, d));
      pinchDist = d;
    }
  }
  function onTouchEnd(e: TouchEvent): void { if (e.touches.length < 2) pinchDist = 0; }
  function onWheel(e: WheelEvent): void { e.preventDefault(); controls.onWheel(e.deltaY, e.deltaMode); }
  function onContext(e: Event): void { e.preventDefault(); }
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContext);
  let hudTimer = 0;
  const hudEl = document.getElementById('cam-hud');
  engine.onUpdate((dt) => {
    if (disposed) return;
    controls.update(dt);
    snapTimer += dt;
    if (snapTimer > 0.12) {
      snapTimer = 0;
      updateEdges();
      edgeFrameCount++;
    }
    edgeFpsTimer += dt;
    if (edgeFpsTimer >= 1) { edgeFps = edgeFrameCount; edgeFrameCount = 0; edgeFpsTimer = 0; }
    hudTimer += dt;
    if (hudTimer > 0.2) {
      hudTimer = 0;
      updateStats();
      if (hudEl) {
        const src = frozen ? (frozenFrame ? '定格' : '示例') : (mediaStream?.active ? '相机' : '未开启');
        hudEl.textContent = `${engine.clock.fps.toFixed(0)} FPS · ${statsSnapshot.strokes} 轮廓 · ${statsSnapshot.triangles} 面 · ${src}`;
      }
    }
  });
  engine.start();
  handle = {
    settings,
    stats: () => ({ ...statsSnapshot }),
    startCamera, stopCamera, switchCamera, freeze, unfreeze, loadDemoScene,
    mode(next) { settings.mode = next; options.onStatus?.(`模式：${next === 'slab' ? '轮廓厚板' : '立体浮雕'}`); },
    setWidth(v) { settings.width = clamp(v, 0.08, 1.2); },
    setDepth(v) { settings.depth = clamp(v, 0.1, 3); },
    setHue(v) { settings.hue = clamp(v, 0, 360); refreshColors(); },
    setOpacity(v) { settings.opacity = clamp(v, 0.15, 1); refreshColors(); },
    setEdgeAssist(on) {
      settings.edgeAssist = on;
      edgeCanvas.style.display = on ? '' : 'none';
      if (!on) ectx.clearRect(0, 0, edgeCanvas.width, edgeCanvas.height);
      options.onStatus?.(on ? '边缘辅助已开启' : '边缘辅助已关闭');
    },
    undo() {
      const m = strokes.pop();
      if (m) { m.detach(); options.onStatus?.('已撤销'); }
      updateStats();
    },
    clear() {
      for (const s of strokes) s.detach();
      strokes.length = 0;
      if (preview) { preview.detach(); preview = null; }
      screenPoints = []; drawing = false;
      updateStats(); options.onStatus?.('已清空勾勒');
    },
    resetView() {
      controls.setViewFrame(new Vec3(0, 0, 0), 0, Math.PI / 2, 8);
      options.onStatus?.('视角已复位');
    },
    destroy() {
      disposed = true;
      stopCamera();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContext);
      engine.dispose();
      handle = null;
    }
  };
}
(window as unknown as { createCameraSketch: typeof createCameraSketch }).createCameraSketch = createCameraSketch;
