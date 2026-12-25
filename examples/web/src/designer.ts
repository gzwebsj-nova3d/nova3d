import {
  buildScene,
  createEngine,
  convertGeneratedScene,
  installXiaomoVmm,
  OrbitControls,
  Vec3,
  type Engine,
  type GeneratedSceneLike,
  type SceneSpec
} from '@nova3d/engine';
export interface DesignerStatus {
  ready: boolean;
  title: string;
  meshes: number;
  lights: number;
  objectCount: number;
  warnings: string[];
  layout?: string;
  hue?: number;
}
export interface DesignerAPI {
  ready: Promise<void>;
  loadScene(scene: GeneratedSceneLike, meta?: Record<string, unknown>): DesignerStatus;
  loadSpec(spec: SceneSpec): DesignerStatus;
  setAutoSpin(enabled: boolean, speed?: number): void;
  resetCamera(): void;
  screenshot(type?: string, quality?: number): string;
  getStatus(): DesignerStatus;
  readonly engine: Engine | null;
  readonly controls: OrbitControls | null;
}
declare global {
  interface Window { NovaDesigner: DesignerAPI }
}
const DEFAULT_SCENE: GeneratedSceneLike = {
  title: 'Nova3D 展厅',
  background: '#13141b',
  fog: '#13141b',
  ambient: 0.4,
  cameraDistance: 8,
  objects: [
    { geometry: 'box', position: [-1.6, 0, 0], scale: [1, 1, 1], rotation: [0, 0, 0], color: '#4d58cb', metallic: 0.5, roughness: 0.4, emissive: '#000000', animation: 'spin' },
    { geometry: 'sphere', position: [0, 0.3, 0], scale: [1, 1, 1], rotation: [0, 0, 0], color: '#7a1f68', metallic: 0.4, roughness: 0.3, emissive: '#3a0f30', animation: 'float' },
    { geometry: 'torus', position: [1.6, 0, 0], scale: [1, 1, 1], rotation: [0, 0, 0], color: '#4d4fcb', metallic: 0.7, roughness: 0.25, emissive: '#000000', animation: 'spin' }
  ]
};
function boot(): DesignerAPI {
  let engine: Engine | null = null;
  let controls: OrbitControls | null = null;
  let status: DesignerStatus = {
    ready: false, title: '', meshes: 0, lights: 0, objectCount: 0, warnings: []
  };
  let autoSpin = true;
  let spinSpeed = 0.4;
  let dragging = false;
  function resolveCanvas(): string {
    let el = document.getElementById('scene') as HTMLCanvasElement | null;
    if (!el) {
      el = document.querySelector('canvas') as HTMLCanvasElement | null;
      if (el) el.id = 'scene';
    }
    if (!el) {
      const c = document.createElement('canvas');
      c.id = 'scene';
      document.body.appendChild(c);
      return 'scene';
    }
    return el.id;
  }
  function rebuildControls(): void {
    if (!engine) return;
    const cam = engine.world.mainCameraNode;
    if (!cam) return;
    controls = new OrbitControls(cam, {
      target: new Vec3(0, 0.6, 0),
      distance: 8,
      polar: Math.PI / 3,
      azimuth: Math.PI / 6,
      enableDamping: true,
      minDistance: 3,
      maxDistance: 30,
      autoRotate: autoSpin,
      autoRotateSpeed: spinSpeed
    });
  }
  function applyWireframeAsLines(): void {
    if (!engine) return;
    engine.world.root.traverse((node) => {
      const mesh = node as any;
      const geo = mesh.geometry;
      const mat = mesh.material;
      if (!geo || !mat) return;
      if (typeof mesh.name === 'string' && mesh.name.indexOf('dots:') === 0) {
        mat.type = 'pointcloud';
        mat.pointSize = Number(mesh.name.slice(5)) || 2.2;
        if (mat.uniforms && typeof mat.uniforms === 'object') mat.uniforms.uPointScale = 900;
        geo.data.drawMode = 'points';
        geo.data.indices = undefined;                  
        geo.markDirty();
        return;
      }
      if (mat.type !== 'wireframe') return;
      const data = geo.data;
      const idx = data?.indices;
      if (!data || (!idx && !geo.vertexCount)) return;
      const tri: number[] = idx ? Array.from(idx as ArrayLike<number>) : Array.from({ length: geo.vertexCount }, (_, i) => i);
      const edges: number[] = [];
      const seen = new Set<string>();
      const addEdge = (a: number, b: number) => {
        const key = a < b ? a + ',' + b : b + ',' + a;
        if (seen.has(key)) return;
        seen.add(key);
        edges.push(a, b);
      };
      for (let i = 0; i + 2 < tri.length; i += 3) {
        addEdge(tri[i], tri[i + 1]);
        addEdge(tri[i + 1], tri[i + 2]);
        addEdge(tri[i + 2], tri[i]);
      }
      const Ctor = idx instanceof Uint32Array ? Uint32Array : Uint16Array;
      data.drawMode = 'lines';
      data.indices = new Ctor(edges);
      geo.markDirty();
    });
  }
  function renderSpec(spec: SceneSpec, warnings: string[] = [], meta: Record<string, unknown> = {}): DesignerStatus {
    if (!engine) throw new Error('引擎尚未就绪，请先 await NovaDesigner.ready');
    const report = buildScene(engine.world, spec);
    applyWireframeAsLines();
    rebuildControls();                            
    status = {
      ready: true,
      title: String(meta.title ?? spec.name ?? ''),
      meshes: report.meshes,
      lights: report.lights,
      objectCount: spec.nodes?.length ?? 0,
      warnings,
      layout: meta.layout ? String(meta.layout) : undefined,
      hue: meta.hue !== undefined ? Number(meta.hue) : undefined
    };
    return status;
  }
  const api: DesignerAPI = {
    ready: Promise.resolve(),
    get engine() { return engine; },
    get controls() { return controls; },
    loadScene(scene, meta = {}) {
      const conv = convertGeneratedScene(scene);
      return renderSpec(conv.spec, conv.warnings, {
        title: scene.title,
        layout: (scene as any).layout ?? meta.layout,
        hue: (scene as any).hue ?? meta.hue,
        ...meta
      });
    },
    loadSpec(spec) { return renderSpec(spec, [], {}); },
    setAutoSpin(enabled, speed = 0.4) {
      autoSpin = Boolean(enabled);
      spinSpeed = Number(speed) || 0.4;
      if (controls) { controls.autoRotate = autoSpin; controls.autoRotateSpeed = spinSpeed; }
    },
    resetCamera() {
      if (controls) controls.setViewFrame(new Vec3(0, 0.6, 0), Math.PI / 6, Math.PI / 3, 8);
    },
    screenshot(type = 'image/png', quality = 0.92) {
      const canvas = document.getElementById('scene') as HTMLCanvasElement | null;
      if (!canvas) return '';
      try { return canvas.toDataURL(type, quality); } catch { return ''; }
    },
    getStatus() { return { ...status }; }
  };
  api.ready = (async () => {
    try { installXiaomoVmm(); } catch (e) { console.warn('[NovaDesigner] VMM 安装跳过', e); }
    engine = createEngine({ canvasId: resolveCanvas(), antialias: true, maxPixelRatio: 2, frustumCulling: true });
    await engine.init();
    api.loadScene(DEFAULT_SCENE);
    engine.onPointer.push((e: any) => {
      if (e.type === 'pointerdown') { dragging = true; controls?.onPointerDown(e.x, e.y); }
      else if (e.type === 'pointermove' && dragging) controls?.onPointerMove(e.x, e.y);
      else if (e.type === 'pointerup') { dragging = false; controls?.onPointerUp(); }
      if (e.raw?.deltaY !== undefined) controls?.onWheel(e.raw.deltaY, e.raw.deltaMode ?? 0);
    });
    engine.onTouch.push((e: any) => {
      if (e.type === 'touchstart') controls?.onTouchStart(e.touches);
      else if (e.type === 'touchmove') controls?.onTouch(e.touches);
      else if (e.type === 'touchend' || e.type === 'touchcancel') controls?.onTouchEnd();
    });
    engine.onUpdate((dt: number) => controls?.update(dt));
    engine.start();
  })();
  return api;
}
try {
  window.NovaDesigner = boot();
} catch (err) {
  console.error('[NovaDesigner] 初始化失败', err);
}
