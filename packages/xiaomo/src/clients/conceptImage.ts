export interface ConceptImageOptions {
  baseUrl: string;
  modelName: string;
  clipName: string;
  vaeName: string;
  loraName: string;
  strength: number;
  steps: number;
  size: number;
  timeoutMs: number;
}
export interface ConceptImageResult {
  data: Uint8Array;
  mimeType: string;
  filename: string;
  promptId: string;
  elapsedMs: number;
  modelName: string;
  loraName: string;
  seed: number;
}
export interface QwenImage3DWorkflowOptions {
  prompt: string;
  seed: number;
  modelName: string;
  clipName: string;
  vaeName: string;
  loraName: string;
  strength: number;
  steps: number;
  size: number;
  filenamePrefix: string;
}
export function buildQwenImage3DWorkflow(options: QwenImage3DWorkflowOptions): Record<string, { class_type: string; inputs: Record<string, unknown> }> {
  return {
    '1': {
      class_type: 'UNETLoader',
      inputs: { unet_name: options.modelName, weight_dtype: 'default' }
    },
    '2': {
      class_type: 'CLIPLoader',
      inputs: { clip_name: options.clipName, type: 'qwen_image', device: 'default' }
    },
    '3': {
      class_type: 'VAELoader',
      inputs: { vae_name: options.vaeName }
    },
    '4': {
      class_type: 'LoraLoaderModelOnly',
      inputs: {
        model: ['1', 0],
        lora_name: options.loraName,
        strength_model: options.strength
      }
    },
    '5': {
      class_type: 'TextEncodeQwenImage21',
      inputs: {
        clip: ['2', 0],
        prompt: `3D, ${options.prompt.trim()}`,
        negative_prompt: '',
        resolution: options.size
      }
    },
    '6': {
      class_type: 'EmptyLatentImage',
      inputs: { width: options.size, height: options.size, batch_size: 1 }
    },
    '7': {
      class_type: 'KSampler',
      inputs: {
        model: ['4', 0],
        positive: ['5', 0],
        negative: ['5', 1],
        latent_image: ['6', 0],
        seed: options.seed,
        steps: options.steps,
        cfg: 1,
        sampler_name: 'euler',
        scheduler: 'simple',
        denoise: 1
      }
    },
    '8': {
      class_type: 'VAEDecode',
      inputs: { samples: ['7', 0], vae: ['3', 0] }
    },
    '9': {
      class_type: 'SaveImage',
      inputs: { images: ['8', 0], filename_prefix: options.filenamePrefix }
    }
  };
}
function requireHttpUrl(value: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error('ComfyUI Base URL 必须是有效的 HTTP(S) 地址');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('ComfyUI Base URL 必须是有效的 HTTP(S) 地址');
  }
  return parsed;
}
function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason ?? new Error('ComfyUI 请求已超时'));
    }, { once: true });
  });
}
async function readJson(response: Response, context: string): Promise<any> {
  const text = await response.text();
  if (!response.ok) throw new Error(`${context}返回 HTTP ${response.status}: ${text.slice(0, 500)}`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${context}返回了无效 JSON`);
  }
}
export class ComfyUIConceptClient {
  private readonly options: ConceptImageOptions;
  constructor(options: ConceptImageOptions) {
    this.options = options;
    requireHttpUrl(options.baseUrl);
  }
  async generate(prompt: string, seed: number): Promise<ConceptImageResult> {
    const started = Date.now();
    const baseUrl = requireHttpUrl(this.options.baseUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new Error('ComfyUI 概念图生成超时')), this.options.timeoutMs);
    const signal = controller.signal;
    const promptId = `nova3d-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const filenamePrefix = `nova3d/concept-${seed >>> 0}`;
    try {
      const workflow = buildQwenImage3DWorkflow({
        prompt,
        seed: seed >>> 0,
        modelName: this.options.modelName,
        clipName: this.options.clipName,
        vaeName: this.options.vaeName,
        loraName: this.options.loraName,
        strength: this.options.strength,
        steps: this.options.steps,
        size: this.options.size,
        filenamePrefix
      });
      const promptResponse = await fetch(new URL('/prompt', baseUrl), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: workflow, client_id: promptId }),
        signal
      });
      const queued = await readJson(promptResponse, 'ComfyUI 队列');
      if (queued?.error) throw new Error(`ComfyUI 工作流错误: ${String(queued.error)}`);
      if (typeof queued?.prompt_id !== 'string') throw new Error('ComfyUI 队列响应缺少 prompt_id');
      const remotePromptId = queued.prompt_id;
      let output: { filename: string; subfolder?: string; type?: string } | undefined;
      while (!output) {
        const historyResponse = await fetch(new URL(`/history/${encodeURIComponent(remotePromptId)}`, baseUrl), { signal });
        const history = await readJson(historyResponse, 'ComfyUI 历史');
        const entry = history?.[remotePromptId];
        if (entry?.status?.completed && !entry?.outputs) {
          throw new Error('ComfyUI 工作流已完成，但没有输出节点');
        }
        for (const nodeOutput of Object.values(entry?.outputs ?? {}) as any[]) {
          const image = nodeOutput?.images?.[0];
          if (image && typeof image.filename === 'string') {
            output = image;
            break;
          }
        }
        if (!output) await delay(1000, signal);
      }
      const viewUrl = new URL('/view', baseUrl);
      viewUrl.searchParams.set('filename', output.filename);
      viewUrl.searchParams.set('subfolder', output.subfolder ?? '');
      viewUrl.searchParams.set('type', output.type ?? 'output');
      const imageResponse = await fetch(viewUrl, { signal });
      if (!imageResponse.ok) throw new Error(`ComfyUI 图片下载返回 HTTP ${imageResponse.status}`);
      const mimeType = imageResponse.headers.get('content-type')?.split(';')[0] ?? '';
      if (!mimeType.startsWith('image/')) throw new Error('ComfyUI 输出不是图片');
      const data = new Uint8Array(await imageResponse.arrayBuffer());
      if (data.byteLength === 0) throw new Error('ComfyUI 返回了空图片');
      if (data.byteLength > 25 * 1024 * 1024) throw new Error('ComfyUI 返回图片超过 25 MB');
      return {
        data,
        mimeType,
        filename: output.filename,
        promptId: remotePromptId,
        elapsedMs: Date.now() - started,
        modelName: this.options.modelName,
        loraName: this.options.loraName,
        seed: seed >>> 0
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw new Error('ComfyUI 概念图生成超时');
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}
