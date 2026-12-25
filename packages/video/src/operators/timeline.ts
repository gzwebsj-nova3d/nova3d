import type { Clip, Frame, Shot, Timeline, Track, TrackKind, Transition } from '../model/types';
import { clamp } from './time';
export function buildTimelineFromShots(shots: readonly Shot[], fps: number, withAuxTracks = true): Timeline {
  const tracks: Track[] = [{
    id: 'track-video',
    kind: 'video',
    clips: [],
    locked: false,
    muted: false
  }];
  let cursor = 0;
  for (const shot of shots) {
    const clip: Clip = {
      id: `clip-${shot.id}`,
      shotId: shot.id,
      track: 'video',
      start: cursor,
      duration: Math.max(1, shot.duration),
      sourceIn: 0,
      transitionIn: undefined,
      transitionOut: { ...shot.transitionOut },
      enabled: true,
      effectIds: shot.effects.map((effect) => effect.id)
    };
    tracks[0].clips.push(clip);
    cursor += clip.duration;
  }
  if (withAuxTracks) {
    tracks.push({ id: 'track-vfx', kind: 'vfx', clips: [], locked: false, muted: false });
    tracks.push({ id: 'track-title', kind: 'title', clips: [], locked: false, muted: false });
    tracks.push({ id: 'track-audio', kind: 'audio', clips: [], locked: false, muted: false });
  }
  return { fps, duration: cursor, tracks };
}
function replaceClip(timeline: Timeline, trackId: string, clipId: string, update: (clip: Clip) => Clip): Timeline {
  return {
    ...timeline,
    tracks: timeline.tracks.map((track) => track.id !== trackId ? track : {
      ...track,
      clips: track.clips.map((clip) => clip.id === clipId ? update(clip) : clip)
    })
  };
}
export function splitClip(timeline: Timeline, trackId: string, clipId: string, at: Frame): Timeline {
  const track = timeline.tracks.find((item) => item.id === trackId);
  const clip = track?.clips.find((item) => item.id === clipId);
  if (!track || !clip) return timeline;
  const local = at - clip.start;
  if (local <= 0 || local >= clip.duration) return timeline;
  const right: Clip = {
    ...clip,
    id: `${clip.id}-b${track.clips.length}`,
    start: at,
    duration: clip.duration - local,
    sourceIn: clip.sourceIn + local,
    transitionIn: undefined
  };
  const next: Timeline = replaceClip(timeline, trackId, clipId, (item) => ({
    ...item,
    duration: local,
    transitionOut: undefined
  }));
  return {
    ...next,
    tracks: next.tracks.map((item) => item.id !== trackId ? item : {
      ...item,
      clips: [...item.clips, right].sort((a, b) => a.start - b.start)
    })
  };
}
export function trimClip(timeline: Timeline, trackId: string, clipId: string, deltaStart: Frame, deltaEnd: Frame): Timeline {
  return replaceClip(timeline, trackId, clipId, (clip) => {
    const duration = Math.max(1, clip.duration + deltaEnd - deltaStart);
    return {
      ...clip,
      start: Math.max(0, clip.start + deltaStart),
      sourceIn: Math.max(0, clip.sourceIn + deltaStart),
      duration
    };
  });
}
export function moveClip(timeline: Timeline, trackId: string, clipId: string, start: Frame): Timeline {
  const next = replaceClip(timeline, trackId, clipId, (clip) => ({ ...clip, start: Math.max(0, Math.round(start)) }));
  return {
    ...next,
    tracks: next.tracks.map((track) => track.id !== trackId ? track : {
      ...track,
      clips: [...track.clips].sort((a, b) => a.start - b.start)
    })
  };
}
export function rippleDelete(timeline: Timeline, trackId: string, clipId: string): Timeline {
  const track = timeline.tracks.find((item) => item.id === trackId);
  const clip = track?.clips.find((item) => item.id === clipId);
  if (!track || !clip) return timeline;
  const gap = clip.duration;
  const next: Timeline = {
    ...timeline,
    tracks: timeline.tracks.map((item) => item.id !== trackId ? item : {
      ...item,
      clips: item.clips
        .filter((entry) => entry.id !== clipId)
        .map((entry) => entry.start > clip.start ? { ...entry, start: Math.max(0, entry.start - gap) } : entry)
    })
  };
  return recalculateDuration(next);
}
export function setTransition(timeline: Timeline, trackId: string, clipId: string, position: 'in' | 'out', transition: Transition | undefined): Timeline {
  return replaceClip(timeline, trackId, clipId, (clip) => position === 'in'
    ? { ...clip, transitionIn: transition }
    : { ...clip, transitionOut: transition });
}
export function toggleClip(timeline: Timeline, trackId: string, clipId: string): Timeline {
  return replaceClip(timeline, trackId, clipId, (clip) => ({ ...clip, enabled: !clip.enabled }));
}
export function addAuxClip(timeline: Timeline, kind: Exclude<TrackKind, 'video'>, clip: Clip): Timeline {
  const trackId = `track-${kind}`;
  const tracks = timeline.tracks.map((track) => track.id === trackId
    ? { ...track, clips: [...track.clips, { ...clip, track: kind }].sort((a, b) => a.start - b.start) }
    : track);
  if (!tracks.some((track) => track.id === trackId)) {
    tracks.push({ id: trackId, kind, clips: [{ ...clip, track: kind }], locked: false, muted: false });
  }
  return recalculateDuration({ ...timeline, tracks });
}
export function recalculateDuration(timeline: Timeline): Timeline {
  let end = 0;
  for (const track of timeline.tracks) {
    for (const clip of track.clips) end = Math.max(end, clip.start + clip.duration);
  }
  return { ...timeline, duration: end };
}
export function validateTimeline(timeline: Timeline, shots: readonly Shot[]): string[] {
  const warnings: string[] = [];
  if (timeline.fps <= 0) warnings.push('时间线 fps 必须为正数');
  const shotIds = new Set(shots.map((shot) => shot.id));
  for (const track of timeline.tracks) {
    let cursor = -1;
    for (const clip of track.clips) {
      if (!shotIds.has(clip.shotId)) warnings.push(`片段 ${clip.id} 引用了不存在的镜头 ${clip.shotId}`);
      if (clip.duration <= 0) warnings.push(`片段 ${clip.id} 时长必须为正`);
      if (clip.start < cursor) warnings.push(`轨道 ${track.id} 的片段 ${clip.id} 与前一片段重叠`);
      cursor = clip.start + clip.duration;
      const inFrames = clip.transitionIn?.duration ?? 0;
      const outFrames = clip.transitionOut?.duration ?? 0;
      if (inFrames + outFrames >= clip.duration) {
        warnings.push(`片段 ${clip.id} 的转场总时长超过片段本身`);
      }
    }
  }
  const declared = timeline.duration;
  const actual = recalculateDuration(timeline).duration;
  if (Math.abs(declared - actual) > 0) warnings.push(`时间线声明时长 ${declared} 与实际 ${actual} 不一致`);
  return warnings;
}
export function locateFrame(timeline: Timeline, frame: number): { clip: Clip; localFrame: number } | undefined {
  const track = timeline.tracks.find((item) => item.kind === 'video');
  if (!track) return undefined;
  const clip = track.clips.find((item) => item.enabled && frame >= item.start && frame < item.start + item.duration);
  if (!clip) return undefined;
  return { clip, localFrame: clamp(frame - clip.start + clip.sourceIn, 0, clip.duration - 1) };
}
