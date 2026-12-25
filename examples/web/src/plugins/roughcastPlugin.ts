import type { Material } from '@nova3d/engine';
export interface RoughcastPluginOptions {
  mount: HTMLElement;
  getTargets: () => Array<{ material: Material }>;
  onRequestExclusive: () => void;
}
export interface RoughcastPlugin {
  id: 'roughcast';
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  dispose: () => void;
}
const ON_TEXT = '关闭毛坯视觉';
const OFF_TEXT = '开启毛坯视觉';
export function installRoughcastPlugin(options: RoughcastPluginOptions): RoughcastPlugin {
  const snapshots = new Map<Material, Material>();
  let enabled = false;
  const button = document.createElement('button');
  button.id = 'roughcast-toggle';
  button.type = 'button';
  button.className = 'mini-btn';
  button.textContent = OFF_TEXT;
  options.mount.append(button);
  function applyMaterial(material: Material): void {
    if (!snapshots.has(material)) snapshots.set(material, material.clone());
    material.type = 'roughcast';
    material.opacity = 1;
    material.alphaMode = 'opaque';
    material.depthWrite = true;
    material.depthTest = true;
    material.markDirty();
  }
  function applyAll(): void {
    for (const mesh of options.getTargets()) applyMaterial(mesh.material);
  }
  function restoreAll(): void {
    for (const [material, snapshot] of snapshots) {
      material.type = snapshot.type;
      material.baseColor.copy(snapshot.baseColor);
      material.emissive.copy(snapshot.emissive);
      material.emissiveIntensity = snapshot.emissiveIntensity;
      material.opacity = snapshot.opacity;
      material.alphaMode = snapshot.alphaMode;
      material.depthWrite = snapshot.depthWrite;
      material.depthTest = snapshot.depthTest;
      material.side = snapshot.side;
      material.markDirty();
    }
    snapshots.clear();
  }
  function setEnabled(next: boolean): void {
    if (next === enabled) {
      if (next) applyAll();
      button.textContent = ON_TEXT;
      button.classList.add('active');
      return;
    }
    enabled = next;
    if (next) applyAll();
    else restoreAll();
    button.textContent = next ? ON_TEXT : OFF_TEXT;
    button.classList.toggle('active', next);
  }
  button.addEventListener('click', () => {
    const next = !enabled;
    if (next) options.onRequestExclusive();
    setEnabled(next);
  });
  return {
    id: 'roughcast',
    isEnabled: () => enabled,
    setEnabled,
    dispose: () => {
      setEnabled(false);
      button.remove();
    }
  };
}
