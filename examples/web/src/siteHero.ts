import {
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
export interface HeroHandle {
  destroy(): void;
  stats(): { fps: number; objects: number; particles: number };
}
type Stroke = { from: number[]; to: number[] };                  
function segmentsToStrokes(segs: number[]): Stroke[] {
  const out: Stroke[] = [];
  for (let i = 0; i < segs.length; i += 6) {
    out.push({ from: segs.slice(i, i + 3), to: segs.slice(i + 3, i + 6) });
  }
  return out;
}
function strokeGeometry(strokes: Stroke[], progress: number): Geometry {
  const n = Math.max(0, Math.floor(strokes.length * progress));
  const data: number[] = [];
  for (let i = 0; i < n; i++) data.push(...strokes[i].from, ...strokes[i].to);
  const count = data.length / 3;
  return new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array(data) },
      normal: { size: 3, data: new Float32Array(count * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)) },
      uv: { size: 2, data: new Float32Array(count * 2) }
    },
    drawMode: 'lines'
  });
}
function wireSphere(r: number, latBands = 7, lonBands = 14, seg = 40): number[] {
  const s: number[] = [];
  const P = (x: number, y: number, z: number) => [x, y, z];
  for (let i = 1; i < latBands; i++) {
    const phi = (Math.PI * i) / latBands, y = r * Math.cos(phi), rr = r * Math.sin(phi);
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2, b = ((j + 1) / seg) * Math.PI * 2;
      s.push(...P(rr * Math.cos(a), y, rr * Math.sin(a)), ...P(rr * Math.cos(b), y, rr * Math.sin(b)));
    }
  }
  for (let i = 0; i < lonBands; i++) {
    const theta = (i / lonBands) * Math.PI * 2;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI, b = ((j + 1) / seg) * Math.PI;
      s.push(
        ...P(r * Math.sin(a) * Math.cos(theta), r * Math.cos(a), r * Math.sin(a) * Math.sin(theta)),
        ...P(r * Math.sin(b) * Math.cos(theta), r * Math.cos(b), r * Math.sin(b) * Math.sin(theta))
      );
    }
  }
  return s;
}
function wireRing(r: number, seg = 88): number[] {
  const s: number[] = [];
  for (let j = 0; j < seg; j++) {
    const a = (j / seg) * Math.PI * 2, b = ((j + 1) / seg) * Math.PI * 2;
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
    const a1 = (k / 4) * Math.PI * 2 - Math.PI / 2;
    pts.push([Math.cos(a1) * outer, Math.sin(a1) * outer, 0]);
    const a2 = a1 + Math.PI / 4;
    pts.push([Math.cos(a2) * inner, Math.sin(a2) * inner, 0]);
  }
  const s: number[] = [];
  for (let k = 0; k < pts.length; k++) s.push(...pts[k], ...pts[(k + 1) % pts.length]);
  return s;
}
function wireGrid(size: number, step: number): number[] {
  const s: number[] = [];
  for (let o = -size; o <= size + 1e-6; o += step) s.push(-size, 0, o, size, 0, o, o, 0, -size, o, 0, size);
  return s;
}
function dustGeometry(count: number): Geometry {
  const pos: number[] = [], col: number[] = [];
  for (let i = 0; i < count; i++) {
    const ring = i % 3;
    const radius = [2.35, 2.9, 1.9][ring];
    const a = Math.random() * Math.PI * 2;
    const jitter = (Math.random() - 0.5) * 0.25;
    pos.push(Math.cos(a) * (radius + jitter), 0.4 + (Math.random() - 0.5) * 0.5, Math.sin(a) * (radius + jitter));
    const tone = 0.72 + Math.random() * 0.28;
    col.push(tone, tone, tone);
  }
  return new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array(pos) },
      color: { size: 3, data: new Float32Array(col) },
      normal: { size: 3, data: new Float32Array(count * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)) },
      uv: { size: 2, data: new Float32Array(count * 2) }
    },
    drawMode: 'points'
  });
}
export async function createSiteHero(canvasId: string): Promise<HeroHandle> {
  installXiaomoVmm();
  const engine: Engine = createEngine({ canvasId, antialias: true, maxPixelRatio: 2, frustumCulling: true });
  await engine.init();
  const cameraNode = engine.createDefaultScene({ fov: 42, position: new Vec3(6.2, 4.2, 8.6), target: new Vec3(0, 0.3, 0) });
  const controls = new OrbitControls(cameraNode, {
    target: new Vec3(0, 0.3, 0), distance: 11.5, polar: Math.PI / 2.65,
    minDistance: 6, maxDistance: 22, autoRotate: true, autoRotateSpeed: 0.24
  });
  const lineMat = (name: string, opacity = 0.92): Material => new Material({
    name, type: 'unlit', baseColor: '#f2f6f8', opacity,
    alphaMode: 'blend', depthWrite: false, lit: false
  });
  type StrokeObj = {
    mesh: Mesh; strokes: Stroke[]; mat: Material; progress: number; speed: number;
    rot?: (t: number) => [number, number, number];
    baseOpacity: number; twinkle?: boolean;
  };
  const strokes: StrokeObj[] = [];
  const addStroke = (segs: number[], mat: Material, opts: {
    speed: number; rot?: (t: number) => [number, number, number]; baseOpacity: number; twinkle?: boolean; progress?: number;
  }): StrokeObj => {
    const st = segmentsToStrokes(segs);
    const m = new Mesh(strokeGeometry(st, opts.progress ?? 0), mat);
    engine.addMesh(m);
    const obj: StrokeObj = {
      mesh: m, strokes: st, mat, progress: opts.progress ?? 0, speed: opts.speed,
      rot: opts.rot, baseOpacity: opts.baseOpacity, twinkle: opts.twinkle
    };
    strokes.push(obj);
    return obj;
  };
  const setRot = (m: Mesh, x: number, y: number, z: number) => {
    m.transform.rotation.setFromEuler(x, y, z);
    m.transform.markDirty();
  };
  addStroke(wireGrid(26, 2), new Material({
    name: 'DrawGrid', type: 'unlit', baseColor: '#8fa6b8', opacity: 0.1,
    alphaMode: 'blend', depthWrite: false, lit: false
  }), { speed: 0.5, baseOpacity: 0.1, progress: 0, rot: undefined });
  strokes[0].mesh.transform.position.set(0, -2, 0);
  const ringA = addStroke(wireRing(2.35), lineMat('DrawOrbitA', 0), {
    speed: 0.42, baseOpacity: 0.9, rot: t => [1.12 + t * 0.07, 0.15 + t * 0.05, 0.28]
  });
  ringA.mesh.transform.position.set(0, 0.4, 0);
  const ringB = addStroke(wireRing(2.9), lineMat('DrawOrbitB', 0), {
    speed: 0.3, baseOpacity: 0.68, rot: t => [-0.82 - t * 0.05, 0.5 + t * 0.04, -0.35]
  });
  ringB.mesh.transform.position.set(0, 0.4, 0);
  const ringC = addStroke(wireRing(1.9), lineMat('DrawOrbitC', 0), {
    speed: 0.36, baseOpacity: 0.5, rot: t => [0.35 + t * 0.06, -0.4 - t * 0.03, 0.9]
  });
  ringC.mesh.transform.position.set(0, 0.4, 0);
  const planetMat = new Material({
    name: 'PlanetCore', type: 'xray',
    baseColor: '#161d24', emissive: '#d6e8f4', emissiveIntensity: 0.92,
    opacity: 0.42, alphaMode: 'blend', depthWrite: false,
    side: 'double', lit: false
  });
  const planetMesh = new Mesh(GeometryFactory.sphere(1.35, 48, 32), planetMat);
  engine.addMesh(planetMesh);
  planetMesh.transform.position.set(0, 0.4, 0);
  planetMesh.transform.scale.set(0.01, 0.01, 0.01);
  planetMesh.transform.markDirty();
  const starA = addStroke(wireStar(0.42, 0.13), lineMat('DrawStarA', 0), {
    speed: 0.7, baseOpacity: 1, twinkle: true, rot: t => [0, 0, t * 0.2]
  });
  starA.mesh.transform.position.set(-2.5, 2.35, 0.6);
  const starB = addStroke(wireStar(0.26, 0.08), lineMat('DrawStarB', 0), {
    speed: 0.85, baseOpacity: 0.85, twinkle: true, rot: t => [0, 0, -t * 0.28]
  });
  starB.mesh.transform.position.set(2.75, 2.6, -0.4);
  const cube = addStroke(wireCube(0.95), lineMat('DrawCube', 0), {
    speed: 0.55, baseOpacity: 1, rot: t => [t * 0.28, t * 0.36, 0]
  });
  cube.mesh.transform.position.set(2.1, -0.55, 1.1);
  const dustCount = 180;
  const dust = new Mesh(dustGeometry(dustCount), new Material({
    name: 'Stardust', type: 'pointcloud', baseColor: '#ffffff', emissive: '#f0f8ff',
    emissiveIntensity: 1.2, opacity: 0.85, alphaMode: 'blend', depthWrite: false,
    pointSize: 5, lit: false
  }));
  engine.addMesh(dust);
  const allObjects = strokes.length + 1;
  let t = 0, drawT = 0, planetGrow = 0, disposed = false;
  const rebuildThrottle = 0.03;                              
  let rebuildAcc = 0;
  engine.onUpdate((dt: number) => {
    if (disposed) return;
    const d = Math.min(dt, 0.05);
    t += d;
    drawT += d;
    controls.update(dt);
    rebuildAcc += d;
    const doRebuild = rebuildAcc >= rebuildThrottle;
    if (doRebuild) rebuildAcc = 0;
    for (let i = 0; i < strokes.length; i++) {
      const o = strokes[i];
      if (o.progress < 1) {
        o.progress = Math.min(1, o.progress + d * o.speed * 0.55);
        if (doRebuild) {
          o.mesh.geometry = strokeGeometry(o.strokes, o.progress);
          o.mesh.geometry.markDirty();
        }
      }
      const breathe = o.twinkle
        ? 0.55 + 0.45 * Math.abs(Math.sin(t * 2.2 + i))
        : 0.88 + 0.12 * Math.sin(t * 0.9 + i * 0.4);
      o.mat.opacity = o.baseOpacity * breathe;
      if (o.rot) {
        const r = o.rot(t);
        setRot(o.mesh, r[0], r[1], r[2]);
      }
    }
    planetGrow = Math.min(1, planetGrow + d * 0.42);
    const ease = 1 - Math.pow(1 - planetGrow, 3);
    const sc = 0.02 + 0.98 * ease;
    planetMesh.transform.scale.set(sc, sc, sc);
    planetMesh.transform.rotation.setFromEuler(t * 0.1, t * 0.16, 0);
    planetMesh.transform.markDirty();
    planetMat.emissiveIntensity = 0.82 + 0.16 * Math.sin(t * 1.05);
    dust.transform.rotation.setFromEuler(0.25, t * 0.12, 0.1);
    dust.transform.position.set(0, Math.sin(t * 0.6) * 0.08, 0);
    dust.transform.markDirty();
  });
  engine.start();
  return {
    stats: () => ({ fps: Math.round(engine.clock.fps), objects: allObjects, particles: dustCount }),
    destroy: () => { disposed = true; }
  };
}
declare global {
  interface Window { createSiteHero?: typeof createSiteHero; }
}
if (typeof window !== 'undefined') window.createSiteHero = createSiteHero;
