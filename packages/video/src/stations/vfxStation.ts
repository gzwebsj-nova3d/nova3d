import type { EffectInstance, EffectType } from '../model/types';
import { effectOperators } from '../operators/effects';
import { emit, log, type StationContext } from './context';
export const EFFECT_PRESETS: ReadonlyArray<{
  type: EffectType;
  label: string;
  intensity: number;
  params?: Record<string, number | string>;
}> = [
  { type: 'fadeIn', label: '淡入', intensity: 1 },
  { type: 'fadeOut', label: '淡出', intensity: 1 },
  { type: 'flash', label: '闪白', intensity: 0.7 },
  { type: 'vignette', label: '暗角', intensity: 0.6 },
  { type: 'grain', label: '胶片颗粒', intensity: 0.35 },
  { type: 'colorGrade', label: '胶片调色', intensity: 0.8, params: { temperature: 12, saturation: 1.08, contrast: 1.05 } },
  { type: 'shake', label: '手持震动', intensity: 0.5 },
  { type: 'iris', label: '光圈转场', intensity: 1 },
  { type: 'blur', label: '柔焦', intensity: 0.4 }
];
export class VfxStation {
  constructor(private readonly ctx: StationContext) {}
  presets(): typeof EFFECT_PRESETS {
    return EFFECT_PRESETS;
  }
  operators(): readonly string[] {
    return effectOperators.keys;
  }
  apply(shotId: string, type: EffectType, start: number, duration: number, intensity = 0.7, params?: Record<string, number | string>): EffectInstance {
    if (!effectOperators.has(type)) throw new Error(`[video] 未注册特效算子: ${type}`);
    const shot = this.ctx.project.shots.find((item) => item.id === shotId);
    if (!shot) throw new Error(`[video] 镜头不存在: ${shotId}`);
    const effect: EffectInstance = {
      id: `fx-${shotId}-${shot.effects.length + 1}`,
      type,
      start: Math.max(0, start),
      duration: Math.max(1, duration),
      intensity,
      params
    };
    shot.effects.push(effect);
    emit(this.ctx, 'effect:applied', { shotId, effect });
    return effect;
  }
  remove(shotId: string, effectId: string): boolean {
    const shot = this.ctx.project.shots.find((item) => item.id === shotId);
    if (!shot) return false;
    const length = shot.effects.length;
    shot.effects = shot.effects.filter((item) => item.id !== effectId);
    return shot.effects.length !== length;
  }
  autoGrade(): number {
    let count = 0;
    for (const shot of this.ctx.project.shots) {
      if (shot.effects.some((effect) => effect.type === 'colorGrade')) continue;
      shot.effects.push({
        id: `fx-grade-${shot.id}`,
        type: 'colorGrade',
        start: 0,
        duration: shot.duration,
        intensity: 0.7,
        params: { temperature: 6, saturation: 1.05, contrast: 1.05 }
      });
      count++;
    }
    log(this.ctx, 'info', `特效台：为 ${count} 个镜头套用统一调色`);
    return count;
  }
}
