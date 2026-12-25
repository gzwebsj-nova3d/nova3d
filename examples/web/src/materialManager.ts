import type { GeneratedScene } from '@nova3d/xiaomo';
export interface MaterialPreset {
  id: string;
  name: string;
  color: string;
  metallic: number;
  roughness: number;
  opacity: number;
  emissive: string;
}
export const MATERIAL_PRESETS: MaterialPreset[] = [
  { id: 'steel', name: '拉丝钢', color: '#C3CBD3', metallic: 0.9, roughness: 0.35, opacity: 1, emissive: '#000000' },
  { id: 'chrome', name: '抛光铬', color: '#E8EEF5', metallic: 1, roughness: 0.08, opacity: 1, emissive: '#000000' },
  { id: 'brass', name: '黄铜', color: '#C9A24A', metallic: 0.95, roughness: 0.25, opacity: 1, emissive: '#000000' },
  { id: 'copper', name: '紫铜', color: '#B8734A', metallic: 0.9, roughness: 0.3, opacity: 1, emissive: '#000000' },
  { id: 'blackmetal', name: '哑光黑金属', color: '#24282E', metallic: 0.25, roughness: 0.72, opacity: 1, emissive: '#000000' },
  { id: 'walnut', name: '胡桃木', color: '#8A5A3B', metallic: 0.02, roughness: 0.78, opacity: 1, emissive: '#000000' },
  { id: 'oak', name: '浅橡木', color: '#C9A57A', metallic: 0.02, roughness: 0.8, opacity: 1, emissive: '#000000' },
  { id: 'marble', name: '大理石', color: '#E9E6E0', metallic: 0.05, roughness: 0.22, opacity: 1, emissive: '#000000' },
  { id: 'concrete', name: '清水混凝土', color: '#9E9B94', metallic: 0.02, roughness: 0.95, opacity: 1, emissive: '#000000' },
  { id: 'ceramic', name: '白陶瓷', color: '#F3F1EC', metallic: 0.05, roughness: 0.18, opacity: 1, emissive: '#000000' },
  { id: 'glass', name: '玻璃', color: '#BFD8E6', metallic: 0.1, roughness: 0.05, opacity: 0.35, emissive: '#000000' },
  { id: 'rubber', name: '橡胶', color: '#2A2D31', metallic: 0, roughness: 0.95, opacity: 1, emissive: '#000000' },
  { id: 'leather', name: '皮革', color: '#6B4A36', metallic: 0.05, roughness: 0.75, opacity: 1, emissive: '#000000' },
  { id: 'fabric', name: '织物', color: '#B9AA92', metallic: 0, roughness: 1, opacity: 1, emissive: '#000000' },
  { id: 'glow-cyan', name: '冷光', color: '#2BE3F2', metallic: 0.2, roughness: 0.3, opacity: 1, emissive: '#2BE3F2' },
  { id: 'glow-warm', name: '暖光', color: '#FFD9A0', metallic: 0.2, roughness: 0.3, opacity: 1, emissive: '#FFD9A0' }
];
export interface MaterialManagerOptions {
  getScene: () => GeneratedScene | null;
  getOpacities: () => number[];
  apply: (scene: GeneratedScene, opacities: number[]) => void;
}
export interface MaterialManager {
  sync: () => void;
}
function cloneScene(scene: GeneratedScene): GeneratedScene {
  return JSON.parse(JSON.stringify(scene)) as GeneratedScene;
}
export function setupMaterialManager(options: MaterialManagerOptions): MaterialManager {
  const container = document.getElementById('material-presets') as HTMLDivElement | null;
  const scopeSelect = document.getElementById('material-scope') as HTMLSelectElement | null;
  const indicesInput = document.getElementById('material-indices') as HTMLInputElement | null;
  const colorInput = document.getElementById('material-color') as HTMLInputElement | null;
  const metallicInput = document.getElementById('material-metallic') as HTMLInputElement | null;
  const roughnessInput = document.getElementById('material-roughness') as HTMLInputElement | null;
  const opacityInput = document.getElementById('material-opacity') as HTMLInputElement | null;
  const emissiveInput = document.getElementById('material-emissive') as HTMLInputElement | null;
  const applyButton = document.getElementById('material-apply') as HTMLButtonElement | null;
  const restoreButton = document.getElementById('material-restore') as HTMLButtonElement | null;
  const status = document.getElementById('material-status') as HTMLDivElement | null;
  const menuButton = document.getElementById('material-menu-btn') as HTMLButtonElement | null;
  const noop: MaterialManager = { sync: () => undefined };
  if (!container || !scopeSelect || !indicesInput || !colorInput || !metallicInput || !roughnessInput || !opacityInput || !emissiveInput) {
    return noop;
  }
  const containerField = container;
  const scopeField = scopeSelect;
  const indicesField = indicesInput;
  const colorField = colorInput;
  const metallicField = metallicInput;
  const roughnessField = roughnessInput;
  const opacityField = opacityInput;
  const emissiveField = emissiveInput;
  let baseline: GeneratedScene | null = null;
  let working: GeneratedScene | null = null;
  let baseOpacities: number[] = [];
  let opacities: number[] = [];
  function setStatus(message: string, isError = false): void {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('error', isError);
  }
  function markActive(id: string): void {
    containerField.querySelectorAll<HTMLButtonElement>('.material-swatch').forEach((button) => {
      button.classList.toggle('active', button.dataset.materialId === id);
    });
  }
  function sync(): void {
    const scene = options.getScene();
    baseline = scene ? cloneScene(scene) : null;
    working = scene ? cloneScene(scene) : null;
    baseOpacities = options.getOpacities().slice();
    opacities = baseOpacities.slice();
    if (scene) setStatus(`已载入当前模型：${scene.objects.length} 个部件，点击材质即可应用`);
    else setStatus('当前没有可编辑的生成场景，请先生成一个 3D 场景', true);
    markActive('');
  }
  function parseIndices(): number[] {
    const raw = indicesField.value.trim();
    if (!raw) return [];
    const result = new Set<number>();
    for (const token of raw.split(/[,，\s]+/)) {
      if (!token) continue;
      const range = token.match(/^(\d+)\s*[-~]\s*(\d+)$/);
      if (range) {
        const start = Number(range[1]);
        const end = Number(range[2]);
        for (let index = Math.min(start, end); index <= Math.max(start, end); index += 1) {
          if (index >= 1) result.add(index - 1);
        }
      } else if (/^\d+$/.test(token)) {
        const value = Number(token);
        if (value >= 1) result.add(value - 1);
      }
    }
    return [...result].sort((a, b) => a - b);
  }
  function applyPreset(preset: MaterialPreset, targets: number[]): void {
    if (!working) sync();
    if (!working) return;
    const scene = working;
    const list = targets.length ? targets : scene.objects.map((_, index) => index);
    let applied = 0;
    for (const index of list) {
      const part = scene.objects[index];
      if (!part) continue;
      part.color = preset.color;
      part.metallic = preset.metallic;
      part.roughness = preset.roughness;
      part.emissive = preset.emissive;
      opacities[index] = preset.opacity;
      applied += 1;
    }
    if (applied === 0) {
      setStatus('没有匹配到可应用的部件，请检查编号', true);
      return;
    }
    options.apply(cloneScene(scene), opacities.slice());
    setStatus(`已应用「${preset.name}」到 ${applied} 个部件`);
  }
  function fillInputs(preset: MaterialPreset): void {
    colorField.value = preset.color;
    metallicField.value = String(preset.metallic);
    roughnessField.value = String(preset.roughness);
    opacityField.value = String(preset.opacity);
    emissiveField.value = preset.emissive;
  }
  function resolveTargets(): number[] | null {
    if (scopeField.value !== 'indices') return [];
    const targets = parseIndices();
    if (targets.length === 0) {
      setStatus('请输入有效的部件编号，例如 1-5,8', true);
      return null;
    }
    return targets;
  }
  function selectPreset(preset: MaterialPreset): void {
    fillInputs(preset);
    markActive(preset.id);
    const targets = resolveTargets();
    if (targets) applyPreset(preset, targets);
  }
  for (const preset of MATERIAL_PRESETS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'material-swatch';
    button.dataset.materialId = preset.id;
    button.title = `${preset.name} · 金属度 ${preset.metallic} / 粗糙度 ${preset.roughness}`;
    const dot = document.createElement('span');
    dot.className = 'material-dot';
    dot.style.background = `linear-gradient(140deg, ${preset.color} 0%, ${preset.color} 58%, #0b0e13 100%)`;
    if (preset.opacity < 1) dot.style.opacity = '0.72';
    if (preset.emissive !== '#000000') dot.style.boxShadow = `0 0 8px ${preset.emissive}`;
    const label = document.createElement('span');
    label.textContent = preset.name;
    button.append(dot, label);
    button.addEventListener('click', () => selectPreset(preset));
    container.append(button);
  }
  applyButton?.addEventListener('click', () => {
    const targets = resolveTargets();
    if (!targets) return;
    applyPreset(
      {
        id: 'custom',
        name: '自定义材质',
        color: colorField.value,
        metallic: Number(metallicField.value),
        roughness: Number(roughnessField.value),
        opacity: Number(opacityField.value),
        emissive: emissiveField.value
      },
      targets
    );
  });
  restoreButton?.addEventListener('click', () => {
    if (!baseline) {
      setStatus('还没有可还原的材质，请先同步当前模型', true);
      return;
    }
    working = cloneScene(baseline);
    opacities = baseOpacities.slice();
    options.apply(cloneScene(working), opacities.slice());
    markActive('');
    setStatus(`已还原同步时的材质 · ${working.objects.length} 个部件`);
  });
  scopeField.addEventListener('change', () => {
    indicesField.disabled = scopeField.value !== 'indices';
  });
  indicesField.disabled = true;
  menuButton?.addEventListener('click', () => {
    window.setTimeout(sync, 0);
  });
  setStatus('打开菜单会自动载入当前模型；点击材质即可应用到全部部件');
  return { sync };
}
