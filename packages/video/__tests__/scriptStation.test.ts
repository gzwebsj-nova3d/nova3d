import { describe, expect, it } from 'vitest';
import { parseScreenplay, generateShots, VideoEngine, MemoryStorage } from '@nova3d/video';
const SCRIPT = `# 测试片
INT. 办公室 - 日
林把文件放在桌上。
林：我们开始吧。
周：好的。
EXT. 旧城区街道 - 夜
雨停了。
林：走吧。`;
describe('脚本台', () => {
  it('解析场次、对白与时长', () => {
    const script = parseScreenplay(SCRIPT, { fps: 10, title: '测试片' });
    expect(script.title).toBe('测试片');
    expect(script.logline).toBe('测试片');
    expect(script.scenes).toHaveLength(2);
    expect(script.scenes[0].location).toBe('办公室');
    expect(script.scenes[0].timeOfDay).toBe('日');
    expect(script.scenes[1].timeOfDay).toBe('夜');
    const dialogue = script.scenes[0].lines.filter((line) => line.kind === 'dialogue');
    expect(dialogue).toHaveLength(2);
    expect(dialogue[0].actorId).toBe('林');
    expect(dialogue[0].duration).toBeGreaterThan(0);
  });
  it('从场次生成确定性的分镜', () => {
    const script = parseScreenplay(SCRIPT, { fps: 10 });
    const first = generateShots(script, 10);
    const second = generateShots(script, 10);
    expect(first.length).toBeGreaterThanOrEqual(6);
    expect(first.map((shot) => shot.camera.position)).toEqual(second.map((shot) => shot.camera.position));
    expect(first[0].size).toBe('establishing');
    expect(first[0].effects.some((effect) => effect.type === 'fadeIn')).toBe(true);
    expect(first[first.length - 1].effects.some((effect) => effect.type === 'fadeOut')).toBe(true);
    expect(new Set(first.map((shot) => `${shot.camera.position.join(',')}|${shot.lighting.preset}`)).size).toBeGreaterThan(1);
  });
  it('脚本一键落项目：场景、演员、道具齐备', () => {
    const engine = new VideoEngine({ storage: new MemoryStorage() });
    engine.script.stage(SCRIPT);
    expect(engine.project.scenes.length).toBe(2);
    expect(engine.project.actors.map((actor) => actor.name)).toContain('林');
    expect(engine.project.props.length).toBe(3);
    const shot = engine.project.shots.find((item) => item.actors.length > 1);
    expect(shot).toBeDefined();
    for (const placement of shot!.actors) {
      expect(engine.project.actors.some((actor) => actor.id === placement.actorId)).toBe(true);
    }
  });
});
