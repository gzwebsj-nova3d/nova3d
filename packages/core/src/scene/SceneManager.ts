export interface SceneData {
  id: string;
  name?: string;
  version: string;
  nodes: NodeData[];
  rootId: string;
}
export interface NodeData {
  id: string;
  name: string;
  type: 'node' | 'camera' | 'light' | 'mesh';
  transform?: TransformData;
  children?: string[];
  userData?: Record<string, unknown>;
  materialId?: string;
  meshId?: string;
}
export interface TransformData {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}
export class SceneManager {
  private _scenes: Map<string, SceneData> = new Map();
  private _currentSceneId: string | null = null;
  get sceneList(): SceneData[] {
    return Array.from(this._scenes.values());
  }
  getCurrentScene(): SceneData | null {
    return this._currentSceneId ? this._scenes.get(this._currentSceneId) || null : null;
  }
  addScene(sceneData: SceneData): void {
    this._scenes.set(sceneData.id, sceneData);
  }
  getScene(id: string): SceneData | undefined {
    return this._scenes.get(id);
  }
  setCurrentScene(id: string): void {
    if (!this._scenes.has(id)) {
      throw new Error(`[Nova3D] 场景 "${id}" 不存在`);
    }
    this._currentSceneId = id;
  }
  async loadScene(data: SceneData): Promise<void> {
    this._scenes.set(data.id, data);
    this._currentSceneId = data.id;
  }
  saveScene(scene: SceneData): void {
    this._scenes.set(scene.id, scene);
  }
  removeScene(id: string): void {
    this._scenes.delete(id);
    if (this._currentSceneId === id) {
      this._currentSceneId = null;
    }
  }
  clearScenes(): void {
    this._scenes.clear();
    this._currentSceneId = null;
  }
}
export const sceneManager = new SceneManager();
