import type { LightSpec, LightingPreset, LightingRig } from '../model/types';
import { hash01 } from './time';
export interface ResolvedLight {
  id: string;
  type: LightSpec['type'];
  color: string;
  intensity: number;
  position: [number, number, number];
}
export interface ResolvedLighting {
  ambient: number;
  ambientColor: string;
  lights: ResolvedLight[];
}
export type LightingSolver = (rig: LightingRig, frame: number, fps: number) => ResolvedLighting;
const basePositions: Record<LightingPreset, [number, number, number]> = {
  'three-point': [4, 7, 5],
  daylight: [7, 11, 2],
  night: [-3, 6, 4],
  'golden-hour': [8, 3.2, 5],
  studio: [1.5, 6.5, 6],
  dramatic: [5.5, 4, 3]
};
export const lightingSolver: LightingSolver = (rig, frame) => {
  const lights: ResolvedLight[] = [];
  const push = (spec: LightSpec | undefined, multiplier = 1): void => {
    if (!spec) return;
    const flicker = rig.flicker > 0
      ? 1 + (hash01(frame * 13 + spec.id.length) - 0.5) * rig.flicker * 2
      : 1;
    lights.push({
      id: spec.id,
      type: spec.type,
      color: spec.color,
      intensity: Math.max(0, spec.intensity * multiplier * flicker),
      position: [...spec.position]
    });
  };
  push(rig.key);
  push(rig.fill, 0.7);
  push(rig.rim, 0.9);
  for (const practical of rig.practicals) push(practical);
  if (lights.length === 0) {
    lights.push({ id: 'ambient-key', type: 'key', color: '#ffffff', intensity: 1, position: basePositions[rig.preset] });
  }
  return { ambient: rig.ambient, ambientColor: rig.ambientColor, lights };
};
export function makeThreePointRig(width: number, preset: LightingPreset = 'three-point'): LightingRig {
  const distance = Math.max(3, width * 0.6);
  const key = basePositions[preset];
  return {
    preset,
    ambient: preset === 'night' ? 0.16 : preset === 'daylight' ? 0.55 : 0.34,
    ambientColor: preset === 'night' ? '#6b7fb0' : preset === 'golden-hour' ? '#ffd7a3' : '#dbe6ff',
    key: {
      id: 'key', type: 'key', color: preset === 'golden-hour' ? '#ffca7a' : '#fff1d6',
      intensity: 1.05, position: [key[0] * distance / 5, key[1] * distance / 5, key[2] * distance / 5]
    },
    fill: { id: 'fill', type: 'fill', color: '#c4d8ff', intensity: 0.42, position: [-distance, distance * 0.45, distance * 0.7] },
    rim: { id: 'rim', type: 'rim', color: preset === 'night' ? '#79b7ff' : '#ffb47d', intensity: 0.65, position: [0, distance * 0.7, -distance] },
    practicals: [],
    flicker: preset === 'night' || preset === 'dramatic' ? 0.08 : 0
  };
}
