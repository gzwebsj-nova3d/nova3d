import {
  Color,
  Material,
  Vec3,
  type GPUPreference,
  type GPUKind,
  type WebGLRenderer
} from '@nova3d/engine';
import { classifyGPU, gpuKindLabel } from '@nova3d/engine';
import type {
  GeneratedScene,
  SceneGenerationResult,
  SceneModelProvider
} from '@nova3d/xiaomo';
import { loadGltf } from './gltfLoader';
import { setupGalleryPanel } from './gallery';
import { setupMeshEditorPanel, type MeshEditor } from './meshEditor';
import { setupLayersPanel, type LayersPanel } from './layers';
import { setupPosterPanel } from './poster';
import { setupCodeEditorPanel } from './codeEditor';
import { setupMaterialManager } from './materialManager';
import { setupScenePanel } from './scenePanel';
import { setupAlgorithmMode, type AlgorithmMode } from './algorithmMode';
import { setupLensPanel, type LensPanel } from './lens';
import { setupRadialMenu } from './radialMenu';
import { installRoughcastPlugin, type RoughcastPlugin } from './plugins/roughcastPlugin';
import { installParticlePlugin, type ParticlePlugin } from './plugins/particlePlugin';
import { installHairPlugin, type HairPlugin } from './plugins/hairPlugin';
import {
  probeGPU,
  restartGPUOnboarding,
  resolveInitialGPUPreference
} from './gpuOnboarding';
import type { VideoStage, VideoStageCore } from './videoStage';
const MAX_REVERSE_IMAGE_BYTES = 8 * 1024 * 1024;
const XRAY_TINT = '#57C4FF';
const XRAY_RIM = '#A8ECFF';
const REMOTE_STORAGE_KEYS = {
  url: 'nova3d.remote.url',
  model: 'nova3d.remote.model',
  visionModel: 'nova3d.remote.visionModel',
  timeout: 'nova3d.remote.timeout',
  localVision: 'nova3d.remote.localVision',
  imageModel: 'nova3d.remote.imageModel',
  meshProvider: 'nova3d.mesh3d.provider',
  tripoModel: 'nova3d.mesh3d.tripoModel',
  hunyuanModel: 'nova3d.mesh3d.hunyuanModel'
};
const TOKEASE_BASE_URL = 'https://tokease.cn/v1';
const TOKEASE_DEFAULT_TEXT_MODEL = 'deepseek-v4.1-flash-1017';
type ViewPreset = 'top' | 'front' | 'left' | 'right' | 'perspective';
function dom<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}
function readImageDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('图片读取失败'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('图片读取失败'));
    reader.readAsDataURL(file);
  });
}
function describeGeneration(result: SceneGenerationResult): string {
  const source = result.source === 'concept+operators'
    ? '3D LoRA 概念图 + 算子网络'
    : result.source === 'remote+operators'
      ? '远程大模型 + 算子网络'
      : result.source === 'qwen+operators'
        ? '本地 Qwen + 算子网络'
        : result.source === 'template+operators'
          ? '语义模板 + 算子网络'
          : result.source === 'inference+operators'
            ? '小默推理 + 算子网络'
            : result.source === 'vision+operators'
              ? '视觉模型直出场景 + 算子网络'
              : result.source === 'vision+qwen+operators'
                ? '视觉识别 + 本地 Qwen + 算子网络'
                : '小默算子网络';
  const lines = [
    `${result.source === 'qwen+operators' || result.source === 'remote+operators' || result.source === 'vision+operators' || result.source === 'vision+qwen+operators' ? '推理生成完成' : '生成完成'} · ${source}`,
    `seed ${result.seed} · 总耗时 ${result.latencyMs}ms · 算子 ${result.diagnostics.operatorElapsedMs}ms`
  ];
  if (result.scene) {
    const modelLabel = result.diagnostics.modelProvider === 'remote' ? '远程模型' : 'Qwen';
    const modelInfo = result.source === 'qwen+operators' || result.source === 'remote+operators'
      ? ` · ${modelLabel} ${result.diagnostics.qwenElapsedMs ?? 0}ms`
      : '';
    const modelName = result.diagnostics.modelName ? ` · ${result.diagnostics.modelName}` : '';
    lines.push(`${result.scene.title} · ${result.scene.objects.length} 个形状${modelInfo}${modelName}`);
  } else {
    lines.push(`${result.params.objectCount} 个对象 · ${result.params.layout} · 色相 ${result.params.hue.toFixed(0)}° · 速度 ${result.params.animationSpeed.toFixed(2)}`);
  }
  if (result.conceptImage) {
    lines.push(`概念图 ${result.conceptImage.elapsedMs}ms · ${result.conceptImage.loraName}`);
  }
  if (result.diagnostics.conceptError) {
    lines.push(`概念图未生成，已回退场景构造：${result.diagnostics.conceptError}`);
  }
  if (result.diagnostics.inferenceOutput) {
    lines.push(`推理输出：${result.diagnostics.inferenceOutput}`);
  }
  if (result.diagnostics.inferenceError) {
    lines.push(`推理未启用，已回退算子网络：${result.diagnostics.inferenceError}`);
  }
  if (result.diagnostics.qwenError) {
    lines.push(`大模型不可用，已回退可用生成方式：${result.diagnostics.qwenError}`);
  }
  return lines.join('\n');
}
function bindMeshEditorPanel(doc: Document, editor: MeshEditor): void {
  const toggle = doc.getElementById('meshedit-toggle') as HTMLButtonElement | null;
  const state = doc.getElementById('meshedit-state') as HTMLSpanElement | null;
  const modeButtons: Array<[string, MeshEditor['selectModeValue']]> = [
    ['meshedit-mode-vertex', 'vertex'],
    ['meshedit-mode-edge', 'edge'],
    ['meshedit-mode-face', 'face'],
    ['meshedit-mode-object', 'object']
  ];
  const refresh = () => {
    if (state) state.textContent = editor.active ? `编辑中 · ${editor.vertexCount} 顶点 / ${editor.triangleCount} 面` : '';
    if (toggle) toggle.textContent = editor.active ? '退出编辑模式' : '进入编辑模式';
  };
  toggle?.addEventListener('click', () => {
    if (editor.active) editor.exit();
    else editor.enter();
    refresh();
  });
  for (const [id, mode] of modeButtons) {
    const button = doc.getElementById(id) as HTMLButtonElement | null;
    if (!button) continue;
    button.addEventListener('click', () => {
      editor.setSelectMode(mode);
      for (const [otherId] of modeButtons) {
        doc.getElementById(otherId)?.classList.remove('active');
      }
      button.classList.add('active');
    });
  }
  doc.getElementById('meshedit-extrude')?.addEventListener('click', () => { editor.extrudeFaces(); refresh(); });
  doc.getElementById('meshedit-subdivide')?.addEventListener('click', () => { editor.subdivideFaces(); refresh(); });
  doc.getElementById('meshedit-delete')?.addEventListener('click', () => { editor.deleteFaces(); refresh(); });
  doc.getElementById('meshedit-delete-vertex')?.addEventListener('click', () => { editor.deleteVertices(); refresh(); });
  doc.getElementById('meshedit-weld')?.addEventListener('click', () => { editor.weld(); refresh(); });
  doc.getElementById('meshedit-undo')?.addEventListener('click', () => { editor.undo(); refresh(); });
  doc.getElementById('meshedit-rotate-normal')?.addEventListener('click', () => { editor.rotateNormals(0.3); refresh(); });
  doc.getElementById('meshedit-reset-normal')?.addEventListener('click', () => { editor.resetNormals(); refresh(); });
  doc.getElementById('meshedit-merge')?.addEventListener('click', () => { editor.mergeSelected(); refresh(); });
  doc.getElementById('meshedit-unmerge')?.addEventListener('click', () => { editor.unmergeLast(); refresh(); });
}
export function setupVideoHomeFeatures(
  stage: VideoStage,
  notify: (message: string, isError?: boolean) => void
): void {
  const core: VideoStageCore = stage.getCore();
  const { engine, controls, cameraNode, canvas, renderer } = core;
  const status = dom<HTMLDivElement>('generation-status');
  function setStatus(message: string, isError = false): void {
    if (status) {
      status.classList.toggle('error', isError);
      status.textContent = message;
    }
    notify(message, isError);
  }
  const menubar = document.getElementById('menubar');
  if (menubar) {
    const menus = Array.from(menubar.querySelectorAll<HTMLElement>('.menu'));
    const closeAll = (except: HTMLElement | null): void => {
      for (const menu of menus) menu.classList.toggle('open', menu === except);
    };
    for (const menu of menus) {
      const button = menu.querySelector<HTMLButtonElement>('.menu-btn');
      if (!button) continue;
      button.addEventListener('click', () => {
        closeAll(menu.classList.contains('open') ? null : menu);
      });
    }
    document.addEventListener('pointerdown', (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('#menubar')) {
        closeAll(null);
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeAll(null);
    });
  }
  let layersPanel: LayersPanel | null = null;
  function applyScene(scene: GeneratedScene): void {
    core.applyGeneratedScene(scene);
    layersPanel?.refresh();
  }
  setupScenePanel({
    onLoadScene: (scene) => applyScene(scene),
    notify
  });
  {
    const cameraMotionToggle = dom<HTMLInputElement>('camera-motion-toggle');
    const cameraMotionModeSelect = dom<HTMLSelectElement>('camera-motion-mode');
    const applyCameraMotionUI = (): void => {
      core.setCinematicOverride(
        cameraMotionToggle?.checked ?? true,
        (cameraMotionModeSelect?.value ?? 'auto') as 'auto' | 'static' | 'orbit' | 'dolly' | 'crane' | 'sway'
      );
    };
    cameraMotionToggle?.addEventListener('change', applyCameraMotionUI);
    cameraMotionModeSelect?.addEventListener('change', applyCameraMotionUI);
    applyCameraMotionUI();
  }
  const modelProvider = dom<HTMLSelectElement>('model-provider');
  const remoteSettings = dom<HTMLDetailsElement>('remote-settings');
  const remoteUrlInput = dom<HTMLInputElement>('remote-url');
  const remoteModelInput = dom<HTMLInputElement>('remote-model');
  const remoteApiKeyInput = dom<HTMLInputElement>('remote-api-key');
  const remoteTimeoutInput = dom<HTMLInputElement>('remote-timeout');
  const conceptSettings = dom<HTMLDetailsElement>('concept-settings');
  const conceptUrlInput = dom<HTMLInputElement>('concept-url');
  const conceptLoraInput = dom<HTMLInputElement>('concept-lora');
  const conceptStrengthInput = dom<HTMLInputElement>('concept-strength');
  const conceptStepsInput = dom<HTMLInputElement>('concept-steps');
  const conceptPreview = dom<HTMLImageElement>('concept-preview');
  function restoreRemoteSettings(): void {
    try {
      const url = localStorage.getItem(REMOTE_STORAGE_KEYS.url);
      const model = localStorage.getItem(REMOTE_STORAGE_KEYS.model);
      const visionModel = localStorage.getItem(REMOTE_STORAGE_KEYS.visionModel);
      const timeout = localStorage.getItem(REMOTE_STORAGE_KEYS.timeout);
      const localVision = localStorage.getItem(REMOTE_STORAGE_KEYS.localVision);
      const imageModel = localStorage.getItem(REMOTE_STORAGE_KEYS.imageModel);
      const meshProvider = localStorage.getItem(REMOTE_STORAGE_KEYS.meshProvider);
      const tripoModel = localStorage.getItem(REMOTE_STORAGE_KEYS.tripoModel);
      const hunyuanModel = localStorage.getItem(REMOTE_STORAGE_KEYS.hunyuanModel);
      if (url) remoteUrlInput!.value = url;
      if (model) remoteModelInput!.value = model;
      if (visionModel) reverseVisionModelInput!.value = visionModel;
      if (timeout) remoteTimeoutInput!.value = timeout;
      if (localVision) reverseLocalVisionInput!.checked = localVision === '1';
      if (imageModel) t2iModelInput!.value = imageModel;
      if (meshProvider) mesh3dProviderSelect!.value = meshProvider === 'local' ? 'local' : meshProvider === 'hunyuan' ? 'hunyuan' : 'tripo';
      if (tripoModel) tripoModelInput!.value = tripoModel;
      if (hunyuanModel) hunyuanModelInput!.value = hunyuanModel;
    } catch {
    }
  }
  function persistRemoteSettings(): void {
    try {
      localStorage.setItem(REMOTE_STORAGE_KEYS.url, remoteUrlInput!.value.trim());
      localStorage.setItem(REMOTE_STORAGE_KEYS.model, remoteModelInput!.value.trim());
      localStorage.setItem(REMOTE_STORAGE_KEYS.visionModel, reverseVisionModelInput!.value.trim());
      localStorage.setItem(REMOTE_STORAGE_KEYS.timeout, remoteTimeoutInput!.value);
      localStorage.setItem(REMOTE_STORAGE_KEYS.localVision, reverseLocalVisionInput!.checked ? '1' : '0');
      if (t2iModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.imageModel, t2iModelInput.value.trim());
      if (mesh3dProviderSelect) localStorage.setItem(REMOTE_STORAGE_KEYS.meshProvider, mesh3dProviderSelect.value === 'local' ? 'local' : mesh3dProviderSelect.value === 'hunyuan' ? 'hunyuan' : 'tripo');
      if (tripoModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.tripoModel, tripoModelInput.value.trim());
      if (hunyuanModelInput) localStorage.setItem(REMOTE_STORAGE_KEYS.hunyuanModel, hunyuanModelInput.value.trim());
    } catch {
    }
  }
  modelProvider?.addEventListener('change', () => {
    if (remoteSettings) remoteSettings.open = modelProvider.value === 'remote';
    if (conceptSettings) conceptSettings.open = modelProvider.value === 'concept';
  });
  const xrayToggle = dom<HTMLInputElement>('xray-toggle');
  const normalToggle = dom<HTMLInputElement>('normal-toggle');
  const algorithmToggle = dom<HTMLButtonElement>('algorithm-toggle');
  let xrayEnabled = false;
  let normalEnabled = false;
  const xraySnapshots = new Map<Material, Material>();
  const normalSnapshots = new Map<Material, Material>();
  let algorithmMode: AlgorithmMode | null = null;
  let roughcastPlugin: RoughcastPlugin | null = null;
  let particlePlugin: ParticlePlugin | null = null;
  let hairPlugin: HairPlugin | null = null;
  function stopRoughcast(): void {
    roughcastPlugin?.setEnabled(false);
  }
  function applyXrayMaterial(material: Material): void {
    if (!xraySnapshots.has(material)) xraySnapshots.set(material, material.clone());
    material.type = 'xray';
    material.baseColor.copy(Color.fromString(XRAY_TINT));
    material.emissive.copy(Color.fromString(XRAY_RIM));
    material.emissiveIntensity = 1;
    material.opacity = 0.14;
    material.alphaMode = 'blend';
    material.depthWrite = false;
    material.depthTest = false;
    material.side = 'double';
    material.markDirty();
  }
  function restoreFromSnapshots(snapshots: Map<Material, Material>): void {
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
  function applyXray(): void {
    for (const mesh of core.xrayTargets()) applyXrayMaterial(mesh.material);
  }
  function setXrayEnabled(enabled: boolean): void {
    if (enabled) {
      if (normalEnabled) {
        if (normalToggle) normalToggle.checked = false;
        setNormalEnabled(false);
      }
      if (algorithmMode?.isEnabled()) {
        algorithmMode.setEnabled(false);
        if (algorithmToggle) {
          algorithmToggle.textContent = '开启独立算法';
          algorithmToggle.classList.remove('active');
        }
      }
      stopRoughcast();
      if (xrayEnabled) {
        applyXray();
        return;
      }
    }
    if (enabled === xrayEnabled) return;
    xrayEnabled = enabled;
    if (enabled) applyXray();
    else restoreFromSnapshots(xraySnapshots);
  }
  function applyNormalMaterial(material: Material): void {
    if (!normalSnapshots.has(material)) normalSnapshots.set(material, material.clone());
    material.type = 'normal';
    material.opacity = 1;
    material.alphaMode = 'opaque';
    material.depthWrite = true;
    material.depthTest = true;
    material.side = 'double';
    material.markDirty();
  }
  function applyNormal(): void {
    for (const mesh of core.xrayTargets()) applyNormalMaterial(mesh.material);
  }
  function setNormalEnabled(enabled: boolean): void {
    if (enabled) {
      if (xrayEnabled) {
        if (xrayToggle) xrayToggle.checked = false;
        setXrayEnabled(false);
      }
      if (algorithmMode?.isEnabled()) {
        algorithmMode.setEnabled(false);
        if (algorithmToggle) {
          algorithmToggle.textContent = '开启独立算法';
          algorithmToggle.classList.remove('active');
        }
      }
      stopRoughcast();
      if (normalEnabled) {
        applyNormal();
        return;
      }
    }
    if (enabled === normalEnabled) return;
    normalEnabled = enabled;
    if (enabled) applyNormal();
    else restoreFromSnapshots(normalSnapshots);
  }
  xrayToggle?.addEventListener('change', () => setXrayEnabled(xrayToggle.checked));
  normalToggle?.addEventListener('change', () => setNormalEnabled(normalToggle.checked));
  const ambientLightInput = dom<HTMLInputElement>('ambient-light');
  const keyLightInput = dom<HTMLInputElement>('key-light');
  const lightAngleInput = dom<HTMLInputElement>('light-angle');
  const pointLightInput = dom<HTMLInputElement>('point-light');
  const shadowStrengthInput = dom<HTMLInputElement>('shadow-strength');
  const exposureInput = dom<HTMLInputElement>('exposure');
  const envIntensityInput = dom<HTMLInputElement>('env-intensity');
  const realShadowInput = dom<HTMLInputElement>('real-shadow-strength');
  const aoIntensityInput = dom<HTMLInputElement>('ao-intensity');
  const reflectionInput = dom<HTMLInputElement>('reflection-strength');
  function updateLighting(): void {
    const ambient = Number(ambientLightInput?.value ?? 0.4);
    const keyIntensity = Number(keyLightInput?.value ?? 2.2);
    const pointIntensity = Number(pointLightInput?.value ?? 14);
    const shadowStrength = Number(shadowStrengthInput?.value ?? 0.28);
    const exposure = Number(exposureInput?.value ?? 1.15);
    const envIntensity = Number(envIntensityInput?.value ?? 0.9);
    const realShadowStrength = Number(realShadowInput?.value ?? 0.75);
    const aoIntensity = Number(aoIntensityInput?.value ?? 0.55);
    const reflectionStrength = Number(reflectionInput?.value ?? 0.6);
    const angle = Number(lightAngleInput?.value ?? 35) * Math.PI / 180;
    engine.world.ambientIntensity = ambient;
    core.keyLightNode.light.intensity = keyIntensity;
    core.keyLightNode.transform.position.set(Math.cos(angle) * 6, 7, Math.sin(angle) * 6);
    core.keyLightNode.transform.lookAt(new Vec3(0, 0, 0));
    core.pointLight.intensity = pointIntensity;
    core.shadowMaterial.setOpacity(shadowStrength);
    const webglRenderer = renderer as WebGLRenderer;
    webglRenderer.setEnvironment({ exposure, envIntensity });
    webglRenderer.setShadows({ enabled: realShadowStrength > 0.01, strength: realShadowStrength });
    webglRenderer.setSSAO({ enabled: aoIntensity > 0.01, intensity: aoIntensity });
    webglRenderer.setReflection({ enabled: reflectionStrength > 0.01, strength: reflectionStrength });
    const setOut = (id: string, value: string): void => {
      const node = dom<HTMLElement>(id);
      if (node) node.textContent = value;
    };
    setOut('ambient-light-value', ambient.toFixed(2));
    setOut('key-light-value', keyIntensity.toFixed(1));
    setOut('point-light-value', pointIntensity.toFixed(0));
    setOut('shadow-strength-value', shadowStrength.toFixed(2));
    setOut('exposure-value', exposure.toFixed(2));
    setOut('env-intensity-value', envIntensity.toFixed(2));
    setOut('real-shadow-strength-value', realShadowStrength.toFixed(2));
    setOut('ao-intensity-value', aoIntensity.toFixed(2));
    setOut('reflection-strength-value', reflectionStrength.toFixed(2));
    setOut('light-angle-value', `${lightAngleInput?.value ?? 35}°`);
  }
  for (const input of [ambientLightInput, keyLightInput, lightAngleInput, pointLightInput, shadowStrengthInput, exposureInput, envIntensityInput, realShadowInput, aoIntensityInput, reflectionInput]) {
    input?.addEventListener('input', updateLighting);
  }
  updateLighting();
  const promptInput = dom<HTMLInputElement>('prompt');
  const generateButton = dom<HTMLButtonElement>('generate');
  const generateForm = dom<HTMLFormElement>('generate-form');
  const modelDownload = dom<HTMLAnchorElement>('model-download');
  const reverseImageInput = dom<HTMLInputElement>('reverse-image-file');
  const reverseVisionModelInput = dom<HTMLInputElement>('reverse-vision-model');
  const reverseLocalVisionInput = dom<HTMLInputElement>('reverse-local-vision');
  const reversePreview = dom<HTMLImageElement>('reverse-preview');
  const reverseGenerateButton = dom<HTMLButtonElement>('reverse-generate');
  const t2iPromptInput = dom<HTMLInputElement>('t2i-prompt');
  const t2iModelInput = dom<HTMLInputElement>('t2i-model');
  const t2iGenerateButton = dom<HTMLButtonElement>('t2i-generate');
  const remoteModelList = dom<HTMLDataListElement>('remote-model-list');
  const remoteTokeasePresetButton = dom<HTMLButtonElement>('remote-tokease-preset');
  const remoteFetchModelsButton = dom<HTMLButtonElement>('remote-fetch-models');
  const mesh3dProviderSelect = dom<HTMLSelectElement>('mesh3d-provider');
  const tripoApiKeyInput = dom<HTMLInputElement>('tripo-api-key');
  const tripoModelInput = dom<HTMLInputElement>('tripo-model');
  const hunyuanApiKeyInput = dom<HTMLInputElement>('hunyuan-api-key');
  const hunyuanModelInput = dom<HTMLInputElement>('hunyuan-model');
  restoreRemoteSettings();
  for (const input of [remoteUrlInput, remoteModelInput, reverseVisionModelInput, remoteTimeoutInput, reverseLocalVisionInput, t2iModelInput, mesh3dProviderSelect, tripoModelInput]) {
    input?.addEventListener('change', persistRemoteSettings);
  }
  remoteTokeasePresetButton?.addEventListener('click', () => {
    if (remoteUrlInput) remoteUrlInput.value = TOKEASE_BASE_URL;
    if (remoteModelInput && !remoteModelInput.value.trim()) remoteModelInput.value = TOKEASE_DEFAULT_TEXT_MODEL;
    persistRemoteSettings();
    if (remoteSettings) remoteSettings.open = true;
    setStatus('已填入词易 tokease 配置：请在 API Key 框粘贴 sk- 开头的密钥，可点「拉取模型列表」选择模型后开始生成。');
  });
  remoteFetchModelsButton?.addEventListener('click', () => {
    void (async () => {
      const baseUrl = remoteUrlInput?.value.trim() ?? '';
      if (!baseUrl) {
        setStatus('请先填写 Base URL 再拉取模型列表', true);
        return;
      }
      if (remoteFetchModelsButton) remoteFetchModelsButton.disabled = true;
      setStatus('正在拉取远程模型列表…');
      try {
        const response = await fetch('/api/remote/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ baseUrl, apiKey: remoteApiKeyInput?.value.trim() ?? '' })
        });
        const payload = await response.json().catch(() => ({})) as { models?: string[]; error?: string };
        if (!response.ok) throw new Error(payload.error ?? `HTTP ${response.status}`);
        const models = payload.models ?? [];
        if (remoteModelList) {
          remoteModelList.innerHTML = '';
          for (const id of models) {
            const option = document.createElement('option');
            option.value = id;
            remoteModelList.appendChild(option);
          }
        }
        setStatus(`已拉取 ${models.length} 个模型：点击「模型 ID」输入框即可从下拉列表选择。`);
      } catch (error) {
        setStatus(`拉取模型列表失败：${error instanceof Error ? error.message : String(error)}`, true);
      } finally {
        if (remoteFetchModelsButton) remoteFetchModelsButton.disabled = false;
      }
    })();
  });
  function remoteConfig(): Record<string, unknown> | undefined {
    if (modelProvider?.value !== 'remote') return undefined;
    return {
      baseUrl: remoteUrlInput?.value.trim() ?? '',
      model: remoteModelInput?.value.trim() ?? '',
      apiKey: remoteApiKeyInput?.value.trim() ?? '',
      timeoutMs: Number(remoteTimeoutInput?.value ?? 240000)
    };
  }
  function conceptConfig(): Record<string, unknown> | undefined {
    if (modelProvider?.value !== 'concept') return undefined;
    return {
      baseUrl: conceptUrlInput?.value.trim() ?? '',
      loraName: conceptLoraInput?.value.trim() ?? '',
      strength: Number(conceptStrengthInput?.value ?? 0.9),
      steps: Number(conceptStepsInput?.value ?? 25)
    };
  }
  async function attachSceneMesh(mesh: NonNullable<GeneratedScene['mesh']>): Promise<void> {
    if (modelDownload) {
      modelDownload.href = mesh.url;
      modelDownload.setAttribute('download', `xiaomo-${Date.now()}.glb`);
      modelDownload.hidden = false;
    }
    try {
      const model = await loadGltf(mesh.url, renderer as WebGLRenderer);
      core.showExternalModel(model.root);
      setStatus([
        status?.textContent ?? '',
        `Xiaomo 网格：${((mesh.bytes ?? 0) / 1024 / 1024).toFixed(2)} MB · ${((mesh.elapsedMs ?? 0) / 1000).toFixed(1)} s · ${mesh.device || 'device 未知'}${mesh.triangles ? ` · ${mesh.triangles.toLocaleString()} 个三角面` : ''}`
      ].join('\n'));
    } catch (error) {
      setStatus(`网格加载失败，已保留算子场景：${error instanceof Error ? error.message : String(error)}`, true);
    }
  }
  async function generateScene(
    prompt: string,
    options: { forceInference?: boolean; allowTemplateFallback?: boolean } = {}
  ): Promise<void> {
    if (promptInput) promptInput.value = prompt;
    if (modelDownload) modelDownload.hidden = true;
    const forceInference = options.forceInference ?? true;
    const allowTemplateFallback = options.allowTemplateFallback ?? !forceInference;
    const provider = (modelProvider?.value ?? 'local') as SceneModelProvider;
    generateButton!.disabled = true;
    setStatus(provider === 'concept'
      ? '正在通过 Qwen-Image-2.1 与 3D LoRA 生成概念图，并准备场景参数…'
      : forceInference
        ? provider === 'remote'
          ? '正在调用远程大模型推理 3D 形状与结构，算子网络准备场景参数…'
          : '正在调用本地 Qwen 推理 3D 形状与结构，算子网络准备场景参数…'
        : provider === 'remote'
          ? '正在调用远程大模型生成形状清单，算子网络准备场景参数…'
          : '正在理解关键词并生成形状清单，算子网络准备场景参数…');
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, provider, remote: remoteConfig(), concept: conceptConfig(), forceInference, allowTemplateFallback })
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` })) as { error?: string };
        throw new Error(payload.error ?? `HTTP ${response.status}`);
      }
      const result = await response.json() as SceneGenerationResult;
      if (result.scene) {
        applyScene(result.scene);
        if (result.scene.mesh) await attachSceneMesh(result.scene.mesh);
      }
      if (result.conceptImage && conceptPreview) {
        conceptPreview.src = result.conceptImage.url;
        conceptPreview.hidden = false;
      }
      setStatus(describeGeneration(result));
    } catch (error) {
      setStatus(`生成失败：${error instanceof Error ? error.message : String(error)}`, true);
    } finally {
      if (generateButton) generateButton.disabled = false;
    }
  }
  generateForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    void generateScene(promptInput?.value ?? '');
  });
  let reversePreviewUrl: string | null = null;
  function refreshReversePreview(): void {
    const file = reverseImageInput?.files?.[0];
    if (!reversePreview) return;
    if (reversePreviewUrl) {
      URL.revokeObjectURL(reversePreviewUrl);
      reversePreviewUrl = null;
    }
    if (!file) {
      reversePreview.hidden = true;
      reversePreview.removeAttribute('src');
      return;
    }
    reversePreviewUrl = URL.createObjectURL(file);
    reversePreview.src = reversePreviewUrl;
    reversePreview.hidden = false;
  }
  function revealRemoteSettings(): void {
    const menu = remoteSettings?.closest('.menu') as HTMLElement | null;
    const menus = document.querySelectorAll('#menubar .menu');
    menus.forEach((item) => item.classList.toggle('open', item === menu));
    if (remoteSettings) remoteSettings.open = true;
    remoteUrlInput?.focus();
  }
  async function generateFromImage(options: { image: string; sourceLabel: string } | null = null): Promise<void> {
    let image: string;
    let sourceLabel: string;
    if (options) {
      image = options.image;
      sourceLabel = options.sourceLabel;
    } else {
      const file = reverseImageInput?.files?.[0];
      if (!file) {
        setStatus('请先选择一张参考图片', true);
        return;
      }
      if (file.size > MAX_REVERSE_IMAGE_BYTES) {
        setStatus('参考图片超过 8 MB，请先压缩后再试', true);
        return;
      }
      try {
        image = await readImageDataUrl(file);
      } catch (error) {
        setStatus(`读取图片失败：${error instanceof Error ? error.message : String(error)}`, true);
        return;
      }
      sourceLabel = file.name;
    }
    if (reverseGenerateButton) reverseGenerateButton.disabled = true;
    if (modelDownload) modelDownload.hidden = true;
    const useLocalVision = reverseLocalVisionInput?.checked ?? true;
    const meshProvider = mesh3dProviderSelect?.value === 'local'
      ? 'local'
      : mesh3dProviderSelect?.value === 'hunyuan'
        ? 'hunyuan'
        : 'tripo';
    const tripoKey = tripoApiKeyInput?.value.trim() ?? '';
    const hunyuanKey = hunyuanApiKeyInput?.value.trim() ?? '';
    if (meshProvider === 'tripo' && !tripoKey) {
      setStatus('云端 Tripo 需要先填写 Tripo API Key（tsk_ 开头，可在下方 Tripo API Key 框粘贴）', true);
      return;
    }
    if (meshProvider === 'hunyuan' && !hunyuanKey) {
      setStatus('腾讯混元 3D 需要先填写腾讯云 API Key（sk- 开头，可在下方腾讯混元 API Key 框粘贴）', true);
      return;
    }
    setStatus(meshProvider === 'tripo'
      ? '正在调用云端 Tripo 生成高精度 3D 模型（带 PBR 纹理，约 20-90 秒）…'
      : meshProvider === 'hunyuan'
        ? '正在调用腾讯混元 3D（专业版）生成高精度 3D 模型（带纹理，约 30-120 秒）…'
        : useLocalVision
          ? '正在调用本地 MiniCPM-V 识图，并由 Xiaomo 管线重建网格（首次加载模型需要等待）…'
          : '正在识别图片，并由 Xiaomo 管线重建网格…');
    try {
      const response = await fetch('/api/image-to-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image,
          withMesh: true,
          localVision: useLocalVision,
          meshProvider,
          tripoApiKey: meshProvider === 'tripo' ? tripoKey : '',
          tripoModel: tripoModelInput?.value.trim() ?? '',
          hunyuanApiKey: meshProvider === 'hunyuan' ? hunyuanKey : '',
          hunyuanModel: hunyuanModelInput?.value.trim() ?? '',
          visionModel: reverseVisionModelInput?.value.trim() ?? '',
          remote: {
            baseUrl: remoteUrlInput?.value.trim() ?? '',
            model: remoteModelInput?.value.trim() ?? '',
            apiKey: remoteApiKeyInput?.value.trim() ?? '',
            timeoutMs: Number(remoteTimeoutInput?.value ?? 240000)
          }
        })
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` })) as { error?: string };
        if (response.status === 503 && !useLocalVision) revealRemoteSettings();
        throw new Error(payload.error ?? `HTTP ${response.status}`);
      }
      const result = await response.json() as Partial<SceneGenerationResult> & {
        prompt?: string;
        model?: string;
        mesh?: NonNullable<GeneratedScene['mesh']>;
        meshError?: string;
        visionError?: string;
      };
      if (result.scene && result.params && typeof result.seed === 'number' && result.diagnostics) {
        const plan = result as SceneGenerationResult;
        const scene = plan.scene;
        if (!scene) throw new Error('视觉模型没有返回可用的场景');
        applyScene(scene);
        if (plan.source === 'vision+operators' || plan.source === 'vision+qwen+operators' || plan.source === 'mesh+operators') {
          engine.world.ambientColor = Color.fromString('#B9C6D4');
          core.pointLight.color.copy(Color.fromString('#FFFFFF'));
        }
        setStatus([
          describeGeneration(plan),
          `图片来源：${sourceLabel} · 视觉模型 ${result.model ?? plan.diagnostics.modelName ?? 'vision'} · ${scene.objects.length} 个部件`,
          result.visionError ? `视觉模型不可用，已由 Xiaomo 网格完成重建：${result.visionError}` : ''
        ].filter(Boolean).join('\n'));
        if (scene.mesh) await attachSceneMesh(scene.mesh);
        else if (result.meshError) setStatus(`${status?.textContent ?? ''}\n网格重建失败，已回退算子场景：${result.meshError}`);
        return;
      }
      if (!result.prompt) throw new Error('视觉模型没有返回可用的场景描述');
      setStatus(`图片识别完成（${result.model ?? '视觉模型'}）：${result.prompt}\n正在计算算子并渲染…`);
      await generateScene(result.prompt, { forceInference: true, allowTemplateFallback: true });
      setStatus(`${status?.textContent ?? ''}\n图片来源：${sourceLabel} · 识别：${result.prompt}`);
      if (result.mesh) await attachSceneMesh(result.mesh);
      else if (result.meshError) setStatus(`${status?.textContent ?? ''}\n网格重建失败：${result.meshError}`);
    } catch (error) {
      setStatus(`图片反向推理失败：${error instanceof Error ? error.message : String(error)}`, true);
    } finally {
      if (reverseGenerateButton) reverseGenerateButton.disabled = false;
    }
  }
  reverseImageInput?.addEventListener('change', refreshReversePreview);
  reverseGenerateButton?.addEventListener('click', () => {
    void generateFromImage();
  });
  async function textToImageThenScene(): Promise<void> {
    const prompt = t2iPromptInput?.value.trim() ?? '';
    if (!prompt) {
      setStatus('请先输入文生图提示词', true);
      return;
    }
    const imageModel = t2iModelInput?.value.trim() ?? '';
    if (!imageModel) {
      setStatus('请填写图片模型 ID（如 doubao-seedream-5-0-flash）', true);
      return;
    }
    const apiKey = remoteApiKeyInput?.value.trim() ?? '';
    if (!remoteUrlInput?.value.trim() || !apiKey) {
      setStatus('文生图需要在「模型」菜单填写远程 Base URL 与 API Key（可用「词易 tokease 预设」快速填入）', true);
      revealRemoteSettings();
      return;
    }
    if (t2iGenerateButton) t2iGenerateButton.disabled = true;
    setStatus(`正在调用 ${imageModel} 生成参考图…`);
    try {
      const response = await fetch('/api/text-to-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          remote: {
            baseUrl: remoteUrlInput.value.trim(),
            model: imageModel,
            apiKey,
            timeoutMs: Number(remoteTimeoutInput?.value ?? 240000)
          }
        })
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: `HTTP ${response.status}` })) as { error?: string };
        if (response.status === 503) revealRemoteSettings();
        throw new Error(payload.error ?? `HTTP ${response.status}`);
      }
      const result = await response.json() as { url: string; dataUrl: string; model: string; elapsedMs: number };
      if (reversePreviewUrl) {
        URL.revokeObjectURL(reversePreviewUrl);
        reversePreviewUrl = null;
      }
      if (reversePreview) {
        reversePreview.src = result.url;
        reversePreview.hidden = false;
      }
      setStatus(`概念图生成完成（${result.model} · ${(result.elapsedMs / 1000).toFixed(1)} s），正在识别并生成 3D 模型…`);
      await generateFromImage({ image: result.dataUrl, sourceLabel: `文生图（${result.model}）` });
      setStatus(`${status?.textContent ?? ''}\n概念图已保存：${result.url}`);
    } catch (error) {
      setStatus(`文生图失败：${error instanceof Error ? error.message : String(error)}`, true);
    } finally {
      if (t2iGenerateButton) t2iGenerateButton.disabled = false;
    }
  }
  t2iGenerateButton?.addEventListener('click', () => {
    void textToImageThenScene();
  });
  const modelFileInput = dom<HTMLInputElement>('model-file');
  const modelUrlInput = dom<HTMLInputElement>('model-url');
  const loadModelButton = dom<HTMLButtonElement>('load-model');
  const modelRotateInput = dom<HTMLInputElement>('model-rotate');
  let modelRotate = modelRotateInput?.checked ?? false;
  modelRotateInput?.addEventListener('change', () => {
    modelRotate = modelRotateInput.checked;
  });
  async function loadExternalModel(source?: string | ArrayBuffer): Promise<void> {
    const input = source ?? (modelFileInput?.files?.[0]
      ? await modelFileInput.files[0].arrayBuffer()
      : modelUrlInput?.value.trim());
    if (!input) throw new Error('请选择 GLB/GLTF 文件，或填写模型 URL');
    if (loadModelButton) loadModelButton.disabled = true;
    try {
      setStatus('正在解析模型网格、材质与贴图…');
      const model = await loadGltf(input, renderer as WebGLRenderer);
      core.showExternalModel(model.root);
      layersPanel?.refresh();
      setStatus([
        'GLB/GLTF 模型加载完成',
        `${model.stats.nodes} 个节点 · ${model.stats.meshes} 个网格 · ${model.stats.triangles.toLocaleString()} 个三角面 · ${model.stats.textures} 张贴图`,
        ...model.warnings
      ].join('\n'));
    } finally {
      if (loadModelButton) loadModelButton.disabled = false;
    }
  }
  loadModelButton?.addEventListener('click', () => {
    void loadExternalModel().catch((error) => {
      setStatus(`模型加载失败：${error instanceof Error ? error.message : String(error)}`, true);
    });
  });
  engine.onUpdate((deltaTime: number) => {
    const root = core.getExternalRoot();
    if (root && modelRotate) root.transform.rotateY(deltaTime * 0.28);
  });
  setupGalleryPanel({
    renderer: renderer as WebGLRenderer,
    sceneRoot: engine.world.root,
    loadSingle: (source) => loadExternalModel(source),
    notify
  });
  let editorActive = false;
  const editor = setupMeshEditorPanel({
    engine,
    renderer: renderer as WebGLRenderer,
    canvas,
    sceneRoot: engine.world.root,
    getActiveModelRoot: () => core.getExternalRoot() ?? engine.world.root,
    controls,
    notify,
    onActiveChanged: (active) => {
      editorActive = active;
    }
  });
  bindMeshEditorPanel(document, editor);
  const lensPanel: LensPanel = setupLensPanel({ controls, cameraNode, canvas });
  setupPosterPanel({
    captureScene: () => {
      engine.renderOnce();
      const snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      const snapshotContext = snapshot.getContext('2d');
      if (!snapshotContext) return null;
      snapshotContext.drawImage(canvas, 0, 0);
      return snapshot;
    }
  });
  setupMaterialManager({
    getScene: () => (core.getLastScene() as GeneratedScene | null),
    getOpacities: () => core.motions.map((motion) => motion.mesh.material.opacity),
    apply: (scene, opacities) => {
      applyScene(scene);
      for (let index = 0; index < opacities.length; index += 1) {
        const motion = core.motions[index];
        if (!motion) continue;
        const material = motion.mesh.material;
        const opacity = opacities[index] ?? 1;
        material.opacity = opacity;
        material.alphaMode = opacity < 1 ? 'blend' : 'opaque';
        material.depthWrite = opacity >= 1;
        material.markDirty();
      }
      core.setLastScene(scene);
    }
  });
  setupCodeEditorPanel({
    getScene: () => (core.getLastScene() as GeneratedScene | null),
    applyScene: (scene) => {
      applyScene(scene);
      core.setLastScene(scene);
    }
  });
  layersPanel = setupLayersPanel({
    getLayers: () => core.currentLayers(),
    notify
  });
  algorithmMode = setupAlgorithmMode({
    getTargets: () => core.xrayTargets()
  });
  algorithmToggle?.addEventListener('click', () => {
    if (!algorithmMode) return;
    const next = !algorithmMode.isEnabled();
    if (next) {
      if (xrayEnabled) {
        if (xrayToggle) xrayToggle.checked = false;
        setXrayEnabled(false);
      }
      if (normalEnabled) {
        if (normalToggle) normalToggle.checked = false;
        setNormalEnabled(false);
      }
      stopRoughcast();
    }
    algorithmMode.setEnabled(next);
    if (algorithmToggle) {
      algorithmToggle.textContent = next ? '关闭独立算法' : '开启独立算法';
      algorithmToggle.classList.toggle('active', next);
    }
  });
  const pluginSlot = dom<HTMLElement>('visual-plugins');
  if (pluginSlot) {
    particlePlugin = installParticlePlugin({
      mount: pluginSlot,
      addMesh: (mesh) => engine.addMesh(mesh),
      getAnchor: () => controls.target,
      getRadius: () => Math.max(1.6, controls.distance * 0.5)
    });
    hairPlugin = installHairPlugin({
      mount: pluginSlot,
      addMesh: (mesh) => engine.addMesh(mesh),
      getAnchor: () => controls.target,
      getRadius: () => Math.max(1.2, controls.distance * 0.28)
    });
    roughcastPlugin = installRoughcastPlugin({
      mount: pluginSlot,
      getTargets: () => core.xrayTargets(),
      onRequestExclusive: () => {
        if (xrayEnabled) {
          if (xrayToggle) xrayToggle.checked = false;
          setXrayEnabled(false);
        }
        if (normalEnabled) {
          if (normalToggle) normalToggle.checked = false;
          setNormalEnabled(false);
        }
        if (algorithmMode?.isEnabled()) {
          algorithmMode.setEnabled(false);
          if (algorithmToggle) {
            algorithmToggle.textContent = '开启独立算法';
            algorithmToggle.classList.remove('active');
          }
        }
      }
    });
  }
  const toolbar = dom<HTMLDivElement>('view-tools');
  if (toolbar) {
    toolbar.classList.add('show');
    const quadButton = toolbar.querySelector<HTMLButtonElement>('#view-quad');
    const setActive = (view: ViewPreset): void => {
      const buttons = Array.from(toolbar.querySelectorAll<HTMLButtonElement>('button'));
      for (const button of buttons) {
        button.classList.toggle('active', button.dataset.view === view);
      }
    };
    for (const button of Array.from(toolbar.querySelectorAll<HTMLButtonElement>('button'))) {
      if (button === quadButton) {
        button.addEventListener('click', () => {
          dom<HTMLButtonElement>('video-quad')?.click();
        });
        continue;
      }
      button.addEventListener('click', () => {
        const view = button.dataset.view as ViewPreset | undefined;
        if (!view) return;
        core.releaseFollow();
        controls.setView(view);
        setActive(view);
      });
    }
  }
  {
    const preference: GPUPreference = resolveInitialGPUPreference() ?? 'default';
    const info = probeGPU(preference);
    const kind: GPUKind = info
      ? (info.kind ?? classifyGPU(info.renderer, info.vendor))
      : 'unknown';
    const current = dom<HTMLElement>('gpu-current');
    if (current) {
      const label = preference === 'high-performance' ? '高性能显卡（独显优先）'
        : preference === 'low-power' ? '省电显卡（集显优先）'
        : '系统自动';
      if (info) {
        const name = info.unmasked ? info.renderer : `${info.renderer}（浏览器未披露型号）`;
        current.textContent = `偏好：${label} · 实际：${gpuKindLabel(kind)} · ${name}`;
      } else {
        current.textContent = `偏好：${label} · 未能探测显卡`;
      }
    }
    const fix = dom<HTMLElement>('gpu-fix');
    if (fix) {
      if (kind === 'discrete') {
        fix.hidden = true;
      } else {
        fix.hidden = false;
        fix.textContent = '当前未使用独立显卡。Windows 下网页无法强制切卡，请在项目根目录运行 ';
        const code = document.createElement('code');
        code.textContent = 'npm run gpu:high';
        fix.appendChild(code);
        fix.appendChild(document.createTextNode(
          '，然后完全关闭浏览器再打开。可用 npm run gpu:status 查询状态。'
        ));
      }
    }
    dom<HTMLButtonElement>('gpu-reconfigure')?.addEventListener('click', () => restartGPUOnboarding());
  }
  setupRadialMenu(canvas.id);
  const globalWindow = window as unknown as Record<string, unknown>;
  globalWindow.__videoHome = {
    generate: generateScene,
    generateFromImage,
    loadModel: loadExternalModel,
    applyScene,
    editor,
    lens: lensPanel,
    get core() {
      return core;
    }
  };
  setStatus('首页功能套件已接入视频舞台：场景 / 生成 / 导入 / 作品 / 网格 / 镜头 / 光影 / 插件 / 海报 / 材质 / 代码 均可直接使用');
}
