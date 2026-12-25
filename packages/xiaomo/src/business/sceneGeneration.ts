import type { XiaomoClient } from '../clients/XiaomoClient';
import type { GeneratedScene } from '../data/sceneSchema';
import type { TensorRequest, TensorValue, XiaomoCallOptions } from '../operators/types';
export type SceneLayout = 'orbital' | 'helix';
export type SceneModelProvider = 'local' | 'remote' | 'concept';
export type SceneGenerationSource = 'qwen+operators' | 'remote+operators' | 'concept+operators' | 'template+operators' | 'inference+operators' | 'vision+operators' | 'vision+qwen+operators' | 'mesh+operators' | 'operators';
export interface ConceptImageSummary {
  url: string;
  promptId: string;
  elapsedMs: number;
  modelName: string;
  loraName: string;
  seed: number;
}
export interface SceneGenerationRequest {
  prompt: string;
  seed?: number;
}
export interface SceneGenerationParams {
  hue: number;
  accentHue: number;
  objectCount: number;
  orbitRadius: number;
  objectScale: number;
  animationSpeed: number;
  metallic: number;
  roughness: number;
  cameraDistance: number;
  layout: SceneLayout;
  phase: number;
}
export interface SceneGenerationDiagnostics {
  inferenceAttempted: boolean;
  inferenceUsed: boolean;
  inferenceOutput?: string;
  inferenceError?: string;
  qwenAttempted: boolean;
  qwenUsed: boolean;
  qwenElapsedMs?: number;
  qwenError?: string;
  modelProvider?: SceneModelProvider;
  modelName?: string;
  conceptElapsedMs?: number;
  conceptError?: string;
  operatorCalls: number;
  operatorElapsedMs: number;
}
export interface SceneGenerationStep {
  index: number;
  phase: 'input' | 'operator' | 'output';
  op: string;
  name: string;
  inputs?: TensorValue[];
  data: TensorValue | number[] | string[];
  trace?: string[];
  elapsedMs?: number;
}
export interface SceneGenerationResult {
  prompt: string;
  seed: number;
  source: SceneGenerationSource;
  latencyMs: number;
  params: SceneGenerationParams;
  latent: number[];
  scene?: GeneratedScene;
  conceptImage?: ConceptImageSummary;
  diagnostics: SceneGenerationDiagnostics;
  steps?: SceneGenerationStep[];
}
export interface SceneGenerationOptions {
  modelPath?: string;
  qwenScene?: GeneratedScene;
  templateScene?: GeneratedScene;
  qwenElapsedMs?: number;
  qwenError?: string;
  modelProvider?: SceneModelProvider;
  modelName?: string;
  conceptImage?: ConceptImageSummary;
  conceptElapsedMs?: number;
  conceptError?: string;
  collectSteps?: boolean;
  onStep?: (step: SceneGenerationStep) => void | Promise<void>;
}
type SceneGenerationClient = Pick<XiaomoClient, 'tensor' | 'infer'> & {
  tensorWithTrace?: (request: TensorRequest, options?: XiaomoCallOptions) => Promise<{ data: TensorValue; trace?: string[]; elapsedMs?: number }>;
};
const FEATURE_SIZE = 8;
const MAX_INFER_SNIPPET = 600;
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
function hashFeature(value: string): number {
  return hashString(value) / 4294967295 * 2 - 1;
}
function promptFeatures(text: string): number[] {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const cjkCount = (trimmed.match(/[\u3400-\u9fff]/g) ?? []).length;
  const punctuationCount = (trimmed.match(/[^\p{L}\p{N}\s]/gu) ?? []).length;
  const warm = /(暖|橙|金|火|夕阳|sunset|warm|gold|fire)/i.test(trimmed);
  const cool = /(冷|蓝|青|冰|海|ocean|cool|blue|ice|cyan)/i.test(trimmed);
  const calm = /(静|缓|柔|梦|calm|soft|dream|slow)/i.test(trimmed);
  const energetic = /(动|快|爆|赛|能量|fast|energy|dynamic|neon)/i.test(trimmed);
  return [
    clamp(trimmed.length / 160, 0, 1) * 2 - 1,
    clamp(words.length / 24, 0, 1) * 2 - 1,
    clamp(cjkCount / 64, 0, 1) * 2 - 1,
    clamp(punctuationCount / 16, 0, 1) * 2 - 1,
    warm ? 1 : cool ? -1 : hashFeature(trimmed.toLowerCase()),
    calm ? -1 : energetic ? 1 : hashFeature(trimmed.split('').reverse().join('')),
    hashFeature(trimmed.slice(0, 32)),
    hashFeature(trimmed.slice(-32))
  ];
}
function createWeights(seed: number): number[][] {
  const random = mulberry32(seed);
  return Array.from({ length: FEATURE_SIZE }, () =>
    Array.from({ length: FEATURE_SIZE }, () => random() * 2 - 1)
  );
}
function flattenTensor(value: TensorValue): number[] {
  if (typeof value === 'number') return [value];
  return value.flatMap((item) => flattenTensor(item));
}
function requireLatent(value: TensorValue): number[] {
  const latent = flattenTensor(value);
  if (latent.length !== FEATURE_SIZE || latent.some((item) => !Number.isFinite(item))) {
    throw new Error(`小默算子网络必须返回 ${FEATURE_SIZE} 个有限数值`);
  }
  return latent.map((item) => clamp(item, 0, 1));
}
async function callOperator(
  client: SceneGenerationClient,
  request: TensorRequest,
  options: XiaomoCallOptions
): Promise<{ data: TensorValue; trace?: string[]; elapsedMs?: number }> {
  if (typeof client.tensorWithTrace === 'function') {
    return client.tensorWithTrace(request, options);
  }
  const result = await client.tensor(request, options);
  return { data: result.data, elapsedMs: result.elapsedMs };
}
function paramsFromLatent(latent: number[], features: number[]): SceneGenerationParams {
  const semanticHue = features[4] > 0.5
    ? 25 + latent[0] * 45
    : features[4] < -0.5
      ? 195 + latent[0] * 55
      : latent[0] * 360;
  const hue = semanticHue;
  const accentOffset = features[4] > 0.5 ? 15 : 45;
  const speedPrior = features[5] < -0.5 ? 0.72 : features[5] > 0.5 ? 1.18 : 1;
  return {
    hue,
    accentHue: (hue + accentOffset + latent[1] * 55) % 360,
    objectCount: Math.round(5 + latent[2] * 7),
    orbitRadius: 1.7 + latent[3] * 1.6,
    objectScale: 0.65 + latent[4] * 0.9,
    animationSpeed: (0.25 + latent[5] * 1.35) * speedPrior,
    metallic: 0.1 + latent[6] * 0.8,
    roughness: 0.15 + latent[7] * 0.7,
    cameraDistance: 6 + latent[3] * 2.2,
    layout: features[5] > 0.5 ? 'helix' : 'orbital',
    phase: latent[1] * Math.PI * 2
  };
}
export async function generateScenePlan(
  client: SceneGenerationClient,
  request: SceneGenerationRequest,
  options: SceneGenerationOptions = {}
): Promise<SceneGenerationResult> {
  const started = Date.now();
  if (!request || typeof request.prompt !== 'string') throw new Error('缺少场景提示词');
  const prompt = request.prompt.trim();
  if (!prompt) throw new Error('场景提示词不能为空');
  if (Buffer.byteLength(prompt, 'utf8') > 2047) throw new Error('场景提示词超过 2047 字节');
  const diagnostics: SceneGenerationDiagnostics = {
    inferenceAttempted: false,
    inferenceUsed: false,
    qwenAttempted: Boolean(options.qwenScene || options.qwenError),
    qwenUsed: Boolean(options.qwenScene),
    qwenElapsedMs: options.qwenElapsedMs,
    qwenError: options.qwenError,
    modelProvider: options.modelProvider ?? (options.qwenScene ? 'local' : undefined),
    modelName: options.modelName,
    conceptElapsedMs: options.conceptElapsedMs,
    conceptError: options.conceptError,
    operatorCalls: 0,
    operatorElapsedMs: 0
  };
  const scene = options.qwenScene ?? options.templateScene;
  let inferenceText = '';
  if (options.modelPath && !scene) {
    diagnostics.inferenceAttempted = true;
    try {
      const inference = await client.infer(options.modelPath, prompt);
      inferenceText = inference.outputs.join(' ').trim();
      if (!inferenceText) throw new Error('小默推理没有返回场景语义');
      if (inference.stderr.includes('[infer] VM 停机于错误')) {
        throw new Error(inference.stderr.trim());
      }
      diagnostics.inferenceUsed = true;
      diagnostics.inferenceOutput = inferenceText.slice(0, MAX_INFER_SNIPPET) || '(empty output)';
    } catch (error) {
      diagnostics.inferenceError = error instanceof Error ? error.message : String(error);
    }
  }
  const semanticText = scene
    ? `${prompt}\n${JSON.stringify(scene)}`
    : inferenceText
      ? `${prompt}\n${inferenceText}`
      : prompt;
  const promptHash = hashString(prompt);
  const seed = request.seed === undefined
    ? hashString(semanticText)
    : (Math.trunc(request.seed) ^ promptHash) >>> 0;
  const features = promptFeatures(semanticText);
  const weights = createWeights(seed);
  const callOptions: XiaomoCallOptions = { timeoutMs: 120_000 };
  const operatorStarted = Date.now();
  const steps: SceneGenerationStep[] = [];
  let stepIndex = 0;
  const emit = async (step: Omit<SceneGenerationStep, 'index'>) => {
    const full: SceneGenerationStep = { index: stepIndex++, ...step };
    if (options.collectSteps) steps.push(full);
    if (options.onStep) await options.onStep(full);
  };
  await emit({
    phase: 'input', op: 'features', name: '提示词特征向量',
    data: features.slice()
  });
  await emit({
    phase: 'input', op: 'weights', name: '算子网络权重矩阵',
    data: weights.map((row) => row.slice())
  });
  const matmulStarted = Date.now();
  const projected = await callOperator(client, { op: 'matmul', inputs: [[features], weights] }, callOptions);
  diagnostics.operatorCalls++;
  await emit({
    phase: 'operator', op: 'matmul', name: '矩阵乘法 · 特征投影',
    inputs: [[features], weights], data: flattenTensor(projected.data),
    trace: projected.trace, elapsedMs: Date.now() - matmulStarted
  });
  const tanhStarted = Date.now();
  const activated = await callOperator(client, { op: 'tanh', inputs: [projected.data] }, callOptions);
  diagnostics.operatorCalls++;
  await emit({
    phase: 'operator', op: 'tanh', name: 'Tanh 激活',
    inputs: [flattenTensor(projected.data)], data: flattenTensor(activated.data),
    trace: activated.trace, elapsedMs: Date.now() - tanhStarted
  });
  const sigmoidStarted = Date.now();
  const latentResult = await callOperator(client, { op: 'sigmoid', inputs: [activated.data] }, callOptions);
  diagnostics.operatorCalls++;
  await emit({
    phase: 'operator', op: 'sigmoid', name: 'Sigmoid 归一化',
    inputs: [flattenTensor(activated.data)], data: flattenTensor(latentResult.data),
    trace: latentResult.trace, elapsedMs: Date.now() - sigmoidStarted
  });
  diagnostics.operatorElapsedMs = Date.now() - operatorStarted;
  const latent = requireLatent(latentResult.data);
  await emit({
    phase: 'output', op: 'latent', name: '8 维场景潜向量',
    data: latent.slice()
  });
  const finalParams = paramsFromLatent(latent, features);
  await emit({
    phase: 'output', op: 'params', name: '场景参数映射',
    data: Object.entries(finalParams).map(([key, value]) => `${key}=${typeof value === 'number' ? +value.toFixed(4) : value}`)
  });
  return {
    prompt,
    seed,
    source: options.conceptImage
      ? 'concept+operators'
      : options.qwenScene
        ? diagnostics.modelProvider === 'remote'
          ? 'remote+operators'
          : 'qwen+operators'
        : options.templateScene
          ? 'template+operators'
          : diagnostics.inferenceUsed
            ? 'inference+operators'
            : 'operators',
    latencyMs: Date.now() - started + (options.qwenElapsedMs ?? 0) + (options.conceptElapsedMs ?? 0),
    params: finalParams,
    latent,
    scene,
    conceptImage: options.conceptImage,
    diagnostics,
    ...(options.collectSteps ? { steps } : {})
  };
}
