import type { Material } from '@nova3d/engine';
export interface AlgorithmModeOptions {
  getTargets: () => Array<{ material: Material }>;
}
export interface AlgorithmMode {
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  update: (deltaTime: number) => void;
}
const ALGORITHM_PARAMS = {
  uAlgoDx: 1,
  uAlgoDy: 1,
  uAlgoI: 1,
  uAlgoX1: 0,
  uAlgoGain: 32000
};
export function setupAlgorithmMode(options: AlgorithmModeOptions): AlgorithmMode {
  const snapshots = new Map<Material, Material>();
  let enabled = false;
  let elapsedTime = 0;
  function applyMaterial(material: Material): void {
    if (!snapshots.has(material)) snapshots.set(material, material.clone());
    material.type = 'algorithm';
    material.uniforms.uAlgoTime = Math.max(elapsedTime, 1);
    material.uniforms.uAlgoDx = ALGORITHM_PARAMS.uAlgoDx;
    material.uniforms.uAlgoDy = ALGORITHM_PARAMS.uAlgoDy;
    material.uniforms.uAlgoI = ALGORITHM_PARAMS.uAlgoI;
    material.uniforms.uAlgoX1 = ALGORITHM_PARAMS.uAlgoX1;
    material.uniforms.uAlgoGain = ALGORITHM_PARAMS.uAlgoGain;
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
      material.uniforms = { ...snapshot.uniforms };
      material.markDirty();
    }
    snapshots.clear();
  }
  function setEnabled(next: boolean): void {
    if (next === enabled) {
      if (next) applyAll();
      return;
    }
    enabled = next;
    if (next) {
      elapsedTime = 0;
      applyAll();
    } else {
      restoreAll();
    }
  }
  function update(deltaTime: number): void {
    if (!enabled) return;
    elapsedTime += deltaTime;
    for (const material of snapshots.keys()) {
      material.uniforms.uAlgoTime = Math.max(elapsedTime, 1);
    }
  }
  return {
    isEnabled: () => enabled,
    setEnabled,
    update
  };
}
