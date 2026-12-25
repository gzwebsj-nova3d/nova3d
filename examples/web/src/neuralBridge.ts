import {
  tensor,
  TextTo3DModel,
  ImageTo3DModel,
  decodeShapeCode,
  encodeText,
  keywordColor,
  keywordScale,
  specToGLB,
  refineGeometry,
  IMG_SIZE,
  MAX_TOKENS,
  SHAPE_TYPES,
  type ShapeSpec,
  type DdpdmRefineOptions,
} from '../../../packages/neural3d/src/browser';
type DiagNumbers = Pick<
  import('../../../packages/neural3d/src/geometry/ddpdmField').DdpdmRefineDiagnostics,
  'steps' | 'N0' | 'N1' | 'fused' | 'split' | 'Vo' | 'K' | 'gamma' | 'surfaceParticles' | 'split1' | 'split2'
>;
const SHAPE_TYPE_LABEL: Record<string, string> = Object.fromEntries(
  (SHAPE_TYPES as readonly string[]).map((t) => [t, t])
);
interface WeightPayload {
  format: string;
  architecture?: { model: string; config: Record<string, number> };
  params: Record<string, { shape: number[]; data: number[] }>;
}
interface NeuralOptions {
  loadModel: (source: ArrayBuffer | string) => Promise<void>;
}
interface NeuralState {
  ready: boolean;
  busy: boolean;
  mode: 'text' | 'image' | null;
  input: string;
  parts: Array<{ type: string; color: [number, number, number]; scale: [number, number, number] }>;
  triangles: number;
  vertices: number;
  ms: number;
  ddpdm: boolean;
  diagnostics: Record<string, number> | null;
  error: string | null;
}
const WEIGHT_BASE = './neural3d/';
export function installNeuralPanel(options: NeuralOptions) {
  const panel = document.getElementById('neural-panel');
  const toggle = document.getElementById('neural-toggle');
  const toggleDot = document.getElementById('neural-toggle-dot');
  const textInput = document.getElementById('neural-text') as HTMLInputElement | null;
  const fileInput = document.getElementById('neural-image') as HTMLInputElement | null;
  const genBtn = document.getElementById('neural-generate') as HTMLButtonElement | null;
  const foldBtn = document.getElementById('neural-fold') as HTMLButtonElement | null;
  const closeBtn = document.getElementById('neural-close') as HTMLButtonElement | null;
  const body = document.getElementById('neural-body');
  const status = document.getElementById('neural-status');
  const stateDot = document.getElementById('neural-state-dot');
  const fileName = document.getElementById('neural-image-name');
  const settings = document.getElementById('neural-settings');
  const ddpdmCheck = document.getElementById('neural-ddpdm') as HTMLInputElement | null;
  if (!panel || !toggle || !textInput || !fileInput || !genBtn || !status || !body) {
    console.warn('[neural3d] 页面缺少推理面板节点，跳过挂载');
    return null;
  }
  let textModel: TextTo3DModel | null = null;
  let imageModel: ImageTo3DModel | null = null;
  let busy = false;
  let lastMode: 'text' | 'image' | null = null;
  let lastInput = '';
  let lastSpec: ShapeSpec | null = null;
  let lastTriangles = 0;
  let lastVertices = 0;
  let lastMs = 0;
  let lastError: string | null = null;
  let lastDiagnostics: DiagNumbers | null = null;
  function setStatus(text: string, kind: 'idle' | 'busy' | 'ok' | 'error' = 'idle') {
    status!.textContent = text;
    status!.dataset.kind = kind;
    if (stateDot) stateDot.textContent = kind === 'busy' ? '生成中…' : kind === 'ok' ? '完成' : kind === 'error' ? '失败' : '待命';
    if (toggleDot) toggleDot.dataset.kind = kind;
  }
  function openPanel(v: boolean) {
    panel!.hidden = !v;
    if (v) {
      const llmPanel = document.getElementById('llm-panel');
      if (llmPanel) llmPanel.hidden = true;
    }
  }
  toggle.addEventListener('click', () => openPanel(panel!.hidden));
  closeBtn?.addEventListener('click', () => openPanel(false));
  function num(id: string, fallback: number): number {
    const el = document.getElementById(id) as HTMLInputElement | null;
    const v = el ? Number(el.value) : NaN;
    return Number.isFinite(v) ? v : fallback;
  }
  function syncSliderLabels() {
    for (const [id, digits] of [['neural-steps', 0], ['neural-density', 0], ['neural-size', 3], ['neural-amplitude', 2]] as const) {
      const el = document.getElementById(id + '-val');
      if (el) el.textContent = num(id, 0).toFixed(digits);
    }
    if (settings) settings.dataset.off = String(!(ddpdmEnabled()));
  }
  function ddpdmEnabled(): boolean { return ddpdmCheck?.checked === true; }
  for (const id of ['neural-steps', 'neural-density', 'neural-size', 'neural-amplitude']) {
    document.getElementById(id)?.addEventListener('input', syncSliderLabels);
  }
  ddpdmCheck?.addEventListener('change', syncSliderLabels);
  syncSliderLabels();
  function refineOptions(): DdpdmRefineOptions {
    return {
      enabled: ddpdmEnabled(),
      steps: num('neural-steps', 10),
      detailDensity: num('neural-density', 48),
      detailSize: num('neural-size', 0.085),
      amplitude: num('neural-amplitude', 0.35),
      partDomain: true,
      surfaceField: true,
    };
  }
  async function weights(name: string): Promise<WeightPayload> {
    const res = await fetch(WEIGHT_BASE + name + '.json', { cache: 'force-cache' });
    if (!res.ok) throw new Error(`权重加载失败 ${name}.json（HTTP ${res.status}）`);
    const payload = await res.json() as WeightPayload;
    if (payload.format !== 'nova3d-neural3d-weights') throw new Error(`${name}.json 不是 neural3d 权重`);
    return payload;
  }
  async function getTextModel(): Promise<TextTo3DModel> {
    if (!textModel) {
      setStatus('首次加载文生3D权重…', 'busy');
      const payload = await weights('text');
      const m = new TextTo3DModel(payload.architecture?.config as ConstructorParameters<typeof TextTo3DModel>[0]);
      m.loadStateDict(payload.params);
      m.eval();
      textModel = m;
    }
    return textModel;
  }
  async function getImageModel(): Promise<ImageTo3DModel> {
    if (!imageModel) {
      setStatus('首次加载图生3D权重…', 'busy');
      const payload = await weights('image');
      const m = new ImageTo3DModel(payload.architecture?.config as ConstructorParameters<typeof ImageTo3DModel>[0]);
      m.loadStateDict(payload.params);
      m.eval();
      imageModel = m;
    }
    return imageModel;
  }
  function foregroundColor(rgb: Float64Array): [number, number, number] {
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < rgb.length; i += 3) {
      const lum = 0.3 * rgb[i] + 0.59 * rgb[i + 1] + 0.11 * rgb[i + 2];
      if (lum > 0.12) { r += rgb[i]; g += rgb[i + 1]; b += rgb[i + 2]; n++; }
    }
    return n ? [r / n, g / n, b / n] : [0.6, 0.6, 0.6];
  }
  async function imageInput(file: File): Promise<{ input: ReturnType<typeof tensor>; rgb: Float64Array }> {
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = IMG_SIZE;
      canvas.height = IMG_SIZE;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('浏览器不支持 2D canvas');
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, IMG_SIZE, IMG_SIZE);
      ctx.drawImage(bitmap, 0, 0, IMG_SIZE, IMG_SIZE);
      const rgba = ctx.getImageData(0, 0, IMG_SIZE, IMG_SIZE).data;
      const rgb = new Float64Array(IMG_SIZE * IMG_SIZE * 3);
      const data = new Float64Array(3 * IMG_SIZE * IMG_SIZE);
      for (let y = 0; y < IMG_SIZE; y++) {
        for (let x = 0; x < IMG_SIZE; x++) {
          const pi = y * IMG_SIZE + x;
          for (let c = 0; c < 3; c++) {
            const v = rgba[pi * 4 + c] / 255;
            rgb[pi * 3 + c] = v;
            data[c * IMG_SIZE * IMG_SIZE + pi] = v;
          }
        }
      }
      return { input: tensor(data, [1, 3, IMG_SIZE, IMG_SIZE]), rgb };
    } finally {
      bitmap.close?.();
    }
  }
  async function pushToScene(spec: ShapeSpec, mode: 'text' | 'image', input: string, ms: number) {
    const refine = refineOptions();
    const glb = specToGLB(spec, mode === 'text' ? 'Neural3D-Text' : 'Neural3D-Image', refine.enabled ? refine : undefined);
    const bytes = glb.bytes;
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    await options.loadModel(buffer);
    lastMode = mode;
    lastInput = input;
    lastSpec = spec;
    lastTriangles = glb.triangles;
    lastVertices = glb.vertices;
    lastMs = ms;
    lastError = null;
    let diag: DiagNumbers | null = null;
    if (refine.enabled) {
      diag = refineGeometry(spec, refine).diagnostics;
      lastDiagnostics = diag;
    } else {
      lastDiagnostics = null;
    }
    const names = spec.parts.length
      ? spec.parts.map((p) => `${SHAPE_TYPE_LABEL[p.type] ?? p.type}(${p.scale.map((v) => v.toFixed(1)).join(',')})`).join(' · ')
      : '无有效形状';
    const ddpdmText = refine.enabled && diag
      ? ` · DDPDM 融合${diag.fused}/分裂${diag.split} · 粒子${diag.surfaceParticles}`
      : '';
    setStatus(`已生成并加载：${names} · ${glb.triangles} 面 · ${ms}ms${ddpdmText}`, 'ok');
  }
  function setBusy(v: boolean) {
    busy = v;
    genBtn!.disabled = v;
    textInput!.disabled = v;
    fileInput!.disabled = v;
  }
  async function runText(raw: string) {
    const text = raw.trim();
    if (!text) { setStatus('请输入文字描述', 'error'); return false; }
    if (busy) return false;
    setBusy(true);
    const t0 = performance.now();
    try {
      const m = await getTextModel();
      setStatus('正在推理文字 → 形状码…', 'busy');
      const out = m.forward(tensor(encodeText(text), [1, MAX_TOKENS]));
      const spec = decodeShapeCode(out.data);
      const color = keywordColor(text);
      const scale = keywordScale(text);
      for (const part of spec.parts) {
        if (color) part.color = color;
        part.scale = scale;
      }
      await pushToScene(spec, 'text', text, Math.round(performance.now() - t0));
      return true;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      setStatus(`推理失败：${lastError}`, 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function runImage(file: File) {
    if (busy) return false;
    setBusy(true);
    const t0 = performance.now();
    try {
      const m = await getImageModel();
      setStatus('正在提取图像特征…', 'busy');
      const { input, rgb } = await imageInput(file);
      setStatus('正在推理图像 → 形状码…', 'busy');
      const out = m.forward(input);
      const spec = decodeShapeCode(out.data);
      const fg = foregroundColor(rgb);
      for (const part of spec.parts) part.color = fg;
      await pushToScene(spec, 'image', file.name, Math.round(performance.now() - t0));
      return true;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      setStatus(`推理失败：${lastError}`, 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }
  genBtn.addEventListener('click', () => {
    const file = fileInput.files?.[0];
    if (file) void runImage(file);
    else void runText(textInput.value);
  });
  textInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); void runText(textInput.value); }
  });
  fileInput.addEventListener('change', () => {
    if (fileName) fileName.textContent = fileInput.files?.[0]?.name ?? '未选择图片（将使用文字描述生成）';
    if (fileInput.files?.[0]) setStatus('已选择图片，点击「生成」进行图生3D', 'idle');
  });
  foldBtn?.addEventListener('click', () => {
    const folded = body.hasAttribute('hidden');
    if (folded) body.removeAttribute('hidden'); else body.setAttribute('hidden', '');
    if (foldBtn) foldBtn.textContent = folded ? '−' : '+';
  });
  const api = {
    state: (): NeuralState => ({
      ready: !!textModel || !!imageModel,
      busy,
      mode: lastMode,
      input: lastInput,
      parts: (lastSpec?.parts ?? []).map((p) => ({ type: SHAPE_TYPE_LABEL[p.type] ?? p.type, color: p.color, scale: p.scale })),
      triangles: lastTriangles,
      vertices: lastVertices,
      ms: lastMs,
      ddpdm: ddpdmEnabled(),
      diagnostics: lastDiagnostics,
      error: lastError
    }),
    generateText: (text: string) => runText(text),
    generateImage: (file: File) => runImage(file),
    generateImageFromRGBA: async (rgba: Uint8ClampedArray, name = 'input.png') => {
      const canvas = document.createElement('canvas');
      canvas.width = IMG_SIZE; canvas.height = IMG_SIZE;
      const ctx = canvas.getContext('2d')!;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer as ArrayBuffer), IMG_SIZE, IMG_SIZE), 0, 0);
      const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
      return runImage(new File([blob], name, { type: 'image/png' }));
    },
    open: openPanel,
    panel
  };
  (window as unknown as Record<string, unknown>).__novaNeural = api;
  setStatus('待命 · 输入文字或选择图片', 'idle');
  return api;
}
