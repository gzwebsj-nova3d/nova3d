import { EventBus } from '@nova3d/core';
import type { Clip, EffectInstance, Frame, Shot, VideoProject } from '../model/types';
export interface VideoEvents {
  'project:loaded': VideoProject;
  'project:changed': { reason: string; project: VideoProject };
  'script:parsed': { scenes: number; lines: number };
  'shot:created': { shot: Shot; index: number };
  'shot:updated': { shotId: string; reason: string };
  'director:cue': { shotId: string; action: string; frame: Frame };
  'actor:cast': { actorId: string; name: string };
  'prop:added': { propId: string; name: string };
  'blocking:updated': { shotId: string; actorId: string; keys: number };
  'camera:updated': { shotId: string; motion: string };
  'lighting:updated': { shotId: string; preset: string };
  'effect:applied': { shotId: string; effect: EffectInstance };
  'edit:changed': { clip: Clip; reason: string };
  'render:progress': { done: number; total: number };
  'render:done': { frames: number; elapsedMs: number };
  'export:done': { container: string; bytes: number };
  'producer:plan': { budget: number; days: number };
  'log': { level: 'info' | 'warn' | 'error'; message: string };
}
export type VideoEventBus = EventBus<VideoEvents>;
export function createVideoEventBus(): VideoEventBus {
  return new EventBus<VideoEvents>();
}
