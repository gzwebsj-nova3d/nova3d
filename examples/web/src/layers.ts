import { Color, Geometry, GeometryFactory, Material, Mesh, Vec3, createEngine, installXiaomoVmm } from '@nova3d/engine';
export interface LayerItem {
  node: Mesh;
  name: string;
}
export interface LayersPanelOptions {
  getLayers: () => LayerItem[];
  notify: (message: string, isError?: boolean) => void;
}
export interface LayersPanel {
  refresh: () => void;
}
const MAX_SPLIT_PARTS = 200;
const MAX_SPLIT_VERTICES = 600_000;
const WELD_SCALE = 10000;
function triangleCount(mesh: Mesh): number {
  const indices = mesh.geometry.data.indices;
  return indices ? Math.floor(indices.length / 3) : 0;
}
function splitLooseParts(mesh: Mesh): number {
  const geometry = mesh.geometry;
  const position = geometry.data.attributes.position;
  const indices = geometry.data.indices;
  if (!position || !indices || indices.length < 6) {
    throw new Error('该图层没有可分割的三角网格');
  }
  const vertexCount = geometry.data.vertexCount ?? Math.floor(position.data.length / position.size);
  if (vertexCount > MAX_SPLIT_VERTICES) {
    throw new Error(`网格过大（${vertexCount.toLocaleString()} 顶点），暂不支持分割`);
  }
  const welded = new Uint32Array(vertexCount);
  const keyToVertex = new Map<string, number>();
  for (let v = 0; v < vertexCount; v++) {
    const x = Math.round(position.data[v * position.size] * WELD_SCALE);
    const y = Math.round(position.data[v * position.size + 1] * WELD_SCALE);
    const z = Math.round(position.data[v * position.size + 2] * WELD_SCALE);
    const key = `${x},${y},${z}`;
    const existing = keyToVertex.get(key);
    if (existing === undefined) {
      keyToVertex.set(key, v);
      welded[v] = v;
    } else {
      welded[v] = existing;
    }
  }
  const parent = new Uint32Array(vertexCount);
  for (let i = 0; i < vertexCount; i++) parent[i] = i;
  const find = (value: number): number => {
    let root = value;
    while (parent[root] !== root) root = parent[root];
    while (parent[value] !== root) {
      const next = parent[value];
      parent[value] = root;
      value = next;
    }
    return root;
  };
  const union = (a: number, b: number): void => {
    const rootA = find(welded[a]);
    const rootB = find(welded[b]);
    if (rootA !== rootB) parent[rootB] = rootA;
  };
  const triangles = indices.length / 3;
  for (let t = 0; t < triangles; t++) {
    union(indices[t * 3], indices[t * 3 + 1]);
    union(indices[t * 3 + 1], indices[t * 3 + 2]);
  }
  const groups = new Map<number, number[]>();
  for (let t = 0; t < triangles; t++) {
    const root = find(welded[indices[t * 3]]);
    let list = groups.get(root);
    if (!list) {
      list = [];
      groups.set(root, list);
    }
    list.push(indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]);
  }
  if (groups.size <= 1) return 0;
  if (groups.size > MAX_SPLIT_PARTS) {
    throw new Error(`分割结果过多（${groups.size} 个部件），请先简化网格`);
  }
  const parentNode = mesh.parent;
  if (!parentNode) throw new Error('该图层不在场景中，无法分割');
  const customName = typeof mesh.userData.layerName === 'string' ? mesh.userData.layerName : '';
  const baseName = (customName || mesh.name).replace(/\s*·\s*部件\s*\d+$/, '');
  let partIndex = 0;
  for (const triangleList of groups.values()) {
    partIndex += 1;
    const partGeometry = new Geometry({
      ...geometry.data,
      indices: new Uint32Array(triangleList)
    });
    const part = new Mesh(partGeometry, mesh.material, `${baseName} · 部件 ${partIndex}`);
    part.visible = mesh.visible;
    part.transform.position.copy(mesh.transform.position);
    part.transform.rotation.copy(mesh.transform.rotation);
    part.transform.scale.copy(mesh.transform.scale);
    part.transform.markDirty();
    parentNode.add(part);
  }
  parentNode.remove(mesh);
  return groups.size;
}
export function setupLayersPanel(options: LayersPanelOptions): LayersPanel {
  const list = document.getElementById('layer-list');
  const refreshButton = document.getElementById('layers-refresh') as HTMLButtonElement | null;
  const splitButton = document.getElementById('layer-split') as HTMLButtonElement | null;
  const materialWindow = document.getElementById('material-window');
  const materialClose = document.getElementById('material-close') as HTMLButtonElement | null;
  const materialHead = materialWindow?.querySelector('.mat-head') as HTMLElement | null;
  const colorInput = document.getElementById('mat-color') as HTMLInputElement | null;
  const emissiveInput = document.getElementById('mat-emissive') as HTMLInputElement | null;
  const metallicInput = document.getElementById('mat-metallic') as HTMLInputElement | null;
  const metallicValue = document.getElementById('mat-metallic-value');
  const roughnessInput = document.getElementById('mat-roughness') as HTMLInputElement | null;
  const roughnessValue = document.getElementById('mat-roughness-value');
  const emissiveIntensityInput = document.getElementById('mat-emissive-intensity') as HTMLInputElement | null;
  const emissiveIntensityValue = document.getElementById('mat-emissive-value');
  const opacityInput = document.getElementById('mat-opacity') as HTMLInputElement | null;
  const opacityValue = document.getElementById('mat-opacity-value');
  if (!list) return { refresh: () => {} };
  let selected: LayerItem | null = null;
  let previewEngine: ReturnType<typeof createEngine> | null = null;
  let previewSphere: Mesh | null = null;
  let previewPending = false;
  async function ensurePreview(): Promise<void> {
    if (previewEngine || previewPending) return;
    if (!document.getElementById('material-preview')) return;
    previewPending = true;
    try {
      installXiaomoVmm();
      const engine = createEngine({
        canvasId: 'material-preview',
        antialias: true,
        maxPixelRatio: 2,
        frustumCulling: false,
        fixedSize: { width: 234, height: 126 }
      });
      await engine.init();
      engine.world.clearColor = Color.fromString('#14181e');
      engine.world.ambientIntensity = 0.32;
      engine.createDefaultScene({
        fov: 32,
        position: new Vec3(0, 0.45, 3.1),
        target: new Vec3(0, 0, 0)
      });
      const sphere = new Mesh(
        GeometryFactory.sphere(1, 48, 32),
        selected?.node.material ?? new Material({ baseColor: '#9aa4b2', roughness: 0.6 }),
        'MaterialPreview'
      );
      engine.addMesh(sphere);
      engine.onUpdate((deltaTime: number) => {
        sphere.transform.rotateY(deltaTime * 0.5);
      });
      engine.start();
      previewEngine = engine;
      previewSphere = sphere;
      if (selected) sphere.material = selected.node.material;
    } catch {
      options.notify('材质预览初始化失败', true);
    } finally {
      previewPending = false;
    }
  }
  const toHex = (color: Color): string => `#${color.getHex().toString(16).padStart(6, '0')}`;
  const formatNumber = (value: number): string => value.toFixed(2);
  function syncMaterial(layer: LayerItem | null): void {
    if (!materialWindow) return;
    if (!layer) {
      materialWindow.hidden = true;
      return;
    }
    const material = layer.node.material;
    materialWindow.hidden = false;
    void ensurePreview();
    if (previewSphere) previewSphere.material = material;
    if (colorInput) colorInput.value = toHex(material.baseColor);
    if (emissiveInput) emissiveInput.value = toHex(material.emissive);
    if (metallicInput) metallicInput.value = String(material.metallic);
    if (metallicValue) metallicValue.textContent = formatNumber(material.metallic);
    if (roughnessInput) roughnessInput.value = String(material.roughness);
    if (roughnessValue) roughnessValue.textContent = formatNumber(material.roughness);
    if (emissiveIntensityInput) emissiveIntensityInput.value = String(material.emissiveIntensity);
    if (emissiveIntensityValue) emissiveIntensityValue.textContent = formatNumber(material.emissiveIntensity);
    if (opacityInput) opacityInput.value = String(material.opacity);
    if (opacityValue) opacityValue.textContent = formatNumber(material.opacity);
  }
  function editMaterial(edit: (material: Mesh['material']) => void): void {
    if (!selected) return;
    let material = selected.node.material;
    const shared = options.getLayers().filter((layer) => layer.node.material === material).length > 1;
    if (shared) {
      material = material.clone();
      selected.node.material = material;
      if (previewSphere) previewSphere.material = material;
    }
    edit(material);
    material.markDirty();
  }
  function setSelected(layer: LayerItem | null): void {
    selected = layer;
    for (const row of Array.from(list!.children)) {
      const element = row as HTMLElement;
      element.classList.toggle('selected', element.dataset.layerId === layer?.node.id);
    }
    syncMaterial(layer);
  }
  function startRename(layer: LayerItem, nameEl: HTMLElement): void {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'layer-rename';
    input.value = layer.name;
    input.maxLength = 48;
    nameEl.replaceWith(input);
    input.focus();
    input.select();
    let finished = false;
    const finish = (save: boolean): void => {
      if (finished) return;
      finished = true;
      const value = input.value.trim();
      if (save && value) {
        layer.node.userData.layerName = value;
        layer.name = value;
      }
      input.replaceWith(nameEl);
      nameEl.textContent = layer.name;
      nameEl.title = layer.name;
    };
    input.addEventListener('pointerdown', (event) => event.stopPropagation());
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        finish(true);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        finish(false);
      }
    });
    input.addEventListener('blur', () => finish(true));
  }
  function refresh(): void {
    list!.textContent = '';
    const layers = options.getLayers();
    if (selected && !layers.some((layer) => layer.node === selected?.node)) {
      setSelected(null);
    }
    if (layers.length === 0) {
      const empty = document.createElement('div');
      empty.id = 'layers-empty';
      empty.textContent = '暂无可编辑图层';
      list!.appendChild(empty);
      return;
    }
    for (const layer of layers) {
      const row = document.createElement('div');
      row.className = 'layer-row';
      row.dataset.layerId = layer.node.id;
      row.classList.toggle('selected', layer.node === selected?.node);
      const toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.checked = layer.node.visible;
      toggle.title = layer.node.visible ? '隐藏图层' : '显示图层';
      toggle.addEventListener('click', (event) => event.stopPropagation());
      toggle.addEventListener('change', () => {
        layer.node.setVisible(toggle.checked);
        layer.node.userData.layerHiddenByUser = !toggle.checked;
        toggle.title = toggle.checked ? '隐藏图层' : '显示图层';
      });
      const name = document.createElement('span');
      name.className = 'layer-name';
      name.textContent = layer.name;
      name.title = `${layer.name}（双击重命名）`;
      name.addEventListener('dblclick', (event) => {
        event.stopPropagation();
        startRename(layer, name);
      });
      const meta = document.createElement('span');
      meta.className = 'layer-meta';
      meta.textContent = `${triangleCount(layer.node).toLocaleString()} 面`;
      row.append(toggle, name, meta);
      row.addEventListener('click', () => setSelected(layer));
      list!.appendChild(row);
    }
  }
  colorInput?.addEventListener('input', () => {
    editMaterial((material) => material.setBaseColor(colorInput.value));
  });
  emissiveInput?.addEventListener('input', () => {
    editMaterial((material) => material.emissive.copy(Color.fromString(emissiveInput.value)));
  });
  metallicInput?.addEventListener('input', () => {
    const value = Number(metallicInput.value);
    if (metallicValue) metallicValue.textContent = formatNumber(value);
    editMaterial((material) => { material.metallic = value; });
  });
  roughnessInput?.addEventListener('input', () => {
    const value = Number(roughnessInput.value);
    if (roughnessValue) roughnessValue.textContent = formatNumber(value);
    editMaterial((material) => { material.roughness = value; });
  });
  emissiveIntensityInput?.addEventListener('input', () => {
    const value = Number(emissiveIntensityInput.value);
    if (emissiveIntensityValue) emissiveIntensityValue.textContent = formatNumber(value);
    editMaterial((material) => { material.emissiveIntensity = value; });
  });
  opacityInput?.addEventListener('input', () => {
    const value = Number(opacityInput.value);
    if (opacityValue) opacityValue.textContent = formatNumber(value);
    editMaterial((material) => {
      material.setOpacity(value);
      material.alphaMode = value < 1 ? 'blend' : 'opaque';
      material.depthWrite = value >= 1;
    });
  });
  materialClose?.addEventListener('click', () => {
    if (materialWindow) materialWindow.hidden = true;
  });
  materialHead?.addEventListener('pointerdown', (event: PointerEvent) => {
    if (!materialWindow || !materialHead || (event.target as HTMLElement).closest('.mat-close')) return;
    event.preventDefault();
    const handle = materialHead;
    const rect = materialWindow.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;
    materialWindow.style.left = `${rect.left}px`;
    materialWindow.style.top = `${rect.top}px`;
    materialWindow.style.right = 'auto';
    materialWindow.style.bottom = 'auto';
    const onMove = (moveEvent: PointerEvent): void => {
      if (!materialWindow) return;
      const maxX = window.innerWidth - materialWindow.offsetWidth;
      const maxY = window.innerHeight - materialWindow.offsetHeight;
      materialWindow.style.left = `${Math.min(Math.max(0, moveEvent.clientX - offsetX), maxX)}px`;
      materialWindow.style.top = `${Math.min(Math.max(0, moveEvent.clientY - offsetY), maxY)}px`;
    };
    const onUp = (): void => {
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
    };
    handle.setPointerCapture(event.pointerId);
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  });
  refreshButton?.addEventListener('click', refresh);
  splitButton?.addEventListener('click', () => {
    if (!selected) {
      options.notify('请先在图层列表中选中一个图层', true);
      return;
    }
    try {
      const parts = splitLooseParts(selected.node);
      if (parts === 0) {
        options.notify(`「${selected.name}」本身是单一连通体，无需分割`);
        return;
      }
      options.notify(`图层分割完成：「${selected.name}」拆分为 ${parts} 个部件`);
      setSelected(null);
      refresh();
    } catch (error) {
      options.notify(`图层分割失败：${error instanceof Error ? error.message : String(error)}`, true);
    }
  });
  refresh();
  return { refresh };
}
