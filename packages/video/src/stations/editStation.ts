import type { Clip, Frame, TrackKind, Transition, TransitionType } from '../model/types';
import {
  addAuxClip, buildTimelineFromShots, moveClip, recalculateDuration,
  rippleDelete, setTransition, splitClip, toggleClip, trimClip, validateTimeline
} from '../operators/timeline';
import { emit, type StationContext } from './context';
export class EditStation {
  constructor(private readonly ctx: StationContext) {}
  rebuild(): void {
    this.ctx.project.timeline = buildTimelineFromShots(this.ctx.project.shots, this.ctx.project.fps);
    emit(this.ctx, 'project:changed', { reason: 'edit:rebuild', project: this.ctx.project });
  }
  clip(clipId: string): { clip: Clip; trackId: string } | undefined {
    for (const track of this.ctx.project.timeline.tracks) {
      const clip = track.clips.find((item) => item.id === clipId);
      if (clip) return { clip, trackId: track.id };
    }
    return undefined;
  }
  split(clipId: string, at: Frame): void {
    const found = this.clip(clipId);
    if (!found) return;
    this.ctx.project.timeline = splitClip(this.ctx.project.timeline, found.trackId, clipId, at);
    emit(this.ctx, 'edit:changed', { clip: found.clip, reason: 'split' });
  }
  trim(clipId: string, deltaStart: Frame, deltaEnd: Frame): void {
    const found = this.clip(clipId);
    if (!found) return;
    this.ctx.project.timeline = trimClip(this.ctx.project.timeline, found.trackId, clipId, deltaStart, deltaEnd);
    this.ctx.project.timeline = recalculateDuration(this.ctx.project.timeline);
    emit(this.ctx, 'edit:changed', { clip: found.clip, reason: 'trim' });
  }
  move(clipId: string, start: Frame): void {
    const found = this.clip(clipId);
    if (!found) return;
    this.ctx.project.timeline = moveClip(this.ctx.project.timeline, found.trackId, clipId, start);
    this.ctx.project.timeline = recalculateDuration(this.ctx.project.timeline);
    emit(this.ctx, 'edit:changed', { clip: found.clip, reason: 'move' });
  }
  delete(clipId: string, ripple = true): void {
    const found = this.clip(clipId);
    if (!found) return;
    this.ctx.project.timeline = ripple
      ? rippleDelete(this.ctx.project.timeline, found.trackId, clipId)
      : {
          ...this.ctx.project.timeline,
          tracks: this.ctx.project.timeline.tracks.map((track) => track.id === found.trackId
            ? { ...track, clips: track.clips.filter((clip) => clip.id !== clipId) }
            : track)
        };
    emit(this.ctx, 'edit:changed', { clip: found.clip, reason: 'delete' });
  }
  toggle(clipId: string): void {
    const found = this.clip(clipId);
    if (!found) return;
    this.ctx.project.timeline = toggleClip(this.ctx.project.timeline, found.trackId, clipId);
    emit(this.ctx, 'edit:changed', { clip: found.clip, reason: 'toggle' });
  }
  transition(clipId: string, position: 'in' | 'out', type: TransitionType, duration: Frame): void {
    const found = this.clip(clipId);
    if (!found) return;
    const transition: Transition = { id: `trans-${clipId}-${position}`, type, duration: Math.max(0, duration) };
    this.ctx.project.timeline = setTransition(this.ctx.project.timeline, found.trackId, clipId, position, transition);
    emit(this.ctx, 'edit:changed', { clip: found.clip, reason: 'transition' });
  }
  addTitle(text: string, start: Frame, duration: Frame): Clip {
    const clip: Clip = {
      id: `title-${this.ctx.project.timeline.tracks.length}-${start}`,
      shotId: '',
      track: 'title',
      start,
      duration,
      sourceIn: 0,
      enabled: true,
      effectIds: [],
      label: text
    };
    this.ctx.project.timeline = addAuxClip(this.ctx.project.timeline, 'title' as Exclude<TrackKind, 'video'>, clip);
    return clip;
  }
  validate(): string[] {
    return validateTimeline(this.ctx.project.timeline, this.ctx.project.shots);
  }
  get duration(): Frame {
    return this.ctx.project.timeline.duration;
  }
}
