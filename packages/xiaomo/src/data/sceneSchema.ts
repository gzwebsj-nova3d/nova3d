export type SceneGeometry = 'box' | 'sphere' | 'icosphere' | 'capsule' | 'cylinder' | 'cone' | 'pyramid' | 'wedge' | 'torus' | 'ribbon';
export type SceneAnimation = 'static' | 'float' | 'spin' | 'orbit';
export type SceneCameraMotion = 'static' | 'orbit' | 'dolly' | 'crane' | 'sway';
export type SceneVec3 = [number, number, number];
export interface GeneratedSceneObject {
  geometry: SceneGeometry;
  position: SceneVec3;
  scale: SceneVec3;
  rotation: SceneVec3;
  color: string;
  metallic: number;
  roughness: number;
  emissive: string;
  animation: SceneAnimation;
}
export interface SceneMesh {
  url: string;
  bytes?: number;
  elapsedMs?: number;
  device?: string;
  triangles?: number;
}
export interface GeneratedScene {
  title: string;
  background: string;
  fog: string;
  cameraDistance: number;
  ambient: number;
  objects: GeneratedSceneObject[];
  mesh?: SceneMesh;
  cameraMotion?: SceneCameraMotion;
  cameraSpeed?: number;
}
export interface QwenSceneResult {
  scene: GeneratedScene;
  raw: string;
  elapsedMs: number;
  model: string;
  finishReason: string | null;
  entry: SceneEntry;
}
export type SceneEntry = 'function_call' | 'json_mode';
export interface QwenSceneClientOptions {
  baseUrl?: string;
  model?: string;
  apiKey?: string;
  timeoutMs?: number;
  temperature?: number;
  maxTokens?: number;
}
const GEOMETRIES = new Set<SceneGeometry>(['box', 'sphere', 'icosphere', 'capsule', 'cylinder', 'cone', 'pyramid', 'wedge', 'torus', 'ribbon']);
const ANIMATIONS = new Set<SceneAnimation>(['static', 'float', 'spin', 'orbit']);
const CAMERA_MOTIONS = new Set<SceneCameraMotion>(['static', 'orbit', 'dolly', 'crane', 'sway']);
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
export const QWEN_SCENE_SYSTEM_PROMPT = `You convert a short keyword into a compact recognizable 3D diorama.
Return only one minified JSON object on a single line. Do not include reasoning, markdown, explanations, or trailing text.

JSON schema:
{
  "title": string,
  "background": "#RRGGBB",
  "fog": "#RRGGBB",
  "cameraDistance": number,
  "ambient": number,
  "cameraMotion": "static|orbit|dolly|crane|sway",
  "cameraSpeed": number,
  "objects": [
    {
      "geometry": "box|sphere|icosphere|capsule|cylinder|cone|pyramid|wedge|torus|ribbon",
      "position": [x,y,z],
      "scale": [x,y,z],
      "rotation": [x,y,z],
      "color": "#RRGGBB",
      "metallic": number,
      "roughness": number,
      "emissive": "#RRGGBB",
      "animation": "static|float|spin|orbit"
    }
  ]
}

Rules:
- Use 6 to 9 objects for a single subject. Use 12 to 24 objects for architecture, street, city, building, or landscape keywords.
- Build the requested subject part by part with attached, proportionate details. Every object must be obviously part of the subject.
- Keep the entire response under 2200 tokens. Use a short title and avoid redundant details.
- Never replace the subject with abstract art, random objects, or repeated duplicates.
- scale multiplies unit primitives. Main forms use 0.8 to 2.0; small details use 0.12 to 0.6.
- Y is up, front is +Z, and position is the object center. A ground-standing object's center y is half its final scaled height.
- Street/city scenes: the road runs along Z through the origin; place buildings in two rows on both sides, aligned and facing the road; keep roofs flat with a dark trim box; add window strips as thin emissive boxes on the facades; repeat trees and street lamps along the sidewalks. Do not add a large ground slab because the renderer already supplies the ground.
- Never leave objects floating and never let neighbors intersect. Offset window strips and trims at least 0.06 outside walls to avoid coplanar z-fighting flicker.
- cone and pyramid tips point +Y. Use rotation [90,0,0] to point them toward +Z.
- wedge is a gable roof with its ridge along Z. Use it for cabin roofs.
- icosphere has flat facets for a stylized low-poly look. capsule has rounded ends and works well for limbs.
- ribbon is a curved tapered strip for cloth, scarves, and flowing decorations.
- Keep x/z between -4.5 and 4.5, y between 0 and 6, scale components between 0.12 and 2.5.
- rotation values are Euler degrees. metallic and roughness are between 0 and 1.
- Ordinary objects must use emissive #000000. Only windows, lamps, engines, and neon may glow.
- cameraDistance is between 6 and 16, ambient is between 0.15 and 0.65.
- cameraMotion picks a subtle cinematic camera move: orbit for showcase turntable, dolly for slow push-in, crane for vertical reveal, sway for gentle horizontal drift. Use static only when the subject should stay fixed. cameraSpeed is 0.2 to 2.
- Choose a coherent, slightly desaturated palette that clearly communicates the keyword; avoid pure black or pure white large surfaces.`;
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
export function requireRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`${label} 必须是对象`);
  return value;
}
export function requireString(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} 必须是非空字符串`);
  return value.trim();
}
function requireNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${label} 必须是有限数值`);
  }
  return value;
}
function requireColor(value: unknown, label: string): string {
  if (typeof value !== 'string' || !COLOR_PATTERN.test(value)) {
    throw new Error(`${label} 必须是 #RRGGBB 格式`);
  }
  return value.toUpperCase();
}
function requireVec3(value: unknown, label: string): SceneVec3 {
  if (!Array.isArray(value) || value.length !== 3) throw new Error(`${label} 必须包含 3 个数值`);
  return value.map((item) => requireNumber(item, label)) as SceneVec3;
}
function normalizePosition(value: SceneVec3, bounds: SceneBounds): SceneVec3 {
  return [
    clamp(value[0], ...bounds.positionX),
    clamp(value[1], ...bounds.positionY),
    clamp(value[2], ...bounds.positionZ)
  ];
}
function normalizeScale(value: SceneVec3, bounds: SceneBounds): SceneVec3 {
  return value.map((item) => clamp(item, ...bounds.scale)) as SceneVec3;
}
function normalizeRotation(value: SceneVec3): SceneVec3 {
  return value.map((item) => {
    const wrapped = ((item + 180) % 360 + 360) % 360 - 180;
    return Math.round(wrapped * 100) / 100;
  }) as SceneVec3;
}
export const SCENE_TOOL_NAME = 'build_scene';
const SCENE_VEC3_SCHEMA = { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 } as const;
export const SCENE_TOOL_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    background: { type: 'string' },
    fog: { type: 'string' },
    cameraDistance: { type: 'number' },
    ambient: { type: 'number' },
    cameraMotion: { type: 'string', enum: ['static', 'orbit', 'dolly', 'crane', 'sway'] },
    cameraSpeed: { type: 'number' },
    objects: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          geometry: { type: 'string', enum: ['box', 'sphere', 'icosphere', 'capsule', 'cylinder', 'cone', 'pyramid', 'wedge', 'torus', 'ribbon'] },
          position: SCENE_VEC3_SCHEMA,
          scale: SCENE_VEC3_SCHEMA,
          rotation: SCENE_VEC3_SCHEMA,
          color: { type: 'string' },
          metallic: { type: 'number' },
          roughness: { type: 'number' },
          emissive: { type: 'string' },
          animation: { type: 'string', enum: ['static', 'float', 'spin', 'orbit'] }
        },
        required: ['geometry', 'position', 'scale', 'rotation', 'color', 'metallic', 'roughness', 'emissive', 'animation']
      },
      maxItems: 24
    }
  },
  required: ['title', 'background', 'fog', 'cameraDistance', 'ambient', 'objects']
} as const;
export const SCENE_TOOL = {
  type: 'function',
  function: {
    name: SCENE_TOOL_NAME,
    description: 'Build a compact recognizable 3D diorama and return the structured scene JSON.',
    parameters: SCENE_TOOL_SCHEMA
  }
} as const;
export type ScenePreset = 'llm' | 'template';
export interface SceneBounds {
  positionX: readonly [number, number];
  positionY: readonly [number, number];
  positionZ: readonly [number, number];
  scale: readonly [number, number];
  cameraDistance: readonly [number, number];
  ambient: readonly [number, number];
}
export const SCENE_BOUNDS: Record<ScenePreset, SceneBounds> = {
  llm: {
    positionX: [-5, 5],
    positionY: [0, 6],
    positionZ: [-5, 5],
    scale: [0.12, 2.5],
    cameraDistance: [4, 18],
    ambient: [0.05, 1]
  },
  template: {
    positionX: [-8, 8],
    positionY: [-1, 8],
    positionZ: [-13, 13],
    scale: [0.01, 30],
    cameraDistance: [4, 18],
    ambient: [0.05, 1]
  }
};
export interface ValidateSceneOptions {
  maxObjects?: number;
  preset?: ScenePreset;
  bounds?: Partial<SceneBounds>;
}
export function validateGeneratedScene(value: unknown, options: ValidateSceneOptions = {}): GeneratedScene {
  const preset: ScenePreset = options.preset ?? 'llm';
  const bounds: SceneBounds = { ...SCENE_BOUNDS[preset], ...options.bounds };
  const maxObjects = Math.max(1, Math.floor(options.maxObjects ?? (preset === 'template' ? 128 : 24)));
  const root = requireRecord(value, '场景');
  const title = requireString(root.title, 'title').slice(0, 80);
  const background = requireColor(root.background, 'background');
  const fog = requireColor(root.fog, 'fog');
  const cameraDistance = clamp(requireNumber(root.cameraDistance, 'cameraDistance'), ...bounds.cameraDistance);
  const ambient = clamp(requireNumber(root.ambient, 'ambient'), ...bounds.ambient);
  const cameraMotion: SceneCameraMotion = typeof root.cameraMotion === 'string' && CAMERA_MOTIONS.has(root.cameraMotion as SceneCameraMotion)
    ? root.cameraMotion as SceneCameraMotion
    : 'static';
  const cameraSpeed = typeof root.cameraSpeed === 'number' && Number.isFinite(root.cameraSpeed)
    ? clamp(root.cameraSpeed, 0.2, 2)
    : 1;
  if (!Array.isArray(root.objects) || root.objects.length === 0) {
    throw new Error('objects 必须是非空数组');
  }
  const objects = root.objects.slice(0, maxObjects).map((item, index) => {
    const label = `objects[${index}]`;
    const object = requireRecord(item, label);
    if (typeof object.geometry !== 'string' || !GEOMETRIES.has(object.geometry as SceneGeometry)) {
      throw new Error(`${label}.geometry 不受支持`);
    }
    if (typeof object.animation !== 'string' || !ANIMATIONS.has(object.animation as SceneAnimation)) {
      throw new Error(`${label}.animation 不受支持`);
    }
    return {
      geometry: object.geometry as SceneGeometry,
      position: normalizePosition(requireVec3(object.position, `${label}.position`), bounds),
      scale: normalizeScale(requireVec3(object.scale, `${label}.scale`), bounds),
      rotation: normalizeRotation(requireVec3(object.rotation, `${label}.rotation`)),
      color: requireColor(object.color, `${label}.color`),
      metallic: clamp(requireNumber(object.metallic, `${label}.metallic`), 0, 1),
      roughness: clamp(requireNumber(object.roughness, `${label}.roughness`), 0, 1),
      emissive: requireColor(object.emissive, `${label}.emissive`),
      animation: object.animation as SceneAnimation
    } satisfies GeneratedSceneObject;
  });
  return { title, background, fog, cameraDistance, ambient, objects, cameraMotion, cameraSpeed };
}
export function parseGeneratedScene(content: string): GeneratedScene {
  if (typeof content !== 'string' || !content.trim()) throw new Error('Qwen 返回了空场景');
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('Qwen 输出中找不到 JSON 对象');
    try {
      parsed = JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      throw new Error('Qwen 输出的 JSON 无法解析');
    }
  }
  return validateGeneratedScene(parsed);
}
export class QwenSceneError extends Error {
  readonly status: number | null;
  readonly body: string;
  constructor(message: string, status: number | null = null, body = '') {
    super(message);
    this.name = 'QwenSceneError';
    this.status = status;
    this.body = body;
  }
}
