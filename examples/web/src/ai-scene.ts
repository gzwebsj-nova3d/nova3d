import {
  buildScene,
  createEngine,
  installXiaomoVmm,
  OrbitControls,
  Vec3,
  validateSceneSpec,
  type SceneSpec
} from '@nova3d/engine';
import { SceneAccelerator } from '@nova3d/accel';
const SCENE_SPEC: SceneSpec = {
  version: 1,
  name: 'Floating Garden',
  background: '#0e1420',
  ambient: { color: '#5a6b8c', intensity: 0.45 },
  fog: { color: '#0e1420', near: 18, far: 46 },
  lights: [
    { type: 'directional', color: '#ffe0b8', intensity: 1.5, position: [5, 8, 4] },
    { type: 'point', color: '#6fa8ff', intensity: 12, position: [-3, 2, 2], range: 14 }
  ],
  camera: { position: [6, 4.5, 8], target: [0, 0.5, 0], fov: 48 },
  nodes: [
    {
      name: 'Island',
      position: [0, -0.6, 0],
      children: [
        { name: 'Base', position: [0, 0, 0], mesh: { geometry: { type: 'box', args: [4, 0.6, 4] }, material: { color: '#4a3b2f', roughness: 0.95 } } },
        { name: 'Soil', position: [0, 0.42, 0], mesh: { geometry: { type: 'box', args: [3.8, 0.3, 3.8] }, material: { color: '#3f5d3a', roughness: 1 } } }
      ]
    },
    {
      name: 'Pond',
      position: [0, 0.62, 0],
      mesh: { geometry: { type: 'cylinder', args: [1.1, 1.1, 0.12, 24] }, material: { color: '#2a6f9e', metallic: 0.5, roughness: 0.15 } }
    },
    ...[[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].map(([x, z], i) => ({
      name: `Tree_${i}`,
      position: [x, 0.75, z] as [number, number, number],
      children: [
        { name: 'Trunk', position: [0, 0.45, 0] as [number, number, number], mesh: { geometry: { type: 'box' as const, args: [0.22, 0.9, 0.22] }, material: { color: '#6b4a2f', roughness: 0.9 } } },
        { name: 'Crown', position: [0, 1.15, 0] as [number, number, number], mesh: { geometry: { type: 'sphere' as const, args: [0.55] }, material: { color: i % 2 ? '#4caf50' : '#66bb6a', roughness: 0.85 } } }
      ]
    })),
    {
      name: 'Sculpture',
      position: [0, 1.4, 0],
      mesh: { geometry: { type: 'torus', args: [0.65, 0.12, 16, 40] }, material: { color: '#ffb74d', emissive: '#ff7043', emissiveIntensity: 1.2, metallic: 0.6, roughness: 0.3 } }
    },
    {
      name: 'Spire',
      position: [0, 2.6, 0],
      mesh: { geometry: { type: 'cone', args: [0.35, 1.0, 20] }, material: { color: '#e0e0e0', metallic: 0.8, roughness: 0.25 } }
    }
  ]
};
async function main() {
  const errorEl = document.getElementById('error');
  const hud = document.getElementById('hud');
  const validation = validateSceneSpec(SCENE_SPEC);
  if (!validation.ok) {
    throw new Error(`场景规格校验失败:\n${validation.errors.join('\n')}`);
  }
  const canvas = document.getElementById('scene') as HTMLCanvasElement;
  if (!canvas) throw new Error('找不到 #scene 画布');
  installXiaomoVmm();
  const engine = createEngine({
    canvasId: 'scene',
    antialias: true,
    maxPixelRatio: 2,
    frustumCulling: true
  });
  await engine.init();
  const accelerator = new SceneAccelerator();
  const buildOptions = accelerator.buildOptions();
  const report = buildScene(engine.world, SCENE_SPEC, buildOptions);
  const accelReport = accelerator.report();
  if (hud) {
    hud.textContent =
      `AI Scene · ${report.meshes} 网格 / ${report.lights} 灯光 · ` +
      `跳过 ${report.skipped.length} · 相机 ${report.camera ? 'OK' : '默认'} · ` +
      `加速: 构建 ${accelReport.geometryBuilds} / 缓存命中 ${accelReport.geometryCacheHits} · 缓存条目 ${accelReport.cache.entries}`;
  }
  const cameraNode = engine.world.mainCameraNode!;
  const controls = new OrbitControls(cameraNode, {
    target: new Vec3(0, 0.6, 0),
    distance: 9,
    polar: Math.PI / 3,
    azimuth: Math.PI / 6,
    enableDamping: true,
    minDistance: 4,
    maxDistance: 20
  });
  let dragging = false;
  engine.onPointer.push((e: any) => {
    if (e.type === 'pointerdown') { dragging = true; controls.onPointerDown(e.x, e.y); }
    if (e.type === 'pointermove' && dragging) controls.onPointerMove(e.x, e.y);
    if (e.type === 'pointerup') { dragging = false; controls.onPointerUp(); }
    if (e.raw?.deltaY !== undefined) controls.onWheel(e.raw.deltaY, e.raw.deltaMode ?? 0);
  });
  engine.onTouch.push((e: any) => {
    if (e.type === 'touchstart') controls.onTouchStart(e.touches);
    if (e.type === 'touchmove') controls.onTouch(e.touches);
    if (e.type === 'touchend' || e.type === 'touchcancel') controls.onTouchEnd();
  });
  const sculpture = engine.world.root.children.find((c) => c.name === 'Sculpture');
  let t = 0;
  engine.onUpdate((dt) => {
    t += dt;
    if (sculpture) sculpture.transform.setEuler(0, t * 0.6, 0);
    controls.update(dt);
  });
  engine.start();
  (window as any).nova = { engine, controls, report, validation };
  console.log('[Nova3D] AI 场景已加载', report);
  if (errorEl) errorEl.style.display = 'none';
}
main().catch((err) => {
  console.error('[Nova3D] AI 场景失败', err);
  const el = document.getElementById('error');
  if (el) {
    el.style.display = 'block';
    el.textContent = String(err?.stack ?? err);
  }
});
