import type { GeneratedScene } from '../data/sceneSchema';
import { buildScene } from '@nova3d/engine';
import { generatedSceneToSpec } from '@nova3d/engine';
import { templateRegistry } from './templateRegistry';
import { createTemplateScene } from './sceneTemplates';
export async function loadSceneFromSpec(
  prompt: string,
  options?: {
    templateName?: string;                
    templateScene?: GeneratedScene;                            
    backgroundColor?: string;
    cameraDistance?: number;
    ambient?: number;
  }
): Promise<import('@nova3d/engine').World | null> {
  let scene: GeneratedScene | null = options?.templateScene ?? null;
  if (!scene && options?.templateName && templateRegistry.names.includes(options.templateName as never)) {
    scene = createTemplateScene(prompt, {
      title: options.templateName,
      background: options.backgroundColor ?? '#18202B',
      fog: options.backgroundColor ?? '#18202B',
      cameraDistance: options.cameraDistance ?? 17,
      ambient: options.ambient ?? 0.4,
    });
  }
  if (!scene) {
    const templateName = templateRegistry.match(prompt);
    if (!templateName) {
      console.warn(`[loadSceneFromSpec] 未匹配到模板：${prompt}`);
      return null;
    }
    scene = createTemplateScene(prompt, { title: templateName });
  }
  if (!scene) return null;
  const { World } = await import('@nova3d/engine');
  const world = new World();
  buildScene(world, generatedSceneToSpec(scene));
  return world;
}
export async function loadMultipleScenes(
  templateNames: string[]
): Promise<Map<string, import('@nova3d/engine').World>> {
  const scenes = new Map<string, import('@nova3d/engine').World>();
  for (const name of templateNames) {
    if (templateRegistry.names.includes(name as never)) {
      const world = await loadSceneFromSpec('', { templateName: name });
      if (world) scenes.set(name, world);
    }
  }
  return scenes;
}
export function getAvailableTemplates(): readonly string[] {
  return templateRegistry.names;
}
export function getMatchedTemplate(prompt: string): string | null {
  return templateRegistry.match(prompt) ?? null;
}
