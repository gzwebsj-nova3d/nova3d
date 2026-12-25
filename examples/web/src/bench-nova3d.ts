import { installXiaomoVmm, createEngine, GeometryFactory, Mesh, Material, Vec3, OrbitControls } from '@nova3d/engine';
const N_BOXES = Number(new URLSearchParams(location.search).get('boxes') ?? 600);
const N_SPHERES = Number(new URLSearchParams(location.search).get('spheres') ?? 3);
const FRAMES = Number(new URLSearchParams(location.search).get('frames') ?? 150);
function report(data: Record<string, number>) {
  const payload = { engine: 'nova3d', ...data };
  (window as unknown as { __BENCH__: Record<string, unknown> }).__BENCH__ = payload;
  fetch('/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    .then(() => {
      const el = document.getElementById('result');
      if (el) el.textContent = 'BENCH_DONE ' + JSON.stringify(payload);
    })
    .catch(() => {
      const el = document.getElementById('result');
      if (el) el.textContent = 'BENCH_DONE(报告上传失败，本地已有 __BENCH__) ' + JSON.stringify(payload);
    });
}
function show(text: string) {
  const el = document.getElementById('result');
  if (el) el.textContent = text;
}
async function run() {
  show('nova3d 初始化中…');
  const t0 = performance.now();
  installXiaomoVmm();
  const engine = createEngine({ canvasId: 'scene', antialias: false, maxPixelRatio: 1, frustumCulling: true });
  await engine.init();
  engine.createDefaultScene({ fov: 45, position: new Vec3(14, 10, 18), target: new Vec3(0, 1, 0) });
  const initMs = performance.now() - t0;
  const boxGeo = GeometryFactory.box({ width: 0.9, height: 0.9, depth: 0.9 });
  const sphereGeo = GeometryFactory.sphere(1.4, 64, 48);
  const mat = new Material({ name: 'BenchMat', metallic: 0.4, roughness: 0.4, baseColor: '#4aa3ff' });
  const meshes: Mesh[] = [];
  const t1 = performance.now();
  for (let i = 0; i < N_BOXES; i++) {
    const m = new Mesh(boxGeo, mat, `Box${i}`);
    const gx = i % 10, gy = Math.floor(i / 10) % 10, gz = Math.floor(i / 100);
    m.transform.position.set(gx * 1.2 - 5.4, gy * 1.2 - 5.4 + 6, gz * 1.2 - 3);
    engine.addMesh(m);
    meshes.push(m);
  }
  for (let s = 0; s < N_SPHERES; s++) {
    const m = new Mesh(sphereGeo, mat, `Sphere${s}`);
    m.transform.position.set((s - 1) * 6, -2 + 6, 0);
    engine.addMesh(m);
    meshes.push(m);
  }
  const setupMs = performance.now() - t1;
  for (let i = 0; i < 5; i++) engine.renderOnce();
  const t2 = performance.now();
  engine.renderOnce();
  const firstFrameMs = performance.now() - t2;
  let frame = 0;
  let firstT = 0;
  let lastT = 0;
  let cpuMsTotal = 0;
  const tick = () => {
    const now = performance.now();
    if (firstT === 0) firstT = now;
    lastT = now;
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      const t = now / 1000 + i * 0.01;
      const q = m.transform.rotation;
      q.set(Math.sin(t) * 0.5, Math.cos(t) * 0.7, 0, 1).normalize();
    }
    const c0 = performance.now();
    engine.renderOnce();
    cpuMsTotal += performance.now() - c0;
    frame++;
    if (frame >= FRAMES) {
      const totalMs = lastT - firstT;
      const avgFrameMs = totalMs / (FRAMES - 1);
      const cpuFrameMs = cpuMsTotal / FRAMES;
      const renderer = engine.renderer as { info?: { drawCalls?: number; triangles?: number } };
      const info = renderer?.info ?? {};
      report({
        initMs: Math.round(initMs * 10) / 10,
        setupMs: Math.round(setupMs * 10) / 10,
        firstFrameMs: Math.round(firstFrameMs * 10) / 10,
        avgFrameMs: Math.round(avgFrameMs * 100) / 100,
        cpuFrameMs: Math.round(cpuFrameMs * 100) / 100,
        fps: Math.round(1000 / avgFrameMs),
        meshes: meshes.length,
        drawCalls: info.drawCalls ?? -1,
        triangles: info.triangles ?? -1
      });
      show(`nova3d 完成: init=${initMs.toFixed(1)}ms setup=${setupMs.toFixed(1)}ms 首帧=${firstFrameMs.toFixed(1)}ms 平均帧=${avgFrameMs.toFixed(2)}ms CPU帧=${cpuFrameMs.toFixed(2)}ms (${(1000 / avgFrameMs).toFixed(1)} fps)`);
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
run().catch((e) => {
  show('nova3d 基准失败: ' + (e instanceof Error ? e.stack : String(e)));
});
