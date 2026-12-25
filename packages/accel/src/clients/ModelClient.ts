import { stableFeature } from '@nova3d/core';
import { TieredCache } from '../cache/TieredCache';
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;
}
export interface ChatOptions {
  model?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  stream?: boolean;
  headers?: Record<string, string>;
}
export interface ChatUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}
export interface ChatResponse {
  content: string;
  model: string;
  usage?: ChatUsage;
  cached: boolean;
  elapsedMs: number;
}
export interface ModelClientOptions {
  baseUrl?: string;
  fetch?: (url: string, init?: unknown) => Promise<LikeResponse>;
  cache?: {
    maxEntries?: number;
    ttlMs?: number;
    maxSize?: number;
  };
  timeoutMs?: number;
  cacheEnabled?: boolean;
}
export interface LikeResponse {
  ok: boolean;
  status: number;
  headers: { get(name: string): string | null };
  json(): Promise<unknown>;
  text(): Promise<string>;
  body?: unknown;
}
interface OpenAIChoice {
  message?: { content?: string | null };
  delta?: { content?: string | null };
}
interface OpenAIChatResult {
  choices?: OpenAIChoice[];
  model?: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: { message?: string };
}
function defaultFetch(): (url: string, init?: unknown) => Promise<LikeResponse> {
  const g = globalThis as { fetch?: (url: string, init?: unknown) => Promise<LikeResponse> };
  if (typeof g.fetch !== 'function') {
    throw new Error('全局 fetch 不可用，请在 ModelClientOptions.fetch 注入适配实现');
  }
  return (url, init) => g.fetch!(url, init as never) as Promise<LikeResponse>;
}
export class ModelClient {
  readonly baseUrl: string;
  private readonly _fetch: (url: string, init?: unknown) => Promise<LikeResponse>;
  private readonly _cache: TieredCache<string, ChatResponse>;
  private readonly _timeoutMs: number;
  private readonly _cacheEnabled: boolean;
  constructor(options: ModelClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? 'http://127.0.0.1:1234').replace(/\/+$/, '');
    this._fetch = options.fetch ?? defaultFetch();
    this._timeoutMs = options.timeoutMs ?? 120000;
    this._cacheEnabled = options.cacheEnabled ?? true;
    this._cache = new TieredCache<string, ChatResponse>({
      maxEntries: options.cache?.maxEntries ?? 128,
      ttlMs: options.cache?.ttlMs ?? 10 * 60 * 1000,
      maxSize: options.cache?.maxSize ?? 0
    });
  }
  get cacheStats() {
    return this._cache.stats();
  }
  clearCache(): void {
    this._cache.clear();
  }
  static fingerprint(messages: readonly ChatMessage[], options: ChatOptions = {}): string {
    return stableFeature({
      messages,
      model: options.model ?? '',
      temperature: options.temperature ?? 1,
      topP: options.topP ?? 1,
      maxTokens: options.maxTokens ?? 0
    });
  }
  async health(): Promise<{ ok: boolean; modelLoaded: boolean; model: string | null }> {
    try {
      const response = await this._request('/health', { method: 'GET' });
      const data = await response.json() as { model_loaded?: boolean; model?: string | null };
      return { ok: true, modelLoaded: data.model_loaded === true, model: data.model ?? null };
    } catch {
      return { ok: false, modelLoaded: false, model: null };
    }
  }
  async chat(messages: readonly ChatMessage[], options: ChatOptions = {}): Promise<ChatResponse> {
    const key = ModelClient.fingerprint(messages, options);
    if (this._cacheEnabled) {
      const cached = this._cache.get(key);
      if (cached !== undefined) return { ...cached, cached: true };
    }
    const started = Date.now();
    const body = this._buildBody(messages, { ...options, stream: false });
    const response = await this._request('/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify(body)
    }, options.headers);
    const data = await response.json() as OpenAIChatResult;
    if (data.error?.message) throw new Error(`模型服务错误: ${data.error.message}`);
    const content = data.choices?.[0]?.message?.content ?? '';
    const result: ChatResponse = {
      content,
      model: data.model ?? options.model ?? 'local-model',
      usage: data.usage ? {
        promptTokens: data.usage.prompt_tokens ?? 0,
        completionTokens: data.usage.completion_tokens ?? 0,
        totalTokens: data.usage.total_tokens ?? 0
      } : undefined,
      cached: false,
      elapsedMs: Date.now() - started
    };
    if (this._cacheEnabled && content.length > 0) {
      this._cache.set(key, result, { weight: 1 });
    }
    return result;
  }
  async chatStream(
    messages: readonly ChatMessage[],
    onToken: (token: string) => void,
    options: ChatOptions = {}
  ): Promise<ChatResponse> {
    const key = ModelClient.fingerprint(messages, { ...options, stream: false });
    if (this._cacheEnabled) {
      const cached = this._cache.get(key);
      if (cached !== undefined) {
        for (const chunk of chunkString(cached.content, 24)) onToken(chunk);
        return { ...cached, cached: true };
      }
    }
    const started = Date.now();
    const body = this._buildBody(messages, { ...options, stream: true });
    const response = await this._request('/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify(body)
    }, options.headers);
    let content = '';
    let model = options.model ?? 'local-model';
    await this._consumeSSE(response, (line) => {
      if (!line.startsWith('data:')) return;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') return;
      try {
        const parsed = JSON.parse(payload) as OpenAIChatResult;
        if (parsed.model) model = parsed.model;
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          content += delta;
          onToken(delta);
        }
      } catch {
      }
    });
    const result: ChatResponse = {
      content,
      model,
      cached: false,
      elapsedMs: Date.now() - started
    };
    if (this._cacheEnabled && content.length > 0) {
      this._cache.set(key, result, { weight: 1 });
    }
    return result;
  }
  async models(): Promise<string[]> {
    const response = await this._request('/v1/models', { method: 'GET' });
    const data = await response.json() as { data?: Array<{ id: string }> };
    return (data.data ?? []).map((m) => m.id);
  }
  private _buildBody(messages: readonly ChatMessage[], options: ChatOptions): Record<string, unknown> {
    const body: Record<string, unknown> = { messages, stream: options.stream === true };
    if (options.model) body.model = options.model;
    if (options.temperature !== undefined) body.temperature = options.temperature;
    if (options.topP !== undefined) body.top_p = options.topP;
    if (options.maxTokens !== undefined) body.max_tokens = options.maxTokens;
    return body;
  }
  private async _request(
    path: string,
    init: { method: string; body?: string },
    headers?: Record<string, string>
  ): Promise<LikeResponse> {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), this._timeoutMs) : null;
    try {
      const response = await this._fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(headers ?? {}) },
        ...(controller ? { signal: controller.signal } : {})
      });
      if (!response.ok) {
        throw new Error(`模型服务返回 ${response.status}`);
      }
      return response;
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }
  private async _consumeSSE(response: LikeResponse, onLine: (line: string) => void): Promise<void> {
    const body = response.body as { getReader?: () => { read(): Promise<{ done: boolean; value?: Uint8Array }> } } | undefined;
    if (body?.getReader) {
      const reader = body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let index: number;
        while ((index = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, index).replace(/\r$/, '');
          buffer = buffer.slice(index + 1);
          onLine(line);
        }
      }
      if (buffer.trim()) onLine(buffer);
      return;
    }
    const text = await response.text();
    for (const line of text.split('\n')) onLine(line);
  }
}
function chunkString(value: string, size: number): string[] {
  const result: string[] = [];
  for (let i = 0; i < value.length; i += size) result.push(value.slice(i, i + size));
  return result;
}
