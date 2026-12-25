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
  type Engine,
  type WebGLRenderer
} from '@nova3d/engine';
export function createGridGeometry(size: number, step: number): Geometry {
  const positions: number[] = [];
  for (let offset = -size; offset <= size; offset += step) {
    positions.push(-size, 0, offset, size, 0, offset);
    positions.push(offset, 0, -size, offset, 0, size);
  }
  const vertexCount = positions.length / 3;
  const normals = new Float32Array(vertexCount * 3);
  for (let index = 0; index < vertexCount; index++) normals[index * 3 + 1] = 1;
  return new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array(positions) },
      normal: { size: 3, data: normals },
      uv: { size: 2, data: new Float32Array(vertexCount * 2) }
    },
    drawMode: 'lines'
  });
}
export function hslToColor(hue: number, saturation: number, lightness: number): Color {
  const h = ((hue % 360) + 360) % 360 / 360;
  const s = saturation / 100;
  const l = lightness / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const segment = h * 6;
  const x = chroma * (1 - Math.abs((segment % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (segment < 1) [r, g, b] = [chroma, x, 0];
  else if (segment < 2) [r, g, b] = [x, chroma, 0];
  else if (segment < 3) [r, g, b] = [0, chroma, x];
  else if (segment < 4) [r, g, b] = [0, x, chroma];
  else if (segment < 5) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];
  const match = l - chroma / 2;
  return new Color(r + match, g + match, b + match);
}
export function shortGPUName(renderer: string): string {
  const cleaned = renderer
    .replace(/ANGLE\s*\(/gi, '')
    .replace(/Direct3D11 vs_5_0 ps_5_0/gi, '')
    .replace(/,\s*driver.*$/i, '')
    .replace(/\)$/, '')
    .trim();
  return cleaned.length > 28 ? `${cleaned.slice(0, 27)}…` : cleaned;
}
export interface StageEnvironment {
  ground: Mesh;
  minorGrid: Mesh;
  majorGrid: Mesh;
}
export function createStageEnvironment(engine: Engine): StageEnvironment {
  const ground = new Mesh(
    GeometryFactory.plane(60, 60, 1, 1),
    new Material({ name: 'GeneratedGround', metallic: 0.05, roughness: 0.95 }),
    'GeneratedGround'
  );
  ground.transform.position.set(0, -0.03, 0);
  engine.addMesh(ground);
  const minorGrid = new Mesh(
    createGridGeometry(40, 1),
    new Material({
      name: 'PerspectiveGridMinor',
      baseColor: '#1A2636',
      emissive: '#0E1622',
      emissiveIntensity: 0.1,
      metallic: 0,
      roughness: 1,
      opacity: 0.08,
      alphaMode: 'blend',
      depthWrite: false
    }),
    'PerspectiveGridMinor'
  );
  minorGrid.renderOrder = 2;
  engine.addMesh(minorGrid);
  const majorGrid = new Mesh(
    createGridGeometry(40, 5),
    new Material({
      name: 'PerspectiveGridMajor',
      baseColor: '#2A3D52',
      emissive: '#162536',
      emissiveIntensity: 0.16,
      metallic: 0,
      roughness: 1,
      opacity: 0.16,
      alphaMode: 'blend',
      depthWrite: false
    }),
    'PerspectiveGridMajor'
  );
  majorGrid.renderOrder = 3;
  engine.addMesh(majorGrid);
  return { ground, minorGrid, majorGrid };
}
export interface AxesHelper {
  x: Mesh;
  y: Mesh;
  z: Mesh;
  meshes: Mesh[];
}
export function createAxesHelper(engine: Engine, length = 3): AxesHelper {
  function axis(name: string, color: string, end: [number, number, number]): Mesh {
    const geometry = new Geometry({
      attributes: {
        position: { size: 3, data: new Float32Array([0, 0, 0, end[0], end[1], end[2]]) },
        normal: { size: 3, data: new Float32Array([0, 1, 0, 0, 1, 0]) },
        uv: { size: 2, data: new Float32Array(4) }
      },
      drawMode: 'lines'
    });
    const mesh = new Mesh(
      geometry,
      new Material({
        name,
        baseColor: color,
        emissive: color,
        emissiveIntensity: 1.4,
        metallic: 0,
        roughness: 1,
        opacity: 0.95,
        alphaMode: 'blend',
        depthWrite: false
      }),
      name
    );
    mesh.renderOrder = 4;
    engine.addMesh(mesh);
    return mesh;
  }
  const x = axis('AxisX', '#FF4D4F', [length, 0, 0]);
  const y = axis('AxisY', '#52C41A', [0, length, 0]);
  const z = axis('AxisZ', '#4A8CFF', [0, 0, length]);
  return { x, y, z, meshes: [x, y, z] };
}
export function createLogoBillboard(engine: Engine, position = new Vec3(0, 2.6, -4.2), width = 5.4): Mesh {
  const aspect = 261 / 297;
  const height = width * aspect;
  const material = new Material({
    name: 'Nova3DLogoBillboard',
    type: 'standard',
    baseColor: new Color(1, 1, 1),
    metallic: 0,
    roughness: 1,
    emissive: new Color(1, 1, 1),
    emissiveIntensity: 1,
    opacity: 1,
    alphaMode: 'blend',
    alphaCutoff: 0.5,
    side: 'double',
    depthWrite: false
  });
  const mesh = new Mesh(
    GeometryFactory.plane(width, height, 1, 1),
    material,
    'Nova3DLogoBillboard'
  );
  mesh.transform.setEuler(-90, 0, 0);
  mesh.transform.position.copy(position);
  mesh.renderOrder = 4;
  engine.addMesh(mesh);
  const image = new Image();
  image.onload = () => {
    try {
      const texture = (engine.renderer as WebGLRenderer).createTexture().fromImage(image, {
        flipY: true,
        wrap: 'clamp',
        filter: 'linear',
        generateMipmaps: false,
        srgb: true
      });
      material.baseColorTexture = texture;
    } catch {
      material.baseColorTexture = undefined;
    }
  };
  image.src = './nova3d-logo-white.png';
  return mesh;
}
export function paintModelWhite(meshes: Mesh[]): number {
  let count = 0;
  for (const mesh of meshes) {
    const material = mesh.material;
    if (!material) continue;
    material.baseColorTexture = undefined;
    material.metallicRoughnessTexture = undefined;
    material.normalTexture = undefined;
    material.emissiveTexture = undefined;
    material.baseColor = new Color(1, 1, 1);
    material.metallic = 0;
    material.roughness = 1;
    material.emissive = new Color(1, 1, 1);
    material.emissiveIntensity = 1;
    count++;
  }
  return count;
}
export interface MeshMotion {
  mesh: Mesh;
  index: number;
  targetPosition: Vec3;
  targetScale: Vec3;
  basePosition: Vec3;
  baseRotation: Vec3;
  mode: 'procedural' | 'generated';
  animation: 'static' | 'float' | 'spin' | 'orbit';
  phase: number;
}
export interface MeshPool {
  motions: MeshMotion[];
  contactShadows: Mesh[];
  shadowMaterial: Material;
}
export function createMeshPool(engine: Engine, geometries: Geometry[], capacity: number): MeshPool {
  const motions: MeshMotion[] = [];
  const contactShadows: Mesh[] = [];
  const shadowGeometry = GeometryFactory.cylinder(0.5, 0.5, 0.01, 24);
  const shadowMaterial = new Material({
    name: 'ContactShadow',
    type: 'unlit',
    baseColor: '#000000',
    opacity: 0.28,
    alphaMode: 'blend',
    depthWrite: false
  });
  for (let index = 0; index < capacity; index++) {
    const mesh = new Mesh(geometries[index % geometries.length], new Material({
      name: `GeneratedObject_${index}`,
      metallic: 0.4,
      roughness: 0.4
    }), `GeneratedObject_${index}`);
    engine.addMesh(mesh);
    const shadow = new Mesh(shadowGeometry, shadowMaterial, `ContactShadow_${index}`);
    shadow.visible = false;
    shadow.renderOrder = 1;
    engine.addMesh(shadow);
    contactShadows.push(shadow);
    motions.push({
      mesh,
      index,
      targetPosition: new Vec3(),
      targetScale: new Vec3(1, 1, 1),
      basePosition: new Vec3(),
      baseRotation: new Vec3(),
      mode: 'procedural',
      animation: 'static',
      phase: index * 0.7
    });
  }
  return { motions, contactShadows, shadowMaterial };
}
export function updateContactShadow(mesh: Mesh, shadow: Mesh, shadowVisible: boolean): void {
  const scale = mesh.transform.scale;
  const grounded = mesh.transform.position.y - scale.y / 2 <= 0.4;
  shadow.visible = mesh.visible && shadowVisible && grounded && scale.y >= 0.35;
  if (!shadow.visible) return;
  shadow.transform.position.set(mesh.transform.position.x, 0.012, mesh.transform.position.z);
  shadow.transform.scale.set(
    Math.max(0.3, Math.min(4.6, scale.x * 1.18)),
    1,
    Math.max(0.3, Math.min(4.6, scale.z * 1.18))
  );
}
export type PaneKey = 'main' | 'top' | 'front' | 'left';
export interface QuadView {
  readonly enabled: boolean;
  toggle(enabled: boolean): void;
  paneAt(x: number, y: number): PaneKey;
  controlsAt(x: number, y: number): OrbitControls;
  currentControls(): OrbitControls;
  refreshSatelliteCameras(deltaTime: number, advance: boolean): void;
}
export function createQuadView(engine: Engine, canvas: HTMLCanvasElement, cameraNode: CameraNode, mainControls: OrbitControls, overlayId: string): QuadView {
  const satelliteControlOptions = {
    target: new Vec3(0, 0.9, 0),
    distance: 8,
    enableDamping: true,
    minDistance: 3,
    maxDistance: 60
  };
  const satelliteNodes = {
    top: new CameraNode(new Camera('ViewTop'), 'ViewTop'),
    front: new CameraNode(new Camera('ViewFront'), 'ViewFront'),
    left: new CameraNode(new Camera('ViewLeft'), 'ViewLeft')
  };
  const satelliteControls = {
    top: new OrbitControls(satelliteNodes.top, satelliteControlOptions),
    front: new OrbitControls(satelliteNodes.front, satelliteControlOptions),
    left: new OrbitControls(satelliteNodes.left, satelliteControlOptions)
  };
  satelliteControls.top.setView('top');
  satelliteControls.front.setView('front');
  satelliteControls.left.setView('left');
  const overlay = document.getElementById(overlayId);
  const quadCells = overlay ? Array.from(overlay.querySelectorAll<HTMLElement>('.quad-cell')) : [];
  let quadViewEnabled = false;
  let activePane: PaneKey = 'main';
  const paneControls: Record<PaneKey, OrbitControls> = {
    main: mainControls,
    top: satelliteControls.top,
    front: satelliteControls.front,
    left: satelliteControls.left
  };
  function setActivePane(pane: PaneKey): void {
    activePane = pane;
    overlay?.classList.toggle('show', quadViewEnabled);
    for (const cell of quadCells) {
      cell.classList.toggle('active', cell.dataset.pane === pane);
    }
  }
  function refreshSatelliteCameras(deltaTime: number, advance: boolean): void {
    const aspect = (canvas.clientWidth || 1) / Math.max(1, canvas.clientHeight);
    for (const key of ['top', 'front', 'left'] as const) {
      const orbit = satelliteControls[key];
      if (advance) orbit.update(deltaTime);
      const node = orbit.cameraNode;
      node.updateWorldMatrix(null);
      const cam = node.camera;
      cam.setAspect(aspect);
      cam.setOrthographic(orbit.distance * 1.35, cam.near, cam.far);
      cam.updateFromWorldMatrix(node.worldMatrix);
    }
  }
  function applyQuadViewLayout(): void {
    const mainCamera = cameraNode.camera;
    const hiddenViewport = { x: 0, y: 0, width: 0, height: 0 };
    mainCamera.viewport = quadViewEnabled
      ? { x: 0.5, y: 0.5, width: 0.5, height: 0.5 }
      : { x: 0, y: 0, width: 1, height: 1 };
    satelliteNodes.top.camera.viewport = quadViewEnabled
      ? { x: 0, y: 0.5, width: 0.5, height: 0.5 }
      : hiddenViewport;
    satelliteNodes.front.camera.viewport = quadViewEnabled
      ? { x: 0, y: 0, width: 0.5, height: 0.5 }
      : hiddenViewport;
    satelliteNodes.left.camera.viewport = quadViewEnabled
      ? { x: 0.5, y: 0, width: 0.5, height: 0.5 }
      : hiddenViewport;
    engine.setViewportCameras(
      quadViewEnabled
        ? [satelliteNodes.top.camera, satelliteNodes.front.camera, satelliteNodes.left.camera]
        : null
    );
    setActivePane(quadViewEnabled ? activePane : 'main');
    if (quadViewEnabled) refreshSatelliteCameras(0, false);
  }
  function paneAt(x: number, y: number): PaneKey {
    if (!quadViewEnabled) return 'main';
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const onLeft = x < width / 2;
    const onTop = y < height / 2;
    if (onTop) return onLeft ? 'top' : 'main';
    return onLeft ? 'front' : 'left';
  }
  return {
    get enabled() { return quadViewEnabled; },
    toggle(enabled) {
      quadViewEnabled = enabled;
      applyQuadViewLayout();
    },
    paneAt,
    controlsAt(x, y) {
      if (!quadViewEnabled) return mainControls;
      const pane = paneAt(x, y);
      if (pane !== activePane) setActivePane(pane);
      return paneControls[pane];
    },
    currentControls() {
      return quadViewEnabled ? paneControls[activePane] : mainControls;
    },
    refreshSatelliteCameras
  };
}
interface PointerEventLike {
  type: string;
  x: number;
  y: number;
  raw?: { deltaY?: number; deltaMode?: number };
}
interface TouchEventLike {
  type: string;
  touches?: Array<{ x: number; y: number }>;
}
export interface ViewportControlOptions {
  wheelScope?: 'window' | 'canvas';
}
export function bindViewportControls(
  engine: Engine,
  canvas: HTMLCanvasElement,
  controlsAt: (x: number, y: number) => OrbitControls,
  currentControls: () => OrbitControls,
  options: ViewportControlOptions = {}
): void {
  const wheelScope = options.wheelScope ?? 'window';
  let dragging = false;
  let active: OrbitControls | null = null;
  let cursorOwned = false;
  engine.onPointer.push((event: PointerEventLike) => {
    switch (event.type) {
      case 'pointerdown':
        active = controlsAt(event.x, event.y);
        dragging = true;
        active.onPointerDown(event.x, event.y);
        if (active.enabled && !cursorOwned) {
          canvas.style.cursor = 'grabbing';
          cursorOwned = true;
        }
        break;
      case 'pointermove':
        if (dragging) active?.onPointerMove(event.x, event.y);
        break;
      case 'pointerup':
        dragging = false;
        active?.onPointerUp();
        if (cursorOwned) {
          canvas.style.cursor = 'default';
          cursorOwned = false;
        }
        break;
    }
    if (event.raw?.deltaY !== undefined) {
      controlsAt(event.x, event.y).onWheel(event.raw.deltaY, event.raw.deltaMode ?? 0);
    }
  });
  if (wheelScope === 'canvas') {
  } else {
    window.addEventListener('wheel', (event: WheelEvent) => {
      if (event.target === canvas || event.deltaY === 0) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable], .no-orbit-wheel')) return;
      event.preventDefault();
      currentControls().onWheel(event.deltaY, event.deltaMode);
    }, { passive: false });
  }
  engine.onTouch.push((event: TouchEventLike) => {
    switch (event.type) {
      case 'touchstart': {
        const point = event.touches?.[0];
        active = point ? controlsAt(point.x, point.y) : currentControls();
        if (event.touches) active.onTouchStart(event.touches);
        break;
      }
      case 'touchmove':
        if (event.touches) active?.onTouch(event.touches);
        break;
      case 'touchend':
      case 'touchcancel':
        active?.onTouchEnd();
        break;
    }
  });
  engine.onKey.push((type: string, code: string) => {
    const focused = document.activeElement;
    const editing = focused instanceof HTMLInputElement || focused instanceof HTMLTextAreaElement;
    if (type === 'down' && code === 'Space' && !editing) {
      const target = currentControls();
      target.autoRotate = !target.autoRotate;
    }
  });
}
export function updateHud(engine: Engine, gpuBadge: string, hudId = 'hud'): void {
  const hud = document.getElementById(hudId);
  if (!hud) return;
  const stats = engine.stats;
  hud.textContent =
    `FPS ${engine.clock.fps.toFixed(0)}  |  绘制 ${stats.drawCalls}  |  三角面 ${stats.triangles}  |  ` +
    `GPU 对象 ${stats.gpuObjects}  |  WebGL${engine.renderer.capabilities.glVersion}  |  ${gpuBadge}`;
}
export function gpuBadgeInfo(engine: Engine): string {
  const gpuInfo = engine.renderer.capabilities.gpu;
  if (!gpuInfo) return 'GPU ?';
  const kind = gpuInfo.kind ?? 'unknown';
  const label = kind === 'discrete' ? '独显' : kind === 'integrated' ? '集显' : kind === 'software' ? '⚠ 软件' : 'GPU';
  const hudEl = document.getElementById('hud');
  if (hudEl) {
    hudEl.title = `${gpuInfo.vendor} / ${gpuInfo.renderer}\n` +
      `软件渲染: ${gpuInfo.software ? '是' : '否'}` +
      (kind === 'discrete' ? '' : '\n⚠ Windows 下网页无法强制切卡，运行 npm run gpu:high 并重启浏览器可强制用独显');
  }
  return `${label} ${shortGPUName(gpuInfo.renderer)}`;
}
