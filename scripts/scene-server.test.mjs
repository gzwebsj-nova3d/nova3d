import { afterEach, describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSceneServer } from './scene-server.mjs';
const services = [];
const upstreams = [];
afterEach(async () => {
  await Promise.all(services.splice(0).map(async ({ service, generatedDir }) => {
    await service.close();
    await rm(generatedDir, { recursive: true, force: true });
  }));
  await Promise.all(upstreams.splice(0).map((server) => new Promise((resolve) => server.close(resolve))));
  for (const key of ['NOVA_TRIPO_BASE_URL', 'NOVA_TRIPO_API_KEY', 'NOVA_TRIPO_MODEL']) delete process.env[key];
});
function createFakeModule({ failInference = false } = {}) {
  const state = { qwenCalls: 0, planCalls: 0, planOptions: null };
  const templateScene = { title: 'Template', objects: [] };
  const inferredScene = { title: 'Inferred', objects: [] };
  const xiaomoModule = {
    XiaomoClient: class {},
    QwenSceneClient: class {
      async generate() {
        state.qwenCalls++;
        if (failInference) throw new Error('Qwen unavailable');
        return { scene: inferredScene, elapsedMs: 12, model: 'test-qwen' };
      }
    },
    ComfyUIConceptClient: class {},
    createTemplateScene: () => templateScene,
    isStructuredScenePrompt: (prompt) => /街道|城市|street|city/.test(String(prompt)),
    parseGeneratedScene: (content) => JSON.parse(content),
    QWEN_SCENE_SYSTEM_PROMPT: 'test scene system prompt',
    analyzeKeyword: (raw) => ({ raw, normalized: String(raw).trim().toLowerCase(), category: 'generic', categories: [], sceneCues: [], modelCues: [] }),
    enrichScenePrompt: (raw) => ({ prompt: String(raw).trim(), analysis: null, enriched: false }),
    async generateScenePlan(_client, _request, options) {
      state.planCalls++;
      state.planOptions = options;
      return {
        source: options.qwenScene ? 'qwen+operators' : 'template+operators',
        scene: options.qwenScene ?? options.templateScene,
        seed: 1,
        latencyMs: 5,
        params: { hue: 30, accentHue: 60, objectCount: 3, orbitRadius: 2, objectScale: 1, animationSpeed: 0.5, metallic: 0.1, roughness: 0.5, cameraDistance: 8, layout: 'orbital', phase: 0 },
        latent: [],
        diagnostics: { qwenUsed: Boolean(options.qwenScene), operatorElapsedMs: 1 }
      };
    }
  };
  return { xiaomoModule, state, templateScene, inferredScene };
}
async function startService(xiaomoModule, options = {}) {
  const generatedDir = await mkdtemp(join(tmpdir(), 'nova3d-scene-server-'));
  const service = await createSceneServer({
    xiaomoModule,
    staticDir: process.cwd(),
    rootDir: process.cwd(),
    generatedDir,
    host: '127.0.0.1',
    port: 0,
    beforeLocalQwen: async () => {},
    ...options
  });
  services.push({ service, generatedDir });
  return Object.assign(service, { generatedDir });
}
async function generate(service, payload) {
  return fetch(`${service.url}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}
describe('keyword inference routing', () => {
  it('forces Qwen for a known template keyword when inference is requested', async () => {
    const { xiaomoModule, state, inferredScene } = createFakeModule();
    const service = await startService(xiaomoModule);
    const response = await generate(service, {
      prompt: '森林小屋',
      provider: 'local',
      forceInference: true,
      allowTemplateFallback: false
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(state.qwenCalls).toBe(1);
    expect(state.planOptions.qwenScene).toBe(inferredScene);
    expect(result.source).toBe('qwen+operators');
  });
  it('caches repeated Qwen scene plans and feeds KAU', async () => {
    const { xiaomoModule, state } = createFakeModule();
    const service = await startService(xiaomoModule);
    const payload = { prompt: '森林小屋', provider: 'local', forceInference: true, allowTemplateFallback: false };
    const first = await generate(service, payload);
    const firstResult = await first.json();
    const second = await generate(service, payload);
    const secondResult = await second.json();
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(state.qwenCalls).toBe(1);
    expect(firstResult.accel.sceneCacheHit).toBe(false);
    expect(secondResult.accel.sceneCacheHit).toBe(true);
    expect(secondResult.scene).toEqual(firstResult.scene);
    expect(secondResult.accel.cache.hits).toBe(1);
    expect(secondResult.accel.cache.entries).toBe(1);
    expect(secondResult.accel.kau.dFront).toBeGreaterThanOrEqual(0);
  });
  it('does not disguise a failed forced inference as a template generation', async () => {
    const { xiaomoModule, state } = createFakeModule({ failInference: true });
    const service = await startService(xiaomoModule);
    const response = await generate(service, {
      prompt: '森林小屋',
      provider: 'local',
      forceInference: true,
      allowTemplateFallback: false
    });
    const result = await response.json();
    expect(response.status).toBe(500);
    expect(result.error).toBe('Qwen unavailable');
    expect(state.qwenCalls).toBe(1);
    expect(state.planCalls).toBe(0);
  });
});
describe('GLB 保存', () => {
  it('saves a valid generated GLB and rejects invalid binary data', async () => {
    const { xiaomoModule } = createFakeModule();
    const service = await startService(xiaomoModule);
    const glb = Buffer.alloc(20);
    glb.writeUInt32LE(0x46546c67, 0);
    glb.writeUInt32LE(2, 4);
    glb.writeUInt32LE(20, 8);
    const savedResponse = await fetch(`${service.url}/api/save-glb`, {
      method: 'POST',
      headers: { 'Content-Type': 'model/gltf-binary' },
      body: glb
    });
    const saved = await savedResponse.json();
    expect(savedResponse.status).toBe(200);
    expect(saved.bytes).toBe(20);
    expect(saved.url).toMatch(/^\/generated\/model-.*\.glb$/);
    const invalidResponse = await fetch(`${service.url}/api/save-glb`, {
      method: 'POST',
      headers: { 'Content-Type': 'model/gltf-binary' },
      body: Buffer.from('not a glb')
    });
    expect(invalidResponse.status).toBe(400);
  });
});
describe('gallery', () => {
  it('lists generated files newest-first with kind metadata', async () => {
    const { xiaomoModule } = createFakeModule();
    const service = await startService(xiaomoModule);
    const glb = Buffer.alloc(20);
    glb.writeUInt32LE(0x46546c67, 0);
    await fetch(`${service.url}/api/save-glb`, { method: 'POST', body: glb });
    await writeFile(join(service.generatedDir, 'page-1000-abc.html'), '<html></html>');
    await writeFile(join(service.generatedDir, 'concept.png'), Buffer.from('png'));
    const response = await fetch(`${service.url}/api/gallery`);
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.items).toHaveLength(3);
    const byName = new Map(result.items.map((item) => [item.name, item]));
    expect(byName.get('page-1000-abc.html').kind).toBe('page');
    expect(byName.get('concept.png').kind).toBe('image');
    expect(result.items[0].kind).toBe('image');
    expect(result.items[0].url).toBe('/generated/concept.png');
    expect(result.items[0].bytes).toBeGreaterThan(0);
    for (let i = 1; i < result.items.length; i++) {
      expect(result.items[i - 1].mtimeMs).toBeGreaterThanOrEqual(result.items[i].mtimeMs);
    }
  });
  it('deletes a gallery item and rejects unsafe or missing names', async () => {
    const { xiaomoModule } = createFakeModule();
    const service = await startService(xiaomoModule);
    const glb = Buffer.alloc(20);
    glb.writeUInt32LE(0x46546c67, 0);
    const saved = await (await fetch(`${service.url}/api/save-glb`, { method: 'POST', body: glb })).json();
    const name = saved.url.replace('/generated/', '');
    const deleteResponse = await fetch(`${service.url}/api/gallery?name=${encodeURIComponent(name)}`, { method: 'DELETE' });
    const deleted = await deleteResponse.json();
    expect(deleteResponse.status).toBe(200);
    expect(deleted.ok).toBe(true);
    expect(deleted.name).toBe(name);
    const after = await (await fetch(`${service.url}/api/gallery`)).json();
    expect(after.items).toHaveLength(0);
    const outsideResponse = await fetch(`${service.url}/api/gallery?name=${encodeURIComponent('../outside.txt')}`, { method: 'DELETE' });
    expect(outsideResponse.status).toBe(400);
    const missingResponse = await fetch(`${service.url}/api/gallery?name=missing.glb`, { method: 'DELETE' });
    expect(missingResponse.status).toBe(404);
  });
});
const PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
async function startMockUpstream(handler) {
  const requests = [];
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const record = {
      url: req.url,
      method: req.method,
      body: body ? JSON.parse(body) : null,
      authorization: req.headers.authorization ?? null,
      raw: res
    };
    requests.push(record);
    let reply = {};
    try {
      const raw = handler(req.url ?? '', record.body, record);
      if (raw === null || raw === undefined) return;
      reply = raw;
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }));
      return;
    }
    if (reply === null) return;
    res.writeHead(reply.status ?? 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(reply.body ?? {}));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  upstreams.push(server);
  const address = server.address();
  return { url: `http://127.0.0.1:${address.port}`, requests };
}
async function startVisionUpstream(handler) {
  let received = null;
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    received = JSON.parse(body || '{}');
    const reply = handler(received, req) ?? {};
    res.writeHead(reply.status ?? 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(reply.body ?? { choices: [{ message: { content: '' } }] }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  upstreams.push(server);
  return {
    url: `http://127.0.0.1:${server.address().port}/v1`,
    get received() {
      return received;
    }
  };
}
describe('image reverse inference', () => {
  it('describes an uploaded image through the remote vision endpoint', async () => {
    const { xiaomoModule } = createFakeModule();
    const upstream = await startVisionUpstream(() => ({
      body: { model: 'fake-vl', choices: [{ message: { content: '一只红色的狐狸，毛茸茸，站在雪地中，风格写实' } }] }
    }));
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/image-to-scene`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: PNG_DATA_URL,
        visionModel: 'vl-custom',
        remote: { baseUrl: upstream.url, model: 'text-model', apiKey: 'test-key', timeoutMs: 5000 }
      })
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.prompt).toContain('红色的狐狸');
    expect(result.model).toBe('vl-custom');
    expect(upstream.received.model).toBe('vl-custom');
    const userContent = upstream.received.messages[1].content;
    expect(Array.isArray(userContent)).toBe(true);
    expect(userContent[1]).toEqual({ type: 'image_url', image_url: { url: PNG_DATA_URL } });
  });
  it('rejects a payload that is not an image data URL', async () => {
    const { xiaomoModule } = createFakeModule();
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/image-to-scene`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: 'not-an-image' })
    });
    const result = await response.json();
    expect(response.status).toBe(400);
    expect(result.error).toContain('Data URL');
  });
  it('reports a missing vision model configuration', async () => {
    const envKeys = ['NOVA_REMOTE_LLM_URL', 'OPENAI_BASE_URL', 'NOVA_REMOTE_LLM_MODEL', 'OPENAI_MODEL', 'NOVA_VISION_MODEL'];
    const saved = new Map(envKeys.map((key) => [key, process.env[key]]));
    for (const key of envKeys) delete process.env[key];
    try {
      const { xiaomoModule } = createFakeModule();
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-scene`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL })
      });
      const result = await response.json();
      expect(response.status).toBe(503);
      expect(result.error).toContain('视觉模型');
    } finally {
      for (const [key, value] of saved) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
  it('reports missing local vision model files when localVision is enabled', async () => {
    const envKeys = ['NOVA_VISION_URL', 'NOVA_VISION_MODEL_PATH', 'NOVA_VISION_MMPROJ'];
    const saved = new Map(envKeys.map((key) => [key, process.env[key]]));
    process.env.NOVA_VISION_URL = 'http://127.0.0.1:59321/v1';
    process.env.NOVA_VISION_MODEL_PATH = join(tmpdir(), 'missing-minicpm-v.gguf');
    delete process.env.NOVA_VISION_MMPROJ;
    try {
      const { xiaomoModule } = createFakeModule();
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-scene`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL, localVision: true })
      });
      const result = await response.json();
      expect(response.status).toBe(503);
      expect(result.error).toContain('本地视觉模型不存在');
    } finally {
      for (const [key, value] of saved) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
  it('builds a scene directly from the image when the vision model returns scene JSON', async () => {
    const { xiaomoModule, state } = createFakeModule();
    const scene = {
      title: '橙色笑脸',
      background: '#FFFFFF',
      fog: '#EEEEEE',
      cameraDistance: 8,
      ambient: 0.4,
      objects: [
        { geometry: 'sphere', position: [0, 1, 0], scale: [1, 1, 1], rotation: [0, 0, 0], color: '#FF6600', metallic: 0, roughness: 1, emissive: '#000000', animation: 'static' },
        { geometry: 'sphere', position: [-0.3, 1.2, 0.8], scale: [0.2, 0.2, 0.2], rotation: [0, 0, 0], color: '#000000', metallic: 0, roughness: 1, emissive: '#000000', animation: 'static' },
        { geometry: 'sphere', position: [0.3, 1.2, 0.8], scale: [0.2, 0.2, 0.2], rotation: [0, 0, 0], color: '#000000', metallic: 0, roughness: 1, emissive: '#000000', animation: 'static' }
      ]
    };
    const upstream = await startVisionUpstream(() => ({
      body: { choices: [{ message: { content: JSON.stringify(scene) } }] }
    }));
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/image-to-scene`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: PNG_DATA_URL,
        remote: { baseUrl: upstream.url, model: 'vl-model', timeoutMs: 5000 }
      })
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.source).toBe('vision+operators');
    expect(result.scene.title).toBe('橙色笑脸');
    expect(result.scene.objects).toHaveLength(3);
    expect(result.params).toBeTruthy();
    expect(state.planCalls).toBe(1);
    expect(state.planOptions.qwenScene.title).toBe('橙色笑脸');
  });
  it('rebuilds the scene from 2D part boxes', async () => {
    const { xiaomoModule } = createFakeModule();
    const parts = {
      title: '橙色笑脸',
      background: '#FFFFFF',
      parts: [
        { shape: 'sphere', color: '#FF6600', box: [0.1, 0.1, 0.9, 0.9] },
        { shape: 'sphere', color: 'black', box: [0.3, 0.35, 0.4, 0.45] },
        { shape: 'sphere', color: 'black', box: [0.6, 0.35, 0.7, 0.45] },
        { shape: 'wedge', color: '#000000', box: [0.35, 0.6, 0.65, 0.7] }
      ]
    };
    const upstream = await startVisionUpstream(() => ({
      body: { choices: [{ message: { content: JSON.stringify(parts) } }] }
    }));
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/image-to-scene`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: PNG_DATA_URL,
        remote: { baseUrl: upstream.url, model: 'vl-model', timeoutMs: 5000 }
      })
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.source).toBe('vision+operators');
    expect(result.scene.objects).toHaveLength(4);
    expect(result.scene.objects[1].color).toBe('#000000');
    expect(result.scene.objects[1].position[2]).toBeGreaterThan(result.scene.objects[0].position[2]);
  });
  it('surfaces upstream vision failures', async () => {
    const { xiaomoModule } = createFakeModule();
    const upstream = await startVisionUpstream(() => ({ status: 500, body: { error: 'boom' } }));
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/image-to-scene`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image: PNG_DATA_URL,
        remote: { baseUrl: upstream.url, model: 'vl-model', timeoutMs: 5000 }
      })
    });
    const result = await response.json();
    expect(response.status).toBe(502);
    expect(result.error).toContain('HTTP 500');
  });
});
describe('remote text-to-image and model list proxies', () => {
  it('generates an image via b64_json and stores it in the generated dir', async () => {
    const { xiaomoModule } = createFakeModule();
    const pngBase64 = PNG_DATA_URL.slice('data:image/png;base64,'.length);
    const upstream = await startMockUpstream((path, body) => {
      if (path !== '/v1/images/generations') return { status: 404, body: { error: 'not found' } };
      expect(body.prompt).toContain('小狐狸');
      expect(body.model).toBe('doubao-seedream-5-0-flash');
      return { body: { data: [{ b64_json: pngBase64 }] } };
    });
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/text-to-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: '一只卡通风格的橙色小狐狸，全身立绘，纯白背景',
        remote: { baseUrl: `${upstream.url}/v1`, model: 'doubao-seedream-5-0-flash', apiKey: 'sk-test', timeoutMs: 5000 }
      })
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.dataUrl).toBe(PNG_DATA_URL);
    expect(result.url).toMatch(/^\/generated\/t2i-\d+\.png$/);
    expect(result.model).toBe('doubao-seedream-5-0-flash');
    expect(upstream.requests[0].authorization).toBe('Bearer sk-test');
    const saved = await readFile(join(service.generatedDir, result.url.replace('/generated/', '')));
    expect(saved.length).toBeGreaterThan(0);
  });
  it('retries with a trailing slash when the images endpoint 404s', async () => {
    const { xiaomoModule } = createFakeModule();
    const pngBase64 = PNG_DATA_URL.slice('data:image/png;base64,'.length);
    const upstream = await startMockUpstream((path) => {
      if (path === '/v1/images/generations/') return { body: { data: [{ b64_json: pngBase64 }] } };
      return { status: 404, body: { error: 'not found' } };
    });
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/text-to-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: '一只小狐狸',
        remote: { baseUrl: `${upstream.url}/v1`, model: 'seedream', apiKey: 'sk-test', timeoutMs: 5000 }
      })
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(upstream.requests.map((item) => item.url)).toEqual(['/v1/images/generations', '/v1/images/generations/']);
    expect(result.dataUrl).toBe(PNG_DATA_URL);
  });
  it('downloads the generated image when the service returns a url', async () => {
    const { xiaomoModule } = createFakeModule();
    const pngBase64 = PNG_DATA_URL.slice('data:image/png;base64,'.length);
    const pngBuffer = Buffer.from(pngBase64, 'base64');
    let upstreamBase = '';
    const upstream = await startMockUpstream((path, _body, request) => {
      if (path === '/v1/images/generations') return { body: { data: [{ url: `${upstreamBase}/asset.png` }] } };
      if (path === '/asset.png') {
        request.raw.writeHead(200, { 'Content-Type': 'image/png' });
        request.raw.end(pngBuffer);
        return null;
      }
      return { status: 404, body: { error: 'not found' } };
    });
    upstreamBase = upstream.url;
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/text-to-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: '一只小狐狸',
        remote: { baseUrl: `${upstream.url}/v1`, model: 'seedream', apiKey: 'sk-test', timeoutMs: 5000 }
      })
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.dataUrl).toBe(PNG_DATA_URL);
    expect(result.url).toMatch(/\.png$/);
  });
  it('rejects a text-to-image request without remote config', async () => {
    const { xiaomoModule } = createFakeModule();
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/text-to-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: '一只小狐狸' })
    });
    const result = await response.json();
    expect(response.status).toBe(503);
    expect(result.error).toContain('远程模型');
  });
  it('lists remote models through the server-side proxy', async () => {
    const { xiaomoModule } = createFakeModule();
    const upstream = await startMockUpstream((path) => {
      if (path === '/v1/models') {
        return { body: { data: [{ id: 'deepseek-v4.1-flash-1017' }, { id: 'doubao-seedream-5-0-flash' }] } };
      }
      return { status: 404, body: { error: 'not found' } };
    });
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/remote/models`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseUrl: `${upstream.url}/v1`, apiKey: 'sk-test' })
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.models).toEqual(['deepseek-v4.1-flash-1017', 'doubao-seedream-5-0-flash']);
    expect(upstream.requests[0].authorization).toBe('Bearer sk-test');
  });
  it('rejects an invalid base url for the model list proxy', async () => {
    const { xiaomoModule } = createFakeModule();
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/remote/models`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseUrl: 'ftp://bad.example/v1' })
    });
    const result = await response.json();
    expect(response.status).toBe(400);
    expect(result.error).toContain('Base URL');
  });
});
describe('cloud Tripo image-to-3d proxy', () => {
  function makeGlb() {
    const glb = Buffer.alloc(20);
    glb.writeUInt32LE(0x46546c67, 0);
    glb.writeUInt32LE(2, 4);
    glb.writeUInt32LE(20, 8);
    return glb;
  }
  it('runs the cloud task end to end and stores the returned GLB', async () => {
    const { xiaomoModule } = createFakeModule();
    const glb = makeGlb();
    let upstreamBase = '';
    const upstream = await startMockUpstream((path, body, request) => {
      if (path === '/v3/generation/image-to-model') {
        expect(request.authorization).toBe('Bearer tsk-env');
        expect(body.model).toBe('v3.5-test');
        expect(body.input).toBe(PNG_DATA_URL);
        expect(body.texture).toBe(true);
        expect(body.pbr).toBe(true);
        return { body: { code: 0, data: { task_id: 'tripo-1' } } };
      }
      if (path === '/v3/tasks/tripo-1') {
        expect(request.authorization).toBe('Bearer tsk-env');
        return { body: { code: 0, data: { status: 'success', output: { model_url: `${upstreamBase}/model.glb` } } } };
      }
      if (path === '/model.glb') {
        request.raw.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
        request.raw.end(glb);
        return null;
      }
      return { status: 404, body: { error: 'not found' } };
    });
    upstreamBase = upstream.url;
    process.env.NOVA_TRIPO_BASE_URL = `${upstream.url}/v3`;
    process.env.NOVA_TRIPO_API_KEY = 'tsk-env';
    process.env.NOVA_TRIPO_MODEL = 'v3.5-test';
    try {
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-3d`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL })
      });
      const result = await response.json();
      expect(response.status).toBe(200);
      expect(result.device).toBe('tripo-cloud');
      expect(result.model).toBe('v3.5-test');
      expect(result.url).toMatch(/^\/generated\/mesh-tripo-\d+.*\.glb$/);
      const saved = await readFile(join(service.generatedDir, result.url.replace('/generated/', '')));
      expect(saved.length).toBe(20);
    } finally {
      for (const key of ['NOVA_TRIPO_BASE_URL', 'NOVA_TRIPO_API_KEY', 'NOVA_TRIPO_MODEL']) delete process.env[key];
    }
  }, 20000);
  it('prefers the per-request Tripo key and model from the payload', async () => {
    const { xiaomoModule } = createFakeModule();
    const glb = makeGlb();
    let upstreamBase = '';
    const upstream = await startMockUpstream((path, body, request) => {
      if (path === '/v3/generation/image-to-model') {
        expect(request.authorization).toBe('Bearer tsk-body');
        expect(body.model).toBe('P1-test');
        return { body: { code: 0, data: { task_id: 'tripo-2' } } };
      }
      if (path === '/v3/tasks/tripo-2') {
        return { body: { code: 0, data: { status: 'success', output: { model_url: `${upstreamBase}/model.glb` } } } };
      }
      if (path === '/model.glb') {
        request.raw.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
        request.raw.end(glb);
        return null;
      }
      return { status: 404, body: { error: 'not found' } };
    });
    upstreamBase = upstream.url;
    process.env.NOVA_TRIPO_BASE_URL = `${upstream.url}/v3`;
    process.env.NOVA_TRIPO_API_KEY = 'tsk-env';
    try {
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-3d`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL, provider: 'tripo', tripoApiKey: 'tsk-body', tripoModel: 'P1-test' })
      });
      const result = await response.json();
      expect(response.status).toBe(200);
      expect(result.model).toBe('P1-test');
    } finally {
      for (const key of ['NOVA_TRIPO_BASE_URL', 'NOVA_TRIPO_API_KEY']) delete process.env[key];
    }
  }, 20000);
  it('fails with a clear message when no Tripo key is configured', async () => {
    const { xiaomoModule } = createFakeModule();
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/image-to-3d`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: PNG_DATA_URL, provider: 'tripo' })
    });
    const result = await response.json();
    expect(response.status).toBe(503);
    expect(result.error).toContain('Tripo');
    expect(result.error).toContain('API Key');
  });
  it('surfaces a failed cloud task as an error', async () => {
    const { xiaomoModule } = createFakeModule();
    const upstream = await startMockUpstream((path) => {
      if (path === '/v3/generation/image-to-model') return { body: { code: 0, data: { task_id: 'tripo-3' } } };
      if (path === '/v3/tasks/tripo-3') {
        return { body: { code: 0, data: { status: 'failed', failure_reason: 'image decode error' } } };
      }
      return { status: 404, body: { error: 'not found' } };
    });
    process.env.NOVA_TRIPO_BASE_URL = `${upstream.url}/v3`;
    process.env.NOVA_TRIPO_API_KEY = 'tsk-env';
    try {
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-3d`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL, provider: 'tripo' })
      });
      const result = await response.json();
      expect(response.status).toBe(503);
      expect(result.error).toContain('Tripo 生成失败');
      expect(result.error).toContain('image decode error');
    } finally {
      for (const key of ['NOVA_TRIPO_BASE_URL', 'NOVA_TRIPO_API_KEY']) delete process.env[key];
    }
  }, 20000);
  it('translates Tripo insufficient-balance errors into a recharge hint', async () => {
    const { xiaomoModule } = createFakeModule();
    const upstream = await startMockUpstream(() => ({ status: 403, body: { code: 2010, message: 'Insufficient balance' } }));
    process.env.NOVA_TRIPO_BASE_URL = `${upstream.url}/v3`;
    process.env.NOVA_TRIPO_API_KEY = 'tsk-env';
    try {
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-3d`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL, provider: 'tripo' })
      });
      const result = await response.json();
      expect(response.status).toBe(503);
      expect(result.error).toContain('余额不足');
    } finally {
      for (const key of ['NOVA_TRIPO_BASE_URL', 'NOVA_TRIPO_API_KEY']) delete process.env[key];
    }
  }, 20000);
});
describe('cloud Tencent Hunyuan image-to-3d proxy', () => {
  function makeGlb() {
    const glb = Buffer.alloc(20);
    glb.writeUInt32LE(0x46546c67, 0);                  
    glb.writeUInt32LE(2, 4);                        
    glb.writeUInt32LE(20, 8);                       
    return glb;
  }
  const RAW_PNG_BASE64 = PNG_DATA_URL.replace(/^data:image\/[^;]+;base64,/, '');
  it('runs the cloud task end to end and stores the returned GLB', async () => {
    const { xiaomoModule } = createFakeModule();
    const glb = makeGlb();
    let upstreamBase = '';
    const upstream = await startMockUpstream((path, body, request) => {
      if (path === '/api/3d/submit') {
        expect(request.authorization).toBe('Bearer sk-env');
        expect(body.model).toBe('hy-3d-test');
        expect(body.image_base64).toBe(RAW_PNG_BASE64);
        expect(body.enable_pbr).toBe(true);
        return { body: { id: 'hy-1' } };
      }
      if (path === '/api/3d/query') {
        expect(request.authorization).toBe('Bearer sk-env');
        return { body: { status: 'completed', data: [{ type: 'glb', url: `${upstreamBase}/model.glb` }] } };
      }
      if (path === '/model.glb') {
        request.raw.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
        request.raw.end(glb);
        return null;
      }
      return { status: 404, body: { error: 'not found' } };
    });
    upstreamBase = upstream.url;
    process.env.NOVA_HUNYUAN_BASE_URL = `${upstream.url}/api`;
    process.env.NOVA_HUNYUAN_API_KEY = 'sk-env';
    process.env.NOVA_HUNYUAN_MODEL = 'hy-3d-test';
    try {
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-3d`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL })
      });
      const result = await response.json();
      expect(response.status).toBe(200);
      expect(result.device).toBe('hunyuan-cloud');
      expect(result.model).toBe('hy-3d-test');
      expect(result.url).toMatch(/^\/generated\/mesh-hunyuan-\d+.*\.glb$/);
      const saved = await readFile(join(service.generatedDir, result.url.replace('/generated/', '')));
      expect(saved.length).toBe(20);
    } finally {
      for (const key of ['NOVA_HUNYUAN_BASE_URL', 'NOVA_HUNYUAN_API_KEY', 'NOVA_HUNYUAN_MODEL']) delete process.env[key];
    }
  }, 20000);
  it('prefers the per-request Hunyuan key and model from the payload', async () => {
    const { xiaomoModule } = createFakeModule();
    const glb = makeGlb();
    let upstreamBase = '';
    const upstream = await startMockUpstream((path, body, request) => {
      if (path === '/api/3d/submit') {
        expect(request.authorization).toBe('Bearer sk-body');
        expect(body.model).toBe('hy-3d-3.0');
        return { body: { id: 'hy-2' } };
      }
      if (path === '/api/3d/query') {
        return { body: { status: 'completed', data: [{ type: 'glb', url: `${upstreamBase}/model.glb` }] } };
      }
      if (path === '/model.glb') {
        request.raw.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
        request.raw.end(glb);
        return null;
      }
      return { status: 404, body: { error: 'not found' } };
    });
    upstreamBase = upstream.url;
    process.env.NOVA_HUNYUAN_BASE_URL = `${upstream.url}/api`;
    process.env.NOVA_HUNYUAN_API_KEY = 'sk-env';
    try {
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-3d`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL, provider: 'hunyuan', hunyuanApiKey: 'sk-body', hunyuanModel: 'hy-3d-3.0' })
      });
      const result = await response.json();
      expect(response.status).toBe(200);
      expect(result.model).toBe('hy-3d-3.0');
    } finally {
      for (const key of ['NOVA_HUNYUAN_BASE_URL', 'NOVA_HUNYUAN_API_KEY']) delete process.env[key];
    }
  }, 20000);
  it('fails with a clear message when no Hunyuan key is configured', async () => {
    const { xiaomoModule } = createFakeModule();
    const service = await startService(xiaomoModule);
    const response = await fetch(`${service.url}/api/image-to-3d`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: PNG_DATA_URL, provider: 'hunyuan' })
    });
    const result = await response.json();
    expect(response.status).toBe(503);
    expect(result.error).toContain('混元');
    expect(result.error).toContain('API Key');
  });
  it('surfaces a failed cloud task as an error', async () => {
    const { xiaomoModule } = createFakeModule();
    const upstream = await startMockUpstream((path) => {
      if (path === '/api/3d/submit') return { body: { id: 'hy-3' } };
      if (path === '/api/3d/query') {
        return { body: { status: 'failed', error: { message: 'image decode error' } } };
      }
      return { status: 404, body: { error: 'not found' } };
    });
    process.env.NOVA_HUNYUAN_BASE_URL = `${upstream.url}/api`;
    process.env.NOVA_HUNYUAN_API_KEY = 'sk-env';
    try {
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-3d`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL, provider: 'hunyuan' })
      });
      const result = await response.json();
      expect(response.status).toBe(503);
      expect(result.error).toContain('混元 3D 生成失败');
      expect(result.error).toContain('image decode error');
    } finally {
      for (const key of ['NOVA_HUNYUAN_BASE_URL', 'NOVA_HUNYUAN_API_KEY']) delete process.env[key];
    }
  }, 20000);
  it('picks the glb entry instead of other result files', async () => {
    const { xiaomoModule } = createFakeModule();
    const glb = makeGlb();
    let upstreamBase = '';
    const upstream = await startMockUpstream((path, body, request) => {
      if (path === '/api/3d/submit') return { body: { id: 'hy-4' } };
      if (path === '/api/3d/query') {
        return { body: { status: 'completed', data: [
          { type: 'obj', url: `${upstreamBase}/model.zip` },
          { type: 'glb', url: `${upstreamBase}/model.glb` }
        ] } };
      }
      if (path === '/model.glb') {
        request.raw.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
        request.raw.end(glb);
        return null;
      }
      return { status: 404, body: { error: 'not found' } };
    });
    upstreamBase = upstream.url;
    process.env.NOVA_HUNYUAN_BASE_URL = `${upstream.url}/api`;
    process.env.NOVA_HUNYUAN_API_KEY = 'sk-env';
    try {
      const service = await startService(xiaomoModule);
      const response = await fetch(`${service.url}/api/image-to-3d`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: PNG_DATA_URL, provider: 'hunyuan' })
      });
      const result = await response.json();
      expect(response.status).toBe(200);
      expect(result.url).toMatch(/mesh-hunyuan-.*\.glb$/);
    } finally {
      for (const key of ['NOVA_HUNYUAN_BASE_URL', 'NOVA_HUNYUAN_API_KEY']) delete process.env[key];
    }
  }, 20000);
});
