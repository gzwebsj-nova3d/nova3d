import {
  Camera,
  CameraNode,
  Color,
  Geometry,
  GeometryFactory,
  Material,
  Mesh,
  OrbitControls,
  Vec3,
  createEngine,
  installXiaomoVmm,
  type Engine
} from '@nova3d/engine';
export type SketchMode = 'wall' | 'ribbon' | 'blocks';
export interface SketchSettings {
  mode: SketchMode;
  height: number;
  thickness: number;
  hue: number;
  autoRotate: boolean;
}
export interface SketchStats {
  strokes: number;
  vertices: number;
  triangles: number;
  drawing: boolean;
  groundPoint: { x: number; z: number } | null;
}
const GROUND_Y = 0;
const MAX_STROKE_POINTS = 600;
const MIN_POINT_DISTANCE = 0.12;
function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
function hslToColor(hue: number, saturation: number, lightness: number): Color {
  const h = ((hue % 360) + 360) % 360 / 360;
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const seg = h * 6;
  const x = chroma * (1 - Math.abs((seg % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (seg < 1) [r, g, b] = [chroma, x, 0];
  else if (seg < 2) [r, g, b] = [x, chroma, 0];
  else if (seg < 3) [r, g, b] = [0, chroma, x];
  else if (seg < 4) [r, g, b] = [0, x, chroma];
  else if (seg < 5) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];
  const m = l - chroma / 2;
  return new Color(r + m, g + m, b + m);
}
function sideVector(dir: Vec3, out: Vec3): Vec3 {
  return out.set(-dir.z, 0, dir.x);
}
interface GeoBuffers {
  positions: number[];
  normals: number[];
}
function pushTriangle(
  buffers: GeoBuffers,
  a: Vec3, b: Vec3, c: Vec3,
  normal: Vec3
): void {
  buffers.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < 3; i++) buffers.normals.push(normal.x, normal.y, normal.z);
}
function pushQuad(
  buffers: GeoBuffers,
  a: Vec3, b: Vec3, c: Vec3, d: Vec3,
  normal: Vec3
): void {
  pushTriangle(buffers, a, b, c, normal);
  pushTriangle(buffers, a, c, d, normal);
}
function geometryFromBuffers(buffers: GeoBuffers): Geometry {
  return new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array(buffers.positions) },
      normal: { size: 3, data: new Float32Array(buffers.normals) }
    },
    drawMode: 'triangles'
  });
}
function buildWallGeometry(points: Vec3[], height: number, thickness: number): Geometry {
  const buffers: GeoBuffers = { positions: [], normals: [] };
  if (points.length < 2) return geometryFromBuffers(buffers);
  const half = thickness / 2;
  const up = new Vec3(0, 1, 0);
  const dir = new Vec3();
  const side = new Vec3();
  const negSide = new Vec3();
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    dir.subVectors(p1, p0).scale(1 / Math.max(1e-6, Math.hypot(p1.x - p0.x, p1.z - p0.z)));
    dir.y = 0;
    dir.normalize();
    sideVector(dir, side);
    negSide.copy(side).scale(-1);
    const a0 = new Vec3(p0.x + side.x * half, GROUND_Y, p0.z + side.z * half);
    const b0 = new Vec3(p0.x + negSide.x * half, GROUND_Y, p0.z + negSide.z * half);
    const a1 = new Vec3(p1.x + side.x * half, GROUND_Y, p1.z + side.z * half);
    const b1 = new Vec3(p1.x + negSide.x * half, GROUND_Y, p1.z + negSide.z * half);
    const A0 = new Vec3(a0.x, GROUND_Y + height, a0.z);
    const B0 = new Vec3(b0.x, GROUND_Y + height, b0.z);
    const A1 = new Vec3(a1.x, GROUND_Y + height, a1.z);
    const B1 = new Vec3(b1.x, GROUND_Y + height, b1.z);
    pushQuad(buffers, a0, a1, A1, A0, side);            
    pushQuad(buffers, b1, b0, B0, B1, negSide);         
    pushQuad(buffers, A0, A1, B1, B0, up);              
  }
  return geometryFromBuffers(buffers);
}
function buildRibbonGeometry(points: Vec3[], thickness: number): Geometry {
  const buffers: GeoBuffers = { positions: [], normals: [] };
  if (points.length < 2) return geometryFromBuffers(buffers);
  const half = thickness / 2;
  const up = new Vec3(0, 1, 0);
  const dir = new Vec3();
  const side = new Vec3();
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    dir.subVectors(p1, p0);
    dir.y = 0;
    dir.normalize();
    sideVector(dir, side);
    const a0 = new Vec3(p0.x + side.x * half, GROUND_Y + 0.02, p0.z + side.z * half);
    const b0 = new Vec3(p0.x - side.x * half, GROUND_Y + 0.02, p0.z - side.z * half);
    const a1 = new Vec3(p1.x + side.x * half, GROUND_Y + 0.02, p1.z + side.z * half);
    const b1 = new Vec3(p1.x - side.x * half, GROUND_Y + 0.02, p1.z - side.z * half);
    pushQuad(buffers, a0, a1, b1, b0, up);
  }
  return geometryFromBuffers(buffers);
}
function buildBlocksGeometry(points: Vec3[], height: number, thickness: number): Geometry {
  const buffers: GeoBuffers = { positions: [], normals: [] };
  if (!points.length) return geometryFromBuffers(buffers);
  const up = new Vec3(0, 1, 0);
  const down = new Vec3(0, -1, 0);
  const spacing = Math.max(thickness, 0.5);
  let acc = 0;
  let last = points[0];
  const faces = [
    { n: new Vec3(0, 0, 1), a: [0, 1, 2, 3] },
    { n: new Vec3(0, 0, -1), a: [5, 4, 7, 6] },
    { n: new Vec3(1, 0, 0), a: [4, 0, 3, 7] },
    { n: new Vec3(-1, 0, 0), a: [1, 5, 6, 2] }
  ];
  for (const p of points) {
    acc += Math.hypot(p.x - last.x, p.z - last.z);
    last = p;
    if (acc < spacing) continue;
    acc = 0;
    const h = height * (0.7 + ((Math.sin(p.x * 3.7 + p.z * 2.3) + 1) / 2) * 0.6);
    const hw = thickness / 2;
    const y0 = GROUND_Y;
    const y1 = GROUND_Y + h;
    const c = [
      new Vec3(p.x - hw, y0, p.z + hw), new Vec3(p.x + hw, y0, p.z + hw),
      new Vec3(p.x + hw, y0, p.z - hw), new Vec3(p.x - hw, y0, p.z - hw),
      new Vec3(p.x - hw, y1, p.z + hw), new Vec3(p.x + hw, y1, p.z + hw),
      new Vec3(p.x + hw, y1, p.z - hw), new Vec3(p.x - hw, y1, p.z - hw)
    ];
    pushQuad(buffers, c[4], c[5], c[6], c[7], up);
    pushQuad(buffers, c[3], c[2], c[1], c[0], down);
    for (const f of faces) pushQuad(buffers, c[f.a[0]], c[f.a[1]], c[f.a[2]], c[f.a[3]], f.n);
  }
  return geometryFromBuffers(buffers);
}
function buildGeometry(mode: SketchMode, points: Vec3[], height: number, thickness: number): Geometry {
  if (mode === 'wall') return buildWallGeometry(points, height, thickness);
  if (mode === 'ribbon') return buildRibbonGeometry(points, thickness);
  return buildBlocksGeometry(points, height, thickness);
}
export interface Sketch3DHandle {
  settings: SketchSettings;
  stats(): SketchStats;
  mode(next: SketchMode): void;
  setHeight(v: number): void;
  setThickness(v: number): void;
  setHue(v: number): void;
  autoRotate(v: boolean): void;
  undo(): void;
  clear(): void;
  resetView(): void;
  loadDemo(): void;
  destroy(): void;
}
export interface Sketch3DOptions {
  canvasId: string;
  onStatus?: (message: string) => void;
}
export async function createSketch3D(options: Sketch3DOptions): Promise<Sketch3DHandle> {
  installXiaomoVmm();
  const engine = createEngine({
    canvasId: options.canvasId,
    antialias: true,
    maxPixelRatio: 2,
    frustumCulling: true
  });
  await engine.init();
  await buildScaffold(engine, options);
  return handle!;
}
let handle: Sketch3DHandle | null = null;
async function buildScaffold(engine: Engine, options: Sketch3DOptions): Promise<void> {
  const canvas = document.getElementById(options.canvasId) as HTMLCanvasElement;
  const cameraNode = engine.createDefaultScene({
    fov: 55,
    position: new Vec3(6.4, 6.2, 8.4),
    target: new Vec3(0, 0.6, 0)
  });
  const camera = cameraNode.camera;
  const controls = new OrbitControls(cameraNode, {
    target: new Vec3(0, 0.6, 0),
    distance: 11,
    polar: Math.PI / 3.1,
    minDistance: 3,
    maxDistance: 42,
    autoRotate: false,
    autoRotateSpeed: 0.35
  });
  const ground = new Mesh(
    GeometryFactory.plane(80, 80, 1, 1),
    new Material({ name: 'SketchGround', baseColor: '#11161e', metallic: 0.05, roughness: 0.95 }),
    'SketchGround'
  );
  ground.transform.position.set(0, -0.04, 0);
  engine.addMesh(ground);
  function gridGeometry(size: number, step: number): Geometry {
    const positions: number[] = [];
    for (let offset = -size; offset <= size + 1e-6; offset += step) {
      positions.push(-size, 0, offset, size, 0, offset);
      positions.push(offset, 0, -size, offset, 0, size);
    }
    const count = positions.length / 3;
    return new Geometry({
      attributes: {
        position: { size: 3, data: new Float32Array(positions) },
        normal: { size: 3, data: new Float32Array(count * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)) },
        uv: { size: 2, data: new Float32Array(count * 2) }
      },
      drawMode: 'lines'
    });
  }
  const minorGrid = new Mesh(
    gridGeometry(30, 1),
    new Material({
      name: 'GridMinor', baseColor: '#243044', emissive: '#131c2a', emissiveIntensity: 0.2,
      metallic: 0, roughness: 1, opacity: 0.5, alphaMode: 'blend', depthWrite: false
    }),
    'GridMinor'
  );
  minorGrid.renderOrder = 2;
  engine.addMesh(minorGrid);
  const majorGrid = new Mesh(
    gridGeometry(30, 5),
    new Material({
      name: 'GridMajor', baseColor: '#3d5570', emissive: '#1d3350', emissiveIntensity: 0.35,
      metallic: 0, roughness: 1, opacity: 0.75, alphaMode: 'blend', depthWrite: false
    }),
    'GridMajor'
  );
  majorGrid.renderOrder = 3;
  engine.addMesh(majorGrid);
  const settings: SketchSettings = {
    mode: 'wall', height: 1.4, thickness: 0.5, hue: 205, autoRotate: false
  };
  const strokes: Mesh[] = [];
  let previewMesh: Mesh | null = null;
  let drawing = false;
  let activePointerId: number | null = null;
  let currentPoints: Vec3[] = [];
  let drawingPointerDown = false;
  let lastGround: { x: number; z: number } | null = null;
  let orbitActive = false;
  let orbitLastX = 0;
  let orbitLastY = 0;
  let pinchDistance = 0;
  let disposed = false;
  function strokeColor(): Color {
    return hslToColor(settings.hue, 78, 62);
  }
  function strokeEmissive(): Color {
    return hslToColor(settings.hue, 90, 45);
  }
  function makeMaterial(name: string, opacity = 1): Material {
    return new Material({
      name,
      baseColor: strokeColor(),
      emissive: strokeEmissive(),
      emissiveIntensity: 0.55,
      metallic: 0.35,
      roughness: 0.35,
      opacity,
      alphaMode: opacity < 1 ? 'blend' : 'opaque',
      depthWrite: opacity >= 1,
      side: 'double'
    });
  }
  function updateStats(): void {
    let vertices = 0;
    let triangles = 0;
    for (const s of strokes) {
      vertices += s.geometry.vertexCount;
      triangles += s.geometry.vertexCount / 3;
    }
    if (previewMesh) {
      vertices += previewMesh.geometry.vertexCount;
      triangles += previewMesh.geometry.vertexCount / 3;
    }
    statsSnapshot = {
      strokes: strokes.length,
      vertices: Math.round(vertices),
      triangles: Math.round(triangles),
      drawing,
      groundPoint: lastGround
    };
  }
  let statsSnapshot: SketchStats = { strokes: 0, vertices: 0, triangles: 0, drawing: false, groundPoint: null };
  const rayOrigin = new Vec3();
  const rayDir = new Vec3();
  function screenToGround(clientX: number, clientY: number): Vec3 | null {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    cameraNode.updateWorldMatrix(cameraNode.parent ? cameraNode.parent.worldMatrix : null);
    camera.updateFromWorldMatrix(cameraNode.worldMatrix);
    camera.screenPointToRay(sx, sy, rect.width, rect.height, rayOrigin, rayDir);
    if (Math.abs(rayDir.y) < 1e-6) return null;
    const t = (GROUND_Y - rayOrigin.y) / rayDir.y;
    if (t < 0) return null;
    return new Vec3(
      rayOrigin.x + rayDir.x * t,
      GROUND_Y,
      rayOrigin.z + rayDir.z * t
    );
  }
  function rebuildPreview(): void {
    const geo = buildGeometry(settings.mode, currentPoints, settings.height, settings.thickness);
    if (!previewMesh) {
      previewMesh = new Mesh(geo, makeMaterial('SketchPreview', 0.92), 'SketchPreview');
      previewMesh.renderOrder = 5;
      engine.addMesh(previewMesh);
    } else {
      previewMesh.geometry = geo;
      previewMesh.setGeometry(geo);
    }
    updateStats();
  }
  function refreshCommittedColors(): void {
    for (const s of strokes) {
      const m = s.material;
      m.baseColor = strokeColor();
      m.emissive = strokeEmissive();
    }
  }
  function commitStroke(): void {
    if (currentPoints.length >= 2) {
      const geo = buildGeometry(settings.mode, currentPoints, settings.height, settings.thickness);
      const mesh = new Mesh(geo, makeMaterial(`SketchStroke_${strokes.length}`), `SketchStroke_${strokes.length}`);
      mesh.renderOrder = 4;
      engine.addMesh(mesh);
      strokes.push(mesh);
      options.onStatus?.(`已生成第 ${strokes.length} 笔 · ${(geo.vertexCount / 3) | 0} 面`);
    } else if (currentPoints.length === 1) {
      const p = currentPoints[0];
      const geo = GeometryFactory.box({ width: settings.thickness, height: settings.height, depth: settings.thickness });
      const mesh = new Mesh(geo, makeMaterial(`SketchStroke_${strokes.length}`), `SketchStroke_${strokes.length}`);
      mesh.transform.position.set(p.x, GROUND_Y + settings.height / 2, p.z);
      engine.addMesh(mesh);
      strokes.push(mesh);
    }
    if (previewMesh) {
      previewMesh.detach();
      previewMesh = null;
    }
    currentPoints = [];
    drawing = false;
    updateStats();
  }
  function appendPoint(p: Vec3): void {
    const last = currentPoints[currentPoints.length - 1];
    if (last && Math.hypot(p.x - last.x, p.z - last.z) < MIN_POINT_DISTANCE) return;
    if (currentPoints.length >= MAX_STROKE_POINTS) return;
    currentPoints.push(p);
    rebuildPreview();
  }
  function isDrawGesture(e: PointerEvent): boolean {
    return e.button === 0 || e.pointerType === 'touch' || e.pointerType === 'pen';
  }
  function onPointerDown(e: PointerEvent): void {
    if (disposed) return;
    const isTouch = e.pointerType === 'touch';
    if (e.pointerType === 'mouse' && e.button === 2) {
      orbitActive = true;
      orbitLastX = e.clientX;
      orbitLastY = e.clientY;
      canvas.setPointerCapture?.(e.pointerId);
      return;
    }
    if (!isDrawGesture(e)) return;
    if (drawing) return;                    
    if (isTouch) {
      if (activePointerId !== null && e.pointerId !== activePointerId) {
        if (drawing) commitStroke();
        pinchDistance = 0;
        return;
      }
      activePointerId = e.pointerId;
    }
    const p = screenToGround(e.clientX, e.clientY);
    if (!p) {
      options.onStatus?.('请在下方网格地面上开始勾勒');
      return;
    }
    drawing = true;
    drawingPointerDown = true;
    currentPoints = [p];
    lastGround = { x: p.x, z: p.z };
    canvas.setPointerCapture?.(e.pointerId);
    rebuildPreview();
    updateStats();
  }
  function onPointerMove(e: PointerEvent): void {
    if (disposed) return;
    if (orbitActive) {
      const dx = e.clientX - orbitLastX;
      const dy = e.clientY - orbitLastY;
      orbitLastX = e.clientX;
      orbitLastY = e.clientY;
      const nextAzimuth = controls.azimuth - dx * 0.006;
      const nextPolar = clamp(controls.polar - dy * 0.006, controls.minPolar, controls.maxPolar);
      controls.setOrientation(nextAzimuth, nextPolar);
      return;
    }
    if (drawingPointerDown && (activePointerId === null || e.pointerId === activePointerId)) {
      const p = screenToGround(e.clientX, e.clientY);
      if (p) {
        lastGround = { x: p.x, z: p.z };
        appendPoint(p);
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      const p = screenToGround(e.clientX, e.clientY);
      lastGround = p ? { x: p.x, z: p.z } : null;
    }
  }
  function onPointerUp(e: PointerEvent): void {
    if (disposed) return;
    if (orbitActive && e.pointerType === 'mouse' && e.button === 2) {
      orbitActive = false;
      return;
    }
    if (drawing && (activePointerId === null || e.pointerId === activePointerId)) {
      commitStroke();
      activePointerId = null;
      drawingPointerDown = false;
      pinchDistance = 0;
    }
  }
  function onWheel(e: WheelEvent): void {
    if (disposed) return;
    e.preventDefault();
    controls.onWheel(e.deltaY, e.deltaMode);
  }
  function onTouchStart(e: TouchEvent): void {
    if (disposed) return;
    if (e.touches.length === 2) {
      if (drawing) commitStroke();
      activePointerId = null;
      drawingPointerDown = false;
      pinchDistance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }
  function onTouchMove(e: TouchEvent): void {
    if (disposed) return;
    if (e.touches.length === 2 && pinchDistance > 0) {
      e.preventDefault();
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = pinchDistance / Math.max(1, dist);
      controls.setDistance(controls.distance * ratio);
      pinchDistance = dist;
    }
  }
  function onTouchEnd(e: TouchEvent): void {
    if (disposed) return;
    if (e.touches.length < 2) pinchDistance = 0;
  }
  function onContextMenu(e: Event): void {
    e.preventDefault();
  }
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd);
  canvas.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown);
  function onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape' && drawing) {
      if (previewMesh) { previewMesh.detach(); previewMesh = null; }
      currentPoints = [];
      drawing = false;
      drawingPointerDown = false;
      updateStats();
    }
  }
  let hudTimer = 0;
  engine.onUpdate((dt) => {
    if (disposed) return;
    controls.autoRotate = settings.autoRotate && !drawing;
    controls.update(dt);
    hudTimer += dt;
    if (hudTimer > 0.12) {
      hudTimer = 0;
      updateHud(engine, statsSnapshot);
    }
  });
  engine.start();
  options.onStatus?.('就绪 · 在地面滑动开始勾勒');
  handle = {
    settings,
    stats: () => ({ ...statsSnapshot }),
    mode(next) {
      settings.mode = next;
      refreshCommittedColors();
      options.onStatus?.(`模式：${{ wall: '墙带', ribbon: '缎带', blocks: '方块' }[next]}`);
    },
    setHeight(v) {
      settings.height = clamp(v, 0.2, 8);
      options.onStatus?.(`高度 ${settings.height.toFixed(1)}`);
    },
    setThickness(v) {
      settings.thickness = clamp(v, 0.15, 2);
      options.onStatus?.(`粗细 ${settings.thickness.toFixed(2)}`);
    },
    setHue(v) {
      settings.hue = clamp(v, 0, 360);
      refreshCommittedColors();
    },
    autoRotate(v) { settings.autoRotate = v; },
    undo() {
      const m = strokes.pop();
      if (m) { m.detach(); options.onStatus?.('已撤销上一笔'); }
      else options.onStatus?.('没有可撤销的笔画');
      updateStats();
    },
    clear() {
      for (const s of strokes) s.detach();
      strokes.length = 0;
      if (previewMesh) { previewMesh.detach(); previewMesh = null; }
      currentPoints = [];
      drawing = false;
      drawingPointerDown = false;
      updateStats();
      options.onStatus?.('场景已清空');
    },
    resetView() {
      controls.setViewFrame(new Vec3(0, 0.6, 0), Math.PI / 4, Math.PI / 3.1, 11);
      options.onStatus?.('视角已复位');
    },
    loadDemo() {
      for (const s of strokes) s.detach();
      strokes.length = 0;
      const demo: Vec3[][] = [
        Array.from({ length: 16 }, (_, i) => new Vec3(-4 + i * 0.5, 0, -2 + Math.sin(i * 0.4) * 0.5)),
        Array.from({ length: 14 }, (_, i) => new Vec3(-3 + Math.cos(i * 0.5) * 2, 0, 1 + i * 0.28)),
        Array.from({ length: 12 }, (_, i) => new Vec3(2 + i * 0.35, 0, 3 - i * 0.42))
      ];
      demo.forEach((pts, idx) => {
        const geo = buildGeometry(idx === 1 ? 'blocks' : 'wall', pts, settings.height + idx * 0.4, settings.thickness);
        const mesh = new Mesh(geo, makeMaterial(`SketchDemo_${idx}`), `SketchStroke_${idx}`);
        engine.addMesh(mesh);
        strokes.push(mesh);
      });
      updateStats();
      options.onStatus?.('已载入演示场景');
    },
    destroy() {
      disposed = true;
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      engine.dispose();
      handle = null;
    }
  };
}
function updateHud(engine: Engine, stats: SketchStats): void {
  const el = document.getElementById('sketch-hud');
  if (!el) return;
  const fps = engine.clock.fps.toFixed(0);
  const gp = stats.groundPoint;
  const coord = gp ? `· (${gp.x.toFixed(1)}, ${gp.z.toFixed(1)})` : '';
  el.textContent =
    `${fps} FPS · ${stats.strokes} 笔 · ${stats.triangles} 面${coord}` +
    (stats.drawing ? ' · ✎ 勾勒中' : '');
}
(window as unknown as { createSketch3D: typeof createSketch3D }).createSketch3D = createSketch3D;
