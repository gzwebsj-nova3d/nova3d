import { Color, Geometry, Material, Mesh } from '@nova3d/engine';
import {
  field,
  graphs,
  ops,
  type Field,
  type Edges,
  type EvolveStep
} from '@nova3d/xiaomo/spatial';
export type PointCloudMode = 'model' | 'nebula' | 'sandbox';
export interface PointCloudFxOptions {
  mount: HTMLElement;
  addMesh: (mesh: Mesh) => void;
  getAnchor: () => { x: number; y: number; z: number };
  getRadius: () => number;
}
export interface PointCloudFxStats {
  mode: PointCloudMode | null;
  enabled: boolean;
  points: number;
  edges: number;
  energy: number;
  maxDelta: number;
  frames: number;
  kappa: number;
  mu: number;
  pointSize: number;
}
export interface SandboxCloudPayload {
  before: number[];
  after: number[];
  edges?: number;
  mode?: 'smooth' | 'denoise';
}
interface ModeSpec {
  id: PointCloudMode;
  label: string;
  color: string;
  emissive: string;
  pointSize: number;
  count: number;
  kappa: number;
  mu: number;
}
const MODES: ModeSpec[] = [
  { id: 'model', label: '模型点云', color: '#CFE8FF', emissive: '#2BE3F2', pointSize: 6, count: 3200, kappa: 2.2, mu: 1.4 },
  { id: 'nebula', label: '流光点云', color: '#BFE6FF', emissive: '#5B8CFF', pointSize: 5, count: 2600, kappa: 2.8, mu: 1.0 },
  { id: 'sandbox', label: '沙盒点云', color: '#E6D6FF', emissive: '#9B5BFF', pointSize: 7, count: 1200, kappa: 1.6, mu: 2.2 }
];
const TAU = Math.PI * 2;
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
interface MeshRef {
  mesh: any;
  geometry: any;
  posAttr: any;
  position: Float32Array;
  stride: number;
  offset: number;
  vertexCount: number;
}
function pickMesh(): MeshRef | null {
  const nova = (window as any).nova;
  const root = nova?.activeModel?.root || nova?.engine?.world?.root;
  if (!root || typeof root.traverse !== 'function') return null;
  let best: MeshRef | null = null;
  root.traverse((node: any) => {
    if (!node || node.visible === false || !node.geometry?.data?.attributes?.position) return;
    if (node.userData?.isPointCloudFX) return;
    const attr = node.geometry.data.attributes.position;
    if (!attr.data || attr.data.length < 9) return;
    const size = attr.size || 3;
    const stride = attr.stride ? attr.stride / 4 : size;
    const offset = attr.offset ? attr.offset / 4 : 0;
    const vertexCount = node.geometry.vertexCount ?? Math.floor((attr.data.length - offset) / stride);
    if (vertexCount < 3) return;
    if (!best || vertexCount > best.vertexCount) {
      best = { mesh: node, geometry: node.geometry, posAttr: attr, position: attr.data as Float32Array, stride, offset, vertexCount };
    }
  });
  return best;
}
function modelBounds(m: MeshRef): { cx: number; cy: number; cz: number; radius: number } {
  let cx = 0, cy = 0, cz = 0;
  const sample = Math.min(m.vertexCount, 6000);
  const step = Math.max(1, Math.floor(m.vertexCount / sample));
  let n = 0;
  for (let i = 0; i < m.vertexCount; i += step) {
    const b = m.offset + i * m.stride;
    cx += m.position[b]; cy += m.position[b + 1]; cz += m.position[b + 2]; n++;
  }
  cx /= n; cy /= n; cz /= n;
  let maxR = 0;
  for (let i = 0; i < m.vertexCount; i += step) {
    const b = m.offset + i * m.stride;
    const dx = m.position[b] - cx, dy = m.position[b + 1] - cy, dz = m.position[b + 2] - cz;
    const r = dx * dx + dy * dy + dz * dz;
    if (r > maxR) maxR = r;
  }
  return { cx, cy, cz, radius: Math.sqrt(maxR) || 1 };
}
function hsl(h: number, s: number, l: number): [number, number, number] {
  const f = (n: number): number => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}
export function installPointCloudFxPlugin(options: PointCloudFxOptions): {
  id: 'pointcloud-fx';
  activeMode: () => PointCloudMode | null;
  setMode: (mode: PointCloudMode | null) => void;
  pushSandboxCloud: (payload: SandboxCloudPayload) => void;
  update: (deltaTime: number) => void;
  stats: () => PointCloudFxStats;
  dispose: () => void;
} {
  let activeMode: PointCloudMode | null = null;
  let time = 0;
  let frames = 0;
  let energy = 0;
  let lastMaxDelta = 0;
  const material = new Material({
    name: 'PointCloudFX',
    type: 'pointcloud',
    baseColor: '#FFFFFF',
    emissive: '#2BE3F2',
    emissiveIntensity: 0.55,
    opacity: 0.95,
    alphaMode: 'blend',
    depthWrite: false,
    lit: false,
    pointSize: 6
  });
  material.uniforms.uPointScale = 14;
  let geometry = new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array([0, 0, 0]) },
      color: { size: 3, data: new Float32Array([1, 1, 1]) }
    },
    drawMode: 'points'
  });
  const mesh = new Mesh(geometry, material, 'PointCloudFX');
  (mesh as any).userData = { ...((mesh as any).userData || {}), isPointCloudFX: true };
  mesh.visible = false;
  options.addMesh(mesh);
  let N = 0;
  let X: Field = field(0, 3);
  let edges: Edges = { from: new Int32Array(0), to: new Int32Array(0), count: 0 };
  let basePositions: Float32Array = new Float32Array(0);                         
  let colorData: Float32Array = new Float32Array(0);
  let phase: Float32Array = new Float32Array(0);
  let anchorBase = { x: 0, y: 0, z: 0, radius: 2 };
  let savedMesh: MeshRef | null = null;
  let savedVisible = true;
  let sandboxPayload: SandboxCloudPayload | null = null;
  let spec: ModeSpec = MODES[0];
  const buttons: HTMLButtonElement[] = [];
  for (const m of MODES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mini-btn';
    button.dataset.pointcloud = m.id;
    button.textContent = m.label;
    button.title = `点云特效：${m.label}（kNN 图耦合演化）`;
    button.addEventListener('click', () => setMode(activeMode === m.id ? null : m.id));
    options.mount.append(button);
    buttons.push(button);
  }
  function syncButtons(): void {
    for (const b of buttons) b.classList.toggle('active', b.dataset.pointcloud === activeMode);
  }
  function restoreModel(): void {
    if (savedMesh) {
      savedMesh.mesh.visible = savedVisible;
      savedMesh = null;
    }
  }
  function buildModelCloud(): void {
    const ref = pickMesh();
    N = Math.min(spec.count, ref ? ref.vertexCount : spec.count);
    if (ref && N > 3) {
      const bounds = modelBounds(ref);
      anchorBase = { x: bounds.cx, y: bounds.cy, z: bounds.cz, radius: bounds.radius };
      basePositions = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const vi = Math.min(ref.vertexCount - 1, Math.floor(i * ref.vertexCount / N));
        const b = ref.offset + vi * ref.stride;
        basePositions[i * 3] = ref.position[b];
        basePositions[i * 3 + 1] = ref.position[b + 1];
        basePositions[i * 3 + 2] = ref.position[b + 2];
      }
      savedMesh = ref;
      savedVisible = ref.mesh.visible !== false;
      ref.mesh.visible = false;
    } else {
      buildNebulaCloud(anchorBase.radius);
    }
  }
  function buildNebulaCloud(radius?: number): void {
    const r = radius ?? Math.max(1.4, options.getRadius());
    const anchor = options.getAnchor();
    anchorBase = { x: anchor.x, y: anchor.y, z: anchor.z, radius: r };
    N = spec.count;
    basePositions = new Float32Array(N * 3);
    const random = createRandom(0x9e3779b9);
    for (let i = 0; i < N; i++) {
      const u = random() * 2 - 1;
      const t = random() * TAU;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const shell = r * (0.42 + random() * 0.75);
      const swirl = t + u * 1.4;
      basePositions[i * 3] = anchor.x + Math.cos(swirl) * s * shell;
      basePositions[i * 3 + 1] = anchor.y + u * shell * 0.72;
      basePositions[i * 3 + 2] = anchor.z + Math.sin(swirl) * s * shell;
    }
  }
  function buildSandboxCloud(): void {
    const p = sandboxPayload;
    const src = p && p.before && p.before.length >= 9 ? p.before : null;
    if (src) {
      N = Math.min(spec.count, Math.floor(src.length / 3));
      basePositions = new Float32Array(N * 3);
      for (let i = 0; i < N * 3; i++) basePositions[i] = src[i];
    } else {
      buildNebulaCloud();
    }
  }
  function buildGeometry(): void {
    const positions = new Float32Array(N * 3);
    colorData = new Float32Array(N * 3);
    phase = new Float32Array(N);
    positions.set(basePositions);
    for (let i = 0; i < N; i++) {
      const t = i / Math.max(1, N - 1);
      const [r, g, b] = hsl(0.52 + t * 0.16, 0.75, 0.68);
      colorData[i * 3] = r; colorData[i * 3 + 1] = g; colorData[i * 3 + 2] = b;
      phase[i] = (i * 0.6180339887) % 1;
    }
    const next = new Geometry({
      attributes: {
        position: { size: 3, data: positions },
        color: { size: 3, data: colorData }
      },
      drawMode: 'points'
    });
    geometry = next;
    (mesh as any).geometry = geometry;
    X = field(N, 3);
    X.data.set(Float64Array.from(positions));
  }
  function setMode(mode: PointCloudMode | null): void {
    restoreModel();
    if (!mode) {
      activeMode = null;
      mesh.visible = false;
      syncButtons();
      return;
    }
    spec = MODES.find((m) => m.id === mode) ?? MODES[0];
    time = 0; frames = 0; energy = 0; lastMaxDelta = 0;
    if (mode === 'model') buildModelCloud();
    else if (mode === 'sandbox') buildSandboxCloud();
    else buildNebulaCloud();
    buildGeometry();
    edges = graphs.knnGraph(X, mode === 'model' ? 6 : 8);
    material.pointSize = spec.pointSize;
    material.emissive.copy(Color.fromString(spec.emissive));
    material.emissiveIntensity = 0.55;
    material.uniforms.uPointScale = 14;
    material.markDirty();
    activeMode = mode;
    mesh.visible = true;
    syncButtons();
  }
  function pushSandboxCloud(payload: SandboxCloudPayload): void {
    sandboxPayload = payload;
    setMode('sandbox');
  }
  function targetField(): Field {
    const target = field(N, 3);
    const a = anchorBase;
    if (activeMode === 'model') {
      target.data.set(Float64Array.from(basePositions));
      const breath = Math.sin(time * 1.3) * a.radius * 0.012;
      for (let i = 0; i < N; i++) {
        const dx = basePositions[i * 3] - a.x;
        const dy = basePositions[i * 3 + 1] - a.y;
        const dz = basePositions[i * 3 + 2] - a.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        target.data[i * 3] += (dx / len) * breath;
        target.data[i * 3 + 1] += (dy / len) * breath;
        target.data[i * 3 + 2] += (dz / len) * breath;
      }
    } else if (activeMode === 'sandbox' && sandboxPayload?.after && sandboxPayload.after.length >= N * 3) {
      const after = sandboxPayload.after;
      const blend = Math.min(1, frames / 45);
      for (let i = 0; i < N * 3; i++) {
        target.data[i] = basePositions[i] * (1 - blend) + after[i] * blend;
      }
    } else {
      for (let i = 0; i < N; i++) {
        const ph = phase[i];
        const orbit = time * (0.12 + ph * 0.18) + ph * TAU;
        const rise = ((time * 0.06 + ph) % 1);
        const shell = a.radius * (0.4 + ph * 0.7);
        target.data[i * 3] = a.x + Math.cos(orbit) * shell;
        target.data[i * 3 + 1] = a.y + (rise - 0.5) * a.radius * 1.5 + Math.sin(time + ph * 9) * a.radius * 0.04;
        target.data[i * 3 + 2] = a.z + Math.sin(orbit) * shell;
      }
    }
    return target;
  }
  function update(deltaTime: number): void {
    if (!activeMode) return;
    time += Math.min(0.05, deltaTime);
    const target = targetField();
    const dt = Math.max(0.016, Math.min(0.05, deltaTime * 2.5));
    const before = X.data.slice();
    let stepEnergy = 0;
    let maxDelta = 0;
    const res = ops.evolve(X, edges, {
      steps: 1,
      kappa: spec.kappa,
      mu: spec.mu,
      anchor: target,
      dt,
      observer: (info: EvolveStep) => { stepEnergy = info.energy; maxDelta = info.maxDelta; }
    });
    X = res.X;
    energy = stepEnergy;
    lastMaxDelta = maxDelta;
    const attr = geometry.data.attributes.position!;
    const positions = attr.data as Float32Array;
    for (let i = 0; i < N; i++) {
      positions[i * 3] = X.data[i * 3];
      positions[i * 3 + 1] = X.data[i * 3 + 1];
      positions[i * 3 + 2] = X.data[i * 3 + 2];
      const flick = 0.72 + 0.28 * Math.sin(time * 2.2 + phase[i] * TAU);
      const t = i / Math.max(1, N - 1);
      const [r, g, b] = hsl(0.52 + t * 0.16, 0.75, 0.62 * flick);
      colorData[i * 3] = r; colorData[i * 3 + 1] = g; colorData[i * 3 + 2] = b;
    }
    geometry.markDirty();
    frames++;
    void before;
  }
  function stats(): PointCloudFxStats {
    return {
      mode: activeMode,
      enabled: activeMode !== null,
      points: N,
      edges: Math.floor(edges.count / 2),
      energy,
      maxDelta: lastMaxDelta,
      frames,
      kappa: spec.kappa,
      mu: spec.mu,
      pointSize: material.pointSize
    };
  }
  return {
    id: 'pointcloud-fx',
    activeMode: () => activeMode,
    setMode,
    pushSandboxCloud,
    update,
    stats,
    dispose: () => {
      restoreModel();
      for (const b of buttons) b.remove();
      mesh.visible = false;
    }
  };
}
