export type SceneGeometryType =
  | 'box' | 'sphere' | 'plane' | 'cylinder' | 'cone' | 'torus'
  | 'icosphere' | 'capsule' | 'pyramid' | 'wedge' | 'ribbon';
export interface SceneGeometry {
  type: SceneGeometryType;
  args?: number[];
  segments?: number;
}
export interface SceneMaterial {
  color?: string;
  metallic?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  unlit?: boolean;
  wireframe?: boolean;
  side?: 'front' | 'back' | 'double';
}
export interface SceneNode {
  name?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  mesh?: {
    geometry: SceneGeometry;
    material?: SceneMaterial;
    instances?: number;
  };
  children?: SceneNode[];
}
export interface SceneLight {
  type: 'ambient' | 'directional' | 'point';
  color?: string;
  intensity?: number;
  position?: [number, number, number];
  range?: number;
}
export interface SceneCamera {
  position?: [number, number, number];
  target?: [number, number, number];
  fov?: number;
  near?: number;
  far?: number;
}
export interface SceneSpec {
  version?: number;
  name?: string;
  background?: string;
  fog?: { color?: string; near?: number; far?: number };
  ambient?: { color?: string; intensity?: number };
  lights?: SceneLight[];
  camera?: SceneCamera;
  nodes?: SceneNode[];
}
export interface SceneSpecValidation {
  ok: boolean;
  errors: string[];
  warnings: string[];
}
export function validateSceneSpec(spec: unknown): SceneSpecValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) {
    return { ok: false, errors: ['场景必须是 JSON 对象'], warnings };
  }
  const s = spec as Record<string, unknown>;
  const validGeometries = new Set<SceneGeometryType>([
    'box', 'sphere', 'plane', 'cylinder', 'cone', 'torus',
    'icosphere', 'capsule', 'pyramid', 'wedge', 'ribbon'
  ]);
  const validLights = new Set(['ambient', 'directional', 'point']);
  const checkNode = (node: unknown, path: string, depth: number): void => {
    if (depth > 16) {
      warnings.push(`${path}: 层级超过 16，已截断`);
      return;
    }
    if (node === null || typeof node !== 'object' || Array.isArray(node)) {
      errors.push(`${path}: 节点必须是对象`);
      return;
    }
    const n = node as Record<string, unknown>;
    if (n.position !== undefined && !isVec3(n.position)) {
      errors.push(`${path}.position: 必须是 [x, y, z] 三个数字`);
    }
    if (n.rotation !== undefined && !isVec3(n.rotation)) {
      errors.push(`${path}.rotation: 必须是 [x, y, z] 三个数字`);
    }
    if (n.scale !== undefined && !(typeof n.scale === 'number' || isVec3(n.scale))) {
      errors.push(`${path}.scale: 必须是数字或 [x, y, z]`);
    }
    if (n.mesh !== undefined) {
      if (n.mesh === null || typeof n.mesh !== 'object') {
        errors.push(`${path}.mesh: 必须是对象`);
      } else {
        const mesh = n.mesh as Record<string, unknown>;
        if (mesh.geometry === null || typeof mesh.geometry !== 'object') {
          errors.push(`${path}.mesh.geometry: 缺失`);
        } else {
          const geom = mesh.geometry as Record<string, unknown>;
          if (typeof geom.type !== 'string' || !validGeometries.has(geom.type as SceneGeometryType)) {
            errors.push(`${path}.mesh.geometry.type: 未知类型 "${String(geom.type)}"，支持 ${[...validGeometries].join('/')}`);
          }
        }
      }
    }
    if (n.children !== undefined) {
      if (!Array.isArray(n.children)) {
        errors.push(`${path}.children: 必须是数组`);
      } else {
        n.children.forEach((child, i) => checkNode(child, `${path}.children[${i}]`, depth + 1));
      }
    }
  };
  if (s.version !== undefined && typeof s.version !== 'number') {
    warnings.push('version 应为数字，已忽略');
  }
  if (s.nodes !== undefined) {
    if (!Array.isArray(s.nodes)) {
      errors.push('nodes: 必须是数组');
    } else {
      s.nodes.forEach((node, i) => checkNode(node, `nodes[${i}]`, 0));
    }
  }
  if (s.lights !== undefined) {
    if (!Array.isArray(s.lights)) {
      errors.push('lights: 必须是数组');
    } else {
      s.lights.forEach((light, i) => {
        if (light === null || typeof light !== 'object') {
          errors.push(`lights[${i}]: 必须是对象`);
          return;
        }
        const l = light as Record<string, unknown>;
        if (typeof l.type !== 'string' || !validLights.has(l.type)) {
          errors.push(`lights[${i}].type: 未知类型 "${String(l.type)}"`);
        }
      });
    }
  }
  if (s.camera !== undefined && (s.camera === null || typeof s.camera !== 'object')) {
    errors.push('camera: 必须是对象');
  }
  return { ok: errors.length === 0, errors, warnings };
}
function isVec3(v: unknown): v is [number, number, number] {
  return Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
}
