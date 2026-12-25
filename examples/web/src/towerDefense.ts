import {
  createEngine,
  installXiaomoVmm,
  OrbitControls,
  GeometryFactory,
  Geometry,
  Material,
  Mesh,
  Node,
  Vec3,
  Color,
  Mat4,
  type WebGLRenderer
} from '@nova3d/engine';
import { loadGltf } from './gltfLoader';
const COLS = 13;
const ROWS = 9;
const TILE = 2;
const gx = (c: number) => (c - (COLS - 1) / 2) * TILE;
const gz = (r: number) => (r - (ROWS - 1) / 2) * TILE;
const PAD_TOP = 0.24;
const PATH_TOP = 0.115;
const WAVE_TOTAL = 12;
const START_GOLD = 280;
const START_LIVES = 10;
interface TowerDef {
  key: string; name: string; role: string; color: string; cost: number;
  kind: 'beam' | 'aura' | 'slam' | 'split';
  range: number[]; dmg: number[]; interval: number[];
  slow?: number[]; shardDmg?: number[];
  desc: string; quote: string; charH: number; hp: number[];
}
const TOWERS: TowerDef[] = [
  {
    key: 'observer', name: '观测者', role: '激光狙击', color: '#3ce6cf', cost: 110, kind: 'beam',
    range: [5.6, 6.1, 6.6], dmg: [30, 50, 82], interval: [1.25, 1.1, 0.95],
    desc: '远程 · 单体高伤激光', quote: '「我在看着你。」', charH: 1.95, hp: [150, 190, 240]
  },
  {
    key: 'spirit', name: '粒灵', role: '灵光减速', color: '#a98bff', cost: 90, kind: 'aura',
    range: [3.2, 3.7, 4.2], dmg: [6, 10, 16], interval: [0.5, 0.5, 0.5],
    slow: [0.35, 0.48, 0.62],
    desc: '光环减速 · 持续伤害', quote: '「别想跑掉哦。」', charH: 1.5, hp: [120, 155, 200]
  },
  {
    key: 'guardian', name: '域岩守卫', role: '重击震荡', color: '#e8a45c', cost: 130, kind: 'slam',
    range: [2.7, 3.0, 3.4], dmg: [42, 74, 120], interval: [1.6, 1.45, 1.3],
    desc: '近战 · 范围重击', quote: '「域岩在此，一步不让。」', charH: 1.8, hp: [220, 280, 350]
  },
  {
    key: 'splitter', name: '裂谷分裂体', role: '分裂飞弹', color: '#ff7d5c', cost: 100, kind: 'split',
    range: [4.3, 4.7, 5.1], dmg: [20, 34, 56], interval: [1.15, 1.05, 0.95],
    shardDmg: [9, 15, 26],
    desc: '命中后分裂 3 枚弹片', quote: '「一分为三。」', charH: 1.75, hp: [140, 180, 230]
  }
];
interface EnemyDef {
  key: string; name: string; color: string; size: number;
  hp: number; speed: number; gold: number; dmg: number; boss?: boolean;
}
const ENEMIES: Record<string, EnemyDef> = {
  slime:  { key: 'slime',  name: '史莱姆',   color: '#6fdc5a', size: 0.72, hp: 42,  speed: 1.55, gold: 6,   dmg: 1 },
  runner: { key: 'runner', name: '迅捷虫',   color: '#ffd24a', size: 0.5,  hp: 26,  speed: 2.75, gold: 8,   dmg: 1 },
  brute:  { key: 'brute',  name: '重甲兽',   color: '#7f8ca3', size: 1.0,  hp: 170, speed: 0.95, gold: 16,  dmg: 2 },
  boss:   { key: 'boss',   name: '裂谷领主', color: '#b26bff', size: 1.35, hp: 420, speed: 0.72, gold: 120, dmg: 3, boss: true }
};
const WAVES: Array<Array<{ t: string; n: number; gap: number; delay?: number }>> = [
  [ { t: 'slime', n: 6, gap: 1.2 } ],
  [ { t: 'slime', n: 10, gap: 0.9 } ],
  [ { t: 'slime', n: 8, gap: 0.9 }, { t: 'runner', n: 4, gap: 0.8 } ],
  [ { t: 'runner', n: 10, gap: 0.65 } ],
  [ { t: 'brute', n: 3, gap: 2.2 }, { t: 'slime', n: 8, gap: 0.7 } ],
  [ { t: 'boss', n: 1, gap: 1 }, { t: 'slime', n: 6, gap: 0.8 } ],
  [ { t: 'runner', n: 8, gap: 0.6 }, { t: 'brute', n: 4, gap: 1.6 } ],
  [ { t: 'slime', n: 16, gap: 0.5 }, { t: 'runner', n: 6, gap: 0.7 } ],
  [ { t: 'brute', n: 8, gap: 1.3 } ],
  [ { t: 'runner', n: 12, gap: 0.55 }, { t: 'slime', n: 10, gap: 0.6 } ],
  [ { t: 'brute', n: 6, gap: 1.4 }, { t: 'runner', n: 8, gap: 0.6 } ],
  [ { t: 'boss', n: 2, gap: 6 }, { t: 'brute', n: 6, gap: 1.2 }, { t: 'slime', n: 12, gap: 0.5 } ]
];
const hpMul = (w: number) => 1 + 0.24 * (w - 1) + 0.02 * (w - 1) * (w - 1);
const upgradeCost = (def: TowerDef, level: number) =>
  level === 1 ? Math.round(def.cost * 0.85) : Math.round(def.cost * 1.35);
const PATH_GRID: Array<[number, number]> = [
  [-1.2, 1], [10, 1], [10, 4], [2, 4], [2, 7], [12.8, 7]
];
const PATH: Vec3[] = PATH_GRID.map(([c, r]) => new Vec3(gx(c), PATH_TOP, gz(r)));
const SEG_LENS = PATH.slice(0, -1).map((_, i) =>
  Math.hypot(PATH[i + 1].x - PATH[i].x, PATH[i + 1].z - PATH[i].z));
function pathCells(): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < PATH_GRID.length - 1; i++) {
    const [c0, r0] = PATH_GRID[i];
    const [c1, r1] = PATH_GRID[i + 1];
    for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++)
      for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) set.add(c + ',' + r);
  }
  return set;
}
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const canvas = document.getElementById('cv') as HTMLCanvasElement;
installXiaomoVmm();
const engine = createEngine({
  canvasId: 'cv',
  alpha: false,
  antialias: true,
  preferWebGL2: false,
  maxPixelRatio: 2
});
interface Pad { c: number; r: number; x: number; z: number; tower: Tower | null; }
interface Enemy {
  def: EnemyDef; root: Node; body: Mesh; billboard: Node; hpfg: Mesh;
  active: boolean; hp: number; maxHp: number; speed: number;
  wp: number; phase: number; slowPct: number; slowUntil: number;
  progress: number; x: number; z: number; atkCd: number;
}
interface Tower {
  def: TowerDef; level: number; pad: Pad; root: Node;
  x: number; z: number; yaw: number;
  cd: number; auraT: number; invested: number;
  pips: Node; auraRing: Mesh | null; auraMat: null | Material;
  hp: number; maxHp: number;
  hpBill: Node; hpfg: Mesh; hpHw: number;
  anim: null | { type: 'attack' | 'skill' | 'ult' | 'guard' | 'hit'; t: number };
  shots: number; guardT: number;
}
interface Proj {
  mesh: Mesh; active: boolean;
  tx: number; ty: number; tz: number;
  target: Enemy | null; speed: number;
  dmg: number; split: boolean; splash: number; shardDmg: number;
}
interface Fx {
  mesh: Mesh; mat: Material; active: boolean; life: number; max: number;
  kind: 'beam' | 'ring' | 'burst'; from: Vec3; to: Vec3; range: number;
}
const state = {
  gold: START_GOLD,
  lives: START_LIVES,
  wave: 0,
  phase: 'menu' as 'menu' | 'prep' | 'wave' | 'win' | 'lose',
  prepCd: Infinity,
  simSpeed: 1,
  simT: 0,
  kills: 0,
  placing: null as TowerDef | null,
  selected: null as Tower | null,
  spawnQueue: [] as Array<{ def: EnemyDef; at: number }>,
  spawnT: 0,
  flashT: 0
};
let gamePads: Pad[] = [];
const towers: Tower[] = [];
const charProtos: Record<string, Node | undefined> = {};
let worldRoot: Node | null = null;
let cameraNode: any = null;
let controls: OrbitControls | null = null;
const matGrass = new Material({ name: 'grass', baseColor: '#7ccf5f', roughness: 0.95 });
const matGrassRim = new Material({ name: 'grassRim', baseColor: '#63b84e', roughness: 0.95 });
const matPath1 = new Material({ name: 'path1', baseColor: '#ecd7a4', roughness: 0.9 });
const matPath2 = new Material({ name: 'path2', baseColor: '#e2c893', roughness: 0.9 });
const matPad = new Material({ name: 'pad', baseColor: '#c9d1db', roughness: 0.85 });
const matTrunk = new Material({ name: 'trunk', baseColor: '#8a5a3b', roughness: 0.9 });
const matLeaf = new Material({ name: 'leaf', baseColor: '#58b95f', roughness: 0.9 });
const matRock = new Material({ name: 'rock', baseColor: '#a7b3c0', roughness: 0.9 });
const matCrystal = new Material({ name: 'crystal', baseColor: '#7fe7ff', emissive: '#3ce6cf', emissiveIntensity: 0.45, roughness: 0.4 });
const matPortal = new Material({ name: 'portal', baseColor: '#5b3fb8', emissive: '#7b5cff', emissiveIntensity: 0.35, roughness: 0.6 });
const matPortalGlow = new Material({ name: 'portalGlow', baseColor: '#a98bff', type: 'unlit', opacity: 0.55, alphaMode: 'blend', depthWrite: false });
const matStone = new Material({ name: 'stone', baseColor: '#e8eef4', roughness: 0.7 });
const matRoof = new Material({ name: 'roof', baseColor: '#3ce6cf', emissive: '#3ce6cf', emissiveIntensity: 0.15, roughness: 0.6 });
const matShadow = new Material({ name: 'blob', baseColor: '#16303f', type: 'unlit', opacity: 0.22, alphaMode: 'blend', depthWrite: false });
const matSelectRing = new Material({ name: 'selRing', baseColor: '#ffdf6b', type: 'unlit', opacity: 0.85, alphaMode: 'blend', depthWrite: false });
const matGhostOk = new Material({ name: 'ghostOk', baseColor: '#3ce6cf', type: 'unlit', opacity: 0.5, alphaMode: 'blend', depthWrite: false });
const matGhostBad = new Material({ name: 'ghostBad', baseColor: '#ff6b5c', type: 'unlit', opacity: 0.5, alphaMode: 'blend', depthWrite: false });
const matHpBg = new Material({ name: 'hpBg', baseColor: '#2a3542', type: 'unlit' });
const matHpFg = new Material({ name: 'hpFg', baseColor: '#54e07f', type: 'unlit' });
const matEyeWhite = new Material({ name: 'eyeWhite', baseColor: '#ffffff', roughness: 0.35 });
const matPupil = new Material({ name: 'pupil', baseColor: '#20242c', roughness: 0.35 });
const matCrown = new Material({ name: 'crown', baseColor: '#ffcf5a', emissive: '#ffb057', emissiveIntensity: 0.5, roughness: 0.4 });
const matProj = new Material({ name: 'proj', baseColor: '#ffd08a', emissive: '#ff9d45', emissiveIntensity: 0.8, roughness: 0.5 });
const matShard = new Material({ name: 'shard', baseColor: '#ffc9a1', emissive: '#ff7d5c', emissiveIntensity: 0.7, roughness: 0.5 });
const matPip = new Material({ name: 'pip', baseColor: '#ffdf6b', emissive: '#ffb057', emissiveIntensity: 0.6 });
let baseFlagMat = new Material({ name: 'flag', baseColor: '#ff6b5c', emissive: '#ff6b5c', emissiveIntensity: 0.3 });
const geoGrass = GeometryFactory.plane(44, 30);
const geoTile = GeometryFactory.box({ width: TILE, height: 0.22, depth: TILE });
const geoPad = GeometryFactory.cylinder(0.85, 0.95, 0.24, 18);
const geoTrunk = GeometryFactory.cylinder(0.09, 0.13, 0.5, 8);
const geoLeaf = GeometryFactory.cone(0.45, 0.95, 10);
const geoRock = GeometryFactory.icosphere(0.34);
const geoCrystal = GeometryFactory.cone(0.18, 0.52, 6);
const geoRing = GeometryFactory.torus(1, 0.06, 8, 44);
const geoBeam = GeometryFactory.box({ width: 0.11, height: 0.11, depth: 1 });
const geoProj = GeometryFactory.sphere(0.16, 10, 8);
const geoShard = GeometryFactory.sphere(0.11, 8, 6);
const geoBurst = GeometryFactory.icosphere(0.3);
const geoPip = GeometryFactory.sphere(0.11, 8, 6);
const geoShadowBig = GeometryFactory.cylinder(0.98, 1.02, 0.02, 20);
function flatMesh(geo: Geometry, mat: Material, y: number): Mesh {
  const m = new Mesh(geo, mat);
  m.transform.setEuler(-Math.PI / 2, 0, 0);
  m.transform.position.y = y;
  return m;
}
function buildWorld(): void {
  const root = worldRoot!;
  const rim = new Mesh(geoGrass, matGrassRim);
  rim.transform.setEuler(-Math.PI / 2, 0, 0);
  rim.transform.setScale(1.12, 1.12, 1.12);
  rim.transform.position.y = -0.08;
  root.add(rim);
  const grass = new Mesh(geoGrass, matGrass);
  grass.transform.setEuler(-Math.PI / 2, 0, 0);
  grass.transform.position.y = -0.02;
  root.add(grass);
  const cells = pathCells();
  for (const key of cells) {
    const [c, r] = key.split(',').map(Number);
    const t = new Mesh(geoTile, (c + r) % 2 === 0 ? matPath1 : matPath2);
    t.transform.position.set(gx(c), PATH_TOP, gz(r));
    root.add(t);
  }
  const pads: Pad[] = [];
  const seen = new Set<string>();
  for (const key of cells) {
    const [c, r] = key.split(',').map(Number);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr;
      const nk = nc + ',' + nr;
      if (cells.has(nk) || seen.has(nk)) continue;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if ((nc * 7 + nr * 13) % 3 === 0) continue;
      seen.add(nk);
      pads.push({ c: nc, r: nr, x: gx(nc), z: gz(nr), tower: null });
    }
  }
  for (const p of pads) {
    const m = new Mesh(geoPad, matPad);
    m.transform.position.set(p.x, PAD_TOP / 2, p.z);
    root.add(m);
  }
  gamePads = pads;
  const rnd = mulberry32(20261215);
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const key = c + ',' + r;
      if (cells.has(key) || seen.has(key) || rnd() > 0.24) continue;
      const x = gx(c) + (rnd() - 0.5) * 0.8;
      const z = gz(r) + (rnd() - 0.5) * 0.8;
      const roll = rnd();
      const g = new Node();
      if (roll < 0.42) {
        const trunk = new Mesh(geoTrunk, matTrunk);
        trunk.transform.position.y = 0.25;
        const leaf = new Mesh(geoLeaf, matLeaf);
        leaf.transform.position.y = 0.95;
        g.addMany(trunk, leaf);
        const s = 0.9 + rnd() * 0.5;
        g.transform.setScale(s, s, s);
      } else if (roll < 0.72) {
        const rock = new Mesh(geoRock, matRock);
        rock.transform.position.y = 0.16;
        g.add(rock);
        g.transform.setScale(0.8 + rnd() * 0.7, 0.6 + rnd() * 0.4, 0.8 + rnd() * 0.7);
      } else {
        const cr = new Mesh(geoCrystal, matCrystal);
        cr.transform.position.y = 0.26;
        g.add(cr);
        g.transform.setEuler(0, rnd() * 3, (rnd() - 0.5) * 0.3);
      }
      g.transform.position.set(x, 0, z);
      root.add(g);
    }
  }
  buildPortal(root);
  buildBase(root);
}
function buildPortal(root: Node): void {
  const x = gx(-1.1), z = gz(1);
  const g = new Node();
  for (const dz of [-1.0, 1.0]) {
    const pillar = new Mesh(GeometryFactory.box({ width: 0.4, height: 1.6, depth: 0.4 }), matPortal);
    pillar.transform.position.set(0, 0.8, dz);
    g.add(pillar);
  }
  const top = new Mesh(GeometryFactory.box({ width: 0.55, height: 0.4, depth: 2.4 }), matPortal);
  top.transform.position.y = 1.75;
  const glow = new Mesh(GeometryFactory.box({ width: 0.14, height: 1.3, depth: 1.5 }), matPortalGlow);
  glow.transform.position.y = 0.85;
  g.addMany(top, glow);
  g.transform.position.set(x, 0, z);
  root.add(g);
}
function buildBase(root: Node): void {
  const x = gx(12.6), z = gz(7);
  const g = new Node();
  const plat = new Mesh(GeometryFactory.box({ width: 2.4, height: 0.4, depth: 2.4 }), matPad);
  plat.transform.position.y = 0.2;
  const body = new Mesh(GeometryFactory.box({ width: 1.3, height: 1.2, depth: 1.3 }), matStone);
  body.transform.position.y = 1.0;
  const roof = new Mesh(GeometryFactory.cone(1.05, 1.1, 8), matRoof);
  roof.transform.position.y = 2.15;
  const pole = new Mesh(GeometryFactory.cylinder(0.04, 0.04, 1.2, 6), matTrunk);
  pole.transform.position.set(-0.5, 2.0, 0);
  const flag = new Mesh(GeometryFactory.box({ width: 0.55, height: 0.34, depth: 0.05 }), baseFlagMat);
  flag.transform.position.set(-0.22, 2.4, 0);
  g.addMany(plat, body, roof, pole, flag);
  const sh = new Mesh(geoShadowBig, matShadow);
  sh.transform.setEuler(-Math.PI / 2, 0, 0);
  sh.transform.position.y = 0.41;
  g.add(sh);
  g.transform.position.set(x, 0, z);
  root.add(g);
}
async function loadCharacter(url: string, charH: number, fallbackColor: string): Promise<Node> {
  try {
    const gltf = await loadGltf(url, engine.renderer as WebGLRenderer, { normalize: false });
    const root: Node = (gltf as any).root;
    const refresh = (n: Node, parent: Mat4 | null) => {
      n.updateWorldMatrix(parent);
      for (const c of n.children) refresh(c, n.worldMatrix);
    };
    refresh(root, null);
    const groups = new Map<Material, { pos: number[]; nor: number[]; uv: number[]; col: number[]; colSize: number; idx: number[] }>();
    const walk = (n: Node) => {
      for (const c of n.children) {
        if (c instanceof Mesh) {
          if ((c.material as Material).name?.startsWith('地面')) continue;
          const geo = c.geometry as any;
          const attrs = geo.data?.attributes ?? geo.attributes;
          const posAttr = attrs?.position;
          if (!posAttr) continue;
          const pos: Float32Array = posAttr.data;
          const nor: Float32Array | undefined = attrs.normal?.data;
          const uvs: Float32Array | undefined = attrs.uv?.data;
          const colAttr = attrs.color;
          const idxArr: ArrayLike<number> | undefined = geo.data?.indices ?? geo.indices;
          const E = c.worldMatrix.elements;
          const bucket = groups.get(c.material) ?? { pos: [], nor: [], uv: [], col: [], colSize: 0, idx: [] };
          const base = bucket.pos.length / 3;
          for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i], y = pos[i + 1], z = pos[i + 2];
            bucket.pos.push(E[0] * x + E[4] * y + E[8] * z + E[12],
                            E[1] * x + E[5] * y + E[9] * z + E[13],
                            E[2] * x + E[6] * y + E[10] * z + E[14]);
            if (nor) {
              const nx = nor[i], ny = nor[i + 1], nz = nor[i + 2];
              const rx = E[0] * nx + E[4] * ny + E[8] * nz;
              const ry = E[1] * nx + E[5] * ny + E[9] * nz;
              const rz = E[2] * nx + E[6] * ny + E[10] * nz;
              const l = Math.hypot(rx, ry, rz) || 1;
              bucket.nor.push(rx / l, ry / l, rz / l);
            } else bucket.nor.push(0, 1, 0);
            if (uvs) bucket.uv.push(uvs[(i / 3) * 2], uvs[(i / 3) * 2 + 1]);
            else bucket.uv.push(0, 0);
            if (colAttr) {
              const ci = (i / 3) * colAttr.size;
              for (let k = 0; k < colAttr.size; k++) bucket.col.push(colAttr.data[ci + k]);
            }
          }
          if (colAttr && !bucket.colSize) bucket.colSize = colAttr.size;
          if (idxArr) for (let i = 0; i < idxArr.length; i++) bucket.idx.push(base + idxArr[i]);
          groups.set(c.material, bucket);
        } else walk(c);
      }
    };
    walk(root);
    const merged = new Node();
    for (const [mat, b] of groups) {
      const attributes: Record<string, { size: number; data: Float32Array }> = {
        position: { size: 3, data: new Float32Array(b.pos) },
        normal: { size: 3, data: new Float32Array(b.nor) },
        uv: { size: 2, data: new Float32Array(b.uv) }
      };
      if (b.col.length) attributes.color = { size: b.colSize || 3, data: new Float32Array(b.col) };
      const geo = new Geometry({ attributes, indices: new Uint32Array(b.idx) });
      merged.add(new Mesh(geo, mat));
    }
    for (const mat of groups.keys()) {
      mat.metallic = Math.min(mat.metallic ?? 0, 0.1);
    }
    let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (const b of groups.values()) {
      for (let i = 0; i < b.pos.length; i += 3) {
        const x = b.pos[i], y = b.pos[i + 1], z = b.pos[i + 2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
    }
    const h = maxY - minY;
    const s = h > 0 ? charH / h : 1;
    merged.transform.setScale(s, s, s);
    merged.transform.setPosition(-(minX + maxX) / 2 * s, -minY * s, -(minZ + maxZ) / 2 * s);
    return merged;
  } catch (err) {
    console.warn('[TD] 角色加载失败，使用占位模型:', url, err);
    const g = new Node();
    const body = new Mesh(GeometryFactory.roundedBox({ width: 0.9, height: 1.15, depth: 0.9, radius: 0.22 }),
      new Material({ name: 'ph_' + fallbackColor, baseColor: fallbackColor, roughness: 0.7 }));
    body.transform.position.y = 0.62;
    const head = new Mesh(GeometryFactory.sphere(0.34, 12, 8), matEyeWhite);
    head.transform.position.y = 1.45;
    g.addMany(body, head);
    return g;
  }
}
function cloneTowerVisual(proto: Node): Node {
  const n = new Node();
  for (const c of proto.children) {
    if (c instanceof Mesh) n.add(new Mesh(c.geometry, c.material));
  }
  return n;
}
const enemyPools: Record<string, Enemy[]> = { slime: [], runner: [], brute: [], boss: [] };
function makeEnemy(def: EnemyDef): Enemy {
  const s = def.size;
  const root = new Node();
  const bodyMat = new Material({ name: 'mob_' + def.key, baseColor: def.color, roughness: 0.75 });
  const body = new Mesh(GeometryFactory.roundedBox({ width: s, height: s, depth: s, radius: s * 0.24 }), bodyMat);
  body.transform.position.y = s / 2;
  const eye = new Mesh(GeometryFactory.box({ width: s * 0.52, height: s * 0.18, depth: 0.05 }), matEyeWhite);
  eye.transform.position.set(0, s * 0.66, s / 2 + 0.01);
  const pupL = new Mesh(GeometryFactory.box({ width: s * 0.14, height: s * 0.1, depth: 0.03 }), matPupil);
  pupL.transform.position.set(-s * 0.13, s * 0.66, s / 2 + 0.04);
  const pupR = new Mesh(GeometryFactory.box({ width: s * 0.14, height: s * 0.1, depth: 0.03 }), matPupil);
  pupR.transform.position.set(s * 0.13, s * 0.66, s / 2 + 0.04);
  root.addMany(body, eye, pupL, pupR);
  if (def.boss) {
    const crown = new Mesh(GeometryFactory.cone(0.3, 0.4, 8), matCrown);
    crown.transform.position.y = s + 0.18;
    root.add(crown);
  }
  const billboard = new Node();
  const hw = s * 1.1;
  const hpbg = new Mesh(GeometryFactory.box({ width: hw, height: 0.13, depth: 0.03 }), matHpBg);
  hpbg.transform.position.y = s + 0.3;
  const hpfg = new Mesh(GeometryFactory.box({ width: hw, height: 0.09, depth: 0.04 }), matHpFg);
  hpfg.transform.position.y = s + 0.3;
  billboard.addMany(hpbg, hpfg);
  root.add(billboard);
  const sh = new Mesh(GeometryFactory.cylinder(s * 0.62, s * 0.62, 0.018, 14), matShadow);
  sh.transform.position.y = 0.012;
  root.add(sh);
  root.visible = false;
  worldRoot!.add(root);
  return {
    def, root, body, billboard, hpfg, active: false, hp: 0, maxHp: 1,
    speed: 1, wp: 0, phase: 0, slowPct: 0, slowUntil: 0, progress: 0, x: 0, z: 0, atkCd: 0
  };
}
function spawnEnemy(key: string, wave: number): void {
  const def = ENEMIES[key];
  const pool = enemyPools[key];
  let e = pool.find(v => !v.active);
  if (!e) {
    if (pool.length >= 26) return;
    e = makeEnemy(def);
    pool.push(e);
  }
  e.active = true;
  e.maxHp = def.hp * hpMul(wave);
  e.hp = e.maxHp;
  e.speed = def.speed * (0.92 + Math.random() * 0.16);
  e.wp = 0;
  e.slowPct = 0; e.slowUntil = 0; e.atkCd = 0.6;
  e.phase = Math.random() * 6;
  e.x = PATH[0].x; e.z = PATH[0].z;
  e.root.visible = true;
  e.root.transform.position.set(e.x, PATH_TOP, e.z);
  e.hpfg.transform.setScale(1, 1, 1);
  e.hpfg.transform.position.x = 0;
}
function nearestPathYaw(x: number, z: number): number {
  let best = 1e9, bx = 0, bz = 0;
  for (const p of PATH) {
    const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
    if (d < best) { best = d; bx = p.x; bz = p.z; }
  }
  return Math.atan2(bx - x, bz - z);
}
function placeTower(def: TowerDef, pad: Pad): Tower {
  const proto = charProtos[def.key];
  const root = proto ? cloneTowerVisual(proto) : new Node();
  const yaw = nearestPathYaw(pad.x, pad.z);
  root.transform.position.set(pad.x, PAD_TOP, pad.z);
  root.transform.setEuler(0, yaw, 0);
  worldRoot!.add(root);
  const hpBill = new Node();
  const hpHw = 0.85;
  const hpbg = new Mesh(GeometryFactory.box({ width: hpHw, height: 0.14, depth: 0.03 }), matHpBg);
  hpbg.transform.position.y = def.charH + 0.52;
  const fgMat = new Material({ name: 'hpFg_' + def.key, baseColor: def.color, type: 'unlit' });
  const hpfg = new Mesh(GeometryFactory.box({ width: hpHw, height: 0.1, depth: 0.04 }), fgMat);
  hpfg.transform.position.y = def.charH + 0.52;
  hpBill.addMany(hpbg, hpfg);
  hpBill.visible = false;
  root.add(hpBill);
  const t: Tower = {
    def, level: 1, pad, root, x: pad.x, z: pad.z, yaw,
    cd: 0.4, auraT: 0, invested: def.cost, pips: new Node(),
    auraRing: null, auraMat: null,
    hp: def.hp[0], maxHp: def.hp[0],
    hpBill, hpfg, hpHw, anim: null, shots: 0, guardT: 4 + Math.random() * 3
  };
  root.add(t.pips);
  updatePips(t);
  if (def.kind === 'aura') {
    t.auraMat = new Material({ name: 'aura', baseColor: '#a98bff', type: 'unlit', opacity: 0.28, alphaMode: 'blend', depthWrite: false });
    t.auraRing = new Mesh(geoRing, t.auraMat);
    t.auraRing.transform.setEuler(-Math.PI / 2, 0, 0);
    t.auraRing.transform.position.y = 0.1;
    t.auraRing.transform.setScale(def.range[0], def.range[0], 1);
    root.add(t.auraRing);
  }
  const sh = new Mesh(geoShadowBig, matShadow);
  sh.transform.setEuler(-Math.PI / 2, 0, 0);
  sh.transform.position.y = 0.012;
  root.add(sh);
  pad.tower = t;
  towers.push(t);
  return t;
}
function updatePips(t: Tower): void {
  for (const c of [...t.pips.children]) { t.pips.remove(c); c.destroy(); }
  for (let i = 0; i < t.level; i++) {
    const p = new Mesh(geoPip, matPip);
    p.transform.position.set((i - (t.level - 1) / 2) * 0.26, t.def.charH + 0.34, 0);
    t.pips.add(p);
  }
}
function sellTower(t: Tower): void {
  const refund = Math.floor(t.invested * 0.7);
  state.gold += refund;
  spawnFloater(t.x, t.def.charH + 1, t.z, '+' + refund, 'gold');
  t.pad.tower = null;
  worldRoot!.remove(t.root);
  t.root.destroy();
  const i = towers.indexOf(t);
  if (i >= 0) towers.splice(i, 1);
  if (state.selected === t) selectTower(null);
}
function upgradeTower(t: Tower): boolean {
  if (t.level >= 3) return false;
  const cost = upgradeCost(t.def, t.level);
  if (state.gold < cost) return false;
  state.gold -= cost;
  t.invested += cost;
  t.level++;
  const newMax = t.def.hp[t.level - 1];
  t.hp = Math.max(t.hp, newMax * 0.5);               
  t.maxHp = newMax;
  updatePips(t);
  if (t.auraRing) {
    const r = t.def.range[t.level - 1];
    t.auraRing.transform.setScale(r, r, 1);
  }
  spawnFloater(t.x, t.def.charH + 1, t.z, 'Lv' + t.level, 'lvl');
  return true;
}
function repairCost(t: Tower): number {
  return Math.max(5, Math.ceil((1 - t.hp / t.maxHp) * t.def.cost * 0.5));
}
function repairTower(t: Tower): boolean {
  if (t.hp >= t.maxHp) return false;
  const cost = repairCost(t);
  if (state.gold < cost) return false;
  state.gold -= cost;
  t.hp = t.maxHp;
  spawnFloater(t.x, t.def.charH + 1, t.z, '修理完成', 'hint');
  return true;
}
function damageTower(t: Tower, dmg: number): void {
  t.hp -= dmg;
  if (t.hp <= 0) {
    fireFx('burst', _burstPos.set(t.x, PAD_TOP + 0.6, t.z), _fxTo.set(0, 0, 0), 0);
    fireFx('ring', _fxFrom.set(t.x, PATH_TOP + 0.06, t.z), _fxTo.set(0, 0, 0), 1.2);
    spawnFloater(t.x, t.def.charH + 0.8, t.z, t.def.name + ' 被摧毁！', 'hurt');
    t.pad.tower = null;
    worldRoot!.remove(t.root);
    t.root.destroy();
    const i = towers.indexOf(t);
    if (i >= 0) towers.splice(i, 1);
    if (state.selected === t) selectTower(null);
  } else {
    if (!t.anim) t.anim = { type: 'guard', t: 0 };
    spawnFloater(t.x, t.def.charH + 0.7, t.z, '-' + dmg, 'hurt');
  }
}
const projs: Proj[] = [];
const shards: Proj[] = [];
const fxPool: Fx[] = [];
function initPools(): void {
  const mk = (n: number, geo: Geometry, mat: Material, list: Proj[]) => {
    for (let i = 0; i < n; i++) {
      const mesh = new Mesh(geo, mat);
      mesh.visible = false;
      worldRoot!.add(mesh);
      list.push({ mesh, active: false, tx: 0, ty: 0, tz: 0, target: null, speed: 9, dmg: 0, split: false, splash: 0, shardDmg: 0 });
    }
  };
  mk(26, geoProj, matProj, projs);
  mk(24, geoShard, matShard, shards);
}
function makeFx(kind: Fx['kind']): Fx {
  let geo: Geometry;
  let mat: Material;
  if (kind === 'beam') {
    geo = geoBeam;
    mat = new Material({ name: 'fxBeam', baseColor: '#7cf6e3', emissive: '#3ce6cf', emissiveIntensity: 0.9, opacity: 0.9, alphaMode: 'blend', depthWrite: false });
  } else if (kind === 'ring') {
    geo = geoRing;
    mat = new Material({ name: 'fxRing', baseColor: '#ffbf6a', type: 'unlit', opacity: 0.8, alphaMode: 'blend', depthWrite: false });
  } else {
    geo = geoBurst;
    mat = new Material({ name: 'fxBurst', baseColor: '#eafff8', type: 'unlit', opacity: 0.9, alphaMode: 'blend', depthWrite: false });
  }
  const mesh = new Mesh(geo, mat);
  mesh.visible = false;
  if (kind === 'ring') mesh.transform.setEuler(-Math.PI / 2, 0, 0);
  worldRoot!.add(mesh);
  return { mesh, mat, active: false, life: 0, max: 1, kind, from: new Vec3(), to: new Vec3(), range: 1 };
}
const _fxFrom = new Vec3();
const _fxTo = new Vec3();
const _beamFrom = new Vec3();
const _burstPos = new Vec3();
function fireFx(kind: Fx['kind'], from: Vec3, to: Vec3, range: number): void {
  let slot = fxPool.find(v => !v.active && v.kind === kind);
  if (!slot) {
    if (fxPool.length > 44) return;
    slot = makeFx(kind);
    fxPool.push(slot);
  }
  slot.active = true;
  slot.life = 0;
  slot.max = kind === 'beam' ? 0.16 : kind === 'ring' ? 0.45 : 0.35;
  slot.from.copy(from);
  slot.to.copy(to);
  slot.range = range;
  const m = slot.mesh;
  if (kind === 'beam') {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    const len = Math.hypot(dx, dy, dz) || 0.01;
    m.visible = true;
    m.transform.position.set((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    m.transform.lookAt(to);
    m.transform.setScale(1, 1, len);
  } else if (kind === 'ring') {
    m.visible = true;
    m.transform.position.set(from.x, PATH_TOP + 0.05, from.z);
    m.transform.setScale(0.4, 0.4, 0.4);
  } else {
    m.visible = true;
    m.transform.position.set(from.x, from.y, from.z);
    m.transform.setScale(0.3, 0.3, 0.3);
  }
}
function enemiesInRadius(x: number, z: number, r: number): Enemy[] {
  const out: Enemy[] = [];
  const r2 = r * r;
  for (const key in enemyPools) for (const e of enemyPools[key]) {
    if (!e.active) continue;
    const dx = e.x - x, dz = e.z - z;
    if (dx * dx + dz * dz <= r2) out.push(e);
  }
  return out;
}
function bestTarget(x: number, z: number, r: number): Enemy | null {
  let best: Enemy | null = null, bp = -1;
  const r2 = r * r;
  for (const key in enemyPools) for (const e of enemyPools[key]) {
    if (!e.active) continue;
    const dx = e.x - x, dz = e.z - z;
    if (dx * dx + dz * dz > r2) continue;
    if (e.progress > bp) { bp = e.progress; best = e; }
  }
  return best;
}
function damageEnemy(e: Enemy, dmg: number): void {
  if (!e.active) return;
  e.hp -= dmg;
  if (e.hp <= 0) {
    e.active = false;
    e.root.visible = false;
    state.kills++;
    state.gold += e.def.gold;
    spawnFloater(e.x, e.def.size + 0.6, e.z, '+' + e.def.gold, 'gold');
    fireFx('burst', _burstPos.set(e.x, PATH_TOP + e.def.size * 0.6, e.z), _fxTo.set(0, 0, 0), 0);
  }
}
function towerAct(t: Tower, dt: number): void {
  const lv = t.level - 1;
  const range = t.def.range[lv];
  if (t.def.kind === 'aura') {
    t.auraT -= dt;
    if (t.auraT <= 0) {
      t.auraT = t.def.interval[lv];
      const slow = t.def.slow![lv];
      let hit = false;
      for (const e of enemiesInRadius(t.x, t.z, range)) {
        hit = true;
        e.slowPct = Math.max(e.slowPct, slow);
        e.slowUntil = state.simT + 0.9;
        damageEnemy(e, t.def.dmg[lv]);
      }
      if (hit && !t.anim) t.anim = { type: 'skill', t: 0 };             
    }
    idleGuard(t, dt);
    return;
  }
  t.cd -= dt;
  if (t.cd > 0) { idleGuard(t, dt); return; }
  const target = bestTarget(t.x, t.z, range);
  if (!target) { t.cd = 0.1; idleGuard(t, dt); return; }
  t.cd = t.def.interval[lv];
  t.shots++;
  const ult = t.shots % 3 === 0;
  if (!t.anim) t.anim = { type: ult ? 'ult' : 'attack', t: 0 };
  if (ult && t.cd < 1) t.cd += 0.35;        
  if (t.def.kind === 'beam') {
    _beamFrom.set(t.x, PAD_TOP + t.def.charH * 0.78, t.z);
    _fxTo.set(target.x, PATH_TOP + target.def.size * 0.55, target.z);
    fireFx('beam', _beamFrom, _fxTo, 0);
    damageEnemy(target, t.def.dmg[lv]);
  } else if (t.def.kind === 'slam') {
    fireFx('ring', _fxFrom.set(t.x, PATH_TOP + 0.06, t.z), _fxTo.set(0, 0, 0), range);
    for (const e of enemiesInRadius(t.x, t.z, range)) damageEnemy(e, t.def.dmg[lv]);
  } else {
    launchProj(projs, t.x, PAD_TOP + t.def.charH * 0.7, t.z, target,
      t.def.dmg[lv], true, 0, t.def.shardDmg![lv]);
  }
}
function idleGuard(t: Tower, dt: number): void {
  t.guardT -= dt;
  if (t.guardT <= 0 && !t.anim) {
    t.anim = { type: 'guard', t: 0 };
    t.guardT = 5 + Math.random() * 3;
  }
}
function launchProj(list: Proj[], x: number, y: number, z: number, target: Enemy | null,
                    dmg: number, split: boolean, splash: number, shardDmg: number): void {
  const p = list.find(v => !v.active);
  if (!p) return;
  p.active = true;
  p.target = target;
  p.tx = target ? target.x : x;
  p.ty = target ? PATH_TOP + target.def.size * 0.5 : y;
  p.tz = target ? target.z : z;
  p.dmg = dmg; p.split = split; p.splash = splash; p.shardDmg = shardDmg;
  p.speed = split ? 9.5 : 11;
  p.mesh.visible = true;
  p.mesh.transform.position.set(x, y, z);
}
function updateProj(p: Proj, dt: number, isShard: boolean): void {
  if (!p.active) return;
  if (p.target && p.target.active) {
    p.tx = p.target.x;
    p.ty = PATH_TOP + p.target.def.size * 0.5;
    p.tz = p.target.z;
  }
  const m = p.mesh.transform.position;
  const dx = p.tx - m.x, dy = p.ty - m.y, dz = p.tz - m.z;
  const dist = Math.hypot(dx, dy, dz);
  const step = p.speed * dt;
  if (dist <= step || dist < 0.12) {
    if (isShard) {
      for (const e of enemiesInRadius(p.tx, p.tz, p.splash)) damageEnemy(e, p.dmg);
      fireFx('burst', _burstPos.set(p.tx, p.ty, p.tz), _fxTo.set(0, 0, 0), 0);
    } else {
      if (p.target && p.target.active) damageEnemy(p.target, p.dmg);
      if (p.split) {
        const others = enemiesInRadius(p.tx, p.tz, 3.6)
          .filter(e => e !== p.target)
          .sort((a, b) =>
            ((a.x - p.tx) * (a.x - p.tx) + (a.z - p.tz) * (a.z - p.tz)) -
            ((b.x - p.tx) * (b.x - p.tx) + (b.z - p.tz) * (b.z - p.tz)))
          .slice(0, 3);
        for (const o of others) launchProj(shards, p.tx, p.ty, p.tz, o, p.shardDmg, false, 1.1, 0);
        fireFx('ring', _fxFrom.set(p.tx, PATH_TOP, p.tz), _fxTo.set(0, 0, 0), 1.4);
      }
    }
    p.active = false;
    p.mesh.visible = false;
    return;
  }
  m.x += dx / dist * step;
  m.y += dy / dist * step;
  m.z += dz / dist * step;
}
interface Floater { el: HTMLDivElement; x: number; y: number; z: number; t: number; life: number; }
const floatLayer = document.getElementById('floatLayer')!;
const floaters: Floater[] = [];
for (let i = 0; i < 14; i++) {
  const el = document.createElement('div');
  el.className = 'floater';
  el.style.display = 'none';
  floatLayer.appendChild(el);
  floaters.push({ el, x: 0, y: 0, z: 0, t: 0, life: 0 });
}
function spawnFloater(x: number, y: number, z: number, text: string, cls: string): void {
  const f = floaters.find(v => v.life <= 0) ?? floaters[0];
  f.x = x; f.y = y; f.z = z; f.t = 0; f.life = 1.15;
  f.el.textContent = text;
  f.el.className = 'floater ' + cls;
  f.el.style.display = 'block';
}
function projectToScreen(x: number, y: number, z: number): { px: number; py: number } | null {
  const E = cameraNode.camera.viewProjectionMatrix.elements;
  const w = E[3] * x + E[7] * y + E[11] * z + E[15];
  if (w <= 0.001) return null;
  const nx = (E[0] * x + E[4] * y + E[8] * z + E[12]) / w;
  const ny = (E[1] * x + E[5] * y + E[9] * z + E[13]) / w;
  return { px: (nx * 0.5 + 0.5) * window.innerWidth, py: (1 - (ny * 0.5 + 0.5)) * window.innerHeight };
}
const ro = new Vec3();
const rd = new Vec3();
let downX = 0, downY = 0, downT = 0, moved = false, dragging = false;
let pointerCount = 0;
const touches = new Map<number, { x: number; y: number }>();
function groundPoint(px: number, py: number): Vec3 | null {
  cameraNode.camera.screenPointToRay(px, py, canvas.clientWidth, canvas.clientHeight, ro, rd);
  if (rd.y > -1e-4) return null;
  const t = -ro.y / rd.y;
  return new Vec3(ro.x + rd.x * t, 0, ro.z + rd.z * t);
}
function initInput(): void {
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      pointerCount = touches.size;
      if (pointerCount === 2) {
        controls!.onTouchStart(Array.from(touches.values()));
        dragging = true;
      } else {
        downX = e.clientX; downY = e.clientY; downT = performance.now();
        moved = false; dragging = true;
        controls!.onPointerDown(e.clientX, e.clientY);
      }
    } else {
      downX = e.clientX; downY = e.clientY; downT = performance.now();
      moved = false; dragging = true;
      if (e.button === 0) controls!.onPointerDown(e.clientX, e.clientY);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      if (!touches.has(e.pointerId)) return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointerCount === 2 && dragging) controls!.onTouch(Array.from(touches.values()));
      else if (pointerCount === 1 && dragging) {
        if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) > 9) moved = true;
        if (moved) controls!.onPointerMove(e.clientX, e.clientY);
      }
    } else {
      if (e.buttons) {
        if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
        if (moved && dragging) controls!.onPointerMove(e.clientX, e.clientY);
      } else {
        updateGhost(e.clientX, e.clientY);
      }
    }
  });
  const endPointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      touches.delete(e.pointerId);
      if (pointerCount === 2) {
        if (touches.size < 2) { controls!.onTouchEnd(); pointerCount = touches.size; }
      } else if (pointerCount === 1) {
        pointerCount = 0;
        controls!.onPointerUp();
        dragging = false;
        if (!moved && performance.now() - downT < 400) handleTap(e.clientX, e.clientY);
      }
    } else {
      if (!dragging) return;
      dragging = false;
      if (e.button === 0) {
        controls!.onPointerUp();
        if (!moved && performance.now() - downT < 400) handleTap(e.clientX, e.clientY);
      } else if (e.button === 2) {
        cancelPlacing();
        selectTower(null);
      }
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    controls!.onWheel(e.deltaY, e.deltaMode);
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { cancelPlacing(); selectTower(null); }
  });
}
function handleTap(px: number, py: number): void {
  if (state.phase === 'menu' || state.phase === 'win' || state.phase === 'lose') return;
  const pt = groundPoint(px, py);
  if (!pt) return;
  if (state.placing) {
    let bestPad: Pad | null = null, bd = 1.45;
    for (const p of gamePads) {
      const d = Math.hypot(p.x - pt.x, p.z - pt.z);
      if (d < bd) { bd = d; bestPad = p; }
    }
    if (bestPad) tryPlace(bestPad);
    else spawnFloater(pt.x, 1.2, pt.z, '请点石台', 'hint');
    return;
  }
  let bestT: Tower | null = null, bd = 1.6;
  for (const t of towers) {
    const d = Math.hypot(t.x - pt.x, t.z - pt.z);
    if (d < bd) { bd = d; bestT = t; }
  }
  selectTower(bestT);
}
function tryPlace(pad: Pad): void {
  const def = state.placing;
  if (!def) return;
  if (pad.tower) { spawnFloater(pad.x, 1.4, pad.z, '已被占用', 'hint'); return; }
  if (state.gold < def.cost) { spawnFloater(pad.x, 1.4, pad.z, '金币不足', 'hint'); return; }
  state.gold -= def.cost;
  placeTower(def, pad);
  cancelPlacing();
}
const elGold = document.getElementById('gold')!;
const elLives = document.getElementById('lives')!;
const elWave = document.getElementById('wave')!;
const elWaveBtn = document.getElementById('waveBtn')!;
const elSpeed = document.getElementById('speedBtn')!;
const elCards = document.getElementById('cards')!;
const elPanel = document.getElementById('towerPanel')!;
const elBanner = document.getElementById('banner')!;
const elFps = document.getElementById('fps')!;
const cardEls: Record<string, HTMLElement> = {};
function initCards(): void {
  for (const def of TOWERS) {
    const card = document.createElement('button');
    card.className = 'card';
    card.style.setProperty('--c', def.color);
    card.innerHTML =
      `<span class="dot"></span><span class="cname">${def.name}</span>` +
      `<span class="cost">◈${def.cost}</span><span class="cdesc">${def.desc}</span>`;
    card.addEventListener('click', () => {
      if (state.placing === def) cancelPlacing();
      else { state.placing = def; selectTower(null); refreshCards(); }
    });
    elCards.appendChild(card);
    cardEls[def.key] = card;
  }
}
function refreshCards(): void {
  for (const def of TOWERS) {
    const el = cardEls[def.key];
    el.classList.toggle('sel', state.placing === def);
    el.classList.toggle('poor', state.gold < def.cost);
  }
}
function cancelPlacing(): void { state.placing = null; refreshCards(); hideGhost(); }
function selectTower(t: Tower | null): void {
  state.selected = t;
  elPanel.classList.toggle('show', !!t);
  if (t) renderPanel();
}
function renderPanel(): void {
  const t = state.selected;
  if (!t) return;
  const lv = t.level - 1;
  const upCost = t.level < 3 ? upgradeCost(t.def, t.level) : 0;
  const stats =
    `伤害 ${t.def.dmg[lv]}` +
    (t.def.shardDmg ? ` +弹片${t.def.shardDmg[lv]}×3` : '') +
    (t.def.slow ? ` · 减速${Math.round(t.def.slow[lv] * 100)}%` : '') +
    `　射程 ${t.def.range[lv].toFixed(1)}　攻速 ${(1 / t.def.interval[lv]).toFixed(2)}/s` +
    `　耐久 ${Math.ceil(t.hp)}/${t.maxHp}`;
  const rpCost = t.hp < t.maxHp ? repairCost(t) : 0;
  elPanel.innerHTML =
    `<div class="pTitle" style="--c:${t.def.color}"><b>${t.def.name} · Lv${t.level}</b><span>${t.def.role}</span></div>` +
    `<div class="pStats">${stats}</div>` +
    `<div class="pBtns">` +
    (t.level < 3
      ? `<button id="upBtn" class="pBtn up" ${state.gold < upCost ? 'disabled' : ''}>升级 ◈${upCost}</button>`
      : `<button class="pBtn up" disabled>已满级</button>`) +
    (rpCost > 0
      ? `<button id="rpBtn" class="pBtn up" ${state.gold < rpCost ? 'disabled' : ''}>修理 ◈${rpCost}</button>`
      : '') +
    `<button id="sellBtn" class="pBtn sell">出售 ◈${Math.floor(t.invested * 0.7)}</button>` +
    `</div>`;
  const up = document.getElementById('upBtn');
  if (up) up.addEventListener('click', () => { if (upgradeTower(t)) renderPanel(); });
  const rp = document.getElementById('rpBtn');
  if (rp) rp.addEventListener('click', () => { if (repairTower(t)) renderPanel(); });
  document.getElementById('sellBtn')!.addEventListener('click', () => sellTower(t));
}
elWaveBtn.addEventListener('click', () => { if (state.phase === 'prep') startWave(); });
elSpeed.addEventListener('click', () => {
  state.simSpeed = state.simSpeed === 1 ? 2 : 1;
  elSpeed.textContent = state.simSpeed === 1 ? '⏩ ×1' : '⏩ ×2';
});
let bannerTimer = 0;
function showBanner(text: string, sub: string): void {
  elBanner.innerHTML = `<div class="bT">${text}</div><div class="bS">${sub}</div>`;
  elBanner.classList.remove('show');
  void elBanner.offsetWidth;
  elBanner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => elBanner.classList.remove('show'), 2200);
}
function startWave(): void {
  if (state.phase !== 'prep') return;
  const w = state.wave + 1;
  state.phase = 'wave';
  state.spawnQueue = [];
  let t = 0.3;
  for (const g of WAVES[state.wave]) {
    t += g.delay ?? 0.8;
    for (let i = 0; i < g.n; i++) {
      state.spawnQueue.push({ def: ENEMIES[g.t], at: t });
      t += g.gap;
    }
  }
  state.spawnT = 0;
  const isBoss = WAVES[state.wave].some(g => g.t === 'boss');
  showBanner(`第 ${w} 波`, isBoss ? '⚠ 领主来袭！' : `${state.spawnQueue.length} 个敌人`);
  refreshCards();
}
function endWave(): void {
  state.wave++;
  const bonus = 45 + state.wave * 8;
  state.gold += bonus;
  spawnFloater(gx(12.6), 3.2, gz(7), '+' + bonus, 'gold');
  if (state.wave >= WAVE_TOTAL) {
    state.phase = 'win';
    document.getElementById('endStatsWin')!.textContent =
      `击杀 ${state.kills} 个敌人 · 生命剩余 ${state.lives}`;
    document.getElementById('winOv')!.classList.add('show');
  } else {
    state.phase = 'prep';
    state.prepCd = 8;
  }
  refreshCards();
}
function showLose(): void {
  document.getElementById('endStatsLose')!.textContent =
    `击杀 ${state.kills} 个敌人 · 坚持到第 ${Math.max(1, state.wave)} 波`;
  document.getElementById('loseOv')!.classList.add('show');
}
let ghostPad: Mesh | null = null;
let ghostRing: Mesh | null = null;
let selRing: Mesh | null = null;
function initHelpers(): void {
  ghostPad = flatMesh(GeometryFactory.cylinder(0.9, 0.95, 0.06, 18), matGhostOk, 0.03);
  ghostRing = flatMesh(GeometryFactory.torus(1, 0.05, 8, 44), matGhostOk, 0.05);
  ghostPad.visible = false;
  ghostRing.visible = false;
  selRing = flatMesh(GeometryFactory.torus(1, 0.055, 8, 44), matSelectRing, 0.31);
  selRing.visible = false;
  worldRoot!.addMany(ghostPad, ghostRing, selRing);
}
function updateGhost(px: number, py: number): void {
  if (!state.placing || state.phase === 'menu') { hideGhost(); return; }
  const pt = groundPoint(px, py);
  if (!pt) { hideGhost(); return; }
  let ok = false;
  for (const p of gamePads) {
    if (Math.hypot(p.x - pt.x, p.z - pt.z) < 1.35 && !p.tower) {
      ok = true;
      ghostPad!.transform.position.set(p.x, 0.3, p.z);
      break;
    }
  }
  if (!ok) ghostPad!.transform.position.set(pt.x, 0.03, pt.z);
  const mat = ok ? matGhostOk : matGhostBad;
  ghostPad!.material = mat;
  ghostRing!.material = mat;
  ghostRing!.transform.position.set(ghostPad!.transform.position.x, 0.32, ghostPad!.transform.position.z);
  ghostRing!.transform.setScale(state.placing.range[0], state.placing.range[0], 1);
  ghostPad!.visible = true;
  ghostRing!.visible = true;
}
function hideGhost(): void {
  if (ghostPad) ghostPad.visible = false;
  if (ghostRing) ghostRing.visible = false;
}
const hudCache = { gold: -1, lives: -1, wave: -1, btn: '', fps: '' };
let fpsAcc = 0, fpsN = 0, fpsShow = 0;
function countAlive(): number {
  let n = 0;
  for (const k in enemyPools) for (const e of enemyPools[k]) if (e.active) n++;
  return n;
}
function simStep(dt: number): void {
  if (state.phase === 'wave') {
    state.spawnT += dt;
    while (state.spawnQueue.length && state.spawnQueue[0].at <= state.spawnT) {
      const item = state.spawnQueue.shift()!;
      spawnEnemy(item.def.key, state.wave + 1);
    }
    if (!state.spawnQueue.length && !countAlive()) endWave();
  } else if (state.phase === 'prep' && Number.isFinite(state.prepCd)) {
    state.prepCd -= dt;
    if (state.prepCd <= 0) startWave();
  }
  for (const k in enemyPools) for (const e of enemyPools[k]) {
    if (!e.active) continue;
    let tgt: Tower | null = null;
    for (const t of towers) {
      if (Math.hypot(t.x - e.x, t.z - e.z) < 1.45) { tgt = t; break; }
    }
    if (tgt) {
      e.atkCd -= dt;
      if (e.atkCd <= 0) {
        e.atkCd = 1.0;
        damageTower(tgt, e.def.dmg);
        e.phase += 2;           
      }
      continue;
    }
    const slow = state.simT < e.slowUntil ? 1 - e.slowPct : 1;
    let remain = e.speed * slow * dt;
    while (remain > 0 && e.wp < PATH.length - 1) {
      const a = PATH[e.wp], b = PATH[e.wp + 1];
      const segLen = SEG_LENS[e.wp];
      const along = Math.hypot(e.x - a.x, e.z - a.z);
      const toEnd = segLen - along;
      if (remain < toEnd) {
        e.x += (b.x - a.x) / segLen * remain;
        e.z += (b.z - a.z) / segLen * remain;
        remain = 0;
      } else {
        e.x = b.x; e.z = b.z;
        remain -= toEnd;
        e.wp++;
      }
    }
    if (e.wp >= PATH.length - 1) {
      e.active = false;
      e.root.visible = false;
      state.lives -= e.def.dmg;
      state.flashT = 0.5;
      spawnFloater(gx(12.6), 3.4, gz(7), '-' + e.def.dmg, 'hurt');
      if (state.lives <= 0) {
        state.lives = 0;
        state.phase = 'lose';
        showLose();
      }
      continue;
    }
    e.progress = e.wp + 1 -
      Math.hypot(PATH[e.wp + 1].x - e.x, PATH[e.wp + 1].z - e.z) / SEG_LENS[e.wp];
    const nxt = PATH[e.wp + 1];
    e.root.transform.setEuler(0, Math.atan2(nxt.x - e.x, nxt.z - e.z), 0);
    e.phase += dt * e.speed * 4;
  }
  for (const t of towers) towerAct(t, dt);
  for (const p of projs) updateProj(p, dt, false);
  for (const p of shards) updateProj(p, dt, true);
}
function visualStep(dt: number): void {
  for (const k in enemyPools) for (const e of enemyPools[k]) {
    if (!e.active) continue;
    const bob = Math.abs(Math.sin(e.phase)) * 0.08;
    e.root.transform.position.set(e.x, PATH_TOP + bob, e.z);
    const sq = 1 - Math.sin(e.phase * 2) * 0.05;
    e.body.transform.setScale(1, sq, 1);
    const cam = cameraNode.transform.position;
    e.billboard.transform.setEuler(0, Math.atan2(cam.x - e.x, cam.z - e.z), 0);
    const ratio = Math.max(0, e.hp / e.maxHp);
    if (ratio < 0.999) {
      const hw = e.def.size * 1.1;
      e.hpfg.transform.setScale(ratio, 1, 1);
      e.hpfg.transform.position.x = -(1 - ratio) * hw / 2;
    } else {
      e.hpfg.transform.setScale(0.001, 1, 1);
    }
  }
  for (const f of fxPool) {
    if (!f.active) continue;
    f.life += dt;
    const k = f.life / f.max;
    if (k >= 1) { f.active = false; f.mesh.visible = false; continue; }
    const m = f.mat as any;
    if (f.kind === 'beam') m.opacity = 0.9 * (1 - k);
    else if (f.kind === 'ring') {
      const s = 0.4 + k * f.range * 1.02;
      f.mesh.transform.setScale(s, s, s);
      m.opacity = 0.8 * (1 - k);
    } else {
      const s = 0.3 + k * 1.2;
      f.mesh.transform.setScale(s, s, s);
      m.opacity = 0.9 * (1 - k);
    }
  }
  const ANIM_DUR: Record<string, number> = { attack: 0.45, skill: 0.6, ult: 0.8, guard: 0.7, hit: 0.35 };
  const cam = cameraNode.transform.position;
  for (const t of towers) {
    const bob = t.def.key === 'spirit' ? Math.sin(state.simT * 2 + t.z) * 0.06 : 0;
    let px = t.x, py = PAD_TOP + bob, pz = t.z;
    let yaw = t.yaw, sx = 1, sy = 1, sz = 1;
    if (t.anim) {
      t.anim.t += dt;
      const dur = ANIM_DUR[t.anim.type];
      const kk = Math.min(1, t.anim.t / dur);
      if (kk >= 1) t.anim = null;
      else {
        const c = Math.sin(Math.PI * kk);
        if (t.anim.type === 'attack') {
          const l = c * 0.32;
          px += Math.sin(yaw) * l; pz += Math.cos(yaw) * l;
          sy = 1 - c * 0.06;
        } else if (t.anim.type === 'skill') {
          yaw += kk * Math.PI * 2;
          sx = sz = 1 + c * 0.12; sy = 1 + c * 0.05;
        } else if (t.anim.type === 'ult') {
          py += Math.sin(Math.PI * kk) * 0.85;
          if (kk > 0.82) { sy = 0.82; sx = sz = 1.15; }
        } else if (t.anim.type === 'guard') {
          sy = 1 - c * 0.22; sx = sz = 1 + c * 0.14; py -= c * 0.16;
        } else {
          const sh = Math.sin(kk * Math.PI * 6) * 0.06 * (1 - kk);
          px += sh;
        }
      }
    }
    t.root.transform.position.set(px, py, pz);
    t.root.transform.setEuler(0, yaw, 0);
    t.root.transform.setScale(sx, sy, sz);
    if (t.auraRing) {
      t.auraRing.transform.rotateY(dt * 0.6);
      if (t.auraMat) t.auraMat.opacity = 0.22 + Math.sin(state.simT * 2.4 + t.x) * 0.08;
    }
    const ratio = Math.max(0, t.hp / t.maxHp);
    t.hpBill.visible = ratio < 0.999;
    if (t.hpBill.visible) {
      t.hpBill.transform.setEuler(0, Math.atan2(cam.x - t.x, cam.z - t.z), 0);
      t.hpfg.transform.setScale(ratio, 1, 1);
      t.hpfg.transform.position.x = -(1 - ratio) * t.hpHw / 2;
    }
  }
  if (state.flashT > 0) {
    state.flashT -= dt;
    baseFlagMat.emissiveIntensity = 1.6;
  } else baseFlagMat.emissiveIntensity = 0.3;
  if (state.selected && selRing) {
    selRing.visible = true;
    selRing.transform.position.set(state.selected.x, PAD_TOP + 0.07, state.selected.z);
    const r = state.selected.def.range[state.selected.level - 1];
    selRing.transform.setScale(r, r, 1);
  } else if (selRing) selRing.visible = false;
  for (const f of floaters) {
    if (f.life <= 0) continue;
    f.t += dt;
    f.life -= dt;
    if (f.life <= 0) { f.el.style.display = 'none'; continue; }
    const p = projectToScreen(f.x, f.y + f.t * 1.1, f.z);
    if (!p) { f.el.style.display = 'none'; continue; }
    f.el.style.display = 'block';
    f.el.style.transform = `translate(-50%,-50%) translate(${p.px}px,${p.py}px)`;
    f.el.style.opacity = String(Math.min(1, f.life * 2));
  }
}
function syncHud(): void {
  if (hudCache.gold !== state.gold) {
    hudCache.gold = state.gold;
    elGold.textContent = String(state.gold);
    refreshCards();
    if (state.selected) renderPanel();
  }
  if (hudCache.lives !== state.lives) { hudCache.lives = state.lives; elLives.textContent = String(state.lives); }
  const waveDisp = state.phase === 'wave' ? state.wave + 1 : state.wave;
  if (hudCache.wave !== waveDisp) { hudCache.wave = waveDisp; elWave.textContent = `${waveDisp}/${WAVE_TOTAL}`; }
  let btn = '';
  if (state.phase === 'prep') {
    btn = Number.isFinite(state.prepCd) && state.prepCd < 90
      ? `▶ 第 ${state.wave + 1} 波（${Math.ceil(state.prepCd)}s）`
      : `▶ 开始第 ${state.wave + 1} 波`;
  } else if (state.phase === 'wave') {
    btn = `⚔ 战斗中 · 剩余 ${countAlive() + state.spawnQueue.length}`;
  }
  if (btn !== hudCache.btn) { hudCache.btn = btn; elWaveBtn.textContent = btn; }
  const fps = fpsShow + ' FPS';
  if (fps !== hudCache.fps) { hudCache.fps = fps; elFps.textContent = fps; }
}
async function boot(): Promise<void> {
  await engine.init();
  engine.world.clearColor = Color.fromString('#bfe7f7');
  cameraNode = engine.createDefaultScene({
    fov: 46, near: 0.5, far: 260,
    position: new Vec3(-14, 20, 22),
    target: new Vec3(0, 0, 0.5)
  });
  engine.world.ambientIntensity = 0.5;
  worldRoot = engine.world.root;
  controls = new OrbitControls(cameraNode, {
    target: new Vec3(0, 0.4, 0.5),
    distance: 27,
    azimuth: 0.5,
    polar: 1.02,
    minDistance: 12,
    maxDistance: 46,
    minPolar: 0.35,
    maxPolar: 1.4
  });
  buildWorld();
  initPools();
  initHelpers();
  initInput();
  initCards();
  for (let i = 0; i < 12; i++) enemyPools.slime.push(makeEnemy(ENEMIES.slime));
  for (let i = 0; i < 10; i++) enemyPools.runner.push(makeEnemy(ENEMIES.runner));
  for (let i = 0; i < 8; i++) enemyPools.brute.push(makeEnemy(ENEMIES.brute));
  for (let i = 0; i < 3; i++) enemyPools.boss.push(makeEnemy(ENEMIES.boss));
  engine.onUpdate((rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    controls!.update(dt);
    fpsAcc += rawDt; fpsN++;
    if (fpsAcc >= 0.5) { fpsShow = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
    const playing = state.phase === 'prep' || state.phase === 'wave';
    if (playing) {
      const sdt = dt * state.simSpeed;
      state.simT += sdt;
      simStep(sdt);
    }
    visualStep(dt);
    syncHud();
  });
  const loadEl = document.getElementById('loadState')!;
  try {
    loadEl.textContent = '正在召唤角色…';
    const jobs: Array<Promise<void>> = [];
    const defs: Record<string, [string, number, string]> = {
      observer: ['./assets/td/observer.glb', 1.95, '#3ce6cf'],
      spirit: ['./assets/td/spirit.glb', 1.5, '#a98bff'],
      guardian: ['./assets/td/guardian.glb', 1.8, '#e8a45c'],
      splitter: ['./assets/td/splitter.glb', 1.75, '#ff7d5c']
    };
    for (const [k, [url, h, c]] of Object.entries(defs)) {
      jobs.push(loadCharacter(url, h, c).then((n) => { charProtos[k] = n; }));
    }
    await Promise.all(jobs);
    loadEl.textContent = '角色就绪 ✓';
  } catch (err) {
    console.error(err);
    loadEl.textContent = '角色加载失败（使用占位模型）';
  }
  engine.start();
}
document.getElementById('startBtn')!.addEventListener('click', () => {
  document.getElementById('introOv')!.classList.add('hide');
  state.phase = 'prep';
  state.prepCd = Infinity;               
  refreshCards();
});
document.getElementById('againBtn')!.addEventListener('click', () => location.reload());
document.getElementById('retryBtn')!.addEventListener('click', () => location.reload());
(window as any).__td = {
  state,
  towers,
  pads: () => gamePads,
  buildAt: (i: number, defIdx = 0) => {
    const p = gamePads[i];
    if (p && !p.tower) { state.placing = TOWERS[defIdx]; tryPlace(p); }
  },
  startWave
};
boot();
