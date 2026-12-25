import { describe, expect, it } from 'vitest';
import {
  MemoryStorage, VideoEngine, createEmptyProject, EFFECT_PRESETS, LIGHTING_PRESETS
} from '@nova3d/video';
const SCRIPT = `# 片场测试
EXT. 街道 - 夜
甲：今晚开始。
乙：明白。
INT. 房间 - 日
甲：证据在这里。`;
describe('视频引擎端到端', () => {
  it('从脚本到成片可完整跑通', async () => {
    const storage = new MemoryStorage();
    const engine = new VideoEngine({ storage, seed: 99 });
    const events: string[] = [];
    engine.on('script:parsed', () => events.push('script'));
    engine.on('render:done', () => events.push('render'));
    engine.on('export:done', () => events.push('export'));
    const result = await engine.produce({
      script: SCRIPT,
      title: '测试片',
      fps: 12,
      width: 96,
      height: 54,
      frames: 6,
      container: 'avi',
      outputDir: 'test/video',
      writeFrames: true
    });
    expect(events).toContain('script');
    expect(events).toContain('render');
    expect(events).toContain('export');
    expect(result.project.title).toBe('测试片');
    expect(result.project.shots.length).toBeGreaterThan(2);
    expect(result.cues.length).toBeGreaterThan(0);
    expect(result.plan).toContain('预算');
    expect(result.exportReport.frameCount).toBe(6);
    expect(result.exportReport.videoPath).toBeTruthy();
    const avi = storage.bytes(result.exportReport.videoPath!);
    expect(avi).toBeDefined();
    expect(String.fromCharCode(...avi!.subarray(0, 4))).toBe('RIFF');
    expect(storage.text(result.exportReport.manifestPath)).toContain('测试片');
    expect(storage.text(result.exportReport.playerPath)).toContain('<canvas');
    expect(storage.files.size).toBeGreaterThan(8);
  });
  it('可以只输出帧序列与 ffmpeg 计划', async () => {
    const storage = new MemoryStorage();
    const engine = VideoEngine.fromScript(SCRIPT, { storage });
    const report = await engine.export.export(
      engine.project,
      { ...engine.settings(), width: 64, height: 36, endFrame: 2, writeFrames: true },
      storage,
      'ffmpeg'
    );
    expect(report.videoPath).toBeUndefined();
    expect(report.ffmpegCommand).toContain('libx264');
    expect(storage.text('output/video/ffmpeg.txt')).toContain('ffmpeg');
  });
  it('制片台预算可复算，特效与灯光预设齐备', () => {
    const engine = new VideoEngine({ storage: new MemoryStorage() });
    engine.script.stage(SCRIPT);
    engine.producer.buildPlan();
    const expected = engine.project.production.budget.reduce((sum, line) => sum + line.amount, 0)
      * (1 + engine.project.production.contingency);
    expect(engine.producer.total()).toBeCloseTo(expected, 5);
    expect(engine.producer.report()).toContain('拍摄日');
    expect(EFFECT_PRESETS.length).toBeGreaterThan(8);
    expect(LIGHTING_PRESETS).toContain('golden-hour');
  });
  it('走位台全量编排所有镜头的演员动线', () => {
    const engine = VideoEngine.fromScript(SCRIPT, { storage: new MemoryStorage() });
    const count = engine.blocking.autoBlock();
    expect(count).toBeGreaterThan(0);
    for (const shot of engine.project.shots) {
      expect(shot.actors.length).toBeGreaterThan(0);
      for (const placement of shot.actors) {
        expect(placement.blocking.length).toBeGreaterThanOrEqual(2);
        expect(placement.blocking[0].frame).toBeLessThanOrEqual(placement.blocking[1].frame);
      }
    }
    expect(engine.blocking.autoBlock()).toBe(count);
  });
  it('空项目也能安全渲染黑场', () => {
    const engine = new VideoEngine({ project: createEmptyProject({ title: '空片' }), storage: new MemoryStorage() });
    const result = engine.render.frame(engine.project, 1, engine.settings());
    expect(result.warnings).toContain('项目中没有镜头，输出黑场');
    expect(result.image.data.length).toBeGreaterThan(0);
  });
});
