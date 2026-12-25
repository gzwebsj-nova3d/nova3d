import type { LightingPreset, LightSpec, Shot } from '../model/types';
import { makeLightingRig, presetForTime } from '../model/defaults';
import { makeThreePointRig } from '../operators/lighting';
import { emit, log, type StationContext } from './context';
export const LIGHTING_PRESETS: readonly LightingPreset[] = [
  'three-point', 'daylight', 'night', 'golden-hour', 'studio', 'dramatic'
];
export class LightingStation {
  constructor(private readonly ctx: StationContext) {}
  presets(): readonly LightingPreset[] {
    return LIGHTING_PRESETS;
  }
  apply(shotId: string, preset: LightingPreset): void {
    const shot = this.requireShot(shotId);
    shot.lighting = makeThreePointRig(6, preset);
    emit(this.ctx, 'lighting:updated', { shotId, preset });
  }
  addPractical(shotId: string, light: LightSpec): void {
    const shot = this.requireShot(shotId);
    shot.lighting.practicals.push(light);
    emit(this.ctx, 'lighting:updated', { shotId, preset: shot.lighting.preset });
  }
  autoLight(): number {
    let count = 0;
    for (const shot of this.ctx.project.shots) {
      const scene = this.ctx.project.scenes.find((item) => item.id === shot.sceneId);
      const preset = scene ? presetForTime(scene.timeOfDay) : 'three-point';
      shot.lighting = makeLightingRig(preset);
      count++;
    }
    log(this.ctx, 'info', `灯光台：根据场次时间自动布光 ${count} 盏灯组`);
    return count;
  }
  private requireShot(shotId: string): Shot {
    const shot = this.ctx.project.shots.find((item) => item.id === shotId);
    if (!shot) throw new Error(`[video] 镜头不存在: ${shotId}`);
    return shot;
  }
}
