import { afterEach, describe, expect, it, vi } from 'vitest';
import { QwenSceneClient } from '../src/clients/qwenScene';
import { parseGeneratedScene } from '../src/data/sceneSchema';
const sceneJson = {
  title: '森林小屋',
  background: '#2E4A3F',
  fog: '#1A2F23',
  cameraDistance: 8,
  ambient: 0.4,
  objects: [{
    geometry: 'box',
    position: [0, 1, 0],
    scale: [1.4, 1, 1.6],
    rotation: [0, 45, 0],
    color: '#8B4513',
    metallic: 0.1,
    roughness: 0.9,
    emissive: '#000000',
    animation: 'static'
  }]
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
describe('Qwen scene protocol', () => {
  it('parses a valid generated scene', () => {
    const scene = parseGeneratedScene(JSON.stringify(sceneJson));
    expect(scene.title).toBe('森林小屋');
    expect(scene.objects[0].geometry).toBe('box');
    expect(scene.objects[0].color).toBe('#8B4513');
  });
  it('accepts roof primitives used by semantic templates', () => {
    const scene = parseGeneratedScene(JSON.stringify({
      ...sceneJson,
      objects: [
        { ...sceneJson.objects[0], geometry: 'wedge' },
        { ...sceneJson.objects[0], geometry: 'pyramid' }
      ]
    }));
    expect(scene.objects.map((item) => item.geometry)).toEqual(['wedge', 'pyramid']);
  });
  it('accepts low-poly and rounded primitives used by semantic templates', () => {
    const scene = parseGeneratedScene(JSON.stringify({
      ...sceneJson,
      objects: [
        { ...sceneJson.objects[0], geometry: 'icosphere' },
        { ...sceneJson.objects[0], geometry: 'capsule' },
        { ...sceneJson.objects[0], geometry: 'ribbon' }
      ]
    }));
    expect(scene.objects.map((item) => item.geometry)).toEqual(['icosphere', 'capsule', 'ribbon']);
  });
  it('extracts JSON from markdown and clamps unsafe values', () => {
    const scene = parseGeneratedScene(`\`\`\`json\n${JSON.stringify({
      ...sceneJson,
      cameraDistance: 100,
      ambient: -2,
      objects: [{
        ...sceneJson.objects[0],
        position: [99, -4, -99],
        scale: [99, 0, 0.5],
        rotation: [720, -450, 0],
        metallic: 4,
        roughness: -1
      }]
    })}\n\`\`\``);
    expect(scene.cameraDistance).toBe(18);
    expect(scene.ambient).toBe(0.05);
    expect(scene.objects[0].position).toEqual([5, 0, -5]);
    expect(scene.objects[0].scale).toEqual([2.5, 0.12, 0.5]);
    expect(scene.objects[0].metallic).toBe(1);
    expect(scene.objects[0].roughness).toBe(0);
  });
  it('rejects unsupported geometry and malformed colors', () => {
    expect(() => parseGeneratedScene(JSON.stringify({
      ...sceneJson,
      objects: [{ ...sceneJson.objects[0], geometry: 'dragon' }]
    }))).toThrow('geometry');
    expect(() => parseGeneratedScene(JSON.stringify({
      ...sceneJson,
      background: 'green'
    }))).toThrow('background');
  });
  it('uses the function-call entry with grammar-constrained arguments', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.chat_template_kwargs).toEqual({ enable_thinking: false });
      expect(body.tool_choice).toBe('required');
      expect(body.response_format).toBeUndefined();
      expect(body.max_tokens).toBe(3072);
      const tool = body.tools?.[0];
      expect(tool?.type).toBe('function');
      expect(tool?.function?.name).toBe('build_scene');
      expect(tool?.function?.parameters.properties.objects.items.properties.geometry.enum).toContain('wedge');
      return new Response(JSON.stringify({
        model: 'qwen3.5-4b',
        choices: [{
          finish_reason: 'tool_calls',
          message: {
            role: 'assistant',
            content: '',
            tool_calls: [{
              type: 'function',
              function: { name: 'build_scene', arguments: JSON.stringify(sceneJson) }
            }]
          }
        }]
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await new QwenSceneClient({ baseUrl: 'http://localhost:8080/v1' }).generate('unknown subject');
    expect(result.scene.objects).toHaveLength(1);
    expect(result.finishReason).toBe('tool_calls');
    expect(result.entry).toBe('function_call');
    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it('falls back to message content when no tool call is returned', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.tools).toBeDefined();
      return new Response(JSON.stringify({
        model: 'qwen3.5-4b',
        choices: [{
          finish_reason: 'stop',
          message: { role: 'assistant', content: JSON.stringify(sceneJson) }
        }]
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await new QwenSceneClient({ baseUrl: 'http://localhost:8080/v1' }).generate('unknown subject');
    expect(result.entry).toBe('json_mode');
    expect(result.finishReason).toBe('stop');
    expect(result.scene.objects).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it('retries with legacy json_object when the server rejects tools', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      if (body.tools) {
        return new Response(JSON.stringify({ error: 'tools not supported' }), { status: 400 });
      }
      expect(body.response_format).toEqual({ type: 'json_object' });
      expect(body.tools).toBeUndefined();
      return new Response(JSON.stringify({
        model: 'qwen3.5-4b',
        choices: [{
          finish_reason: 'stop',
          message: { role: 'assistant', content: JSON.stringify(sceneJson) }
        }]
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await new QwenSceneClient({ baseUrl: 'http://localhost:8080/v1' }).generate('unknown subject');
    expect(result.entry).toBe('json_mode');
    expect(result.scene.objects).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it('retries without chat_template_kwargs when a third-party gateway rejects the field', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      if (body.tools) {
        return new Response(JSON.stringify({ error: 'bad tools' }), { status: 400 });
      }
      if (body.chat_template_kwargs) {
        return new Response(JSON.stringify({ error: 'unknown field chat_template_kwargs' }), { status: 400 });
      }
      expect(body.response_format).toEqual({ type: 'json_object' });
      expect(body.tools).toBeUndefined();
      expect(body.chat_template_kwargs).toBeUndefined();
      return new Response(JSON.stringify({
        model: 'deepseek-v4.1-flash-1017',
        choices: [{
          finish_reason: 'stop',
          message: { role: 'assistant', content: JSON.stringify(sceneJson) }
        }]
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await new QwenSceneClient({ baseUrl: 'https://tokease.example/v1' }).generate('remote subject');
    expect(result.entry).toBe('json_mode');
    expect(result.scene.objects).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
  it('supports configuring the output token limit', async () => {
    vi.stubEnv('NOVA_QWEN_MAX_TOKENS', '4096');
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.max_tokens).toBe(4096);
      return new Response(JSON.stringify({
        choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(sceneJson) } }]
      }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    await new QwenSceneClient({ baseUrl: 'http://localhost:8080/v1' }).generate('unknown subject');
    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it('supports a remote OpenAI-compatible endpoint with a server-side API key', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(url).toBe('https://llm.example.test/v1/chat/completions');
      expect(body.model).toBe('remote-scene-model');
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer test-key');
      return new Response(JSON.stringify({
        model: 'remote-scene-model',
        choices: [{
          finish_reason: 'stop',
          message: { role: 'assistant', content: JSON.stringify(sceneJson) }
        }]
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await new QwenSceneClient({
      baseUrl: 'https://llm.example.test/v1',
      model: 'remote-scene-model',
      apiKey: 'test-key'
    }).generate('remote subject');
    expect(result.model).toBe('remote-scene-model');
    expect(result.scene.title).toBe('森林小屋');
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
