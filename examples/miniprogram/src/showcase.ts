import {
  Color,
  Geometry,
  GeometryFactory,
  Light,
  LightNode,
  Material,
  Mesh,
  OrbitControls,
  Vec3,
  createEngine,
  installXiaomoVmm
} from '@nova3d/engine';
import type { Engine } from '@nova3d/engine';
export type SceneKey = 'planet' | 'sculpture' | 'matrix';
export const SCENES: { key: SceneKey; name: string; desc: string }[] = [
  { key: 'planet', name: '黑色星球', desc: 'xray 边缘光 · 线描轨道 · 星尘' },
  { key: 'sculpture', name: '几何雕塑', desc: '线框二十面体 · 双环 · 轨道体' },
  { key: 'matrix', name: '立方体矩阵', desc: '共享几何材质 · 批量渲染' }
];
let engine: Engine | null = null;
let controls: OrbitControls | null = null;
let current: SceneKey = 'planet';
let sceneMeshes: Mesh[] = [];
let animator: ((dt: number, t: number) => void) | null = null;
let t = 0;
let disposed = false;
const INK = '#eef3f6';
const BG = '#141618';
function wireSegments(segs: number[]): Geometry {
  return new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array(segs) },
      normal: { size: 3, data: new Float32Array(segs.length).map((_, i) => (i % 3 === 1 ? 1 : 0)) },
      uv: { size: 2, data: new Float32Array((segs.length / 3) * 2) }
    },
    drawMode: 'lines'
  });
}
function wireRing(r: number, seg = 64): number[] {
  const s: number[] = [];
  for (let j = 0; j < seg; j++) {
    const a = j / seg * Math.PI * 2, b = (j + 1) / seg * Math.PI * 2;
    s.push(r * Math.cos(a), 0, r * Math.sin(a), r * Math.cos(b), 0, r * Math.sin(b));
  }
  return s;
}
function wireCube(size: number): number[] {
  const h = size / 2;
  const v = [[-h,-h,-h],[h,-h,-h],[h,h,-h],[-h,h,-h],[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]];
  const e = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  const s: number[] = [];
  for (const [a, b] of e) s.push(...v[a], ...v[b]);
  return s;
}
function wireStar(outer: number, inner: number): number[] {
  const pts: number[][] = [];
  for (let k = 0; k < 4; k++) {
    const a1 = k / 4 * Math.PI * 2 - Math.PI / 2;
    pts.push([Math.cos(a1) * outer, Math.sin(a1) * outer, 0]);
    pts.push([Math.cos(a1 + Math.PI / 4) * inner, Math.sin(a1 + Math.PI / 4) * inner, 0]);
  }
  const s: number[] = [];
  for (let k = 0; k < pts.length; k++) s.push(...pts[k], ...pts[(k + 1) % pts.length]);
  return s;
}
function lineMat(opacity: number, color = INK): Material {
  return new Material({
    type: 'unlit', baseColor: Color.fromString(color), opacity,
    alphaMode: 'blend', depthWrite: false, lit: false
  });
}
function meshToWire(geo: Geometry): Geometry {
  const pos = geo.data.attributes.position!.data as Float32Array;
  const idx = geo.data.indices;
  const segs: number[] = [];
  const push = (a: number, b: number) => {
    segs.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]);
    segs.push(pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
  };
  if (idx) {
    for (let i = 0; i < idx.length; i += 3) {
      push(idx[i], idx[i + 1]); push(idx[i + 1], idx[i + 2]); push(idx[i + 2], idx[i]);
    }
  }
  return wireSegments(segs);
}
function add(mesh: Mesh): Mesh {
  engine!.addMesh(mesh);
  sceneMeshes.push(mesh);
  return mesh;
}
function clearScene() {
  for (const m of sceneMeshes) m.detach();
  sceneMeshes = [];
  animator = null;
}
function buildPlanet() {
  const planet = add(new Mesh(
    GeometryFactory.sphere(1.3, 40, 28),
    new Material({
      type: 'xray', baseColor: Color.fromString('#161d24'),
      emissive: Color.fromString('#d6e8f4'), emissiveIntensity: 0.92,
      opacity: 0.42, alphaMode: 'blend', side: 'double', depthWrite: false, lit: false
    }),
    'Planet'
  ));
  planet.transform.position.set(0, 0.3, 0);
  const orbitSpecs = [
    { r: 2.15, rot: (t: number) => [1.12 + t * 0.07, 0.15 + t * 0.05, 0.28] as [number, number, number], op: 0.85 },
    { r: 2.7, rot: (t: number) => [-0.82 - t * 0.05, 0.5 + t * 0.04, -0.35] as [number, number, number], op: 0.6 },
    { r: 1.75, rot: (t: number) => [0.35 + t * 0.06, -0.4 - t * 0.03, 0.9] as [number, number, number], op: 0.45 }
  ];
  const rings = orbitSpecs.map((o, i) => {
    const m = add(new Mesh(wireSegments(wireRing(o.r)), lineMat(o.op), `Orbit${i}`));
    m.transform.position.set(0, 0.3, 0);
    return m;
  });
  const starA = add(new Mesh(wireSegments(wireStar(0.34, 0.11)), lineMat(0.95), 'StarA'));
  starA.transform.position.set(-2.2, 2.1, 0.4);
  const starB = add(new Mesh(wireSegments(wireStar(0.2, 0.07)), lineMat(0.8), 'StarB'));
  starB.transform.position.set(2.4, 2.3, -0.3);
  animator = (dt, time) => {
    planet.transform.rotation.setFromEuler(time * 0.08, time * 0.13, 0);
    planet.transform.markDirty();
    rings.forEach((m, i) => {
      const r = orbitSpecs[i].rot(time);
      m.transform.rotation.setFromEuler(r[0], r[1], r[2]);
      m.transform.markDirty();
    });
    starA.transform.rotation.setFromEuler(0, 0, time * 0.15);
    starB.transform.rotation.setFromEuler(0, 0, -time * 0.2);
    starA.transform.markDirty(); starB.transform.markDirty();
  };
}
function buildSculpture() {
  const core = add(new Mesh(
    meshToWire(GeometryFactory.icosphere(1.05)),
    lineMat(0.92), 'Core'
  ));
  core.transform.position.set(0, 0.3, 0);
  const ringA = add(new Mesh(wireSegments(wireRing(1.9)), lineMat(0.7), 'RingA'));
  ringA.transform.position.set(0, 0.3, 0);
  const ringB = add(new Mesh(wireSegments(wireRing(2.35)), lineMat(0.5), 'RingB'));
  ringB.transform.position.set(0, 0.3, 0);
  const cubeGeo = wireSegments(wireCube(0.42));
  const orbiters = Array.from({ length: 5 }, (_, i) => {
    const m = add(new Mesh(cubeGeo, lineMat(0.9), `Orb${i}`));
    return m;
  });
  const star = add(new Mesh(wireSegments(wireStar(0.3, 0.1)), lineMat(0.85), 'Star'));
  star.transform.position.set(-2, 2, 0);
  animator = (dt, time) => {
    core.transform.rotation.setFromEuler(time * 0.12, time * 0.18, 0);
    core.transform.markDirty();
    const r1 = ringA.transform.rotation; r1.setFromEuler(1.15 + time * 0.08, 0.2 + time * 0.05, 0.35); ringA.transform.markDirty();
    const r2 = ringB.transform.rotation; r2.setFromEuler(-0.75 - time * 0.06, 0.6 + time * 0.04, -0.4); ringB.transform.markDirty();
    orbiters.forEach((m, i) => {
      const a = time * 0.5 + i / orbiters.length * Math.PI * 2;
      m.transform.position.set(Math.cos(a) * 2.3, 0.3 + Math.sin(a * 2) * 0.35, Math.sin(a) * 2.3);
      m.transform.rotation.setFromEuler(time * 0.4, time * 0.5, 0);
      m.transform.markDirty();
    });
    star.transform.rotation.setFromEuler(0, 0, time * 0.2);
    star.transform.markDirty();
  };
}
function buildMatrix() {
  const geo = GeometryFactory.box({ width: 0.42, height: 0.42, depth: 0.42 });
  const mat = new Material({ baseColor: Color.fromString('#c8ccd4'), metallic: 0.65, roughness: 0.3 });
  const grid = 8, gap = 0.62;
  const cubes: { mesh: Mesh; phase: number }[] = [];
  for (let x = 0; x < grid; x++) {
    for (let z = 0; z < grid; z++) {
      const m = add(new Mesh(geo, mat, `C${x}_${z}`));
      m.transform.position.set((x - (grid - 1) / 2) * gap, 0.3, (z - (grid - 1) / 2) * gap);
      cubes.push({ mesh: m, phase: (x + z) * 0.35 });
    }
  }
  animator = (dt, time) => {
    for (const c of cubes) {
      const wave = Math.sin(time * 1.6 + c.phase) * 0.28;
      c.mesh.transform.rotation.setFromEuler(wave, time * 0.3 + c.phase, 0);
      c.mesh.transform.position.y = 0.3 + wave * 0.5;
      c.mesh.transform.markDirty();
    }
  };
}
function buildScene(key: SceneKey) {
  clearScene();
  current = key;
  if (key === 'planet') buildPlanet();
  else if (key === 'sculpture') buildSculpture();
  else buildMatrix();
}
export async function start(options: { canvasId?: string; scene?: SceneKey } = {}): Promise<Engine> {
  if (engine) return engine;
  installXiaomoVmm();
  engine = createEngine({
    canvasId: options.canvasId ?? 'stageCanvas',
    antialias: true,
    maxPixelRatio: 2,
    frustumCulling: true,
    platformOptions: { force: 'weapp' },
    preferWebGL2: false
  });
  await engine.init();
  const camera = engine.createDefaultScene({
    fov: 45, position: new Vec3(5.4, 3.6, 7.2), target: new Vec3(0, 0.3, 0)
  });
  engine.world.clearColor = Color.fromString(BG);
  const sun = new LightNode(Light.directional('#ffffff', 1.6), 'Sun');
  sun.transform.setEuler(-45, 35, 0);
  engine.world.addLight(sun);
  const hemi = new LightNode(Light.ambient('#8fa6b8', 0.55), 'Hemi');
  engine.world.addLight(hemi);
  controls = new OrbitControls(camera, {
    target: new Vec3(0, 0.3, 0), distance: 7.6, polar: Math.PI / 2.7,
    minDistance: 4, maxDistance: 16, autoRotate: true, autoRotateSpeed: 0.22
  });
  engine.onTouch.push((e: any) => {
    if (!controls) return;
    if (e.type === 'touchstart') controls.onTouchStart(e.touches);
    else if (e.type === 'touchmove') controls.onTouch(e.touches);
    else controls.onTouchEnd();
  });
  buildScene(options.scene ?? 'planet');
  disposed = false;
  engine.onUpdate((dt: number) => {
    if (disposed) return;
    const d = Math.min(dt, 0.05);
    t += d;
    controls?.update(dt);
    animator?.(d, t);
  });
  engine.start();
  return engine;
}
export function switchScene(key: SceneKey) {
  if (!engine) return;
  buildScene(key);
}
export function getScene(): SceneKey { return current; }
export function setAutoRotate(on: boolean) { if (controls) controls.autoRotate = on; }
export function resize() { engine?.resize(); }
export function stop() { engine?.stop(); }
export function destroy() {
  disposed = true;
  engine?.dispose();
  engine = null;
  controls = null;
  sceneMeshes = [];
  animator = null;
}
export function getEngine() { return engine; }
export function getStats() {
  if (!engine) return null;
  return {
    fps: Math.round(engine.clock.fps),
    ...engine.stats,
    backend: engine.renderer.backendName,
    glVersion: engine.renderer.capabilities.glVersion,
    scene: current
  };
}
