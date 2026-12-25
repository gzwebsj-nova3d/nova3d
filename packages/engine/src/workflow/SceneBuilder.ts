import {
  Camera,
  CameraNode,
  Color,
  GeometryFactory,
  Light,
  LightNode,
  Material,
  Mesh,
  Node,
  Vec3,
  stableFeature,
  type Geometry,
  type GeometryCache
} from '@nova3d/core';
import type { World } from '../control/World';
import {
  validateSceneSpec,
  type SceneGeometry,
  type SceneLight,
  type SceneMaterial,
  type SceneNode,
  type SceneSpec
} from './SceneSpec';
export interface BuildReport {
  meshes: number;
  lights: number;
  camera: boolean;
  skipped: string[];
  warnings: string[];
}
export interface SceneBuildOptions {
  clear?: boolean;
  ensureCamera?: boolean;
  ensureLight?: boolean;
  geometryCache?: GeometryCache;
  stats?: { geometryCacheHits: number; geometryBuilds: number };
}
const DEFAULT_BG = '#14171c';
export function buildScene(
  world: World,
  spec: SceneSpec | string,
  options: SceneBuildOptions = {}
): BuildReport {
  const opts = { clear: true, ensureCamera: true, ensureLight: true, ...options };
  const report: BuildReport = { meshes: 0, lights: 0, camera: false, skipped: [], warnings: [] };
  let parsed: SceneSpec;
  if (typeof spec === 'string') {
    try {
      parsed = JSON.parse(spec) as SceneSpec;
    } catch (e) {
      report.skipped.push(`JSON 解析失败: ${(e as Error).message}`);
      return report;
    }
  } else {
    parsed = spec;
  }
  const validation = validateSceneSpec(parsed);
  report.warnings.push(...validation.warnings);
  if (!validation.ok) {
    report.skipped.push(...validation.errors);
  }
  if (opts.clear) {
    for (const child of [...world.root.children]) world.root.remove(child);
    world.mainCameraNode = null;
  }
  world.clearColor = safeColor(parsed.background, DEFAULT_BG);
  if (parsed.fog && typeof parsed.fog === 'object') {
    world.fogColor = safeColor(parsed.fog.color, DEFAULT_BG);
    world.fogNear = finite(parsed.fog.near, 10);
    world.fogFar = finite(parsed.fog.far, 0);
  } else {
    world.fogFar = 0;
  }
  if (parsed.ambient && typeof parsed.ambient === 'object') {
    world.ambientColor = safeColor(parsed.ambient.color, '#ffffff');
    world.ambientIntensity = clamp(finite(parsed.ambient.intensity, 0.25), 0, 5);
  }
  if (Array.isArray(parsed.lights)) {
    for (const [i, light] of parsed.lights.entries()) {
      const node = buildLight(light, i);
      if (!node) {
        report.skipped.push(`lights[${i}]: 无法构建`);
        continue;
      }
      world.addLight(node);
      report.lights++;
    }
  }
  if (Array.isArray(parsed.nodes)) {
    for (const [i, nodeSpec] of parsed.nodes.entries()) {
      const node = buildNode(nodeSpec, `nodes[${i}]`, report, opts.geometryCache, opts.stats);
      if (node) world.root.add(node);
    }
  }
  if (parsed.camera && typeof parsed.camera === 'object') {
    const cameraNode = buildCamera(parsed.camera);
    world.setMainCamera(cameraNode);
    report.camera = true;
  }
  if (!report.camera && opts.ensureCamera) {
    world.setMainCamera(defaultCamera());
    report.warnings.push('输入未提供相机，已补默认相机');
  }
  if (report.lights === 0 && !parsed.ambient && opts.ensureLight) {
    world.ambientColor = Color.fromString('#ffffff');
    world.ambientIntensity = 0.25;
    const sun = LightNodeFrom(Light.directional('#ffffff', 1.6), 'Sun', [-45, 35, 0]);
    world.addLight(sun);
    report.lights++;
    report.warnings.push('输入未提供灯光，已补默认环境光+平行光');
  }
  return report;
}
export function buildNodeTree(
  spec: SceneSpec | string,
  options: Pick<SceneBuildOptions, 'geometryCache' | 'stats'> = {}
): { root: Node; report: BuildReport } {
  const report: BuildReport = { meshes: 0, lights: 0, camera: false, skipped: [], warnings: [] };
  let parsed: SceneSpec;
  try {
    parsed = typeof spec === 'string' ? (JSON.parse(spec) as SceneSpec) : spec;
  } catch (e) {
    report.skipped.push(`JSON 解析失败: ${(e as Error).message}`);
    return { root: new Node('Scene'), report };
  }
  const root = new Node(parsed.name || 'Scene');
  if (Array.isArray(parsed.nodes)) {
    parsed.nodes.forEach((n, i) => {
      const node = buildNode(n, `nodes[${i}]`, report, options.geometryCache, options.stats);
      if (node) root.add(node);
    });
  }
  return { root, report };
}
function buildNode(
  spec: SceneNode,
  path: string,
  report: BuildReport,
  geometryCache?: GeometryCache,
  stats?: { geometryCacheHits: number; geometryBuilds: number }
): Node | null {
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) {
    report.skipped.push(`${path}: 节点不是对象`);
    return null;
  }
  let node: Node;
  if (spec.mesh && typeof spec.mesh === 'object') {
    const geometry = buildGeometry(spec.mesh.geometry, `${path}.mesh.geometry`, report, geometryCache, stats);
    if (!geometry) return null;
    const material = buildMaterial(spec.mesh.material);
    const mesh = new Mesh(geometry, material, spec.name || 'Mesh');
    const instances = finite(spec.mesh.instances, 1);
    mesh.instanceCount = Math.max(1, Math.floor(instances));
    node = mesh;
    report.meshes++;
  } else {
    node = new Node(spec.name || 'Node');
  }
  applyTransform(node, spec, path, report);
  if (Array.isArray(spec.children)) {
    spec.children.forEach((child, i) => {
      const built = buildNode(child, `${path}.children[${i}]`, report, geometryCache, stats);
      if (built) node.add(built);
    });
  }
  return node;
}
function applyTransform(node: Node, spec: SceneNode, path: string, report: BuildReport): void {
  if (Array.isArray(spec.position) && spec.position.length === 3) {
    node.transform.setPosition(spec.position[0], spec.position[1], spec.position[2]);
  }
  if (Array.isArray(spec.rotation) && spec.rotation.length === 3) {
    node.transform.setEuler(spec.rotation[0], spec.rotation[1], spec.rotation[2]);
  }
  if (spec.scale !== undefined) {
    if (typeof spec.scale === 'number') {
      node.transform.setScale(spec.scale);
    } else if (Array.isArray(spec.scale) && spec.scale.length === 3) {
      node.transform.setScale(spec.scale[0], spec.scale[1], spec.scale[2]);
    } else {
      report.skipped.push(`${path}.scale: 格式非法，已忽略`);
    }
  }
}
function buildGeometry(
  spec: SceneGeometry | undefined,
  path: string,
  report: BuildReport,
  geometryCache?: GeometryCache,
  stats?: { geometryCacheHits: number; geometryBuilds: number }
): Geometry | null {
  if (!spec || typeof spec !== 'object' || typeof spec.type !== 'string') {
    report.skipped.push(`${path}: 缺少 geometry.type`);
    return null;
  }
  const args = Array.isArray(spec.args) ? spec.args.filter((n) => typeof n === 'number' && Number.isFinite(n)) : [];
  const seg = Math.max(3, Math.min(64, Math.floor(finite(spec.segments, 0) || 16)));
  const n = (i: number, d: number) => (args[i] !== undefined && args[i] > 0 ? args[i] : d);
  const cacheKey = geometryCache ? `geo:${stableFeature({ type: spec.type, args, seg })}` : '';
  if (geometryCache) {
    const cached = geometryCache.get(cacheKey);
    if (cached) {
      stats && stats.geometryCacheHits++;
      return cached;
    }
  }
  stats && stats.geometryBuilds++;
  let built: Geometry | null = null;
  try {
    switch (spec.type) {
      case 'box':
        built = GeometryFactory.box({ width: n(0, 1), height: n(1, 1), depth: n(2, 1), segments: Math.max(1, Math.floor(n(3, 1))) });
        break;
      case 'sphere':
        built = GeometryFactory.sphere(n(0, 0.5), seg, Math.max(2, Math.floor(seg / 2)));
        break;
      case 'plane':
        built = GeometryFactory.plane(n(0, 1), n(1, 1));
        break;
      case 'cylinder':
        built = GeometryFactory.cylinder(n(0, 0.5), n(1, n(0, 0.5)), n(2, 1), seg);
        break;
      case 'cone':
        built = GeometryFactory.cone(n(0, 0.5), n(1, 1), seg);
        break;
      case 'torus':
        built = GeometryFactory.torus(n(0, 0.5), n(1, 0.15), Math.min(seg, 24), Math.max(8, seg * 2));
        break;
      case 'icosphere':
        built = GeometryFactory.icosphere(n(0, 0.5));
        break;
      case 'capsule':
        built = GeometryFactory.capsule(n(0, 0.35), n(1, 0.3), Math.max(2, Math.floor(n(2, 4))), Math.max(3, Math.floor(n(3, 10))));
        break;
      case 'pyramid':
        built = GeometryFactory.flatNormals(GeometryFactory.cone(n(0, 0.5), n(1, 1), 4));
        break;
      case 'wedge':
        built = GeometryFactory.wedge(n(0, 1), n(1, 1), n(2, 1));
        break;
      case 'ribbon':
        built = GeometryFactory.ribbon(Math.max(4, Math.floor(n(0, 10))));
        break;
      default:
        report.skipped.push(`${path}: 未知几何体 "${spec.type}"`);
        return null;
    }
  } catch (e) {
    report.skipped.push(`${path}: 几何体构建失败 ${(e as Error).message}`);
    return null;
  }
  if (built && geometryCache) geometryCache.set(cacheKey, built);
  return built;
}
function buildMaterial(spec: SceneMaterial | undefined): Material {
  const s = spec && typeof spec === 'object' ? spec : {};
  const type = s.wireframe ? 'wireframe' : s.unlit ? 'unlit' : 'standard';
  const material = new Material({
    name: 'AIMaterial',
    type,
    baseColor: safeColor(s.color, '#ffffff'),
    metallic: clamp(finite(s.metallic, 0), 0, 1),
    roughness: clamp(finite(s.roughness, 0.8), 0, 1),
    opacity: clamp(finite(s.opacity, 1), 0, 1),
    side: s.side === 'back' || s.side === 'double' ? s.side : 'front'
  });
  if (s.emissive) {
    material.emissive = safeColor(s.emissive, '#000000');
    material.emissiveIntensity = clamp(finite(s.emissiveIntensity, 1), 0, 10);
  }
  return material;
}
function buildLight(spec: SceneLight, index: number): LightNode | null {
  if (!spec || typeof spec !== 'object') return null;
  const intensity = clamp(finite(spec.intensity, 1), 0, 20);
  const color = safeColor(spec.color, '#ffffff');
  switch (spec.type) {
    case 'ambient':
      return LightNodeFrom(Light.ambient(color, intensity), `Ambient_${index}`);
    case 'directional': {
      const node = LightNodeFrom(Light.directional(color, intensity), `Directional_${index}`);
      if (Array.isArray(spec.position) && spec.position.length === 3) {
        node.transform.setPosition(spec.position[0], spec.position[1], spec.position[2]);
        node.transform.setEuler(-30, 30, 0);
      }
      return node;
    }
    case 'point': {
      const node = LightNodeFrom(Light.point(color, intensity, clamp(finite(spec.range, 12), 0, 1000)), `Point_${index}`);
      if (Array.isArray(spec.position) && spec.position.length === 3) {
        node.transform.setPosition(spec.position[0], spec.position[1], spec.position[2]);
      }
      return node;
    }
    default:
      return null;
  }
}
function LightNodeFrom(light: Light, name: string, euler?: [number, number, number]): LightNode {
  const node = new LightNode(light, name);
  if (euler) node.transform.setEuler(euler[0], euler[1], euler[2]);
  return node;
}
function buildCamera(spec: NonNullable<SceneSpec['camera']>): CameraNode {
  const camera = new Camera('AICamera');
  camera.setPerspective(
    clamp(finite(spec.fov, 50), 10, 120),
    clamp(finite(spec.near, 0.1), 0.001, 100),
    Math.max(finite(spec.far, 1000), 1)
  );
  const node = new CameraNode(camera, 'AICamera');
  const pos = spec.position;
  node.transform.setPosition(
    finite(pos?.[0], 4),
    finite(pos?.[1], 4),
    finite(pos?.[2], 6)
  );
  const target = spec.target;
  node.transform.lookAt(new Vec3(finite(target?.[0], 0), finite(target?.[1], 0), finite(target?.[2], 0)));
  return node;
}
function defaultCamera(): CameraNode {
  const node = new CameraNode(new Camera('DefaultCamera').setPerspective(50, 0.1, 1000), 'DefaultCamera');
  node.transform.setPosition(4, 4, 6);
  node.transform.lookAt(new Vec3(0, 0, 0));
  return node;
}
const NAMED_COLORS: Record<string, string> = {
  white: '#ffffff', black: '#000000', red: '#ff0000', green: '#00ff00', blue: '#0000ff',
  yellow: '#ffff00', orange: '#ffa500', purple: '#800080', pink: '#ffc0cb', gray: '#808080',
  grey: '#808080', cyan: '#00ffff', magenta: '#ff00ff', brown: '#a52a2a', gold: '#ffd700',
  silver: '#c0c0c0', teal: '#008080', navy: '#000080', lime: '#00ff00', coral: '#ff7f50'
};
function safeColor(value: unknown, fallback: string): Color {
  if (typeof value !== 'string') return Color.fromString(fallback);
  const s = value.trim();
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (/^[0-9a-f]{3}$|^[0-9a-f]{6}$|^[0-9a-f]{8}$/i.test(hex)) {
      return Color.fromString(s);
    }
    return Color.fromString(fallback);
  }
  if (/^rgba?\(/i.test(s)) return Color.fromString(s);
  const named = NAMED_COLORS[s.toLowerCase()];
  return named ? Color.fromString(named) : Color.fromString(fallback);
}
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}
