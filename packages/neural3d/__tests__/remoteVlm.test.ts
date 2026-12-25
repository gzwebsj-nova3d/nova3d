import { describe, it, expect, vi, afterEach } from 'vitest';
import { parseShapeSpecJson, remoteSpecFromPng, NOVA3D_VLM_PROMPT } from '../src/remoteVlm';
import { SHAPE_TYPES } from '../src/models/shapeSpec';
const GOOD = JSON.stringify({
  parts: [
    { type: 'box', position: [0.5, -0.2, 0], scale: [0.8, 0.6, 0.8], color: [0.8, 0.3, 0.2] },
    { type: 'cylinder', position: [-0.9, 0.1, 0.2], scale: [0.4, 1.1, 0.4], color: [0.2, 0.5, 0.9] },
  ],
});
afterEach(() => vi.unstubAllGlobals());
describe('parseShapeSpecJson', () => {
  it('解析干净 JSON', () => {
    const spec = parseShapeSpecJson(GOOD);
    expect(spec.parts).toHaveLength(2);
    expect(spec.parts[0]).toMatchObject({ type: 'box', position: [0.5, -0.2, 0], color: [0.8, 0.3, 0.2], presence: 1 });
    expect(spec.source).toBe('image');
  });
  it('容忍 ```json 围栏与闲话', () => {
    const spec = parseShapeSpecJson(`好的，以下是结果：\n\`\`\`json\n${GOOD}\n\`\`\`\n希望有帮助`);
    expect(spec.parts).toHaveLength(2);
  });
  it('未知类型回退 sphere，parts 超 3 截断', () => {
    const four = JSON.stringify({
      parts: [
        { type: 'box', position: [0, 0, 0], scale: [0.5, 0.5, 0.5], color: [0.5, 0.5, 0.5] },
        { type: 'ufo', position: [0, 0, 0], scale: [0.5, 0.5, 0.5], color: [0.5, 0.5, 0.5] },
        { type: 'cone', position: [0, 0, 0], scale: [0.5, 0.5, 0.5], color: [0.5, 0.5, 0.5] },
        { type: 'box', position: [0, 0, 0], scale: [0.5, 0.5, 0.5], color: [0.5, 0.5, 0.5] },
      ],
    });
    const spec = parseShapeSpecJson(four);
    expect(spec.parts).toHaveLength(3);
    expect(SHAPE_TYPES).toContain(spec.parts[1].type);
    expect(spec.parts[1].type).toBe('sphere');
  });
  it('越界数值钳制到解码域，缺失字段给默认', () => {
    const bad = JSON.stringify({ parts: [{ type: 'ball', position: [9, 0, 0], scale: [0.02, -1, 5] }] });
    const spec = parseShapeSpecJson(bad);
    expect(spec.parts[0].position[0]).toBe(2);
    expect(spec.parts[0].scale[0]).toBe(0.12);
    expect(spec.parts[0].scale[2]).toBe(3);
    expect(spec.parts[0].color).toEqual([0.6, 0.6, 0.6]);
  });
  it('无 JSON 或空 parts 抛错', () => {
    expect(() => parseShapeSpecJson('完全没答案')).toThrow();
    expect(() => parseShapeSpecJson('{"parts":[]}')).toThrow();
  });
});
describe('remoteSpecFromPng', () => {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  it('走 OpenAI 兼容返回并解析 spec', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: GOOD } }] }),
    })) as unknown as typeof fetch;
    vi.stubGlobal('fetch', fetchMock);
    const spec = await remoteSpecFromPng(png, { url: 'http://x/v1/chat/completions', model: 'm', timeoutMs: 1000 });
    expect(spec.parts).toHaveLength(2);
    const call = (fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(call[0]).toBe('http://x/v1/chat/completions');
    const body = JSON.parse(String(call[1].body)) as { messages: Array<{ content: Array<Record<string, unknown>> }> };
    expect(body.messages[0].content.some((c) => c.type === 'image_url')).toBe(true);
    expect(body.messages[0].content.some((c) => c.type === 'text' && c.text === NOVA3D_VLM_PROMPT)).toBe(true);
  });
  it('HTTP 失败抛错（由引擎回退本地）', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503 })) as unknown as typeof fetch);
    await expect(remoteSpecFromPng(png, { url: 'http://x', model: 'm', timeoutMs: 1000 }))
      .rejects.toThrow('VLM HTTP 503');
  });
  it('返回缺 JSON 时抛错', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '抱歉我不知道' } }] }),
    })) as unknown as typeof fetch);
    await expect(remoteSpecFromPng(png, { url: 'http://x', model: 'm' })).rejects.toThrow();
  });
});
