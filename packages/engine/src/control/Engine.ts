import {
  AssetManager,
  Camera,
  CameraNode,
  Clock,
  Color,
  CompositeDisposable,
  EventBus,
  EventChannel,
  Light,
  LightNode,
  Mesh,
  PlatformRegistry,
  Rect,
  RenderStats,
  Vec3,
  type IPlatform,
  type IRenderer,
  type RenderFrame,
  type RendererFactory,
  type RendererInitOptions,
  type GPUPreference
} from '@nova3d/core';
import { createPlatform, type CreatePlatformOptions } from '@nova3d/platform';
import { createWebGLRenderer } from '@nova3d/renderer-webgl';
import { RenderCollector } from '../pipeline/RenderCollector';
import { World } from './World';
import { assertXiaomoVmmInstalled } from './xiaomoVmm';
export interface EngineOptions {
  canvasId?: string;
  designWidth?: number;
  designHeight?: number;
  antialias?: boolean;
  alpha?: boolean;
  maxPixelRatio?: number;
  preferWebGL2?: boolean;
  powerPreference?: GPUPreference;
  frustumCulling?: boolean;
  fixedSize?: { width: number; height: number };
  sizeMode?: 'screen' | 'canvas';
  platform?: IPlatform;
  platformOptions?: CreatePlatformOptions;
  autoStart?: boolean;
  rendererFactory?: RendererFactory;
}
export interface EngineEvents {
  init: { backend: string };
  beforeUpdate: { deltaTime: number; elapsed: number };
  afterUpdate: { deltaTime: number; elapsed: number };
  beforeRender: { frame: RenderFrame };
  afterRender: { stats: RenderStats };
  resize: { width: number; height: number; pixelRatio: number };
  pause: Record<string, never>;
  resume: Record<string, never>;
  dispose: Record<string, never>;
}
export type UpdateCallback = (deltaTime: number, elapsedTime: number) => void;
export class Engine {
  readonly events = new EventBus<EngineEvents>();
  readonly clock = new Clock();
  readonly assets = new AssetManager();
  readonly world: World;
  private _renderer: IRenderer;
  private _platform: IPlatform;
  private _options: EngineOptions;
  private _collector = new RenderCollector();
  private _rafHandle = 0;
  private _running = false;
  private _paused = false;
  private _disposed = false;
  private _updateCallbacks = new Set<UpdateCallback>();
  private _pixelRatio = 1;
  private _cssWidth = 800;
  private _cssHeight = 600;
  private _frame: RenderFrame = {
    camera: null as any,
    lights: [],
    items: [],
    clearColor: null,
    width: 0,
    height: 0,
    pixelRatio: 1
  };
  private _extraCameras: Camera[] | null = null;
  private _glViewportRect = new Rect();
  constructor(options: EngineOptions = {}) {
    this._options = {
      antialias: true,
      alpha: false,
      maxPixelRatio: 2,
      preferWebGL2: true,
      frustumCulling: true,
      designWidth: 800,
      designHeight: 600,
      ...options
    };
    this._platform =
      options.platform ??
      createPlatform({
        ...(options.platformOptions ?? {}),
        ...(options.canvasId ? { canvasId: options.canvasId } : {})
      });
    PlatformRegistry.set(this._platform);
    this.assets.setLoaders({
      text: (url) => this._platform.loadText(url),
      arrayBuffer: (url) => this._platform.loadArrayBuffer(url),
      image: (url) => this._platform.loadImage(url)
    });
    this.world = new World();
    this._renderer = this._resolveRenderer();
  }
  private _resolveRenderer(): IRenderer {
    const factory: RendererFactory = this._options.rendererFactory ?? createWebGLRenderer();
    return factory({
      canvas: null,
      preferWebGL2: this._options.preferWebGL2,
      antialias: this._options.antialias,
      alpha: this._options.alpha,
      maxPixelRatio: this._options.maxPixelRatio
    });
  }
  get platform(): IPlatform {
    return this._platform;
  }
  get renderer(): IRenderer {
    return this._renderer;
  }
  get stats(): RenderStats {
    return this._renderer.stats;
  }
  get running(): boolean {
    return this._running && !this._paused;
  }
  get disposed(): boolean {
    return this._disposed;
  }
  async init(): Promise<this> {
    if (this._disposed) throw new Error('[Nova3D] 引擎已销毁，无法初始化');
    const canvas = await this._resolveCanvas();
    const initOptions: RendererInitOptions = {
      canvas: canvas.native,
      preferWebGL2: this._options.preferWebGL2,
      antialias: this._options.antialias,
      alpha: this._options.alpha,
      maxPixelRatio: this._options.maxPixelRatio,
      powerPreference: this._options.powerPreference
    };
    const ok = this._renderer.init(initOptions);
    if (!ok || !this._renderer.initialized) {
      throw new Error('[Nova3D] 渲染器初始化失败（当前环境可能不支持 WebGL）');
    }
    this._bindInput(canvas);
    this._bindResize();
    this._bindLifecycle();
    this.resize();
    this.events.emit('init', { backend: this._renderer.backendName });
    return this;
  }
  private async _resolveCanvas(): Promise<any> {
    const platform = this._platform;
    if (typeof (platform as any).resolveCanvas === 'function') {
      return await (platform as any).resolveCanvas();
    }
    const screen = platform.getScreen();
    return platform.getCanvas({
      canvasId: this._options.canvasId,
      width: screen.width,
      height: screen.height
    });
  }
  private _inputHandlers = new CompositeDisposable();
  readonly onTouch = new EventChannel<[any]>();
  readonly onPointer = new EventChannel<[any]>();
  readonly onKey = new EventChannel<['down' | 'up', string]>();
  private _lastCanvas: any = null;
  private _bindInput(canvas: any): void {
    this._lastCanvas = canvas;
    this._inputHandlers.add(this._platform.addTouchListener(canvas, (e) => {
      this.onTouch.emit(e);
    }));
    this._inputHandlers.add(this._platform.addPointerListener(canvas, (e) => {
      this.onPointer.emit(e);
    }));
    this._inputHandlers.add(this._platform.addKeyListener((type, code) => {
      this.onKey.emit(type, code);
    }));
  }
  resize(): void {
    const screen = this._platform.getScreen();
    const fixed = this._options.fixedSize;
    const canvas = this._lastCanvas ?? (this._platform.getCanvas() as any);
    const element = canvas?.native ?? canvas;
    if (this._options.sizeMode === 'canvas' && element && typeof element.clientWidth === 'number') {
      const cssWidth = element.clientWidth;
      const cssHeight = element.clientHeight;
      if (cssWidth <= 0 || cssHeight <= 0) return;
      this._cssWidth = cssWidth;
      this._cssHeight = cssHeight;
      this._pixelRatio = Math.min(screen.pixelRatio, this._options.maxPixelRatio ?? 2);
    } else {
      this._cssWidth = fixed?.width ?? screen.width;
      this._cssHeight = fixed?.height ?? screen.height;
      this._pixelRatio = Math.min(screen.pixelRatio, this._options.maxPixelRatio ?? 2);
      canvas?.setStyleSize?.(this._cssWidth, this._cssHeight);
    }
    this._renderer.resize(this._cssWidth, this._cssHeight, this._pixelRatio);
    const camera = this.world.mainCamera;
    if (camera) camera.setAspect(this._cssWidth / this._cssHeight);
    this.events.emit('resize', {
      width: this._cssWidth,
      height: this._cssHeight,
      pixelRatio: this._pixelRatio
    });
  }
  private _resizeHandler: (() => void) | null = null;
  private _canvasObserver: ResizeObserver | null = null;
  private _bindResize(): void {
    if (this._platform.kind !== 'web') return;
    if (typeof window === 'undefined') return;
    this._resizeHandler = () => this.resize();
    window.addEventListener('resize', this._resizeHandler);
    if (this._options.sizeMode === 'canvas' && typeof ResizeObserver === 'function') {
      const canvas = this._lastCanvas ?? (this._platform.getCanvas() as any);
      const element = canvas?.native ?? canvas;
      if (element instanceof Element) {
        this._canvasObserver = new ResizeObserver(() => this.resize());
        this._canvasObserver.observe(element);
      }
    }
  }
  private _unbindResize(): void {
    if (this._resizeHandler && typeof window !== 'undefined') {
      window.removeEventListener('resize', this._resizeHandler);
      this._resizeHandler = null;
    }
    if (this._canvasObserver) {
      this._canvasObserver.disconnect();
      this._canvasObserver = null;
    }
  }
  private _visibilityOff: (() => void) | null = null;
  private _bindLifecycle(): void {
    this._visibilityOff = this._platform.onVisibilityChange((visible) => {
      if (visible) {
        this.clock.resume(this._platform.now());
        this.resume();
      } else {
        this.pause();
      }
    });
  }
  onUpdate(cb: UpdateCallback): () => void {
    this._updateCallbacks.add(cb);
    return () => this._updateCallbacks.delete(cb);
  }
  start(): this {
    if (this._running || this._disposed) return this;
    this._running = true;
    this._paused = false;
    this.clock.start(this._platform.now());
    const loop = (timestamp: number) => {
      if (!this._running) return;
      this._rafHandle = this._platform.requestAnimationFrame(loop);
      if (this._paused) return;
      this._tick(timestamp);
    };
    this._rafHandle = this._platform.requestAnimationFrame(loop);
    return this;
  }
  stop(): this {
    this._running = false;
    if (this._rafHandle) {
      this._platform.cancelAnimationFrame(this._rafHandle);
      this._rafHandle = 0;
    }
    return this;
  }
  pause(): void {
    if (this._paused) return;
    this._paused = true;
    this.events.emit('pause', {});
  }
  resume(): void {
    if (!this._paused) return;
    this._paused = false;
    this.events.emit('resume', {});
  }
  private _tick(timestamp: number): void {
    const dt = this.clock.tick(timestamp);
    this.events.emit('beforeUpdate', { deltaTime: dt, elapsed: this.clock.elapsedTime });
    this.world.updateTransforms();
    for (const cb of this._updateCallbacks) {
      try {
        cb(dt, this.clock.elapsedTime);
      } catch (err) {
        this._platform.error('更新回调异常', err);
      }
    }
    this.events.emit('afterUpdate', { deltaTime: dt, elapsed: this.clock.elapsedTime });
    this._render();
  }
  renderOnce(): void {
    this.world.updateTransforms();
    this._render();
  }
  setViewportCameras(cameras: Camera[] | null): void {
    this._extraCameras = cameras;
  }
  get viewportCameras(): Camera[] {
    return this._extraCameras ?? [];
  }
  private _render(): void {
    const cameraNode = this.world.mainCameraNode;
    if (!cameraNode) return;
    const camera = cameraNode.camera;
    camera.setAspect(this._cssWidth / this._cssHeight);
    camera.updateFromWorldMatrix(cameraNode.worldMatrix);
    const items = this._collector.collect(
      this.world.root,
      camera,
      this._options.frustumCulling ?? true
    );
    const frame = this._frame;
    frame.camera = camera;
    frame.lights = this.world.collectLights();
    frame.items = items;
    frame.clearColor = this.world.clearColor;
    frame.width = this._cssWidth;
    frame.height = this._cssHeight;
    frame.pixelRatio = this._pixelRatio;
    this.events.emit('beforeRender', { frame });
    this._renderer.render(frame);
    if (this._extraCameras && this._extraCameras.length > 0) {
      const mainStats = { ...this._renderer.stats };
      for (const extra of this._extraCameras) {
        if (!extra.viewport.width || !extra.viewport.height) continue;
        frame.camera = extra;
        frame.items = this._collector.collect(
          this.world.root,
          extra,
          this._options.frustumCulling ?? true
        );
        const r = this._glViewportRect.set(
          Math.floor(extra.viewport.x * this._cssWidth * this._pixelRatio),
          Math.floor(extra.viewport.y * this._cssHeight * this._pixelRatio),
          Math.floor(extra.viewport.width * this._cssWidth * this._pixelRatio),
          Math.floor(extra.viewport.height * this._cssHeight * this._pixelRatio)
        );
        this._renderer.setScissor(r);
        this._renderer.render(frame);
        mainStats.drawCalls += this._renderer.stats.drawCalls;
        mainStats.triangles += this._renderer.stats.triangles;
        mainStats.culled += this._renderer.stats.culled;
      }
      this._renderer.setScissor(null);
      this._renderer.stats.drawCalls = mainStats.drawCalls;
      this._renderer.stats.triangles = mainStats.triangles;
      this._renderer.stats.culled = mainStats.culled;
    }
    this.events.emit('afterRender', { stats: this._renderer.stats });
  }
  createDefaultScene(options: {
    fov?: number;
    near?: number;
    far?: number;
    position?: Vec3;
    target?: Vec3;
  } = {}): CameraNode {
    const camera = new Camera('MainCamera');
    camera.setPerspective(
      options.fov ?? 50,
      options.near ?? 0.1,
      options.far ?? 1000
    );
    const cameraNode = new CameraNode(camera, 'MainCamera');
    const pos = options.position ?? new Vec3(3, 3, 5);
    cameraNode.transform.position.copy(pos);
    if (options.target) {
      cameraNode.transform.lookAt(options.target);
    } else {
      cameraNode.transform.lookAt(new Vec3(0, 0, 0));
    }
    this.world.setMainCamera(cameraNode);
    this.world.ambientColor = Color.fromString('#ffffff');
    this.world.ambientIntensity = 0.25;
    const sun = Light.directional('#ffffff', 1.6);
    const sunNode = new LightNode(sun, 'Sun');
    sunNode.transform.setEuler(-45, 35, 0);
    this.world.addLight(sunNode);
    return cameraNode;
  }
  addMesh(mesh: Mesh): Mesh {
    this.world.root.add(mesh);
    return mesh;
  }
  dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    this.stop();
    this.events.emit('dispose', {});
    this._inputHandlers.dispose();
    this._unbindResize();
    this._visibilityOff?.();
    this._updateCallbacks.clear();
    this.onTouch.clear();
    this.onPointer.clear();
    this.onKey.clear();
    this.world.dispose();
    this.assets.clear();
    this._renderer.disposeAll();
    this.events.clear();
    PlatformRegistry.clear();
  }
}
export function createEngine(options?: EngineOptions): Engine {
  assertXiaomoVmmInstalled();
  return new Engine(options);
}