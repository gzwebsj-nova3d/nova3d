import {
  type Node,
  type WebGLRenderer
} from '@nova3d/engine';
import { loadGltf, type LoadedGltf } from './gltfLoader';
import { buildSceneGlb } from './gltfExporter';
import { exportSceneAs, type CadExportFormat } from './cadExporter';
type GalleryKind = 'model' | 'page' | 'image' | 'other';
interface GalleryItem {
  name: string;
  url: string;
  kind: GalleryKind;
  bytes: number;
  mtimeMs: number;
}
interface CompositionEntry {
  model: LoadedGltf;
  name: string;
  row: HTMLDivElement;
  xInput: HTMLInputElement;
  zInput: HTMLInputElement;
  scaleInput: HTMLInputElement;
}
export interface GalleryPanelOptions {
  renderer: WebGLRenderer;
  sceneRoot: Node;
  loadSingle: (source: string | ArrayBuffer) => Promise<void>;
  notify: (message: string, isError?: boolean) => void;
}
const KIND_LABEL: Record<GalleryKind, string> = {
  model: '模型',
  page: '页面',
  image: '图片',
  other: '文件'
};
function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}
function formatTime(mtimeMs: number): string {
  const date = new Date(mtimeMs);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}
function miniButton(label: string, danger = false): HTMLButtonElement {
  const button = el('button', danger ? 'mini-btn danger' : 'mini-btn');
  button.type = 'button';
  button.textContent = label;
  return button;
}
export function setupGalleryPanel(options: GalleryPanelOptions): void {
  const gallerySettings = document.getElementById('gallery-settings') as HTMLDetailsElement | null;
  const galleryRefresh = document.getElementById('gallery-refresh') as HTMLButtonElement | null;
  const galleryCount = document.getElementById('gallery-count') as HTMLSpanElement | null;
  const galleryList = document.getElementById('gallery-list') as HTMLDivElement | null;
  const composeList = document.getElementById('compose-list') as HTMLDivElement | null;
  const composeClear = document.getElementById('compose-clear') as HTMLButtonElement | null;
  const composeExport = document.getElementById('compose-export') as HTMLButtonElement | null;
  const composeBlender = document.getElementById('compose-blender') as HTMLButtonElement | null;
  if (!gallerySettings || !galleryRefresh || !galleryCount || !galleryList || !composeList || !composeClear || !composeExport) {
    throw new Error('找不到作品库/组装面板元素');
  }
  const exportButton = composeExport;
  const refreshButton = galleryRefresh;
  const countLabel = galleryCount;
  const listEl = galleryList;
  const composeEl = composeList;
  const clearButton = composeClear;
  const composition: CompositionEntry[] = [];
  const EXPORT_SKIP = new Set(['GeneratedGround', 'PerspectiveGridMinor', 'PerspectiveGridMajor', 'AxisX', 'AxisY', 'AxisZ']);
  function buildCurrentSceneGlb(): ReturnType<typeof buildSceneGlb> {
    return buildSceneGlb(options.sceneRoot, (mesh) => EXPORT_SKIP.has(mesh.name));
  }
  function triggerDownload(buffer: ArrayBuffer, filename: string, mime = 'model/gltf-binary'): void {
    const url = URL.createObjectURL(new Blob([buffer], { type: mime }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function exportScene(): Promise<void> {
    exportButton.disabled = true;
    const formatSelect = document.getElementById('compose-export-format') as HTMLSelectElement | null;
    const format = (formatSelect?.value ?? 'glb') as 'glb' | CadExportFormat;
    options.notify(`正在导出场景 ${format.toUpperCase()}…`);
    try {
      if (format === 'glb') {
        const result = buildCurrentSceneGlb();
        const filename = `nova3d-scene-${Date.now()}.glb`;
        triggerDownload(result.glb, filename);
        const response = await fetch('/api/save-glb', { method: 'POST', body: result.glb });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` })) as { error?: string };
          throw new Error(payload.error ?? `HTTP ${response.status}`);
        }
        const saved = await response.json() as { url: string; bytes: number };
        void saved;
        const suffix = result.warnings.length > 0 ? `（注意：${result.warnings[0]}）` : '';
        options.notify(
          `已导出 ${filename}（${result.stats.nodes} 节点 / ${Math.floor(result.stats.triangles)} 三角面 / ${formatBytes(result.stats.bytes)}）并已存入作品库${suffix}`
        );
        void refreshGallery();
        return;
      }
      const result = exportSceneAs(options.sceneRoot, format, (mesh) => EXPORT_SKIP.has(mesh.name));
      triggerDownload(result.main, result.mainName, result.mainMime);
      if (result.mtl && result.mtlName) triggerDownload(new TextEncoder().encode(result.mtl).buffer as ArrayBuffer, result.mtlName, 'text/plain');
      options.notify(
        `已导出 ${result.mainName}（${result.stats.objects} 对象 / ${Math.floor(result.stats.triangles)} 三角面 / ${formatBytes(result.stats.bytes)}）${format === 'dae' ? '，SketchUp 可直接导入' : ''}`
      );
    } catch (error) {
      options.notify(`导出失败：${error instanceof Error ? error.message : String(error)}`, true);
    } finally {
      exportButton.disabled = false;
    }
  }
  async function pushToBlender(): Promise<void> {
    if (!composeBlender) {
      options.notify('找不到「导出到 Blender」按钮', true);
      return;
    }
    composeBlender.disabled = true;
    options.notify('正在导出场景并推送到 Blender 5.3…');
    try {
      const result = buildCurrentSceneGlb();
      const glbBytes = new Uint8Array(result.glb);
      const response = await fetch('/api/blender/push?name=' + encodeURIComponent('Nova3D 场景'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: glbBytes
      });
      const payload = await response.json().catch(() => ({})) as { ok?: boolean; error?: string; bytes?: number; port?: number; ack?: { ok?: boolean; objects?: number; message?: string } | null; warning?: string };
      if (!response.ok || payload.ok === false) {
        throw new Error(payload.error ?? `HTTP ${response.status}`);
      }
      const ackNote = payload.warning
        ? `（${payload.warning}）`
        : payload.ack?.message
          ? `——Blender 回执：${payload.ack.message}`
          : '';
      options.notify(
        `已推送到 Blender 5.3（${result.stats.nodes} 节点 / ${Math.floor(result.stats.triangles)} 三角面 / ${formatBytes(glbBytes.byteLength)}）${ackNote}`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      options.notify(
        `推送 Blender 失败：${message}。请确认 Blender 已启动、Nova3D Bridge 插件已启用，且「桥接服务」面板里服务已启动（默认端口 9571）。`,
        true
      );
    } finally {
      composeBlender.disabled = false;
    }
  }
  function applyTransform(entry: CompositionEntry): void {
    const x = Number(entry.xInput.value);
    const z = Number(entry.zInput.value);
    const scale = Number(entry.scaleInput.value);
    entry.model.root.transform.setPosition(
      Number.isFinite(x) ? x : 0,
      0,
      Number.isFinite(z) ? z : 0
    );
    entry.model.root.transform.setScale(Number.isFinite(scale) && scale > 0 ? scale : 1);
  }
  function removeEntry(entry: CompositionEntry): void {
    options.sceneRoot.remove(entry.model.root);
    entry.model.dispose();
    entry.row.remove();
    const index = composition.indexOf(entry);
    if (index >= 0) composition.splice(index, 1);
  }
  function clearComposition(): void {
    for (const entry of [...composition]) removeEntry(entry);
  }
  async function addToComposition(item: GalleryItem, trigger: HTMLButtonElement): Promise<void> {
    trigger.disabled = true;
    options.notify(`正在把「${item.name}」加入组合…`);
    try {
      const model = await loadGltf(item.url, options.renderer);
      const slot = composition.length;
      const angle = ((slot - 1) * Math.PI) / 3;
      const radius = 4.5;
      const x = slot === 0 ? 0 : Math.cos(angle) * radius;
      const z = slot === 0 ? 0 : Math.sin(angle) * radius;
      model.root.transform.setPosition(x, 0, z);
      model.root.transform.setScale(1);
      options.sceneRoot.add(model.root);
      const row = el('div', 'compose-row');
      const name = el('span', 'c-name');
      name.textContent = item.name;
      name.title = item.name;
      const xInput = el('input');
      xInput.type = 'number';
      xInput.step = '0.5';
      xInput.value = x.toFixed(1);
      const zInput = el('input');
      zInput.type = 'number';
      zInput.step = '0.5';
      zInput.value = z.toFixed(1);
      const scaleInput = el('input');
      scaleInput.type = 'number';
      scaleInput.step = '0.05';
      scaleInput.min = '0.05';
      scaleInput.value = '1';
      const removeButton = miniButton('移除', true);
      removeButton.addEventListener('click', () => removeEntry(entry));
      row.append(name, xInput, zInput, scaleInput, removeButton);
      composeEl.append(row);
      const entry: CompositionEntry = { model, name: item.name, row, xInput, zInput, scaleInput };
      for (const input of [xInput, zInput, scaleInput]) {
        input.addEventListener('change', () => applyTransform(entry));
      }
      composition.push(entry);
      options.notify(`已加入组合（第 ${composition.length} 件）：${item.name}`);
    } catch (error) {
      options.notify(`加入组合失败：${error instanceof Error ? error.message : String(error)}`, true);
    } finally {
      trigger.disabled = false;
    }
  }
  function buildRow(item: GalleryItem): HTMLDivElement {
    const row = el('div', 'gallery-row');
    const kind = el('span', `g-kind ${item.kind}`);
    kind.textContent = KIND_LABEL[item.kind] ?? item.kind;
    const name = el('span', 'g-name');
    name.textContent = item.name;
    name.title = `${item.name} · ${formatTime(item.mtimeMs)}`;
    const meta = el('span', 'g-meta');
    meta.textContent = formatBytes(item.bytes);
    row.append(kind, name, meta);
    if (item.kind === 'model') {
      const loadButton = miniButton('加载');
      loadButton.addEventListener('click', () => {
        loadButton.disabled = true;
        options.loadSingle(item.url)
          .catch((error) => options.notify(`加载失败：${error instanceof Error ? error.message : String(error)}`, true))
          .finally(() => { loadButton.disabled = false; });
      });
      const composeButton = miniButton('+组合');
      composeButton.addEventListener('click', () => void addToComposition(item, composeButton));
      row.append(loadButton, composeButton);
    }
    const openAnchor = el('a', 'mini-btn');
    openAnchor.href = item.url;
    openAnchor.target = '_blank';
    openAnchor.rel = 'noreferrer';
    openAnchor.textContent = item.kind === 'model' ? '⬇' : '打开';
    if (item.kind === 'model') openAnchor.download = item.name;
    row.append(openAnchor);
    const deleteButton = miniButton('删', true);
    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(`确定删除「${item.name}」？此操作不可恢复。`)) return;
      deleteButton.disabled = true;
      try {
        const response = await fetch(`/api/gallery?name=${encodeURIComponent(item.name)}`, { method: 'DELETE' });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` })) as { error?: string };
          throw new Error(payload.error ?? `HTTP ${response.status}`);
        }
        options.notify(`已删除 ${item.name}`);
        void refreshGallery();
      } catch (error) {
        options.notify(`删除失败：${error instanceof Error ? error.message : String(error)}`, true);
      } finally {
        deleteButton.disabled = false;
      }
    });
    row.append(deleteButton);
    return row;
  }
  async function refreshGallery(): Promise<void> {
    refreshButton.disabled = true;
    try {
      const response = await fetch('/api/gallery');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json() as { items: GalleryItem[] };
      listEl.replaceChildren(...result.items.map(buildRow));
      const models = result.items.filter((item) => item.kind === 'model').length;
      countLabel.textContent = `${result.items.length} 个文件 · ${models} 个模型`;
    } catch (error) {
      listEl.replaceChildren();
      countLabel.textContent = '';
      options.notify(`作品库读取失败：${error instanceof Error ? error.message : String(error)}`, true);
    } finally {
      refreshButton.disabled = false;
    }
  }
  refreshButton.addEventListener('click', () => void refreshGallery());
  exportButton.addEventListener('click', () => void exportScene());
  composeBlender?.addEventListener('click', () => void pushToBlender());
  (window as any).novaExport = { buildSceneGlb: buildCurrentSceneGlb, pushToBlender };
  clearButton.addEventListener('click', () => {
    if (composition.length === 0) return;
    clearComposition();
    options.notify('组合已清空');
  });
  gallerySettings.addEventListener('toggle', () => {
    if (gallerySettings.open && listEl.childElementCount === 0) void refreshGallery();
  });
}
