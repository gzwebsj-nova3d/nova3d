import type {
  GeneratedScene,
  GeneratedSceneObject,
  SceneAnimation,
  SceneGeometry,
  SceneVec3
} from '../data/sceneSchema';
import { templateRegistry, type TemplateName } from './templateRegistry';
interface ObjectOptions {
  rotation?: SceneVec3;
  metallic?: number;
  roughness?: number;
  emissive?: string;
  animation?: SceneAnimation;
}
interface TemplateDefinition {
  cameraDistance: number;
  background?: string;
  fog?: string;
  ambient?: number;
  build: () => GeneratedSceneObject[];
}
function object(
  geometry: SceneGeometry,
  position: SceneVec3,
  scale: SceneVec3,
  color: string,
  options: ObjectOptions = {}
): GeneratedSceneObject {
  return {
    geometry,
    position,
    scale,
    rotation: options.rotation ?? [0, 0, 0],
    color,
    metallic: options.metallic ?? 0.05,
    roughness: options.roughness ?? 0.8,
    emissive: options.emissive ?? '#000000',
    animation: options.animation ?? 'static'
  };
}
function addTree(objects: GeneratedSceneObject[], x: number, z: number, scale = 1): void {
  objects.push(
    object('cylinder', [x, 0.55 * scale, z], [0.28 * scale, 1.1 * scale, 0.28 * scale], '#6B4F2A'),
    object('cone', [x, 1.35 * scale, z], [1.15 * scale, 1.5 * scale, 1.15 * scale], '#2F7D4A'),
    object('cone', [x, 1.95 * scale, z], [0.85 * scale, 1.25 * scale, 0.85 * scale], '#3C9658')
  );
}
function addStreetTree(objects: GeneratedSceneObject[], x: number, z: number, scale = 1): void {
  objects.push(
    object('cylinder', [x, 0.78 * scale, z], [0.26 * scale, 1.56 * scale, 0.26 * scale], '#6B4F2A', { roughness: 0.92 }),
    object('icosphere', [x, 1.95 * scale, z], [1.2 * scale, 1.15 * scale, 1.2 * scale], '#3C8B57', { roughness: 0.9 }),
    object('icosphere', [x + 0.34 * scale, 2.32 * scale, z + 0.16 * scale], [0.86 * scale, 0.82 * scale, 0.86 * scale], '#4FA96A', { roughness: 0.9 }),
    object('icosphere', [x - 0.3 * scale, 2.28 * scale, z - 0.18 * scale], [0.76 * scale, 0.72 * scale, 0.76 * scale], '#35814F', { roughness: 0.9 })
  );
}
function addStreetLamp(objects: GeneratedSceneObject[], x: number, z: number, towardStreet: number): void {
  const metal = { metallic: 0.6, roughness: 0.42 };
  objects.push(
    object('cylinder', [x, 1.65, z], [0.14, 3.3, 0.14], '#39424E', metal),
    object('box', [x + towardStreet * 0.45, 3.22, z], [0.95, 0.12, 0.14], '#39424E', metal),
    object('box', [x + towardStreet * 0.88, 3.1, z], [0.36, 0.12, 0.24], '#FFE9B8', {
      emissive: '#FFC66B',
      roughness: 0.3
    })
  );
}
function addStreetBuilding(
  objects: GeneratedSceneObject[],
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  color: string
): void {
  const trim = '#0C0F12';
  const glass = '#0F1418';
  const glassEmissive = '#000000';
  objects.push(
    object('box', [x, height / 2, z], [width, height, depth], color, { roughness: 0.88 }),
    object('box', [x, height + 0.1, z], [width + 0.04, 0.2, depth + 0.04], trim, { roughness: 0.95 })
  );
  const towardStreet = x < 0 ? 1 : -1;
  const faceX = x + towardStreet * (width / 2 + 0.06);
  const rows = Math.min(3, Math.max(2, Math.round(height / 1.6)));
  for (let row = 0; row < rows; row += 1) {
    const y = height * (0.28 + row * 0.3);
    for (const offset of [-depth * 0.22, depth * 0.22]) {
      objects.push(object('box', [faceX, y, z + offset], [0.1, 0.62, 0.72], glass, {
        emissive: glassEmissive,
        metallic: 0.35,
        roughness: 0.18
      }));
    }
  }
  const faceZ = z + depth / 2 + 0.06;
  for (let row = 0; row < rows; row += 1) {
    const y = height * (0.28 + row * 0.3);
    for (const offset of [-width * 0.22, width * 0.22]) {
      objects.push(object('box', [x + offset, y, faceZ], [0.72, 0.62, 0.1], glass, {
        emissive: glassEmissive,
        metallic: 0.35,
        roughness: 0.18
      }));
    }
  }
}
const TEMPLATES: Record<TemplateName, TemplateDefinition> = {
  alpaca: {
    cameraDistance: 9,
    build: () => [
      object('sphere', [0, 1.45, 0], [1.45, 1.35, 2.0], '#F5E9D6', { roughness: 0.96 }),
      object('cylinder', [0, 2.1, 0.75], [0.72, 1.5, 0.72], '#F5E9D6', { roughness: 0.96 }),
      object('sphere', [0, 1.95, 1.0], [0.7, 0.75, 0.45], '#FBF3E6', { roughness: 0.98 }),
      object('sphere', [0, 3.0, 1.05], [1.0, 0.9, 0.9], '#F0D9B5', { roughness: 0.9 }),
      object('sphere', [0, 2.73, 1.55], [0.72, 0.48, 0.5], '#E8C89C', { roughness: 0.88 }),
      object('cone', [-0.34, 3.65, 1.08], [0.3, 0.8, 0.25], '#F0D9B5', { rotation: [0, 0, 10], roughness: 0.88 }),
      object('cone', [0.34, 3.65, 1.08], [0.3, 0.8, 0.25], '#F0D9B5', { rotation: [0, 0, -10], roughness: 0.88 }),
      object('cone', [-0.34, 3.65, 1.22], [0.14, 0.5, 0.12], '#F2B8C6', { rotation: [0, 0, 10] }),
      object('cone', [0.34, 3.65, 1.22], [0.14, 0.5, 0.12], '#F2B8C6', { rotation: [0, 0, -10] }),
      object('sphere', [-0.22, 3.08, 1.49], [0.13, 0.16, 0.07], '#2B2118', { roughness: 0.22 }),
      object('sphere', [0.22, 3.08, 1.49], [0.13, 0.16, 0.07], '#2B2118', { roughness: 0.22 }),
      object('sphere', [-0.15, 2.78, 1.81], [0.07, 0.06, 0.04], '#6B4F3A'),
      object('sphere', [0.15, 2.78, 1.81], [0.07, 0.06, 0.04], '#6B4F3A'),
      object('box', [0, 2.58, 1.81], [0.16, 0.03, 0.03], '#9B6B55'),
      object('cylinder', [-0.48, 0.55, -0.62], [0.24, 1.0, 0.24], '#D8B58C'),
      object('cylinder', [0.48, 0.55, -0.62], [0.24, 1.0, 0.24], '#D8B58C'),
      object('cylinder', [-0.48, 0.55, 0.62], [0.24, 1.0, 0.24], '#D8B58C'),
      object('cylinder', [0.48, 0.55, 0.62], [0.24, 1.0, 0.24], '#D8B58C'),
      object('box', [-0.48, 0.1, -0.62], [0.32, 0.2, 0.38], '#6B4F3A'),
      object('box', [0.48, 0.1, -0.62], [0.32, 0.2, 0.38], '#6B4F3A'),
      object('box', [-0.48, 0.1, 0.62], [0.32, 0.2, 0.38], '#6B4F3A'),
      object('box', [0.48, 0.1, 0.62], [0.32, 0.2, 0.38], '#6B4F3A'),
      object('cone', [0, 1.55, -1.1], [0.5, 0.75, 0.5], '#F5E9D6', { rotation: [-55, 0, 0], roughness: 0.96 }),
      object('sphere', [0, 3.58, 1.18], [0.45, 0.3, 0.35], '#FBF3E6', { roughness: 0.98 })
    ]
  },
  nezha: {
    cameraDistance: 8.5,
    build: () => [
      object('icosphere', [0, 3.62, -0.1], [1.08, 1.12, 0.82], '#17151C', { roughness: 0.86 }),
      object('sphere', [0, 3.55, 0.27], [0.92, 0.98, 0.68], '#F2C6A0', { roughness: 0.82 }),
      object('icosphere', [-0.47, 4.15, -0.02], [0.44, 0.44, 0.4], '#17151C', { roughness: 0.86 }),
      object('icosphere', [0.47, 4.15, -0.02], [0.44, 0.44, 0.4], '#17151C', { roughness: 0.86 }),
      object('wedge', [0, 3.98, 0.47], [0.9, 0.36, 0.34], '#17151C', { rotation: [8, 0, 0], roughness: 0.86 }),
      object('sphere', [-0.18, 3.61, 0.61], [0.1, 0.14, 0.055], '#211A1A', { roughness: 0.24 }),
      object('sphere', [0.18, 3.61, 0.61], [0.1, 0.14, 0.055], '#211A1A', { roughness: 0.24 }),
      object('box', [0, 3.35, 0.63], [0.2, 0.035, 0.035], '#A83E3E', { roughness: 0.6 }),
      object('capsule', [0, 2.55, 0], [1.05, 1.05, 0.68], '#C62828', { roughness: 0.66 }),
      object('cylinder', [0, 2.08, 0], [0.94, 0.16, 0.64], '#F2C14E', { metallic: 0.5, roughness: 0.32 }),
      object('cone', [0, 1.47, 0], [1.2, 1.15, 0.82], '#8E1B1B', { roughness: 0.72 }),
      object('capsule', [-0.65, 2.48, 0.04], [0.28, 0.86, 0.28], '#E8B58E', { rotation: [0, 0, -34], roughness: 0.82 }),
      object('capsule', [0.73, 2.5, 0.08], [0.28, 0.86, 0.28], '#E8B58E', { rotation: [-10, 0, 32], roughness: 0.82 }),
      object('capsule', [-0.3, 0.62, 0], [0.3, 0.9, 0.32], '#E8B58E', { rotation: [0, 0, -3], roughness: 0.84 }),
      object('capsule', [0.34, 0.64, 0.1], [0.3, 0.9, 0.32], '#E8B58E', { rotation: [-15, 0, 14], roughness: 0.84 }),
      object('box', [-0.32, 0.12, 0.16], [0.42, 0.24, 0.65], '#20242C', { rotation: [0, 4, 0], roughness: 0.58 }),
      object('box', [0.38, 0.12, 0.38], [0.44, 0.24, 0.7], '#20242C', { rotation: [0, -14, 0], roughness: 0.58 }),
      object('torus', [-0.88, 2.12, 0.14], [0.44, 0.44, 0.44], '#F2C14E', { rotation: [90, 0, 0], metallic: 0.72, roughness: 0.24 }),
      object('cylinder', [1.08, 2.18, 0.18], [0.085, 3.9, 0.085], '#5B3A29', { rotation: [0, 0, -6], roughness: 0.48 }),
      object('cone', [1.31, 4.35, 0.18], [0.3, 0.74, 0.3], '#C9D2DC', { rotation: [0, 0, -6], metallic: 0.82, roughness: 0.18 }),
      object('ribbon', [-1.02, 2.38, -0.42], [0.9, 1.35, 0.9], '#E53935', { rotation: [8, 0, 122], roughness: 0.62 }),
      object('ribbon', [-1.72, 1.78, -0.32], [0.82, 1.08, 0.9], '#C62828', { rotation: [-8, 0, 142], roughness: 0.66 }),
      object('ribbon', [0.93, 2.35, -0.48], [0.88, 1.24, 0.9], '#E53935', { rotation: [12, 0, -58], roughness: 0.62 }),
      object('ribbon', [1.62, 2.52, -0.35], [0.8, 1.02, 0.9], '#C62828', { rotation: [-10, 0, -122], roughness: 0.66 })
    ]
  },
  doll: {
    cameraDistance: 9,
    build: () => [
      object('cylinder', [-0.32, 0.65, 0], [0.25, 1.0, 0.25], '#F7C9A9'),
      object('cylinder', [0.32, 0.65, 0], [0.25, 1.0, 0.25], '#F7C9A9'),
      object('sphere', [-0.32, 0.18, 0.14], [0.38, 0.3, 0.52], '#8B5E83'),
      object('sphere', [0.32, 0.18, 0.14], [0.38, 0.3, 0.52], '#8B5E83'),
      object('cone', [0, 1.55, 0], [1.7, 1.8, 1.7], '#F28FB4', { roughness: 0.72 }),
      object('box', [0, 2.35, 0], [0.86, 0.8, 0.62], '#F7A8C4', { roughness: 0.7 }),
      object('cylinder', [-0.82, 2.15, 0], [0.28, 1.15, 0.28], '#F7C9A9', { rotation: [0, 0, -12] }),
      object('cylinder', [0.82, 2.15, 0], [0.28, 1.15, 0.28], '#F7C9A9', { rotation: [0, 0, 12] }),
      object('sphere', [-0.94, 1.55, 0], [0.28, 0.28, 0.28], '#F7C9A9'),
      object('sphere', [0.94, 1.55, 0], [0.28, 0.28, 0.28], '#F7C9A9'),
      object('cylinder', [0, 2.8, 0], [0.84, 0.12, 0.84], '#FFF4F7'),
      object('sphere', [0, 3.55, -0.2], [1.5, 1.45, 1.2], '#6B3E2E', { roughness: 0.82 }),
      object('sphere', [0, 3.45, 0.25], [1.25, 1.25, 1.15], '#F7C9A9', { roughness: 0.78 }),
      object('sphere', [-0.38, 3.98, 0.62], [0.55, 0.35, 0.35], '#6B3E2E', { roughness: 0.82 }),
      object('sphere', [0, 4.06, 0.65], [0.58, 0.32, 0.34], '#6B3E2E', { roughness: 0.82 }),
      object('sphere', [0.38, 3.98, 0.62], [0.55, 0.35, 0.35], '#6B3E2E', { roughness: 0.82 }),
      object('sphere', [-0.23, 3.5, 0.86], [0.13, 0.17, 0.08], '#2B1B28', { roughness: 0.25 }),
      object('sphere', [0.23, 3.5, 0.86], [0.13, 0.17, 0.08], '#2B1B28', { roughness: 0.25 }),
      object('sphere', [-0.25, 3.54, 0.91], [0.04, 0.04, 0.03], '#FFFFFF'),
      object('sphere', [0.21, 3.54, 0.91], [0.04, 0.04, 0.03], '#FFFFFF'),
      object('sphere', [-0.43, 3.18, 0.84], [0.2, 0.11, 0.06], '#F48FB1'),
      object('sphere', [0.43, 3.18, 0.84], [0.2, 0.11, 0.06], '#F48FB1'),
      object('box', [0, 3.08, 0.88], [0.18, 0.035, 0.035], '#B55268'),
      object('torus', [0, 3.55, -0.05], [1.48, 1.48, 1.48], '#FF6F91', { roughness: 0.55 })
    ]
  },
  camera: {
    cameraDistance: 8,
    build: () => [
      object('box', [0, 1.15, 0], [2.8, 1.65, 1.05], '#C9CDD2', { metallic: 0.78, roughness: 0.28 }),
      object('box', [0, 1.08, 0.55], [2.5, 1.24, 0.08], '#24272B', { roughness: 0.88 }),
      object('box', [0, 2.02, 0], [2.86, 0.18, 1.08], '#E2E5E8', { metallic: 0.85, roughness: 0.22 }),
      object('box', [0, 0.28, 0], [2.86, 0.16, 1.08], '#AEB4BA', { metallic: 0.8, roughness: 0.3 }),
      object('box', [0, 2.25, 0], [0.95, 0.38, 0.9], '#D7DBDF', { metallic: 0.75, roughness: 0.25 }),
      object('box', [0, 2.25, 0.48], [0.62, 0.22, 0.06], '#22384A', { metallic: 0.45, roughness: 0.12 }),
      object('box', [-0.96, 1.9, 0.59], [0.36, 0.28, 0.06], '#29485E', { metallic: 0.5, roughness: 0.1 }),
      object('box', [0.96, 1.9, 0.59], [0.28, 0.24, 0.06], '#E8D9B5', { roughness: 0.3 }),
      object('cylinder', [-0.85, 2.18, 0], [0.25, 0.18, 0.25], '#7E8790', { metallic: 0.9, roughness: 0.2 }),
      object('cylinder', [1.05, 2.15, 0], [0.3, 0.12, 0.3], '#7E8790', { metallic: 0.9, roughness: 0.2 }),
      object('cylinder', [0, 1.15, 0.72], [1.55, 0.18, 1.55], '#363B40', { rotation: [90, 0, 0], metallic: 0.65, roughness: 0.3 }),
      object('cylinder', [0, 1.15, 1.16], [1.28, 0.9, 1.28], '#171B20', { rotation: [90, 0, 0], metallic: 0.5, roughness: 0.35 }),
      object('cylinder', [0, 1.15, 1.55], [1.35, 0.28, 1.35], '#2D3339', { rotation: [90, 0, 0], metallic: 0.55, roughness: 0.42 }),
      object('torus', [0, 1.15, 1.73], [1.35, 1.35, 1.35], '#BFC5CA', { metallic: 0.88, roughness: 0.18 }),
      object('cylinder', [0, 1.15, 1.75], [0.9, 0.06, 0.9], '#143D5B', { rotation: [90, 0, 0], metallic: 0.62, roughness: 0.08 }),
      object('sphere', [1.15, 1.72, 0.61], [0.13, 0.13, 0.08], '#C73E35', { metallic: 0.25, roughness: 0.32 }),
      object('sphere', [-1.48, 1.55, 0], [0.16, 0.16, 0.16], '#AEB4BA', { metallic: 0.85, roughness: 0.25 }),
      object('sphere', [1.48, 1.55, 0], [0.16, 0.16, 0.16], '#AEB4BA', { metallic: 0.85, roughness: 0.25 })
    ]
  },
  cabin: {
    cameraDistance: 10,
    build: () => {
      const objects: GeneratedSceneObject[] = [
        object('box', [0, 0.15, 0], [3.3, 0.3, 2.9], '#6B7280'),
        object('box', [0, 1.05, 0], [2.8, 1.7, 2.4], '#A86B3D'),
        object('wedge', [0, 2.1, 0], [3.5, 1.25, 3.0], '#5B3427'),
        object('box', [0, 0.78, 1.23], [0.68, 1.25, 0.14], '#4A2C1A'),
        object('box', [-0.9, 1.25, 1.23], [0.58, 0.58, 0.14], '#FFD27A', {
          emissive: '#FFB347',
          roughness: 0.35
        }),
        object('box', [0.9, 1.25, 1.23], [0.58, 0.58, 0.14], '#FFD27A', {
          emissive: '#FFB347',
          roughness: 0.35
        }),
        object('box', [0.92, 2.55, -0.45], [0.38, 1.25, 0.38], '#7B4B3A')
      ];
      addTree(objects, -2.35, 0.35, 0.9);
      addTree(objects, 2.3, -0.45, 1.05);
      return objects;
    }
  },
  snowman: {
    cameraDistance: 9,
    build: () => [
      object('sphere', [0, 0.9, 0], [1.8, 1.8, 1.8], '#F8FAFC', { roughness: 0.95 }),
      object('sphere', [0, 1.95, 0], [1.35, 1.35, 1.35], '#F8FAFC', { roughness: 0.95 }),
      object('sphere', [0, 2.85, 0], [1.0, 1.0, 1.0], '#F8FAFC', { roughness: 0.95 }),
      object('sphere', [-0.18, 2.98, 0.47], [0.13, 0.13, 0.13], '#111827'),
      object('sphere', [0.18, 2.98, 0.47], [0.13, 0.13, 0.13], '#111827'),
      object('cone', [0, 2.82, 0.78], [0.2, 0.58, 0.2], '#FB923C', { rotation: [90, 0, 0] }),
      object('sphere', [0, 2.28, 0.65], [0.13, 0.13, 0.13], '#111827'),
      object('sphere', [0, 1.98, 0.71], [0.13, 0.13, 0.13], '#111827'),
      object('sphere', [0, 1.68, 0.77], [0.13, 0.13, 0.13], '#111827'),
      object('torus', [0, 2.48, 0], [1.18, 1.18, 1.18], '#DC2626', { rotation: [90, 0, 0] }),
      object('cylinder', [0, 3.4, 0], [1.25, 0.14, 1.25], '#111827'),
      object('cylinder', [0, 3.7, 0], [0.78, 0.55, 0.78], '#1F2937'),
      object('cylinder', [-1.0, 2.05, 0], [0.12, 1.25, 0.12], '#6B4F2A', { rotation: [0, 0, 55] }),
      object('cylinder', [1.0, 2.05, 0], [0.12, 1.25, 0.12], '#6B4F2A', { rotation: [0, 0, -55] })
    ]
  },
  castle: {
    cameraDistance: 13,
    build: () => {
      const objects: GeneratedSceneObject[] = [
        object('box', [0, 0.2, 0], [5.2, 0.4, 4.2], '#4B5563'),
        object('box', [0, 1.55, 0], [2.3, 2.7, 2.1], '#64748B'),
        object('box', [0, 0.95, 1.08], [0.85, 1.55, 0.16], '#1F2937')
      ];
      const towers: Array<[number, number]> = [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]];
      for (const [x, z] of towers) {
        objects.push(
          object('cylinder', [x, 1.55, z], [1.05, 2.7, 1.05], '#718096', { metallic: 0.1, roughness: 0.75 }),
          object('cone', [x, 3.45, z], [1.35, 1.35, 1.35], '#4C1D95', { metallic: 0.25, roughness: 0.55 }),
          object('box', [x, 2.15, z + 0.53], [0.28, 0.42, 0.08], '#67E8F9', {
            emissive: '#22D3EE',
            roughness: 0.25
          })
        );
      }
      for (const x of [-0.85, 0, 0.85]) {
        objects.push(object('box', [x, 3.05, 0.85], [0.42, 0.42, 0.42], '#94A3B8'));
      }
      objects.push(
        object('box', [0, 3.55, 0], [0.16, 1.4, 0.16], '#334155'),
        object('box', [0.45, 4.0, 0], [0.9, 0.5, 0.08], '#22D3EE', { emissive: '#22D3EE' })
      );
      return objects;
    }
  },
  tree: {
    cameraDistance: 8,
    build: () => {
      const objects: GeneratedSceneObject[] = [
        object('cylinder', [0, 0.7, 0], [0.42, 1.4, 0.42], '#6B4F2A'),
        object('cone', [0, 1.75, 0], [1.8, 1.8, 1.8], '#2F7D4A'),
        object('cone', [0, 2.55, 0], [1.35, 1.55, 1.35], '#3C9658'),
        object('cone', [0, 3.25, 0], [0.9, 1.25, 0.9], '#4CAF50'),
        object('sphere', [-0.45, 1.55, 0.55], [0.22, 0.22, 0.22], '#EF4444'),
        object('sphere', [0.4, 2.0, 0.45], [0.22, 0.22, 0.22], '#EF4444'),
        object('sphere', [0.15, 2.75, 0.35], [0.2, 0.2, 0.2], '#EF4444')
      ];
      return objects;
    }
  },
  robot: {
    cameraDistance: 9,
    build: () => [
      object('box', [0, 1.55, 0], [1.25, 1.35, 0.85], '#8FA3B8', { metallic: 0.7, roughness: 0.3 }),
      object('box', [0, 2.65, 0], [0.95, 0.75, 0.75], '#B8C7D9', { metallic: 0.6, roughness: 0.3 }),
      object('box', [-0.25, 2.7, 0.39], [0.18, 0.13, 0.06], '#67E8F9', { emissive: '#22D3EE' }),
      object('box', [0.25, 2.7, 0.39], [0.18, 0.13, 0.06], '#67E8F9', { emissive: '#22D3EE' }),
      object('cylinder', [-0.9, 1.5, 0], [0.3, 1.15, 0.3], '#6F8296', { rotation: [0, 0, -12], metallic: 0.7, roughness: 0.35 }),
      object('cylinder', [0.9, 1.5, 0], [0.3, 1.15, 0.3], '#6F8296', { rotation: [0, 0, 12], metallic: 0.7, roughness: 0.35 }),
      object('cylinder', [-0.36, 0.45, 0], [0.36, 0.9, 0.36], '#6F8296', { metallic: 0.7, roughness: 0.35 }),
      object('cylinder', [0.36, 0.45, 0], [0.36, 0.9, 0.36], '#6F8296', { metallic: 0.7, roughness: 0.35 }),
      object('box', [0, 1.55, 0.44], [0.45, 0.45, 0.08], '#FBBF24', { emissive: '#F59E0B' })
    ]
  },
  car: {
    cameraDistance: 9,
    build: () => [
      object('box', [0, 0.72, 0], [2.8, 0.65, 1.35], '#DC2626', { metallic: 0.45, roughness: 0.3 }),
      object('box', [0, 1.25, -0.05], [1.45, 0.65, 1.15], '#991B1B', { metallic: 0.35, roughness: 0.25 }),
      object('box', [0, 1.3, 0.55], [1.15, 0.42, 0.06], '#93C5FD', { metallic: 0.2, roughness: 0.15 }),
      object('cylinder', [-1.0, 0.42, 0.72], [0.5, 0.28, 0.5], '#111827', { rotation: [0, 0, 90], roughness: 0.9 }),
      object('cylinder', [1.0, 0.42, 0.72], [0.5, 0.28, 0.5], '#111827', { rotation: [0, 0, 90], roughness: 0.9 }),
      object('cylinder', [-1.0, 0.42, -0.72], [0.5, 0.28, 0.5], '#111827', { rotation: [0, 0, 90], roughness: 0.9 }),
      object('cylinder', [1.0, 0.42, -0.72], [0.5, 0.28, 0.5], '#111827', { rotation: [0, 0, 90], roughness: 0.9 }),
      object('box', [-0.9, 0.78, 0.69], [0.28, 0.2, 0.08], '#FEF3C7', { emissive: '#FBBF24' }),
      object('box', [0.9, 0.78, 0.69], [0.28, 0.2, 0.08], '#FEF3C7', { emissive: '#FBBF24' })
    ]
  },
  rocket: {
    cameraDistance: 10,
    build: () => [
      object('cylinder', [0, 1.8, 0], [1.0, 2.8, 1.0], '#E5E7EB', { metallic: 0.35, roughness: 0.35 }),
      object('cone', [0, 3.65, 0], [1.0, 1.3, 1.0], '#EF4444', { metallic: 0.25, roughness: 0.35 }),
      object('sphere', [0, 2.55, 0.48], [0.48, 0.48, 0.18], '#38BDF8', { metallic: 0.4, roughness: 0.15, emissive: '#0EA5E9' }),
      object('box', [-0.62, 0.75, 0], [0.18, 1.2, 0.9], '#DC2626', { rotation: [0, 0, -18] }),
      object('box', [0.62, 0.75, 0], [0.18, 1.2, 0.9], '#DC2626', { rotation: [0, 0, 18] }),
      object('box', [0, 0.75, -0.62], [0.9, 1.2, 0.18], '#DC2626', { rotation: [18, 0, 0] }),
      object('cone', [0, 0.08, 0], [0.7, 1.1, 0.7], '#FB923C', { rotation: [180, 0, 0], emissive: '#F97316', animation: 'float' })
    ]
  },
  spaceship: {
    cameraDistance: 11,
    build: () => [
      object('sphere', [0, 1.6, 0], [1.4, 1.0, 2.6], '#94A3B8', { metallic: 0.75, roughness: 0.25, animation: 'float' }),
      object('sphere', [0, 1.9, 0.85], [0.8, 0.55, 0.9], '#38BDF8', { metallic: 0.35, roughness: 0.1, emissive: '#0EA5E9' }),
      object('wedge', [-1.25, 1.45, -0.15], [1.8, 0.35, 1.7], '#64748B', { rotation: [0, 0, -12], metallic: 0.65, roughness: 0.3 }),
      object('wedge', [1.25, 1.45, -0.15], [1.8, 0.35, 1.7], '#64748B', { rotation: [0, 0, 12], metallic: 0.65, roughness: 0.3 }),
      object('cylinder', [-0.55, 1.3, -1.35], [0.42, 0.8, 0.42], '#334155', { rotation: [90, 0, 0], metallic: 0.8, roughness: 0.25 }),
      object('cylinder', [0.55, 1.3, -1.35], [0.42, 0.8, 0.42], '#334155', { rotation: [90, 0, 0], metallic: 0.8, roughness: 0.25 }),
      object('cone', [-0.55, 1.3, -1.9], [0.3, 0.7, 0.3], '#22D3EE', { rotation: [-90, 0, 0], emissive: '#22D3EE', animation: 'float' }),
      object('cone', [0.55, 1.3, -1.9], [0.3, 0.7, 0.3], '#22D3EE', { rotation: [-90, 0, 0], emissive: '#22D3EE', animation: 'float' })
    ]
  },
  windmill: {
    cameraDistance: 10,
    build: () => [
      object('cylinder', [0, 1.55, 0], [1.2, 3.1, 1.2], '#D6C7A1'),
      object('cone', [0, 3.45, 0], [1.55, 1.2, 1.55], '#7C3AED'),
      object('box', [0, 0.85, 0.62], [0.5, 1.0, 0.12], '#6B4F2A'),
      object('sphere', [0, 2.65, 0.75], [0.35, 0.35, 0.25], '#FBBF24', { emissive: '#F59E0B' }),
      object('box', [0, 3.25, 0.85], [0.22, 2.8, 0.16], '#8B5E34', { rotation: [0, 0, 25] }),
      object('box', [0, 3.25, 0.85], [0.22, 2.8, 0.16], '#8B5E34', { rotation: [0, 0, 115] })
    ]
  },
  street: {
    cameraDistance: 16,
    background: '#A9BACB',
    fog: '#A9BACB',
    ambient: 0.5,
    build: () => {
      const objects: GeneratedSceneObject[] = [
        object('box', [0, 0.05, 0], [7.2, 0.1, 28], '#3B4048', { roughness: 0.95 }),
        object('box', [-4.15, 0.12, 0], [1.3, 0.24, 28], '#B7BEC6', { roughness: 0.96 }),
        object('box', [4.15, 0.12, 0], [1.3, 0.24, 28], '#B7BEC6', { roughness: 0.96 }),
        object('box', [-3.5, 0.16, 0], [0.18, 0.32, 28], '#8B929A', { roughness: 0.9 }),
        object('box', [3.5, 0.16, 0], [0.18, 0.32, 28], '#8B929A', { roughness: 0.9 }),
        object('box', [-3.05, 0.115, 0], [0.1, 0.02, 26], '#D8DEE4', { roughness: 0.9 }),
        object('box', [3.05, 0.115, 0], [0.1, 0.02, 26], '#D8DEE4', { roughness: 0.9 })
      ];
      for (let index = 0; index < 10; index += 1) {
        objects.push(object('box', [0, 0.115, -11.7 + index * 2.6], [0.2, 0.02, 1.3], '#E8B33A', { roughness: 0.85 }));
      }
      for (let index = 0; index < 6; index += 1) {
        objects.push(object('box', [-2.6 + index * 1.04, 0.115, 11.4], [0.55, 0.02, 1.8], '#E9EEF2', { roughness: 0.85 }));
      }
      addStreetBuilding(objects, -6.1, -7.2, 3.8, 4.6, 5.4, '#171C22');
      addStreetBuilding(objects, -6.1, 1.4, 3.8, 4.6, 3.6, '#1B222B');
      addStreetBuilding(objects, 6.1, -3.4, 3.8, 4.6, 4.4, '#16202B');
      addStreetBuilding(objects, 6.1, 5.6, 3.8, 4.6, 5.8, '#182B3A');
      addStreetTree(objects, -4.2, -10.5, 0.95);
      addStreetTree(objects, -4.2, -1.2, 1.05);
      addStreetTree(objects, -4.2, 7.6, 0.9);
      addStreetTree(objects, 4.2, -8.4, 1);
      addStreetTree(objects, 4.2, 1.2, 0.92);
      addStreetTree(objects, 4.2, 10.2, 1.02);
      addStreetLamp(objects, -3.82, -5.4, 1);
      addStreetLamp(objects, 3.82, 3.4, -1);
      return objects;
    }
  },
  tank: {
    cameraDistance: 13,
    background: '#2A3038',
    fog: '#2A3038',
    ambient: 0.45,
    build: () => {
      const hull = '#141A10';
      const turret = '#171E12';
      const track = '#080A07';
      const metal = '#0E120B';
      const objects: GeneratedSceneObject[] = [
        object('box', [0, 0.92, 0], [2.55, 0.92, 4.1], hull, { metallic: 0.06, roughness: 0.88 }),
        object('box', [0, 0.98, 1.95], [2.35, 0.62, 0.55], hull, { rotation: [22, 0, 0], metallic: 0.06, roughness: 0.86 }),
        object('box', [0, 0.86, -1.92], [2.3, 0.7, 0.5], metal, { metallic: 0.08, roughness: 0.9 }),
        object('cylinder', [0, 1.42, -0.15], [1.62, 0.28, 1.62], metal, { metallic: 0.08, roughness: 0.86 }),
        object('box', [0, 1.8, -0.18], [1.95, 0.82, 1.95], turret, { metallic: 0.06, roughness: 0.88 }),
        object('wedge', [0, 2.02, 0.72], [1.7, 0.5, 0.9], turret, { metallic: 0.06, roughness: 0.88 }),
        object('cylinder', [0, 1.98, 2.0], [0.2, 2.7, 0.2], metal, { rotation: [90, 0, 0], metallic: 0.15, roughness: 0.72 }),
        object('cylinder', [0, 1.98, 3.35], [0.3, 0.5, 0.3], metal, { rotation: [90, 0, 0], metallic: 0.15, roughness: 0.72 }),
        object('cylinder', [0, 2.24, -0.45], [0.62, 0.12, 0.62], metal, { metallic: 0.1, roughness: 0.8 }),
        object('cylinder', [-0.72, 2.58, -1.15], [0.05, 1.4, 0.05], '#080A06', { metallic: 0.1, roughness: 0.7 }),
        object('box', [-0.92, 1.02, 2.08], [0.3, 0.2, 0.1], '#FFE7B0', { emissive: '#FFC266', roughness: 0.3 }),
        object('box', [0.92, 1.02, 2.08], [0.3, 0.2, 0.1], '#FFE7B0', { emissive: '#FFC266', roughness: 0.3 }),
        object('box', [0.72, 1.36, -2.12], [0.42, 0.24, 0.12], '#0C0F0A', { metallic: 0.12, roughness: 0.85 })
      ];
      for (const side of [-1, 1]) {
        const x = side * 1.48;
        objects.push(
          object('box', [x, 0.62, 0], [0.56, 0.9, 4.3], track, { metallic: 0.05, roughness: 0.95 }),
          object('box', [x, 1.12, 0], [0.6, 0.1, 4.44], metal, { metallic: 0.1, roughness: 0.88 })
        );
        for (const z of [-1.55, -0.78, 0, 0.78, 1.55]) {
          objects.push(object('cylinder', [x + side * 0.32, 0.6, z], [0.6, 0.16, 0.6], '#0A0D08', {
            rotation: [0, 0, 90],
            metallic: 0.1,
            roughness: 0.8
          }));
        }
      }
      return objects;
    }
  },
  cooler: {
    cameraDistance: 7,
    background: '#CCD6E0',
    fog: '#CCD6E0',
    ambient: 0.5,
    build: () => {
      const blue = '#1B4FA6';
      const finish = { metallic: 0.12, roughness: 0.34 };
      const objects: GeneratedSceneObject[] = [
        object('box', [0, 0.46, -0.6], [1.5, 0.92, 3.2], blue, finish),
        object('box', [0, 0.213, 1.4605], [1.5, 1.0, 1.43], blue, {
          rotation: [19, 0, 0],
          ...finish
        }),
        object('box', [0, 0.928, -0.7], [1.34, 0.02, 2.6], '#050B14', { roughness: 0.62 }),
        object('box', [0, 0.226, 2.243], [0.9, 0.34, 0.05], '#123A7C', {
          rotation: [19, 0, 0],
          roughness: 0.44
        })
      ];
      for (let index = 0; index < 9; index += 1) {
        const x = -0.6 + index * 0.15;
        objects.push(object('box', [x, 0.955, -0.7], [0.075, 0.055, 2.6], blue, finish));
      }
      for (const x of [-0.2, 0, 0.2]) {
        objects.push(object('box', [x, 0.218, 2.267], [0.07, 0.17, 0.03], '#4E96EC', {
          rotation: [19, 0, 0],
          metallic: 0.2,
          roughness: 0.3
        }));
      }
      objects.push(object('box', [0, 0.322, 2.392], [0.5, 0.035, 0.03], '#4E96EC', {
        rotation: [19, 0, 0],
        metallic: 0.2,
        roughness: 0.3
      }));
      return objects;
    }
  },
  badge: {
    cameraDistance: 6.5,
    background: '#3A3F45',
    fog: '#3A3F45',
    ambient: 0.5,
    build: () => {
      const gold = '#AD7C16';
      const darkGold = '#6F4E0C';
      const brightGold = '#DDB247';
      const green = '#0E9A3C';
      const metal = { metallic: 0.55, roughness: 0.32 };
      const objects: GeneratedSceneObject[] = [
        object('cylinder', [0, 1.9, 0], [3.0, 0.36, 3.8], darkGold, {
          rotation: [90, 0, 0],
          metallic: 0.5,
          roughness: 0.4
        }),
        object('sphere', [0, 2.15, 0.24], [1.5, 1.8, 0.62], green, {
          metallic: 0.12,
          roughness: 0.08,
          emissive: '#0A4A20'
        }),
        object('torus', [0, 2.15, 0.34], [1.56, 1.86, 1.0], gold, metal),
        object('torus', [0, 1.95, 0.16], [1.98, 2.32, 1.0], gold, metal),
        object('torus', [-1.22, 1.62, 0.2], [0.62, 0.62, 0.9], brightGold, metal),
        object('torus', [1.22, 1.62, 0.2], [0.62, 0.62, 0.9], brightGold, metal),
        object('capsule', [-1.3, 2.34, 0.12], [0.5, 0.95, 0.5], gold, {
          rotation: [0, 0, 32],
          ...metal
        }),
        object('capsule', [1.3, 2.34, 0.12], [0.5, 0.95, 0.5], gold, {
          rotation: [0, 0, -32],
          ...metal
        }),
        object('box', [0, 0.95, 0.1], [1.15, 1.0, 0.22], darkGold, {
          metallic: 0.45,
          roughness: 0.42
        }),
        object('icosphere', [0, 0.92, 0.28], [0.5, 0.62, 0.32], brightGold, {
          metallic: 0.55,
          roughness: 0.24
        }),
        object('torus', [-0.62, 0.52, 0.12], [0.38, 0.38, 0.7], gold, metal),
        object('torus', [0.62, 0.52, 0.12], [0.38, 0.38, 0.7], gold, metal),
        object('sphere', [0, 0.3, 0.16], [0.26, 0.26, 0.2], brightGold, metal),
        object('sphere', [0, 3.56, 0.08], [0.24, 0.24, 0.18], brightGold, metal)
      ];
      return objects;
    }
  },
  knife: {
    cameraDistance: 9,
    background: '#0D141B',
    fog: '#0D141B',
    ambient: 0.45,
    build: () => {
      const steel = '#B9C6D2';
      const edgeSteel = '#E3EDF5';
      const darkSteel = '#5A6672';
      const body = '#22282F';
      const panel = '#2E3640';
      const darker = '#171C22';
      const cyanBase = '#0E3F46';
      const cyanGlow = '#2BE3F2';
      const bladeFinish = { metallic: 0.88, roughness: 0.18 };
      const metal = { metallic: 0.7, roughness: 0.32 };
      const glow = { metallic: 0.4, roughness: 0.3, emissive: cyanGlow };
      const objects: GeneratedSceneObject[] = [
        object('cylinder', [0, 0.09, 0], [2.6, 0.18, 1.7], '#12181F', { metallic: 0.2, roughness: 0.55 }),
        object('cylinder', [0, 0.2, 0], [2.0, 0.06, 1.2], '#1B232C', { metallic: 0.3, roughness: 0.45 }),
        object('torus', [0, 0.56, 0], [0.55, 0.72, 0.72], darkSteel, metal),
        object('box', [0, 1.02, 0], [0.66, 0.38, 0.42], body, { metallic: 0.35, roughness: 0.5 }),
        object('box', [0, 1.02, 0.225], [0.4, 0.1, 0.02], cyanBase, glow),
        object('box', [0, 2.0, 0], [0.64, 1.9, 0.38], body, { metallic: 0.4, roughness: 0.45 }),
        object('box', [-0.34, 2.0, 0], [0.09, 1.78, 0.44], darkSteel, metal),
        object('box', [0.34, 2.0, 0], [0.09, 1.78, 0.44], darkSteel, metal),
        object('box', [0, 2.0, 0.21], [0.56, 1.62, 0.06], panel, { metallic: 0.3, roughness: 0.62 }),
        object('box', [0, 2.0, -0.21], [0.56, 1.62, 0.06], panel, { metallic: 0.3, roughness: 0.62 }),
        object('box', [0, 2.0, 0.256], [0.05, 1.2, 0.012], cyanBase, glow),
        object('box', [0, 2.0, -0.256], [0.05, 1.2, 0.012], cyanBase, glow)
      ];
      for (const side of [1, -1]) {
        for (let index = 0; index < 4; index += 1) {
          const y = 1.34 + index * 0.42;
          objects.push(object('box', [0, y, side * 0.245], [0.46, 0.07, 0.02], darker, { roughness: 0.75 }));
        }
      }
      objects.push(
        object('cylinder', [0, 2.88, 0.22], [0.54, 0.08, 0.54], '#39424D', {
          rotation: [90, 0, 0],
          metallic: 0.72,
          roughness: 0.3
        }),
        object('cylinder', [0, 2.88, 0.27], [0.3, 0.06, 0.3], steel, bladeFinish),
        object('torus', [0, 2.88, 0.28], [0.6, 0.6, 0.8], cyanBase, glow),
        object('cylinder', [0, 1.62, 0.22], [0.36, 0.07, 0.36], '#39424D', {
          rotation: [90, 0, 0],
          metallic: 0.72,
          roughness: 0.3
        }),
        object('cylinder', [0, 2.3, 0.22], [0.32, 0.07, 0.32], '#39424D', {
          rotation: [90, 0, 0],
          metallic: 0.72,
          roughness: 0.3
        })
      );
      objects.push(
        object('box', [0, 3.05, 0], [1.62, 0.24, 0.46], body, { metallic: 0.45, roughness: 0.42 }),
        object('box', [-0.78, 3.14, 0], [0.4, 0.26, 0.4], darkSteel, { rotation: [0, 0, 18], ...metal }),
        object('box', [0.78, 3.14, 0], [0.4, 0.26, 0.4], darkSteel, { rotation: [0, 0, -18], ...metal }),
        object('box', [0, 3.05, 0.24], [1.1, 0.06, 0.02], cyanBase, glow)
      );
      objects.push(
        object('box', [0, 3.95, 0], [1.02, 1.5, 0.14], steel, bladeFinish),
        object('wedge', [0, 5.02, 0], [1.02, 1.4, 0.14], steel, bladeFinish),
        object('box', [0.5, 3.95, 0], [0.1, 1.5, 0.16], edgeSteel, { metallic: 0.9, roughness: 0.12 })
      );
      for (let index = 0; index < 6; index += 1) {
        objects.push(object('wedge', [-0.52, 3.3 + index * 0.12, 0], [0.16, 0.14, 0.1], steel, {
          rotation: [0, 0, 90],
          ...bladeFinish
        }));
      }
      for (const side of [1, -1]) {
        objects.push(
          object('box', [0.02, 3.9, side * 0.082], [0.2, 1.05, 0.016], '#1A2128', { roughness: 0.55 }),
          object('box', [0.02, 3.9, side * 0.092], [0.06, 0.85, 0.012], cyanBase, glow)
        );
      }
      return objects;
    }
  },
  interior: {
    cameraDistance: 18,
    background: '#C4BBAA',
    fog: '#C4BBAA',
    ambient: 0.55,
    build: () => {
      const wall = '#D8CCB8';
      const floorStone = '#C9BDA9';
      const wood = '#A9744F';
      const darkWood = '#7A4E33';
      const stoneTop = '#E4DCCB';
      const charcoal = '#2B2F36';
      const metal = '#3A3F45';
      const white = '#EDEAE3';
      const warmLight = '#FFD9A0';
      const objects: GeneratedSceneObject[] = [
        object('box', [0, -0.05, 0], [12, 0.1, 10], floorStone, { metallic: 0.05, roughness: 0.55 }),
        object('box', [0, 0.02, 0.4], [4.4, 0.04, 3.0], '#BDAF97', { roughness: 0.9 }),
        object('box', [0, 2.1, -4.9], [12, 4.2, 0.2], wall, { roughness: 0.85 }),
        object('box', [-5.9, 2.1, 0], [0.2, 4.2, 10], wall, { roughness: 0.85 }),
        object('box', [5.9, 2.1, -2.2], [0.2, 4.2, 5.6], wall, { roughness: 0.85 }),
        object('box', [0, 0.12, -4.78], [12, 0.24, 0.06], '#B4A48C', { roughness: 0.6 }),
        object('box', [-5.78, 0.12, 0], [0.06, 0.24, 10], '#B4A48C', { roughness: 0.6 }),
        object('box', [-2, 2.7, -4.78], [2.4, 1.9, 0.08], '#AEBFCB', { metallic: 0.2, roughness: 0.25, emissive: '#5E7C8C' }),
        object('box', [-2, 2.7, -4.72], [0.06, 1.9, 0.04], metal, { metallic: 0.6, roughness: 0.35 }),
        object('box', [-2, 1.72, -4.7], [2.5, 0.08, 0.12], stoneTop, { roughness: 0.4 }),
        object('box', [1.8, 2.9, -4.76], [1.2, 1.5, 0.05], darkWood, { roughness: 0.55 }),
        object('box', [1.8, 2.9, -4.72], [1.0, 1.3, 0.03], '#C9B18E', { roughness: 0.7 }),
        object('box', [3.2, 2.75, -4.76], [0.7, 0.9, 0.05], darkWood, { roughness: 0.55 }),
        object('box', [3.2, 2.75, -4.72], [0.55, 0.75, 0.03], '#8C6E58', { roughness: 0.7 }),
        object('box', [-5.55, 1.5, -2.4], [0.6, 3.0, 2.4], wood, { roughness: 0.55 }),
        object('box', [-5.35, 0.35, 1.8], [0.5, 0.7, 2.2], wood, { roughness: 0.55 }),
        object('box', [-5.08, 0.72, 1.8], [0.54, 0.06, 2.3], stoneTop, { metallic: 0.1, roughness: 0.35 }),
        object('box', [5.5, 0.45, -3.3], [0.72, 0.9, 2.6], wood, { roughness: 0.55 }),
        object('box', [5.46, 0.94, -3.3], [0.82, 0.08, 2.7], stoneTop, { metallic: 0.1, roughness: 0.3 }),
        object('box', [5.42, 0.99, -3.7], [0.5, 0.06, 0.8], '#5B636B', { metallic: 0.7, roughness: 0.3 }),
        object('cylinder', [5.22, 1.16, -3.7], [0.05, 0.44, 0.05], metal, { metallic: 0.8, roughness: 0.25 }),
        object('box', [5.3, 1.36, -3.7], [0.24, 0.05, 0.05], metal, { metallic: 0.8, roughness: 0.25 }),
        object('box', [5.44, 0.99, -2.75], [0.6, 0.05, 0.95], charcoal, { metallic: 0.3, roughness: 0.35 }),
        object('cylinder', [5.4, 1.02, -3.0], [0.3, 0.03, 0.3], '#15181C', { roughness: 0.4 }),
        object('cylinder', [5.4, 1.02, -2.5], [0.3, 0.03, 0.3], '#15181C', { roughness: 0.4 }),
        object('box', [5.6, 2.7, -3.5], [0.5, 1.3, 2.1], darkWood, { roughness: 0.55 }),
        object('box', [5.12, 0.72, -4.0], [0.03, 0.04, 0.42], metal, { metallic: 0.8, roughness: 0.3 }),
        object('box', [5.12, 0.72, -2.75], [0.03, 0.04, 0.42], metal, { metallic: 0.8, roughness: 0.3 }),
        object('box', [5.4, 1.05, -1.05], [0.95, 2.1, 0.85], '#C9CDD2', { metallic: 0.55, roughness: 0.3 }),
        object('box', [5.4, 1.05, -0.61], [0.8, 1.9, 0.02], '#AEB4BA', { metallic: 0.6, roughness: 0.28 }),
        object('box', [4.6, 0.8, -2.7], [2.55, 1.6, 0.12], wood, { roughness: 0.6 }),
        object('box', [4.6, 1.62, -2.7], [2.65, 0.06, 0.16], stoneTop, { roughness: 0.35 }),
        object('box', [4.3, 0.3, -3.7], [0.72, 0.6, 0.95], white, { metallic: 0.05, roughness: 0.25 }),
        object('cylinder', [4.3, 0.62, -3.7], [0.62, 0.08, 0.8], white, { roughness: 0.2 }),
        object('box', [4.3, 0.9, -4.2], [0.75, 0.65, 0.28], white, { roughness: 0.25 }),
        object('box', [5.55, 0.9, -3.4], [0.55, 0.16, 0.5], white, { roughness: 0.22 }),
        object('cylinder', [5.55, 1.05, -3.4], [0.04, 0.2, 0.04], metal, { metallic: 0.8, roughness: 0.25 }),
        object('box', [0, 0.75, 0.4], [2.6, 0.08, 1.2], wood, { roughness: 0.45 }),
        object('box', [-1.05, 0.36, -0.05], [0.1, 0.72, 0.1], darkWood, { roughness: 0.55 }),
        object('box', [-1.05, 0.36, 0.85], [0.1, 0.72, 0.1], darkWood, { roughness: 0.55 }),
        object('box', [1.05, 0.36, -0.05], [0.1, 0.72, 0.1], darkWood, { roughness: 0.55 }),
        object('box', [1.05, 0.36, 0.85], [0.1, 0.72, 0.1], darkWood, { roughness: 0.55 }),
        object('cylinder', [0, 3.9, 0.4], [0.03, 1.4, 0.03], charcoal, { roughness: 0.5 }),
        object('cylinder', [0, 3.15, 0.4], [0.75, 0.2, 0.75], darkWood, { roughness: 0.55 }),
        object('sphere', [0, 3.0, 0.4], [0.24, 0.24, 0.24], '#FFE9C7', { emissive: warmLight }),
        object('cylinder', [0, 0.88, 0.4], [0.18, 0.26, 0.18], '#D9D2C4', { roughness: 0.5 }),
        object('icosphere', [0, 1.07, 0.4], [0.3, 0.24, 0.3], '#4F6F4A', { roughness: 0.85 }),
        object('cylinder', [0.55, 0.8, 0.15], [0.3, 0.06, 0.3], charcoal, { roughness: 0.45 }),
        object('capsule', [-2.5, 0.36, 3.5], [0.72, 3.2, 0.72], '#C8A97C', {
          rotation: [0, 0, 90],
          roughness: 0.8
        }),
        object('box', [-2.5, 0.73, 3.5], [2.4, 0.02, 0.38], '#B08F63', { roughness: 0.85 }),
        object('cylinder', [-1.2, 0.24, 3.55], [0.6, 0.48, 0.6], '#9C6B45', { roughness: 0.65 }),
        object('cylinder', [-0.1, 0.24, 3.7], [0.55, 0.48, 0.55], '#9C6B45', { roughness: 0.65 }),
        object('cylinder', [-0.6, 0.28, 2.6], [0.55, 0.56, 0.55], darkWood, { roughness: 0.5 }),
        object('box', [-2.9, 0.76, 3.5], [0.7, 0.05, 0.42], '#5C4433', { roughness: 0.55 }),
        object('cylinder', [-3.05, 0.82, 3.5], [0.1, 0.09, 0.1], white, { roughness: 0.3 }),
        object('cylinder', [-2.72, 0.82, 3.5], [0.1, 0.09, 0.1], white, { roughness: 0.3 }),
        object('box', [-1.35, 0.12, 4.25], [0.55, 0.2, 0.55], '#B7A487', { roughness: 0.9 }),
        object('box', [-0.25, 0.12, 4.15], [0.55, 0.2, 0.55], '#B7A487', { roughness: 0.9 }),
        object('cylinder', [-5.2, 0.32, 4.2], [0.72, 0.64, 0.72], '#8A6A4F', { roughness: 0.8 }),
        object('icosphere', [-5.2, 1.2, 4.2], [1.1, 1.2, 1.1], '#3F5C3C', { roughness: 0.85 }),
        object('icosphere', [-4.75, 1.6, 4.05], [0.7, 0.75, 0.7], '#56714A', { roughness: 0.85 }),
        object('box', [0, 4.08, -4.72], [10.5, 0.06, 0.06], '#F0D3A8', { emissive: warmLight }),
        object('box', [-5.72, 4.08, 0], [0.06, 0.06, 9], '#F0D3A8', { emissive: warmLight })
      ];
      for (let index = 0; index < 5; index += 1) {
        objects.push(object('box', [-5.24, 1.5, -3.3 + index * 0.45], [0.03, 2.7, 0.09], darkWood, { roughness: 0.5 }));
      }
      const chairs = [
        { x: -0.7, z: -0.55, facing: -1 },
        { x: 0.7, z: -0.55, facing: -1 },
        { x: -0.7, z: 1.35, facing: 1 },
        { x: 0.7, z: 1.35, facing: 1 }
      ];
      for (const chair of chairs) {
        objects.push(
          object('box', [chair.x, 0.46, chair.z], [0.62, 0.08, 0.56], '#C8B79C', { roughness: 0.85 }),
          object('box', [chair.x, 0.82, chair.z + chair.facing * 0.27], [0.62, 0.62, 0.07], wood, { roughness: 0.5 }),
          object('box', [chair.x, 0.23, chair.z], [0.5, 0.46, 0.46], darkWood, { roughness: 0.6 })
        );
      }
      return objects;
    }
  },
  cat: {
    cameraDistance: 8.5,
    background: '#2A1D15',
    fog: '#2A1D15',
    ambient: 0.55,
    build: () => {
      const orange = '#E07A2F';
      const darkOrange = '#B85C1F';
      const lightOrange = '#F0A05A';
      const cream = '#FBE8CF';
      const blush = '#E58F80';
      const eyeDark = '#332217';
      const white = '#FFFDF7';
      const fur = { roughness: 0.92 };
      const objects: GeneratedSceneObject[] = [
        object('box', [0, -0.08, 0], [9, 0.16, 7], '#B98E5E', { roughness: 0.94 }),
        object('box', [0, 2.1, -2.9], [9, 4.2, 0.24], '#E9D6B8', { roughness: 0.95 }),
        object('box', [0, 0.12, -2.74], [9, 0.24, 0.08], '#D9C3A2', { roughness: 0.9 }),
        object('cylinder', [0, 0.05, 0.5], [2.9, 0.1, 2.3], '#EFDCC0', { roughness: 0.96 }),
        object('cylinder', [0, 0.06, 0.5], [2.35, 0.11, 1.85], '#E2C9A6', { roughness: 0.96 }),
        object('icosphere', [1.95, 0.5, -0.75], [0.95, 0.55, 0.75], '#C97B4A', fur),
        object('icosphere', [2.25, 0.3, -0.5], [0.55, 0.32, 0.48], '#D98E5F', fur),
        object('cylinder', [-2.15, 0.3, -0.7], [0.4, 0.6, 0.4], '#B4714A', { roughness: 0.85 }),
        object('cylinder', [-2.15, 0.62, -0.7], [0.34, 0.06, 0.34], '#5A3A26', { roughness: 0.9 }),
        object('icosphere', [-2.15, 1.05, -0.7], [0.55, 0.5, 0.55], '#4E8E5B', { roughness: 0.9 }),
        object('icosphere', [-1.88, 1.28, -0.62], [0.34, 0.32, 0.34], '#5FA36C', { roughness: 0.9 }),
        object('icosphere', [-2.4, 1.2, -0.78], [0.3, 0.28, 0.3], '#43804F', { roughness: 0.9 }),
        object('cylinder', [-2.7, 1.25, -1.9], [0.08, 2.5, 0.08], '#6B5138', { metallic: 0.4, roughness: 0.5 }),
        object('cylinder', [-2.7, 0.05, -1.9], [0.5, 0.1, 0.5], '#6B5138', { metallic: 0.4, roughness: 0.5 }),
        object('cone', [-2.7, 2.55, -1.9], [0.75, 0.6, 0.75], '#F3D9AE', {
          emissive: '#FFC879',
          roughness: 0.6
        })
      ];
      objects.push(
        object('icosphere', [0, 1.02, -0.08], [1.18, 0.98, 1.0], orange, fur),
        object('icosphere', [0, 1.25, 0.62], [0.6, 0.55, 0.35], cream, fur),
        object('icosphere', [0, 0.75, 0.6], [0.72, 0.55, 0.4], cream, fur),
        object('icosphere', [0, 2.02, 0.12], [0.96, 0.88, 0.9], orange, fur),
        object('icosphere', [-0.52, 1.86, 0.5], [0.5, 0.42, 0.45], lightOrange, fur),
        object('icosphere', [0.52, 1.86, 0.5], [0.5, 0.42, 0.45], lightOrange, fur),
        object('icosphere', [0, 1.78, 0.78], [0.46, 0.3, 0.26], cream, fur),
        object('icosphere', [0, 1.62, 0.7], [0.3, 0.2, 0.22], cream, fur),
        object('icosphere', [0, 1.92, 0.98], [0.12, 0.09, 0.08], blush, fur),
        object('box', [0, 1.7, 1.0], [0.18, 0.022, 0.02], eyeDark, fur),
        object('sphere', [-0.36, 2.12, 0.8], [0.19, 0.2, 0.14], white, { roughness: 0.3 }),
        object('sphere', [0.36, 2.12, 0.8], [0.19, 0.2, 0.14], white, { roughness: 0.3 }),
        object('sphere', [-0.36, 2.12, 0.93], [0.11, 0.13, 0.05], eyeDark, { roughness: 0.35 }),
        object('sphere', [0.36, 2.12, 0.93], [0.11, 0.13, 0.05], eyeDark, { roughness: 0.35 }),
        object('sphere', [-0.32, 2.17, 0.97], [0.04, 0.04, 0.02], white, { roughness: 0.2 }),
        object('sphere', [0.32, 2.17, 0.97], [0.04, 0.04, 0.02], white, { roughness: 0.2 }),
        object('cone', [-0.55, 2.72, 0.02], [0.34, 0.5, 0.3], orange, { rotation: [0, 0, -8], ...fur }),
        object('cone', [0.55, 2.72, 0.02], [0.34, 0.5, 0.3], orange, { rotation: [0, 0, 8], ...fur }),
        object('cone', [-0.55, 2.68, 0.18], [0.2, 0.34, 0.18], blush, { rotation: [0, 0, -8], ...fur }),
        object('cone', [0.55, 2.68, 0.18], [0.2, 0.34, 0.18], blush, { rotation: [0, 0, 8], ...fur }),
        object('box', [0, 2.66, 0.55], [0.1, 0.16, 0.05], darkOrange, { rotation: [-25, 0, 0], ...fur }),
        object('box', [-0.22, 2.6, 0.5], [0.08, 0.13, 0.04], darkOrange, { rotation: [-25, 0, 12], ...fur }),
        object('box', [0.22, 2.6, 0.5], [0.08, 0.13, 0.04], darkOrange, { rotation: [-25, 0, -12], ...fur }),
        object('cylinder', [-0.45, 0.34, 0.52], [0.26, 0.68, 0.26], orange, fur),
        object('cylinder', [0.45, 0.34, 0.52], [0.26, 0.68, 0.26], orange, fur),
        object('icosphere', [-0.45, 0.1, 0.62], [0.28, 0.2, 0.3], cream, fur),
        object('icosphere', [0.45, 0.1, 0.62], [0.28, 0.2, 0.3], cream, fur),
        object('icosphere', [-0.78, 0.4, -0.15], [0.5, 0.46, 0.6], orange, fur),
        object('icosphere', [0.78, 0.4, -0.15], [0.5, 0.46, 0.6], orange, fur),
        object('icosphere', [-0.82, 0.12, 0.28], [0.3, 0.22, 0.4], cream, fur),
        object('icosphere', [0.82, 0.12, 0.28], [0.3, 0.22, 0.4], cream, fur),
        object('torus', [0.9, 0.3, -0.1], [0.7, 0.5, 0.35], orange, { rotation: [90, 0, 0], ...fur }),
        object('capsule', [1.5, 0.28, 0.35], [0.18, 0.18, 0.4], darkOrange, { rotation: [0, 25, 0], ...fur }),
        object('box', [0, 1.78, -0.62], [0.5, 0.08, 0.12], darkOrange, { rotation: [-15, 0, 0], ...fur }),
        object('box', [0, 1.52, -0.7], [0.42, 0.07, 0.1], darkOrange, { rotation: [-10, 0, 0], ...fur })
      );
      return objects;
    }
  },
  livingroom: {
    cameraDistance: 13,
    background: '#E9EFF1',
    fog: '#E9EFF1',
    ambient: 0.72,
    build: () => {
      const wall = '#F1EDE6';
      const oak = '#C9AC83';
      const oakLight = '#D8BE97';
      const boucle = '#D9CEBD';
      const boucleDark = '#C9BCA8';
      const sage = '#9CAF94';
      const wood = '#B98D5C';
      const dark = '#3A342E';
      const black = '#2B2B2B';
      const glass = '#BCD3DC';
      const curtain = '#FAF7F1';
      const artPanel = '#EDE4D5';
      const soft = { roughness: 0.94 };
      const glazing = { metallic: 0.2, roughness: 0.08 };
      const objects: GeneratedSceneObject[] = [
        object('box', [0, -0.08, 0], [9, 0.16, 8], oak, { roughness: 0.72 }),
        object('box', [-4.5, 1.6, 0], [0.12, 3.2, 8], wall, soft),
        object('box', [0, 1.6, -4], [9, 3.2, 0.12], wall, soft),
        object('box', [4.5, 1.6, 0], [0.12, 3.2, 8], wall, soft),
        object('box', [0, 0.03, 0.9], [6.6, 0.06, 4.8], '#D8CDBD', soft),
        object('box', [0, 0.06, 0.9], [6.1, 0.05, 4.3], '#CEC2B0', soft)
      ];
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          const angle = (row + col) % 2 === 0 ? 36 : -36;
          objects.push(
            object('box', [-2.7 + col * 1.8, 0.002, -2.4 + row * 2.0], [1.3, 0.012, 0.32], oakLight, {
              rotation: [0, angle, 0],
              roughness: 0.68
            })
          );
        }
      }
      for (const x of [-3.35, 3.35]) {
        for (let index = 0; index < 3; index += 1) {
          objects.push(
            object('box', [x + index * 0.16 - 0.16, 1.7, -3.8], [0.14, 2.9, 0.18], curtain, {
              rotation: [0, index * 4 - 4, 0],
              roughness: 0.96
            })
          );
        }
      }
      for (const x of [-1.5, 1.5]) {
        objects.push(
          object('box', [x, 1.75, -3.93], [1.9, 2.7, 0.1], black, { metallic: 0.3, roughness: 0.45 }),
          object('box', [x, 1.75, -3.9], [1.66, 2.46, 0.06], glass, glazing),
          object('box', [x, 1.75, -3.86], [0.05, 2.4, 0.04], black, { metallic: 0.3, roughness: 0.45 }),
          object('box', [x, 1.75, -3.86], [1.6, 0.05, 0.04], black, { metallic: 0.3, roughness: 0.45 })
        );
      }
      for (const z of [-1.6, 1.4]) {
        objects.push(
          object('box', [4.43, 1.75, z], [0.1, 2.7, 1.9], black, { metallic: 0.3, roughness: 0.45 }),
          object('box', [4.39, 1.75, z], [0.06, 2.46, 1.66], glass, glazing),
          object('box', [4.35, 1.75, z], [0.04, 2.4, 0.05], black, { metallic: 0.3, roughness: 0.45 }),
          object('box', [4.35, 1.75, z], [0.04, 0.05, 1.6], black, { metallic: 0.3, roughness: 0.45 })
        );
      }
      for (const z of [-2.3, -0.1]) {
        objects.push(
          object('box', [-4.42, 1.95, z], [0.06, 2.5, 1.35], dark, { roughness: 0.6 }),
          object('box', [-4.37, 1.95, z], [0.04, 2.34, 1.2], artPanel, { roughness: 0.95 }),
          object('icosphere', [-4.34, 2.15, z - 0.18], [0.05, 0.7, 0.45], '#F5EEE2', { roughness: 0.95 }),
          object('icosphere', [-4.33, 1.75, z + 0.2], [0.04, 0.5, 0.34], '#E5DACA', { roughness: 0.95 })
        );
      }
      const sofaX = -1.45;
      const sofaZ = 1.5;
      objects.push(
        object('cylinder', [sofaX, 0.1, sofaZ], [1.42, 0.2, 1.12], dark, { roughness: 0.62 }),
        object('cylinder', [sofaX, 0.44, sofaZ], [1.68, 0.46, 1.34], boucle, soft)
      );
      for (let index = 0; index < 6; index += 1) {
        const angle = Math.PI * 1.12 + (Math.PI * 0.76 * index) / 5;
        const bx = sofaX + Math.cos(angle) * 1.45;
        const bz = sofaZ + Math.sin(angle) * 1.12;
        objects.push(
          object('box', [bx, 0.95, bz], [0.62, 0.95, 0.22], boucle, {
            rotation: [0, (-angle * 180) / Math.PI + 90, 0],
            roughness: 0.95
          })
        );
      }
      objects.push(
        object('box', [sofaX - 0.55, 0.8, sofaZ - 0.5], [0.56, 0.46, 0.15], sage, {
          rotation: [0, 22, -8],
          roughness: 0.96
        }),
        object('box', [sofaX + 0.55, 0.8, sofaZ - 0.5], [0.56, 0.46, 0.15], boucleDark, {
          rotation: [0, -22, 8],
          roughness: 0.96
        })
      );
      const chairX = 2.05;
      const chairZ = 0.85;
      objects.push(
        object('cylinder', [chairX, 0.44, chairZ], [0.92, 0.32, 0.82], boucle, soft),
        object('cylinder', [chairX, 0.1, chairZ], [0.62, 0.16, 0.56], dark, { roughness: 0.62 })
      );
      for (let index = 0; index < 5; index += 1) {
        const angle = Math.PI * 1.18 + (Math.PI * 0.64 * index) / 4;
        const bx = chairX + Math.cos(angle) * 0.78;
        const bz = chairZ + Math.sin(angle) * 0.7;
        objects.push(
          object('box', [bx, 0.82, bz], [0.4, 0.72, 0.16], boucle, {
            rotation: [0, (-angle * 180) / Math.PI + 90, 0],
            roughness: 0.95
          })
        );
      }
      objects.push(
        object('box', [chairX, 0.72, chairZ - 0.35], [0.42, 0.4, 0.12], sage, {
          rotation: [0, 0, 5],
          roughness: 0.96
        })
      );
      for (const [lx, lz, tilt] of [
        [-0.5, -0.35, -10],
        [0.5, -0.35, 10],
        [-0.5, 0.35, -10],
        [0.5, 0.35, 10]
      ]) {
        objects.push(
          object('cylinder', [chairX + lx, 0.18, chairZ + lz], [0.07, 0.36, 0.07], dark, {
            rotation: [0, 0, tilt],
            roughness: 0.5
          })
        );
      }
      objects.push(
        object('cylinder', [0.35, 0.55, 0.5], [1.4, 0.12, 1.4], '#E8DDCB', { roughness: 0.35 }),
        object('cylinder', [0.35, 0.29, 0.5], [0.6, 0.52, 0.6], wood, { roughness: 0.5 }),
        object('cylinder', [0.35, 0.02, 0.5], [0.85, 0.04, 0.85], wood, { roughness: 0.55 }),
        object('box', [0.85, 0.65, 0.6], [0.52, 0.05, 0.36], '#8A7763', { rotation: [0, 16, 0], roughness: 0.8 }),
        object('box', [0.9, 0.7, 0.58], [0.46, 0.04, 0.32], '#EFE8DB', { rotation: [0, -8, 0], roughness: 0.8 }),
        object('cylinder', [0.3, 0.82, 0.5], [0.18, 0.3, 0.18], '#B9D7E4', { metallic: 0.1, roughness: 0.2 }),
        object('capsule', [0.24, 0.99, 0.46], [0.02, 0.26, 0.02], '#4E7A45', { rotation: [12, 0, 0], roughness: 0.9 }),
        object('capsule', [0.38, 1.0, 0.52], [0.02, 0.26, 0.02], '#5B8A50', { rotation: [-8, 0, 6], roughness: 0.9 }),
        object('icosphere', [0.22, 1.2, 0.42], [0.16, 0.14, 0.16], '#5B8FD6', { roughness: 0.85 }),
        object('icosphere', [0.42, 1.23, 0.5], [0.15, 0.13, 0.15], '#6D9FE0', { roughness: 0.85 }),
        object('icosphere', [0.32, 1.32, 0.55], [0.16, 0.14, 0.16], '#4F83CC', { roughness: 0.85 }),
        object('icosphere', [0.26, 1.28, 0.6], [0.13, 0.12, 0.13], '#7BABE6', { roughness: 0.85 }),
        object('icosphere', [0.4, 1.3, 0.4], [0.12, 0.11, 0.12], '#5587CE', { roughness: 0.85 })
      );
      objects.push(
        object('box', [0, 3.12, -3.94], [9, 0.08, 0.1], '#F7F4EE', soft),
        object('box', [0, 3.12, 3.94], [9, 0.08, 0.1], '#F7F4EE', soft),
        object('box', [-4.44, 3.12, 0], [0.1, 0.08, 8], '#F7F4EE', soft),
        object('box', [4.44, 3.12, 0], [0.1, 0.08, 8], '#F7F4EE', soft)
      );
      return objects;
    }
  },
  suite: {
    cameraDistance: 17,
    background: '#CBBFAF',
    fog: '#CBBFAF',
    ambient: 0.62,
    build: () => {
      const cream = '#E8DFCF';
      const whiteBed = '#F7F3EA';
      const wood = '#5C4230';
      const woodLight = '#7A5A42';
      const gold = '#C9A227';
      const navy = '#2F3B4F';
      const marble = '#E4DDD0';
      const glass = '#B9CBD4';
      const soft = { roughness: 0.92 };
      const goldMetal = { metallic: 0.85, roughness: 0.28 };
      const glazing = { metallic: 0.2, roughness: 0.08 };
      const objects: GeneratedSceneObject[] = [
        object('box', [0, -0.08, 0], [12, 0.16, 10], marble, { roughness: 0.35 }),
        object('box', [0, 1.9, -5], [12, 3.8, 0.14], cream, soft),
        object('box', [-6, 1.9, 0], [0.14, 3.8, 10], cream, soft),
        object('box', [6, 1.9, 0], [0.14, 3.8, 10], cream, soft),
        object('box', [0, 0.03, -1.7], [7, 0.06, 5.2], '#D6CBBB', soft)
      ];
      for (let index = 0; index < 6; index += 1) {
        objects.push(
          object('box', [-4.5 + index * 1.8, 0.002, -3 + (index % 2) * 5], [2.4, 0.012, 0.16], '#D3C9BA', {
            rotation: [0, 24, 0],
            roughness: 0.4
          })
        );
      }
      for (const x of [-1.9, 0, 1.9]) {
        objects.push(
          object('box', [x, 1.95, -4.9], [1.78, 3.3, 0.06], wood, { roughness: 0.55 }),
          object('box', [x, 3.62, -4.86], [1.78, 0.05, 0.04], gold, goldMetal)
        );
      }
      for (const x of [-4.3, 4.3]) {
        objects.push(
          object('box', [x, 1.85, -4.92], [1.9, 2.9, 0.1], '#2B2B2B', { metallic: 0.3, roughness: 0.45 }),
          object('box', [x, 1.85, -4.88], [1.66, 2.66, 0.06], glass, glazing),
          object('box', [x, 1.85, -4.84], [0.05, 2.6, 0.04], '#2B2B2B', { metallic: 0.3, roughness: 0.45 }),
          object('box', [x, 1.85, -4.84], [1.6, 0.05, 0.04], '#2B2B2B', { metallic: 0.3, roughness: 0.45 })
        );
      }
      for (const x of [-5.3, -3.3, 3.3, 5.3]) {
        for (let index = 0; index < 2; index += 1) {
          objects.push(
            object('box', [x + index * 0.14 - 0.07, 1.8, -4.8], [0.13, 3.1, 0.16], '#EFE7D9', {
              rotation: [0, index * 6 - 3, 0],
              roughness: 0.96
            })
          );
        }
      }
      objects.push(
        object('box', [0, 0.28, -2.7], [4.6, 0.56, 3.4], woodLight, { roughness: 0.5 }),
        object('box', [0, 0.78, -2.7], [4.3, 0.5, 3.1], whiteBed, soft),
        object('box', [0, 1.06, -2.45], [4.35, 0.2, 2.7], whiteBed, soft),
        object('box', [-1.42, 1.16, -3.7], [0.85, 0.34, 0.5], '#FBF7EF', { rotation: [0, 0, 4], roughness: 0.95 }),
        object('box', [-0.47, 1.16, -3.7], [0.85, 0.34, 0.5], '#FBF7EF', { rotation: [0, 0, -3], roughness: 0.95 }),
        object('box', [0.47, 1.16, -3.7], [0.85, 0.34, 0.5], '#FBF7EF', { rotation: [0, 0, 3], roughness: 0.95 }),
        object('box', [1.42, 1.16, -3.7], [0.85, 0.34, 0.5], '#FBF7EF', { rotation: [0, 0, -4], roughness: 0.95 }),
        object('box', [0, 1.13, -0.95], [4.4, 0.14, 0.85], navy, { roughness: 0.9 }),
        object('box', [0, 2.0, -4.0], [5.0, 2.6, 0.2], wood, { roughness: 0.5 }),
        object('box', [0, 3.32, -3.9], [5.0, 0.06, 0.1], gold, goldMetal)
      );
      for (const x of [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5]) {
        objects.push(
          object('sphere', [x, 2.15, -3.88], [0.07, 0.07, 0.04], gold, goldMetal)
        );
      }
      for (const x of [-3.0, 3.0]) {
        objects.push(
          object('box', [x, 0.55, -3.4], [0.95, 0.75, 0.85], woodLight, { roughness: 0.5 }),
          object('box', [x, 0.96, -3.4], [1.05, 0.08, 0.95], marble, { roughness: 0.3 }),
          object('cylinder', [x, 1.22, -3.4], [0.09, 0.42, 0.09], gold, goldMetal),
          object('cylinder', [x, 1.54, -3.4], [0.34, 0.38, 0.34], '#F3E4C8', {
            emissive: '#FFDFAE',
            roughness: 0.6
          })
        );
      }
      objects.push(object('box', [0, 0.52, -0.25], [3.2, 0.46, 0.85], navy, { roughness: 0.92 }));
      for (const [x, z] of [
        [-1.35, -0.55],
        [1.35, -0.55],
        [-1.35, 0.05],
        [1.35, 0.05]
      ]) {
        objects.push(
          object('cylinder', [x, 0.16, z], [0.07, 0.32, 0.07], gold, goldMetal)
        );
      }
      objects.push(
        object('box', [4.2, 0.45, 1.6], [1.2, 0.7, 3.2], cream, soft),
        object('box', [4.78, 0.98, 1.6], [0.3, 0.95, 3.2], cream, soft),
        object('box', [4.2, 0.62, 0.0], [1.2, 0.66, 0.22], cream, soft),
        object('box', [4.2, 0.62, 3.2], [1.2, 0.66, 0.22], cream, soft),
        object('box', [4.1, 0.88, 0.95], [0.5, 0.42, 0.55], navy, { rotation: [0, 12, -6], roughness: 0.95 }),
        object('box', [4.1, 0.88, 2.25], [0.5, 0.42, 0.55], navy, { rotation: [0, -12, 6], roughness: 0.95 })
      );
      for (const z of [0.55, 2.65]) {
        const x = -0.4;
        objects.push(
          object('box', [x, 0.45, z], [0.95, 0.42, 0.95], cream, soft),
          object('box', [x - 0.52, 0.82, z], [0.18, 0.78, 0.95], cream, soft),
          object('box', [x, 0.66, z], [0.62, 0.36, 0.2], navy, { rotation: [0, 0, -6], roughness: 0.95 }),
          object('cylinder', [x - 0.3, 0.17, z - 0.3], [0.06, 0.34, 0.06], gold, goldMetal),
          object('cylinder', [x + 0.3, 0.17, z - 0.3], [0.06, 0.34, 0.06], gold, goldMetal),
          object('cylinder', [x - 0.3, 0.17, z + 0.3], [0.06, 0.34, 0.06], gold, goldMetal),
          object('cylinder', [x + 0.3, 0.17, z + 0.3], [0.06, 0.34, 0.06], gold, goldMetal)
        );
      }
      objects.push(
        object('cylinder', [1.9, 0.52, 1.6], [1.15, 0.1, 1.15], marble, { roughness: 0.25 }),
        object('cylinder', [1.9, 0.28, 1.6], [0.5, 0.4, 0.5], gold, goldMetal),
        object('torus', [1.9, 0.06, 1.6], [0.62, 0.62, 0.2], gold, { rotation: [90, 0, 0], ...goldMetal })
      );
      objects.push(
        object('box', [-3.9, 0.8, -0.8], [1.0, 0.1, 2.0], woodLight, { roughness: 0.42 }),
        object('cylinder', [-4.25, 0.4, -1.6], [0.07, 0.8, 0.07], gold, goldMetal),
        object('cylinder', [-4.25, 0.4, 0.0], [0.07, 0.8, 0.07], gold, goldMetal),
        object('cylinder', [-3.0, 0.5, -0.8], [0.55, 0.12, 0.55], navy, { roughness: 0.92 }),
        object('box', [-2.72, 0.86, -0.8], [0.14, 0.66, 0.55], navy, { roughness: 0.92 }),
        object('cylinder', [-3.0, 0.2, -0.8], [0.08, 0.4, 0.08], gold, goldMetal)
      );
      objects.push(
        object('cylinder', [0, 3.6, 1.2], [0.06, 0.5, 0.06], gold, goldMetal),
        object('torus', [0, 3.3, 1.2], [1.1, 1.1, 0.16], gold, { rotation: [90, 0, 0], ...goldMetal })
      );
      for (let index = 0; index < 6; index += 1) {
        const angle = (Math.PI * 2 * index) / 6;
        objects.push(
          object('sphere', [Math.cos(angle) * 1.1, 3.24, 1.2 + Math.sin(angle) * 1.1], [0.12, 0.12, 0.12], '#FFE7BE', {
            emissive: '#FFD9A0',
            roughness: 0.5
          })
        );
      }
      for (const z of [-0.2, 1.6]) {
        objects.push(
          object('box', [-5.92, 2.1, z], [0.05, 1.7, 1.1], gold, goldMetal),
          object('box', [-5.88, 2.1, z], [0.04, 1.54, 0.94], '#EFE6D6', soft),
          object('icosphere', [-5.85, 2.2, z], [0.04, 0.5, 0.32], '#DCD0BC', soft)
        );
      }
      for (const [x, z] of [
        [-5.3, -4.3],
        [5.3, -4.3]
      ]) {
        objects.push(
          object('cylinder', [x, 0.35, z], [0.45, 0.7, 0.45], '#8C6A4A', { roughness: 0.7 }),
          object('cylinder', [x, 0.72, z], [0.38, 0.06, 0.38], '#4E3A28', soft),
          object('icosphere', [x, 1.25, z], [0.6, 0.55, 0.6], '#3F7A4C', soft),
          object('icosphere', [x + 0.2, 1.55, z - 0.15], [0.36, 0.34, 0.36], '#4F8F5A', soft),
          object('icosphere', [x - 0.25, 1.5, z + 0.18], [0.32, 0.3, 0.32], '#356B41', soft)
        );
      }
      objects.push(
        object('box', [0, 3.72, -4.94], [12, 0.08, 0.1], cream, soft),
        object('box', [0, 3.72, 4.94], [12, 0.08, 0.1], cream, soft),
        object('box', [-5.94, 3.72, 0], [0.1, 0.08, 10], cream, soft),
        object('box', [5.94, 3.72, 0], [0.1, 0.08, 10], cream, soft)
      );
      return objects;
    }
  }
};
function matchTemplate(prompt: string): TemplateName | null {
  return templateRegistry.match(prompt);
}
function normalizeEmissive(color: string, emissive: string): string {
  if (emissive.toUpperCase() !== color.toUpperCase()) return emissive;
  const value = Number.parseInt(color.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  return min > 220 && max - min < 24 ? '#000000' : emissive;
}
export function isStructuredScenePrompt(prompt: string): boolean {
  const name = matchTemplate(prompt);
  return name === 'street' || name === 'tank' || name === 'cooler' || name === 'badge' || name === 'knife' || name === 'interior' || name === 'cat' || name === 'livingroom' || name === 'suite';
}
export function createTemplateScene(
  prompt: string,
  base: Partial<GeneratedScene> = {}
): GeneratedScene | null {
  const templateName = matchTemplate(prompt);
  if (!templateName) return null;
  const template = TEMPLATES[templateName];
  return {
    title: base.title ?? prompt,
    background: base.background ?? template.background ?? '#18202B',
    fog: base.fog ?? template.fog ?? template.background ?? '#18202B',
    cameraDistance: template.cameraDistance,
    ambient: base.ambient ?? template.ambient ?? 0.4,
    objects: template.build()
  };
}
export function enhanceGeneratedScene(scene: GeneratedScene): GeneratedScene {
  const seen = new Set<string>();
  const objects = scene.objects.filter((item) => {
    const key = JSON.stringify(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((item) => ({
    ...item,
    emissive: normalizeEmissive(item.color, item.emissive)
  }));
  return { ...scene, objects };
}
