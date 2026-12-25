import { describe, expect, it } from 'vitest';
import {
  buildTimelineFromShots, locateFrame, recalculateDuration, rippleDelete,
  setTransition, splitClip, trimClip, validateTimeline, VideoEngine, MemoryStorage
} from '@nova3d/video';
function fixture() {
  const engine = new VideoEngine({ storage: new MemoryStorage() });
  engine.script.stage('INT. 房间 - 日\n甲：开始。\n乙：继续。');
  engine.director.autoDirect();
  return engine;
}
describe('剪辑台时间线算子', () => {
  it('按镜头顺序建立轨道', () => {
    const engine = fixture();
    expect(engine.project.timeline.tracks[0].clips).toHaveLength(engine.project.shots.length);
    expect(engine.project.timeline.duration).toBeGreaterThan(0);
    expect(validateTimeline(engine.project.timeline, engine.project.shots)).toEqual([]);
  });
  it('切分片段保持总时长', () => {
    const timeline = buildTimelineFromShots(fixture().project.shots, 24);
    const clip = timeline.tracks[0].clips[0];
    const next = splitClip(timeline, 'track-video', clip.id, clip.start + 3);
    expect(next.tracks[0].clips).toHaveLength(timeline.tracks[0].clips.length + 1);
    expect(recalculateDuration(next).duration).toBe(timeline.duration);
  });
  it('裁剪、移动与波纹删除', () => {
    let timeline = buildTimelineFromShots(fixture().project.shots, 24);
    const first = timeline.tracks[0].clips[0];
    timeline = trimClip(timeline, 'track-video', first.id, 0, 4);
    expect(timeline.tracks[0].clips[0].duration).toBe(first.duration + 4);
    timeline = rippleDelete(timeline, 'track-video', first.id);
    expect(timeline.tracks[0].clips[0].id).not.toBe(first.id);
    expect(timeline.tracks[0].clips[0].start).toBe(0);
  });
  it('转场时长不能超过片段', () => {
    const timeline = buildTimelineFromShots(fixture().project.shots, 24);
    const clip = timeline.tracks[0].clips[0];
    const bad = setTransition(timeline, 'track-video', clip.id, 'out', {
      id: 't', type: 'dissolve', duration: clip.duration
    });
    expect(validateTimeline(bad, fixture().project.shots).some((w) => w.includes('转场总时长'))).toBe(true);
  });
  it('全局帧定位到片段与镜头内帧', () => {
    const engine = fixture();
    const clip = engine.project.timeline.tracks[0].clips[0];
    expect(locateFrame(engine.project.timeline, clip.start + 2)).toMatchObject({
      clip: { id: clip.id }, localFrame: 2
    });
    expect(locateFrame(engine.project.timeline, 100000)).toBeUndefined();
  });
});
