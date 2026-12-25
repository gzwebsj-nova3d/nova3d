import { enhanceGeneratedScene } from '../business/sceneTemplates';
import {
  isRecord, QWEN_SCENE_SYSTEM_PROMPT, QwenSceneError, requireRecord, requireString,
  SCENE_TOOL, parseGeneratedScene,
  type GeneratedScene, type QwenSceneClientOptions, type QwenSceneResult, type SceneEntry
} from '../data/sceneSchema';
export class QwenSceneClient {
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly apiKey?: string;
  private readonly timeoutMs: number;
  private readonly temperature: number;
  private readonly maxTokens: number;
  constructor(options: QwenSceneClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? process.env.NOVA_QWEN_URL ?? 'http://127.0.0.1:8080/v1').replace(/\/$/, '');
    this.model = options.model ?? process.env.NOVA_QWEN_MODEL ?? 'qwen3.5-4b';
    this.apiKey = options.apiKey ?? process.env.NOVA_QWEN_API_KEY;
    const timeoutMs = options.timeoutMs ?? Number(process.env.NOVA_QWEN_TIMEOUT_MS ?? 600_000);
    this.timeoutMs = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 600_000;
    this.temperature = options.temperature ?? 0.2;
    const maxTokens = options.maxTokens ?? Number(process.env.NOVA_QWEN_MAX_TOKENS ?? 3072);
    this.maxTokens = Number.isInteger(maxTokens) && maxTokens > 0 ? maxTokens : 3072;
  }
  private async postChat(body: Record<string, unknown>, headers: Record<string, string>, signal: AbortSignal): Promise<{ ok: boolean; status: number; text: string }> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify(body)
    });
    const text = await response.text();
    return { ok: response.ok, status: response.status, text };
  }
  private parseCompletion(payload: unknown, model: string): { scene: GeneratedScene; raw: string; model: string; finishReason: string | null; entry: SceneEntry } {
    const root = requireRecord(payload, 'Qwen 响应');
    const choices = root.choices;
    if (!Array.isArray(choices) || choices.length === 0) throw new QwenSceneError('Qwen 响应缺少 choices');
    const choice = requireRecord(choices[0], 'choices[0]');
    const message = requireRecord(choice.message, 'choices[0].message');
    const finishReason = typeof choice.finish_reason === 'string' ? choice.finish_reason : null;
    if (finishReason === 'length') throw new QwenSceneError('Qwen 输出被 token 上限截断');
    let content: string | null = null;
    let entry: SceneEntry = 'json_mode';
    if (Array.isArray(message.tool_calls)) {
      const call = message.tool_calls.find((item): item is Record<string, unknown> => isRecord(item) && isRecord(item.function) && typeof (item.function as Record<string, unknown>).arguments === 'string');
      const args = call ? (call.function as Record<string, unknown>).arguments as string : '';
      if (args.trim()) {
        content = args;
        entry = 'function_call';
      }
    }
    if (content === null) {
      content = requireString(message.content, 'choices[0].message.content');
    }
    return {
      scene: enhanceGeneratedScene(parseGeneratedScene(content)),
      raw: content.slice(0, 4000),
      model: typeof root.model === 'string' ? root.model : model,
      finishReason,
      entry
    };
  }
  async generate(prompt: string, options: { signal?: AbortSignal } = {}): Promise<QwenSceneResult> {
    if (typeof prompt !== 'string' || !prompt.trim()) throw new Error('场景关键字不能为空');
    if (Buffer.byteLength(prompt, 'utf8') > 2047) throw new Error('场景关键字超过 2047 字节');
    if (options.signal?.aborted) throw new Error('Qwen 场景生成已取消');
    const started = Date.now();
    const controller = new AbortController();
    const onAbort = (): void => controller.abort();
    options.signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
      const baseBody = {
        model: this.model,
        messages: [
          { role: 'system', content: QWEN_SCENE_SYSTEM_PROMPT },
          { role: 'user', content: prompt.trim() }
        ],
        temperature: this.temperature,
        max_tokens: this.maxTokens,
        chat_template_kwargs: { enable_thinking: false }
      };
      let outcome = await this.postChat({
        ...baseBody,
        tools: [SCENE_TOOL],
        tool_choice: 'required'
      }, headers, controller.signal);
      if (!outcome.ok) {
        outcome = await this.postChat({
          ...baseBody,
          response_format: { type: 'json_object' }
        }, headers, controller.signal);
        if (!outcome.ok) {
          const { chat_template_kwargs: _unsupported, ...plainBody } = baseBody;
          outcome = await this.postChat({
            ...plainBody,
            response_format: { type: 'json_object' }
          }, headers, controller.signal);
          if (!outcome.ok) throw new QwenSceneError(`Qwen 服务返回 HTTP ${outcome.status}`, outcome.status, outcome.text.slice(0, 1000));
        }
      }
      let payload: unknown;
      try {
        payload = JSON.parse(outcome.text);
      } catch {
        throw new QwenSceneError('Qwen 服务返回了无效 JSON', outcome.status, outcome.text.slice(0, 1000));
      }
      const completion = this.parseCompletion(payload, this.model);
      return { ...completion, elapsedMs: Date.now() - started };
    } catch (error) {
      if (error instanceof QwenSceneError) throw error;
      if (controller.signal.aborted) {
        throw new QwenSceneError(options.signal?.aborted ? 'Qwen 场景生成已取消' : `Qwen 请求超时（${this.timeoutMs}ms）`);
      }
      throw new QwenSceneError(error instanceof Error ? error.message : String(error));
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', onAbort);
    }
  }
}
