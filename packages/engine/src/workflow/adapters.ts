import {
  validateSceneSpec,
  type SceneGeometryType,
  type SceneNode,
  type SceneSpec
} from './SceneSpec';
export type GeneratedGeometryType =
  | 'box' | 'sphere' | 'icosphere' | 'capsule' | 'cylinder'
  | 'cone' | 'pyramid' | 'wedge' | 'torus' | 'ribbon';
export type GeneratedAnimationType = 'static' | 'float' | 'spin' | 'orbit';
export type GeneratedCameraMotionType = 'static' | 'orbit' | 'dolly' | 'crane' | 'sway';
export type GeneratedVec3 = [number, number, number];
export interface GeneratedSceneObjectLike {
  geometry: GeneratedGeometryType;
  position: GeneratedVec3;
  scale: GeneratedVec3;
  rotation: GeneratedVec3;
  color: string;
  metallic: number;
  roughness: number;
  emissive: string;
  animation: GeneratedAnimationType;
}
export interface GeneratedSceneLike {
  title: string;
  background: string;
  fog: string;
  cameraDistance: number;
  ambient: number;
  objects: GeneratedSceneObjectLike[];
  mesh?: unknown;
  cameraMotion?: GeneratedCameraMotionType;
  cameraSpeed?: number;
}
export interface GeneratedSceneConversion {
  spec: SceneSpec;
  animations: GeneratedAnimationType[];
  warnings: string[];
}
const DEG_TO_RAD = Math.PI / 180;
const DEFAULT_MAX_OBJECTS = 128;
const GEOMETRY_ARGS: Record<GeneratedGeometryType, number[]> = {
  box: [1, 1, 1],
  sphere: [0.5],
  icosphere: [0.5],
  capsule: [0.35, 0.3, 4, 10],
  cylinder: [0.5, 0.5, 1],
  cone: [0.5, 1.05],
  torus: [0.4, 0.13],
  pyramid: [0.5, 1.05],
  wedge: [1, 1, 1],
  ribbon: [10]
};
function finiteOr(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
export function convertGeneratedScene(
  scene: GeneratedSceneLike,
  options: { maxObjects?: number } = {}
): GeneratedSceneConversion {
  const maxObjects = Math.max(1, Math.floor(finiteOr(options.maxObjects ?? DEFAULT_MAX_OBJECTS, DEFAULT_MAX_OBJECTS)));
  const warnings: string[] = [];
  const source = Array.isArray(scene.objects) ? scene.objects.slice(0, maxObjects) : [];
  if (scene.objects?.length > source.length) {
    warnings.push(`objects 超过 ${maxObjects} 个，已截断`);
  }
  if (scene.mesh !== undefined && scene.mesh !== null) {
    warnings.push('scene.mesh（外部 GLB）无法在 SceneSpec 表达，已忽略，请由宿主自行加载');
  }
  const nodes: SceneNode[] = source.map((object, i) => {
    const preset = GEOMETRY_ARGS[object.geometry];
    if (!preset) warnings.push(`objects[${i}].geometry "${String(object.geometry)}" 未知，已降级为 box`);
    const emissive = typeof object.emissive === 'string' ? object.emissive : '#000000';
    return {
      name: `${String(object.geometry)}_${i}`,
      position: [...object.position] as GeneratedVec3,
      rotation: object.rotation.map((deg) => finiteOr(deg, 0) * DEG_TO_RAD) as GeneratedVec3,
      scale: [...object.scale] as GeneratedVec3,
      mesh: {
        geometry: {
          type: (preset ? object.geometry : 'box') as SceneGeometryType,
          args: [...(preset ?? GEOMETRY_ARGS.box)]
        },
        material: {
          color: object.color,
          metallic: finiteOr(object.metallic, 0),
          roughness: finiteOr(object.roughness, 0.8),
          emissive,
          emissiveIntensity: emissive.toUpperCase() === '#000000' ? 0 : 0.28
        }
      }
    };
  });
  const cd = Math.max(4, Math.min(18, finiteOr(scene.cameraDistance, 8)));
  const spec: SceneSpec = {
    version: 1,
    name: scene.title,
    background: scene.background,
    fog: { color: scene.fog, near: Math.max(8, cd * 1.5), far: Math.max(24, cd * 4.3) },
    ambient: { color: '#ffffff', intensity: finiteOr(scene.ambient, 0.4) },
    lights: [{ type: 'directional', color: '#ffe6cc', intensity: 1.1, position: [4, 7, 3] }],
    camera: {
      position: [cd * 0.45, cd * 0.42, cd * 0.72],
      target: [0, 1.2, 0],
      fov: 50
    },
    nodes
  };
  const validation = validateSceneSpec(spec);
  warnings.push(...validation.warnings);
  warnings.push(...validation.errors.map((error) => `契约校验失败: ${error}`));
  return {
    spec,
    animations: source.map((object) => object.animation),
    warnings
  };
}
export function generatedSceneToSpec(scene: GeneratedSceneLike): SceneSpec {
  return convertGeneratedScene(scene).spec;
}
export interface ScenePoolProjection {
  objects: GeneratedSceneObjectLike[];
  animations: GeneratedAnimationType[];
  warnings: string[];
}
const RAD_TO_DEG = 180 / Math.PI;
function toVec3(value: [number, number, number] | number | undefined, fallback: number): GeneratedVec3 {
  if (Array.isArray(value)) {
    return [finiteOr(value[0], fallback), finiteOr(value[1], fallback), finiteOr(value[2], fallback)];
  }
  const scalar = finiteOr(value, fallback);
  return [scalar, scalar, scalar];
}
export function projectSceneToMeshPool(
  scene: GeneratedSceneLike,
  options: { maxObjects?: number } = {}
): ScenePoolProjection {
  const { spec, animations, warnings } = convertGeneratedScene(scene, options);
  const objects = (spec.nodes ?? []).map((node, index): GeneratedSceneObjectLike => {
    const material = node.mesh?.material;
    return {
      geometry: (node.mesh?.geometry.type ?? 'box') as GeneratedGeometryType,
      position: toVec3(node.position, 0),
      scale: toVec3(node.scale, 1),
      rotation: toVec3(node.rotation, 0).map(
        (rad) => Math.round(rad * RAD_TO_DEG * 100) / 100
      ) as GeneratedVec3,
      color: material?.color ?? '#FFFFFF',
      metallic: finiteOr(material?.metallic, 0),
      roughness: finiteOr(material?.roughness, 0.8),
      emissive: material?.emissive ?? '#000000',
      animation: animations[index] ?? 'static'
    };
  });
  return { objects, animations, warnings };
}
