import type { Actor, LightingRig, Prop, SceneAsset, Shot, VideoProject } from './types';
export interface VideoStorage {
  join(...parts: string[]): string;
  mkdir(path: string): void | Promise<void>;
  writeBytes(path: string, data: Uint8Array): void | Promise<void>;
  writeText(path: string, text: string): void | Promise<void>;
}
export class MemoryStorage implements VideoStorage {
  readonly files = new Map<string, Uint8Array>();
  private readonly _dirs = new Set<string>();
  join(...parts: string[]): string {
    return parts.filter(Boolean).join('/').replace(/\/+/g, '/');
  }
  mkdir(path: string): void {
    this._dirs.add(path);
  }
  writeBytes(path: string, data: Uint8Array): void {
    this.files.set(path, new Uint8Array(data));
  }
  writeText(path: string, text: string): void {
    this.files.set(path, new TextEncoder().encode(text));
  }
  text(path: string): string {
    const data = this.files.get(path);
    return data ? new TextDecoder().decode(data) : '';
  }
  bytes(path: string): Uint8Array | undefined {
    return this.files.get(path);
  }
  get directories(): readonly string[] {
    return Array.from(this._dirs);
  }
  clear(): void {
    this.files.clear();
    this._dirs.clear();
  }
}
export function makeLightingRig(preset: LightingRig['preset'] = 'three-point'): LightingRig {
  const table: Record<LightingRig['preset'], Omit<LightingRig, 'key' | 'fill' | 'rim' | 'practicals' | 'id'>> = {
    'three-point': {
      preset: 'three-point', ambient: 0.32, ambientColor: '#b8c7ff', flicker: 0
    },
    daylight: {
      preset: 'daylight', ambient: 0.58, ambientColor: '#dcecff', flicker: 0
    },
    night: {
      preset: 'night', ambient: 0.14, ambientColor: '#5c6f9e', flicker: 0.08
    },
    'golden-hour': {
      preset: 'golden-hour', ambient: 0.36, ambientColor: '#ffd9a8', flicker: 0
    },
    studio: {
      preset: 'studio', ambient: 0.42, ambientColor: '#ffffff', flicker: 0
    },
    dramatic: {
      preset: 'dramatic', ambient: 0.18, ambientColor: '#7a4f6d', flicker: 0.12
    }
  };
  const base = table[preset];
  return {
    ...base,
    key: { id: `${preset}-key`, type: 'key', color: preset === 'night' ? '#8fb6ff' : '#fff0d0', intensity: 1, position: [4, 7, 5] },
    fill: { id: `${preset}-fill`, type: 'fill', color: '#bcd2ff', intensity: 0.45, position: [-5, 3, 4] },
    rim: { id: `${preset}-rim`, type: 'rim', color: '#ffb27a', intensity: 0.7, position: [0, 5, -6] },
    practicals: []
  };
}
export function presetForTime(timeOfDay: string): LightingRig['preset'] {
  const text = timeOfDay.toLowerCase();
  if (text.includes('夜') || text.includes('night')) return 'night';
  if (text.includes('黄昏') || text.includes('日落') || text.includes('dusk')) return 'golden-hour';
  if (text.includes('棚') || text.includes('studio')) return 'studio';
  if (text.includes('日') || text.includes('day') || text.includes('晨')) return 'daylight';
  if (text.includes('戏') || text.includes('dram')) return 'dramatic';
  return 'three-point';
}
export function makeCameraShot(seed: number, size: Shot['size']): Shot['camera'] {
  const distance = size === 'establishing' ? 12 : size === 'wide' ? 9 : size === 'medium' ? 6.4 : 4.2;
  const angle = ((seed % 7) - 3) * 0.09;
  return {
    position: [Math.sin(angle) * distance, size === 'insert' ? 1.8 : 2.7, Math.cos(angle) * distance],
    target: [0, 1.35, 0],
    fov: size === 'establishing' ? 58 : size === 'close' ? 38 : 48,
    roll: 0,
    motion: 'static',
    motionSpeed: 1,
    keyframes: []
  };
}
export function createEmptyProject(options: {
  id?: string;
  title?: string;
  fps?: number;
  width?: number;
  height?: number;
} = {}): VideoProject {
  const fps = options.fps && options.fps > 0 ? Math.floor(options.fps) : 24;
  const width = options.width && options.width > 0 ? Math.floor(options.width) : 320;
  const height = options.height && options.height > 0 ? Math.floor(options.height) : 180;
  return {
    id: options.id ?? 'project-001',
    title: options.title ?? '未命名影片',
    version: 1,
    fps,
    resolution: [width, height],
    screenplay: { id: 'script-001', title: options.title ?? '未命名影片', logline: '', scenes: [] },
    scenes: [],
    actors: [],
    props: [],
    shots: [],
    timeline: { fps, duration: 0, tracks: [] },
    production: {
      title: options.title ?? '未命名影片',
      director: '未指定',
      producer: '未指定',
      crew: [],
      schedule: [],
      budget: [],
      contingency: 0.1
    }
  };
}
export function ensureActor(project: VideoProject, name: string): Actor {
  const existing = project.actors.find((actor) => actor.name === name);
  if (existing) return existing;
  const index = project.actors.length;
  const palette = ['#d9a066', '#6fa8dc', '#c77dff', '#8fd694', '#e07a5f'];
  const actor: Actor = {
    id: `actor-${String(index + 1).padStart(3, '0')}`,
    name,
    role: name,
    archetype: index === 0 ? 'lead' : index < 3 ? 'support' : 'extra',
    height: 1.68 + ((index * 7) % 5) * 0.04,
    color: palette[index % palette.length],
    accentColor: '#f4e3c1',
    traits: []
  };
  project.actors.push(actor);
  return actor;
}
export function ensureProp(project: VideoProject, name: string): Prop {
  const existing = project.props.find((prop) => prop.name === name);
  if (existing) return existing;
  const prop: Prop = {
    id: `prop-${String(project.props.length + 1).padStart(3, '0')}`,
    name,
    shape: 'box',
    color: '#9b7653',
    size: [0.55, 0.65, 0.55],
    tags: []
  };
  project.props.push(prop);
  return prop;
}
export function findScene(project: VideoProject, id: string): SceneAsset | undefined {
  return project.scenes.find((scene) => scene.id === id);
}
export function findShot(project: VideoProject, id: string): Shot | undefined {
  return project.shots.find((shot) => shot.id === id);
}
export function cloneShot(shot: Shot): Shot {
  return JSON.parse(JSON.stringify(shot)) as Shot;
}
