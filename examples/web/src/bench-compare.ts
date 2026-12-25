import {
  installXiaomoVmm, createEngine, GeometryFactory, Mesh, Material, Vec3,
  type Engine
} from '@nova3d/engine';
import * as THREE from 'three';
export interface BenchResult {
  engine: 'nova3d' | 'three.js';
  initMs: number;
  setupMs: number;
  firstFrameMs: number;
  avgFrameMs: number;
  cpuFrameMs: number;
  fps: number;
  meshes: number;
  drawCalls: number;
  triangles: number;
  threeVersion?: string;
}
const N_BOXES = 600;
const N_SPHERES = 3;
const FRAMES = 150;
const W = 1280, H = 720;
const round = (v: number, p = 2) => Math.round(v * 10 ** p) / 10 ** p;
const boxPos = (i: number): [number, number, number] => {
  const gx = i % 10, gy = Math.floor(i / 10) % 10, gz = Math.floor(i / 100);
  return [gx * 1.2 - 5.4, gy * 1.2 - 5.4 + 6, gz * 1.2 - 3];
};
const spherePos = (s: number): [number, number, number] => [(s - 1) * 6, -2 + 6, 0];
async function runNova(canvas: HTMLCanvasElement): Promise<BenchResult> {
  const t0 = performance.now();
  installXiaomoVmm();
  const engine: Engine = createEngine({
    canvasId: canvas.id, antialias: false, maxPixelRatio: 1, frustumCulling: true
  });
  await engine.init();
  engine.createDefaultScene({ fov: 45, position: new Vec3(14, 10, 18), target: new Vec3(0, 1, 0) });
  const initMs = performance.now() - t0;
  const boxGeo = GeometryFactory.box({ width: 0.9, height: 0.9, depth: 0.9 });
  const sphereGeo = GeometryFactory.sphere(1.4, 64, 48);
  const mat = new Material({ name: 'Bench', metallic: 0.4, roughness: 0.4, baseColor: '#4aa3ff' });
  const meshes: Mesh[] = [];
  const t1 = performance.now();
  for (let i = 0; i < N_BOXES; i++) {
    const m = new Mesh(boxGeo, mat, `B${i}`);
    m.transform.position.set(...boxPos(i));
    engine.addMesh(m); meshes.push(m);
  }
  for (let s = 0; s < N_SPHERES; s++) {
    const m = new Mesh(sphereGeo, mat, `S${s}`);
    m.transform.position.set(...spherePos(s));
    engine.addMesh(m); meshes.push(m);
  }
  const setupMs = performance.now() - t1;
  for (let i = 0; i < 5; i++) engine.renderOnce();
  const t2 = performance.now(); engine.renderOnce();
  const firstFrameMs = performance.now() - t2;
  return await new Promise<BenchResult>((resolve) => {
    let frame = 0, firstT = 0, lastT = 0, cpu = 0;
    const tick = () => {
      const now = performance.now();
      if (!firstT) firstT = now;
      lastT = now;
      for (let i = 0; i < meshes.length; i++) {
        const q = meshes[i].transform.rotation;
        const t = now / 1000 + i * 0.01;
        q.set(Math.sin(t) * 0.5, Math.cos(t) * 0.7, 0, 1).normalize();
      }
      const c0 = performance.now();
      engine.renderOnce();
      cpu += performance.now() - c0;
      frame++;
      if (frame >= FRAMES) {
        const avgFrameMs = (lastT - firstT) / (FRAMES - 1);
        const r = engine.renderer as unknown as { info?: { drawCalls?: number; triangles?: number } };
        resolve({
          engine: 'nova3d',
          initMs: round(initMs, 1), setupMs: round(setupMs, 1), firstFrameMs: round(firstFrameMs, 1),
          avgFrameMs: round(avgFrameMs), cpuFrameMs: round(cpu / FRAMES), fps: Math.round(1000 / avgFrameMs),
          meshes: meshes.length, drawCalls: r?.info?.drawCalls ?? -1, triangles: r?.info?.triangles ?? -1
        });
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
function runThree(canvas: HTMLCanvasElement): Promise<BenchResult> {
  const t0 = performance.now();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101317);
  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 200);
  camera.position.set(14, 10, 18);
  camera.lookAt(0, 1, 0);
  const initMs = performance.now() - t0;
  const boxGeo = new THREE.BoxGeometry(0.9, 0.9, 0.9);
  const sphereGeo = new THREE.SphereGeometry(1.4, 64, 48);
  const mat = new THREE.MeshStandardMaterial({ color: 0x4aa3ff, metalness: 0.4, roughness: 0.4 });
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const dir = new THREE.DirectionalLight(0xffffff, 1.1);
  dir.position.set(8, 14, 10); scene.add(dir);
  const meshes: THREE.Mesh[] = [];
  const t1 = performance.now();
  for (let i = 0; i < N_BOXES; i++) {
    const m = new THREE.Mesh(boxGeo, mat);
    m.position.set(...boxPos(i));
    scene.add(m); meshes.push(m);
  }
  for (let s = 0; s < N_SPHERES; s++) {
    const m = new THREE.Mesh(sphereGeo, mat);
    m.position.set(...spherePos(s));
    scene.add(m); meshes.push(m);
  }
  const setupMs = performance.now() - t1;
  for (let i = 0; i < 5; i++) renderer.render(scene, camera);
  const t2 = performance.now(); renderer.render(scene, camera);
  const firstFrameMs = performance.now() - t2;
  return new Promise<BenchResult>((resolve) => {
    let frame = 0, firstT = 0, lastT = 0, cpu = 0;
    const tick = () => {
      const now = performance.now();
      if (!firstT) firstT = now;
      lastT = now;
      for (let i = 0; i < meshes.length; i++) {
        const t = now / 1000 + i * 0.01;
        meshes[i].quaternion.set(Math.sin(t) * 0.5, Math.cos(t) * 0.7, 0, 1).normalize();
      }
      const c0 = performance.now();
      renderer.render(scene, camera);
      cpu += performance.now() - c0;
      frame++;
      if (frame >= FRAMES) {
        const avgFrameMs = (lastT - firstT) / (FRAMES - 1);
        resolve({
          engine: 'three.js',
          initMs: round(initMs, 1), setupMs: round(setupMs, 1), firstFrameMs: round(firstFrameMs, 1),
          avgFrameMs: round(avgFrameMs), cpuFrameMs: round(cpu / FRAMES), fps: Math.round(1000 / avgFrameMs),
          meshes: meshes.length, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
          threeVersion: (THREE as unknown as { REVISION: string }).REVISION
        });
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
export async function runCompare(): Promise<BenchResult[]> {
  const canvas = document.getElementById('bench-canvas') as HTMLCanvasElement;
  const out: BenchResult[] = [];
  const status = document.getElementById('bench-status');
  const setStatus = (s: string) => { if (status) status.textContent = s; };
  setStatus('运行 Nova3D 基准（600 盒子 + 3 高模球 / 150 帧）…');
  const nova = await runNova(canvas);
  out.push(nova);
  setStatus('Nova3D 完成，运行 Three.js 同场景基准…');
  await new Promise(r => setTimeout(r, 300));
  const three = await runThree(canvas);
  out.push(three);
  (window as unknown as { __BENCH_RESULT__: BenchResult[] }).__BENCH_RESULT__ = out;
  renderTable(out);
  setStatus('完成 — 两引擎同硬件、同场景、同帧数对照');
  return out;
}
function renderTable(res: BenchResult[]) {
  const el = document.getElementById('bench-result');
  if (!el) return;
  const rows: [string, (r: BenchResult) => string][] = [
    ['引擎版本', r => r.engine === 'three.js' ? `r${r.threeVersion}` : '0.1.0'],
    ['初始化 (ms)', r => String(r.initMs)],
    ['建场景 (ms)', r => String(r.setupMs)],
    ['首帧 (ms)', r => String(r.firstFrameMs)],
    ['每帧 CPU (ms)', r => String(r.cpuFrameMs)],
    ['平均帧时 (ms)', r => String(r.avgFrameMs)],
    ['FPS', r => String(r.fps)],
    ['Draw calls', r => String(r.drawCalls)],
    ['三角面', r => String(r.triangles)]
  ];
  const [a, b] = res;
  const keys = ['', ...res.map(r => r.engine)];
  const lo = (x: number, y: number) => x <= y;
  el.innerHTML = `<table><thead><tr>${keys.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>` +
    rows.map(([label, get], ri) => {
      const sa = get(a), sb = get(b);
      const va = parseFloat(sa), vb = parseFloat(sb);
      const comparable = ri >= 1 && ri <= 5 && sa !== '—' && sb !== '—' && !isNaN(va) && !isNaN(vb);
      const aWin = comparable && lo(va, vb);
      const bWin = comparable && !aWin;
      const cell = (s: string, win: boolean) => `<td class="${win ? 'win' : ''}">${s === '-1' ? '未采集' : s}</td>`;
      return `<tr><td>${label}</td>${cell(sa, aWin)}${cell(sb, bWin)}</tr>`;
    }).join('') + '</tbody></table>';
}
declare global {
  interface Window { runCompare?: typeof runCompare; }
}
if (typeof window !== 'undefined') window.runCompare = runCompare;
