import {
  Color,
  GeometryFactory,
  Light,
  LightNode,
  Material,
  Mesh,
  OrbitControls,
  Vec3,
  createEngine,
  installXiaomoVmm,
  projectSceneToMeshPool,
  type CameraNode,
  type Engine,
  type GeneratedSceneLike,
  type GeneratedSceneObjectLike,
  type Geometry,
  type Node,
  type WebGLRenderer
} from '@nova3d/engine';
import { linearBlockingSolver } from '@nova3d/video';
import type { SceneAsset, ScenePrimitive, Shot, VideoProject } from '@nova3d/video';
import { loadGltf } from './gltfLoader';
import { classifySceneMaterial, getSceneTexture, sceneTextureTiling } from './sceneTextures';
import {
  bindViewportControls,
  createAxesHelper,
  createLogoBillboard,
  createMeshPool,
  paintModelWhite,
  createQuadView,
  createStageEnvironment,
  gpuBadgeInfo,
  hslToColor,
  updateContactShadow,
  updateHud,
  type MeshMotion,
  type QuadView
} from './viewportKit';
import { resolveInitialGPUPreference } from './gpuOnboarding';
const MAX_STAGE_OBJECTS = 96;
const MAX_ACTORS = 8;
const MAX_PROPS = 12;
const MAX_PRACTICALS = 1;
const MAX_GENERATED_MESHES = 128;
type SceneTextureObject = Parameters<typeof classifySceneMaterial>[0];
function stageObjects(primitives: ScenePrimitive[]): GeneratedSceneObjectLike[] {
  return primitives.slice(0, MAX_STAGE_OBJECTS).map((prim) => ({
    geometry: prim.shape === 'plane' ? 'box' : prim.shape,
    position: prim.position,
    scale: prim.shape === 'plane' ? [prim.scale[0], 0.04, prim.scale[1]] : prim.scale,
    rotation: prim.rotation ?? [0, 0, 0],
    color: prim.color,
    metallic: 0.12,
    roughness: 0.62,
    emissive: prim.emissive && prim.emissive > 0 ? '#ffffff' : '#000000',
    animation: 'static' as const
  }));
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}
function sampleCameraRig(shot: Shot, localFrame: number): {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
} {
  const keys = shot.camera.keyframes;
  if (keys.length === 0) {
    return { position: shot.camera.position, target: shot.camera.target, fov: shot.camera.fov };
  }
  const ordered = [...keys].sort((a, b) => a.frame - b.frame);
  if (localFrame <= ordered[0].frame) {
    const key = ordered[0];
    return { position: key.position, target: key.target, fov: key.fov ?? shot.camera.fov };
  }
  const last = ordered[ordered.length - 1];
  if (localFrame >= last.frame) {
    return { position: last.position, target: last.target, fov: last.fov ?? shot.camera.fov };
  }
  let left = ordered[0];
  let right = ordered[1];
  for (let i = 0; i < ordered.length - 1; i++) {
    if (localFrame >= ordered[i].frame && localFrame <= ordered[i + 1].frame) {
      left = ordered[i];
      right = ordered[i + 1];
      break;
    }
  }
  const t = (localFrame - left.frame) / Math.max(1, right.frame - left.frame);
  return {
    position: [
      lerp(left.position[0], right.position[0], t),
      lerp(left.position[1], right.position[1], t),
      lerp(left.position[2], right.position[2], t)
    ],
    target: [
      lerp(left.target[0], right.target[0], t),
      lerp(left.target[1], right.target[1], t),
      lerp(left.target[2], right.target[2], t)
    ],
    fov: lerp(left.fov ?? shot.camera.fov, right.fov ?? shot.camera.fov, t)
  };
}
function adoptCameraPose(controls: OrbitControls, cameraNode: CameraNode, target: Vec3): void {
  const pos = cameraNode.transform.position;
  const dx = pos.x - target.x;
  const dy = pos.y - target.y;
  const dz = pos.z - target.z;
  const distance = Math.max(0.5, Math.hypot(dx, dy, dz));
  const polar = Math.acos(Math.min(1, Math.max(-1, dy / distance)));
  const azimuth = Math.atan2(dx, dz);
  controls.setTarget(target);
  controls.setOrientation(azimuth, polar);
  controls.setDistance(distance);
  controls.apply(true);
}
export interface StageSelection {
  kind: 'object' | 'actor' | 'prop';
  index: number;
  label: string;
}
export interface VideoStage {
  refresh(project: VideoProject, frame: number): void;
  update(project: VideoProject, frame: number): void;
  getSelected(): StageSelection | undefined;
  setSelected(selection: StageSelection | undefined): void;
  isHighlighted(): boolean;
  setFollow(enabled: boolean): void;
  isFollow(): boolean;
  setQuadView(enabled: boolean): void;
  getCore(): VideoStageCore;
  dispose(): void;
}
export interface VideoStageCore {
  engine: Engine;
  renderer: WebGLRenderer;
  canvas: HTMLCanvasElement;
  controls: OrbitControls;
  cameraNode: CameraNode;
  motions: MeshMotion[];
  contactShadows: Mesh[];
  shadowMaterial: Material;
  keyLightNode: LightNode;
  pointLight: Light;
  applyGeneratedScene(scene: GeneratedSceneLike): void;
  showExternalModel(root: Node): void;
  clearExternalModel(): void;
  getExternalRoot(): Node | null;
  xrayTargets(): Mesh[];
  currentLayers(): Array<{ node: Mesh; name: string }>;
  getLastScene(): GeneratedSceneLike | null;
  setLastScene(scene: GeneratedSceneLike | null): void;
  setCinematicOverride(enabled: boolean, mode: 'auto' | 'static' | 'orbit' | 'dolly' | 'crane' | 'sway'): void;
  releaseFollow(): void;
}
export async function createVideoStage(canvasId: string): Promise<VideoStage> {
  const powerPreference = resolveInitialGPUPreference() ?? 'default';
  installXiaomoVmm();
  const engine = createEngine({
    canvasId,
    antialias: true,
    maxPixelRatio: 2,
    frustumCulling: true,
    powerPreference,
    sizeMode: 'canvas'
  });
  await engine.init();
  const cameraNode: CameraNode = engine.createDefaultScene({
    fov: 45,
    position: new Vec3(4, 3.4, 6),
    target: new Vec3(0, 0.8, 0)
  });
  const controls = new OrbitControls(cameraNode, {
    target: new Vec3(0, 0.9, 0),
    distance: 8,
    polar: Math.PI / 3.1,
    azimuth: Math.PI / 5,
    enableDamping: true,
    minDistance: 3,
    maxDistance: 60
  });
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
  const environment = createStageEnvironment(engine);
  const { ground } = environment;
  createAxesHelper(engine);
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
  const geometryByKind: Record<string, Geometry> = {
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
  function resolveSceneGeometry(object: GeneratedSceneObjectLike): Geometry {
    if (object.geometry === 'box') {
      const sides = object.scale.map((value) => Math.abs(value));
      const minSide = Math.min(...sides);
      const maxSide = Math.max(...sides);
      const solid = minSide >= SOLID_MIN_SIDE && maxSide / Math.max(minSide, 1e-4) <= SOLID_MAX_ASPECT;
      return solid ? roundedBoxGeometry : boxGeometry;
    }
    if (object.geometry === 'pyramid') return flatPyramidGeometry;
    return geometryByKind[object.geometry] ?? boxGeometry;
  }
  const coreMesh = new Mesh(geometries[0], new Material({
    name: 'GeneratedCore',
    metallic: 0.9,
    roughness: 0.2
  }), 'GeneratedCore');
  coreMesh.transform.position.set(0, 0.9, 0);
  engine.addMesh(coreMesh);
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
  const { motions, contactShadows, shadowMaterial } = createMeshPool(engine, geometries, MAX_GENERATED_MESHES);
  const coreShadow = new Mesh(
    GeometryFactory.cylinder(0.5, 0.5, 0.01, 24),
    shadowMaterial,
    'CoreContactShadow'
  );
  coreShadow.visible = false;
  coreShadow.renderOrder = 1;
  engine.addMesh(coreShadow);
  const keyLightNode = new LightNode(Light.directional('#FFF1D6', 2.2), 'StageKey');
  const fillLightNode = new LightNode(Light.directional('#9db4ff', 0.6), 'StageFill');
  const rimLightNode = new LightNode(Light.point('#ffffff', 1.2, 26), 'StageRim');
  const practicalNodes = Array.from({ length: MAX_PRACTICALS }, (_, i) =>
    new LightNode(Light.point('#ffd9a0', 0.8, 10), `StagePractical${i}`)
  );
  for (const node of [keyLightNode, fillLightNode, rimLightNode, ...practicalNodes]) {
    engine.world.addLight(node);
  }
  const actorMeshes = Array.from({ length: MAX_ACTORS }, (_, i) => {
    const mesh = new Mesh(
      GeometryFactory.capsule(0.22, 0.62, 4, 10),
      new Material({ name: `StageActor${i}`, metallic: 0.05, roughness: 0.55 }),
      `StageActor${i}`
    );
    mesh.visible = false;
    engine.addMesh(mesh);
    return mesh;
  });
  const propMeshes = Array.from({ length: MAX_PROPS }, (_, i) => {
    const mesh = new Mesh(GeometryFactory.box({ width: 1, height: 1, depth: 1 }), new Material({ name: `StageProp${i}` }), `StageProp${i}`);
    mesh.visible = false;
    engine.addMesh(mesh);
    return mesh;
  });
  const quad: QuadView = createQuadView(engine, canvas, cameraNode, controls, 'quad-overlay');
  bindViewportControls(engine, canvas, (x, y) => quad.controlsAt(x, y), () => quad.currentControls(), {
    wheelScope: 'canvas'
  });
  const gpuBadge = gpuBadgeInfo(engine);
  let hudAccumulator = 0;
  let builtSceneId = '';
  let appliedShotId = '';
  let follow = true;
  let animationTime = 0;
  let activeCameraMotion: 'static' | 'orbit' | 'dolly' | 'crane' | 'sway' = 'static';
  let activeCameraSpeed = 1;
  let selected: StageSelection | undefined;
  let highlighted: { mesh: Mesh; emissive: Color; intensity: number } | undefined;
  let objectMeta: Array<{ geometry: string; color: string }> = [];
  let placedShot: Shot | undefined;
  let placedProject: VideoProject | undefined;
  let lastScene: GeneratedSceneLike | null = null;
  let externalRoot: Node | null = null;
  let cameraMotionEnabled = true;
  let cameraMotionOverride: 'auto' | 'static' | 'orbit' | 'dolly' | 'crane' | 'sway' = 'auto';
  function effectiveCameraMotion(): 'static' | 'orbit' | 'dolly' | 'crane' | 'sway' {
    if (!cameraMotionEnabled) return 'static';
    return cameraMotionOverride === 'auto' ? activeCameraMotion : cameraMotionOverride;
  }
  function syncCinematic(): void {
    controls.setCinematic(follow ? 'static' : effectiveCameraMotion(), activeCameraSpeed);
  }
  function clearStageObjects(): void {
    coreMesh.visible = false;
    coreShadow.visible = false;
    ring.visible = false;
    for (const motion of motions) motion.mesh.visible = false;
    for (const shadow of contactShadows) shadow.visible = false;
    for (const mesh of actorMeshes) mesh.visible = false;
    for (const mesh of propMeshes) mesh.visible = false;
  }
  function showIdleProcedural(): void {
    if (externalRoot) return;
    coreMesh.visible = true;
    ring.visible = true;
    coreMesh.geometry = geometries[0];
    coreMesh.material.setBaseColor(hslToColor(218, 58, 62));
    coreMesh.material.emissive.copy(hslToColor(286, 85, 30));
    coreMesh.material.emissiveIntensity = 0.35;
    coreMesh.material.metallic = 0.9;
    coreMesh.material.roughness = 0.2;
    coreMesh.material.baseColorTexture = undefined;
    coreMesh.material.markDirty();
    ring.material.setBaseColor(hslToColor(286, 42, 58));
    ring.material.markDirty();
    for (const motion of motions) {
      if (motion.index >= 9) {
        motion.mesh.visible = false;
        continue;
      }
      motion.mode = 'procedural';
      motion.animation = 'static';
      motion.mesh.visible = true;
      motion.mesh.geometry = geometries[motion.index % geometries.length];
      motion.mesh.transform.setEuler(0, 0, 0);
      const hueOffset = motion.index % 2 === 0 ? 0 : 45;
      motion.mesh.material.setBaseColor(hslToColor(218 + hueOffset, 62, 54 + (motion.index % 3) * 6));
      motion.mesh.material.emissive.copy(hslToColor(286 + motion.index * 9, 88, 24));
      motion.mesh.material.emissiveIntensity = 0.25 + (motion.index % 4) * 0.12;
      motion.mesh.material.baseColorTexture = undefined;
      motion.mesh.material.baseColorTextureTransform = [1, 1, 0, 0];
      motion.mesh.material.markDirty();
      const scale = 0.9 * (0.72 + (motion.index % 4) * 0.14);
      motion.targetScale.set(scale, scale, scale);
    }
    ground.material.setBaseColor(hslToColor(218, 18, 9));
    ground.material.baseColorTexture = undefined;
    ground.material.reflection = 0;
    ground.material.markDirty();
    pointLight.color.copy(hslToColor(286, 90, 72));
    engine.world.clearColor = hslToColor(218, 28, 5);
    engine.world.fogColor = hslToColor(218, 30, 6);
    engine.world.fogNear = 11;
    engine.world.fogFar = 30;
  }
  function applyStageObjects(objects: GeneratedSceneObjectLike[], palette: string[], renderer: WebGLRenderer): void {
    clearStageObjects();
    clearHighlight();
    selected = undefined;
    objectMeta = objects.map((item) => ({ geometry: String(item.geometry), color: item.color }));
    const projection = projectSceneToMeshPool({
      title: 'stage',
      background: palette[0] ?? '#14171c',
      fog: palette[0] ?? '#14171c',
      cameraDistance: 8,
      ambient: 0.25,
      objects: objects.slice(0, MAX_STAGE_OBJECTS)
    });
    for (const warning of projection.warnings) console.warn('[video stage]', warning);
    projection.objects.forEach((object, index) => {
      const motion = motions[index];
      if (!motion) return;
      const mesh = motion.mesh;
      motion.mode = 'generated';
      motion.animation = object.animation;
      motion.phase = motion.index * 0.73;
      motion.mesh.visible = true;
      motion.mesh.geometry = resolveSceneGeometry(object);
      mesh.material.setBaseColor(object.color);
      mesh.material.emissive.copy(Color.fromString(object.emissive));
      mesh.material.emissiveIntensity = object.emissive === '#000000' ? 0 : 0.28;
      mesh.material.metallic = object.metallic;
      mesh.material.roughness = object.roughness;
      mesh.material.opacity = 1;
      mesh.material.alphaMode = 'opaque';
      mesh.material.depthWrite = true;
      const materialKind = classifySceneMaterial(object as SceneTextureObject);
      if (materialKind) {
        mesh.material.baseColorTexture = getSceneTexture(renderer, materialKind);
        const tile = sceneTextureTiling(materialKind, object.scale);
        mesh.material.baseColorTextureTransform = [tile, tile, 0, 0];
        mesh.material.reflection = materialKind === 'marble' ? 0.45 : materialKind === 'brushed' ? 0.3 : 0;
      } else {
        mesh.material.baseColorTexture = undefined;
        mesh.material.baseColorTextureTransform = [1, 1, 0, 0];
        mesh.material.reflection = 0;
      }
      mesh.material.markDirty();
      motion.targetPosition.set(...object.position);
      motion.targetScale.set(...object.scale);
      motion.basePosition.set(...object.position);
      motion.baseRotation.set(...object.rotation);
      mesh.transform.setEuler(...object.rotation);
    });
    const fog = Color.fromString(palette[0] ?? '#14171c');
    engine.world.clearColor = fog;
    engine.world.fogColor = fog;
    engine.world.fogNear = 12;
    engine.world.fogFar = 34;
    ground.material.setBaseColor(new Color(fog.r * 0.32, fog.g * 0.32, fog.b * 0.32));
    ground.material.baseColorTexture = getSceneTexture(renderer, 'ground');
    ground.material.baseColorTextureTransform = [16, 16, 0, 0];
    ground.material.reflection = 0.85;
    ground.material.markDirty();
    pointLight.color.copy(fog);
    pointLight.intensity = 0.6;
  }
  function rebuildScene(scene: SceneAsset, renderer: WebGLRenderer): void {
    logoBillboard.visible = false;
    applyStageObjects(stageObjects(scene.geometry), scene.palette, renderer);
  }
  function applyGeneratedScene(scene: GeneratedSceneLike): void {
    lastScene = scene;
    clearExternalModel();
    releaseFollow();
    logoBillboard.visible = false;
    applyStageObjects(scene.objects, [scene.background, scene.fog], engine.renderer as WebGLRenderer);
    const extent = scene.objects.reduce(
      (max, object) => Math.max(
        max,
        Math.abs(object.position[0]) + object.scale[0] / 2,
        Math.abs(object.position[2]) + object.scale[2] / 2
      ),
      0
    );
    controls.setDistance(Math.max(scene.cameraDistance || 8, extent * 2.0));
    activeCameraMotion = scene.cameraMotion ?? 'static';
    activeCameraSpeed = scene.cameraSpeed ?? 1;
    engine.world.ambientIntensity = Math.min(scene.ambient ?? 0.25, 0.45);
    syncCinematic();
  }
  function showExternalModel(root: Node): void {
    if (externalRoot && externalRoot !== root) engine.world.root.remove(externalRoot);
    externalRoot = root;
    engine.world.root.add(root);
    clearStageObjects();
    clearHighlight();
    selected = undefined;
    objectMeta = [];
    lastScene = null;
  }
  function clearExternalModel(): void {
    if (!externalRoot) return;
    engine.world.root.remove(externalRoot);
    externalRoot = null;
  }
  function xrayTargets(): Mesh[] {
    const targets: Mesh[] = [coreMesh, ring];
    for (const motion of motions) {
      if (motion.mesh.visible) targets.push(motion.mesh);
    }
    for (const mesh of actorMeshes) if (mesh.visible) targets.push(mesh);
    for (const mesh of propMeshes) if (mesh.visible) targets.push(mesh);
    if (externalRoot) {
      externalRoot.traverse((node) => {
        if (node instanceof Mesh && node.geometry.data.drawMode !== 'lines') targets.push(node);
      });
    }
    return targets;
  }
  function currentLayers(): Array<{ node: Mesh; name: string }> {
    const items: Array<{ node: Mesh; name: string }> = [];
    if (externalRoot) {
      externalRoot.traverse((node) => {
        if (node instanceof Mesh && node.geometry.data.drawMode !== 'lines') {
          const customName = typeof node.userData.layerName === 'string' ? node.userData.layerName : '';
          items.push({ node, name: customName || node.name || '网格' });
        }
      });
      return items;
    }
    const hiddenPrefixes = ['GeneratedGround', 'PerspectiveGrid', 'Axis', 'ContactShadow', 'CoreContactShadow', 'GeneratedMovingLight', 'Stage', 'Nova3DLogoBillboard'];
    const motionSet = new Set(motions.map((motion) => motion.mesh));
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
  function applyLighting(shot: Shot): void {
    const rig = shot.lighting;
    engine.world.ambientColor = Color.fromString(rig.ambientColor);
    engine.world.ambientIntensity = Math.min(rig.ambient, 0.45);
    const dimmer = rig.preset === 'night' ? 0.55 : rig.preset === 'golden-hour' ? 0.9 : 1;
    keyLightNode.light.color = Color.fromString(rig.key.color);
    keyLightNode.light.intensity = Math.min(rig.key.intensity * dimmer, 1);
    keyLightNode.transform.setPosition(...rig.key.position);
    keyLightNode.transform.lookAt(new Vec3(0, 0.8, 0));
    if (rig.fill) {
      fillLightNode.light.color = Color.fromString(rig.fill.color);
      fillLightNode.light.intensity = rig.fill.intensity;
      fillLightNode.transform.setPosition(...rig.fill.position);
      fillLightNode.transform.lookAt(new Vec3(0, 0.8, 0));
    }
    if (rig.rim) {
      rimLightNode.light.color = Color.fromString(rig.rim.color);
      rimLightNode.light.intensity = rig.rim.intensity;
      rimLightNode.light.range = 26;
      rimLightNode.transform.setPosition(...rig.rim.position);
    }
    practicalNodes.forEach((node, i) => {
      const practical = rig.practicals[i];
      if (!practical) {
        node.light.intensity = 0;
        return;
      }
      node.light.color = Color.fromString(practical.color);
      node.light.intensity = practical.intensity;
      node.light.range = 10;
      node.transform.setPosition(...practical.position);
    });
  }
  function placeActors(project: VideoProject, shot: Shot, localFrame: number): void {
    shot.actors.forEach((placement, index) => {
      const mesh = actorMeshes[index];
      if (!mesh) return;
      const actor = project.actors.find((item) => item.id === placement.actorId);
      const resolved = linearBlockingSolver.solve(placement.blocking, localFrame);
      const visible = localFrame >= placement.entry && localFrame <= placement.exit;
      mesh.visible = visible;
      if (!visible) return;
      const height = actor?.height ?? 1.7;
      const scale = height / 1.7;
      mesh.material.setBaseColor(actor?.color ?? '#c8cede');
      mesh.material.markDirty();
      mesh.transform.setScale(scale, scale, scale);
      mesh.transform.setPosition(resolved.position[0], resolved.position[1] + height * 0.5 * scale, resolved.position[2]);
      mesh.transform.setEuler(0, -(resolved.facing ?? 0), 0);
    });
    for (let i = shot.actors.length; i < actorMeshes.length; i++) actorMeshes[i].visible = false;
  }
  function placeProps(shot: Shot): void {
    shot.props.forEach((placement, index) => {
      const mesh = propMeshes[index];
      if (!mesh) return;
      mesh.visible = true;
      mesh.transform.setPosition(...placement.position);
      mesh.transform.setScale(...(placement.scale ?? [0.3, 0.3, 0.3]));
      mesh.transform.setEuler(...(placement.rotation ?? [0, 0, 0]));
    });
    for (let i = shot.props.length; i < propMeshes.length; i++) propMeshes[i].visible = false;
  }
  function followCamera(shot: Shot, localFrame: number): void {
    const rig = sampleCameraRig(shot, localFrame);
    cameraNode.camera.setPerspective(rig.fov, cameraNode.camera.near, cameraNode.camera.far);
    cameraNode.transform.setPosition(...rig.position);
    cameraNode.transform.lookAt(new Vec3(...rig.target));
  }
  function frameAt(project: VideoProject, frame: number): Shot | undefined {
    return project.shots.find((shot) => frame >= shot.start && frame < shot.start + shot.duration)
      ?? project.shots[project.shots.length - 1];
  }
  function clearHighlight(): void {
    if (!highlighted) return;
    highlighted.mesh.material.emissive.copy(highlighted.emissive);
    highlighted.mesh.material.emissiveIntensity = highlighted.intensity;
    highlighted.mesh.material.markDirty();
    highlighted = undefined;
  }
  function applyHighlight(mesh: Mesh): void {
    highlighted = { mesh, emissive: mesh.material.emissive.clone(), intensity: mesh.material.emissiveIntensity };
    mesh.material.emissive.copy(hslToColor(222, 90, 66));
    mesh.material.emissiveIntensity = 0.9;
    mesh.material.markDirty();
  }
  function meshFor(selection: StageSelection): Mesh | undefined {
    if (selection.kind === 'object') {
      const motion = motions[selection.index];
      return motion?.mode === 'generated' ? motion.mesh : undefined;
    }
    if (selection.kind === 'actor') return actorMeshes[selection.index];
    return propMeshes[selection.index];
  }
  function labelFor(selection: StageSelection): string {
    if (selection.kind === 'object') {
      const meta = objectMeta[selection.index];
      return `物体 #${selection.index + 1}${meta ? ` · ${meta.geometry}` : ''}`;
    }
    if (selection.kind === 'actor') {
      const placement = placedShot?.actors[selection.index];
      const actor = placedProject?.actors.find((item) => item.id === placement?.actorId);
      return actor ? `演员 ${actor.name}` : `演员 #${selection.index + 1}`;
    }
    const propPlacement = placedShot?.props[selection.index];
    const prop = placedProject?.props.find((item) => item.id === propPlacement?.propId);
    return prop ? `道具 ${prop.name}` : `道具 #${selection.index + 1}`;
  }
  function setSelectedInternal(selection: StageSelection | undefined): void {
    clearHighlight();
    selected = selection;
    if (selection) {
      const mesh = meshFor(selection);
      if (mesh?.visible) applyHighlight(mesh);
    }
  }
  function pickAt(clientX: number, clientY: number): StageSelection | undefined {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) return undefined;
    const camera = cameraNode.camera;
    const vp = camera.viewProjectionMatrix.elements;
    const px = ((clientX - rect.left) / rect.width) * 2 - 1;
    const py = 1 - ((clientY - rect.top) / rect.height) * 2;
    const tanHalf = Math.tan(((camera.fov * Math.PI) / 180) / 2);
    const world = new Vec3();
    let best: { selection: StageSelection; depth: number } | undefined;
    const test = (mesh: Mesh, kind: StageSelection['kind'], index: number): void => {
      if (!mesh.visible) return;
      mesh.getWorldPosition(world);
      const clipX = vp[0] * world.x + vp[4] * world.y + vp[8] * world.z + vp[12];
      const clipY = vp[1] * world.x + vp[5] * world.y + vp[9] * world.z + vp[13];
      const clipW = vp[3] * world.x + vp[7] * world.y + vp[11] * world.z + vp[15];
      if (clipW <= 0.05) return;
      const scale = Math.max(Math.abs(mesh.transform.scale.x), Math.abs(mesh.transform.scale.y), Math.abs(mesh.transform.scale.z));
      const radiusNdc = (mesh.geometry.boundingRadius * scale) / (clipW * tanHalf);
      const dx = (px - clipX / clipW) * rect.width * 0.5;
      const dy = (py - clipY / clipW) * rect.height * 0.5;
      const hitRadius = Math.max(10, radiusNdc * rect.height * 0.5);
      if (Math.hypot(dx, dy) <= hitRadius && (!best || clipW < best.depth)) {
        best = { selection: { kind, index, label: '' }, depth: clipW };
      }
    };
    for (const motion of motions) {
      if (motion.mode === 'generated') test(motion.mesh, 'object', motion.index);
    }
    if (placedShot) {
      placedShot.actors.forEach((_, index) => test(actorMeshes[index], 'actor', index));
      placedShot.props.forEach((_, index) => test(propMeshes[index], 'prop', index));
    }
    if (!best) return undefined;
    best.selection.label = labelFor(best.selection);
    return best.selection;
  }
  let pressPos = { x: 0, y: 0, time: 0 };
  canvas?.addEventListener('pointerdown', (event: PointerEvent) => {
    pressPos = { x: event.clientX, y: event.clientY, time: performance.now() };
  });
  canvas?.addEventListener('pointerup', (event: PointerEvent) => {
    const moved = Math.hypot(event.clientX - pressPos.x, event.clientY - pressPos.y);
    if (moved > 5 || performance.now() - pressPos.time > 450) return;
    const hit = pickAt(event.clientX, event.clientY);
    setSelectedInternal(hit);
    if (hit) {
      console.info('[video stage] 选中', hit.label);
    }
    canvas?.dispatchEvent(new CustomEvent('stagepick', { detail: hit ?? null }));
  });
  function releaseFollow(): void {
    follow = false;
    syncCinematic();
    adoptCameraPose(controls, cameraNode, new Vec3(0, 0.9, 0));
    canvas?.dispatchEvent(new CustomEvent('stagefollow', { detail: false }));
  }
  canvas?.addEventListener('pointerdown', () => {
    if (follow) releaseFollow();
  });
  engine.onUpdate((deltaTime: number) => {
    animationTime += deltaTime;
    const blend = 1 - Math.exp(-7 * deltaTime);
    for (const motion of motions) {
      const shadow = contactShadows[motion.index];
      if (!motion.mesh.visible) {
        shadow.visible = false;
        continue;
      }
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
          motion.mesh.transform.rotateY(deltaTime * 0.8);
        }
        updateContactShadow(motion.mesh, shadow, true);
        continue;
      }
      const index = motion.index;
      const count = 9;
      const angle = index * 2.399 + animationTime * 0.42;
      const radius = 3.4 * (0.42 + (index + 1) / count * 0.58);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = 0.35 + index / Math.max(1, count - 1) * 2.35 + Math.sin(animationTime * 1.4 + index) * 0.12;
      motion.targetPosition.set(x, y, z);
      motion.mesh.transform.position.lerp(motion.targetPosition, blend);
      const currentScale = motion.mesh.transform.scale.x;
      const nextScale = currentScale + (motion.targetScale.x - currentScale) * blend;
      motion.mesh.transform.setScale(nextScale);
      motion.mesh.transform.rotateY(deltaTime * (0.45 + index * 0.035));
      updateContactShadow(motion.mesh, shadow, true);
    }
    if (coreMesh.visible) coreMesh.transform.rotateY(deltaTime * 0.55);
    updateContactShadow(coreMesh, coreShadow, true);
    if (ring.visible) ring.transform.setEuler(Math.PI / 2, animationTime * 0.6, 0);
    pointNode.transform.position.set(
      Math.cos(animationTime * 0.8) * 3.4,
      2.2 + Math.sin(animationTime * 1.3) * 0.6,
      Math.sin(animationTime * 0.8) * 3.4
    );
    pointNode.transform.markDirty();
    if (!follow) controls.update(deltaTime);
    if (quad.enabled) quad.refreshSatelliteCameras(deltaTime, true);
  });
  engine.onUpdate((deltaTime: number) => {
    hudAccumulator += deltaTime;
    if (hudAccumulator < 0.25) return;
    hudAccumulator = 0;
    updateHud(engine, gpuBadge);
  });
  const logoBillboard = createLogoBillboard(engine);
  showIdleProcedural();
  logoBillboard.visible = true;
  coreMesh.visible = false;
  ring.visible = false;
  for (const motion of motions) motion.mesh.visible = false;
  controls.setOrientation(0.18, 1.32);
  void (async () => {
    try {
      const model = await loadGltf('./default-model.glb', engine.renderer as WebGLRenderer);
      paintModelWhite(model.meshes);
      showExternalModel(model.root);
      logoBillboard.visible = false;
    } catch (error) {
      console.warn('默认模型加载失败，保留标志招牌', error);
    }
  })();
  engine.start();
  const stage: VideoStage = {
    refresh(project, frame) {
      const shot = frameAt(project, frame);
      const scene = project.scenes.find((item) => item.id === shot?.sceneId) ?? project.scenes[0];
      if (scene && scene.id !== builtSceneId) {
        builtSceneId = scene.id;
        appliedShotId = '';
        rebuildScene(scene, engine.renderer as WebGLRenderer);
      }
      stage.update(project, frame);
    },
    update(project, frame) {
      const shot = frameAt(project, frame);
      if (!shot) {
        showIdleProcedural();
        if (!externalRoot) {
          logoBillboard.visible = true;
          coreMesh.visible = false;
          ring.visible = false;
          for (const motion of motions) motion.mesh.visible = false;
        }
        return;
      }
      if (shot.id !== appliedShotId) {
        appliedShotId = shot.id;
        applyLighting(shot);
      }
      placedShot = shot;
      placedProject = project;
      const localFrame = frame - shot.start;
      placeActors(project, shot, localFrame);
      placeProps(shot);
      if (follow) followCamera(shot, localFrame);
    },
    getSelected() {
      return selected;
    },
    setSelected(selection) {
      setSelectedInternal(selection);
    },
    isHighlighted() {
      return !!highlighted;
    },
    setFollow(enabled) {
      if (enabled) {
        follow = true;
        syncCinematic();
      } else if (follow) {
        releaseFollow();
      }
    },
    isFollow() {
      return follow;
    },
    setQuadView(enabled) {
      quad.toggle(enabled);
    },
    getCore() {
      return {
        engine,
        renderer: engine.renderer as WebGLRenderer,
        canvas,
        controls,
        cameraNode,
        motions,
        contactShadows,
        shadowMaterial,
        keyLightNode,
        pointLight,
        applyGeneratedScene,
        showExternalModel,
        clearExternalModel,
        getExternalRoot: () => externalRoot,
        xrayTargets,
        currentLayers,
        getLastScene: () => lastScene,
        setLastScene(scene) {
          lastScene = scene;
        },
        setCinematicOverride(enabled, mode) {
          cameraMotionEnabled = enabled;
          cameraMotionOverride = mode;
          syncCinematic();
        },
        releaseFollow
      };
    },
    dispose() {
      engine.stop();
      engine.dispose();
    }
  };
  return stage;
}
