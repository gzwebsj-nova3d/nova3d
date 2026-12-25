import {
  Camera,
  Color,
  GeometryFactory,
  Light,
  LightNode,
  Material,
  Mesh,
  CameraNode,
  OrbitControls,
  Vec3,
  Geometry,
  createEngine,
  installXiaomoVmm,
  projectSceneToMeshPool,
  type WebGLRenderer,
  type GPUPreference,
  type CameraMotionMode
} from '@nova3d/engine';
import type {
  GeneratedScene,
  GeneratedSceneObject,
  SceneAnimation,
  SceneGeometry,
  SceneGenerationParams,
  SceneGenerationResult,
  SceneModelProvider
} from '@nova3d/xiaomo';
import { loadGltf, type LoadedGltf } from './gltfLoader';
import { setupGalleryPanel } from './gallery';
import { setupMeshEditorPanel, type MeshEditor } from './meshEditor';
import { setupLayersPanel, type LayerItem, type LayersPanel } from './layers';
import { setupPosterPanel } from './poster';
import { setupCodeEditorPanel } from './codeEditor';
import { setupMaterialManager } from './materialManager';
import { setupScenePanel } from './scenePanel';
import { classifySceneMaterial, getSceneTexture, sceneTextureTiling, type SceneTextureKind } from './sceneTextures';
import { setupAlgorithmMode } from './algorithmMode';
import { setupLensPanel } from './lens';
import { setupRadialMenu } from './radialMenu';
import { createBrandScene } from './brandScene';
import { createAxesHelper, createGridGeometry, createLogoBillboard, hslToColor, paintModelWhite, shortGPUName } from './viewportKit';
import { installModelRasterBridge } from './modelRaster';
import { installSpatialBridge } from './spatialBridge';
import { installPhotoMotionBridge } from './photoMotionBridge';
import { installModelDeformBridge } from './modelDeformBridge';
import { installSelectionTools } from './selectionTools';
import { installBrushTools } from './brushTools';
import { installTransformGizmo } from './transformGizmo';
import { installSculptBrush, bindSculptPanel, type SculptBrush } from './sculptBrush';
import { installRigTools, bindRigPanel, type RigManager } from './rigTools';
import { installRoughcastPlugin } from './plugins/roughcastPlugin';
import { installLlmChat } from './llmChat';
import { installNeuralPanel } from './neuralBridge';
import { installParticlePlugin } from './plugins/particlePlugin';
import { installPointCloudFxPlugin } from './plugins/pointCloudFxPlugin';
import { installDdpdmPlugin } from './plugins/ddpdmPlugin';
import { installHairPlugin } from './plugins/hairPlugin';
import {
  resolveInitialGPUPreference,
  showGPUOnboarding,
  restartGPUOnboarding,
  probeGPU
} from './gpuOnboarding';
import { classifyGPU, gpuKindLabel, type GPUKind } from '@nova3d/engine';
const MAX_GENERATED_MESHES = 128;
interface MeshMotion {
  mesh: Mesh;
  index: number;
  targetPosition: Vec3;
  targetScale: Vec3;
  basePosition: Vec3;
  baseRotation: Vec3;
  mode: 'procedural' | 'generated';
  animation: SceneAnimation;
  phase: number;
}
const defaultParams: SceneGenerationParams = {
  hue: 218,
  accentHue: 286,
  objectCount: 9,
  orbitRadius: 2.45,
  objectScale: 1,
  animationSpeed: 0.8,
  metallic: 0.55,
  roughness: 0.35,
  cameraDistance: 7.2,
  layout: 'orbital',
  phase: 0
};
async function main(powerPreference: GPUPreference) {
  const canvas = document.getElementById('scene') as HTMLCanvasElement;
  const promptInput = document.getElementById('prompt') as HTMLInputElement;
  const modelProvider = document.getElementById('model-provider') as HTMLSelectElement;
  const remoteSettings = document.getElementById('remote-settings') as HTMLDetailsElement;
  const remoteUrlInput = document.getElementById('remote-url') as HTMLInputElement;
  const remoteModelInput = document.getElementById('remote-model') as HTMLInputElement;
  const remoteApiKeyInput = document.getElementById('remote-api-key') as HTMLInputElement;
  const remoteTimeoutInput = document.getElementById('remote-timeout') as HTMLInputElement;
  const conceptSettings = document.getElementById('concept-settings') as HTMLDetailsElement;
  const conceptUrlInput = document.getElementById('concept-url') as HTMLInputElement;
  const conceptLoraInput = document.getElementById('concept-lora') as HTMLInputElement;
  const conceptStrengthInput = document.getElementById('concept-strength') as HTMLInputElement;
  const conceptStepsInput = document.getElementById('concept-steps') as HTMLInputElement;
  const conceptPreview = document.getElementById('concept-preview') as HTMLImageElement;
  const ambientLightInput = document.getElementById('ambient-light') as HTMLInputElement;
  const keyLightInput = document.getElementById('key-light') as HTMLInputElement;
  const lightAngleInput = document.getElementById('light-angle') as HTMLInputElement;
  const pointLightInput = document.getElementById('point-light') as HTMLInputElement;
  const shadowStrengthInput = document.getElementById('shadow-strength') as HTMLInputElement;
  const exposureInput = document.getElementById('exposure') as HTMLInputElement;
  const envIntensityInput = document.getElementById('env-intensity') as HTMLInputElement;
  const realShadowInput = document.getElementById('real-shadow-strength') as HTMLInputElement;
  const aoIntensityInput = document.getElementById('ao-intensity') as HTMLInputElement;
  const reflectionInput = document.getElementById('reflection-strength') as HTMLInputElement;
  const xrayToggle = document.getElementById('xray-toggle') as HTMLInputElement;
  const normalToggle = document.getElementById('normal-toggle') as HTMLInputElement;
  const algorithmToggle = document.getElementById('algorithm-toggle') as HTMLButtonElement;
  const modelFileInput = document.getElementById('model-file') as HTMLInputElement;
  const modelUrlInput = document.getElementById('model-url') as HTMLInputElement;
  const loadModelButton = document.getElementById('load-model') as HTMLButtonElement;
  const modelRotateInput = document.getElementById('model-rotate') as HTMLInputElement;
  const generateButton = document.getElementById('generate') as HTMLButtonElement;
  const generateForm = document.getElementById('generate-form') as HTMLFormElement;
  const status = document.getElementById('generation-status') as HTMLDivElement;
  const modelDownload = document.getElementById('model-download') as HTMLAnchorElement;
  const reverseImageInput = document.getElementById('reverse-image-file') as HTMLInputElement;
  const reverseVisionModelInput = document.getElementById('reverse-vision-model') as HTMLInputElement;
  const reverseLocalVisionInput = document.getElementById('reverse-local-vision') as HTMLInputElement;
  const reverseInteriorSceneInput = document.getElementById('reverse-interior-scene') as HTMLInputElement | null;
  const reversePreview = document.getElementById('reverse-preview') as HTMLImageElement;
  const reverseGenerateButton = document.getElementById('reverse-generate') as HTMLButtonElement;
  const t2iPromptInput = document.getElementById('t2i-prompt') as HTMLInputElement | null;
  const t2iModelInput = document.getElementById('t2i-model') as HTMLInputElement | null;
  const t2iGenerateButton = document.getElementById('t2i-generate') as HTMLButtonElement | null;
  const remoteModelList = document.getElementById('remote-model-list') as HTMLDataListElement | null;
  const remoteTokeasePresetButton = document.getElementById('remote-tokease-preset') as HTMLButtonElement | null;
  const remoteFetchModelsButton = document.getElementById('remote-fetch-models') as HTMLButtonElement | null;
  const mesh3dProviderSelect = document.getElementById('mesh3d-provider') as HTMLSelectElement | null;
  const tripoApiKeyInput = document.getElementById('tripo-api-key') as HTMLInputElement | null;
  const tripoModelInput = document.getElementById('tripo-model') as HTMLInputElement | null;
  const hunyuanApiKeyInput = document.getElementById('hunyuan-api-key') as HTMLInputElement | null;
  const hunyuanModelInput = document.getElementById('hunyuan-model') as HTMLInputElement | null;
  const cameraMotionToggle = document.getElementById('camera-motion-toggle') as HTMLInputElement | null;
  const cameraMotionModeSelect = document.getElementById('camera-motion-mode') as HTMLSelectElement | null;
  if (
    !canvas || !promptInput || !modelProvider || !remoteSettings || !remoteUrlInput || !remoteModelInput ||
    !remoteApiKeyInput || !remoteTimeoutInput || !conceptSettings || !conceptUrlInput || !conceptLoraInput ||
    !conceptStrengthInput || !conceptStepsInput || !conceptPreview || !ambientLightInput || !keyLightInput ||
    !lightAngleInput || !pointLightInput || !shadowStrengthInput || !exposureInput || !envIntensityInput ||
    !realShadowInput || !aoIntensityInput || !reflectionInput || !xrayToggle || !normalToggle || !algorithmToggle || !modelFileInput || !modelUrlInput ||
    !loadModelButton || !modelRotateInput || !generateButton || !generateForm || !status || !modelDownload ||
    !reverseImageInput || !reverseVisionModelInput || !reverseLocalVisionInput || !reversePreview || !reverseGenerateButton
  ) {
    throw new Error('找不到生成式渲染控制元素');
  }
  installXiaomoVmm();
  const engine = createEngine({
    canvasId: 'scene',
    antialias: true,
    maxPixelRatio: 2,
    frustumCulling: true,
    powerPreference
  });
  await engine.init();
  const cameraNode = engine.createDefaultScene({
    fov: 45,
    position: new Vec3(4, 3.4, 6),
    target: new Vec3(0, 0.8, 0)
  });
  const controls = new OrbitControls(cameraNode, {
    target: new Vec3(0, 0.9, 0),
    distance: defaultParams.cameraDistance,
    polar: Math.PI / 3.1,
    azimuth: Math.PI / 5,
    enableDamping: true,
    minDistance: 3,
    maxDistance: 60
  });
  type PaneKey = 'main' | 'top' | 'front' | 'left';
  const satelliteControlOptions = {
    target: new Vec3(0, 0.9, 0),
    distance: defaultParams.cameraDistance,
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
  let quadViewEnabled = false;
  let activePane: PaneKey = 'main';
  const paneControls: Record<PaneKey, OrbitControls> = {
    main: controls,
    top: satelliteControls.top,
    front: satelliteControls.front,
    left: satelliteControls.left
  };
  const quadOverlay = document.getElementById('quad-overlay');
  const quadCells = quadOverlay
    ? Array.from(quadOverlay.querySelectorAll<HTMLElement>('.quad-cell'))
    : [];
  function paneAt(x: number, y: number): PaneKey {
    if (!quadViewEnabled) return 'main';
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const onLeft = x < width / 2;
    const onTop = y < height / 2;
    if (onTop) return onLeft ? 'top' : 'main';
    return onLeft ? 'front' : 'left';
  }
  function setActivePane(pane: PaneKey): void {
    activePane = pane;
    quadOverlay?.classList.toggle('show', quadViewEnabled);
    for (const cell of quadCells) {
      cell.classList.toggle('active', cell.dataset.pane === pane);
    }
  }
  function controlsAt(x: number, y: number): OrbitControls {
    if (!quadViewEnabled) return controls;
    const pane = paneAt(x, y);
    if (pane !== activePane) setActivePane(pane);
    return paneControls[pane];
  }
  function currentControls(): OrbitControls {
    return quadViewEnabled ? paneControls[activePane] : controls;
  }
  const keyLight = Light.directional('#FFF1D6', 2.2);
  const keyLightNode = new LightNode(keyLight, 'GeneratedKeyLight');
  keyLightNode.transform.position.set(4.9, 7, 3.4);
  keyLightNode.transform.lookAt(new Vec3(0, 0, 0));
  engine.world.addLight(keyLightNode);
  const boxGeometry = GeometryFactory.box({ width: 1.05, height: 1.05, depth: 1.05 });
  const roundedBoxGeometry = GeometryFactory.roundedBox({
    width: 1.05,
    height: 1.05,
    depth: 1.05,
    radius: 0.05,
    segments: 3
  });
  const flatPyramidGeometry = GeometryFactory.flatNormals(GeometryFactory.cone(0.5, 1.05, 4));
  const geometries: Geometry[] = [
    roundedBoxGeometry,
    GeometryFactory.sphere(0.52, 28, 18),
    GeometryFactory.icosphere(0.52),
    GeometryFactory.capsule(0.35, 0.3, 4, 10),
    GeometryFactory.cylinder(0.5, 0.5, 1, 28),
    GeometryFactory.cone(0.5, 1.05, 28),
    GeometryFactory.torus(0.4, 0.13, 10, 40),
    flatPyramidGeometry,
    GeometryFactory.wedge(1.05, 1.05, 1.05),
    GeometryFactory.ribbon(10)
  ];
  const geometryByKind: Record<SceneGeometry, Geometry> = {
    box: boxGeometry,
    sphere: geometries[1],
    icosphere: geometries[2],
    capsule: geometries[3],
    cylinder: geometries[4],
    cone: geometries[5],
    torus: geometries[6],
    pyramid: geometries[7],
    wedge: geometries[8],
    ribbon: geometries[9]
  };
  const SOLID_MIN_SIDE = 0.2;
  const SOLID_MAX_ASPECT = 8;
  function resolveSceneGeometry(object: GeneratedSceneObject): Geometry {
    if (object.geometry === 'box') {
      const sides = object.scale.map((value) => Math.abs(value));
      const minSide = Math.min(...sides);
      const maxSide = Math.max(...sides);
      const solid = minSide >= SOLID_MIN_SIDE && maxSide / Math.max(minSide, 1e-4) <= SOLID_MAX_ASPECT;
      return solid ? roundedBoxGeometry : boxGeometry;
    }
    if (object.geometry === 'pyramid') return flatPyramidGeometry;
    return geometryByKind[object.geometry];
  }
  const coreMesh = new Mesh(geometries[0], new Material({
    name: 'GeneratedCore',
    metallic: 0.9,
    roughness: 0.2
  }), 'GeneratedCore');
  coreMesh.transform.position.set(0, 0.9, 0);
  engine.addMesh(coreMesh);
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
  for (let index = 0; index < MAX_GENERATED_MESHES; index++) {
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
  const coreShadow = new Mesh(shadowGeometry, shadowMaterial, 'CoreContactShadow');
  coreShadow.visible = false;
  coreShadow.renderOrder = 1;
  engine.addMesh(coreShadow);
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
  createAxesHelper(engine);
  const ring = new Mesh(
    GeometryFactory.torus(1.9, 0.045, 10, 64),
    new Material({ name: 'GeneratedRing', metallic: 1, roughness: 0.25 }),
    'GeneratedRing'
  );
  ring.transform.position.set(0, 0.9, 0);
  engine.addMesh(ring);
  const pointLight = Light.point('#7aa2ff', 14, 9);
  const pointNode = new LightNode(pointLight, 'GeneratedMovingLight');
  pointNode.transform.position.set(3, 2.4, 0);
  engine.world.addLight(pointNode);
  let activeParams = defaultParams;
  let activeSeed = 0;
  let animationTime = 0;
  let activeCameraMotion: CameraMotionMode = 'static';
  let activeCameraSpeed = 1;
  let cameraMotionEnabled = true;
  let cameraMotionOverride: CameraMotionMode | 'auto' = 'auto';
  function syncCinematic(): void {
    const effective: CameraMotionMode = !cameraMotionEnabled
      ? 'static'
      : cameraMotionOverride === 'auto' ? activeCameraMotion : cameraMotionOverride;
    controls.setCinematic(effective, activeCameraSpeed);
  }
  {
    const applyCameraMotionUI = (): void => {
      cameraMotionEnabled = cameraMotionToggle?.checked ?? true;
      cameraMotionOverride = (cameraMotionModeSelect?.value ?? 'auto') as CameraMotionMode | 'auto';
      syncCinematic();
    };
    cameraMotionToggle?.addEventListener('change', applyCameraMotionUI);
    cameraMotionModeSelect?.addEventListener('change', applyCameraMotionUI);
    applyCameraMotionUI();
  }
  let editorActive = false;
  let viewTools: {
    applyPreset: (view: ViewPreset) => void;
    setActive: (view: ViewPreset) => void;
    exitQuad: () => void;
  } | null = null;
  let lastGeneration: SceneGenerationResult | null = null;
  let activeModel: LoadedGltf | null = null;
  let layersPanel: LayersPanel | null = null;
  function currentLayers(): LayerItem[] {
    if (activeModel) {
      const items: LayerItem[] = [];
      activeModel.root.traverse((node) => {
        if (node instanceof Mesh && node.geometry.data.drawMode !== 'lines') {
          const customName = typeof node.userData.layerName === 'string' ? node.userData.layerName : '';
          items.push({ node, name: customName || node.name || '网格' });
        }
      });
      return items;
    }
    const hiddenPrefixes = ['GeneratedGround', 'PerspectiveGrid', 'Axis', 'ContactShadow', 'CoreContactShadow', 'GeneratedMovingLight', 'Nova3DLogoBillboard'];
    const motionSet = new Set(motions.map((motion) => motion.mesh));
    const items: LayerItem[] = [];
    for (const child of engine.world.root.children) {
      if (!(child instanceof Mesh)) continue;
      if (hiddenPrefixes.some((prefix) => child.name.startsWith(prefix))) continue;
      const isPoolMesh = motionSet.has(child);
      if (isPoolMesh && !child.visible && !child.userData.layerHiddenByUser) continue;
      if (!isPoolMesh && (child.name === 'GeneratedCore' || child.name === 'GeneratedRing') && !child.visible) continue;
      const customName = typeof child.userData.layerName === 'string' ? child.userData.layerName : '';
      const displayName = customName || (child.name === 'GeneratedCore'
        ? '核心主体'
        : child.name === 'GeneratedRing'
          ? '环境环'
          : child.name.replace(/^GeneratedObject_(\d+)/, (_, index) => `物件 ${Number(index) + 1}`));
      items.push({ node: child, name: displayName });
    }
    return items;
  }
  function clearLoadedModel(): void {
    if (!activeModel) return;
    activeModel.dispose();
    activeModel = null;
  }
  function hideGeneratedObjects(): void {
    coreMesh.visible = false;
    coreShadow.visible = false;
    ring.visible = false;
    for (const motion of motions) motion.mesh.visible = false;
    for (const shadow of contactShadows) shadow.visible = false;
  }
  const XRAY_TINT = '#57C4FF';
  const XRAY_RIM = '#A8ECFF';
  let xrayEnabled = false;
  let algorithmMode: ReturnType<typeof setupAlgorithmMode> | null = null;
  let roughcastPlugin: ReturnType<typeof installRoughcastPlugin> | null = null;
  let particlePlugin: ReturnType<typeof installParticlePlugin> | null = null;
  let pointCloudFx: ReturnType<typeof installPointCloudFxPlugin> | null = null;
  let ddpdmPlugin: ReturnType<typeof installDdpdmPlugin> | null = null;
  let hairPlugin: ReturnType<typeof installHairPlugin> | null = null;
  function stopRoughcast(): void {
    roughcastPlugin?.setEnabled(false);
  }
  const xraySnapshots = new Map<Material, Material>();
  let normalEnabled = false;
  const normalSnapshots = new Map<Material, Material>();
  function applyNormalMaterial(material: Material): void {
    if (!normalSnapshots.has(material)) normalSnapshots.set(material, material.clone());
    material.type = 'normal';
    material.opacity = 1;
    material.alphaMode = 'opaque';
    material.depthWrite = true;
    material.depthTest = true;
    material.side = 'double';
    material.markDirty();
  }
  function applyNormal(): void {
    for (const mesh of xrayTargets()) applyNormalMaterial(mesh.material);
  }
  function restoreNormal(): void {
    for (const [material, snapshot] of normalSnapshots) {
      material.type = snapshot.type;
      material.baseColor.copy(snapshot.baseColor);
      material.emissive.copy(snapshot.emissive);
      material.emissiveIntensity = snapshot.emissiveIntensity;
      material.opacity = snapshot.opacity;
      material.alphaMode = snapshot.alphaMode;
      material.depthWrite = snapshot.depthWrite;
      material.depthTest = snapshot.depthTest;
      material.side = snapshot.side;
      material.markDirty();
    }
    normalSnapshots.clear();
  }
  function setNormalEnabled(enabled: boolean): void {
    if (enabled) {
      if (xrayEnabled) {
        xrayToggle.checked = false;
        setXrayEnabled(false);
      }
      if (algorithmMode?.isEnabled()) {
        algorithmMode.setEnabled(false);
        algorithmToggle.textContent = '开启独立算法';
        algorithmToggle.classList.remove('active');
      }
      stopRoughcast();
      if (normalEnabled) {
        applyNormal();
        return;
      }
    }
    if (enabled === normalEnabled) return;
    normalEnabled = enabled;
    if (enabled) applyNormal();
    else restoreNormal();
  }
  function xrayTargets(): Mesh[] {
    const targets: Mesh[] = [coreMesh, ring];
    for (const motion of motions) {
      if (motion.mesh.visible) targets.push(motion.mesh);
    }
    if (activeModel) {
      activeModel.root.traverse((node) => {
        if (node instanceof Mesh && node.geometry.data.drawMode !== 'lines') targets.push(node);
      });
    }
    return targets;
  }
  function applyXrayMaterial(material: Material): void {
    if (!xraySnapshots.has(material)) xraySnapshots.set(material, material.clone());
    material.type = 'xray';
    material.baseColor.copy(Color.fromString(XRAY_TINT));
    material.emissive.copy(Color.fromString(XRAY_RIM));
    material.emissiveIntensity = 1;
    material.opacity = 0.14;
    material.alphaMode = 'blend';
    material.depthWrite = false;
    material.depthTest = false;
    material.side = 'double';
    material.markDirty();
  }
  function applyXray(): void {
    for (const mesh of xrayTargets()) applyXrayMaterial(mesh.material);
  }
  function restoreXray(): void {
    for (const [material, snapshot] of xraySnapshots) {
      material.type = snapshot.type;
      material.baseColor.copy(snapshot.baseColor);
      material.emissive.copy(snapshot.emissive);
      material.emissiveIntensity = snapshot.emissiveIntensity;
      material.opacity = snapshot.opacity;
      material.alphaMode = snapshot.alphaMode;
      material.depthWrite = snapshot.depthWrite;
      material.depthTest = snapshot.depthTest;
      material.side = snapshot.side;
      material.markDirty();
    }
    xraySnapshots.clear();
  }
  function setXrayEnabled(enabled: boolean): void {
    if (enabled) {
      if (normalEnabled) {
        normalToggle.checked = false;
        setNormalEnabled(false);
      }
      if (algorithmMode?.isEnabled()) {
        algorithmMode.setEnabled(false);
        algorithmToggle.textContent = '开启独立算法';
        algorithmToggle.classList.remove('active');
      }
      stopRoughcast();
      if (xrayEnabled) {
        applyXray();
        return;
      }
    }
    if (enabled === xrayEnabled) return;
    xrayEnabled = enabled;
    if (enabled) applyXray();
    else restoreXray();
  }
  function updateLighting(): void {
    const ambient = Number(ambientLightInput.value);
    const keyIntensity = Number(keyLightInput.value);
    const pointIntensity = Number(pointLightInput.value);
    const shadowStrength = Number(shadowStrengthInput.value);
    const exposure = Number(exposureInput.value);
    const envIntensity = Number(envIntensityInput.value);
    const realShadowStrength = Number(realShadowInput.value);
    const aoIntensity = Number(aoIntensityInput.value);
    const reflectionStrength = Number(reflectionInput.value);
    const angle = Number(lightAngleInput.value) * Math.PI / 180;
    engine.world.ambientIntensity = ambient;
    keyLight.intensity = keyIntensity;
    pointLight.intensity = pointIntensity;
    shadowMaterial.setOpacity(shadowStrength);
    keyLightNode.transform.position.set(Math.cos(angle) * 6, 7, Math.sin(angle) * 6);
    keyLightNode.transform.lookAt(new Vec3(0, 0, 0));
    const webglRenderer = engine.renderer as WebGLRenderer;
    webglRenderer.setEnvironment({ exposure, envIntensity });
    webglRenderer.setShadows({ enabled: realShadowStrength > 0.01, strength: realShadowStrength });
    webglRenderer.setSSAO({ enabled: aoIntensity > 0.01, intensity: aoIntensity });
    webglRenderer.setReflection({ enabled: reflectionStrength > 0.01, strength: reflectionStrength });
    document.getElementById('ambient-light-value')!.textContent = ambient.toFixed(2);
    document.getElementById('key-light-value')!.textContent = keyIntensity.toFixed(1);
    document.getElementById('point-light-value')!.textContent = pointIntensity.toFixed(0);
    document.getElementById('shadow-strength-value')!.textContent = shadowStrength.toFixed(2);
    document.getElementById('exposure-value')!.textContent = exposure.toFixed(2);
    document.getElementById('env-intensity-value')!.textContent = envIntensity.toFixed(2);
    document.getElementById('real-shadow-strength-value')!.textContent = realShadowStrength.toFixed(2);
    document.getElementById('ao-intensity-value')!.textContent = aoIntensity.toFixed(2);
    document.getElementById('reflection-strength-value')!.textContent = reflectionStrength.toFixed(2);
    document.getElementById('light-angle-value')!.textContent = `${lightAngleInput.value}°`;
  }
  for (const input of [ambientLightInput, keyLightInput, lightAngleInput, pointLightInput, shadowStrengthInput, exposureInput, envIntensityInput, realShadowInput, aoIntensityInput, reflectionInput]) {
    input.addEventListener('input', updateLighting);
  }
  xrayToggle.addEventListener('change', () => setXrayEnabled(xrayToggle.checked));
  normalToggle.addEventListener('change', () => setNormalEnabled(normalToggle.checked));
  modelProvider.addEventListener('change', () => {
    remoteSettings.open = modelProvider.value === 'remote';
    conceptSettings.open = modelProvider.value === 'concept';
  });
  const REMOTE_STORAGE_KEYS = {
    url: 'nova3d.remote.url',
    model: 'nova3d.remote.model',
    visionModel: 'nova3d.remote.visionModel',
    timeout: 'nova3d.remote.timeout',
    localVision: 'nova3d.remote.localVision',
    imageModel: 'nova3d.remote.imageModel',
    meshProvider: 'nova3d.mesh3d.provider',
    tripoModel: 'nova3d.mesh3d.tripoModel',
    hunyuanModel: 'nova3d.mesh3d.hunyuanModel'
  };
  const TOKEASE_BASE_URL = 'https://tokease.cn/v1';
  const TOKEASE_DEFAULT_TEXT_MODEL = 'deepseek-v4.1-flash-1017';
  function restoreRemoteSettings(): void {
    try {
      const url = localStorage.getItem(REMOTE_STORAGE_KEYS.url);
      const model = localStorage.getItem(REMOTE_STORAGE_KEYS.model);
      const visionModel = localStorage.getItem(REMOTE_STORAGE_KEYS.visionModel);
      const timeout = localStorage.getItem(REMOTE_STORAGE_KEYS.timeout);
      const localVision = localStorage.getItem(REMOTE_STORAGE_KEYS.localVision);
      const imageModel = localStorage.getItem(REMOTE_STORAGE_KEYS.imageModel);
      const meshProvider = localStorage.getItem(REMOTE_STORAGE_KEYS.meshProvider);
      const tripoModel = localStorage.getItem(REMOTE_STORAGE_KEYS.tripoModel);
      const hunyuanModel = localStorage.getItem(REMOTE_STORAGE_KEYS.hunyuanModel);
      if (url) remoteUrlInput.value = url;
      if (model) remoteModelInput.value = model;
      if (visionModel) reverseVisionModelInput.value = visionModel;
      if (timeout) remoteTimeoutInput.value = timeout;
      if (localVision) reverseLocalVisionInput.checked = localVision === '1';
      if (imageModel && t2iModelInput) t2iModelInput.value = imageModel;
      if (meshProvider && mesh3dProviderSelect) mesh3dProviderSelect.value = meshProvider === 'local' ? 'local' : meshProvider === 'hunyuan' ? 'hunyuan' : 'tripo';
      if (tripoModel && tripoModelInput) tripoModelInput.value = tripoModel;
      if (hunyuanModel && hunyuanModelInput) hunyuanModelInput.value = hunyuanModel;
    } catch {
    }
  }
  function persistRemoteSettings(): void {
    try {
      localStorage.setItem(REMOTE_STORAGE_KEYS.url, remoteUrlInput.value.trim());
      localStorage.setItem(REMOTE_STORAGE_KEYS.model, remoteModelInput.value.trim());
      localStorage.setItem(REMOTE_STORAGE_KEYS.visionModel, reverseVisionModelInput.value.trim());
      localStorage.setItem(REMOTE_STORAGE_KEYS.timeout, remoteTimeoutInput.value);
      localStorage.setItem(REMOTE_STORAGE_KEYS.localVision, reverseLocalVisionInput.checked ? '1' : '0');
      if (t2iModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.imageModel, t2iModelInput.value.trim());
      if (mesh3dProviderSelect) localStorage.setItem(REMOTE_STORAGE_KEYS.meshProvider, mesh3dProviderSelect.value === 'local' ? 'local' : mesh3dProviderSelect.value === 'hunyuan' ? 'hunyuan' : 'tripo');
      if (tripoModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.tripoModel, tripoModelInput.value.trim());
      if (hunyuanModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.hunyuanModel, hunyuanModelInput.value.trim());
    } catch {
    }
  }
  restoreRemoteSettings();
  for (const input of [remoteUrlInput, remoteModelInput, reverseVisionModelInput, remoteTimeoutInput, reverseLocalVisionInput]) {
    input.addEventListener('change', persistRemoteSettings);
  }
  for (const input of [t2iModelInput, mesh3dProviderSelect, tripoModelInput, hunyuanModelInput]) {
    input?.addEventListener('change', persistRemoteSettings);
  }
  remoteTokeasePresetButton?.addEventListener('click', () => {
    remoteUrlInput.value = TOKEASE_BASE_URL;
    if (!remoteModelInput.value.trim()) remoteModelInput.value = TOKEASE_DEFAULT_TEXT_MODEL;
    persistRemoteSettings();
    remoteSettings.open = true;
    status.classList.remove('error');
    status.textContent = '已填入词易 tokease 配置：请在 API Key 框粘贴 sk- 开头的密钥，可点「拉取模型列表」选择模型后开始生成。';
  });
  remoteFetchModelsButton?.addEventListener('click', () => {
    void (async () => {
      const baseUrl = remoteUrlInput.value.trim();
      if (!baseUrl) {
        status.classList.add('error');
        status.textContent = '请先填写 Base URL 再拉取模型列表';
        return;
      }
      if (remoteFetchModelsButton) remoteFetchModelsButton.disabled = true;
      status.classList.remove('error');
      status.textContent = '正在拉取远程模型列表…';
      try {
        const response = await fetch('/api/remote/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ baseUrl, apiKey: remoteApiKeyInput.value.trim() })
        });
        const payload = await response.json().catch(() => ({})) as { models?: string[]; error?: string };
        if (!response.ok) throw new Error(payload.error ?? `HTTP ${response.status}`);
        const models = payload.models ?? [];
        if (remoteModelList) {
          remoteModelList.innerHTML = '';
          for (const id of models) {
            const option = document.createElement('option');
            option.value = id;
            remoteModelList.appendChild(option);
          }
        }
        status.textContent = `已拉取 ${models.length} 个模型：点击「模型 ID」输入框即可从下拉列表选择。`;
      } catch (error) {
        status.classList.add('error');
        status.textContent = `拉取模型列表失败：${error instanceof Error ? error.message : String(error)}`;
      } finally {
        if (remoteFetchModelsButton) remoteFetchModelsButton.disabled = false;
      }
    })();
  });
  updateLighting();
  function applyVisualParams(params: SceneGenerationParams, seed: number, scene?: GeneratedScene): void {
    const xrayWasEnabled = xrayEnabled;
    const normalWasEnabled = normalEnabled;
    const algorithmWasEnabled = algorithmMode?.isEnabled() ?? false;
    const roughcastWasEnabled = roughcastPlugin?.isEnabled() ?? false;
    if (xrayWasEnabled) setXrayEnabled(false);
    if (normalWasEnabled) setNormalEnabled(false);
    if (algorithmWasEnabled) algorithmMode?.setEnabled(false);
    if (roughcastWasEnabled) roughcastPlugin?.setEnabled(false);
    applyVisualParamsCore(params, seed, scene);
    if (xrayWasEnabled) setXrayEnabled(true);
    if (normalWasEnabled) setNormalEnabled(true);
    if (algorithmWasEnabled) algorithmMode?.setEnabled(true);
    if (roughcastWasEnabled) roughcastPlugin?.setEnabled(true);
  }
  function applyVisualParamsCore(params: SceneGenerationParams, seed: number, scene?: GeneratedScene): void {
    clearLoadedModel();
    if (typeof logoBillboard !== 'undefined') logoBillboard.visible = false;
    activeParams = params;
    activeSeed = seed;
    animationTime = 0;
    if (scene) {
      const interiorLighting = /客厅|室内|living|room/i.test(scene.title);
      const fog = Color.fromString(scene.fog);
      engine.world.clearColor = Color.fromString(scene.background);
      engine.world.fogColor = fog;
      engine.world.fogNear = 12;
      engine.world.fogFar = 34;
      engine.world.ambientColor = interiorLighting
        ? Color.fromString('#EFE9DF')
        : hslToColor(params.accentHue, 35, 65);
      engine.world.ambientIntensity = Number(ambientLightInput.value);
      coreMesh.visible = false;
      ring.visible = false;
      const projection = projectSceneToMeshPool(scene);
      for (const warning of projection.warnings) console.warn('[Nova3D]', warning);
      const meshMode = Boolean(scene.mesh);
      for (const motion of motions) {
        if (meshMode) {
          motion.mesh.visible = false;
          continue;
        }
        const object = projection.objects[motion.index];
        if (!object) {
          motion.mesh.visible = false;
          continue;
        }
        motion.mode = 'generated';
        motion.animation = object.animation;
        motion.phase = motion.index * 0.73 + params.phase;
        motion.mesh.visible = true;
        motion.mesh.geometry = resolveSceneGeometry(object);
        motion.mesh.material.setBaseColor(object.color);
        motion.mesh.material.emissive.copy(Color.fromString(object.emissive));
        motion.mesh.material.emissiveIntensity = object.emissive === '#000000' ? 0 : 0.28;
        motion.mesh.material.metallic = object.metallic;
        motion.mesh.material.roughness = object.roughness;
        motion.mesh.material.opacity = 1;
        motion.mesh.material.alphaMode = 'opaque';
        motion.mesh.material.depthWrite = true;
        const materialKind = classifySceneMaterial(object);
        if (materialKind) {
          motion.mesh.material.baseColorTexture = getSceneTexture(engine.renderer as WebGLRenderer, materialKind);
          const tile = sceneTextureTiling(materialKind, object.scale);
          motion.mesh.material.baseColorTextureTransform = [tile, tile, 0, 0];
          motion.mesh.material.reflection = materialKind === 'marble' ? 0.45 : materialKind === 'brushed' ? 0.3 : 0;
        } else {
          motion.mesh.material.baseColorTexture = undefined;
          motion.mesh.material.baseColorTextureTransform = [1, 1, 0, 0];
          motion.mesh.material.reflection = 0;
        }
        motion.mesh.material.markDirty();
        motion.targetPosition.set(...object.position);
        motion.targetScale.set(...object.scale);
        motion.basePosition.set(...object.position);
        motion.baseRotation.set(...object.rotation);
        motion.mesh.transform.setEuler(...object.rotation);
      }
      ground.material.setBaseColor(new Color(fog.r * 0.32, fog.g * 0.32, fog.b * 0.32));
      ground.material.baseColorTexture = getSceneTexture(engine.renderer as WebGLRenderer, 'ground');
      ground.material.baseColorTextureTransform = [16, 16, 0, 0];
      ground.material.reflection = 0.85;
      ground.material.markDirty();
      pointLight.color.copy(hslToColor(params.accentHue, 75, 72));
      engine.world.ambientIntensity = Math.min(Number(ambientLightInput.value), 0.2);
      keyLight.intensity = Math.min(Number(keyLightInput.value), 1);
      pointLight.intensity = Math.min(Number(pointLightInput.value), 1.5);
      const extent = scene.objects.reduce(
        (max, object) => Math.max(
          max,
          Math.abs(object.position[0]) + object.scale[0] / 2,
          Math.abs(object.position[2]) + object.scale[2] / 2
        ),
        0
      );
      controls.setDistance(Math.max(scene.cameraDistance, extent * 2.0));
      activeCameraMotion = scene.cameraMotion ?? 'static';
      activeCameraSpeed = scene.cameraSpeed ?? 1;
      syncCinematic();
      layersPanel?.refresh();
      return;
    }
    activeCameraMotion = 'static';
    controls.setCinematic('static');
    coreMesh.visible = true;
    ring.visible = true;
    engine.world.clearColor = hslToColor(params.hue, 28, 5);
    engine.world.fogColor = hslToColor(params.hue, 30, 6);
    engine.world.fogNear = 11;
    engine.world.fogFar = 30;
    engine.world.ambientColor = hslToColor(params.accentHue, 35, 65);
    engine.world.ambientIntensity = Number(ambientLightInput.value);
    coreMesh.geometry = geometries[seed % geometries.length];
    coreMesh.material.setBaseColor(hslToColor(params.hue, 58, 62));
    coreMesh.material.emissive.copy(hslToColor(params.accentHue, 85, 30));
    coreMesh.material.emissiveIntensity = 0.35;
    coreMesh.material.metallic = Math.min(1, params.metallic + 0.2);
    coreMesh.material.roughness = Math.max(0.12, params.roughness - 0.1);
    coreMesh.material.baseColorTexture = undefined;
    coreMesh.material.markDirty();
    for (const motion of motions) {
      const { mesh, index } = motion;
      motion.mode = 'procedural';
      motion.animation = 'static';
      mesh.visible = index < params.objectCount;
      mesh.geometry = geometries[(index + seed) % geometries.length];
      mesh.transform.setEuler(0, 0, 0);
      const hueOffset = index % 2 === 0 ? 0 : 45;
      mesh.material.setBaseColor(hslToColor(params.hue + hueOffset, 62, 54 + (index % 3) * 6));
      mesh.material.emissive.copy(hslToColor(params.accentHue + index * 9, 88, 24));
      mesh.material.emissiveIntensity = 0.25 + (index % 4) * 0.12;
      mesh.material.metallic = params.metallic;
      mesh.material.roughness = params.roughness;
      mesh.material.baseColorTexture = undefined;
      mesh.material.baseColorTextureTransform = [1, 1, 0, 0];
      mesh.material.markDirty();
      const scale = params.objectScale * (0.72 + (index % 4) * 0.14);
      motion.targetScale.set(scale, scale, scale);
    }
    ground.material.setBaseColor(hslToColor(params.hue, 18, 9));
    ground.material.baseColorTexture = undefined;
    ground.material.reflection = 0;
    ground.material.markDirty();
    ring.material.setBaseColor(hslToColor(params.accentHue, 42, 58));
    ring.material.markDirty();
    pointLight.color.copy(hslToColor(params.accentHue, 90, 72));
    controls.setDistance(params.cameraDistance);
    layersPanel?.refresh();
  }
  function updateContactShadow(mesh: Mesh, shadow: Mesh): void {
    const scale = mesh.transform.scale;
    const grounded = mesh.transform.position.y - scale.y / 2 <= 0.4;
    shadow.visible = mesh.visible && !xrayEnabled && !normalEnabled && !(roughcastPlugin?.isEnabled() ?? false) && grounded && scale.y >= 0.35 && shadowMaterial.opacity > 0;
    if (!shadow.visible) return;
    shadow.transform.position.set(mesh.transform.position.x, 0.012, mesh.transform.position.z);
    shadow.transform.scale.set(
      Math.max(0.3, Math.min(4.6, scale.x * 1.18)),
      1,
      Math.max(0.3, Math.min(4.6, scale.z * 1.18))
    );
  }
  function updateMotion(deltaTime: number): void {
    if (editorActive) return;                             
    const params = activeParams;
    animationTime += deltaTime * params.animationSpeed;
    if (activeModel) {
      if (modelRotateInput.checked && !(window as any).__novaGizmo?.active && !(window as any).nova?.rig?.active) activeModel.root.transform.rotateY(deltaTime * 0.28);
      controls.update(deltaTime);
      if (quadViewEnabled) refreshSatelliteCameras(deltaTime, true);
      return;
    }
    const blend = 1 - Math.exp(-7 * deltaTime);
    const count = params.objectCount;
    for (const motion of motions) {
      const shadow = contactShadows[motion.index];
      if (!motion.mesh.visible) {
        shadow.visible = false;
        continue;
      }
      const index = motion.index;
      if (motion.mode === 'generated') {
        if (motion.animation === 'float') {
          motion.targetPosition.copy(motion.basePosition);
          motion.targetPosition.y += Math.sin(animationTime * 1.6 + motion.phase) * 0.16;
        } else if (motion.animation === 'orbit') {
          const radius = Math.hypot(motion.basePosition.x, motion.basePosition.z);
          const angle = Math.atan2(motion.basePosition.z, motion.basePosition.x) + animationTime * 0.35;
          motion.targetPosition.set(Math.cos(angle) * radius, motion.basePosition.y, Math.sin(angle) * radius);
        } else {
          motion.targetPosition.copy(motion.basePosition);
        }
        motion.mesh.transform.position.lerp(motion.targetPosition, blend);
        const scale = motion.mesh.transform.scale;
        scale.set(
          scale.x + (motion.targetScale.x - scale.x) * blend,
          scale.y + (motion.targetScale.y - scale.y) * blend,
          scale.z + (motion.targetScale.z - scale.z) * blend
        );
        if (motion.animation === 'spin' || motion.animation === 'orbit') {
          motion.mesh.transform.rotateY(deltaTime * params.animationSpeed * 0.8);
        }
        updateContactShadow(motion.mesh, shadow);
        continue;
      }
      let x: number;
      let y: number;
      let z: number;
      if (params.layout === 'orbital') {
        const angle = params.phase + index / count * Math.PI * 2 + animationTime * 0.32;
        const radius = params.orbitRadius * (0.88 + (index % 3) * 0.08);
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
        y = 0.9 + Math.sin(angle * 2 + index) * 0.55;
      } else {
        const angle = params.phase + index * 2.399 + animationTime * 0.42;
        const radius = params.orbitRadius * (0.42 + (index + 1) / count * 0.58);
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
        y = 0.35 + index / Math.max(1, count - 1) * 2.35 + Math.sin(animationTime * 1.4 + index) * 0.12;
      }
      motion.targetPosition.set(x, y, z);
      motion.mesh.transform.position.lerp(motion.targetPosition, blend);
      const currentScale = motion.mesh.transform.scale.x;
      const nextScale = currentScale + (motion.targetScale.x - currentScale) * blend;
      motion.mesh.transform.setScale(nextScale);
      motion.mesh.transform.rotateY(deltaTime * params.animationSpeed * (0.45 + index * 0.035));
      updateContactShadow(motion.mesh, shadow);
    }
    if (coreMesh.visible) coreMesh.transform.rotateY(deltaTime * params.animationSpeed * 0.55);
    updateContactShadow(coreMesh, coreShadow);
    if (ring.visible) ring.transform.setEuler(Math.PI / 2, animationTime * 0.6, 0);
    pointNode.transform.position.set(
      Math.cos(animationTime * 0.8) * 3.4,
      2.2 + Math.sin(animationTime * 1.3) * 0.6,
      Math.sin(animationTime * 0.8) * 3.4
    );
    pointNode.transform.markDirty();
    controls.update(deltaTime);
    if (quadViewEnabled) refreshSatelliteCameras(deltaTime, true);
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
  function describeGeneration(result: SceneGenerationResult): string {
    const source = result.source === 'concept+operators'
      ? '3D LoRA 概念图 + 算子网络'
      : result.source === 'remote+operators'
        ? '远程大模型 + 算子网络'
        : result.source === 'qwen+operators'
          ? '本地 Qwen + 算子网络'
          : result.source === 'template+operators'
            ? '语义模板 + 算子网络'
            : result.source === 'inference+operators'
              ? '小默推理 + 算子网络'
              : result.source === 'vision+operators'
                ? '视觉模型直出场景 + 算子网络'
                : result.source === 'vision+qwen+operators'
                  ? '视觉识别 + 本地 Qwen + 算子网络'
                  : '小默算子网络';
    const lines = [
      `${result.source === 'qwen+operators' || result.source === 'remote+operators' || result.source === 'vision+operators' || result.source === 'vision+qwen+operators' ? '推理生成完成' : '生成完成'} · ${source}`,
      `seed ${result.seed} · 总耗时 ${result.latencyMs}ms · 算子 ${result.diagnostics.operatorElapsedMs}ms`
    ];
    if (result.scene) {
      const modelLabel = result.diagnostics.modelProvider === 'remote' ? '远程模型' : 'Qwen';
      const modelInfo = result.source === 'qwen+operators' || result.source === 'remote+operators'
        ? ` · ${modelLabel} ${result.diagnostics.qwenElapsedMs ?? 0}ms`
        : '';
      const modelName = result.diagnostics.modelName ? ` · ${result.diagnostics.modelName}` : '';
      lines.push(`${result.scene.title} · ${result.scene.objects.length} 个形状${modelInfo}${modelName}`);
    } else {
      lines.push(`${result.params.objectCount} 个对象 · ${result.params.layout} · 色相 ${result.params.hue.toFixed(0)}° · 速度 ${result.params.animationSpeed.toFixed(2)}`);
    }
    if (result.conceptImage) {
      lines.push(`概念图 ${result.conceptImage.elapsedMs}ms · ${result.conceptImage.loraName}`);
    }
    if (result.diagnostics.conceptError) {
      lines.push(`概念图未生成，已回退场景构造：${result.diagnostics.conceptError}`);
    }
    if (result.diagnostics.inferenceOutput) {
      lines.push(`推理输出：${result.diagnostics.inferenceOutput}`);
    }
    if (result.diagnostics.inferenceError) {
      lines.push(`推理未启用，已回退算子网络：${result.diagnostics.inferenceError}`);
    }
    if (result.diagnostics.qwenError) {
      lines.push(`大模型不可用，已回退可用生成方式：${result.diagnostics.qwenError}`);
    }
    return lines.join('\n');
  }
  function showLoadedModel(model: LoadedGltf): void {
    if ((window as any).nova?.rig?.active) (window as any).nova.rig.exit();
    clearLoadedModel();
    hideGeneratedObjects();
    activeModel = model;
    engine.world.root.add(model.root);
    controls.target.set(0, 1.9, 0);
    controls.setDistance(10.2);
    if (xrayEnabled) applyXray();
    if (normalEnabled) applyNormal();
    if (algorithmMode?.isEnabled()) algorithmMode.setEnabled(true);
    if (roughcastPlugin?.isEnabled()) roughcastPlugin.setEnabled(true);
    layersPanel?.refresh();
  }
  async function loadExternalModel(source?: string | ArrayBuffer, normalize = true): Promise<void> {
    const input = source ?? (modelFileInput.files?.[0]
      ? await modelFileInput.files[0].arrayBuffer()
      : modelUrlInput.value.trim());
    if (!input) throw new Error('请选择 GLB/GLTF 文件，或填写模型 URL');
    loadModelButton.disabled = true;
    status.classList.remove('error');
    status.textContent = '正在解析模型网格、材质与贴图…';
    try {
      const model = await loadGltf(input, engine.renderer as WebGLRenderer, { normalize });
      showLoadedModel(model);
      status.textContent = [
        'GLB/GLTF 模型加载完成',
        `${model.stats.nodes} 个节点 · ${model.stats.meshes} 个网格 · ${model.stats.triangles.toLocaleString()} 个三角面 · ${model.stats.textures} 张贴图`,
        ...model.warnings
      ].join('\n');
    } finally {
      loadModelButton.disabled = false;
    }
  }
  loadModelButton.addEventListener('click', () => {
    status.classList.remove('error');
    void loadExternalModel().catch((error) => {
      status.classList.add('error');
      status.textContent = `模型加载失败：${error instanceof Error ? error.message : String(error)}`;
    });
  });
  async function generateScene(
    prompt: string,
    options: { forceInference?: boolean; allowTemplateFallback?: boolean } = {}
  ): Promise<void> {
    promptInput.value = prompt;
    modelDownload.hidden = true;
    const forceInference = options.forceInference ?? true;
    const allowTemplateFallback = options.allowTemplateFallback ?? !forceInference;
    const provider = modelProvider.value as SceneModelProvider;
    const remote = provider === 'remote'
      ? {
          baseUrl: remoteUrlInput.value.trim(),
          model: remoteModelInput.value.trim(),
          apiKey: remoteApiKeyInput.value.trim(),
          timeoutMs: Number(remoteTimeoutInput.value)
        }
      : undefined;
    const concept = provider === 'concept'
      ? {
          baseUrl: conceptUrlInput.value.trim(),
          loraName: conceptLoraInput.value.trim(),
          strength: Number(conceptStrengthInput.value),
          steps: Number(conceptStepsInput.value)
        }
      : undefined;
    generateButton.disabled = true;
    status.classList.remove('error');
    status.textContent = provider === 'concept'
      ? '正在通过 Qwen-Image-2.1 与 3D LoRA 生成概念图，并准备场景参数…'
      : forceInference
        ? provider === 'remote'
          ? '正在调用远程大模型推理 3D 形状与结构，算子网络准备场景参数…'
          : '正在调用本地 Qwen 推理 3D 形状与结构，算子网络准备场景参数…'
        : provider === 'remote'
          ? '正在调用远程大模型生成形状清单，算子网络准备场景参数…'
          : '正在理解关键词并生成形状清单，算子网络准备场景参数…';
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, provider, remote, concept, forceInference, allowTemplateFallback })
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` })) as { error?: string };
        throw new Error(payload.error ?? `HTTP ${response.status}`);
      }
      const result = await response.json() as SceneGenerationResult;
      lastGeneration = result;
      applyVisualParams(result.params, result.seed, result.scene);
      if (result.conceptImage) {
        conceptPreview.src = result.conceptImage.url;
        conceptPreview.hidden = false;
      }
      status.textContent = describeGeneration(result);
    } catch (error) {
      status.classList.add('error');
      status.textContent = `生成失败：${error instanceof Error ? error.message : String(error)}`;
    } finally {
      generateButton.disabled = false;
    }
  }
  const MAX_REVERSE_IMAGE_BYTES = 8 * 1024 * 1024;
  let reversePreviewUrl: string | null = null;
  function readImageDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('图片读取失败'));
      };
      reader.onerror = () => reject(reader.error ?? new Error('图片读取失败'));
      reader.readAsDataURL(file);
    });
  }
  function refreshReversePreview(): void {
    const file = reverseImageInput.files?.[0];
    if (reversePreviewUrl) {
      URL.revokeObjectURL(reversePreviewUrl);
      reversePreviewUrl = null;
    }
    if (!file) {
      reversePreview.hidden = true;
      reversePreview.removeAttribute('src');
      return;
    }
    reversePreviewUrl = URL.createObjectURL(file);
    reversePreview.src = reversePreviewUrl;
    reversePreview.hidden = false;
  }
  function revealRemoteSettings(): void {
    const menu = remoteSettings.closest('.menu');
    const menus = document.querySelectorAll('#menubar .menu');
    menus.forEach((item) => item.classList.toggle('open', item === menu));
    remoteSettings.open = true;
    remoteUrlInput.focus();
  }
  async function attachSceneMesh(mesh: NonNullable<GeneratedScene['mesh']>): Promise<void> {
    modelDownload.href = mesh.url;
    modelDownload.setAttribute('download', `xiaomo-${Date.now()}.glb`);
    modelDownload.hidden = false;
    try {
      const model = await loadGltf(mesh.url, engine.renderer as WebGLRenderer);
      showLoadedModel(model);
      status.textContent = [
        status.textContent,
        `Xiaomo 网格：${((mesh.bytes ?? 0) / 1024 / 1024).toFixed(2)} MB · ${((mesh.elapsedMs ?? 0) / 1000).toFixed(1)} s · ${mesh.device || 'device 未知'}${mesh.triangles ? ` · ${mesh.triangles.toLocaleString()} 个三角面` : ''}`
      ].join('\n');
    } catch (error) {
      status.classList.add('error');
      status.textContent = [
        status.textContent,
        `网格加载失败，已保留算子场景：${error instanceof Error ? error.message : String(error)}`
      ].join('\n');
    }
  }
  async function generateFromImage(options: { image: string; sourceLabel: string } | null = null): Promise<void> {
    let image: string;
    let sourceLabel: string;
    if (options) {
      image = options.image;
      sourceLabel = options.sourceLabel;
    } else {
      const file = reverseImageInput.files?.[0];
      if (!file) {
        status.classList.add('error');
        status.textContent = '请先选择一张参考图片';
        return;
      }
      if (file.size > MAX_REVERSE_IMAGE_BYTES) {
        status.classList.add('error');
        status.textContent = '参考图片超过 8 MB，请先压缩后再试';
        return;
      }
      try {
        image = await readImageDataUrl(file);
      } catch (error) {
        status.classList.add('error');
        status.textContent = `读取图片失败：${error instanceof Error ? error.message : String(error)}`;
        return;
      }
      sourceLabel = file.name;
    }
    reverseGenerateButton.disabled = true;
    status.classList.remove('error');
    modelDownload.hidden = true;
    const useLocalVision = reverseLocalVisionInput.checked;
    const interiorScene = reverseInteriorSceneInput?.checked === true && !useLocalVision;
    const meshProvider = mesh3dProviderSelect?.value === 'local'
      ? 'local'
      : mesh3dProviderSelect?.value === 'hunyuan'
        ? 'hunyuan'
        : 'tripo';
    const tripoKey = tripoApiKeyInput?.value.trim() ?? '';
    const hunyuanKey = hunyuanApiKeyInput?.value.trim() ?? '';
    if (meshProvider === 'tripo' && !tripoKey) {
      status.classList.add('error');
      status.textContent = '云端 Tripo 需要先填写 Tripo API Key（tsk_ 开头，可在下方 Tripo API Key 框粘贴）';
      return;
    }
    if (meshProvider === 'hunyuan' && !hunyuanKey) {
      status.classList.add('error');
      status.textContent = '腾讯混元 3D 需要先填写腾讯云 API Key（sk- 开头，可在下方腾讯混元 API Key 框粘贴）';
      return;
    }
    if (interiorScene) {
      status.textContent = '正在调用远程视觉大模型重建室内场景（家具 / 墙面 / 窗户 / 光照）…';
    } else {
      status.textContent = meshProvider === 'tripo'
        ? '正在调用云端 Tripo 生成高精度 3D 模型（带 PBR 纹理，约 20-90 秒）…'
        : meshProvider === 'hunyuan'
          ? '正在调用腾讯混元 3D（专业版）生成高精度 3D 模型（带纹理，约 30-120 秒）…'
          : useLocalVision
            ? '正在调用本地 MiniCPM-V 识图，并由 Xiaomo 管线重建网格（首次加载模型需要等待）…'
            : '正在识别图片，并由 Xiaomo 管线重建网格…';
    }
    try {
      if (interiorScene) {
        const interiorResponse = await fetch('/api/vision/interior-scene', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image,
            visionModel: reverseVisionModelInput.value.trim(),
            remote: {
              baseUrl: remoteUrlInput.value.trim(),
              model: remoteModelInput.value.trim(),
              apiKey: remoteApiKeyInput.value.trim(),
              timeoutMs: Number(remoteTimeoutInput.value)
            }
          })
        });
        const interiorPayload = await interiorResponse.json().catch(() => ({ error: `HTTP ${interiorResponse.status}` })) as Partial<SceneGenerationResult> & {
          model?: string;
          visionDescription?: string;
          error?: string;
        };
        if (!interiorResponse.ok) {
          revealRemoteSettings();
          throw new Error(interiorPayload.error ?? `HTTP ${interiorResponse.status}`);
        }
        if (!interiorPayload.scene || !interiorPayload.params || typeof interiorPayload.seed !== 'number' || !interiorPayload.diagnostics) {
          throw new Error('远程视觉模型没有返回可用的室内场景');
        }
        const plan = interiorPayload as SceneGenerationResult;
        lastGeneration = plan;
        if (plan.scene) {
          applyVisualParams(plan.params, plan.seed, plan.scene);
        }
        engine.world.ambientColor = Color.fromString('#F2EEE7');
        pointLight.color.copy(Color.fromString('#FFF4E2'));
        status.textContent = [
          describeGeneration(plan),
          `图片来源：${sourceLabel} · 视觉模型 ${interiorPayload.model ?? plan.diagnostics.modelName ?? 'vision'}`,
          `识别：${interiorPayload.visionDescription ?? plan.prompt}`,
          `${plan.scene ? plan.scene.objects.length : 0} 个室内部件（远程视觉重建）`
        ].filter(Boolean).join('\n');
        return;
      }
      const response = await fetch('/api/image-to-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image,
          withMesh: true,
          localVision: useLocalVision,
          meshProvider: interiorScene ? undefined : meshProvider,
          tripoApiKey: !interiorScene && meshProvider === 'tripo' ? tripoKey : '',
          tripoModel: tripoModelInput?.value.trim() ?? '',
          hunyuanApiKey: !interiorScene && meshProvider === 'hunyuan' ? hunyuanKey : '',
          hunyuanModel: hunyuanModelInput?.value.trim() ?? '',
          visionModel: reverseVisionModelInput.value.trim(),
          remote: {
            baseUrl: remoteUrlInput.value.trim(),
            model: remoteModelInput.value.trim(),
            apiKey: remoteApiKeyInput.value.trim(),
            timeoutMs: Number(remoteTimeoutInput.value)
          }
        })
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` })) as { error?: string };
        if (response.status === 503 && !useLocalVision) revealRemoteSettings();
        throw new Error(payload.error ?? `HTTP ${response.status}`);
      }
      const result = await response.json() as Partial<SceneGenerationResult> & {
        prompt?: string;
        model?: string;
        mesh?: GeneratedScene['mesh'];
        meshError?: string;
        visionError?: string;
      };
      if (result.scene && result.params && typeof result.seed === 'number' && result.diagnostics) {
        const plan = result as SceneGenerationResult;
        const scene = plan.scene;
        if (!scene) throw new Error('视觉模型没有返回可用的场景');
        lastGeneration = plan;
        applyVisualParams(plan.params, plan.seed, scene);
        if (plan.source === 'vision+operators' || plan.source === 'vision+qwen+operators' || plan.source === 'mesh+operators') {
          engine.world.ambientColor = Color.fromString('#B9C6D4');
          pointLight.color.copy(Color.fromString('#FFFFFF'));
        }
        status.textContent = [
          describeGeneration(plan),
          `图片来源：${sourceLabel} · 视觉模型 ${result.model ?? plan.diagnostics.modelName ?? 'vision'} · ${scene.objects.length} 个部件`,
          result.visionError ? `视觉模型不可用，已由 Xiaomo 网格完成重建：${result.visionError}` : ''
        ].filter(Boolean).join('\n');
        if (scene.mesh) await attachSceneMesh(scene.mesh);
        else if (result.meshError) {
          status.textContent = `${status.textContent}\n网格重建失败，已回退算子场景：${result.meshError}`;
        }
        return;
      }
      if (!result.prompt) throw new Error('视觉模型没有返回可用的场景描述');
      status.textContent = `图片识别完成（${result.model ?? '视觉模型'}）：${result.prompt}\n正在计算算子并渲染…`;
      await generateScene(result.prompt, { forceInference: true, allowTemplateFallback: true });
      status.textContent = `${status.textContent}\n图片来源：${sourceLabel} · 识别：${result.prompt}`;
      if (result.mesh) await attachSceneMesh(result.mesh);
      else if (result.meshError) status.textContent = `${status.textContent}\n网格重建失败：${result.meshError}`;
    } catch (error) {
      status.classList.add('error');
      status.textContent = `图片反向推理失败：${error instanceof Error ? error.message : String(error)}`;
    } finally {
      reverseGenerateButton.disabled = false;
    }
  }
  reverseImageInput.addEventListener('change', refreshReversePreview);
  reverseGenerateButton.addEventListener('click', () => {
    void generateFromImage();
  });
  async function textToImageThenScene(): Promise<void> {
    if (!t2iPromptInput || !t2iModelInput || !t2iGenerateButton) return;
    const prompt = t2iPromptInput.value.trim();
    if (!prompt) {
      status.classList.add('error');
      status.textContent = '请先输入文生图提示词';
      return;
    }
    const imageModel = t2iModelInput.value.trim();
    if (!imageModel) {
      status.classList.add('error');
      status.textContent = '请填写图片模型 ID（如 doubao-seedream-5-0-flash）';
      return;
    }
    const apiKey = remoteApiKeyInput.value.trim();
    if (!remoteUrlInput.value.trim() || !apiKey) {
      status.classList.add('error');
      status.textContent = '文生图需要在「模型」菜单填写远程 Base URL 与 API Key（可用「词易 tokease 预设」快速填入）';
      revealRemoteSettings();
      return;
    }
    t2iGenerateButton.disabled = true;
    status.classList.remove('error');
    status.textContent = `正在调用 ${imageModel} 生成参考图…`;
    try {
      const response = await fetch('/api/text-to-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          remote: {
            baseUrl: remoteUrlInput.value.trim(),
            model: imageModel,
            apiKey,
            timeoutMs: Number(remoteTimeoutInput.value)
          }
        })
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` })) as { error?: string };
        if (response.status === 503) revealRemoteSettings();
        throw new Error(payload.error ?? `HTTP ${response.status}`);
      }
      const result = await response.json() as { url: string; dataUrl: string; model: string; elapsedMs: number };
      if (reversePreviewUrl) {
        URL.revokeObjectURL(reversePreviewUrl);
        reversePreviewUrl = null;
      }
      reversePreview.src = result.url;
      reversePreview.hidden = false;
      status.textContent = `概念图生成完成（${result.model} · ${(result.elapsedMs / 1000).toFixed(1)} s），正在识别并生成 3D 模型…`;
      await generateFromImage({ image: result.dataUrl, sourceLabel: `文生图（${result.model}）` });
      status.textContent = `${status.textContent}\n概念图已保存：${result.url}`;
    } catch (error) {
      status.classList.add('error');
      status.textContent = `文生图失败：${error instanceof Error ? error.message : String(error)}`;
    } finally {
      t2iGenerateButton.disabled = false;
    }
  }
  t2iGenerateButton?.addEventListener('click', () => {
    void textToImageThenScene();
  });
  bindControls(engine, canvas, controlsAt, currentControls);
  const logoBillboard = createLogoBillboard(engine);
  applyVisualParams(defaultParams, 0, createBrandScene());
  logoBillboard.visible = true;
  for (const motion of motions) motion.mesh.visible = false;
  coreMesh.visible = false;
  ring.visible = false;
  controls.setOrientation(0.18, 1.32);
  void (async () => {
    try {
      const model = await loadGltf('./default-model.glb', engine.renderer as WebGLRenderer);
      if (activeModel) {
        model.dispose();
        return;
      }
      paintModelWhite(model.meshes);
      showLoadedModel(model);
      logoBillboard.visible = false;
      status.textContent = [
        '默认模型已加载',
        `${model.stats.nodes} 个节点 · ${model.stats.meshes} 个网格 · ${model.stats.triangles.toLocaleString()} 个三角面 · ${model.stats.textures} 张贴图`
      ].join('\n');
    } catch (error) {
      console.warn('默认模型加载失败，保留标志招牌', error);
    }
  })();
  const gpuInfo = engine.renderer.capabilities.gpu;
  const gpuKind: GPUKind = gpuInfo
    ? (gpuInfo.kind ?? classifyGPU(gpuInfo.renderer, gpuInfo.vendor))
    : 'unknown';
  const gpuBadge = gpuInfo
    ? `${gpuKind === 'discrete' ? '独显' : gpuKind === 'integrated' ? '集显' : gpuKind === 'software' ? '⚠ 软件' : 'GPU'} ${shortGPUName(gpuInfo.renderer)}`
    : 'GPU ?';
  {
    const hudEl = document.getElementById('hud');
    if (hudEl && gpuInfo) {
      const kind = gpuInfo.kind ?? classifyGPU(gpuInfo.renderer, gpuInfo.vendor);
      hudEl.title = `${gpuInfo.vendor} / ${gpuInfo.renderer}\n` +
        `显卡分类: ${gpuKindLabel(kind)}\n` +
        `未遮蔽型号: ${gpuInfo.unmasked ? '是' : '否（浏览器隐藏）'}\n` +
        `软件渲染: ${gpuInfo.software ? '是' : '否'}` +
        (kind === 'discrete' ? '' : '\n⚠ Windows 下网页无法强制切卡，运行 npm run gpu:high 并重启浏览器可强制用独显');
    }
  }
  let hudAccumulator = 0;
  engine.onUpdate((deltaTime) => {
    updateMotion(deltaTime);
  });
  engine.onUpdate((deltaTime) => {
    algorithmMode?.update(deltaTime);
    particlePlugin?.update(deltaTime);
    pointCloudFx?.update(deltaTime);
    ddpdmPlugin?.update(deltaTime);
    hairPlugin?.update(deltaTime);
  });
  engine.onUpdate((deltaTime) => {
    hudAccumulator += deltaTime;
    if (hudAccumulator < 0.25) return;
    hudAccumulator = 0;
    const hud = document.getElementById('hud');
    if (!hud) return;
    const stats = engine.stats;
    hud.textContent =
      `FPS ${engine.clock.fps.toFixed(0)}  |  绘制 ${stats.drawCalls}  |  三角面 ${stats.triangles}  |  ` +
      `GPU 对象 ${stats.gpuObjects}  |  WebGL${engine.renderer.capabilities.glVersion}  |  ${gpuBadge}`;
  });
  engine.start();
  const posterPanel = setupPosterPanel({
    captureScene: () => {
      engine.renderOnce();
      const snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      const snapshotContext = snapshot.getContext('2d');
      if (!snapshotContext) return null;
      snapshotContext.drawImage(canvas, 0, 0);
      return snapshot;
    }
  });
  const codeEditorPanel = setupCodeEditorPanel({
    getScene: () => lastGeneration?.scene ?? null,
    applyScene: (scene) => {
      applyVisualParams(activeParams, activeSeed, scene);
      if (lastGeneration) lastGeneration = { ...lastGeneration, scene };
    }
  });
  const materialManagerPanel = setupMaterialManager({
    getScene: () => lastGeneration?.scene ?? null,
    getOpacities: () => motions.map((motion) => motion.mesh.material.opacity),
    apply: (scene, opacities) => {
      applyVisualParams(activeParams, activeSeed, scene);
      for (let index = 0; index < opacities.length; index += 1) {
        const motion = motions[index];
        if (!motion) continue;
        const material = motion.mesh.material;
        const opacity = opacities[index] ?? 1;
        material.opacity = opacity;
        material.alphaMode = opacity < 1 ? 'blend' : 'opaque';
        material.depthWrite = opacity >= 1;
        material.markDirty();
      }
      if (lastGeneration) lastGeneration = { ...lastGeneration, scene };
    }
  });
  algorithmMode = setupAlgorithmMode({
    getTargets: xrayTargets
  });
  algorithmToggle.addEventListener('click', () => {
    if (!algorithmMode) return;
    const next = !algorithmMode.isEnabled();
    if (next) {
      if (xrayEnabled) {
        xrayToggle.checked = false;
        setXrayEnabled(false);
      }
      if (normalEnabled) {
        normalToggle.checked = false;
        setNormalEnabled(false);
      }
      stopRoughcast();
    }
    algorithmMode.setEnabled(next);
    algorithmToggle.textContent = next ? '关闭独立算法' : '开启独立算法';
    algorithmToggle.classList.toggle('active', next);
  });
  const pluginSlot = document.getElementById('visual-plugins') as HTMLElement | null;
  if (pluginSlot) {
    particlePlugin = installParticlePlugin({
      mount: pluginSlot,
      addMesh: (mesh) => engine.addMesh(mesh),
      getAnchor: () => controls.target,
      getRadius: () => Math.max(1.6, controls.distance * 0.5)
    });
    pointCloudFx = installPointCloudFxPlugin({
      mount: pluginSlot,
      addMesh: (mesh) => engine.addMesh(mesh),
      getAnchor: () => controls.target,
      getRadius: () => Math.max(1.6, controls.distance * 0.5)
    });
    ddpdmPlugin = installDdpdmPlugin({
      mount: pluginSlot,
      addMesh: (mesh) => engine.addMesh(mesh),
      getAnchor: () => controls.target,
      getRadius: () => Math.max(1.6, controls.distance * 0.5),
      onRequestExclusive: () => {
        (pointCloudFx as any)?.setMode?.(null);
      }
    });
    hairPlugin = installHairPlugin({
      mount: pluginSlot,
      addMesh: (mesh) => engine.addMesh(mesh),
      getAnchor: () => controls.target,
      getRadius: () => Math.max(1.2, controls.distance * 0.28)
    });
    roughcastPlugin = installRoughcastPlugin({
      mount: pluginSlot,
      getTargets: xrayTargets,
      onRequestExclusive: () => {
        if (xrayEnabled) {
          xrayToggle.checked = false;
          setXrayEnabled(false);
        }
        if (normalEnabled) {
          normalToggle.checked = false;
          setNormalEnabled(false);
        }
        if (algorithmMode?.isEnabled()) {
          algorithmMode.setEnabled(false);
          algorithmToggle.textContent = '开启独立算法';
          algorithmToggle.classList.remove('active');
        }
      }
    });
  }
  const lensPanel = setupLensPanel({
    controls,
    cameraNode,
    canvas
  });
  setupRadialMenu();
  setupGalleryPanel({
    renderer: engine.renderer as WebGLRenderer,
    sceneRoot: engine.world.root,
    loadSingle: (source) => loadExternalModel(source),
    notify: (message, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    }
  });
  setupScenePanel({
    onLoadScene: (scene) => applyVisualParams(activeParams, activeSeed, scene),
    notify: (message, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    }
  });
  layersPanel = setupLayersPanel({
    getLayers: currentLayers,
    notify: (message, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    }
  });
  const editor = setupMeshEditorPanel({
    engine,
    renderer: engine.renderer as WebGLRenderer,
    canvas,
    sceneRoot: engine.world.root,
    getActiveModelRoot: () => activeModel?.root ?? engine.world.root,
    controls,
    notify: (message, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    },
    onActiveChanged: (active) => {
      editorActive = active;
    }
  });
  bindMeshEditorPanel(document, editor);
  installSelectionTools({
    engine,
    renderer: engine.renderer as WebGLRenderer,
    canvas,
    sceneRoot: engine.world.root,
    getActiveModelRoot: () => activeModel?.root ?? engine.world.root,
    getCameraNode: () => paneControls[activePane].cameraNode,
    notify: (message, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    }
  });
  installBrushTools({
    engine,
    renderer: engine.renderer as WebGLRenderer,
    canvas,
    sceneRoot: engine.world.root,
    getActiveModelRoot: () => activeModel?.root ?? engine.world.root,
    getCameraNode: () => paneControls[activePane].cameraNode,
    notify: (message: string, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    }
  });
  const sculpt = installSculptBrush({
    engine,
    canvas,
    sceneRoot: engine.world.root,
    getActiveModelRoot: () => activeModel?.root ?? engine.world.root,
    controls,
    notify: (message: string, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    },
    onActiveChanged: (active) => {
      document.body.classList.toggle('sculpt-active', active);
      window.dispatchEvent(new CustomEvent('nova3d:sculpt', { detail: { active } }));
    }
  });
  bindSculptPanel(document, sculpt);
  const rig = installRigTools({
    engine,
    canvas,
    sceneRoot: engine.world.root,
    getSkeletons: () => activeModel?.skeletons ?? [],
    controls,
    notify: (message: string, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    },
    onActiveChanged: (active) => {
      window.dispatchEvent(new CustomEvent('nova3d:rig', { detail: { active } }));
    },
    onPoseChanged: () => window.dispatchEvent(new CustomEvent('nova3d:rig-pose'))
  });
  bindRigPanel(document, rig);
  installTransformGizmo({
    engine,
    renderer: engine.renderer as WebGLRenderer,
    canvas,
    sceneRoot: engine.world.root,
    getActiveModelRoot: () => activeModel?.root ?? null,
    getCameraNode: () => (quadViewEnabled ? paneControls[activePane].cameraNode : cameraNode),
    getControls: () => currentControls(),
    notify: (message: string, isError = false) => {
      status.classList.toggle('error', isError);
      status.textContent = message;
    }
  });
  const toolbar = document.getElementById('view-tools') as HTMLDivElement | null;
  if (toolbar && controls) {
    viewTools = bindViewTools(toolbar, controls, (enabled: boolean) => {
      quadViewEnabled = enabled;
      applyQuadViewLayout();
    });
  }
  function enterPane(pane: PaneKey): void {
    if (!quadViewEnabled) return;
    if (pane !== 'main') {
      const source = paneControls[pane];
      cameraNode.camera.setOrthographic(source.distance * 1.35, cameraNode.camera.near, cameraNode.camera.far);
      controls.copyPoseFrom(source);
    }
    viewTools?.exitQuad();
    viewTools?.setActive(pane === 'main' ? 'perspective' : pane);
  }
  canvas.addEventListener('dblclick', (event: MouseEvent) => {
    if (!quadViewEnabled) return;
    const rect = canvas.getBoundingClientRect();
    enterPane(paneAt(event.clientX - rect.left, event.clientY - rect.top));
  });
  generateForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void generateScene(promptInput.value);
  });
  (window as any).nova = {
    engine,
    controls,
    cameraNode,
    generate: generateScene,
    generateFromImage,
    applyScene: (scene: GeneratedScene) => {
      applyVisualParams(activeParams, activeSeed, scene);
      const base = lastGeneration ?? {
        prompt: '远程视觉室内场景',
        seed: activeSeed,
        source: 'vision+operators',
        latencyMs: 0,
        params: activeParams,
        latent: [] as number[],
        diagnostics: {
          inferenceAttempted: false,
          inferenceUsed: false,
          qwenAttempted: true,
          qwenUsed: true,
          modelProvider: 'remote' as SceneModelProvider,
          modelName: 'remote-vision',
          operatorCalls: 0,
          operatorElapsedMs: 0
        }
      };
      lastGeneration = { ...base, scene };
    },
    loadModel: loadExternalModel,
    editor,
    sculpt,
    rig,
    poster: posterPanel,
    codeEditor: codeEditorPanel,
    materialManager: materialManagerPanel,
    lens: lensPanel,
    get activeModel() { return activeModel; },
    get lastGeneration() { return lastGeneration; },
    get activeSeed() { return activeSeed; },
    get sculptStats() {
      return sculpt.state();
    },
    get rigStats() {
      return rig.state();
    },
    get particleStats() {
      return particlePlugin ? particlePlugin.stats() : null;
    },
    get pointCloudStats() {
      return pointCloudFx ? pointCloudFx.stats() : null;
    },
    get ddpdmStats() {
      return ddpdmPlugin ? ddpdmPlugin.stats() : null;
    },
    setDdpdmEnabled: (enabled: boolean) => ddpdmPlugin?.setEnabled(enabled),
    setPointCloudMode: (mode: 'model' | 'nebula' | 'sandbox' | null) => pointCloudFx?.setMode(mode),
    get viewState() {
      const pos = cameraNode.transform.position;
      return {
        projection: cameraNode.camera.projection,
        position: { x: +pos.x.toFixed(3), y: +pos.y.toFixed(3), z: +pos.z.toFixed(3) },
        viewport: { ...cameraNode.camera.viewport },
        distance: +controls.distance.toFixed(3),
        polar: +controls.polar.toFixed(4)
      };
    },
    get quadState() {
      const sats = engine.viewportCameras ?? [];
      return {
        enabled: quadViewEnabled,
        activePane,
        extraCount: sats.length,
        extras: sats.map((cam: any) => ({
          name: cam.name,
          projection: cam.projection,
          viewport: { ...cam.viewport }
        }))
      };
    }
  };
  installLlmChat();
  installNeuralPanel({ loadModel: (source) => loadExternalModel(source as ArrayBuffer | string) });
  installModelRasterBridge();
  installSpatialBridge(() => particlePlugin ? particlePlugin.stats() : null);
  installPhotoMotionBridge();
  installModelDeformBridge();
  (window as unknown as Record<string, unknown>).__novaPointCloudFx = {
    pushSandboxCloud: (payload: { before: number[]; after: number[]; edges?: number; mode?: 'smooth' | 'denoise' }) =>
      pointCloudFx?.pushSandboxCloud(payload),
    setMode: (mode: 'model' | 'nebula' | 'sandbox' | null) => pointCloudFx?.setMode(mode),
    stats: () => pointCloudFx?.stats()
  };
  console.log('[Nova3D] 生成式渲染已启动', engine.renderer.capabilities);
}
type ViewPreset = 'top' | 'front' | 'left' | 'right' | 'perspective';
function bindViewTools(
  toolbar: HTMLDivElement,
  controls: OrbitControls,
  setQuadView: (enabled: boolean) => void
): { applyPreset: (view: ViewPreset) => void; setActive: (view: ViewPreset) => void; exitQuad: () => void } {
  toolbar.classList.add('show');
  const setActive = (view: ViewPreset): void => {
    const buttons = toolbar.querySelectorAll<HTMLButtonElement>('button');
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('active', buttons[i].dataset.view === view);
    }
  };
  const buttons = toolbar.querySelectorAll<HTMLButtonElement>('button');
  const quadButton = toolbar.querySelector<HTMLButtonElement>('#view-quad');
  let quadActive = false;
  const closeQuad = (): void => {
    if (!quadActive) return;
    quadActive = false;
    quadButton?.classList.remove('active');
    setQuadView(false);
  };
  for (let i = 0; i < buttons.length; i++) {
    const button = buttons[i];
    if (button === quadButton) {
      button.addEventListener('click', () => {
        quadActive = !quadActive;
        button.classList.toggle('active', quadActive);
        setQuadView(quadActive);
      });
      continue;
    }
    button.addEventListener('click', () => {
      const view = button.dataset.view as ViewPreset | undefined;
      if (!view) return;
      closeQuad();
      controls.setView(view);
      setActive(view);
    });
  }
  return {
    applyPreset: (view: ViewPreset): void => {
      controls.setView(view);
      setActive(view);
    },
    setActive,
    exitQuad: closeQuad
  };
}
function bindMeshEditorPanel(doc: Document, editor: MeshEditor): void {
  const toggle = doc.getElementById('meshedit-toggle') as HTMLButtonElement | null;
  const state = doc.getElementById('meshedit-state') as HTMLSpanElement | null;
  const modeButtons: Array<[string, MeshEditor['selectModeValue']]> = [
    ['meshedit-mode-vertex', 'vertex'],
    ['meshedit-mode-edge', 'edge'],
    ['meshedit-mode-face', 'face'],
    ['meshedit-mode-object', 'object']
  ];
  const refresh = () => {
    if (state) state.textContent = editor.active ? `编辑中 · ${editor.vertexCount} 顶点 / ${editor.triangleCount} 面` : '';
    if (toggle) toggle.textContent = editor.active ? '退出编辑模式' : '进入编辑模式';
  };
  toggle?.addEventListener('click', () => {
    if (editor.active) editor.exit();
    else editor.enter();
    refresh();
  });
  for (const [id, mode] of modeButtons) {
    const button = doc.getElementById(id) as HTMLButtonElement | null;
    if (!button) continue;
    button.addEventListener('click', () => {
      editor.setSelectMode(mode);
      for (const [otherId] of modeButtons) {
        doc.getElementById(otherId)?.classList.remove('active');
      }
      button.classList.add('active');
    });
  }
  doc.getElementById('meshedit-extrude')?.addEventListener('click', () => { editor.extrudeFaces(); refresh(); });
  doc.getElementById('meshedit-subdivide')?.addEventListener('click', () => { editor.subdivideFaces(); refresh(); });
  doc.getElementById('meshedit-delete')?.addEventListener('click', () => { editor.deleteFaces(); refresh(); });
  doc.getElementById('meshedit-delete-vertex')?.addEventListener('click', () => { editor.deleteVertices(); refresh(); });
  doc.getElementById('meshedit-weld')?.addEventListener('click', () => { editor.weld(); refresh(); });
  doc.getElementById('meshedit-undo')?.addEventListener('click', () => { editor.undo(); refresh(); });
  doc.getElementById('meshedit-rotate-normal')?.addEventListener('click', () => { editor.rotateNormals(0.3); refresh(); });
  doc.getElementById('meshedit-reset-normal')?.addEventListener('click', () => { editor.resetNormals(); refresh(); });
  doc.getElementById('meshedit-merge')?.addEventListener('click', () => { editor.mergeSelected(); refresh(); });
  doc.getElementById('meshedit-unmerge')?.addEventListener('click', () => { editor.unmergeLast(); refresh(); });
}
type RailTool = 'select' | 'rotate' | 'zoom' | 'move' | 'box-select' | 'point-select' | 'line-select' | 'face-select'
  | 'smooth-brush' | 'gaussian-brush' | 'sculpt-brush' | 'pressure-brush' | 'gizmo';
let railTool: RailTool = 'rotate';
function cursorForTool(tool: RailTool): string {
  if (tool === 'box-select') return 'crosshair';
  if (tool === 'point-select' || tool === 'line-select' || tool === 'face-select') return 'cell';
  if (tool.endsWith('-brush') || tool === 'gizmo') return 'none';
  return tool === 'move' ? 'move' : tool === 'zoom' ? 'zoom-in' : tool === 'select' ? 'default' : 'grab';
}
function panTarget(controls: OrbitControls, dx: number, dy: number): void {
  const scale = controls.distance * 0.0018;
  const sinA = Math.sin(controls.azimuth);
  const cosA = Math.cos(controls.azimuth);
  const sinP = Math.sin(controls.polar);
  const rightX = cosA;
  const rightZ = -sinA;
  const upX = -sinA * Math.cos(controls.polar);
  const upY = sinP;
  const upZ = -cosA * Math.cos(controls.polar);
  controls.target.x -= (dx * rightX - dy * upX) * scale;
  controls.target.y += dy * upY * scale;
  controls.target.z -= (dx * rightZ - dy * upZ) * scale;
  controls.apply(false);
}
function bindToolRail(canvas: HTMLCanvasElement, currentControls: () => OrbitControls): void {
  const rail = document.getElementById('tool-rail');
  if (!rail) return;
  const select = (tool: RailTool): void => {
    railTool = tool;
    rail.querySelectorAll<HTMLButtonElement>('.tool').forEach((button) => {
      button.classList.toggle('active', button.dataset.tool === tool);
    });
    canvas.style.cursor = cursorForTool(tool);
    document.dispatchEvent(new CustomEvent('nova3d:tool', { detail: { tool } }));
  };
  rail.addEventListener('click', (event) => {
    const button = (event.target as Element)?.closest<HTMLButtonElement>('.tool');
    const tool = button?.dataset.tool as RailTool | undefined;
    if (tool) select(tool);
  });
  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    const map: Record<string, RailTool> = {
      KeyV: 'select', KeyR: 'rotate', KeyZ: 'zoom', KeyM: 'move',
      KeyB: 'box-select', Digit1: 'point-select', Digit2: 'line-select', Digit3: 'face-select',
      KeyS: 'smooth-brush', KeyG: 'gaussian-brush', KeyT: 'sculpt-brush', KeyP: 'pressure-brush',
      KeyK: 'gizmo'
    };
    const tool = map[event.code];
    if (tool) select(tool);
  });
  Object.assign(window as unknown as Record<string, unknown>, {
    __toolRail: { get tool(): RailTool { return railTool; }, set: select }
  });
  select(railTool);
  void currentControls;
}
function bindControls(
  engine: any,
  canvas: HTMLCanvasElement,
  controlsAt: (x: number, y: number) => OrbitControls,
  currentControls: () => OrbitControls
): void {
  let dragging = false;
  let active: OrbitControls | null = null;
  let lastX = 0;
  let lastY = 0;
  let cursorOwned = false;
  bindToolRail(canvas, currentControls);
  engine.onPointer.push((event: any) => {
    switch (event.type) {
      case 'pointerdown':
        active = controlsAt(event.x, event.y);
        dragging = true;
        lastX = event.x;
        lastY = event.y;
        if (railTool === 'rotate') {
          active.onPointerDown(event.x, event.y);
        }
        if (active.enabled && !cursorOwned && railTool === 'rotate') {
          canvas.style.cursor = 'grabbing';
          cursorOwned = true;
        }
        break;
      case 'pointermove': {
        if (!dragging || !active) break;
        const dx = event.x - lastX;
        const dy = event.y - lastY;
        lastX = event.x;
        lastY = event.y;
        if (railTool === 'rotate') {
          active.onPointerMove(event.x, event.y);
        } else if (railTool === 'zoom') {
          active.onWheel(-dy * 2.5);
        } else if (railTool === 'move') {
          panTarget(active, dx, dy);
        }
        break;
      }
      case 'pointerup':
        dragging = false;
        active?.onPointerUp();
        if (cursorOwned) {
          canvas.style.cursor = cursorForTool(railTool);
          cursorOwned = false;
        }
        break;
    }
    if (event.raw?.deltaY !== undefined) {
      controlsAt(event.x, event.y).onWheel(event.raw.deltaY, event.raw.deltaMode ?? 0);
    }
  });
  window.addEventListener('wheel', (event: WheelEvent) => {
    if (event.target === canvas || event.deltaY === 0) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable], .no-orbit-wheel')) return;
    event.preventDefault();
    currentControls().onWheel(event.deltaY, event.deltaMode);
  }, { passive: false });
  engine.onTouch.push((event: any) => {
    switch (event.type) {
      case 'touchstart': {
        const point = event.touches?.[0];
        active = point ? controlsAt(point.x, point.y) : currentControls();
        active.onTouchStart(event.touches);
        break;
      }
      case 'touchmove':
        active?.onTouch(event.touches);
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
async function bootstrap(): Promise<GPUPreference> {
  let preference = resolveInitialGPUPreference();
  if (!preference) {
    preference = await showGPUOnboarding();
  }
  await main(preference);
  return preference;
}
function setupGPUMenu(currentPreference: GPUPreference): void {
  const info = probeGPU(currentPreference);
  const kind: GPUKind = info
    ? (info.kind ?? classifyGPU(info.renderer, info.vendor))
    : 'unknown';
  const current = document.getElementById('gpu-current');
  if (current) {
    if (info) {
      const name = info.unmasked ? info.renderer : `${info.renderer}（浏览器未披露型号）`;
      current.textContent = `偏好：${labelForPreference(currentPreference)} · 实际：${gpuKindLabel(kind)} · ${name}`;
    } else {
      current.textContent = `偏好：${labelForPreference(currentPreference)} · 未能探测显卡`;
    }
  }
  const fix = document.getElementById('gpu-fix');
  if (fix) {
    if (kind === 'discrete') {
      fix.hidden = true;
    } else {
      fix.hidden = false;
      fix.textContent = '当前未使用独立显卡。Windows 下网页无法强制切卡，请在项目根目录运行 ';
      const code = document.createElement('code');
      code.textContent = 'npm run gpu:high';
      fix.appendChild(code);
      fix.appendChild(document.createTextNode(
        '，然后完全关闭浏览器再打开。可用 npm run gpu:status 查询状态。'
      ));
    }
  }
  const button = document.getElementById('gpu-reconfigure');
  if (button) button.addEventListener('click', () => restartGPUOnboarding());
}
function labelForPreference(pref: GPUPreference): string {
  return pref === 'high-performance' ? '高性能显卡（独显优先）'
    : pref === 'low-power' ? '省电显卡（集显优先）'
    : '系统自动';
}
bootstrap().then((preference) => {
  setupGPUMenu(preference);
}).catch((error) => {
  console.error('[Nova3D] 示例启动失败', error);
  const element = document.getElementById('error');
  if (element) {
    element.style.display = 'block';
    element.textContent = String(error?.stack ?? error);
  }
});
