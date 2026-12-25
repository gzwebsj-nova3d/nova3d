import type {
  GeneratedScene,
  GeneratedSceneObject,
  SceneGeometry,
  SceneVec3
} from '@nova3d/xiaomo';
import { validateGeneratedScene } from '@nova3d/xiaomo/data';
export interface CodeEditorPanelOptions {
  getScene: () => GeneratedScene | null;
  applyScene: (scene: GeneratedScene) => void;
}
export interface CodeEditorPanel {
  sync: () => void;
}
const MAX_OBJECTS = 128;
const DEFAULT_CODE = `// scene.objects：当前模型的部件数组
// 字段：geometry / position / scale / rotation / color / metallic / roughness / emissive / animation
// 示例：把方体部件改成拉丝钢，并新增一个深色底座
for (const part of scene.objects) {
  if (part.geometry === 'box') {
    part.metallic = 0.7;
    part.roughness = 0.3;
  }
}

api.add('cylinder', [0, 0.05, 0], [3.2, 0.1, 2.2], '#101820', {
  metallic: 0.2,
  roughness: 0.5
});`;
function cloneScene(scene: GeneratedScene): GeneratedScene {
  return JSON.parse(JSON.stringify(scene)) as GeneratedScene;
}
function validateEditedScene(value: unknown): GeneratedScene {
  return validateGeneratedScene(value, { preset: 'template', maxObjects: MAX_OBJECTS });
}
function createApi(scene: GeneratedScene) {
  return {
    add(
      geometry: SceneGeometry,
      position: SceneVec3,
      scale: SceneVec3,
      color = '#C9D4E0',
      options: Partial<GeneratedSceneObject> = {}
    ): number {
      if (scene.objects.length >= MAX_OBJECTS) throw new Error(`部件数量已达上限 ${MAX_OBJECTS}`);
      scene.objects.push({
        geometry,
        position: [...position] as SceneVec3,
        scale: [...scale] as SceneVec3,
        rotation: options.rotation ?? [0, 0, 0],
        color,
        metallic: options.metallic ?? 0.05,
        roughness: options.roughness ?? 0.8,
        emissive: options.emissive ?? '#000000',
        animation: options.animation ?? 'static'
      });
      return scene.objects.length - 1;
    },
    update(index: number, patch: Partial<GeneratedSceneObject>): GeneratedSceneObject {
      const target = scene.objects[index];
      if (!target) throw new Error(`没有第 ${index} 个部件`);
      Object.assign(target, patch);
      return target;
    },
    remove(index: number): void {
      if (!scene.objects[index]) throw new Error(`没有第 ${index} 个部件`);
      scene.objects.splice(index, 1);
    },
    clear(): void {
      scene.objects.length = 0;
    },
    background(color: string): void {
      scene.background = color;
      scene.fog = color;
    },
    cameraDistance(distance: number): void {
      scene.cameraDistance = distance;
    },
    get count(): number {
      return scene.objects.length;
    }
  };
}
export function setupCodeEditorPanel(options: CodeEditorPanelOptions): CodeEditorPanel {
  const editor = document.getElementById('code-editor') as HTMLTextAreaElement | null;
  const runButton = document.getElementById('code-run') as HTMLButtonElement | null;
  const syncButton = document.getElementById('code-sync') as HTMLButtonElement | null;
  const resetButton = document.getElementById('code-reset') as HTMLButtonElement | null;
  const status = document.getElementById('code-status') as HTMLDivElement | null;
  const menuButton = document.getElementById('code-menu-btn') as HTMLButtonElement | null;
  const noop: CodeEditorPanel = { sync: () => undefined };
  if (!editor) return noop;
  const editorField = editor;
  let baseline: GeneratedScene | null = null;
  function setStatus(message: string, isError = false): void {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('error', isError);
  }
  function sync(): void {
    const scene = options.getScene();
    baseline = scene ? cloneScene(scene) : null;
    if (baseline) {
      setStatus(`已载入当前模型：${baseline.objects.length} 个部件，可运行代码修改`);
    } else {
      setStatus('当前没有可编辑的生成场景，请先生成一个 3D 场景', true);
    }
  }
  function run(): void {
    if (!baseline) sync();
    if (!baseline) return;
    const source = editorField.value.trim();
    if (!source) {
      setStatus('代码为空，请先编写脚本', true);
      return;
    }
    try {
      const working = cloneScene(baseline);
      const api = createApi(working);
      const factory = new Function('scene', 'api', `"use strict";\n${source}`);
      const returned = factory(working, api) as unknown;
      const result = returned && typeof returned === 'object' && Array.isArray((returned as GeneratedScene).objects)
        ? returned
        : working;
      const normalized = validateEditedScene(result);
      options.applyScene(normalized);
      setStatus(`已应用 · ${normalized.objects.length} 个部件`);
    } catch (error) {
      setStatus(`代码运行失败：${error instanceof Error ? error.message : String(error)}`, true);
    }
  }
  function reset(): void {
    if (!baseline) {
      setStatus('还没有可还原的模型，请先同步当前场景', true);
      return;
    }
    editorField.value = DEFAULT_CODE;
    options.applyScene(cloneScene(baseline));
    setStatus(`已还原模型 · ${baseline.objects.length} 个部件`);
  }
  editorField.value = DEFAULT_CODE;
  runButton?.addEventListener('click', run);
  syncButton?.addEventListener('click', sync);
  resetButton?.addEventListener('click', reset);
  menuButton?.addEventListener('click', () => {
    window.setTimeout(sync, 0);
  });
  editorField.addEventListener('keydown', (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      run();
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = editorField.selectionStart;
      const end = editorField.selectionEnd;
      editorField.setRangeText('  ', start, end, 'end');
    }
  });
  setStatus('打开菜单会自动载入当前模型；点击「运行」应用修改');
  return { sync };
}
