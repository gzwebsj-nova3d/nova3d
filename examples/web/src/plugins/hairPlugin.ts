import { Color, Geometry, Material, Mesh } from '@nova3d/engine';
export type HairMode = 'hair' | 'fur' | 'fiber';
export interface HairPluginOptions {
  mount: HTMLElement;
  addMesh: (mesh: Mesh) => void;
  getAnchor: () => { x: number; y: number; z: number };
  getRadius: () => number;
}
export interface HairPlugin {
  id: 'hair';
  activeMode: () => HairMode | null;
  setMode: (mode: HairMode | null) => void;
  update: (deltaTime: number) => void;
  dispose: () => void;
}
interface ModeSpec {
  id: HairMode;
  label: string;
  color: string;
  emissive: string;
  count: number;
  segments: number;
}
const MODES: ModeSpec[] = [
  { id: 'hair', label: '头发', color: '#E8C27A', emissive: '#8A5A1E', count: 220, segments: 9 },
  { id: 'fur', label: '毛发', color: '#DDE7F0', emissive: '#456080', count: 380, segments: 5 },
  { id: 'fiber', label: '细线', color: '#8FE3FF', emissive: '#2BE3F2', count: 150, segments: 13 }
];
const TAU = Math.PI * 2;
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function normalize(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}
function buildStrandGeometry(points: number[][], segments: number): Geometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const strand of points) {
    const base = positions.length / 3;
    for (let index = 0; index < strand.length / 3; index++) {
      positions.push(strand[index * 3], strand[index * 3 + 1], strand[index * 3 + 2]);
      normals.push(0, 1, 0);
      uvs.push(index / segments, 0);
      if (index > 0) indices.push(base + index - 1, base + index);
    }
  }
  return new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array(positions) },
      normal: { size: 3, data: new Float32Array(normals) },
      uv: { size: 2, data: new Float32Array(uvs) }
    },
    indices: new Uint32Array(indices),
    drawMode: 'lines'
  });
}
function buildHair(radius: number): Geometry {
  const random = createRandom(0x51ed270b);
  const strands: number[][] = [];
  for (let i = 0; i < MODES[0].count; i++) {
    const angle = random() * TAU;
    const ring = 0.32 * radius * (0.45 + random() * 0.55);
    const startX = Math.cos(angle) * ring;
    const startZ = Math.sin(angle) * ring;
    let x = startX;
    let y = 0.58 * radius + (random() - 0.5) * 0.16 * radius;
    let z = startZ;
    let [dx, dy, dz] = normalize(startX * 0.35, -1, startZ * 0.35);
    const length = (0.9 + random() * 0.7) * radius;
    const step = length / MODES[0].segments;
    const strand: number[] = [x, y, z];
    for (let k = 0; k < MODES[0].segments; k++) {
      dx += Math.sin(k * 1.3 + angle) * 0.08;
      dz += Math.cos(k * 1.1 + angle) * 0.08;
      dy -= 0.015;
      [dx, dy, dz] = normalize(dx, dy, dz);
      x += dx * step;
      y += dy * step;
      z += dz * step;
      strand.push(x, y, z);
    }
    strands.push(strand);
  }
  return buildStrandGeometry(strands, MODES[0].segments);
}
function buildFur(radius: number): Geometry {
  const random = createRandom(0x9e3779b9);
  const strands: number[][] = [];
  const centerY = 0.3 * radius;
  for (let i = 0; i < MODES[1].count; i++) {
    const angle = random() * TAU;
    const cosPhi = random() * 2 - 1;
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
    const shell = (0.55 + random() * 0.45) * radius;
    const px = shell * sinPhi * Math.cos(angle);
    const py = centerY + shell * cosPhi * 0.65;
    const pz = shell * sinPhi * Math.sin(angle);
    let [dx, dy, dz] = normalize(
      px + (random() - 0.5) * 0.4,
      py - centerY + (random() - 0.5) * 0.4,
      pz + (random() - 0.5) * 0.4
    );
    const length = (0.16 + random() * 0.22) * radius;
    const step = length / MODES[1].segments;
    let x = px;
    let y = py;
    let z = pz;
    const strand: number[] = [x, y, z];
    for (let k = 0; k < MODES[1].segments; k++) {
      dx += (random() - 0.5) * 0.12;
      dy += (random() - 0.5) * 0.12;
      dz += (random() - 0.5) * 0.12;
      [dx, dy, dz] = normalize(dx, dy, dz);
      x += dx * step;
      y += dy * step;
      z += dz * step;
      strand.push(x, y, z);
    }
    strands.push(strand);
  }
  return buildStrandGeometry(strands, MODES[1].segments);
}
function buildFiber(radius: number): Geometry {
  const random = createRandom(0x2545f491);
  const strands: number[][] = [];
  const centerY = 0.2 * radius;
  for (let i = 0; i < MODES[2].count; i++) {
    const angle = random() * TAU;
    const spread = 0.4 * radius * Math.sqrt(random());
    let x = Math.cos(angle) * spread;
    let y = centerY + (random() - 0.5) * 0.5 * radius;
    let z = Math.sin(angle) * spread;
    let [dx, dy, dz] = normalize(random() - 0.5, 0.2 + random() * 0.5, random() - 0.5);
    const length = (1.0 + random() * 0.9) * radius;
    const step = length / MODES[2].segments;
    const strand: number[] = [x, y, z];
    for (let k = 0; k < MODES[2].segments; k++) {
      const spin = 0.22;
      const nx = dx * Math.cos(spin) - dz * Math.sin(spin);
      const nz = dx * Math.sin(spin) + dz * Math.cos(spin);
      dx = nx;
      dz = nz;
      dy += 0.03;
      [dx, dy, dz] = normalize(dx, dy, dz);
      x += dx * step;
      y += dy * step;
      z += dz * step;
      strand.push(x, y, z);
    }
    strands.push(strand);
  }
  return buildStrandGeometry(strands, MODES[2].segments);
}
export function installHairPlugin(options: HairPluginOptions): HairPlugin {
  let active: HairMode | null = null;
  let time = 0;
  const buttons = new Map<HairMode, HTMLButtonElement>();
  const meshes = new Map<HairMode, Mesh>();
  for (const spec of MODES) {
    const material = new Material({
      name: `Hair_${spec.id}`,
      baseColor: spec.color,
      metallic: 0,
      roughness: 0.85
    });
    material.emissive.copy(Color.fromString(spec.emissive));
    material.emissiveIntensity = 0.9;
    material.opacity = spec.id === 'fiber' ? 0.75 : 0.92;
    material.alphaMode = 'blend';
    material.depthWrite = false;
    material.markDirty();
    const mesh = new Mesh(new Geometry({ attributes: { position: { size: 3, data: new Float32Array(0) } } }), material, `Hair_${spec.id}`);
    mesh.visible = false;
    mesh.renderOrder = 4;
    options.addMesh(mesh);
    meshes.set(spec.id, mesh);
    const button = document.createElement('button');
    button.id = `hair-mode-${spec.id}`;
    button.type = 'button';
    button.className = 'mini-btn';
    button.textContent = spec.label;
    button.addEventListener('click', () => setMode(active === spec.id ? null : spec.id));
    options.mount.append(button);
    buttons.set(spec.id, button);
  }
  for (const spec of MODES) rebuild(spec.id);
  function rebuild(mode: HairMode): void {
    const radius = Math.max(1.2, options.getRadius());
    const geometry = mode === 'hair'
      ? buildHair(radius)
      : mode === 'fur'
        ? buildFur(radius)
        : buildFiber(radius);
    const mesh = meshes.get(mode);
    if (!mesh) return;
    mesh.geometry = geometry;
    const anchor = options.getAnchor();
    mesh.transform.position.set(anchor.x, anchor.y, anchor.z);
    mesh.transform.markDirty();
  }
  function setMode(mode: HairMode | null): void {
    active = mode;
    for (const spec of MODES) {
      const enabled = mode === spec.id;
      const mesh = meshes.get(spec.id);
      if (mesh) mesh.visible = enabled;
      buttons.get(spec.id)?.classList.toggle('active', enabled);
      if (enabled) rebuild(spec.id);
    }
    if (mode) time = 0;
  }
  function update(deltaTime: number): void {
    if (!active) return;
    time += deltaTime;
    const mesh = meshes.get(active);
    if (!mesh) return;
    mesh.transform.setEuler(0, Math.sin(time * 0.6) * 2.2, Math.sin(time * 0.45) * 1.2);
    mesh.transform.markDirty();
  }
  return {
    id: 'hair',
    activeMode: () => active,
    setMode,
    update,
    dispose: () => {
      for (const mesh of meshes.values()) mesh.visible = false;
      for (const button of buttons.values()) button.remove();
    }
  };
}
