import type { VideoEventBus, VideoEvents } from '../control/events';
import type { VideoProject } from '../model/types';
export interface StationContext {
  readonly bus: VideoEventBus;
  get project(): VideoProject;
}
export function emit<K extends keyof VideoEvents>(
  ctx: StationContext,
  type: K,
  payload: VideoEvents[K]
): void {
  ctx.bus.emit(type, payload);
}
export function log(ctx: StationContext, level: 'info' | 'warn' | 'error', message: string): void {
  emit(ctx, 'log', { level, message });
}
