import type { GeneratedScene, GeneratedSceneObject, SceneGeometry, SceneVec3 } from '@nova3d/xiaomo';
const LETTER_COLOR = '#C9D6E4';
const ACCENT = '#2BE3F2';
function part(
  geometry: SceneGeometry,
  position: SceneVec3,
  scale: SceneVec3,
  color: string,
  options: Partial<Pick<GeneratedSceneObject, 'rotation' | 'metallic' | 'roughness' | 'emissive' | 'animation'>> = {}
): GeneratedSceneObject {
  return {
    geometry,
    position,
    scale,
    rotation: options.rotation ?? [0, 0, 0],
    color,
    metallic: options.metallic ?? 0.92,
    roughness: options.roughness ?? 0.2,
    emissive: options.emissive ?? '#000000',
    animation: options.animation ?? 'static'
  };
}
export function createBrandScene(): GeneratedScene {
  const objects: GeneratedSceneObject[] = [
    part('box', [-5.075, 2.4, 0], [0.4, 2.4, 0.5], LETTER_COLOR),
    part('box', [-3.725, 2.4, 0], [0.4, 2.4, 0.5], LETTER_COLOR),
    part('box', [-4.4, 2.4, 0], [2.75, 0.38, 0.5], LETTER_COLOR, { rotation: [0, 0, 60] }),
    part('box', [-2.7, 3.4, 0], [1.7, 0.4, 0.5], LETTER_COLOR),
    part('box', [-2.7, 1.4, 0], [1.7, 0.4, 0.5], LETTER_COLOR),
    part('box', [-3.35, 2.4, 0], [0.4, 2.0, 0.5], LETTER_COLOR),
    part('box', [-2.05, 2.4, 0], [0.4, 2.0, 0.5], LETTER_COLOR),
    part('box', [-1.45, 2.4, 0], [2.7, 0.38, 0.5], LETTER_COLOR, { rotation: [0, 0, -65] }),
    part('box', [-0.55, 2.4, 0], [2.7, 0.38, 0.5], LETTER_COLOR, { rotation: [0, 0, 65] }),
    part('box', [0.05, 2.4, 0], [2.7, 0.38, 0.5], LETTER_COLOR, { rotation: [0, 0, 65] }),
    part('box', [1.35, 2.4, 0], [2.7, 0.38, 0.5], LETTER_COLOR, { rotation: [0, 0, -65] }),
    part('box', [0.7, 1.95, 0], [0.95, 0.3, 0.5], LETTER_COLOR),
    part('box', [2.4, 3.4, 0], [1.5, 0.4, 0.5], LETTER_COLOR),
    part('box', [2.4, 2.4, 0], [1.4, 0.4, 0.5], LETTER_COLOR),
    part('box', [2.4, 1.4, 0], [1.5, 0.4, 0.5], LETTER_COLOR),
    part('box', [3.0, 2.9, 0], [0.4, 1.0, 0.5], LETTER_COLOR),
    part('box', [3.0, 1.9, 0], [0.4, 1.0, 0.5], LETTER_COLOR),
    part('box', [3.35, 2.4, 0], [0.4, 2.4, 0.5], LETTER_COLOR),
    part('box', [4.1, 3.4, 0], [1.7, 0.4, 0.5], LETTER_COLOR),
    part('box', [4.1, 1.4, 0], [1.7, 0.4, 0.5], LETTER_COLOR),
    part('box', [4.85, 2.4, 0], [0.4, 2.0, 0.5], LETTER_COLOR),
    part('box', [0, 1.02, 0], [10.4, 0.07, 0.62], ACCENT, {
      metallic: 0.2,
      roughness: 0.3,
      emissive: ACCENT
    }),
    part('box', [-5.6, 1.65, 0], [0.12, 1.5, 0.12], ACCENT, {
      rotation: [0, 0, 16],
      metallic: 0.2,
      roughness: 0.3,
      emissive: ACCENT
    }),
    part('box', [5.6, 1.65, 0], [0.12, 1.5, 0.12], ACCENT, {
      rotation: [0, 0, -16],
      metallic: 0.2,
      roughness: 0.3,
      emissive: ACCENT
    })
  ];
  return {
    title: 'NOVA3D',
    background: '#060A12',
    fog: '#060A12',
    cameraDistance: 13.5,
    ambient: 0.35,
    objects
  };
}
