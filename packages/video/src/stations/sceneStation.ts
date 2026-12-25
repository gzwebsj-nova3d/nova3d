import type { SceneAsset, ScenePrimitive, Vec3Tuple } from '../model/types';
import { createRegistry } from '../factory/registry';
import { colorToRgb, stableHash } from '../operators/time';
import { emit, log, type StationContext } from './context';
export type SceneLayoutBuilder = (location: string, timeOfDay: string, seed: number) => ScenePrimitive[];
export const sceneLayouts = createRegistry<SceneLayoutBuilder>('场景布局');
function paletteFrom(color: string, count: number): string[] {
  const [r, g, b] = colorToRgb(color);
  return Array.from({ length: count }, (_, i) => {
    const shift = (i - 1) * 22;
    return `rgb(${Math.max(0, Math.min(255, r + shift))},${Math.max(0, Math.min(255, g + shift))},${Math.max(0, Math.min(255, b + shift))})`;
  });
}
sceneLayouts
  .register('interior', (_location, timeOfDay, seed) => {
    const warm = timeOfDay.includes('夜') || timeOfDay.includes('night');
    return [
      { id: 'floor', shape: 'plane', position: [0, 0, 0], scale: [12, 1, 12], color: warm ? '#4a3b33' : '#6b6055' },
      { id: 'back-wall', shape: 'box', position: [0, 2, -4.5], scale: [12, 4, 0.18], color: warm ? '#8b6f57' : '#c9bdad' },
      { id: 'left-wall', shape: 'box', position: [-5.8, 2, 0], scale: [0.18, 4, 9], color: '#a28d78' },
      { id: 'window', shape: 'box', position: [3.2, 2.1, -4.38], scale: [3.4, 2.4, 0.08], color: warm ? '#243c63' : '#9ed0ef', emissive: warm ? 0.08 : 0.22 },
      { id: 'furniture', shape: 'box', position: [0.4, 0.42, 0.8], scale: [2.6, 0.84, 1.3], color: warm ? '#6d4f3b' : '#8b7355' },
      { id: 'rug', shape: 'plane', position: [0.4, 0.02, 1.2], scale: [4.2, 1, 3], color: '#8f5d52' },
      { id: 'lamp', shape: 'sphere', position: [-3.2, 2.2, -1.4], scale: [0.42, 0.42, 0.42], color: '#ffe0a3', emissive: 0.5 },
      { id: `decor-${seed % 3}`, shape: 'box', position: [-1.8, 1.2, -4.3], scale: [1.1, 1.4, 0.08], color: '#b0845c' }
    ];
  })
  .register('street', (_location, timeOfDay, seed) => {
    const night = timeOfDay.includes('夜') || timeOfDay.includes('night');
    const objects: ScenePrimitive[] = [
      { id: 'road', shape: 'plane', position: [0, 0, 0], scale: [18, 1, 30], color: night ? '#252b34' : '#4e5158' },
      { id: 'curb-left', shape: 'box', position: [-4.2, 0.12, 0], scale: [0.5, 0.24, 30], color: '#858b93' },
      { id: 'curb-right', shape: 'box', position: [4.2, 0.12, 0], scale: [0.5, 0.24, 30], color: '#858b93' }
    ];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -10 + Math.floor(i / 2) * 7;
      objects.push({
        id: `building-${i}`,
        shape: 'box',
        position: [side * (7 + (i % 3) * 0.8), 2.4 + (i % 3) * 1.3, z],
        scale: [4, 4.8 + (i % 3) * 2.6, 5.5],
        color: night ? '#333c4e' : '#8b95a4'
      });
      objects.push({
        id: `sign-${i}`,
        shape: 'box',
        position: [side * (5.1 + (i % 3) * 0.8), 2.2 + (i % 3) * 1.2, z],
        scale: [0.12, 0.7, 1.9],
        color: night ? ['#ff6b6b', '#4dd4ac', '#6fa8ff'][i % 3] : '#e5e1d8',
        emissive: night ? 0.45 : 0.05
      });
    }
    objects.push({ id: `lamp-${seed % 2}`, shape: 'cylinder', position: [3.8, 2.2, 2], scale: [0.16, 4.4, 0.16], color: '#4a505c' });
    objects.push({ id: 'lamp-head', shape: 'sphere', position: [3.8, 4.4, 2], scale: [0.6, 0.35, 0.6], color: '#ffd9a0', emissive: 0.6 });
    return objects;
  })
  .register('office', (_location, _timeOfDay, seed) => [
    { id: 'floor', shape: 'plane', position: [0, 0, 0], scale: [11, 1, 11], color: '#6f6b63' },
    { id: 'back-wall', shape: 'box', position: [0, 2, -4.2], scale: [11, 4, 0.16], color: '#b9c3c6' },
    { id: 'desk', shape: 'box', position: [0, 0.75, 0.2], scale: [3.6, 0.14, 1.5], color: '#7a5c45' },
    { id: 'monitor', shape: 'box', position: [0.2, 1.35, -0.2], scale: [1.3, 0.8, 0.1], color: '#1b1f2b', emissive: 0.14 },
    { id: 'chair', shape: 'box', position: [0, 0.5, 1.5], scale: [0.9, 1, 0.9], color: '#3c4552' },
    { id: `plant-${seed % 2}`, shape: 'cone', position: [-3.4, 0.9, -2.6], scale: [1, 1.8, 1], color: '#4f7a57' }
  ]);
export function layoutFor(location: string): string {
  const text = location.toLowerCase();
  if (text.includes('街') || text.includes('street') || text.includes('road') || text.includes('外')) return 'street';
  if (text.includes('office') || text.includes('办公室') || text.includes('会议')) return 'office';
  return 'interior';
}
export function createSceneAsset(location: string, timeOfDay: string, seed = 1): SceneAsset {
  const layout = sceneLayouts.get(layoutFor(location));
  const base = layoutFor(location) === 'street'
    ? timeOfDay.includes('夜') ? '#1c2540' : '#6c8cb0'
    : timeOfDay.includes('夜') ? '#2f2b3c' : '#8c8272';
  return {
    id: `scene-${stableHash(`${location}|${timeOfDay}|${seed}`).toString(16).slice(0, 8)}`,
    name: location,
    kind: 'scene',
    location,
    timeOfDay,
    palette: paletteFrom(base, 3),
    geometry: layout(location, timeOfDay, seed),
    duration: 0,
    tags: [layoutFor(location), timeOfDay]
  };
}
export class SceneStation {
  constructor(private readonly ctx: StationContext) {}
  list(): readonly SceneAsset[] {
    return this.ctx.project.scenes;
  }
  add(scene: SceneAsset): SceneAsset {
    const index = this.ctx.project.scenes.findIndex((item) => item.id === scene.id);
    if (index >= 0) this.ctx.project.scenes[index] = scene;
    else this.ctx.project.scenes.push(scene);
    emit(this.ctx, 'project:changed', { reason: 'scene:add', project: this.ctx.project });
    return scene;
  }
  create(location: string, timeOfDay = '日'): SceneAsset {
    const scene = createSceneAsset(location, timeOfDay, this.ctx.project.scenes.length + 1);
    this.add(scene);
    log(this.ctx, 'info', `场景台：创建「${location}」(${scene.geometry.length} 个几何体)`);
    return scene;
  }
  attachProp(sceneId: string, position: Vec3Tuple, color: string, shape: 'box' | 'sphere' | 'cylinder' = 'box'): ScenePrimitive {
    const scene = this.ctx.project.scenes.find((item) => item.id === sceneId);
    if (!scene) throw new Error(`[video] 场景不存在: ${sceneId}`);
    const primitive: ScenePrimitive = {
      id: `scene-prop-${scene.geometry.length + 1}`,
      shape,
      position,
      scale: [0.7, 0.7, 0.7],
      color
    };
    scene.geometry.push(primitive);
    emit(this.ctx, 'project:changed', { reason: 'scene:prop', project: this.ctx.project });
    return primitive;
  }
}
