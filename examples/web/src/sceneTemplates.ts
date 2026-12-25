import {
  validateGeneratedScene,
  type GeneratedScene,
  type GeneratedSceneObject,
  type SceneCameraMotion,
  type SceneAnimation,
  type SceneGeometry,
  type SceneVec3
} from '@nova3d/xiaomo/data';
export const TEMPLATE_TOTAL = 1000;
export type TemplateFamily =
  | 'garden' | 'street' | 'forest' | 'castle' | 'snow' | 'robot'
  | 'car' | 'rocket' | 'spaceship' | 'windmill' | 'cabin' | 'camera'
  | 'cat' | 'interior' | 'tank' | 'knife' | 'badge' | 'tree';
interface Palette {
  primary: string;
  secondary: string;
  accent: string;
  dark: string;
  glow: string;
}
interface FamilySpec {
  name: string;
  background: string;
  accent: string;
  build: (palette: Palette, rng: () => number) => GeneratedSceneObject[];
}
export interface SceneTemplateMeta {
  id: string;
  index: number;
  name: string;
  family: TemplateFamily;
  familyName: string;
  seed: number;
  tags: string;
}
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(1, Math.max(0, s));
  const light = Math.min(1, Math.max(0, l));
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0; let g = 0; let b = 0;
  if (hue < 60) { r = c; g = x; }
  else if (hue < 120) { r = x; g = c; }
  else if (hue < 180) { g = c; b = x; }
  else if (hue < 240) { g = x; b = c; }
  else if (hue < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}
function makePalette(baseHue: number, accent: string, rng: () => number): Palette {
  const drift = (rng() - 0.5) * 46;
  const hue = baseHue + drift;
  return {
    primary: hslToHex(hue, 0.42 + rng() * 0.16, 0.48 + rng() * 0.1),
    secondary: hslToHex(hue + 28, 0.3 + rng() * 0.12, 0.62 + rng() * 0.08),
    accent: hslToHex(hue + 190, 0.72, 0.6),
    dark: hslToHex(hue - 16, 0.3, 0.13),
    glow: accent
  };
}
interface ObjectOptions {
  rotation?: SceneVec3;
  metallic?: number;
  roughness?: number;
  emissive?: string;
  animation?: SceneAnimation;
}
function obj(
  geometry: SceneGeometry,
  position: SceneVec3,
  scale: SceneVec3,
  color: string,
  options: ObjectOptions = {}
): GeneratedSceneObject {
  return {
    geometry,
    position,
    scale,
    rotation: options.rotation ?? [0, 0, 0],
    color,
    metallic: options.metallic ?? 0.05,
    roughness: options.roughness ?? 0.78,
    emissive: options.emissive ?? '#000000',
    animation: options.animation ?? 'static'
  };
}
const METAL = { metallic: 0.62, roughness: 0.32 };
const GLASS = { metallic: 0.35, roughness: 0.16 };
const SOFT = { roughness: 0.94 };
function vary(base: number, rng: () => number, amount = 0.3): number {
  return base * (1 + (rng() - 0.5) * 2 * amount);
}
function jitter(value: number, rng: () => number, amount = 0.16): number {
  return value + (rng() - 0.5) * 2 * amount;
}
function count(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}
const FAMILIES: Record<TemplateFamily, FamilySpec> = {
  garden: {
    name: '悬浮花园', background: '#101A26', accent: '#7FD1C1',
    build: (p, rng) => {
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, -0.3, 0], [vary(3.8, rng, 0.12), 0.5, vary(3.8, rng, 0.12)], p.dark, { roughness: 0.92 }),
        obj('box', [0, 0.02, 0], [3.5, 0.22, 3.5], p.secondary, SOFT),
        obj('cylinder', [0, 0.2, 0], [vary(1.0, rng, 0.2), 0.16, vary(1.0, rng, 0.2)], p.glow, { ...GLASS, emissive: p.glow })
      ];
      const trees = count(rng, 2, 5);
      for (let i = 0; i < trees; i += 1) {
        const angle = (i / trees) * Math.PI * 2 + jitter(0, rng, 0.3);
        const radius = vary(1.3, rng, 0.18);
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const trunk = vary(0.7, rng, 0.3);
        const crown = vary(0.6, rng, 0.28);
        objects.push(
          obj('cylinder', [x, 0.2 + trunk / 2, z], [0.2, trunk, 0.2], '#6B4F2A'),
          obj('icosphere', [x, 0.35 + trunk + crown / 2, z], [crown, crown * 0.95, crown], i % 2 ? p.primary : p.secondary, SOFT)
        );
      }
      if (rng() > 0.35) {
        objects.push(obj('torus', [0, vary(0.9, rng, 0.3), 0], [0.62, 0.62, 0.62], p.accent, { ...METAL, emissive: p.glow, animation: 'spin' }));
      }
      return objects;
    }
  },
  street: {
    name: '城市街景', background: '#A9BACB', accent: '#E8B33A',
    build: (p, rng) => {
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, 0.05, 0], [6.8, 0.1, 24], '#3B4048', { roughness: 0.95 }),
        obj('box', [-3.9, 0.12, 0], [1.2, 0.24, 24], '#B7BEC6'),
        obj('box', [3.9, 0.12, 0], [1.2, 0.24, 24], '#B7BEC6')
      ];
      const dashes = count(rng, 7, 12);
      for (let i = 0; i < dashes; i += 1) {
        objects.push(obj('box', [0, 0.11, -11 + (i / (dashes - 1)) * 22], [0.18, 0.02, vary(1.2, rng, 0.35)], p.glow));
      }
      const buildingsPerSide = count(rng, 2, 4);
      const floors = count(rng, 2, 4);
      for (const side of [-1, 1]) {
        for (let i = 0; i < buildingsPerSide; i += 1) {
          const z = -8 + (i / Math.max(1, buildingsPerSide - 1)) * 16 + jitter(0, rng, 0.5);
          const height = vary(3.2, rng, 0.4);
          const width = vary(3.2, rng, 0.15);
          const x = side * vary(5.7, rng, 0.08);
          objects.push(
            obj('box', [x, height / 2, z], [width, height, vary(4.2, rng, 0.15)], i % 2 ? p.dark : p.primary, { roughness: 0.86 }),
            obj('box', [x, height + 0.1, z], [width + 0.1, 0.2, 4.3], '#0C0F12')
          );
          for (let f = 0; f < floors; f += 1) {
            objects.push(obj('box', [x - side * (width / 2 + 0.06), height * (0.28 + f * 0.22), z], [0.1, 0.5, vary(0.7, rng, 0.25)], p.glow, { ...GLASS, emissive: p.glow }));
          }
        }
      }
      return objects;
    }
  },
  forest: {
    name: '低多边形森林', background: '#16281E', accent: '#8FD46A',
    build: (p, rng) => {
      const objects: GeneratedSceneObject[] = [];
      const trees = count(rng, 5, 9);
      for (let i = 0; i < trees; i += 1) {
        const x = jitter(0, rng, 3.5);
        const z = jitter(0, rng, 3.5);
        const scale = vary(1, rng, 0.35);
        const layers = count(rng, 1, 3);
        objects.push(obj('cylinder', [x, 0.6 * scale, z], [0.32 * scale, 1.2 * scale, 0.32 * scale], '#6B4F2A'));
        for (let l = 0; l < layers; l += 1) {
          const coneScale = scale * (1 - l * 0.2);
          objects.push(obj('cone', [x, (1.45 + l * 0.6) * scale, z], [1.3 * coneScale, 1.5 * coneScale, 1.3 * coneScale], (i + l) % 2 ? p.primary : p.secondary, SOFT));
        }
      }
      const rocks = count(rng, 1, 3);
      for (let i = 0; i < rocks; i += 1) {
        objects.push(obj('icosphere', [jitter(0, rng, 2), 0.28, jitter(0, rng, 2)], [vary(0.55, rng, 0.3), vary(0.42, rng, 0.3), vary(0.5, rng, 0.3)], p.dark, { roughness: 0.96 }));
      }
      return objects;
    }
  },
  castle: {
    name: '城堡要塞', background: '#2A3040', accent: '#67E8F9',
    build: (p, rng) => {
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, 0.2, 0], [4.8, 0.4, 4.0], p.dark),
        obj('box', [0, vary(1.4, rng, 0.2), 0], [vary(2.2, rng, 0.15), vary(2.4, rng, 0.2), 2.0], p.primary, { roughness: 0.82 }),
        obj('box', [0, 0.9, 1.04], [0.8, 1.4, 0.14], '#1F2937')
      ];
      const towers = count(rng, 2, 4);
      const positions: Array<[number, number]> = [[-2, -1.4], [2, -1.4], [-2, 1.4], [2, 1.4]];
      for (let i = 0; i < towers; i += 1) {
        const [px, pz] = positions[i];
        const height = vary(2.4, rng, 0.25);
        objects.push(
          obj('cylinder', [px, height / 2, pz], [0.9, height, 0.9], p.secondary),
          obj('cone', [px, height + 0.55, pz], [vary(1.15, rng, 0.15), 1.2, vary(1.15, rng, 0.15)], p.accent, METAL),
          obj('box', [px, height * 0.55, pz + 0.48], [0.24, 0.38, 0.08], p.glow, { emissive: p.glow })
        );
      }
      const flags = count(rng, 1, 2);
      for (let i = 0; i < flags; i += 1) {
        objects.push(obj('box', [i ? 0.6 : -0.6, 3.6 + i * 0.2, 0], [vary(0.7, rng, 0.2), 0.4, 0.06], p.accent, { emissive: p.glow }));
      }
      return objects;
    }
  },
  snow: {
    name: '雪原营地', background: '#C7D6E5', accent: '#FFD27A',
    build: (p, rng) => {
      const scale = vary(1, rng, 0.18);
      const objects: GeneratedSceneObject[] = [
        obj('sphere', [0, 0.85 * scale, 0], [1.7 * scale, 1.7 * scale, 1.7 * scale], '#F8FAFC', SOFT),
        obj('sphere', [jitter(0, rng, 0.1), 1.9 * scale, 0], [vary(1.25, rng, 0.12) * scale, 1.25 * scale, 1.25 * scale], '#F8FAFC', SOFT),
        obj('sphere', [jitter(0, rng, 0.1), 2.75 * scale, 0], [0.92 * scale, 0.92 * scale, 0.92 * scale], '#F8FAFC', SOFT),
        obj('cone', [0, 2.65 * scale, 0.72 * scale], [0.18, vary(0.55, rng, 0.25), 0.18], '#FB923C', { rotation: [90, 0, 0] }),
        obj('sphere', [-0.18 * scale, 2.9 * scale, 0.45 * scale], [0.12, 0.12, 0.12], '#111827'),
        obj('sphere', [0.18 * scale, 2.9 * scale, 0.45 * scale], [0.12, 0.12, 0.12], '#111827'),
        obj('torus', [0, 2.4 * scale, 0], [1.05 * scale, 1.05 * scale, 1.05 * scale], '#DC2626')
      ];
      const trees = count(rng, 1, 3);
      for (let i = 0; i < trees; i += 1) {
        const x = (i - 1) * vary(2.1, rng, 0.15);
        objects.push(obj('cone', [x, vary(1.1, rng, 0.25), -2.4], [vary(0.9, rng, 0.2), vary(1.9, rng, 0.2), vary(0.9, rng, 0.2)], p.primary, SOFT));
      }
      return objects;
    }
  },
  robot: {
    name: '机甲机器人', background: '#1A2230', accent: '#FBBF24',
    build: (p, rng) => {
      const bodyScale = vary(1, rng, 0.18);
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, 1.5 * bodyScale, 0], [vary(1.2, rng, 0.15), 1.3 * bodyScale, 0.8], p.primary, METAL),
        obj('box', [0, 2.6 * bodyScale, 0], [vary(0.9, rng, 0.18), 0.72, 0.72], p.secondary, METAL),
        obj('box', [-0.24, 2.65 * bodyScale, 0.38], [0.18, 0.12, 0.06], p.glow, { emissive: p.glow }),
        obj('box', [0.24, 2.65 * bodyScale, 0.38], [0.18, 0.12, 0.06], p.glow, { emissive: p.glow }),
        obj('box', [0, 1.5 * bodyScale, 0.42], [0.44, 0.44, 0.08], p.accent, { emissive: p.glow })
      ];
      for (const side of [-1, 1]) {
        const tilt = jitter(0, rng, 22);
        objects.push(
          obj('cylinder', [side * vary(0.86, rng, 0.1), 1.45 * bodyScale, 0], [0.28, vary(1.1, rng, 0.2), 0.28], p.secondary, { ...METAL, rotation: [0, 0, tilt * side] }),
          obj('cylinder', [side * 0.34, 0.44, 0], [0.34, vary(0.88, rng, 0.2), 0.34], p.secondary, METAL)
        );
      }
      if (rng() > 0.6) objects.push(obj('cone', [0, 3.15 * bodyScale, 0], [0.3, 0.6, 0.3], p.accent, METAL));
      return objects;
    }
  },
  car: {
    name: '概念跑车', background: '#20262E', accent: '#93C5FD',
    build: (p, rng) => {
      const length = vary(2.7, rng, 0.14);
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, 0.7, 0], [length, vary(0.62, rng, 0.15), vary(1.3, rng, 0.12)], p.primary, { metallic: 0.5, roughness: 0.28 }),
        obj('box', [jitter(0, rng, 0.12), 1.2, -0.05], [vary(1.4, rng, 0.15), 0.6, 1.1], p.secondary, GLASS),
        obj('box', [0, 1.24, 0.52], [1.1, 0.38, 0.06], p.glow, { ...GLASS, emissive: p.glow })
      ];
      for (const x of [-length / 2 + 0.37, length / 2 - 0.37]) {
        for (const z of [-0.7, 0.7]) {
          objects.push(obj('cylinder', [x, 0.4, z], [vary(0.46, rng, 0.12), 0.26, vary(0.46, rng, 0.12)], '#111827', { rotation: [0, 0, 90], roughness: 0.9 }));
        }
        objects.push(obj('box', [x * 0.9, 0.76, 0.66], [0.26, 0.18, 0.08], p.glow, { emissive: p.glow }));
      }
      if (rng() > 0.5) objects.push(obj('box', [0, vary(1.6, rng, 0.1), -0.05], [vary(1.5, rng, 0.2), 0.05, 1.1], p.accent, METAL));
      return objects;
    }
  },
  rocket: {
    name: '深空火箭', background: '#0C1424', accent: '#38BDF8',
    build: (p, rng) => {
      const bodyHeight = vary(2.6, rng, 0.18);
      const objects: GeneratedSceneObject[] = [
        obj('cylinder', [0, bodyHeight / 2 + 0.5, 0], [0.9, bodyHeight, 0.9], '#E5E7EB', METAL),
        obj('cone', [0, bodyHeight + 0.9, 0], [0.9, vary(1.2, rng, 0.2), 0.9], p.primary, METAL),
        obj('sphere', [0, vary(2.4, rng, 0.2), 0.44], [0.42, 0.42, 0.16], p.glow, { ...GLASS, emissive: p.glow }),
        obj('cone', [0, 0.05, 0], [0.62, vary(1.0, rng, 0.2), 0.62], p.accent, { rotation: [180, 0, 0], emissive: p.accent, animation: 'float' })
      ];
      const fins = count(rng, 2, 4);
      for (let i = 0; i < fins; i += 1) {
        const angle = (i / fins) * Math.PI * 2;
        objects.push(obj('box', [Math.cos(angle) * 0.58, 0.72, Math.sin(angle) * 0.58], [0.16, vary(1.1, rng, 0.2), 0.8], p.primary, { rotation: [0, (angle * 180) / Math.PI, 18] }));
      }
      return objects;
    }
  },
  spaceship: {
    name: '星际飞船', background: '#0A1020', accent: '#22D3EE',
    build: (p, rng) => {
      const length = vary(2.4, rng, 0.15);
      const objects: GeneratedSceneObject[] = [
        obj('sphere', [0, 1.6, 0], [vary(1.3, rng, 0.12), 0.95, length], p.primary, METAL),
        obj('sphere', [0, 1.9, 0.8], [0.75, 0.5, vary(0.85, rng, 0.2)], p.glow, { ...GLASS, emissive: p.glow }),
        obj('wedge', [-1.15, 1.4, -0.15], [vary(1.7, rng, 0.15), 0.34, 1.6], p.secondary, { ...METAL, rotation: [0, 0, -vary(12, rng, 0.4)] }),
        obj('wedge', [1.15, 1.4, -0.15], [vary(1.7, rng, 0.15), 0.34, 1.6], p.secondary, { ...METAL, rotation: [0, 0, vary(12, rng, 0.4)] })
      ];
      const engines = count(rng, 1, 3);
      for (let i = 0; i < engines; i += 1) {
        const x = engines === 1 ? 0 : (i - (engines - 1) / 2) * 0.6;
        objects.push(
          obj('cylinder', [x, 1.3, -1.4], [0.36, 0.7, 0.36], p.dark, { ...METAL, rotation: [90, 0, 0] }),
          obj('cone', [x, 1.3, -1.85], [0.26, vary(0.6, rng, 0.25), 0.26], p.glow, { rotation: [-90, 0, 0], emissive: p.glow, animation: 'float' })
        );
      }
      return objects;
    }
  },
  windmill: {
    name: '田园风车', background: '#DCE7E6', accent: '#7C3AED',
    build: (p, rng) => {
      const towerHeight = vary(3.0, rng, 0.18);
      const objects: GeneratedSceneObject[] = [
        obj('cylinder', [0, towerHeight / 2, 0], [vary(1.0, rng, 0.15), towerHeight, vary(1.0, rng, 0.15)], '#D6C7A1'),
        obj('cone', [0, towerHeight + 0.4, 0], [1.4, vary(1.1, rng, 0.2), 1.4], p.accent),
        obj('box', [0, 0.8, 0.6], [0.45, 0.9, 0.12], '#6B4F2A')
      ];
      const blades = count(rng, 2, 4);
      for (let i = 0; i < blades; i += 1) {
        objects.push(obj('box', [0, towerHeight, 0.82], [vary(0.2, rng, 0.3), vary(2.5, rng, 0.15), 0.14], '#8B5E34', { rotation: [0, 0, (360 / blades) * i] }));
      }
      objects.push(obj('sphere', [0, towerHeight - 0.4, 0.7], [0.3, 0.3, 0.24], p.glow, { emissive: p.glow, animation: 'spin' }));
      return objects;
    }
  },
  cabin: {
    name: '林间木屋', background: '#B9C7B2', accent: '#FFD27A',
    build: (p, rng) => {
      const width = vary(2.6, rng, 0.15);
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, 0.15, 0], [3.1, 0.3, 2.8], '#6B7280'),
        obj('box', [0, 1.0, 0], [width, 1.6, 2.2], '#A86B3D'),
        obj('wedge', [0, 2.0, 0], [vary(3.3, rng, 0.12), vary(1.1, rng, 0.2), 2.8], '#5B3427'),
        obj('box', [0, 0.74, 1.16], [0.62, 1.18, 0.12], '#4A2C1A')
      ];
      for (const x of [-0.82, 0.82]) {
        objects.push(obj('box', [x, 1.2, 1.16], [vary(0.5, rng, 0.2), 0.5, 0.12], p.glow, { emissive: p.glow, roughness: 0.35 }));
      }
      const trees = count(rng, 1, 3);
      for (let i = 0; i < trees; i += 1) {
        const x = jitter((i - 1) * 2.4, rng, 0.2);
        objects.push(
          obj('cylinder', [x, 0.5, -0.4], [0.24, vary(1.0, rng, 0.25), 0.24], '#6B4F2A'),
          obj('cone', [x, vary(1.25, rng, 0.2), -0.4], [vary(0.9, rng, 0.2), vary(1.2, rng, 0.2), vary(0.9, rng, 0.2)], p.primary, SOFT)
        );
      }
      return objects;
    }
  },
  camera: {
    name: '复古相机', background: '#C9CDD2', accent: '#C73E35',
    build: (p, rng) => {
      const lensLength = vary(0.8, rng, 0.25);
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, 1.15, 0], [vary(2.7, rng, 0.12), 1.6, 1.0], p.primary, METAL),
        obj('box', [0, 2.02, 0], [2.85, 0.16, 1.05], p.secondary, METAL),
        obj('cylinder', [0, 1.15, 0.72], [1.45, 0.18, 1.45], '#363B40', METAL),
        obj('cylinder', [0, 1.15, 0.72 + lensLength / 2], [vary(1.2, rng, 0.15), lensLength, vary(1.2, rng, 0.15)], '#171B20', METAL),
        obj('torus', [0, 1.15, 0.72 + lensLength], [1.2, 1.2, 1.2], p.secondary, METAL),
        obj('cylinder', [0, 1.15, 0.75 + lensLength], [0.82, 0.06, 0.82], p.glow, { ...GLASS, emissive: p.glow })
      ];
      if (rng() > 0.5) objects.push(obj('sphere', [vary(1.05, rng, 0.15), 1.7, 0.55], [0.12, 0.12, 0.08], p.accent, METAL));
      objects.push(obj('box', [-1.0, 1.9, 0.6], [0.3, 0.24, 0.05], '#22384A', GLASS));
      return objects;
    }
  },
  cat: {
    name: '橘猫与房间', background: '#2A1D15', accent: '#F0A05A',
    build: (p, rng) => {
      const catScale = vary(1, rng, 0.18);
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, -0.08, 0], [8, 0.16, 6], '#B98E5E', SOFT),
        obj('box', [0, 2.0, -2.7], [8, 4.0, 0.2], '#E9D6B8', SOFT),
        obj('cylinder', [0, 0.05, 0.5], [2.6, 0.1, 2.0], '#EFDCC0', SOFT),
        obj('icosphere', [0, 1.0 * catScale, -0.08], [1.1 * catScale, 0.92 * catScale, 0.95 * catScale], '#E07A2F', SOFT),
        obj('icosphere', [jitter(0, rng, 0.12), 1.9 * catScale, 0.12], [0.9 * catScale, 0.82 * catScale, 0.82 * catScale], '#E07A2F', SOFT),
        obj('icosphere', [-0.34, 2.0 * catScale, 0.78], [0.17, 0.19, 0.12], '#332217', { roughness: 0.3 }),
        obj('icosphere', [0.34, 2.0 * catScale, 0.78], [0.17, 0.19, 0.12], '#332217', { roughness: 0.3 }),
        obj('icosphere', [0, 1.75 * catScale, 0.9], [0.11, 0.08, 0.07], '#E58F80', SOFT)
      ];
      for (const x of [-0.5, 0.5]) {
        objects.push(
          obj('cone', [x * 1.1, 2.6 * catScale, 0.02], [0.3, vary(0.46, rng, 0.25), 0.28], '#E07A2F', SOFT),
          obj('cylinder', [x, 0.32, 0.5], [0.24, vary(0.64, rng, 0.2), 0.24], '#E07A2F', SOFT)
        );
      }
      if (rng() > 0.5) objects.push(obj('torus', [vary(0.85, rng, 0.2), 0.3, -0.1], [0.6, 0.45, 0.3], p.accent, { rotation: [90, 0, 0], ...SOFT }));
      return objects;
    }
  },
  interior: {
    name: '极简客厅', background: '#E9EFF1', accent: '#FFD9A0',
    build: (p, rng) => {
      const sofaWidth = vary(1.6, rng, 0.18);
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, -0.08, 0], [10, 0.16, 8], '#C9AC83'),
        obj('box', [0, 1.6, -4], [10, 3.2, 0.12], '#F1EDE6', SOFT),
        obj('box', [-5, 1.6, 0], [0.12, 3.2, 8], '#F1EDE6', SOFT),
        obj('box', [0, 0.03, 0.8], [vary(6.4, rng, 0.12), 0.06, 4.6], '#D8CDBD', SOFT),
        obj('cylinder', [-1.4, 0.4, 1.3], [sofaWidth, 0.5, 1.3], p.primary, SOFT),
        obj('cylinder', [1.9, 0.4, 0.7], [0.9, 0.4, 0.8], p.secondary, SOFT),
        obj('cylinder', [0.3, 0.5, 0.6], [1.3, 0.12, 1.3], '#E8DDCB', { roughness: 0.35 }),
        obj('box', [-2, 2.5, -3.93], [2.4, 1.8, 0.08], p.glow, { ...GLASS, emissive: p.glow })
      ];
      const plants = count(rng, 1, 3);
      for (let i = 0; i < plants; i += 1) {
        const x = i === 0 ? -4.0 : i === 1 ? 3.6 : jitter(0, rng, 3);
        objects.push(
          obj('cylinder', [x, 0.3, -3], [0.5, vary(0.6, rng, 0.25), 0.5], '#8A6A4F'),
          obj('icosphere', [x, vary(1.0, rng, 0.2), -3], [vary(0.8, rng, 0.2), 0.85, vary(0.8, rng, 0.2)], '#3F5C3C', SOFT)
        );
      }
      return objects;
    }
  },
  tank: {
    name: '主战坦克', background: '#2A3038', accent: '#FFE7B0',
    build: (p, rng) => {
      const hull = '#141A10';
      const barrelAngle = jitter(22, rng, 14);
      const hullWidth = vary(2.5, rng, 0.16);
      const hullLength = vary(4.0, rng, 0.12);
      const turretYaw = jitter(0, rng, 18);
      const objects: GeneratedSceneObject[] = [
        obj('box', [0, 0.92, 0], [hullWidth, vary(0.9, rng, 0.15), hullLength], hull, { roughness: 0.88, rotation: [jitter(0, rng, 4), 0, 0] }),
        obj('box', [0, 0.98, 1.9], [2.3, 0.6, 0.5], hull, { rotation: [barrelAngle, 0, 0] }),
        obj('cylinder', [0, 1.4, -0.15], [vary(1.55, rng, 0.16), 0.26, vary(1.55, rng, 0.16)], '#0E120B', METAL),
        obj('box', [0, vary(1.75, rng, 0.12), -0.18], [vary(1.9, rng, 0.18), vary(0.78, rng, 0.2), vary(1.9, rng, 0.18)], '#171E12', { rotation: [0, turretYaw, 0] }),
        obj('cylinder', [0, 1.92, 1.9], [0.18, vary(2.6, rng, 0.25), 0.18], '#0E120B', { ...METAL, rotation: [90, 0, 0] }),
        obj('box', [-0.88, 1.0, 2.02], [0.28, 0.18, 0.1], p.glow, { emissive: p.glow }),
        obj('box', [0.88, 1.0, 2.02], [0.28, 0.18, 0.1], p.glow, { emissive: p.glow })
      ];
      if (rng() > 0.5) objects.push(obj('box', [jitter(0, rng, 0.3), 2.3, -0.18], [0.9, 0.16, 0.5], p.accent, METAL));
      const wheels = count(rng, 3, 5);
      for (const side of [-1, 1]) {
        const x = side * 1.45;
        objects.push(obj('box', [x, 0.6, 0], [0.52, 0.86, 4.2], '#080A07', { roughness: 0.95 }));
        for (let i = 0; i < wheels; i += 1) {
          objects.push(obj('cylinder', [x + side * 0.3, 0.58, -1.5 + (i / (wheels - 1)) * 3], [0.56, 0.16, 0.56], '#0A0D08', { rotation: [0, 0, 90] }));
        }
      }
      return objects;
    }
  },
  knife: {
    name: '战术匕首', background: '#0D141B', accent: '#2BE3F2',
    build: (p, rng) => {
      const steel = '#B9C6D2';
      const bladeLength = vary(1.4, rng, 0.22);
      const objects: GeneratedSceneObject[] = [
        obj('cylinder', [0, 0.09, 0], [2.4, 0.18, 1.5], '#12181F', METAL),
        obj('torus', [0, 0.55, 0], [0.5, 0.66, 0.66], '#5A6672', METAL),
        obj('box', [0, 2.0, 0], [0.6, 1.8, 0.36], '#22282F', METAL),
        obj('box', [0, 2.0, 0.24], [0.05, 1.1, 0.012], p.glow, { emissive: p.glow }),
        obj('box', [0, 3.05, 0], [vary(1.5, rng, 0.15), 0.22, 0.44], '#22282F', METAL),
        obj('box', [0, 3.1 + bladeLength / 2, 0], [0.95, bladeLength, 0.14], steel, { metallic: 0.88, roughness: 0.18 }),
        obj('wedge', [0, 3.1 + bladeLength, 0], [0.95, vary(1.3, rng, 0.2), 0.14], steel, { metallic: 0.88, roughness: 0.18 })
      ];
      const teeth = count(rng, 3, 6);
      for (let i = 0; i < teeth; i += 1) {
        objects.push(obj('wedge', [-0.48, 3.3 + i * (bladeLength / teeth), 0], [0.15, 0.13, 0.1], steel, { rotation: [0, 0, 90], metallic: 0.88 }));
      }
      return objects;
    }
  },
  badge: {
    name: '荣耀徽章', background: '#3A3F45', accent: '#DDB247',
    build: (p, rng) => {
      const gold = '#AD7C16';
      const shieldScale = vary(1, rng, 0.15);
      const objects: GeneratedSceneObject[] = [
        obj('cylinder', [0, 1.9, 0], [2.8, 0.34, 3.5], '#6F4E0C', { ...METAL, rotation: [90, 0, 0] }),
        obj('sphere', [0, 2.15, 0.24], [1.4 * shieldScale, 1.7 * shieldScale, 0.58], '#0E9A3C', { metallic: 0.12, roughness: 0.08, emissive: '#0A4A20' }),
        obj('torus', [0, 2.15, 0.34], [1.45 * shieldScale, 1.75 * shieldScale, 1.0], gold, METAL),
        obj('torus', [0, 1.95, 0.16], [1.85, 2.2, 1.0], gold, METAL),
        obj('box', [0, 0.95, 0.1], [1.1, 0.95, 0.22], '#6F4E0C', METAL),
        obj('sphere', [0, 3.5, 0.08], [0.22, 0.22, 0.18], p.accent, METAL)
      ];
      const curls = count(rng, 1, 3);
      for (let i = 0; i < curls; i += 1) {
        const x = (i - (curls - 1) / 2) * vary(1.15, rng, 0.15);
        objects.push(obj('torus', [x, 1.6, 0.2], [0.58, 0.58, 0.85], p.accent, METAL));
      }
      return objects;
    }
  },
  tree: {
    name: '苹果树', background: '#C5D8C0', accent: '#EF4444',
    build: (p, rng) => {
      const trunkHeight = vary(1.4, rng, 0.25);
      const objects: GeneratedSceneObject[] = [
        obj('cylinder', [0, trunkHeight / 2, 0], [vary(0.4, rng, 0.2), trunkHeight, vary(0.4, rng, 0.2)], '#6B4F2A'),
        obj('cone', [0, 1.7, 0], [vary(1.7, rng, 0.15), vary(1.7, rng, 0.15), vary(1.7, rng, 0.15)], '#2F7D4A', SOFT),
        obj('cone', [0, 2.5, 0], [vary(1.3, rng, 0.15), vary(1.45, rng, 0.15), vary(1.3, rng, 0.15)], '#3C9658', SOFT),
        obj('cone', [0, 3.2, 0], [vary(0.85, rng, 0.2), vary(1.15, rng, 0.2), vary(0.85, rng, 0.2)], '#4CAF50', SOFT)
      ];
      const apples = count(rng, 2, 6);
      for (let i = 0; i < apples; i += 1) {
        const angle = (i / apples) * Math.PI * 2 + jitter(0, rng, 0.4);
        const radius = vary(0.8, rng, 0.25);
        objects.push(obj('sphere', [Math.cos(angle) * radius, jitter(1.6, rng, 1.2), Math.sin(angle) * radius], [0.2, 0.2, 0.2], p.accent, { roughness: 0.42 }));
      }
      return objects;
    }
  }
};
const FAMILY_KEYS = Object.keys(FAMILIES) as TemplateFamily[];
const THEME_WORDS = [
  '晨曦', '薄暮', '午夜', '霓虹', '霜白', '雨季', '暮光', '深空', '复古', '未来',
  '静谧', '炽烈', '薄雾', '曜金', '翡翠', '赤霞', '青岚', '琥珀', '月蚀', '星尘',
  '琉璃', '墨影', '暖阳', '寒钢', '翠微', '幻彩', '云隙', '雾凇', '鎏金', '苍穹'
] as const;
export function sceneSignature(scene: GeneratedScene): string {
  const objects = scene.objects;
  if (objects.length === 0) return 'empty';
  let minX = Infinity; let maxX = -Infinity;
  let minY = Infinity; let maxY = -Infinity;
  let minZ = Infinity; let maxZ = -Infinity;
  for (const object of objects) {
    minX = Math.min(minX, object.position[0]); maxX = Math.max(maxX, object.position[0]);
    minY = Math.min(minY, object.position[1]); maxY = Math.max(maxY, object.position[1]);
    minZ = Math.min(minZ, object.position[2]); maxZ = Math.max(maxZ, object.position[2]);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.001);
  const q = (value: number) => Math.round(value / (span * 0.02));
  const tokens = objects.map((object) => (
    `${object.geometry}`
    + `:${q(object.position[0] - cx)},${q(object.position[1] - cy)},${q(object.position[2] - cz)}`
    + `:${q(object.scale[0] / span)},${q(object.scale[1] / span)},${q(object.scale[2] / span)}`
    + `:${Math.round(object.rotation[0] / 10)},${Math.round(object.rotation[1] / 10)},${Math.round(object.rotation[2] / 10)}`
  ));
  tokens.sort();
  return `${objects.length}|${tokens.join(';')}`;
}
export function createTemplateCatalog(total: number = TEMPLATE_TOTAL): SceneTemplateMeta[] {
  const safeTotal = Math.max(1, Math.floor(total));
  const catalog: SceneTemplateMeta[] = [];
  const seen = new Set<string>();
  const maxCandidates = safeTotal * 24;
  let candidate = 0;
  while (catalog.length < safeTotal && candidate < maxCandidates) {
    const family = FAMILY_KEYS[candidate % FAMILY_KEYS.length];
    const spec = FAMILIES[family];
    const seed = (
      0x9e3779b9 ^ Math.imul(candidate + 1, 0x85ebca6b) ^ Math.imul(candidate + 7, 0xc2b2ae35)
    ) >>> 0;
    const accepted = catalog.length;
    const theme = THEME_WORDS[accepted % THEME_WORDS.length];
    const variant = Math.floor(accepted / FAMILY_KEYS.length) + 1;
    const meta: SceneTemplateMeta = {
      id: `tpl-${String(accepted + 1).padStart(4, '0')}`,
      index: accepted,
      name: `${theme}·${spec.name} ${String(variant).padStart(3, '0')}`,
      family,
      familyName: spec.name,
      seed,
      tags: `${theme} ${spec.name} ${family} ${spec.background} ${spec.accent}`
    };
    const signature = sceneSignature(materializeTemplate(meta));
    if (!seen.has(signature)) {
      seen.add(signature);
      catalog.push(meta);
    }
    candidate += 1;
  }
  return catalog;
}
export interface CatalogDiversity {
  total: number;
  uniqueTopologies: number;
  families: Record<string, number>;
  geometryCombos: number;
  isFullyUnique: boolean;
}
export function analyzeDiversity(catalog: readonly SceneTemplateMeta[]): CatalogDiversity {
  const signatures = new Set<string>();
  const combos = new Set<string>();
  const families: Record<string, number> = {};
  for (const meta of catalog) {
    const scene = materializeTemplate(meta);
    signatures.add(sceneSignature(scene));
    combos.add([...new Set(scene.objects.map((object) => object.geometry))].sort().join('+'));
    families[meta.family] = (families[meta.family] ?? 0) + 1;
  }
  return {
    total: catalog.length,
    uniqueTopologies: signatures.size,
    families,
    geometryCombos: combos.size,
    isFullyUnique: signatures.size === catalog.length
  };
}
export function materializeTemplate(meta: SceneTemplateMeta): GeneratedScene {
  const spec = FAMILIES[meta.family];
  if (!spec) throw new Error(`未知场景族：${meta.family}`);
  const rng = mulberry32(meta.seed);
  const baseHue = (meta.index * 137.508) % 360;
  const palette = makePalette(baseHue, spec.accent, rng);
  const objects = spec.build(palette, rng);
  const motionPool: SceneCameraMotion[] = ['orbit', 'dolly', 'crane', 'sway'];
  const cameraMotion: SceneCameraMotion = motionPool[meta.seed % motionPool.length];
  const cameraSpeed = 0.6 + rng() * 0.7;
  const scene: GeneratedScene = {
    title: meta.name,
    background: spec.background,
    fog: spec.background,
    cameraDistance: 9 + rng() * 4,
    ambient: 0.36 + rng() * 0.18,
    cameraMotion,
    cameraSpeed,
    objects
  };
  return validateGeneratedScene(scene, { preset: 'template' });
}
export function filterTemplates(catalog: readonly SceneTemplateMeta[], query: string): SceneTemplateMeta[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...catalog];
  return catalog.filter((meta) => (
    meta.name.toLowerCase().includes(needle)
    || meta.familyName.toLowerCase().includes(needle)
    || meta.tags.toLowerCase().includes(needle)
    || meta.id.toLowerCase().includes(needle)
  ));
}
