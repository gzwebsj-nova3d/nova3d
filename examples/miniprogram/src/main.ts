import { Color, GeometryFactory, Light, LightNode, Material, Mesh, Vec3, createEngine, installXiaomoVmm } from '@nova3d/engine';
let engine: any = null;
let controls: any = null;
let rafId = 0;
export async function start(options: { canvasId?: string } = {}) {
  if (engine) return engine;
  installXiaomoVmm();
  engine = createEngine({
    canvasId: options.canvasId ?? 'gameCanvas',
    antialias: true,
    maxPixelRatio: 2,
    frustumCulling: true
  });
  await engine.init();
  const cameraNode = engine.createDefaultScene({
    fov: 50,
    position: new Vec3(4, 3.4, 6),
    target: new Vec3(0, 0.6, 0)
  });
  engine.world.clearColor = Color.fromString('#0d1014');
  const matMetal = new Material({
    baseColor: Color.fromString('#c8ccd4'),
    metallic: 0.9,
    roughness: 0.2
  });
  const box = new Mesh(GeometryFactory.box({ width: 1.5, height: 1.5, depth: 1.5 }), matMetal, 'Box');
  box.transform.position.set(0, 0.85, 0);
  engine.addMesh(box);
  const matWarm = new Material({
    baseColor: Color.fromString('#e0733f'),
    metallic: 0,
    roughness: 0.8
  });
  const sphereGeo = GeometryFactory.sphere(0.3, 24, 16);
  const orbiters: Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const m = new Mesh(sphereGeo, matWarm, `S${i}`);
    m.transform.position.set(Math.cos(a) * 2.2, 0.85, Math.sin(a) * 2.2);
    engine.addMesh(m);
    orbiters.push(m);
  }
  const ground = new Mesh(
    GeometryFactory.plane(20, 20),
    new Material({ baseColor: Color.fromString('#191d24'), roughness: 0.95 }),
    'Ground'
  );
  engine.addMesh(ground);
  const sun = new LightNode(Light.directional('#ffffff', 1.5), 'Sun');
  sun.transform.setEuler(-45, 35, 0);
  engine.world.addLight(sun);
  const { OrbitControls } = await import('@nova3d/engine');
  controls = new OrbitControls(cameraNode, {
    target: new Vec3(0, 0.85, 0),
    distance: 6.5,
    polar: Math.PI / 3.2,
    azimuth: Math.PI / 5
  });
  engine.onTouch.push((e: any) => {
    if (e.type === 'touchstart') controls.onTouchStart(e.touches);
    else if (e.type === 'touchmove') controls.onTouch(e.touches);
    else controls.onTouchEnd();
  });
  let t = 0;
  engine.onUpdate((dt: number) => {
    t += dt;
    box.transform.setEuler(t * 0.3, t * 0.45, 0);
    orbiters.forEach((s, i) => {
      s.transform.position.y = 0.85 + Math.sin(t * 1.5 + i) * 0.3;
      s.transform.markDirty();
    });
    controls.update(dt);
  });
  engine.start();
  return engine;
}
export function resize() {
  engine?.resize();
}
export function stop() {
  engine?.stop();
  if (rafId) cancelAnimationFrame(rafId);
}
export function destroy() {
  engine?.dispose();
  engine = null;
  controls = null;
}
export function getEngine() {
  return engine;
}
export function getStats() {
  if (!engine) return null;
  return {
    fps: engine.clock.fps,
    ...engine.stats,
    backend: engine.renderer.backendName,
    glVersion: engine.renderer.capabilities.glVersion
  };
}