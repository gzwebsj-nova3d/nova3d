import { createServer } from 'node:http';
import { connect } from 'node:net';
import { spawn, execSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readdirSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, extname, resolve, sep } from 'node:path';
import { KAUPropagator, TieredCache } from '@nova3d/accel';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.map': 'application/json',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary'
};
function sceneCacheLayer(key) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return hash % 8;
}
function gpuLayerArgs(gpuLayers, fitTargetMib) {
  const raw = String(gpuLayers ?? '24').trim().toLowerCase();
  if (raw === 'auto' || raw === 'all' || raw === '') {
    const target = Number(fitTargetMib);
    const mib = Number.isFinite(target) && target >= 0 ? Math.floor(target) : 1024;
    return ['--fit', 'on', '--fit-target', String(mib)];
  }
  const n = Number(raw);
  if (Number.isInteger(n) && n >= 0) return ['--gpu-layers', String(n)];
  return ['--gpu-layers', '24'];
}
const VISION_SCENE_PROMPT = `You analyze a reference image for a 3D diorama generator.
Reply with one concise Chinese sentence (no markdown, no bullet points, no lists) describing: the main subject, its key parts, materials, dominant colors, visual style, and a simple background.
Keep it under 160 Chinese characters and make it directly usable as a 3D scene keyword.`;
function extractMessageText(content) {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part && typeof part.text === 'string' ? part.text : ''))
      .join('')
      .trim();
  }
  return '';
}
function findLlamaServer() {
  if (process.env.NOVA_LLAMA_SERVER) return process.env.NOVA_LLAMA_SERVER;
  const packagesDir = join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet', 'Packages');
  if (existsSync(packagesDir)) {
    try {
      const packageDir = readdirSync(packagesDir).find((name) =>
        name.startsWith('ggml.llamacpp_') && existsSync(join(packagesDir, name, 'llama-server.exe'))
      );
      if (packageDir) return join(packagesDir, packageDir, 'llama-server.exe');
    } catch {
    }
  }
  return 'llama-server.exe';
}
function findMmprojPath(modelPath) {
  const dir = dirname(modelPath);
  if (!existsSync(dir)) return '';
  try {
    const candidates = readdirSync(dir).filter((name) => /^mmproj.*\.gguf$/i.test(name));
    if (candidates.length === 0) return '';
    const preferred = candidates.find((name) => /f16/i.test(name)) ?? candidates[0];
    return join(dir, preferred);
  } catch {
    return '';
  }
}
const COLOR_NAMES = {
  white: '#FFFFFF',
  black: '#000000',
  red: '#E8453C',
  orangered: '#FF4500',
  orange: '#FF7A18',
  yellow: '#F5C518',
  green: '#39B54A',
  blue: '#2F6BFF',
  cyan: '#2FC6D8',
  purple: '#9B59D0',
  pink: '#F06AA7',
  gray: '#8E8E93',
  grey: '#8E8E93',
  brown: '#8B5A2B',
  gold: '#D4AF37',
  silver: '#C0C0C0',
  beige: '#E8D8C4',
  navy: '#1F3A5F'
};
const GEOMETRY_ALIASES = {
  cube: 'box',
  box: 'box',
  cuboid: 'box',
  ball: 'sphere',
  orb: 'sphere',
  sphere: 'sphere',
  circle: 'sphere',
  disc: 'cylinder',
  disk: 'cylinder',
  ico: 'icosphere',
  icosphere: 'icosphere',
  lowpoly: 'icosphere',
  faceted: 'icosphere',
  capsule: 'capsule',
  pill: 'capsule',
  cylinder: 'cylinder',
  tube: 'cylinder',
  rod: 'cylinder',
  cone: 'cone',
  pyramid: 'pyramid',
  wedge: 'wedge',
  roof: 'wedge',
  torus: 'torus',
  ring: 'torus',
  donut: 'torus',
  ellipse: 'sphere',
  oval: 'sphere',
  blob: 'icosphere',
  ribbon: 'ribbon',
  cloth: 'ribbon',
  strip: 'ribbon',
  curve: 'ribbon',
  arc: 'ribbon',
  line: 'ribbon'
};
function normalizeNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}
function normalizeHexColor(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const text = value.trim();
  const hex = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const raw = hex[1];
    const full = raw.length === 3 ? raw.split('').map((char) => char + char).join('') : raw;
    return `#${full.toUpperCase()}`;
  }
  const rgb = text.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
  if (rgb) {
    const channels = rgb.slice(1, 4).map((part) => Math.min(255, Math.max(0, Number(part))));
    return `#${channels.map((part) => part.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }
  const key = text.toLowerCase().replace(/[\s_-]/g, '');
  return COLOR_NAMES[key] ?? fallback;
}
function normalizeVec3(value, fallback) {
  if (!Array.isArray(value) || value.length < 3) return fallback;
  return [0, 1, 2].map((index) => normalizeNumber(value[index], fallback[index]));
}
function normalizeGeometry(value) {
  if (typeof value !== 'string') return 'sphere';
  const key = value.trim().toLowerCase().replace(/[\s_-]/g, '');
  return GEOMETRY_ALIASES[key] ?? 'sphere';
}
function normalizeRgb01(value, fallback = [0.6, 0.6, 0.6]) {
  if (Array.isArray(value) && value.length >= 3) {
    const raw = value.slice(0, 3).map((part) => normalizeNumber(part, Number.NaN));
    if (!raw.every(Number.isFinite)) return fallback;
    const scale = raw.some((part) => part > 1.5) ? 255 : 1;
    return raw.map((part) => Math.min(1, Math.max(0, part / scale)));
  }
  const hex = normalizeHexColor(value, '#999999');
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
}
function normalizeNeuralShapeSpec(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const list = Array.isArray(raw.parts) ? raw.parts : (Array.isArray(raw.objects) ? raw.objects : []);
  const parts = [];
  for (const item of list.slice(0, 3)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const position = normalizeVec3(item.position, [0, 0, 0]).map((v) => Math.min(2, Math.max(-2, v)));
    const scale = normalizeVec3(item.scale, [1, 1, 1]).map((v) => Math.min(3, Math.max(0.12, v)));
    parts.push({
      type: normalizeGeometry(item.type ?? item.geometry ?? item.shape),
      position,
      scale,
      color: normalizeRgb01(item.color),
      presence: 1
    });
  }
  return parts.length ? { parts } : null;
}
function normalizeAnimation(value) {
  if (typeof value !== 'string') return 'static';
  const key = value.trim().toLowerCase();
  return key === 'float' || key === 'spin' || key === 'orbit' ? key : 'static';
}
function parseLooseJson(content) {
  const text = String(content ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}
function normalizeVisionScene(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const list = Array.isArray(raw.objects) ? raw.objects : [];
  const objects = [];
  for (const item of list.slice(0, 16)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const position = normalizeVec3(item.position, [0, 1, 0]);
    position[0] = Math.min(5, Math.max(-5, position[0]));
    position[1] = Math.min(6, Math.max(0, position[1]));
    position[2] = Math.min(5, Math.max(-5, position[2]));
    const scale = normalizeVec3(item.scale, [1, 1, 1]).map((value) => Math.min(2.5, Math.max(0.12, value)));
    const animation = normalizeAnimation(item.animation);
    if (animation === 'static' && position[1] < scale[1] / 2) {
      position[1] = scale[1] / 2;
    }
    const rotation = normalizeVec3(item.rotation, [0, 0, 0]).map((value) => {
      const wrapped = ((value + 180) % 360 + 360) % 360 - 180;
      return Math.round(wrapped * 100) / 100;
    });
    objects.push({
      geometry: normalizeGeometry(item.geometry),
      position,
      scale,
      rotation,
      color: normalizeHexColor(item.color, '#9AA7B4'),
      metallic: Math.min(1, Math.max(0, normalizeNumber(item.metallic, 0.15))),
      roughness: Math.min(1, Math.max(0, normalizeNumber(item.roughness, 0.65))),
      emissive: normalizeHexColor(item.emissive, '#000000'),
      animation
    });
  }
  if (objects.length < 3) return null;
  return {
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 80) : '图像场景',
    background: normalizeHexColor(raw.background, '#0E1620'),
    fog: normalizeHexColor(raw.fog, '#16212E'),
    cameraDistance: Math.min(18, Math.max(4, normalizeNumber(raw.cameraDistance, 8))),
    ambient: Math.min(1, Math.max(0.05, normalizeNumber(raw.ambient, 0.4))),
    objects
  };
}
function expandCompactInteriorScene(raw, description, validate) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const list = Array.isArray(raw.objects) ? raw.objects : [];
  if (!list.length) return null;
  const text = `${description || ''} ${list.map((item) => item && typeof item === 'object' ? String(item.n ?? item.name ?? '') : '').join(' ')}`;
  const has = (...words) => words.some((word) => text.includes(word) || text.toLowerCase().includes(word.toLowerCase()));
  const byName = new Map();
  for (const item of list) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const name = String(item.n ?? item.name ?? '').trim().toLowerCase();
    if (!name) continue;
    byName.set(name, item);
  }
  const colorOf = (fallback, ...names) => {
    for (const name of names) {
      const item = byName.get(name);
      if (item) return normalizeHexColor(item.c ?? item.color, fallback);
    }
    return fallback;
  };
  const semanticColor = (keywords, fallback, ...names) => {
    if (keywords.some((word) => text.includes(word))) return fallback;
    return colorOf(fallback, ...names);
  };
  const objects = [];
  const add = (geometry, position, scale, color, options = {}) => {
    objects.push({
      geometry,
      position,
      scale,
      rotation: options.rotation ?? [0, 0, 0],
      color: normalizeHexColor(color, '#9AA7B4'),
      metallic: Math.min(1, Math.max(0, normalizeNumber(options.metallic, 0.05))),
      roughness: Math.min(1, Math.max(0, normalizeNumber(options.roughness, 0.8))),
      emissive: normalizeHexColor(options.emissive, '#000000'),
      animation: normalizeAnimation(options.animation)
    });
  };
  const wall = semanticColor(['墙', 'wall'], '#F2EEE7', 'wall', '墙');
  const wood = semanticColor(['木', 'wood', '地板'], '#C6A47A', 'floor', '地板', 'coffee table', '茶几');
  const rugColor = semanticColor(['地毯', 'rug'], '#B9B0A3', 'rug', '地毯');
  const sofa = semanticColor(['沙发', 'sofa'], '#D6CABD', 'sofa', '沙发');
  const cushion = semanticColor(['抱枕', 'cushion', '靠垫'], '#91A98B', 'cushion', '抱枕');
  const frame = semanticColor(['窗框', 'frame', '黑'], '#1D2329', 'window', '窗框', 'painting', '画框');
  const glass = semanticColor(['窗', 'window'], '#9FC7E0', 'window', '窗');
  const flower = semanticColor(['花', 'flower'], '#6A8FC8', 'flower', '花');
  add('box', [0, 0.04, 0], [10, 0.08, 10], wood, { roughness: 0.72 });
  add('box', [0, 2.3, -4.5], [9, 4.6, 0.12], wall, { roughness: 0.65 });
  add('box', [-4.5, 2.3, 0], [0.12, 4.6, 9], wall, { roughness: 0.65 });
  add('box', [4.5, 2.3, 0], [0.12, 4.6, 9], wall, { roughness: 0.65 });
  add('box', [0, 4.58, 0], [9, 0.08, 9], '#F7F4EE', {
    emissive: '#FFFFFF',
    roughness: 0.62
  });
  const windowXs = [-3.2, -1.6, 1.6, 3.2];
  for (const x of windowXs) {
    add('box', [x, 2.25, -4.42], [0.92, 2.25, 0.08], frame, { metallic: 0.55, roughness: 0.35 });
    add('box', [x, 2.25, -4.36], [0.76, 2.08, 0.04], glass, { emissive: '#5F89A6', roughness: 0.25 });
    add('box', [x - 0.18, 1.55, -4.33], [0.14, 0.7, 0.02], '#5D6B75', { roughness: 0.6 });
    add('box', [x + 0.16, 1.72, -4.33], [0.12, 0.95, 0.02], '#6C7980', { roughness: 0.6 });
    add('box', [x + 0.55, 2.2, -4.3], [0.22, 2.6, 0.06], '#EDE6D9', { roughness: 0.74 });
  }
  for (const x of [-3.7, -2.35]) {
    add('box', [x, 2.3, -4.32], [1.05, 2.1, 0.07], frame, { metallic: 0.45, roughness: 0.4 });
    add('box', [x, 2.3, -4.27], [0.88, 1.93, 0.03], '#DED8CC', { roughness: 0.74 });
  }
  add('box', [-0.4, 0.05, 0.9], [6.4, 0.1, 4.4], rugColor, { roughness: 0.95 });
  add('box', [-2.0, 0.42, 0.55], [3.2, 0.84, 1.5], sofa, { roughness: 0.84 });
  add('capsule', [-2.0, 1.02, 0.05], [0.78, 3.25, 0.78], sofa, { rotation: [0, 0, 90], roughness: 0.84 });
  add('capsule', [-3.5, 0.62, 0.55], [0.62, 1.1, 0.62], sofa, { roughness: 0.84 });
  add('capsule', [-0.5, 0.62, 0.55], [0.62, 1.1, 0.62], sofa, { roughness: 0.84 });
  add('box', [-2.55, 0.98, 0.55], [0.78, 0.18, 0.66], cushion, { roughness: 0.92 });
  add('box', [-1.25, 0.98, 0.55], [0.68, 0.18, 0.6], '#EDE8DF', { roughness: 0.92 });
  add('box', [-0.6, 0.4, -1.35], [2.7, 0.8, 1.25], sofa, { roughness: 0.84 });
  add('capsule', [-0.6, 0.95, -1.82], [0.7, 2.75, 0.7], sofa, { rotation: [0, 0, 90], roughness: 0.84 });
  add('box', [-1.35, 0.94, -1.3], [0.68, 0.16, 0.58], '#EDE8DF', { roughness: 0.92 });
  add('box', [2.55, 0.45, 0.8], [1.55, 0.9, 1.2], sofa, { roughness: 0.84 });
  add('capsule', [2.55, 1.05, 0.35], [0.72, 1.55, 0.72], sofa, { rotation: [0, 0, 90], roughness: 0.84 });
  add('box', [2.55, 0.98, 0.82], [0.66, 0.16, 0.54], cushion, { roughness: 0.92 });
  for (const x of [2.0, 3.1]) {
    for (const z of [0.4, 1.2]) add('box', [x, 0.12, z], [0.08, 0.24, 0.08], frame, { metallic: 0.6, roughness: 0.35 });
  }
  add('cylinder', [0.15, 0.52, 1.62], [1.8, 0.1, 1.1], wood, { roughness: 0.7 });
  add('cylinder', [0.15, 0.26, 1.62], [0.34, 0.5, 0.34], wood, { roughness: 0.7 });
  add('box', [-0.45, 0.59, 1.62], [0.42, 0.03, 0.3], '#E8E2D8', { roughness: 0.72 });
  add('cylinder', [0.25, 0.88, 1.6], [0.28, 0.56, 0.28], '#7C8F9B', { roughness: 0.4 });
  const flowerCount = has('花', 'flower', 'hydrangea') ? 10 : 6;
  for (let i = 0; i < flowerCount; i++) {
    const angle = (i / flowerCount) * Math.PI * 2;
    const ring = 0.3 + (i % 3) * 0.06;
    add('sphere', [
      0.25 + Math.cos(angle) * ring,
      1.32 + (i % 4) * 0.1,
      1.6 + Math.sin(angle) * ring * 0.8
    ], [0.32, 0.32, 0.32], flower, { roughness: 0.82 });
  }
  for (const x of [-2.6, -0.9, 0.9, 2.6]) {
    add('cylinder', [x, 4.5, 1.2], [0.16, 0.05, 0.16], '#F7F2E8', { emissive: '#FFF1D0', roughness: 0.3 });
  }
  const scene = {
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 80) : '现代简约客厅',
    background: normalizeHexColor(raw.background, '#EFEAE2'),
    fog: normalizeHexColor(raw.fog, '#EFEAE2'),
    cameraDistance: Math.min(18, Math.max(8, normalizeNumber(raw.cameraDistance, 11))),
    ambient: Math.min(1, Math.max(0.05, normalizeNumber(raw.ambient, 0.5))),
    cameraMotion: 'static',
    cameraSpeed: 1,
    objects
  };
  return validate ? validate(scene, { preset: 'template', maxObjects: 64 }) : scene;
}
function buildSceneFromParts(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const list = Array.isArray(raw.parts) ? raw.parts : [];
  const objects = [];
  for (const item of list.slice(0, 14)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    if (!Array.isArray(item.box) || item.box.length < 4) continue;
    const box = item.box.slice(0, 4).map((value) => normalizeNumber(value, Number.NaN));
    if (!box.every((value) => Number.isFinite(value))) continue;
    let [x0, y0, x1, y1] = box.map((value) => Math.min(1, Math.max(0, value)));
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (y1 < y0) [y0, y1] = [y1, y0];
    let widthSpan = x1 - x0;
    let heightSpan = y1 - y0;
    if (widthSpan < 0.02 && heightSpan < 0.02) continue;
    if (heightSpan < 0.02) {
      const target = Math.min(0.95, Math.max(0.3, widthSpan * 0.8));
      const center = (y0 + y1) / 2;
      y0 = Math.max(0, center - target / 2);
      y1 = Math.min(1, center + target / 2);
      heightSpan = y1 - y0;
    }
    if (widthSpan < 0.02) {
      const target = Math.min(0.95, Math.max(0.3, heightSpan * 0.8));
      const center = (x0 + x1) / 2;
      x0 = Math.max(0, center - target / 2);
      x1 = Math.min(1, center + target / 2);
      widthSpan = x1 - x0;
    }
    const width = widthSpan * 6;
    const height = heightSpan * 5;
    const depth = Math.min(2.5, Math.max(0.12, Math.min(width, height) * 0.85));
    const area = widthSpan * heightSpan;
    const scale = [
      Math.min(2.5, Math.max(0.15, width)),
      Math.min(2.5, Math.max(0.15, height)),
      depth
    ];
    let y = (1 - (y0 + y1) / 2) * 5;
    if (y < scale[1] / 2) y = scale[1] / 2;
    objects.push({
      geometry: normalizeGeometry(item.shape ?? item.geometry),
      position: [
        Math.min(4, Math.max(-4, ((x0 + x1) / 2 - 0.5) * 6)),
        Math.min(6, Math.max(0, y)),
        0.6 + Math.max(0, 0.8 - area * 2)
      ],
      scale,
      rotation: [0, 0, 0],
      color: normalizeHexColor(item.color, '#9AA7B4'),
      metallic: Math.min(1, Math.max(0, normalizeNumber(item.metallic, 0.1))),
      roughness: Math.min(1, Math.max(0, normalizeNumber(item.roughness, 0.75))),
      emissive: normalizeHexColor(item.emissive, '#000000'),
      animation: 'static'
    });
  }
  if (objects.length < 3) return null;
  return {
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 80) : '图像场景',
    background: normalizeHexColor(raw.background, '#101B28'),
    fog: normalizeHexColor(raw.fog, '#16212E'),
    cameraDistance: Math.min(18, Math.max(5, normalizeNumber(raw.cameraDistance, 11))),
    ambient: 0.45,
    objects
  };
}
const VISION_DETAILED_PROMPT = `You analyze a reference image for a 3D scene generator.
Describe the main subject in Chinese with concrete details: overall shape and proportions, every visible part and its relative position (left/right, top/bottom, front/back), colors, materials, and a simple background.
Keep it under 180 Chinese characters, one paragraph, no markdown or lists.`;
const VISION_PARTS_PROMPT = `You analyze a reference image for a low-poly 3D diorama.
Identify the 6 to 12 most important visible parts of the main subject (body, head, limbs, eyes, mouth, accessories, base).
Return ONLY one JSON object, no markdown:
{"title":"short Chinese title","background":"#RRGGBB","parts":[{"shape":"sphere","color":"#FF6600","box":[0.1,0.1,0.9,0.9]}]}
box is [left, top, right, bottom] normalized to 0..1, x to the right, y downward.
shape must be one of: box, sphere, icosphere, capsule, cylinder, cone, pyramid, wedge, torus, ribbon.
Every color must be a 6-digit hex string.`;
function applyDepthLayering(scene) {
  if (!scene || !Array.isArray(scene.objects) || scene.objects.length < 2) return scene;
  if (scene.objects.length > 14) return scene;
  let bodyIndex = 0;
  for (let index = 1; index < scene.objects.length; index += 1) {
    const current = scene.objects[index];
    const best = scene.objects[bodyIndex];
    if (current.scale[0] * current.scale[1] > best.scale[0] * best.scale[1]) bodyIndex = index;
  }
  const body = scene.objects[bodyIndex];
  const bodyBottom = body.position[1] - body.scale[1] / 2;
  if (bodyBottom > 0.05) {
    for (const object of scene.objects) {
      object.position[1] = Math.max(object.scale[1] / 2, object.position[1] - bodyBottom);
    }
  }
  const halfX = body.scale[0] / 2;
  const halfY = body.scale[1] / 2;
  const limitX = halfX * 0.8;
  const limitY = halfY * 0.8;
  for (let index = 0; index < scene.objects.length; index += 1) {
    if (index === bodyIndex) continue;
    const object = scene.objects[index];
    const inside = Math.abs(object.position[0] - body.position[0]) <= halfX * 1.35
      && Math.abs(object.position[1] - body.position[1]) <= halfY * 1.35;
    const smaller = object.scale[0] * object.scale[1] <= body.scale[0] * body.scale[1] * 0.7;
    if (inside && smaller) {
      object.position[0] = body.position[0] + Math.min(limitX, Math.max(-limitX, object.position[0] - body.position[0]));
      object.position[1] = body.position[1] + Math.min(limitY, Math.max(-limitY, object.position[1] - body.position[1]));
      if (object.position[2] <= body.position[2] + 0.05) {
        object.position[2] = body.position[2] + Math.max(0.15, body.scale[2] * 0.45);
      }
    }
  }
  for (let first = 0; first < scene.objects.length; first += 1) {
    const a = scene.objects[first];
    if (a === body) continue;
    const aArea = a.scale[0] * a.scale[1];
    if (aArea > body.scale[0] * body.scale[1] * 0.3) continue;
    for (let second = first + 1; second < scene.objects.length; second += 1) {
      const b = scene.objects[second];
      if (b.geometry !== a.geometry || b.color !== a.color) continue;
      const bArea = b.scale[0] * b.scale[1];
      if (Math.min(aArea, bArea) / Math.max(aArea, bArea) < 0.6) continue;
      if (Math.abs(a.position[1] - b.position[1]) > body.scale[1] * 0.25) continue;
      const offset = Math.max(Math.abs(a.position[0] - body.position[0]), Math.abs(b.position[0] - body.position[0]));
      if (offset < 0.05) continue;
      const y = (a.position[1] + b.position[1]) / 2;
      a.position[0] = body.position[0] - offset;
      b.position[0] = body.position[0] + offset;
      a.position[1] = y;
      b.position[1] = y;
      a.position[2] = Math.max(a.position[2], body.position[2] + Math.max(0.15, body.scale[2] * 0.45));
      b.position[2] = a.position[2];
      break;
    }
  }
  return scene;
}
function galleryKind(filename) {
  const ext = extname(filename).toLowerCase();
  if (ext === '.glb' || ext === '.gltf') return 'model';
  if (ext === '.html') return 'page';
  if (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp') return 'image';
  return 'other';
}
export async function createSceneServer({
  xiaomoModule,
  staticDir = resolve('examples/web/public'),
  rootDir = resolve('.'),
  port = Number(process.env.PORT ?? 5173),
  host = '127.0.0.1',
  operatorExecutable,
  operatorClient = null,
  generatedDir: generatedDirOption,
  beforeLocalQwen
} = {}) {
  const clients = new Set();
  const { XiaomoClient, QwenSceneClient, ComfyUIConceptClient, generateScenePlan, createTemplateScene, isStructuredScenePrompt, analyzeKeyword, enrichScenePrompt, parseGeneratedScene, validateGeneratedScene, QWEN_SCENE_SYSTEM_PROMPT } = xiaomoModule;
  const localXiaomoCore = operatorExecutable ?? join(rootDir, 'output', 'xiaomo-core.exe');
  const activeOperatorExecutable = process.env.XIAOMO_CORE_BIN
    ?? (existsSync(localXiaomoCore) ? localXiaomoCore : undefined);
  const xiaomo = operatorClient ?? new XiaomoClient({ operatorExecutable: activeOperatorExecutable });
  const XIAOMO_DEMOS = [
    { op: 'add', name: '矩阵加法', group: '二元运算', inputs: [[[1, 2], [3, 4]], [[10, 20], [30, 40]]] },
    { op: 'sub', name: '矩阵减法', group: '二元运算', inputs: [[[10, 20], [30, 40]], [[1, 2], [3, 4]]] },
    { op: 'mul', name: '逐元素乘法', group: '二元运算', inputs: [[[1, 2], [3, 4]], [[5, 6], [7, 8]]] },
    { op: 'div', name: '逐元素除法', group: '二元运算', inputs: [[[8, 12], [16, 20]], [[2, 3], [4, 5]]] },
    { op: 'matmul', name: '矩阵乘法', group: '二元运算', inputs: [[[1, 2], [3, 4]], [[5, 6], [7, 8]]] },
    { op: 'relu', name: 'ReLU 激活', group: '激活函数', inputs: [[[-2, -1, 0, 1, 2]]] },
    { op: 'tanh', name: 'Tanh 激活', group: '激活函数', inputs: [[[-1, 0, 1]]] },
    { op: 'sigmoid', name: 'Sigmoid 激活', group: '激活函数', inputs: [[[-2, 0, 2]]] },
    { op: 'exp', name: '指数运算', group: '数学函数', inputs: [[[0, 1, 2]]] },
    { op: 'log', name: '对数运算', group: '数学函数', inputs: [[[1, 2, 3]]] },
    { op: 'abs', name: '绝对值', group: '数学函数', inputs: [[[-3, -1, 2]]] },
    { op: 'sqrt', name: '平方根', group: '数学函数', inputs: [[[1, 4, 9, 16]]] },
    { op: 'softmax', name: 'Softmax 归一化', group: '归约运算', inputs: [[[1, 2, 3]]], axis: -1 },
    { op: 'sum', name: '求和归约', group: '归约运算', inputs: [[[1, 2], [3, 4]]], axis: -1 },
    { op: 'mean', name: '均值归约', group: '归约运算', inputs: [[[1, 2], [3, 4]]], axis: -1 },
    { op: 'min', name: '最小值归约', group: '归约运算', inputs: [[[5, 2], [9, 3]]], axis: -1 },
    { op: 'max', name: '最大值归约', group: '归约运算', inputs: [[[5, 2], [9, 3]]], axis: -1 },
    { op: 'transpose', name: '矩阵转置', group: '形状变换', inputs: [[[1, 2, 3], [4, 5, 6]]] },
    { op: 'reshape', name: '形状重塑', group: '形状变换', inputs: [[[1, 2, 3, 4]]], shape: [2, 2] },
    { op: 'conv2d', name: '二维卷积', group: '卷积运算',
      inputs: [[[[[1, 2], [3, 4]]]], [[[[1, 0], [0, -1]]]]] },
    { op: 'maxpool2d', name: '最大池化', group: '卷积运算',
      inputs: [[[[[1, 2], [3, 4]]]]], kernel: [2, 2], stride: [2, 2] }
  ];
  const xiaomoEngineInfo = {
    engine: 'xiaomo VM',
    runtime: join(rootDir, 'native', 'xiaomo-addon', 'bin', 'xiaomo.node'),
    version: '1.0.0'
  };
  function resolveXiaomoRequest(payload) {
    const op = payload && typeof payload.op === 'string' ? payload.op : '';
    const demo = XIAOMO_DEMOS.find((item) => item.op === op);
    if (!demo) {
      const error = new Error(`未知的算子: ${String(payload && payload.op)}`);
      error.statusCode = 400;
      throw error;
    }
    return {
      demo,
      request: {
        op: demo.op,
        inputs: demo.inputs,
        ...(demo.axis !== undefined ? { axis: demo.axis } : {}),
        ...(demo.shape ? { shape: demo.shape } : {}),
        ...(demo.kernel ? { kernel: demo.kernel } : {}),
        ...(demo.stride ? { stride: demo.stride } : {})
      }
    };
  }
  function parseXiaomoTraceLine(line) {
    const match = /^(\d{4})\|L(\d{3})\|([^|]+)(?:\|(.*))?$/.exec(String(line || ''));
    if (!match) return null;
    return {
      seq: Number(match[1]),
      line: Number(match[2]),
      node: match[3],
      text: match[4] || ''
    };
  }
  const qwen = new QwenSceneClient();
  const scenePlanCache = new TieredCache({ maxEntries: 64, ttlMs: 10 * 60 * 1000 });
  const sceneKau = new KAUPropagator({ maxLayers: 8, maxSkew: 3 });
  const remoteUrl = process.env.NOVA_REMOTE_LLM_URL ?? process.env.OPENAI_BASE_URL;
  const remoteModel = process.env.NOVA_REMOTE_LLM_MODEL ?? process.env.OPENAI_MODEL;
  const remoteApiKey = process.env.NOVA_REMOTE_LLM_API_KEY ?? process.env.OPENAI_API_KEY;
  const remoteTimeoutMs = Number(process.env.NOVA_REMOTE_LLM_TIMEOUT_MS ?? 240_000);
  const remoteQwen = remoteUrl && remoteModel
    ? new QwenSceneClient({
        baseUrl: remoteUrl,
        model: remoteModel,
        apiKey: remoteApiKey,
        timeoutMs: Number.isFinite(remoteTimeoutMs) && remoteTimeoutMs > 0 ? remoteTimeoutMs : 240_000
      })
    : null;
  const conceptDefaults = {
    baseUrl: process.env.NOVA_COMFYUI_URL ?? 'http://127.0.0.1:8188',
    modelName: process.env.NOVA_QWEN_IMAGE_MODEL ?? 'qwen_image_2.1_int8_convrot.safetensors',
    clipName: process.env.NOVA_QWEN_IMAGE_CLIP ?? 'qwen3vl_8b_int8_convrot.safetensors',
    vaeName: process.env.NOVA_QWEN_IMAGE_VAE ?? 'qwen_image_2.1_vae_bf16.safetensors',
    loraName: process.env.NOVA_QWEN_IMAGE_3D_LORA ?? 'Qwen-Image-2.1-3D-lora_c2-st1000.safetensors',
    strength: Number(process.env.NOVA_QWEN_IMAGE_LORA_STRENGTH ?? 0.9),
    steps: Number(process.env.NOVA_QWEN_IMAGE_STEPS ?? 25),
    size: Number(process.env.NOVA_QWEN_IMAGE_SIZE ?? 1024),
    timeoutMs: Number(process.env.NOVA_COMFYUI_TIMEOUT_MS ?? 600_000)
  };
  const generatedDir = generatedDirOption ?? join(staticDir, 'generated');
  await mkdir(generatedDir, { recursive: true });
  let conceptGeneration = null;
  const visionModelPath = process.env.NOVA_VISION_MODEL_PATH ?? 'E:\\model\\MiniCPM-V-4_7-1B-IQ4_NL.gguf';
  const localVision = {
    baseUrl: (process.env.NOVA_VISION_URL ?? 'http://127.0.0.1:8081/v1').replace(/\/$/, ''),
    model: process.env.NOVA_VISION_MODEL ?? 'minicpm-v-4.7-1b',
    modelPath: visionModelPath,
    mmprojPath: process.env.NOVA_VISION_MMPROJ ?? findMmprojPath(visionModelPath),
    ctxSize: process.env.NOVA_VISION_CTX_SIZE ?? '8192',
    gpuLayers: process.env.NOVA_VISION_GPU_LAYERS ?? '24',
    timeoutMs: (() => {
      const value = Number(process.env.NOVA_VISION_START_TIMEOUT_MS ?? 300_000);
      return Number.isFinite(value) && value > 0 ? value : 300_000;
    })()
  };
  const visionEndpoint = new URL(localVision.baseUrl);
  const visionHealthUrl = `${visionEndpoint.origin}/health`;
  const visionLogPath = process.env.NOVA_VISION_LOG ?? join(tmpdir(), 'nova3d-vision-server.log');
  let visionChild = null;
  let visionStarting = null;
  async function isLocalVisionReady() {
    try {
      const response = await fetch(visionHealthUrl, { signal: AbortSignal.timeout(1500) });
      return response.ok;
    } catch {
      return false;
    }
  }
  function stopLocalVision() {
    const child = visionChild;
    visionChild = null;
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    try {
      if (process.platform === 'win32' && child.pid) {
        spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }).on('error', () => {});
      } else {
        child.kill('SIGKILL');
      }
    } catch {
    }
  }
  async function ensureLocalVision() {
    if (await isLocalVisionReady()) {
      return { started: false, baseUrl: localVision.baseUrl, model: localVision.model };
    }
    if (visionStarting) return visionStarting;
    visionStarting = (async () => {
      if (!existsSync(localVision.modelPath)) {
        throw new Error(`本地视觉模型不存在：${localVision.modelPath}。请下载 MiniCPM-V-4_7-1B 的 GGUF，或设置 NOVA_VISION_MODEL_PATH`);
      }
      if (!localVision.mmprojPath || !existsSync(localVision.mmprojPath)) {
        throw new Error(
          `缺少 MiniCPM-V 的视觉投影文件 mmproj。请下载 mmproj-model-f16.gguf 放到 ${dirname(localVision.modelPath)}，或设置 NOVA_VISION_MMPROJ`
        );
      }
      const executable = findLlamaServer();
      const executablePath = existsSync(executable) ? executable : 'llama-server.exe';
      const logFd = openSync(visionLogPath, 'a');
      try {
        visionChild = spawn(executablePath, [
          '--model', localVision.modelPath,
          '--mmproj', localVision.mmprojPath,
          '--alias', localVision.model,
          '--host', visionEndpoint.hostname,
          '--port', visionEndpoint.port || '8081',
          '--ctx-size', localVision.ctxSize,
          ...gpuLayerArgs(localVision.gpuLayers, process.env.NOVA_GPU_FIT_TARGET_MIB ?? '1024')
        ], {
          cwd: existsSync(dirname(executablePath)) ? dirname(executablePath) : undefined,
          windowsHide: true,
          stdio: ['ignore', logFd, logFd]
        });
      } finally {
        closeSync(logFd);
      }
      const child = visionChild;
      let spawnError = null;
      child.once('error', (error) => {
        spawnError = error;
      });
      const deadline = Date.now() + localVision.timeoutMs;
      while (Date.now() < deadline) {
        if (spawnError) throw spawnError;
        if (await isLocalVisionReady()) {
          return { started: true, baseUrl: localVision.baseUrl, model: localVision.model };
        }
        if (child.exitCode !== null || child.signalCode !== null) {
          throw new Error(`本地视觉模型 llama-server 提前退出（code=${child.exitCode}, signal=${child.signalCode}）。日志：${visionLogPath}`);
        }
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 300));
      }
      throw new Error(`本地视觉模型启动超时（${localVision.timeoutMs}ms）。日志：${visionLogPath}`);
    })().catch((error) => {
      stopLocalVision();
      throw error;
    }).finally(() => {
      visionStarting = null;
    });
    return visionStarting;
  }
  const localText = {
    baseUrl: (process.env.NOVA_QWEN_URL ?? 'http://127.0.0.1:8080/v1').replace(/\/$/, ''),
    model: process.env.NOVA_QWEN_MODEL ?? 'qwen3.5-4b',
    modelPath: process.env.NOVA_QWEN_MODEL_PATH ?? 'E:\\model\\Qwen3.5-4B-Q4_K_M.gguf',
    ctxSize: process.env.NOVA_QWEN_CTX_SIZE ?? '4096',
    gpuLayers: process.env.NOVA_QWEN_GPU_LAYERS ?? '24',
    timeoutMs: 180_000
  };
  const textEndpoint = new URL(localText.baseUrl);
  const textModelsUrl = `${localText.baseUrl}/models`;
  const textLogPath = process.env.NOVA_QWEN_LOG ?? join(tmpdir(), 'nova3d-qwen-server.log');
  let textChild = null;
  let textStarting = null;
  async function isLocalTextReady() {
    try {
      const response = await fetch(textModelsUrl, { signal: AbortSignal.timeout(1500) });
      return response.ok;
    } catch {
      return false;
    }
  }
  function stopLocalTextModel() {
    const child = textChild;
    textChild = null;
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    try {
      if (process.platform === 'win32' && child.pid) {
        spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }).on('error', () => {});
      } else {
        child.kill('SIGKILL');
      }
    } catch {
    }
  }
  async function ensureLocalTextModel() {
    if (await isLocalTextReady()) {
      return { started: false, baseUrl: localText.baseUrl, model: localText.model };
    }
    if (textStarting) return textStarting;
    textStarting = (async () => {
      if (!existsSync(localText.modelPath)) {
        throw new Error(`本地 Qwen 模型不存在：${localText.modelPath}。请设置 NOVA_QWEN_MODEL_PATH`);
      }
      const executable = findLlamaServer();
      const executablePath = existsSync(executable) ? executable : 'llama-server.exe';
      const logFd = openSync(textLogPath, 'a');
      try {
        textChild = spawn(executablePath, [
          '--model', localText.modelPath,
          '--alias', localText.model,
          '--host', textEndpoint.hostname,
          '--port', textEndpoint.port || '8080',
          '--ctx-size', localText.ctxSize,
          ...gpuLayerArgs(localText.gpuLayers, process.env.NOVA_GPU_FIT_TARGET_MIB ?? '1024')
        ], {
          cwd: existsSync(dirname(executablePath)) ? dirname(executablePath) : undefined,
          windowsHide: true,
          stdio: ['ignore', logFd, logFd]
        });
      } finally {
        closeSync(logFd);
      }
      const child = textChild;
      let spawnError = null;
      child.once('error', (error) => {
        spawnError = error;
      });
      const deadline = Date.now() + localText.timeoutMs;
      while (Date.now() < deadline) {
        if (spawnError) throw spawnError;
        if (await isLocalTextReady()) {
          return { started: true, baseUrl: localText.baseUrl, model: localText.model };
        }
        if (child.exitCode !== null || child.signalCode !== null) {
          throw new Error(`本地 Qwen llama-server 提前退出（code=${child.exitCode}, signal=${child.signalCode}）。日志：${textLogPath}`);
        }
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 300));
      }
      throw new Error(`本地 Qwen 启动超时（${localText.timeoutMs}ms）。日志：${textLogPath}`);
    })().catch((error) => {
      stopLocalTextModel();
      throw error;
    }).finally(() => {
      textStarting = null;
    });
    return textStarting;
  }
  const triposr = {
    baseUrl: (process.env.NOVA_TRIPOSR_URL ?? 'http://127.0.0.1:7861').replace(/\/+$/, ''),
    script: process.env.NOVA_TRIPOSR_SCRIPT ?? join(rootDir, 'scripts', 'triposr-server.py'),
    timeoutMs: Number(process.env.NOVA_TRIPOSR_START_TIMEOUT ?? 180_000),
    logPath: process.env.NOVA_TRIPOSR_LOG ?? join(tmpdir(), 'nova3d-triposr.log'),
    mcResolution: Number(process.env.NOVA_TRIPOSR_MC_RESOLUTION ?? 128)
  };
  const tripo = {
    apiKey: process.env.NOVA_TRIPO_API_KEY ?? '',
    model: process.env.NOVA_TRIPO_MODEL ?? 'v3.5-20261108',
    baseUrl: (process.env.NOVA_TRIPO_BASE_URL ?? 'https://openapi.tripo3d.ai/v3').replace(/\/+$/, ''),
    timeoutMs: Number(process.env.NOVA_TRIPO_TIMEOUT ?? 900_000)
  };
  const hunyuan = {
    apiKey: process.env.NOVA_HUNYUAN_API_KEY ?? '',
    model: process.env.NOVA_HUNYUAN_MODEL ?? 'hy-3d-3.1',
    baseUrl: (process.env.NOVA_HUNYUAN_BASE_URL ?? 'https://tokenhub.tencentmaas.com/v1/api').replace(/\/+$/, ''),
    timeoutMs: Number(process.env.NOVA_HUNYUAN_TIMEOUT ?? 900_000)
  };
  let tripoFetch;
  async function resolveTripoFetch() {
    if (tripoFetch) return tripoFetch;
    const proxyUrl = process.env.NOVA_TRIPO_PROXY
      || process.env.HTTPS_PROXY || process.env.https_proxy
      || process.env.HTTP_PROXY || process.env.http_proxy
      || detectWindowsSystemProxy();
    if (!proxyUrl) {
      console.log('[Nova3D] Tripo 未检测到可用代理，使用直连');
      tripoFetch = fetch;
      return tripoFetch;
    }
    try {
      const { fetch: undiciFetch, ProxyAgent } = await import('undici');
      const agent = new ProxyAgent(proxyUrl);
      console.log(`[Nova3D] Tripo 云端请求走代理 ${proxyUrl}`);
      const isLoopback = (url) => {
        try {
          const host = new URL(url).hostname;
          return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
        } catch {
          return false;
        }
      };
      tripoFetch = (url, init = {}) => isLoopback(url)
        ? undiciFetch(url, init)
        : undiciFetch(url, { ...init, dispatcher: agent });
    } catch (error) {
      console.log(`[Nova3D] Tripo 代理不可用（${error instanceof Error ? error.message : error}），改用直连`);
      tripoFetch = fetch;
    }
    return tripoFetch;
  }
  function detectWindowsSystemProxy() {
    if (process.platform !== 'win32') return '';
    try {
      const key = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings';
      const enabled = execSync(`reg query "${key}" /v ProxyEnable`, { encoding: 'utf8', timeout: 3000 });
      if (!/0x1\b/.test(enabled)) return '';
      const out = execSync(`reg query "${key}" /v ProxyServer`, { encoding: 'utf8', timeout: 3000 });
      const match = out.match(/ProxyServer\s+REG_SZ\s+(\S+)/);
      return match ? `http://${match[1]}` : '';
    } catch {
      return '';
    }
  }
  const triposrEndpoint = new URL(triposr.baseUrl);
  const triposrLocal = triposrEndpoint.hostname === '127.0.0.1' || triposrEndpoint.hostname === 'localhost';
  const triposrHealthUrl = `${triposr.baseUrl}/health`;
  let triposrChild = null;
  let triposrStarting = null;
  async function isTripoSRReady() {
    try {
      const response = await fetch(triposrHealthUrl, { signal: AbortSignal.timeout(1500) });
      return response.ok;
    } catch {
      return false;
    }
  }
  function stopTripoSR() {
    const child = triposrChild;
    triposrChild = null;
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    try {
      if (process.platform === 'win32' && child.pid) {
        spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }).on('error', () => {});
      } else {
        child.kill('SIGKILL');
      }
    } catch {
    }
  }
  async function ensureTripoSR() {
    if (await isTripoSRReady()) {
      return { started: false, baseUrl: triposr.baseUrl };
    }
    if (!triposrLocal) {
      throw new Error(`TripoSR 服务不可用：${triposr.baseUrl}，请确认远程服务已启动`);
    }
    if (triposrStarting) return triposrStarting;
    triposrStarting = (async () => {
      if (!existsSync(triposr.script)) {
        throw new Error(`找不到 TripoSR 服务脚本：${triposr.script}`);
      }
      const logFd = openSync(triposr.logPath, 'a');
      try {
        triposrChild = spawn(process.env.NOVA_PYTHON ?? 'python', [triposr.script], {
          cwd: rootDir,
          env: {
            ...process.env,
            NOVA_TRIPOSR_HOST: triposrEndpoint.hostname,
            NOVA_TRIPOSR_PORT: triposrEndpoint.port || '7861',
            NOVA_TRIPOSR_MC_RESOLUTION: String(triposr.mcResolution)
          },
          windowsHide: true,
          stdio: ['ignore', logFd, logFd]
        });
      } finally {
        closeSync(logFd);
      }
      const child = triposrChild;
      let spawnError = null;
      child.once('error', (error) => {
        spawnError = error;
      });
      const deadline = Date.now() + triposr.timeoutMs;
      while (Date.now() < deadline) {
        if (spawnError) throw spawnError;
        if (await isTripoSRReady()) {
          return { started: true, baseUrl: triposr.baseUrl };
        }
        if (child.exitCode !== null || child.signalCode !== null) {
          throw new Error(`TripoSR 服务提前退出（code=${child.exitCode}, signal=${child.signalCode}）。日志：${triposr.logPath}`);
        }
        await new Promise((resolveDelay) => setTimeout(resolveDelay, 400));
      }
      throw new Error(`TripoSR 服务启动超时（${triposr.timeoutMs}ms）。日志：${triposr.logPath}`);
    })().catch((error) => {
      stopTripoSR();
      throw error;
    }).finally(() => {
      triposrStarting = null;
    });
    return triposrStarting;
  }
  async function generateMeshFromImage(imageData, options = {}) {
    const provider = options.provider === 'tripo'
      ? 'tripo'
      : options.provider === 'hunyuan'
        ? 'hunyuan'
        : options.provider === 'local'
          ? 'local'
          : tripo.apiKey
            ? 'tripo'
            : hunyuan.apiKey
              ? 'hunyuan'
              : 'local';
    if (provider === 'tripo') {
      return generateTripoMesh(imageData, options);
    }
    if (provider === 'hunyuan') {
      return generateHunyuanMesh(imageData, options);
    }
    const ready = await ensureTripoSR();
    const started = Date.now();
    const timeoutMs = Number(process.env.NOVA_TRIPOSR_TIMEOUT || 600_000);
    let upstream;
    try {
      upstream = await fetch(`${ready.baseUrl}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: imageData,
          removeBackground: options.removeBackground !== false,
          mcResolution: options.mcResolution ?? triposr.mcResolution
        }),
        signal: AbortSignal.timeout(Number.isFinite(timeoutMs) ? timeoutMs : 600_000)
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`TripoSR 服务请求失败：${message}。请确认 python scripts/triposr-server.py 可启动，或用 NOVA_TRIPOSR_URL 指向远程服务`);
    }
    if (!upstream.ok) {
      const text = await upstream.text().catch(() => '');
      let detail = text;
      try {
        const parsed = JSON.parse(text);
        detail = parsed.error || parsed.detail || text;
      } catch {
      }
      throw new Error(`TripoSR 服务返回 ${upstream.status}：${String(detail).slice(0, 400)}`);
    }
    const buffer = Buffer.from(await upstream.arrayBuffer());
    if (buffer.length < 20 || buffer.readUInt32LE(0) !== 0x46546c67) {
      throw new Error('TripoSR 服务返回的内容不是有效 GLB');
    }
    const filename = `mesh-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.glb`;
    await writeFile(join(generatedDir, filename), buffer);
    return {
      url: `/generated/${filename}`,
      bytes: buffer.length,
      elapsedMs: Date.now() - started,
      device: upstream.headers.get('x-triposr-device') || '',
      triangles: Number(upstream.headers.get('x-triposr-triangles') || 0) || undefined
    };
  }
  async function generateTripoMesh(imageData, options = {}) {
    const apiKey = (options.tripoApiKey || tripo.apiKey || '').trim();
    if (!apiKey) {
      throw new Error('云端 Tripo 未配置 API Key：请在页面设置中粘贴 Key，或设置环境变量 NOVA_TRIPO_API_KEY');
    }
    const model = (options.tripoModel || tripo.model || '').trim() || tripo.model;
    const started = Date.now();
    const totalMs = Number.isFinite(Number(options.tripoTimeoutMs)) && Number(options.tripoTimeoutMs) > 0
      ? Number(options.tripoTimeoutMs)
      : tripo.timeoutMs;
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` };
    const tripofetch = await resolveTripoFetch();
    const parseEnvelope = (payload) => {
      let json = null;
      try { json = JSON.parse(payload); } catch {            }
      return json;
    };
    let createJson;
    try {
      const create = await tripofetch(`${tripo.baseUrl}/generation/image-to-model`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ input: imageData, model, texture: true, pbr: true }),
        signal: AbortSignal.timeout(30_000)
      });
      const text = await create.text();
      createJson = parseEnvelope(text);
      if (!create.ok || (createJson && createJson.code !== 0)) {
        const detail = createJson?.message || text.slice(0, 300);
        const retry = await tripofetch(`${tripo.baseUrl}/generation/image-to-model`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ input: imageData, model, texture: true, pbr: true, file: { type: 'png', url: imageData } }),
          signal: AbortSignal.timeout(30_000)
        });
        const retryText = await retry.text();
        createJson = parseEnvelope(retryText);
        if (!retry.ok || (createJson && createJson.code !== 0)) {
          if (retry.status === 403 || createJson?.code === 2010) {
            throw new Error(`Tripo 余额不足，请充值后再试（${String(createJson?.message || retryText).slice(0, 200)}）`);
          }
          throw new Error(`Tripo 创建任务失败 ${retry.status}：${String(createJson?.message || detail || retryText).slice(0, 300)}`);
        }
      }
    } catch (error) {
      if (error instanceof Error && /Tripo 创建任务失败/.test(error.message)) throw error;
      throw new Error(`Tripo 创建任务请求失败：${error instanceof Error ? error.message : String(error)}`);
    }
    const taskId = createJson?.data?.task_id;
    if (!taskId) throw new Error('Tripo 创建任务响应缺少 task_id');
    const deadline = started + totalMs;
    let taskJson = null;
    for (;;) {
      await new Promise((r) => setTimeout(r, 3000));
      let response;
      try {
        response = await tripofetch(`${tripo.baseUrl}/tasks/${encodeURIComponent(taskId)}`, { headers, signal: AbortSignal.timeout(20_000) });
      } catch (error) {
        if (Date.now() + 20_000 >= deadline) {
          throw new Error(`Tripo 轮询请求失败：${error instanceof Error ? error.message : String(error)}`);
        }
        continue;
      }
      const text = await response.text();
      taskJson = parseEnvelope(text);
      if (!response.ok || (taskJson && taskJson.code !== 0)) {
        const detail = taskJson?.message || text.slice(0, 300);
        if (response.status === 403 || taskJson?.code === 2010) {
          throw new Error(`Tripo 余额不足，请充值后再试（${detail}）`);
        }
        throw new Error(`Tripo 查询任务失败 ${response.status}：${String(detail).slice(0, 300)}`);
      }
      const status = String(taskJson?.data?.status ?? '');
      if (status === 'success') break;
      if (status === 'failed' || status === 'cancelled' || status === 'unknown') {
        throw new Error(`Tripo 生成失败（${status}）：${String(taskJson?.data?.failure_reason ?? taskJson?.message ?? '未知原因').slice(0, 300)}`);
      }
      if (Date.now() >= deadline) {
        throw new Error(`Tripo 生成超时（${Math.round(totalMs / 1000)}s），任务 ${taskId} 仍在 ${status || '排队'} 中`);
      }
    }
    const modelUrl = taskJson?.data?.output?.model_url;
    if (!modelUrl) throw new Error('Tripo 成功响应缺少 output.model_url');
    let buffer;
    try {
      const glbResponse = await tripofetch(modelUrl, { signal: AbortSignal.timeout(120_000) });
      if (!glbResponse.ok) throw new Error(`HTTP ${glbResponse.status}`);
      buffer = Buffer.from(await glbResponse.arrayBuffer());
    } catch (error) {
      throw new Error(`下载 Tripo GLB 失败：${error instanceof Error ? error.message : String(error)}`);
    }
    if (buffer.length < 20 || buffer.readUInt32LE(0) !== 0x46546c67) {
      throw new Error('Tripo 返回的内容不是有效 GLB');
    }
    const filename = `mesh-tripo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.glb`;
    await writeFile(join(generatedDir, filename), buffer);
    return {
      url: `/generated/${filename}`,
      bytes: buffer.length,
      elapsedMs: Date.now() - started,
      device: 'tripo-cloud',
      model,
      triangles: undefined
    };
  }
  async function generateHunyuanMesh(imageData, options = {}) {
    const apiKey = (options.hunyuanApiKey || hunyuan.apiKey || '').trim();
    if (!apiKey) {
      throw new Error('云端腾讯混元 3D 未配置 API Key：请在页面设置中粘贴 Key，或设置环境变量 NOVA_HUNYUAN_API_KEY');
    }
    const model = (options.hunyuanModel || hunyuan.model || '').trim() || hunyuan.model;
    const started = Date.now();
    const totalMs = Number.isFinite(Number(options.hunyuanTimeoutMs)) && Number(options.hunyuanTimeoutMs) > 0
      ? Number(options.hunyuanTimeoutMs)
      : hunyuan.timeoutMs;
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` };
    const cloudFetch = await resolveTripoFetch();
    const parseEnvelope = (payload) => {
      let json = null;
      try { json = JSON.parse(payload); } catch {            }
      return json;
    };
    const isDataUrl = /^data:image\//.test(imageData);
    const inputPayload = isDataUrl
      ? { model, image_base64: imageData.replace(/^data:image\/[^;]+;base64,/, ''), enable_pbr: true }
      : { model, image_url: imageData, enable_pbr: true };
    let submitJson;
    try {
      const submit = await cloudFetch(`${hunyuan.baseUrl}/3d/submit`, {
        method: 'POST',
        headers,
        body: JSON.stringify(inputPayload),
        signal: AbortSignal.timeout(30_000)
      });
      const text = await submit.text();
      submitJson = parseEnvelope(text);
      if (!submit.ok || (submitJson && submitJson.error)) {
        throw new Error(`混元 3D 提交任务失败 ${submit.status}：${String(submitJson?.error?.message || submitJson?.error || text).slice(0, 300)}`);
      }
    } catch (error) {
      if (error instanceof Error && /混元 3D 提交任务失败/.test(error.message)) throw error;
      throw new Error(`混元 3D 提交请求失败：${error instanceof Error ? error.message : String(error)}`);
    }
    const jobId = submitJson?.id ?? submitJson?.job_id;
    if (!jobId) throw new Error('混元 3D 提交响应缺少任务 id');
    const deadline = started + totalMs;
    let queryJson = null;
    for (;;) {
      await new Promise((r) => setTimeout(r, 3000));
      let response;
      try {
        response = await cloudFetch(`${hunyuan.baseUrl}/3d/query`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ model, id: jobId }),
          signal: AbortSignal.timeout(20_000)
        });
      } catch (error) {
        if (Date.now() + 20_000 >= deadline) {
          throw new Error(`混元 3D 轮询请求失败：${error instanceof Error ? error.message : String(error)}`);
        }
        continue;
      }
      const text = await response.text();
      queryJson = parseEnvelope(text);
      const isTaskFailed = queryJson && String(queryJson.status ?? '') === 'failed';
      if ((!response.ok || (queryJson && queryJson.error)) && !isTaskFailed) {
        const detail = queryJson?.error?.message || queryJson?.error || text.slice(0, 300);
        throw new Error(`混元 3D 查询任务失败 ${response.status}：${String(detail).slice(0, 300)}`);
      }
      const status = String(queryJson?.status ?? '');
      if (status === 'completed') break;
      if (status === 'failed') {
        throw new Error(`混元 3D 生成失败（failed）：${String(queryJson?.error?.message ?? queryJson?.message ?? '未知原因').slice(0, 300)}`);
      }
      if (Date.now() >= deadline) {
        throw new Error(`混元 3D 生成超时（${Math.round(totalMs / 1000)}s），任务 ${jobId} 仍在 ${status || '排队'} 中`);
      }
    }
    const results = Array.isArray(queryJson?.data) ? queryJson.data : [];
    const glbEntry = results.find((item) => String(item?.type ?? '').toLowerCase() === 'glb') ?? results[0];
    const glbUrl = glbEntry?.url;
    if (!glbUrl) throw new Error('混元 3D 成功响应缺少结果文件 url');
    let buffer;
    try {
      const glbResponse = await cloudFetch(glbUrl, { signal: AbortSignal.timeout(120_000) });
      if (!glbResponse.ok) throw new Error(`HTTP ${glbResponse.status}`);
      buffer = Buffer.from(await glbResponse.arrayBuffer());
    } catch (error) {
      throw new Error(`下载混元 3D GLB 失败：${error instanceof Error ? error.message : String(error)}`);
    }
    if (buffer.length < 20 || buffer.readUInt32LE(0) !== 0x46546c67) {
      throw new Error('混元 3D 返回的内容不是有效 GLB');
    }
    const filename = `mesh-hunyuan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.glb`;
    await writeFile(join(generatedDir, filename), buffer);
    return {
      url: `/generated/${filename}`,
      bytes: buffer.length,
      elapsedMs: Date.now() - started,
      device: 'hunyuan-cloud',
      model,
      triangles: undefined
    };
  }
  let mocodeEngine = null;
  let mocodeLoading = null;
  const mocodePath = process.env.NOVA_MOCODE_MODEL
    ?? join(process.cwd(), 'models', 'mocode_1b.gguf');
  async function getMocodeEngine() {
    if (mocodeEngine) return mocodeEngine;
    if (!mocodeLoading) {
      mocodeLoading = (async () => {
        const { MocodeEngine } = await import('./mocode-engine.mjs');
        const engine = new MocodeEngine(mocodePath);
        engine.tokenizer = 'greedy';
        engine.pooling = 'mean';
        return engine;
      })();
    }
    return mocodeLoading;
  }
  const NV3D_MAGIC = 0x4433564e;             
  function pushGlbToBlender(glbBytes, { host = '127.0.0.1', port = 9571, name = 'Nova3D', timeoutMs = 180000 } = {}) {
    return new Promise((resolve, reject) => {
      const socket = connect({ host, port });
      let settled = false;
      let timer = null;
      const finish = (err, info) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        if (err) { try { if (!socket.destroyed) socket.destroy(); } catch (_) {} }
        if (err) reject(err); else resolve(info);
      };
      timer = setTimeout(() => finish(new Error(`等待 Blender 导入超时（${host}:${port}），请确认插件桥接服务已启动`)), timeoutMs);
      socket.setTimeout(timeoutMs, () => finish(new Error(`Blender 未响应（${host}:${port}）`)));
      socket.once('error', (err) => finish(new Error(`连接 Blender 失败（${host}:${port}）：${err.message}`)));
      socket.once('finish', () => {
        let buf = Buffer.alloc(0);
        const handleData = (chunk) => {
          buf = Buffer.concat([buf, chunk]);
          if (buf.length < 8) return;
          const magic = buf.readUInt32LE(0);
          if (magic !== NV3D_MAGIC) {
            finish(new Error('Blender 回执格式不正确（插件版本过旧或协议不符）'));
            return;
          }
          const length = buf.readUInt32LE(4);
          if (buf.length < 8 + length) return;
          try {
            const ack = JSON.parse(buf.subarray(8, 8 + length).toString('utf8'));
            socket.removeListener('data', handleData);
            if (ack.ok) {
              finish(null, { bytes: glbBytes.length, host, port, name, ack });
            } else {
              finish(new Error(`Blender 导入失败：${ack.message ?? '未知原因'}`));
            }
            try { socket.destroy(); } catch (_) {}
          } catch (_) {
            finish(new Error('Blender 回执解析失败'));
          }
        };
        socket.on('data', handleData);
        socket.once('close', () => {
          if (!settled) {
            finish(null, {
              bytes: glbBytes.length, host, port, name, ack: null,
              warning: '未收到 Blender 导入回执——插件版本可能低于 2.1，请重新安装 Nova3D Bridge 插件并重启 Blender 后再试'
            });
          }
        });
      });
      socket.once('connect', () => {
        const payload = Buffer.from(JSON.stringify({ name, glb: Buffer.from(glbBytes).toString('base64') }), 'utf8');
        const header = Buffer.alloc(8);
        header.writeUInt32LE(NV3D_MAGIC, 0);
        header.writeUInt32LE(payload.length, 4);
        const closeHeader = Buffer.alloc(8);
        closeHeader.writeUInt32LE(NV3D_MAGIC, 0);
        closeHeader.writeUInt32LE(0, 4);
        socket.end(Buffer.concat([header, payload, closeHeader]));
      });
    });
  }
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://${host}:${port}`);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (url.pathname === '/__reload') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      });
      res.write('\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }
    if (url.pathname === '/api/save-glb') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 128 * 1024 * 1024) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'GLB 文件超过 128 MB' }));
            return;
          }
          chunks.push(chunk);
        }
        const data = Buffer.concat(chunks);
        if (data.length < 20 || data.readUInt32LE(0) !== 0x46546c67) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '上传内容不是有效 GLB' }));
          return;
        }
        const filename = `model-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.glb`;
        await writeFile(join(generatedDir, filename), data);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ url: `/generated/${filename}`, bytes: data.length }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/blender/status') {
      const port = Number(url.searchParams.get('port') ?? 9571) || 9571;
      const host = url.searchParams.get('host') ?? '127.0.0.1';
      const result = await new Promise((resolve) => {
        const socket = connect({ host, port });
        let done = false;
        const finish = (online) => { if (!done) { done = true; try { socket.destroy(); } catch (_) {} resolve(online); } };
        socket.setTimeout(1200, () => finish(false));
        socket.once('connect', () => finish(true));
        socket.once('error', () => finish(false));
      });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ online: result, host, port }));
      return;
    }
    if (url.pathname === '/api/blender/push') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 128 * 1024 * 1024) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'GLB 文件超过 128 MB' }));
            return;
          }
          chunks.push(chunk);
        }
        const data = Buffer.concat(chunks);
        if (data.length < 20 || data.readUInt32LE(0) !== 0x46546c67) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '上传内容不是有效 GLB' }));
          return;
        }
        const port = Number(url.searchParams.get('port') ?? 9571) || 9571;
        const host = url.searchParams.get('host') ?? '127.0.0.1';
        const name = (url.searchParams.get('name') ?? 'Nova3D 场景').slice(0, 80);
        const info = await pushGlbToBlender(data, { host, port, name });
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, ...info }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: message }));
      }
      return;
    }
    if (url.pathname === '/api/image-to-3d') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 16 * 1024 * 1024) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '图片请求体超过 16 MB' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        const image = payload && typeof payload.image === 'string' ? payload.image.trim() : '';
        if (!image || !/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=\s]+$/i.test(image)) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'image 必须是 PNG、JPEG 或 WebP 的 base64 Data URL' }));
          return;
        }
        if (Buffer.byteLength(image, 'utf8') > 12 * 1024 * 1024) {
          res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '图片超过 12 MB' }));
          return;
        }
        const serviceUrl = triposr.baseUrl;
        try {
          const mesh = await generateMeshFromImage(image, payload);
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
          });
          res.end(JSON.stringify(mesh));
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            error: `${message}（服务地址 ${serviceUrl}）`
          }));
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('[Nova3D] 图生 3D 网格失败:', message);
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/mocode/status') {
      try {
        const engine = await getMocodeEngine();
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          available: true,
          model: mocodePath,
          tokenizer: engine.tokenizer,
          pooling: engine.pooling,
          submodels: engine.submodels
        }));
      } catch (error) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ available: false, error: String(error?.message ?? error) }));
      }
      return;
    }
    if (url.pathname === '/api/mocode/classify') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 16384) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '请求体超过 16384 字节' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        const text = String(payload.text ?? '').trim();
        if (!text) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '缺少 text' }));
          return;
        }
        const engine = await getMocodeEngine();
        const keys = payload.key
          ? [String(payload.key)]
          : ['intent', 'math', 'muice', 'qiaojie', 'wikitext'];
        const started = Date.now();
        const results = {};
        for (const key of keys) {
          try { results[key] = engine.classify(key, text); }
          catch (e) { results[key] = { key, error: String(e?.message ?? e) }; }
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          text, results, elapsedMs: Date.now() - started,
          tokenizer: engine.tokenizer, pooling: engine.pooling
        }));
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: String(error?.message ?? error) }));
      }
      return;
    }
    if (url.pathname === '/api/neural/spec') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 16384) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '请求体超过 16384 字节' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)
          || typeof payload.prompt !== 'string' || !payload.prompt.trim()
          || payload.prompt.length > 2000) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'prompt 必须是 1..2000 字符的字符串' }));
          return;
        }
        const cfg = payload.remote && typeof payload.remote === 'object' && !Array.isArray(payload.remote)
          ? payload.remote : {};
        const baseUrl = String(cfg.baseUrl || remoteUrl || '').trim().replace(/\/+$/, '');
        const model = String(cfg.model || remoteModel || '').trim();
        const apiKey = String(cfg.apiKey || remoteApiKey || '').trim();
        const parsedTimeout = Number(cfg.timeoutMs ?? remoteTimeoutMs);
        const timeoutMs = Number.isFinite(parsedTimeout) && parsedTimeout > 0
          ? Math.min(600_000, parsedTimeout) : 240_000;
        if (!baseUrl || !model) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            error: '远程大模型未配置：请填写 Base URL 与模型 ID，或设置 NOVA_REMOTE_LLM_URL / NOVA_REMOTE_LLM_MODEL'
          }));
          return;
        }
        try {
          const parsed = new URL(baseUrl);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '远程 Base URL 必须是有效的 HTTP(S) 地址' }));
          return;
        }
        const system = `You are a 3D shape planner for Nova3D Neural3D. Convert the user's description into 1-3 procedural primitive parts.
Reply with JSON only, no markdown, exactly in this shape:
{"parts":[{"type":"box|sphere|icosphere|capsule|cylinder|cone|pyramid|wedge|torus|ribbon","position":[x,y,z],"scale":[x,y,z],"color":"#RRGGBB"}]}
Rules:
- position components in [-2,2], scale components in [0.12,3] (these are half-extents of unit primitives).
- Use a single part for a single object; only add parts when the description clearly names multiple objects.
- Colors must be explicit hex values matching the description (red=#E8453C, blue=#2F6BFF, green=#39B54A, yellow=#F5C518, purple=#9B59D0, orange=#FF7A18, white=#FFFFFF, black=#000000, gray=#8E8E93).
- Prefer sphere for ball, box for cube, torus for ring, cylinder for column, cone for cone, pyramid for pyramid.`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const started = Date.now();
        try {
          const headers = { 'Content-Type': 'application/json' };
          if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
          const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers,
            signal: controller.signal,
            body: JSON.stringify({
              model,
              messages: [
                { role: 'system', content: system },
                { role: 'user', content: payload.prompt }
              ],
              temperature: 0.2,
              max_tokens: 1024,
              response_format: { type: 'json_object' }
            })
          });
          const text = await response.text();
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${text.slice(0, 300)}`);
          }
          const completion = parseLooseJson(text);
          const content = extractMessageText(completion?.choices?.[0]?.message?.content);
          const parsedSpec = parseLooseJson(content);
          const spec = normalizeNeuralShapeSpec(parsedSpec);
          if (!spec) throw new Error(`远程模型未返回有效 parts：${content.slice(0, 200) || '(空)'}`);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            spec,
            model,
            elapsedMs: Date.now() - started,
            finishReason: completion?.choices?.[0]?.finish_reason ?? ''
          }));
        } finally {
          clearTimeout(timer);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('[Nova3D] 远程大模型形状推理失败:', message);
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/llm/chat') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      let body = '';
      try {
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 262144) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '请求体超过 262144 字节' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '请求体必须是 JSON 对象' }));
          return;
        }
        const rawMessages = Array.isArray(payload.messages) ? payload.messages : [];
        if (rawMessages.length === 0 || rawMessages.length > 64) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'messages 必须是 1..64 条消息' }));
          return;
        }
        const messages = [];
        for (const item of rawMessages) {
          if (!item || typeof item !== 'object' || Array.isArray(item)) {
            throw new Error('messages 元素必须是对象');
          }
          const role = String(item.role || '');
          if (role !== 'system' && role !== 'user' && role !== 'assistant') {
            throw new Error(`非法消息角色：${role}`);
          }
          const content = extractMessageText(item.content);
          if (!content || content.length > 16000) {
            throw new Error('单条消息内容必须为 1..16000 字符');
          }
          messages.push({ role, content });
        }
        const cfg = payload.remote && typeof payload.remote === 'object' && !Array.isArray(payload.remote)
          ? payload.remote : {};
        const baseUrl = String(cfg.baseUrl || remoteUrl || '').trim().replace(/\/+$/, '');
        const model = String(cfg.model || remoteModel || '').trim();
        const apiKey = String(cfg.apiKey || remoteApiKey || '').trim();
        const parsedTimeout = Number(cfg.timeoutMs ?? remoteTimeoutMs);
        const timeoutMs = Number.isFinite(parsedTimeout) && parsedTimeout > 0
          ? Math.min(600_000, parsedTimeout) : 240_000;
        const parsedTemperature = Number(payload.temperature ?? 0.7);
        const temperature = Number.isFinite(parsedTemperature)
          ? Math.max(0, Math.min(2, parsedTemperature)) : 0.7;
        const parsedMax = Number(payload.maxTokens ?? 1024);
        const maxTokens = Number.isFinite(parsedMax)
          ? Math.max(1, Math.min(8192, Math.floor(parsedMax))) : 1024;
        if (!baseUrl || !model) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            error: '远程 VM 未配置：请在「模型 → 远程模型配置」填写 Base URL 与模型 ID，或设置 NOVA_REMOTE_LLM_URL / NOVA_REMOTE_LLM_MODEL'
          }));
          return;
        }
        try {
          const parsed = new URL(baseUrl);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '远程 Base URL 必须是有效的 HTTP(S) 地址' }));
          return;
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        req.on('close', () => controller.abort());
        const started = Date.now();
        try {
          const headers = { 'Content-Type': 'application/json' };
          if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
          const upstreamMessages = messages.slice();
          const isLocalCoder = /11436/.test(baseUrl) && /Coder/i.test(model);
          if (isLocalCoder && !upstreamMessages.some((m) => m.role === 'system')) {
            upstreamMessages.unshift({
              role: 'system',
              content: '你是 nova3d 的中文助手。请用简体中文、简洁自然地回答用户问题，不要把它理解成 3D 建模任务。'
            });
          }
          const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers,
            signal: controller.signal,
            body: JSON.stringify({
              model, messages: upstreamMessages, temperature, max_tokens: maxTokens, stream: true,
              chat_template_kwargs: { enable_thinking: false }
            })
          });
          const upstreamText = response.ok ? '' : await response.text();
          if (!response.ok) {
            throw new Error(`远程 VM 返回 HTTP ${response.status}: ${upstreamText.slice(0, 300)}`);
          }
          res.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no'
          });
          res.write(`data: ${JSON.stringify({ type: 'start', model, elapsedMs: 0 })}\n\n`);
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let fullText = '';
          let reasoningText = '';
          let finishReason = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let idx;
            while ((idx = buffer.indexOf('\n')) >= 0) {
              const line = buffer.slice(0, idx).trim();
              buffer = buffer.slice(idx + 1);
              if (!line.startsWith('data:')) continue;
              const data = line.slice(5).trim();
              if (!data || data === '[DONE]') continue;
              try {
                const chunkJson = JSON.parse(data);
                const deltaObj = chunkJson?.choices?.[0]?.delta;
                const delta = extractMessageText(deltaObj?.content);
                const reasoning = extractMessageText(deltaObj?.reasoning_content);
                const reason = chunkJson?.choices?.[0]?.finish_reason;
                if (reason) finishReason = reason;
                if (reasoning) reasoningText += reasoning;
                if (delta) {
                  fullText += delta;
                  res.write(`data: ${JSON.stringify({ type: 'delta', content: delta })}\n\n`);
                }
              } catch {
              }
            }
          }
          const answerText = fullText || (reasoningText ? `（思考过程）${reasoningText}` : '');
          if (!fullText && answerText) {
            res.write(`data: ${JSON.stringify({ type: 'delta', content: answerText })}\n\n`);
          }
          res.write(`data: ${JSON.stringify({
            type: 'done', model, elapsedMs: Date.now() - started,
            finishReason, content: answerText
          })}\n\n`);
          res.end();
        } finally {
          clearTimeout(timer);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('[Nova3D] 远程 VM 对话失败:', message);
        if (!res.headersSent) {
          res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: message }));
        } else {
          res.write(`data: ${JSON.stringify({ type: 'error', error: message })}\n\n`);
          res.end();
        }
      }
      return;
    }
    if (url.pathname === '/api/text-to-image') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 16384) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '请求体超过 16384 字节' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        const prompt = payload && typeof payload.prompt === 'string' ? payload.prompt.trim() : '';
        if (!prompt) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'prompt 必须是非空字符串' }));
          return;
        }
        if (Buffer.byteLength(prompt, 'utf8') > 4096) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '文生图提示词超过 4096 字节' }));
          return;
        }
        const remote = payload.remote && typeof payload.remote === 'object' && !Array.isArray(payload.remote) ? payload.remote : {};
        const baseUrl = ((typeof remote.baseUrl === 'string' && remote.baseUrl.trim()) || remoteUrl || '').replace(/\/$/, '');
        const model = (typeof remote.model === 'string' && remote.model.trim()) || remoteModel || '';
        const apiKey = (typeof remote.apiKey === 'string' && remote.apiKey.trim()) || remoteApiKey || '';
        const timeoutRaw = remote.timeoutMs === undefined ? remoteTimeoutMs : Number(remote.timeoutMs);
        if (!baseUrl || !model) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '文生图需要远程模型，请在「模型」菜单填写 Base URL 与图片模型 ID，或设置 NOVA_REMOTE_LLM_URL / NOVA_REMOTE_LLM_MODEL' }));
          return;
        }
        if (baseUrl.length > 2048 || model.length > 200 || apiKey.length > 4096) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Base URL、模型 ID 或 API Key 过长' }));
          return;
        }
        if (!Number.isFinite(timeoutRaw) || timeoutRaw < 1000 || timeoutRaw > 600000) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '超时必须在 1000 到 600000 毫秒之间' }));
          return;
        }
        try {
          const parsed = new URL(baseUrl);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Base URL 必须是有效的 HTTP(S) 地址' }));
          return;
        }
        const started = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutRaw);
        const headers = { 'Content-Type': 'application/json' };
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
        const requestImage = async (path) => {
          const response = await fetch(`${baseUrl}${path}`, {
            method: 'POST',
            headers,
            signal: controller.signal,
            body: JSON.stringify({ model, prompt, n: 1, size: '2048x2048' })
          });
          const text = await response.text();
          return { response, text };
        };
        try {
          let { response, text } = await requestImage('/images/generations');
          if (response.status === 404) {
            ({ response, text } = await requestImage('/images/generations/'));
          }
          if (!response.ok) {
            res.writeHead(response.status === 401 || response.status === 429 ? response.status : 502, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: `文生图服务返回 HTTP ${response.status}`, detail: text.slice(0, 1000) }));
            return;
          }
          let imageJson;
          try {
            imageJson = JSON.parse(text);
          } catch {
            res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '文生图服务返回了无效 JSON', detail: text.slice(0, 1000) }));
            return;
          }
          const item = Array.isArray(imageJson?.data) ? imageJson.data[0] : null;
          let buffer = null;
          let mimeType = 'image/png';
          if (item && typeof item.b64_json === 'string' && item.b64_json.trim()) {
            buffer = Buffer.from(item.b64_json, 'base64');
          } else if (item && typeof item.url === 'string' && /^https?:\/\//.test(item.url)) {
            const imageResponse = await fetch(item.url, { signal: controller.signal });
            if (!imageResponse.ok) {
              res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ error: `下载生成图片失败：HTTP ${imageResponse.status}` }));
              return;
            }
            const contentType = imageResponse.headers.get('content-type') ?? '';
            if (/^image\/(png|jpe?g|webp)/.test(contentType)) mimeType = contentType.split(';')[0].replace('image/jpe', 'image/jpe');
            buffer = Buffer.from(await imageResponse.arrayBuffer());
          }
          if (!buffer || buffer.length === 0) {
            res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '文生图服务没有返回图片数据' }));
            return;
          }
          await mkdir(generatedDir, { recursive: true });
          const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/webp' ? 'webp' : 'png';
          const filename = `t2i-${Date.now()}.${extension}`;
          await writeFile(join(generatedDir, filename), buffer);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify({
            url: `/generated/${filename}`,
            dataUrl: `data:${mimeType};base64,${buffer.toString('base64')}`,
            model,
            elapsedMs: Date.now() - started
          }));
        } finally {
          clearTimeout(timer);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('[Nova3D] 远程文生图失败:', message);
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/remote/models') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 16384) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '请求体超过 16384 字节' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        const remote = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
        const baseUrl = ((typeof remote.baseUrl === 'string' && remote.baseUrl.trim()) || remoteUrl || '').replace(/\/$/, '');
        const apiKey = (typeof remote.apiKey === 'string' && remote.apiKey.trim()) || remoteApiKey || '';
        if (!baseUrl) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '请先填写 Base URL' }));
          return;
        }
        if (baseUrl.length > 2048 || apiKey.length > 4096) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Base URL 或 API Key 过长' }));
          return;
        }
        try {
          const parsed = new URL(baseUrl);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Base URL 必须是有效的 HTTP(S) 地址' }));
          return;
        }
        const headers = {};
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
        let response = await fetch(`${baseUrl}/models`, { headers });
        if (response.status === 404) response = await fetch(`${baseUrl}/models/`, { headers });
        const text = await response.text();
        if (!response.ok) {
          res.writeHead(response.status === 401 || response.status === 429 ? response.status : 502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: `模型列表请求返回 HTTP ${response.status}`, detail: text.slice(0, 500) }));
          return;
        }
        let listJson;
        try {
          listJson = JSON.parse(text);
        } catch {
          res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '模型列表返回了无效 JSON' }));
          return;
        }
        const models = Array.isArray(listJson?.data)
          ? listJson.data.map((item) => (item && typeof item.id === 'string' ? item.id : null)).filter(Boolean)
          : [];
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ models }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('[Nova3D] 拉取模型列表失败:', message);
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/generate') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 8192) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '请求体超过 8192 字节' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        if (!payload || typeof payload !== 'object' || Array.isArray(payload) || typeof payload.prompt !== 'string') {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'prompt 必须是字符串' }));
          return;
        }
        const seed = typeof payload.seed === 'number' && Number.isFinite(payload.seed)
          ? Math.trunc(payload.seed)
          : undefined;
        const provider = payload.provider === undefined || payload.provider === 'local'
          ? 'local'
          : payload.provider === 'remote' || payload.provider === 'concept'
            ? payload.provider
            : null;
        if (!provider) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'provider 必须是 local、remote 或 concept' }));
          return;
        }
        if (payload.forceInference !== undefined && typeof payload.forceInference !== 'boolean') {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'forceInference 必须是布尔值' }));
          return;
        }
        if (payload.allowTemplateFallback !== undefined && typeof payload.allowTemplateFallback !== 'boolean') {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'allowTemplateFallback 必须是布尔值' }));
          return;
        }
        const forceInference = payload.forceInference === true;
        const allowTemplateFallback = payload.allowTemplateFallback !== false;
        const keywordAnalysis = analyzeKeyword(payload.prompt);
        const scenePromptEnrichment = enrichScenePrompt(payload.prompt);
        let conceptConfig = conceptDefaults;
        if (provider === 'concept' && payload.concept !== undefined) {
          const config = payload.concept;
          if (!config || typeof config !== 'object' || Array.isArray(config)) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'concept 必须是对象' }));
            return;
          }
          const baseUrl = typeof config.baseUrl === 'string' ? config.baseUrl.trim() : conceptDefaults.baseUrl;
          const loraName = typeof config.loraName === 'string' ? config.loraName.trim() : conceptDefaults.loraName;
          const strength = config.strength === undefined ? conceptDefaults.strength : Number(config.strength);
          const steps = config.steps === undefined ? conceptDefaults.steps : Number(config.steps);
          if (baseUrl.length > 2048 || loraName.length > 255) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'ComfyUI 地址或 LoRA 文件名过长' }));
            return;
          }
          try {
            const parsed = new URL(baseUrl);
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
          } catch {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'ComfyUI Base URL 必须是有效的 HTTP(S) 地址' }));
            return;
          }
          if (!Number.isFinite(strength) || strength < 0 || strength > 2) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'LoRA 强度必须在 0 到 2 之间' }));
            return;
          }
          if (!Number.isInteger(steps) || steps < 1 || steps > 100) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '采样步数必须是 1 到 100 的整数' }));
            return;
          }
          conceptConfig = { ...conceptDefaults, baseUrl, loraName, strength, steps };
        }
        let activeRemoteQwen = remoteQwen;
        let activeRemoteModel = remoteModel;
        if (provider === 'remote' && payload.remote !== undefined) {
          const config = payload.remote;
          if (!config || typeof config !== 'object' || Array.isArray(config)) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'remote 必须是对象' }));
            return;
          }
          const baseUrl = typeof config.baseUrl === 'string' ? config.baseUrl.trim() : remoteUrl;
          const model = typeof config.model === 'string' ? config.model.trim() : remoteModel;
          const apiKey = typeof config.apiKey === 'string' ? config.apiKey.trim() : remoteApiKey;
          const timeoutMs = config.timeoutMs === undefined ? remoteTimeoutMs : Number(config.timeoutMs);
          if (typeof baseUrl === 'string' && baseUrl.length > 2048) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '远程 Base URL 超过 2048 字符' }));
            return;
          }
          if (typeof model === 'string' && model.length > 200) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '远程模型 ID 超过 200 字符' }));
            return;
          }
          if (typeof apiKey === 'string' && apiKey.length > 4096) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '远程 API Key 超过 4096 字符' }));
            return;
          }
          if (!Number.isFinite(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '远程超时必须在 1000 到 600000 毫秒之间' }));
            return;
          }
          if (baseUrl) {
            try {
              const parsed = new URL(baseUrl);
              if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
            } catch {
              res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ error: '远程 Base URL 必须是有效的 HTTP(S) 地址' }));
              return;
            }
          }
          if (baseUrl && model) {
            activeRemoteQwen = new QwenSceneClient({ baseUrl, model, apiKey, timeoutMs });
            activeRemoteModel = model;
          }
        }
        if (provider === 'remote' && !activeRemoteQwen) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            error: '远程大模型未配置，请在页面填写 Base URL 和模型 ID，或设置 NOVA_REMOTE_LLM_URL、NOVA_REMOTE_LLM_MODEL 和 NOVA_REMOTE_LLM_API_KEY'
          }));
          return;
        }
        let conceptImage;
        let conceptElapsedMs;
        let conceptError;
        let conceptSeed = seed;
        if (provider === 'concept') {
          if (conceptGeneration) {
            res.writeHead(409, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '已有概念图正在生成，请等待当前任务完成' }));
            return;
          }
          conceptSeed ??= Math.floor(Math.random() * 0x1_0000_0000);
          conceptGeneration = (async () => {
            const client = new ComfyUIConceptClient(conceptConfig);
            const image = await client.generate(payload.prompt, conceptSeed);
            await mkdir(generatedDir, { recursive: true });
            const extension = image.mimeType === 'image/png'
              ? 'png'
              : image.mimeType === 'image/jpeg'
                ? 'jpg'
                : image.mimeType === 'image/webp'
                  ? 'webp'
                  : 'png';
            const filename = `concept-${conceptSeed}-${Date.now()}.${extension}`;
            await writeFile(join(generatedDir, filename), image.data);
            return {
              url: `/generated/${filename}`,
              promptId: image.promptId,
              elapsedMs: image.elapsedMs,
              modelName: image.modelName,
              loraName: image.loraName,
              seed: image.seed
            };
          })();
          try {
            conceptImage = await conceptGeneration;
            conceptElapsedMs = conceptImage.elapsedMs;
          } catch (error) {
            conceptError = error instanceof Error ? error.message : String(error);
          } finally {
            conceptGeneration = null;
          }
        }
        let qwenScene;
        const templateScene = createTemplateScene(payload.prompt);
        const structuredScene = templateScene && isStructuredScenePrompt(payload.prompt) ? templateScene : null;
        let qwenElapsedMs;
        let qwenError;
        let modelName = structuredScene
          ? '结构化模板'
          : provider === 'concept'
            ? 'Qwen-Image-2.1 + 3D LoRA'
            : provider === 'remote'
              ? activeRemoteModel
              : process.env.NOVA_QWEN_MODEL ?? 'qwen3.5-4b';
        const shouldInfer = !structuredScene && (provider === 'remote' || forceInference || !templateScene);
        let sceneCacheHit = null;
        if (shouldInfer) {
          try {
            if (provider === 'local') {
              if (beforeLocalQwen) await beforeLocalQwen();
              else await ensureLocalTextModel();
            }
            const cacheKey = `${modelName}|${keywordAnalysis.normalized}`;
            const cachedPlan = scenePlanCache.get(cacheKey);
            if (cachedPlan) {
              sceneCacheHit = true;
              sceneKau.propagate(sceneCacheLayer(cacheKey), { cacheHit: true });
              qwenScene = structuredClone(cachedPlan.scene);
              qwenElapsedMs = 0;
            } else {
              const qwenResult = await (provider === 'remote' ? activeRemoteQwen : qwen).generate(scenePromptEnrichment.prompt);
              sceneKau.propagate(sceneCacheLayer(cacheKey), { cacheHit: false });
              scenePlanCache.set(cacheKey, { scene: qwenResult.scene, model: qwenResult.model }, { weight: 1 });
              sceneCacheHit = false;
              qwenScene = qwenResult.scene;
              qwenElapsedMs = qwenResult.elapsedMs;
              modelName = qwenResult.model;
            }
          } catch (error) {
            qwenError = error instanceof Error ? error.message : String(error);
            if (forceInference && !allowTemplateFallback) throw error;
          }
        }
        const plan = await generateScenePlan(
          xiaomo,
          { prompt: payload.prompt, seed: provider === 'concept' ? conceptSeed : seed },
          {
            modelPath: process.env.XIAOMO_MODEL,
            qwenScene,
            templateScene,
            qwenElapsedMs,
            qwenError,
            modelProvider: provider,
            modelName,
            conceptImage,
            conceptElapsedMs,
            conceptError
          }
        );
        plan.accel = {
          sceneCacheHit,
          kau: sceneKau.snapshot(),
          cache: scenePlanCache.stats()
        };
        plan.keyword = {
          normalized: keywordAnalysis.normalized,
          category: keywordAnalysis.category,
          categories: keywordAnalysis.categories,
          enriched: scenePromptEnrichment.enriched
        };
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        res.end(JSON.stringify(plan));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('[Nova3D] 场景生成失败:', message);
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/vision/interior-scene') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 16 * 1024 * 1024) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '图片请求体超过 16 MB' }));
            return;
          }
        }
        const payload = parseLooseJson(body) ?? {};
        const image = typeof payload.image === 'string' ? payload.image.trim() : '';
        if (!image || !/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=\s]+$/i.test(image)) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'image 必须是 PNG、JPEG 或 WebP 的 base64 Data URL' }));
          return;
        }
        const cfg = payload.remote && typeof payload.remote === 'object' && !Array.isArray(payload.remote) ? payload.remote : {};
        const baseUrl = String(cfg.baseUrl || remoteUrl || '').trim().replace(/\/+$/, '');
        const model = String(payload.visionModel || cfg.model || process.env.NOVA_VISION_MODEL || remoteModel || '').trim();
        const apiKey = String(cfg.apiKey || remoteApiKey || '').trim();
        const rawTimeout = Number(cfg.timeoutMs ?? remoteTimeoutMs);
        const timeoutMs = Number.isFinite(rawTimeout) && rawTimeout > 0 ? Math.min(600_000, rawTimeout) : 300_000;
        if (!baseUrl || !model) {
          res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '室内场景推理需要视觉模型：请配置 Base URL 与视觉模型 ID' }));
          return;
        }
        const started = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const headers = { 'Content-Type': 'application/json' };
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
        const askVision = async (system, text, maxTokens) => {
          const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST', headers, signal: controller.signal,
            body: JSON.stringify({
              model,
              messages: [
                { role: 'system', content: system },
                { role: 'user', content: [
                  { type: 'text', text },
                  { type: 'image_url', image_url: { url: image } }
                ] }
              ],
              temperature: 0.08,
              max_tokens: maxTokens
            })
          });
          const raw = await response.text();
          if (!response.ok) throw new Error(`视觉模型 HTTP ${response.status}: ${raw.slice(0, 300)}`);
          const completion = parseLooseJson(raw);
          return extractMessageText(completion?.choices?.[0]?.message?.content)
            .replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
        };
        try {
          const system = `You analyze indoor photos for Nova3D. Return ONLY one JSON object, no markdown:
{"description":"中文简短描述房间、家具位置和配色","title":"short Chinese title","background":"#RRGGBB","objects":[{"n":"object name","c":"#RRGGBB"}]}
Rules:
- description: under 180 Chinese characters, mentions layout, colors and lighting.
- List 8 to 16 visible interior parts, e.g. wall, floor, rug, window, curtain, sofa, cushion, armchair, coffee table, vase, flower, painting, ceiling light.
- Use short English or Chinese names in "n"; every color must be a 6-digit hex sampled from the image.
- Include the dominant color of each part; do not include positions, scales or geometry.`;
          const content = await askVision(
            system,
            '请识别这张室内参考图，输出描述和可见部件颜色清单，只输出 JSON。', 1100
          );
          const rawScene = parseLooseJson(content);
          const description = typeof rawScene?.description === 'string' && rawScene.description.trim()
            ? rawScene.description.trim().slice(0, 600)
            : '现代简约客厅，浅色墙面、木地板、米色沙发与单人椅、茶几、地毯、蓝色花束与落地窗。';
          const scene = expandCompactInteriorScene(rawScene, description, validateGeneratedScene);
          if (!scene) throw new Error('视觉模型没有返回可用的室内部件清单');
          if (scene.objects.length < 10) throw new Error(`室内模板只生成 ${scene.objects.length} 个部件，不足以重建场景`);
          scene.cameraDistance = Math.min(16, Math.max(8, scene.cameraDistance));
          const plan = await generateScenePlan(
            xiaomo,
            { prompt: description.slice(0, 600) },
            { qwenScene: scene, qwenElapsedMs: Date.now() - started, modelProvider: 'remote', modelName: model }
          );
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify({
            ...plan,
            model,
            source: 'vision+operators',
            visionDescription: description,
            visionRaw: content.slice(0, 4000),
            elapsedMs: Date.now() - started
          }));
        } finally {
          clearTimeout(timer);
        }
      } catch (error) {
        const cause = error instanceof Error && error.cause ? `（cause: ${String(error.cause)}）` : '';
        const message = (error instanceof Error ? error.message : String(error)) + cause;
        console.error('[Nova3D] 远程视觉室内场景推理失败:', message);
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/image-to-scene') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      let controller = null;
      let withMesh = false;
      let meshPromise = null;
      const attachMesh = async (plan) => {
        if (!meshPromise || !plan) return plan;
        const result = await meshPromise;
        if (result.value) plan.mesh = result.value;
        else plan.meshError = result.error;
        return plan;
      };
      const respondMeshFallback = async (message) => {
        if (!withMesh) return false;
        try {
          const fallbackPrompt = '图片生成的 3D 模型';
          const plan = await generateScenePlan(
            xiaomo,
            { prompt: fallbackPrompt },
            { templateScene: createTemplateScene(fallbackPrompt) ?? createTemplateScene('机器人') }
          );
          plan.source = 'mesh+operators';
          plan.diagnostics.modelName = 'TripoSR + Xiaomo operators';
          await attachMesh(plan);
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
          });
          res.end(JSON.stringify({ ...plan, model: 'triposr', visionError: message }));
          return true;
        } catch (error) {
          console.error('[Nova3D] 网格回退场景失败:', error instanceof Error ? error.message : String(error));
          return false;
        }
      };
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 16 * 1024 * 1024) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '图片请求体超过 16 MB' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        const image = payload && typeof payload.image === 'string' ? payload.image.trim() : '';
        if (!image || !/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=\s]+$/i.test(image)) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'image 必须是 PNG、JPEG 或 WebP 的 base64 Data URL' }));
          return;
        }
        if (Buffer.byteLength(image, 'utf8') > 12 * 1024 * 1024) {
          res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '图片超过 12 MB' }));
          return;
        }
        if (payload.withMesh !== undefined && typeof payload.withMesh !== 'boolean') {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'withMesh 必须是布尔值' }));
          return;
        }
        withMesh = payload.withMesh === true;
        if (withMesh) {
          meshPromise = generateMeshFromImage(image, {
            provider: payload.meshProvider,
            tripoApiKey: payload.tripoApiKey,
            tripoModel: payload.tripoModel,
            tripoTimeoutMs: payload.tripoTimeoutMs,
            hunyuanApiKey: payload.hunyuanApiKey,
            hunyuanModel: payload.hunyuanModel,
            hunyuanTimeoutMs: payload.hunyuanTimeoutMs
          }).then(
            (value) => ({ value }),
            (error) => ({ error: error instanceof Error ? error.message : String(error) })
          );
        }
        if (payload.localVision !== undefined && typeof payload.localVision !== 'boolean') {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'localVision 必须是布尔值' }));
          return;
        }
        const useLocalVision = payload.localVision === true;
        let baseUrl;
        let model;
        let apiKey = '';
        let timeoutMs;
        if (useLocalVision) {
          try {
            const ready = await ensureLocalVision();
            baseUrl = ready.baseUrl;
            model = ready.model;
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            if (await respondMeshFallback(message)) return;
            res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: message }));
            return;
          }
          timeoutMs = 240_000;
        } else {
          let remoteConfig = payload.remote;
          if (remoteConfig !== undefined) {
            if (!remoteConfig || typeof remoteConfig !== 'object' || Array.isArray(remoteConfig)) {
              res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ error: 'remote 必须是对象' }));
              return;
            }
          } else {
            remoteConfig = {};
          }
          const baseUrlRaw = typeof remoteConfig.baseUrl === 'string' ? remoteConfig.baseUrl.trim() : '';
          const modelRaw = typeof remoteConfig.model === 'string' ? remoteConfig.model.trim() : '';
          const visionModelRaw = typeof payload.visionModel === 'string' ? payload.visionModel.trim() : '';
          const apiKeyRaw = typeof remoteConfig.apiKey === 'string' ? remoteConfig.apiKey.trim() : '';
          const timeoutRaw = remoteConfig.timeoutMs === undefined ? undefined : Number(remoteConfig.timeoutMs);
          baseUrl = (baseUrlRaw || remoteUrl || '').replace(/\/$/, '');
          model = visionModelRaw || modelRaw || process.env.NOVA_VISION_MODEL || remoteModel || '';
          apiKey = apiKeyRaw || remoteApiKey || '';
          timeoutMs = timeoutRaw === undefined ? 120_000 : timeoutRaw;
          if (!baseUrl || !model) {
            const missing = [!baseUrl ? 'Base URL' : null, !model ? '模型 ID' : null].filter(Boolean).join('、');
            const message = `图片反向推理需要远程视觉模型，还缺少 ${missing}。请在「模型」菜单填写（模型需支持图像输入），或在图片面板勾选「使用本地 MiniCPM-V 识图」；也可设置 NOVA_VISION_MODEL 与 NOVA_REMOTE_LLM_URL、NOVA_REMOTE_LLM_API_KEY`;
            if (await respondMeshFallback(message)) return;
            res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: message }));
            return;
          }
        }
        if (baseUrl.length > 2048 || model.length > 200 || apiKey.length > 4096) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '视觉模型地址、模型 ID 或 API Key 过长' }));
          return;
        }
        if (!Number.isFinite(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '视觉模型超时必须在 1000 到 600000 毫秒之间' }));
          return;
        }
        try {
          const parsed = new URL(baseUrl);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('protocol');
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '视觉模型 Base URL 必须是有效的 HTTP(S) 地址' }));
          return;
        }
        const started = Date.now();
        controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        const headers = { 'Content-Type': 'application/json' };
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
        const requestVision = async (system, userText, maxTokens) => {
          const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers,
            signal: controller.signal,
            body: JSON.stringify({
              model,
              messages: [
                { role: 'system', content: system },
                {
                  role: 'user',
                  content: [
                    { type: 'text', text: userText },
                    { type: 'image_url', image_url: { url: image } }
                  ]
                }
              ],
              temperature: 0.1,
              max_tokens: maxTokens
            })
          });
          const text = await response.text();
          return { response, text };
        };
        let directError = '';
        if (useLocalVision) {
          try {
            const detailed = await requestVision(
              VISION_DETAILED_PROMPT,
              '详细描述这张图片，用于 3D 场景生成。',
              400
            );
            if (detailed.response.ok) {
              const payload = JSON.parse(detailed.text);
              const description = extractMessageText(payload?.choices?.[0]?.message?.content)
                .replace(/\s+/g, ' ')
                .trim();
              if (description) {
                await ensureLocalTextModel();
                clearTimeout(timer);
                const qwenClient = new QwenSceneClient({ baseUrl: localText.baseUrl, model: localText.model });
                let qwenScene;
                let qwenElapsedMs;
                let qwenError;
                try {
                  const qwenResult = await qwenClient.generate(description);
                  qwenScene = qwenResult.scene;
                  qwenElapsedMs = qwenResult.elapsedMs;
                } catch (error) {
                  qwenError = error instanceof Error ? error.message : String(error);
                }
                if (!qwenScene) throw new Error(qwenError ?? '本地 Qwen 没有返回场景');
                applyDepthLayering(qwenScene);
                const plan = await generateScenePlan(
                  xiaomo,
                  { prompt: description },
                  {
                    modelPath: process.env.XIAOMO_MODEL,
                    qwenScene,
                    qwenElapsedMs,
                    qwenError,
                    modelProvider: 'local',
                    modelName: localText.model
                  }
                );
                plan.source = 'vision+qwen+operators';
                plan.diagnostics.modelName = `${model} + ${localText.model}`;
                res.writeHead(200, {
                  'Content-Type': 'application/json; charset=utf-8',
                  'Cache-Control': 'no-store'
                });
                await attachMesh(plan);
                res.end(JSON.stringify({ ...plan, model, visionDescription: description }));
                return;
              }
            }
          } catch (error) {
            directError = error instanceof Error ? error.message : String(error);
            console.warn('[Nova3D] 本地描述→Qwen 场景失败，改用视觉模型直出结构:', directError);
          }
        }
        let scene = null;
        try {
          const partsResult = await requestVision(
            VISION_PARTS_PROMPT,
            '识别这张图片的主要部件并输出 JSON，只输出 JSON。',
            1200
          );
          if (partsResult.response.ok) {
            const payload = JSON.parse(partsResult.text);
            const partsContent = extractMessageText(payload?.choices?.[0]?.message?.content);
            scene = buildSceneFromParts(parseLooseJson(partsContent));
            if (!scene) {
              directError = `视觉模型没有返回可用的部件框：${partsContent.replace(/\s+/g, ' ').slice(0, 120)}`;
              console.warn('[Nova3D] 部件框解析失败:', partsContent.slice(0, 600));
            }
          } else {
            directError = `视觉模型返回 HTTP ${partsResult.response.status}：${partsResult.text.slice(0, 300)}`;
          }
        } catch (error) {
          directError = error instanceof Error ? error.message : String(error);
        }
        if (!scene) {
          try {
            const direct = await requestVision(
              `${QWEN_SCENE_SYSTEM_PROMPT}\n\nThe user message contains a reference image. The camera looks at the scene from +Z, so parts facing the viewer (eyes, mouth, front panels, labels) must have z > 0. Keep x within [-4, 4], y within [0, 5], z within [-4, 4]. Reproduce the visible subject part by part with 6 to 12 objects: body, head, limbs, eyes, mouth, accessories, etc. Match its shapes, colors and proportions, and mirror the left/right and top/bottom layout of the image. Every color must be a 6-digit hex string such as #FF6600. geometry must be one of: box, sphere, icosphere, capsule, cylinder, cone, pyramid, wedge, torus, ribbon. Output only the JSON object.`,
              '参考这张图片构建一个相似的 3D 场景 JSON，只输出 JSON。',
              1400
            );
            if (direct.response.ok) {
              try {
                const payload = JSON.parse(direct.text);
                const content = extractMessageText(payload?.choices?.[0]?.message?.content);
                try {
                  scene = parseGeneratedScene(content);
                } catch (strictError) {
                  const loose = parseLooseJson(content);
                  scene = loose ? normalizeVisionScene(loose) : null;
                  if (!scene) directError = strictError instanceof Error ? strictError.message : String(strictError);
                }
              } catch (error) {
                directError = error instanceof Error ? error.message : String(error);
              }
            } else {
              directError = `视觉模型返回 HTTP ${direct.response.status}：${direct.text.slice(0, 300)}`;
            }
          } catch (error) {
            directError = error instanceof Error ? error.message : String(error);
          }
        }
        if (scene && scene.objects.length >= 3) {
          try {
            applyDepthLayering(scene);
            const plan = await generateScenePlan(
              xiaomo,
              { prompt: scene.title },
              { qwenScene: scene, modelProvider: 'local', modelName: model }
            );
            plan.source = 'vision+operators';
            plan.diagnostics.modelName = model;
            clearTimeout(timer);
            res.writeHead(200, {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store'
            });
            await attachMesh(plan);
            res.end(JSON.stringify({ ...plan, model, directError: directError || undefined }));
            return;
          } catch (error) {
            directError = error instanceof Error ? error.message : String(error);
          }
        } else if (!directError) {
          directError = '视觉模型没有返回可用的场景结构';
        }
        let response;
        let text;
        try {
          const fallback = await requestVision(
            VISION_SCENE_PROMPT,
            '请识别这张图片，用一句中文描述主体、关键部件、材质、颜色、风格和背景，供 3D 场景生成使用。',
            512
          );
          response = fallback.response;
          text = fallback.text;
        } finally {
          clearTimeout(timer);
        }
        if (!response.ok) {
          const message = `视觉模型返回 HTTP ${response.status}：${text.slice(0, 300)}`;
          if (await respondMeshFallback(message)) return;
          res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: message }));
          return;
        }
        let completion;
        try {
          completion = JSON.parse(text);
        } catch {
          if (await respondMeshFallback('视觉模型返回了无效 JSON')) return;
          res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '视觉模型返回了无效 JSON' }));
          return;
        }
        const description = extractMessageText(completion?.choices?.[0]?.message?.content)
          .replace(/\s+/g, ' ')
          .trim();
        if (!description) {
          if (await respondMeshFallback('视觉模型没有返回图片描述')) return;
          res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '视觉模型没有返回图片描述' }));
          return;
        }
        if (withMesh) {
          try {
            const scenePrompt = description.slice(0, 600);
            const plan = await generateScenePlan(
              xiaomo,
              { prompt: scenePrompt },
              { templateScene: createTemplateScene(scenePrompt) ?? createTemplateScene('机器人') }
            );
            plan.source = 'vision+operators';
            plan.diagnostics.modelName = model;
            await attachMesh(plan);
            res.writeHead(200, {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store'
            });
            res.end(JSON.stringify({ ...plan, model, visionDescription: description, directError: directError || undefined }));
            return;
          } catch (error) {
            console.warn('[Nova3D] 描述转算子场景失败，改回提示词回退:', error instanceof Error ? error.message : String(error));
          }
        }
        const promptPayload = {
          prompt: description.slice(0, 600),
          model,
          elapsedMs: Date.now() - started,
          directError: directError || undefined
        };
        if (meshPromise) {
          const meshResult = await meshPromise;
          if (meshResult.value) promptPayload.mesh = meshResult.value;
          else promptPayload.meshError = meshResult.error;
        }
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        res.end(JSON.stringify(promptPayload));
      } catch (error) {
        if (controller?.signal.aborted) {
          if (await respondMeshFallback('视觉模型识别超时，已改用 TripoSR 网格重建')) return;
          res.writeHead(504, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '视觉模型识别超时，请检查网络或调大超时时间' }));
          return;
        }
        const message = error instanceof Error ? error.message : String(error);
        console.error('[Nova3D] 图片反向推理失败:', message);
        if (await respondMeshFallback(message)) return;
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/vision/regions') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (Buffer.byteLength(body, 'utf8') > 16 * 1024 * 1024) {
            res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '图片请求体超过 16 MB' }));
            return;
          }
        }
        const payload = JSON.parse(body || '{}');
        const image = payload && typeof payload.image === 'string' ? payload.image.trim() : '';
        if (!image || !/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=\s]+$/i.test(image)) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'image 必须是 PNG、JPEG 或 WebP 的 base64 Data URL' }));
          return;
        }
        const width = Number.isFinite(payload.width) && payload.width > 0 ? Math.round(payload.width) : 512;
        const height = Number.isFinite(payload.height) && payload.height > 0 ? Math.round(payload.height) : 512;
        const fallback = (reason) => ({
          width,
          height,
          source: 'heuristic-fallback',
          reason,
          regions: [
            { part: 'person', box: [0.18, 0.06, 0.82, 0.98] },
            { part: 'hair', box: [0.32, 0.08, 0.68, 0.30] },
            { part: 'brow_left', box: [0.36, 0.34, 0.47, 0.39] },
            { part: 'brow_right', box: [0.53, 0.34, 0.64, 0.39] },
            { part: 'eye_left', box: [0.37, 0.40, 0.47, 0.45] },
            { part: 'eye_right', box: [0.53, 0.40, 0.63, 0.45] },
            { part: 'nose', box: [0.47, 0.46, 0.53, 0.58] },
            { part: 'mouth', box: [0.43, 0.62, 0.57, 0.70] },
            { part: 'ear_left', box: [0.29, 0.42, 0.34, 0.54] },
            { part: 'ear_right', box: [0.66, 0.42, 0.71, 0.54] }
          ]
        });
        let visionReady = false;
        try {
          const ready = await ensureLocalVision();
          visionReady = !!ready?.baseUrl;
        } catch (error) {
          console.warn('[Nova3D] 视觉区域：本地视觉不可用，使用启发式框:', error instanceof Error ? error.message : String(error));
        }
        if (visionReady) {
          try {
            const system = `You detect normalized bounding boxes for an image-to-animation system.
Return ONLY one JSON object, no markdown, with this exact shape:
{"regions":[{"part":"person","box":[x0,y0,x1,y1]},{"part":"hair","box":[...]},...]}
Coordinates are 0..1 with top-left origin. Include "person" for the main human body, and include as many of these face parts as are visible: hair, brow_left, brow_right, eye_left, eye_right, nose, mouth, ear_left, ear_right. Keep each box tight around the part.`;
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 180000);
            try {
              const response = await fetch(`${localVision.baseUrl.replace(/\/$/, '')}/chat/completions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                  model: localVision.model,
                  messages: [
                    { role: 'system', content: system },
                    { role: 'user', content: [
                      { type: 'text', text: '输出这张图的部位检测框 JSON，只输出 JSON。' },
                      { type: 'image_url', image_url: { url: image } }
                    ] }
                  ],
                  temperature: 0.05,
                  max_tokens: 900
                })
              });
              const text = await response.text();
              if (response.ok) {
                const parsed = JSON.parse(text);
                const content = extractMessageText(parsed?.choices?.[0]?.message?.content);
                const obj = parseLooseJson(content);
                const regions = [];
                if (obj && Array.isArray(obj.regions)) {
                  const validParts = new Set(['person', 'figure', 'body', 'hair', 'brow_left', 'brow_right',
                    'eye_left', 'eye_right', 'nose', 'mouth', 'ear_left', 'ear_right']);
                  for (const r of obj.regions) {
                    if (!r || !validParts.has(r.part) || !Array.isArray(r.box) || r.box.length !== 4) continue;
                    const box = r.box.map((v) => {
                      const n = Number(v);
                      return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
                    });
                    regions.push({ part: r.part, box });
                  }
                }
                if (regions.length > 0) {
                  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
                  res.end(JSON.stringify({ width, height, source: 'local-vlm', model: localVision.model, regions }));
                  return;
                }
                console.warn('[Nova3D] 视觉区域：模型未返回有效框，回退启发式');
              } else {
                console.warn('[Nova3D] 视觉区域：模型 HTTP', response.status, text.slice(0, 200));
              }
            } finally {
              clearTimeout(timer);
            }
          } catch (error) {
            console.warn('[Nova3D] 视觉区域检测失败，回退启发式:', error instanceof Error ? error.message : String(error));
          }
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(fallback(visionReady ? '模型未返回可用框' : '本地视觉未就绪')));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error('[Nova3D] 视觉区域端点失败:', message);
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }
    if (url.pathname === '/api/gallery') {
      const galleryRoot = resolve(generatedDir);
      if (req.method === 'GET') {
        try {
          const entries = await readdir(generatedDir, { withFileTypes: true });
          const items = [];
          for (const entry of entries) {
            if (!entry.isFile()) continue;
            const info = await stat(join(generatedDir, entry.name));
            items.push({
              name: entry.name,
              url: `/generated/${encodeURIComponent(entry.name)}`,
              kind: galleryKind(entry.name),
              bytes: info.size,
              mtimeMs: info.mtimeMs
            });
          }
          items.sort((a, b) => b.mtimeMs - a.mtimeMs);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ items }));
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: message }));
        }
        return;
      }
      if (req.method === 'DELETE') {
        const name = url.searchParams.get('name') ?? '';
        if (!name || name !== basename(name) || name.startsWith('.')) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: '文件名不合法' }));
          return;
        }
        const target = resolve(galleryRoot, name);
        if (target !== galleryRoot && !target.startsWith(galleryRoot + sep)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        try {
          await unlink(target);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: true, name }));
        } catch (error) {
          const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
          if (code === 'ENOENT') {
            res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: '文件不存在' }));
          } else {
            const message = error instanceof Error ? error.message : String(error);
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: message }));
          }
        }
        return;
      }
      res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Method Not Allowed' }));
      return;
    }
    if (url.pathname === '/api/xiaomo/status') {
      const registered = xiaomoModule.tensorOperatorRegistry
        ? xiaomoModule.tensorOperatorRegistry.operators
        : XIAOMO_DEMOS.map((d) => d.op);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({
        ...xiaomoEngineInfo,
        operators: registered,
        demos: XIAOMO_DEMOS.map(({ op, name, group }) => ({ op, name, group }))
      }));
      return;
    }
    async function readXiaomoPayload() {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body, 'utf8') > 1024 * 1024) {
          const error = new Error('请求体超过 1 MB');
          error.statusCode = 413;
          throw error;
        }
      }
      return JSON.parse(body || '{}');
    }
    if (url.pathname === '/api/xiaomo/stream') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      let requestedOp = '';
      let closed = false;
      let send = () => {};
      try {
        const payload = await readXiaomoPayload();
        requestedOp = typeof payload.op === 'string' ? payload.op : '';
        const { demo, request } = resolveXiaomoRequest(payload);
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no'
        });
        res.flushHeaders?.();
        res.on('close', () => { closed = true; });
        send = (event, value) => {
          if (closed || res.destroyed || res.writableEnded) return;
          const payload = value && typeof value === 'object' && !Array.isArray(value)
            ? { type: event, ...value }
            : { type: event, value };
          res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
        };
        const log = (text, level = 'info') => send('log', { text, level });
        const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        log(`VM 启动 · ${demo.name} (${demo.op})`, 'meta');
        const canTrace = typeof xiaomo.tensorWithTrace === 'function';
        log(canTrace ? 'trace 已开启：逐条记录 .mo 语句执行' : '当前引擎无 trace 入口，回退算子输出日志', 'meta');
        const result = canTrace
          ? await xiaomo.tensorWithTrace(request)
          : await xiaomo.tensor(request);
        const traceLines = Array.isArray(result.trace) ? result.trace : [];
        if (canTrace && traceLines.length === 0) {
          log('本次执行未产生指令轨迹', 'warn');
        }
        const stepDelay = traceLines.length > 60 ? 12 : traceLines.length > 20 ? 45 : 80;
        for (const raw of traceLines) {
          const parsed = parseXiaomoTraceLine(raw);
          send('trace', parsed || { seq: 0, line: 0, node: 'TRACE', text: String(raw) });
          await pause(stepDelay);
        }
        for (const line of String(result.stdout || '').split(/\r?\n/)) {
          const text = line.trim();
          if (!text || /^\d{4}\|/.test(text)) continue;
          log('OUT  ' + text, 'out');
          await pause(30);
        }
        if (String(result.stderr || '').trim()) {
          log('ERR  ' + String(result.stderr).trim(), 'err');
        }
        send('done', {
          ok: true,
          op: demo.op,
          name: demo.name,
          group: demo.group,
          data: result.data,
          stdout: String(result.stdout || ''),
          stderr: String(result.stderr || ''),
          traceCount: traceLines.length,
          elapsedMs: result.elapsedMs,
          engine: xiaomoEngineInfo.engine,
          runtime: xiaomoEngineInfo.runtime
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const statusCode = error && error.statusCode ? error.statusCode : 200;
        if (!res.headersSent) {
          res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, op: requestedOp, error: message }));
        } else {
          send('done', { ok: false, op: requestedOp, error: message });
        }
      } finally {
        if (!res.writableEnded) res.end();
      }
      return;
    }
    if (url.pathname === '/api/xiaomo/run') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      let requestedOp = '';
      try {
        const payload = await readXiaomoPayload();
        requestedOp = typeof payload.op === 'string' ? payload.op : '';
        const { demo, request } = resolveXiaomoRequest(payload);
        const result = typeof xiaomo.tensorWithTrace === 'function'
          ? await xiaomo.tensorWithTrace(request)
          : await xiaomo.tensor(request);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          ok: true,
          op: demo.op,
          name: demo.name,
          group: demo.group,
          data: result.data,
          stdout: String(result.stdout || ''),
          stderr: String(result.stderr || ''),
          trace: Array.isArray(result.trace) ? result.trace : [],
          elapsedMs: result.elapsedMs,
          engine: xiaomoEngineInfo.engine,
          runtime: xiaomoEngineInfo.runtime
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const statusCode = error && error.statusCode ? error.statusCode : 200;
        res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, op: requestedOp, error: message }));
      }
      return;
    }
    if (url.pathname === '/api/xiaomo/scene-stream') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      let closed = false;
      let send = () => {};
      try {
        const payload = await readXiaomoPayload();
        const prompt = typeof payload.prompt === 'string' && payload.prompt.trim()
          ? payload.prompt.trim().slice(0, 2047)
          : '森林小屋';
        const seed = Number.isFinite(payload.seed) ? Math.trunc(payload.seed) : undefined;
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no'
        });
        res.flushHeaders?.();
        res.on('close', () => { closed = true; });
        send = (event, value) => {
          if (closed || res.destroyed || res.writableEnded) return;
          const body = value && typeof value === 'object' && !Array.isArray(value)
            ? { type: event, ...value }
            : { type: event, value };
          res.write(`event: ${event}\ndata: ${JSON.stringify(body)}\n\n`);
        };
        const log = (text, level = 'info') => send('log', { text, level });
        const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        log('VM 启动 · 当前场景生成计算过程', 'meta');
        log('提示词：' + prompt, 'meta');
        const canTrace = typeof xiaomo.tensorWithTrace === 'function';
        log(canTrace ? 'trace 已开启：逐步记录算子 .mo 指令' : '当前引擎无 trace 入口，仅推送张量', 'meta');
        let stepShift = 0;
        const plan = await generateScenePlan(
          xiaomo,
          { prompt, ...(seed === undefined ? {} : { seed }) },
          {
            collectSteps: true,
            onStep: async (step) => {
              log('步骤 ' + (step.index + 1) + ' · ' + step.name + ' (' + step.op + ')', 'meta');
              send('step', {
                index: step.index, phase: step.phase, op: step.op, name: step.name,
                data: step.data, elapsedMs: step.elapsedMs,
                traceCount: step.trace ? step.trace.length : 0
              });
              if (step.trace && step.trace.length) {
                const delay = step.trace.length > 40 ? 8 : step.trace.length > 12 ? 25 : 55;
                stepShift += step.trace.length;
                for (const raw of step.trace) {
                  send('trace', parseXiaomoTraceLine(raw) || { seq: 0, line: 0, node: 'TRACE', text: String(raw) });
                  await pause(delay);
                }
              }
              await pause(120);
            }
          }
        );
        log('✓ 场景潜向量与参数映射完成', 'ok');
        send('done', {
          ok: true,
          prompt: plan.prompt,
          seed: plan.seed,
          source: plan.source,
          latent: plan.latent,
          params: plan.params,
          stepCount: plan.steps ? plan.steps.length : 0,
          traceCount: stepShift,
          latencyMs: plan.latencyMs,
          engine: xiaomoEngineInfo.engine,
          runtime: xiaomoEngineInfo.runtime
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!res.headersSent) {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, error: message }));
        } else {
          send('done', { ok: false, error: message });
        }
      } finally {
        if (!res.writableEnded) res.end();
      }
      return;
    }
    if (url.pathname === '/api/xiaomo/scene-run') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        const payload = await readXiaomoPayload();
        const prompt = typeof payload.prompt === 'string' && payload.prompt.trim()
          ? payload.prompt.trim().slice(0, 2047)
          : '森林小屋';
        const seed = Number.isFinite(payload.seed) ? Math.trunc(payload.seed) : undefined;
        const plan = await generateScenePlan(
          xiaomo,
          { prompt, ...(seed === undefined ? {} : { seed }) },
          { collectSteps: true }
        );
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          ok: true,
          prompt: plan.prompt,
          seed: plan.seed,
          source: plan.source,
          latent: plan.latent,
          params: plan.params,
          steps: plan.steps || [],
          latencyMs: plan.latencyMs,
          engine: xiaomoEngineInfo.engine,
          runtime: xiaomoEngineInfo.runtime
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: message }));
      }
      return;
    }
    function resolveRenderConfig(payload) {
      const clampInt = (value, fallback, min, max) => {
        const n = Number(value);
        return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.trunc(n))) : fallback;
      };
      const clampNum = (value, fallback, min, max) => {
        const n = Number(value);
        return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
      };
      const vec = (value, fallback) => Array.isArray(value) && value.length >= 3
        ? [clampNum(value[0], fallback[0], -20, 20), clampNum(value[1], fallback[1], -20, 20), clampNum(value[2], fallback[2], -20, 20)]
        : fallback.slice();
      const width = clampInt(payload.width, 96, 16, 256);
      const height = clampInt(payload.height, 64, 12, 256);
      return {
        width, height,
        rowStart: 0,
        rowCount: clampInt(payload.rowCount, 4, 1, height),
        sphere: vec(payload.sphere, [0, 0, 0]),
        sphereRadius: clampNum(payload.sphereRadius, 1, 0.1, 5),
        camera: vec(payload.camera, [0, 0, 3]),
        light: vec(payload.light, [1, 1, 1]),
        ambient: clampNum(payload.ambient, 0.15, 0, 1),
        diffuse: clampNum(payload.diffuse, 0.85, 0, 2)
      };
    }
    if (url.pathname === '/api/xiaomo/render-stream') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      let closed = false;
      let send = () => {};
      try {
        const payload = await readXiaomoPayload();
        const config = resolveRenderConfig(payload);
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no'
        });
        res.flushHeaders?.();
        res.on('close', () => { closed = true; });
        send = (event, value) => {
          if (closed || res.destroyed || res.writableEnded) return;
          const body = value && typeof value === 'object' && !Array.isArray(value)
            ? { type: event, ...value }
            : { type: event, value };
          res.write(`event: ${event}\ndata: ${JSON.stringify(body)}\n\n`);
        };
        const log = (text, level = 'info') => send('log', { text, level });
        if (typeof xiaomo.renderRows !== 'function') {
          throw new Error('当前 xiaomo.node 未编译 renderRows 入口，请重新运行: node native/xiaomo-addon/build.mjs');
        }
        log('VM 渲染启动 · raytrace ' + config.width + '×' + config.height, 'meta');
        send('begin', { width: config.width, height: config.height, rowCount: config.rowCount });
        const started = Date.now();
        let totalSteps = 0, totalHits = 0, rowCursor = 0;
        while (rowCursor < config.height) {
          const rows = Math.min(config.rowCount, config.height - rowCursor);
          const result = xiaomo.renderRows({ ...config, rowStart: rowCursor, rowCount: rows });
          if (result.exitCode !== 0) throw new Error(result.stderr || 'renderRows 执行失败');
          totalSteps += result.steps || 0;
          totalHits += result.hits || 0;
          send('rows', {
            rowStart: rowCursor,
            rowCount: rows,
            rows: result.rows,
            steps: result.steps,
            hits: result.hits,
            progress: +((rowCursor + rows) / config.height).toFixed(4),
            elapsedMs: Date.now() - started
          });
          rowCursor += rows;
          await new Promise((resolve) => setTimeout(resolve, 45));
        }
        log('✓ VM 渲染完成：' + totalHits + ' 命中像素 · ' + totalSteps + ' 射线步', 'ok');
        send('done', {
          ok: true,
          width: config.width, height: config.height,
          steps: totalSteps, hits: totalHits,
          elapsedMs: Date.now() - started,
          engine: xiaomoEngineInfo.engine,
          runtime: xiaomoEngineInfo.runtime
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!res.headersSent) {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, error: message }));
        } else {
          send('done', { ok: false, error: message });
        }
      } finally {
        if (!res.writableEnded) res.end();
      }
      return;
    }
    if (url.pathname === '/api/xiaomo/render-run') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        const payload = await readXiaomoPayload();
        const config = resolveRenderConfig(payload);
        if (typeof xiaomo.renderRows !== 'function') throw new Error('renderRows 入口不可用');
        const started = Date.now();
        const rows = [];
        let steps = 0, hits = 0;
        for (let start = 0; start < config.height; start += config.rowCount) {
          const count = Math.min(config.rowCount, config.height - start);
          const result = xiaomo.renderRows({ ...config, rowStart: start, rowCount: count });
          if (result.exitCode !== 0) throw new Error(result.stderr || 'renderRows 执行失败');
          rows.push(...result.rows);
          steps += result.steps || 0;
          hits += result.hits || 0;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          ok: true, width: config.width, height: config.height, rows,
          steps, hits, elapsedMs: Date.now() - started,
          engine: xiaomoEngineInfo.engine, runtime: xiaomoEngineInfo.runtime
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: message }));
      }
      return;
    }
    if (url.pathname === '/api/xiaomo/model-render-stream') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      let closed = false;
      let send = () => {};
      try {
        const payload = await readXiaomoPayload();
        const clampInt = (value, fallback, min, max) => {
          const n = Number(value);
          return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.trunc(n))) : fallback;
        };
        const width = clampInt(payload.width, 96, 16, 256);
        const height = clampInt(payload.height, 64, 12, 256);
        const rowCount = clampInt(payload.rowCount, 4, 1, height);
        const verts = Array.isArray(payload.verts) ? payload.verts.map((v) => Number(v) || 0) : [];
        const tris = Array.isArray(payload.triangles) ? payload.triangles.map((v) => Math.trunc(Number(v) || 0)) : [];
        if (verts.length < 6 || verts.length % 2 !== 0 || tris.length < 3 || tris.length % 3 !== 0) {
          throw new Error('当前模型没有可光栅化的几何（verts/triangles 无效）');
        }
        if (typeof xiaomo.rasterizeRows !== 'function') {
          throw new Error('当前 xiaomo.node 未编译 rasterizeRows 入口，请重新运行: node native/xiaomo-addon/build.mjs');
        }
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no'
        });
        res.flushHeaders?.();
        res.on('close', () => { closed = true; });
        send = (event, value) => {
          if (closed || res.destroyed || res.writableEnded) return;
          const body = value && typeof value === 'object' && !Array.isArray(value)
            ? { type: event, ...value }
            : { type: event, value };
          res.write(`event: ${event}\ndata: ${JSON.stringify(body)}\n\n`);
        };
        const log = (text, level = 'info') => send('log', { text, level });
        const modelName = String(payload.name || '当前模型').slice(0, 120);
        log('VM 光栅化当前模型 · ' + modelName + ' · ' + width + '×' + height +
          ' · ' + (tris.length / 3) + ' 三角形', 'meta');
        send('begin', {
          width, height, rowCount, name: modelName,
          vertices: verts.length / 2, triangles: tris.length / 3
        });
        const started = Date.now();
        let rowCursor = 0, totalTests = 0, totalCovered = 0;
        while (rowCursor < height) {
          const rows = Math.min(rowCount, height - rowCursor);
          const result = xiaomo.rasterizeRows({
            width, height, rowStart: rowCursor, rowCount: rows, verts, triangles: tris,
            mode: 'wireframe'
          });
          if (result.exitCode !== 0) throw new Error(result.stderr || 'rasterizeRows 执行失败');
          totalTests += result.tests || 0;
          totalCovered += result.covered || 0;
          send('rows', {
            rowStart: rowCursor,
            rowCount: rows,
            rows: result.rows,
            tests: result.tests,
            covered: result.covered,
            progress: +((rowCursor + rows) / height).toFixed(4),
            elapsedMs: Date.now() - started
          });
          rowCursor += rows;
          await new Promise((resolve) => setTimeout(resolve, 45));
        }
        log('✓ VM 模型渲染完成：' + totalCovered + ' 覆盖像素 · ' + totalTests + ' 边线', 'ok');
        send('done', {
          ok: true, width, height, name: modelName,
          vertices: verts.length / 2, triangles: tris.length / 3,
          tests: totalTests, covered: totalCovered,
          elapsedMs: Date.now() - started,
          engine: xiaomoEngineInfo.engine, runtime: xiaomoEngineInfo.runtime
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!res.headersSent) {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, error: message }));
        } else {
          send('done', { ok: false, error: message });
        }
      } finally {
        if (!res.writableEnded) res.end();
      }
      return;
    }
    if (url.pathname === '/api/xiaomo/model-render-run') {
      if (req.method !== 'POST') {
        res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        return;
      }
      try {
        const payload = await readXiaomoPayload();
        const clampInt = (value, fallback, min, max) => {
          const n = Number(value);
          return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.trunc(n))) : fallback;
        };
        const width = clampInt(payload.width, 96, 16, 256);
        const height = clampInt(payload.height, 64, 12, 256);
        const rowCount = clampInt(payload.rowCount, 4, 1, height);
        const verts = Array.isArray(payload.verts) ? payload.verts.map((v) => Number(v) || 0) : [];
        const tris = Array.isArray(payload.triangles) ? payload.triangles.map((v) => Math.trunc(Number(v) || 0)) : [];
        if (verts.length < 6 || tris.length < 3) throw new Error('几何数据无效');
        if (typeof xiaomo.rasterizeRows !== 'function') throw new Error('rasterizeRows 入口不可用');
        const started = Date.now();
        const rows = [];
        let tests = 0, covered = 0;
        for (let start = 0; start < height; start += rowCount) {
          const count = Math.min(rowCount, height - start);
          const result = xiaomo.rasterizeRows({ width, height, rowStart: start, rowCount: count, verts, triangles: tris, mode: 'wireframe' });
          if (result.exitCode !== 0) throw new Error(result.stderr || 'rasterizeRows 执行失败');
          rows.push(...result.rows);
          tests += result.tests || 0;
          covered += result.covered || 0;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          ok: true, width, height, rows, tests, covered,
          elapsedMs: Date.now() - started,
          engine: xiaomoEngineInfo.engine, runtime: xiaomoEngineInfo.runtime
        }));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: message }));
      }
      return;
    }
    let pathname = url.pathname === '/' ? '/index.html' : url.pathname;
    let decodedPathname;
    try {
      decodedPathname = decodeURIComponent(pathname);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }
    const publicRoot = resolve(staticDir);
    const isGenerated = decodedPathname.startsWith('/generated/');
    const servingRoot = isGenerated ? resolve(generatedDir) : publicRoot;
    const relativePath = isGenerated
      ? decodedPathname.slice('/generated/'.length)
      : decodedPathname.replace(/^\/+/, '');
    const filePath = resolve(servingRoot, relativePath);
    if (filePath !== servingRoot && !filePath.startsWith(servingRoot + sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    try {
      const info = await stat(filePath);
      if (info.isDirectory()) throw new Error('is dir');
      const data = await readFile(filePath);
      const mime = MIME[extname(filePath)] ?? 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
    }
  });
  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(port, host, resolveListen);
  });
  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;
  const url = `http://${host}:${actualPort}`;
  console.log(`\n[Nova3D] 场景服务已启动`);
  console.log(`  本地访问: ${url}`);
  console.log(`  本地模型: ${process.env.NOVA_QWEN_MODEL ?? 'qwen3.5-4b'}`);
  console.log(`  远程模型: ${remoteQwen ? `${remoteModel} (${remoteUrl})` : '未配置'}`);
  console.log(`  本地视觉: ${existsSync(localVision.modelPath) ? `${localVision.model} (${localVision.baseUrl})` : `${localVision.modelPath} 未找到`}`);
  console.log(`  3D 概念图: ${conceptDefaults.baseUrl} · ${conceptDefaults.loraName}\n`);
  return {
    url,
    server,
    notifyReload() {
      for (const client of clients) client.write('data: reload\n\n');
    },
    close() {
      for (const client of clients) client.end();
      stopLocalVision();
      stopLocalTextModel();
      server.closeAllConnections();
      return new Promise((resolveClose, rejectClose) => {
        server.close((error) => error ? rejectClose(error) : resolveClose());
      });
    }
  };
}