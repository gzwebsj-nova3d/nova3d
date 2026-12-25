import type { GeneratedScene } from '@nova3d/xiaomo/data';
import {
  createTemplateCatalog,
  filterTemplates,
  materializeTemplate,
  TEMPLATE_TOTAL,
  type SceneTemplateMeta
} from './sceneTemplates';
export interface ScenePanelOptions {
  onLoadScene: (scene: GeneratedScene) => void;
  notify: (message: string, isError?: boolean) => void;
  total?: number;
}
const PAGE_SIZE = 50;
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
export function setupScenePanel(options: ScenePanelOptions): void {
  const sceneSettings = document.getElementById('scene-settings') as HTMLDetailsElement | null;
  const sceneList = document.getElementById('scene-list') as HTMLDivElement | null;
  const sceneLoad = document.getElementById('scene-load') as HTMLButtonElement | null;
  const sceneClear = document.getElementById('scene-clear') as HTMLButtonElement | null;
  const sceneCount = document.getElementById('scene-count') as HTMLSpanElement | null;
  const sceneSearch = document.getElementById('scene-search') as HTMLInputElement | null;
  const scenePrev = document.getElementById('scene-prev') as HTMLButtonElement | null;
  const sceneNext = document.getElementById('scene-next') as HTMLButtonElement | null;
  const scenePage = document.getElementById('scene-page') as HTMLSpanElement | null;
  if (!sceneSettings || !sceneList || !sceneLoad || !sceneClear || !sceneCount
    || !sceneSearch || !scenePrev || !sceneNext || !scenePage) {
    throw new Error('找不到场景面板元素');
  }
  const listEl = sceneList;
  const loadEl = sceneLoad;
  const countEl = sceneCount;
  const catalog: SceneTemplateMeta[] = createTemplateCatalog(options.total ?? TEMPLATE_TOTAL);
  let filtered: SceneTemplateMeta[] = catalog;
  let page = 0;
  let selectedId: string | null = null;
  const totalPages = (): number => Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  function refreshSceneList(): void {
    const pages = totalPages();
    if (page >= pages) page = pages - 1;
    const start = page * PAGE_SIZE;
    const visible = filtered.slice(start, start + PAGE_SIZE);
    countEl.textContent = `${filtered.length} / ${catalog.length} 个场景模板`;
    if (scenePage) scenePage.textContent = `${page + 1} / ${pages}`;
    if (scenePrev) scenePrev.disabled = page <= 0;
    if (sceneNext) sceneNext.disabled = page >= pages - 1;
    listEl.innerHTML = '';
    if (visible.length === 0) {
      const empty = el('div', 'scene-empty');
      empty.textContent = '没有匹配的场景模板';
      listEl.appendChild(empty);
      return;
    }
    for (const meta of visible) {
      const item = el('div', 'scene-item');
      if (meta.id === selectedId) item.classList.add('selected');
      item.dataset.id = meta.id;
      const nameLabel = el('span', 'scene-name');
      nameLabel.textContent = meta.name;
      nameLabel.dataset.id = meta.id;
      const versionLabel = el('span', 'scene-version');
      versionLabel.textContent = meta.familyName;
      const loadButton = miniButton('加载');
      item.appendChild(nameLabel);
      item.appendChild(versionLabel);
      item.appendChild(loadButton);
      listEl.appendChild(item);
    }
  }
  function selectScene(id: string): void {
    selectedId = id;
    for (const item of Array.from(listEl.children) as HTMLElement[]) {
      item.classList.toggle('selected', item.dataset.id === id);
    }
  }
  function loadScene(id: string): void {
    const meta = catalog.find((item) => item.id === id);
    if (!meta) {
      options.notify(`场景模板 "${id}" 不存在`, true);
      return;
    }
    selectedId = id;
    loadEl.disabled = true;
    loadEl.textContent = '加载中...';
    try {
      const scene = materializeTemplate(meta);
      options.onLoadScene(scene);
      options.notify(`已加载场景模板：${meta.name}（${scene.objects.length} 个物件）`, false);
    } catch (error: any) {
      options.notify(`加载失败：${error?.message || '未知错误'}`, true);
    } finally {
      loadEl.disabled = false;
      loadEl.textContent = '加载场景';
      refreshSceneList();
    }
  }
  sceneList.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const item = target.closest('.scene-item') as HTMLElement | null;
    if (!item) return;
    const id = item.dataset.id;
    if (!id) return;
    if (target.classList.contains('mini-btn')) {
      loadScene(id);
      return;
    }
    selectScene(id);
  });
  sceneList.addEventListener('dblclick', (event) => {
    const target = event.target as HTMLElement;
    const item = target.closest('.scene-item') as HTMLElement | null;
    const id = item?.dataset.id;
    if (id) loadScene(id);
  });
  sceneLoad.addEventListener('click', () => {
    if (selectedId) loadScene(selectedId);
    else options.notify('请先选择一个场景模板', true);
  });
  sceneClear.addEventListener('click', () => {
    options.notify('场景模板为内置资源，不能删除；如需清空视口请使用其它面板', false);
  });
  sceneSearch?.addEventListener('input', () => {
    filtered = filterTemplates(catalog, sceneSearch.value);
    page = 0;
    selectedId = null;
    refreshSceneList();
  });
  scenePrev?.addEventListener('click', () => {
    if (page > 0) { page -= 1; refreshSceneList(); }
  });
  sceneNext?.addEventListener('click', () => {
    if (page < totalPages() - 1) { page += 1; refreshSceneList(); }
  });
  refreshSceneList();
}
