interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}
interface RemoteConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
  timeoutMs: number;
}
export interface LlmChatHandle {
  ask: (text: string) => Promise<string>;
  clear: () => void;
  count: () => number;
}
function el<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}
function shortModelName(model: string): string {
  const name = model.split(/[\/]/).pop() || model;
  return name.replace(/\.gguf$/i, '').replace(/^Qwen3\.5-4B-GLB-3D-Coder\.Q4_K_S$/i, 'qwen3.5-4b-coder (本地)');
}
function localReply(text: string): string | null {
  const q = text.trim();
  const l = q.toLowerCase().replace(/[\s\u3000]/g, '');
  if (/^(hi|hello|hey|你好|您好|嗨|哈喽|早上好|下午好|晚上好)$/.test(l)) {
    return '你好！这里是 nova3d 本地助手。mocode_1b 神经路由器已识别你的意图，简单问题我直接答，复杂问题会转给远程 4060 上的大模型。';
  }
  if (/^(你是谁|你是什么|介绍你自己|whoareyou|whatareyou)$/.test(l)) {
    return '我是三级助手：mocode_1b 神经意图路由（7 个分类器）→ 本地规则层 → 远程 4060 大模型（当前可在「远程模型配置」切换，如 qwen3.5-4b）。';
  }
  if (/^(帮助|help|怎么用|指令)$/.test(l)) {
    return 'Enter 发送、Shift+Enter 换行。mocode_1b 识别意图：问候/感谢等本地答，复杂问题自动转远程。输入「模型」可看当前远程模型。';
  }
  const expr = q.replace(/乘以|乘/g, '*').replace(/加上|加/g, '+')
    .replace(/减去|减/g, '-').replace(/除以|除/g, '/')
    .replace(/[＝=]/g, '').trim();
  if (/^[\d+\-*/().]+$/.test(expr) && /[+\-*/]/.test(expr)) {
    try {
      const value = Function(`"use strict";return (${expr})`)() as number;
      if (typeof value === 'number' && Number.isFinite(value)) return `${expr} = ${value}`;
    } catch {                }
  }
  return null;
}
const DEFAULT_REMOTE: RemoteConfig = {
  baseUrl: 'http://127.0.0.1:11436/v1',
  model: 'C:/Users/Administrator/Downloads/Qwen3.5-4B-GLB-3D-Coder.Q4_K_S.gguf',
  apiKey: '',
  timeoutMs: 240000
};
interface MocodeRoute {
  available: boolean;
  intent?: string;
  intentScore?: number;
  math?: string;
  muice?: string;
  summary: string;
}
async function detectRoute(text: string): Promise<MocodeRoute> {
  try {
    const response = await fetch('/api/mocode/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, key: 'intent' })
    });
    if (!response.ok) return { available: false, summary: '规则层' };
    const data = await response.json() as {
      results?: Record<string, { top?: { label: string; score: number } }>;
    };
    const top = data.results?.intent?.top;
    if (!top) return { available: false, summary: '规则层' };
    const intent = top.label;
    const intentScore = top.score;
    let muice = '';
    try {
      const r2 = await fetch('/api/mocode/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, key: 'muice' })
      });
      if (r2.ok) {
        const d2 = await r2.json() as {
          results?: Record<string, { top?: { label: string; score: number } }>;
        };
        muice = d2.results?.muice?.top?.label ?? '';
      }
    } catch {                }
    return {
      available: true, intent, intentScore, muice,
      summary: `${intent} ${(intentScore * 100).toFixed(0)}%${muice ? ` · ${muice}` : ''}`
    };
  } catch {
    return { available: false, summary: '规则层' };
  }
}
const LOCAL_INTENTS = new Set(['greeting', 'thanks', 'goodbye', 'compliment']);
function remoteConfigFromPage(): RemoteConfig {
  const url = (el<HTMLInputElement>('remote-url')?.value ?? '').trim();
  const model = (el<HTMLInputElement>('remote-model')?.value ?? '').trim();
  const apiKey = (el<HTMLInputElement>('remote-api-key')?.value ?? '').trim();
  const timeoutRaw = Number(el<HTMLInputElement>('remote-timeout')?.value ?? DEFAULT_REMOTE.timeoutMs);
  return {
    baseUrl: url || DEFAULT_REMOTE.baseUrl,
    model: model || DEFAULT_REMOTE.model,
    apiKey,
    timeoutMs: Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : DEFAULT_REMOTE.timeoutMs
  };
}
export function installLlmChat(): LlmChatHandle {
  const toggle = el<HTMLButtonElement>('llm-toggle');
  const panel = el<HTMLElement>('llm-panel');
  const toggleDot = el<HTMLElement>('llm-toggle-dot');
  const stateDot = el<HTMLElement>('llm-state-dot');
  const stateText = el<HTMLElement>('llm-state-text');
  const modelLabel = el<HTMLElement>('llm-model');
  const messagesBox = el<HTMLElement>('llm-messages');
  const input = el<HTMLTextAreaElement>('llm-input');
  const sendBtn = el<HTMLButtonElement>('llm-send');
  const clearBtn = el<HTMLButtonElement>('llm-clear');
  const closeBtn = el<HTMLButtonElement>('llm-close');
  if (!toggle || !panel || !messagesBox || !input || !sendBtn) {
    console.warn('[Nova3D] LLM 对话面板 DOM 不完整，跳过安装');
    return { ask: async () => '', clear: () => {}, count: () => 0 };
  }
  let history: ChatMessage[] = [];
  let busy = false;
  const setBusy = (value: boolean): void => {
    busy = value;
    sendBtn.disabled = value;
    input.disabled = value;
    sendBtn.textContent = value ? '生成中…' : '发送';
    const cls = value ? 'busy' : '';
    toggleDot?.classList.toggle('busy', value);
    stateDot?.classList.toggle('busy', value);
    if (stateText) stateText.textContent = value ? '生成中' : '就绪';
  };
  const setError = (message: string): void => {
    toggleDot?.classList.remove('busy');
    toggleDot?.classList.add('error');
    stateDot?.classList.remove('busy');
    stateDot?.classList.add('error');
    if (stateText) stateText.textContent = '错误';
    if (message) console.warn('[Nova3D] LLM 对话:', message);
  };
  const clearError = (): void => {
    toggleDot?.classList.remove('error');
    stateDot?.classList.remove('error');
  };
  const scrollBottom = (): void => {
    messagesBox.scrollTop = messagesBox.scrollHeight;
  };
  const createBubble = (role: 'user' | 'assistant' | 'error', text: string): {
    bubble: HTMLElement; setText: (value: string, caret?: boolean) => void;
  } => {
    const empty = messagesBox.querySelector('.llm-empty');
    if (empty) empty.remove();
    const row = document.createElement('div');
    row.className = 'llm-msg' + (role === 'user' ? ' user' : '');
    const avatar = document.createElement('div');
    avatar.className = 'llm-avatar';
    avatar.textContent = role === 'user' ? '我' : role === 'error' ? '!' : 'AI';
    const bubble = document.createElement('div');
    bubble.className = 'llm-bubble' + (role === 'error' ? ' llm-error' : '');
    bubble.textContent = text;
    row.append(avatar, bubble);
    messagesBox.append(row);
    scrollBottom();
    return {
      bubble,
      setText: (value: string, caret = false) => {
        bubble.textContent = value + (caret ? '\u200b' : '');
        if (caret) {
          const span = document.createElement('span');
          span.className = 'llm-caret';
          bubble.append(span);
        }
        scrollBottom();
      }
    };
  };
  const ask = async (text: string): Promise<string> => {
    const prompt = String(text ?? '').trim();
    if (!prompt || busy) return '';
    clearError();
    setBusy(true);
    createBubble('user', prompt);
    history.push({ role: 'user', content: prompt });
    const routeTag = el<HTMLElement>('llm-route-tag');
    let route: MocodeRoute = { available: false, summary: '规则层' };
    if (routeTag) routeTag.textContent = '路由 · mocode 检测中…';
    route = await detectRoute(prompt);
    if (routeTag) {
      routeTag.textContent = route.available ? `mocode: ${route.summary}` : 'mocode: 规则层兜底';
      routeTag.title = route.available
        ? `intent=${route.intent} (${((route.intentScore ?? 0) * 100).toFixed(1)}%)${route.muice ? ` · muice=${route.muice}` : ''}`
        : 'mocode_1b 未加载，使用本地规则层';
    }
    const localAnswer = localReply(prompt);
    const neuralLocal = route.available && route.intentScore !== undefined
      && route.intentScore >= 0.75 && LOCAL_INTENTS.has(route.intent ?? '');
    if (localAnswer !== null || neuralLocal) {
      const answer = localAnswer ?? '你好！我是 nova3d 助手。mocode 识别到这是一个问候，有什么可以帮你的吗？';
      const assistantBubble = createBubble('assistant', '');
      assistantBubble.setText(answer);
      history.push({ role: 'assistant', content: answer });
      if (stateText) stateText.textContent = route.available ? 'mocode 本地应答' : '本地应答';
      setTimeout(() => { if (!busy && stateText) stateText.textContent = '就绪'; }, 1200);
      setBusy(false);
      return answer;
    }
    const assistantBubble = createBubble('assistant', '');
    assistantBubble.setText('正在连接远程 VM…', true);
    let full = '';
    try {
      const response = await fetch('/api/llm/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          remote: remoteConfigFromPage(),
          temperature: 0.7,
          maxTokens: 1024
        })
      });
      if (!response.ok) {
        let detail = `HTTP ${response.status}`;
        try {
          const err = await response.json();
          if (err?.error) detail = String(err.error);
        } catch {                    }
        throw new Error(detail);
      }
      if (!response.body) throw new Error('服务端未返回流式响应');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let started = false;
      let serverError = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line.startsWith('data:')) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;
          let event: Record<string, unknown>;
          try {
            event = JSON.parse(raw);
          } catch {
            continue;
          }
          if (event.type === 'start') {
            const m = typeof event.model === 'string' ? event.model : '';
            if (m && modelLabel) modelLabel.textContent = shortModelName(m);
          } else if (event.type === 'delta') {
            const delta = typeof event.content === 'string' ? event.content : '';
            if (delta) {
              if (!started) { started = true; full = ''; }
              full += delta;
              assistantBubble.setText(full, true);
            }
          } else if (event.type === 'error') {
            serverError = typeof event.error === 'string' ? event.error : '远程 VM 推理失败';
          } else if (event.type === 'done') {
            if (typeof event.content === 'string' && event.content) full = event.content as string;
            const m = typeof event.model === 'string' ? event.model : '';
            if (m && modelLabel) modelLabel.textContent = shortModelName(m);
          }
        }
      }
      if (serverError) throw new Error(serverError);
      if (!full) throw new Error('远程 VM 返回空内容，请检查模型配置或服务状态');
      assistantBubble.setText(full);
      history.push({ role: 'assistant', content: full });
      return full;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      assistantBubble.setText(`请求失败：${message}`);
      assistantBubble.bubble.classList.add('llm-error');
      history = history.slice(0, -1);
      setError(message);
      return '';
    } finally {
      setBusy(false);
    }
  };
  const clear = (): void => {
    if (busy) return;
    history = [];
    messagesBox.innerHTML =
      '<div class="llm-empty">对话已清空。<br/>在「模型 → 远程模型配置」里设置 Base URL 与模型 ID；留空则使用服务端默认配置。</div>';
    clearError();
    if (stateText) stateText.textContent = '就绪';
  };
  toggle.addEventListener('click', () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    if (opening) input.focus();
  });
  closeBtn?.addEventListener('click', () => {
    panel.hidden = true;
  });
  clearBtn?.addEventListener('click', clear);
  sendBtn.addEventListener('click', () => {
    const value = input.value;
    if (!value.trim() || busy) return;
    input.value = '';
    void ask(value);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendBtn.click();
    }
  });
  (window as any).novaLlmChat = {
    ask,
    clear,
    count: () => history.length,
    open: () => { panel.hidden = false; input.focus(); }
  };
  return { ask, clear, count: () => history.length };
}
