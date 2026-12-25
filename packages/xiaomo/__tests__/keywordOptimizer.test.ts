import { describe, expect, it } from 'vitest';
import { analyzeKeyword, enrichModelPrompt, enrichScenePrompt, normalizeKeyword } from '../src/business/keywordOptimizer';
describe('keyword optimizer', () => {
  it('normalizes full-width characters, whitespace, and punctuation', () => {
    expect(normalizeKeyword('  复古　黄铜  照相机!! ')).toBe('复古 黄铜 照相机');
    expect(normalizeKeyword('Ｃａｂｉｎ．')).toBe('cabin');
    expect(normalizeKeyword('。。。火箭~~~')).toBe('火箭');
    expect(normalizeKeyword('「森林小屋」！')).toBe('森林小屋');
    expect(normalizeKeyword('   ')).toBe('');
  });
  it('categorizes keywords and merges cues for compound subjects', () => {
    const analysis = analyzeKeyword('森林小屋');
    expect(analysis.categories).toContain('architecture');
    expect(analysis.categories).toContain('scene');
    expect(analysis.category).toBe('architecture');
    expect(analysis.sceneCues.length).toBeGreaterThan(0);
    const camera = analyzeKeyword('复古黄铜照相机');
    expect(camera.category).toBe('object');
    const rocket = analyzeKeyword('rocket');
    expect(rocket.category).toBe('vehicle');
  });
  it('falls back to generic cues for unknown subjects', () => {
    const analysis = analyzeKeyword('神秘宝物');
    expect(analysis.category).toBe('generic');
    expect(analysis.sceneCues.length).toBe(1);
    expect(analysis.modelCues.length).toBe(1);
  });
  it('enriches short scene prompts and keeps long ones untouched', () => {
    const short = enrichScenePrompt('森林小屋');
    expect(short.enriched).toBe(true);
    expect(short.prompt).toContain('森林小屋。构建要点：');
    expect(short.prompt).toContain('坡屋顶');
    const long = '一座坐落在雪山脚下的小村庄，教堂尖顶与木质农舍，炊烟袅袅，黄昏光线，人物在雪地中行走';
    const passthrough = enrichScenePrompt(long);
    expect(passthrough.enriched).toBe(false);
    expect(passthrough.prompt).toBe(long.normalize('NFKC'));
  });
  it('enriches model prompts with English asset direction', () => {
    const result = enrichModelPrompt('复古黄铜照相机');
    expect(result.enriched).toBe(true);
    expect(result.prompt).toContain('复古黄铜照相机。Asset direction: ');
    expect(result.prompt).toContain('prop asset');
  });
  it('rejects empty keywords on enrichment', () => {
    expect(() => enrichScenePrompt('   ')).toThrow('关键字不能为空');
    expect(() => enrichModelPrompt('.,。')).toThrow('关键字不能为空');
  });
});
