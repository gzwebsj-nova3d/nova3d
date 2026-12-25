import { describe, expect, it } from 'vitest';
import { generateScenePlan } from '../src/business/sceneGeneration';
import type {
  TensorRequest,
  XiaomoCommandResult,
  XiaomoInferenceResult,
  XiaomoTensorResult
} from '../src/operators/types';
const latent = [0.82, 0.18, 0.65, 0.42, 0.73, 0.31, 0.88, 0.24];
function commandResult(stdout = ''): XiaomoCommandResult {
  return {
    command: 'fake',
    args: [],
    stdout,
    stderr: '',
    exitCode: 0,
    signal: null,
    elapsedMs: 1
  };
}
function createClient(inference?: () => Promise<XiaomoInferenceResult>) {
  const calls: string[] = [];
  const tensorInputs: TensorRequest[] = [];
  const client = {
    async tensor(request: TensorRequest): Promise<XiaomoTensorResult> {
      calls.push(request.op);
      tensorInputs.push(request);
      if (request.op === 'matmul') return { ...commandResult(), data: [[0, 0, 0, 0, 0, 0, 0, 0]] };
      if (request.op === 'tanh') return { ...commandResult(), data: [[0, 0, 0, 0, 0, 0, 0, 0]] };
      return { ...commandResult(), data: [latent] };
    },
    async infer(): Promise<XiaomoInferenceResult> {
      if (!inference) throw new Error('inference should not run');
      return inference();
    }
  };
  return { client, calls, tensorInputs };
}
describe('xiaomo scene generation', () => {
  it('runs an operator network and maps its latent vector to scene parameters', async () => {
    const { client, calls } = createClient();
    const result = await generateScenePlan(client, { prompt: '冷蓝色梦境' });
    expect(calls).toEqual(['matmul', 'tanh', 'sigmoid']);
    expect(result.source).toBe('operators');
    expect(result.params.hue).toBeCloseTo(240.1);
    expect(result.params.objectCount).toBe(10);
    expect(result.params.layout).toBe('orbital');
    expect(result.params.metallic).toBeCloseTo(0.804);
    expect(result.diagnostics.operatorCalls).toBe(3);
  });
  it('includes Qwen latency in the total generation time', async () => {
    const { client } = createClient();
    const scene = {
      title: 'Snowman',
      background: '#FFFFFF',
      fog: '#FFFFFF',
      cameraDistance: 8,
      ambient: 0.4,
      objects: []
    };
    const result = await generateScenePlan(
      client,
      { prompt: '雪人' },
      { qwenScene: scene, qwenElapsedMs: 500 }
    );
    expect(result.source).toBe('qwen+operators');
    expect(result.scene).toBe(scene);
    expect(result.latencyMs).toBeGreaterThanOrEqual(500);
  });
  it('records remote model provenance in the generated plan', async () => {
    const { client } = createClient();
    const scene = {
      title: 'Remote Lighthouse',
      background: '#FFFFFF',
      fog: '#FFFFFF',
      cameraDistance: 8,
      ambient: 0.4,
      objects: []
    };
    const result = await generateScenePlan(
      client,
      { prompt: 'lighthouse' },
      {
        qwenScene: scene,
        qwenElapsedMs: 300,
        modelProvider: 'remote',
        modelName: 'remote-scene-model'
      }
    );
    expect(result.source).toBe('remote+operators');
    expect(result.diagnostics.modelProvider).toBe('remote');
    expect(result.diagnostics.modelName).toBe('remote-scene-model');
    expect(result.diagnostics.qwenUsed).toBe(true);
  });
  it('keeps concept-image provenance and latency in the generated plan', async () => {
    const { client } = createClient();
    const conceptImage = {
      url: '/generated/concept.png',
      promptId: 'prompt-1',
      elapsedMs: 800,
      modelName: 'qwen_image_2.1_int8_convrot.safetensors',
      loraName: 'Qwen-Image-2.1-3D-lora_c2-st1000.safetensors',
      seed: 42
    };
    const result = await generateScenePlan(
      client,
      { prompt: '现代角色' },
      {
        modelProvider: 'concept',
        modelName: 'Qwen-Image-2.1 + 3D LoRA',
        conceptImage,
        conceptElapsedMs: 800
      }
    );
    expect(result.source).toBe('concept+operators');
    expect(result.conceptImage).toEqual(conceptImage);
    expect(result.diagnostics.modelProvider).toBe('concept');
    expect(result.diagnostics.conceptElapsedMs).toBe(800);
    expect(result.latencyMs).toBeGreaterThanOrEqual(800);
  });
  it('uses a semantic template when Qwen is unavailable', async () => {
    const { client } = createClient();
    const templateScene = {
      title: 'Snowman',
      background: '#FFFFFF',
      fog: '#FFFFFF',
      cameraDistance: 9,
      ambient: 0.4,
      objects: []
    };
    const result = await generateScenePlan(
      client,
      { prompt: '雪人' },
      { templateScene, qwenError: 'timeout' }
    );
    expect(result.source).toBe('template+operators');
    expect(result.scene).toBe(templateScene);
    expect(result.diagnostics.qwenAttempted).toBe(true);
    expect(result.diagnostics.qwenUsed).toBe(false);
  });
  it('uses prompt semantics as a prior while the operator network supplies variation', async () => {
    const { client } = createClient();
    const warm = await generateScenePlan(client, { prompt: '暖金色夕阳' });
    const cool = await generateScenePlan(client, { prompt: '冷蓝色梦境' });
    expect(warm.params.hue).toBeGreaterThanOrEqual(25);
    expect(warm.params.hue).toBeLessThan(80);
    expect(cool.params.hue).toBeGreaterThanOrEqual(195);
    expect(cool.params.hue).toBeLessThan(260);
    expect(warm.params.layout).toBe('orbital');
  });
  it('feeds real inference text back into the operator network', async () => {
    const first = createClient();
    const second = createClient(async () => ({
      ...commandResult('a warm golden solar temple'),
      outputs: ['a warm golden solar temple']
    }));
    await generateScenePlan(first.client, { prompt: 'temple' });
    const inferred = await generateScenePlan(
      second.client,
      { prompt: 'temple' },
      { modelPath: 'model.kbc' }
    );
    expect(inferred.source).toBe('inference+operators');
    expect(inferred.diagnostics.inferenceUsed).toBe(true);
    expect(inferred.diagnostics.inferenceOutput).toContain('golden');
    expect(second.tensorInputs[0]).not.toEqual(first.tensorInputs[0]);
    expect(inferred.seed).not.toBe((await generateScenePlan(first.client, { prompt: 'temple' })).seed);
  });
  it('falls back to operators when inference is unavailable', async () => {
    const { client } = createClient(async () => {
      throw new Error('model not found');
    });
    const result = await generateScenePlan(
      client,
      { prompt: 'soft cloud' },
      { modelPath: 'missing.kbc' }
    );
    expect(result.source).toBe('operators');
    expect(result.diagnostics.inferenceAttempted).toBe(true);
    expect(result.diagnostics.inferenceError).toContain('model not found');
  });
  it('rejects empty prompts before launching xiaomo', async () => {
    const { client, calls } = createClient();
    await expect(generateScenePlan(client, { prompt: '   ' })).rejects.toThrow('不能为空');
    expect(calls).toHaveLength(0);
  });
  it('keeps generated parameters inside renderer-safe ranges', async () => {
    const { client } = createClient(async () => ({
      ...commandResult('anything'),
      outputs: ['anything']
    }));
    const result = await generateScenePlan(
      client,
      { prompt: 'dynamic neon city', seed: 42 },
      { modelPath: 'model.kbc' }
    );
    expect(result.params.objectCount).toBeGreaterThanOrEqual(5);
    expect(result.params.objectCount).toBeLessThanOrEqual(12);
    expect(result.params.hue).toBeGreaterThanOrEqual(0);
    expect(result.params.hue).toBeLessThan(360);
    expect(result.params.accentHue).toBeGreaterThanOrEqual(0);
    expect(result.params.accentHue).toBeLessThan(360);
    expect(result.params.roughness).toBeGreaterThanOrEqual(0);
    expect(result.params.roughness).toBeLessThanOrEqual(1);
  });
});
