import {
  GeometryFactory,
  Mat4,
  Material,
  Mesh,
  Ray,
  Vec3,
  type Engine,
  type Node
} from '@nova3d/engine';
export type SculptBrushMode = 'grab' | 'smooth' | 'inflate' | 'twist' | 'jelly';
export const SCULPT_BRUSH_LABELS: Record<SculptBrushMode, string> = {
  grab: '拖拽',
  smooth: '平滑',
  inflate: '膨胀',
  twist: '扭转',
  jelly: '果冻'
};
export interface SculptBrushOptions {
  engine: Engine;
  canvas: HTMLCanvasElement;
  sceneRoot: Node;
  getActiveModelRoot: () => Node | null;
  controls: { enabled: boolean };
  notify: (message: string, isError?: boolean) => void;
  onActiveChanged?: (active: boolean) => void;
}
interface MeshRef {
  node: Mesh;
  geometry: any;
  posAttr: any;
  position: Float32Array;
  stride: number;
  offset: number;
  vertexCount: number;
  triangleCount: number;
}
interface Prepared {
  mesh: MeshRef;
  orig: Float32Array;
  normals: Float32Array;
  hash: SpatialHash;
  radius: number;
  min: [number, number, number];
  max: [number, number, number];
}
interface JellyBlob {
  indices: Int32Array;
  neighbors: Int32Array;
  rest: Float32Array;
  target: Float32Array;
  vel: Float32Array;
  velScratch: Float32Array;
  maxV: number;
}
interface StrokeUndoEntry {
  label: string;
  indices: Int32Array;
  before: Float32Array;
}
interface Stroke {
  active: boolean;
  hit0: Vec3;
  axis: Vec3;
  center: Vec3;
  indices: Int32Array;
  weights: Float32Array;
  neighbors: Int32Array;
  starts: Float32Array;
  delta: Vec3;
  totalTwist: number;
  blob: JellyBlob | null;
}
const CURSOR_SEGMENTS = 32;
const KNN_K = 6;
const MAX_UNDO = 32;
const SETTLE_RATIO = 0.004;
const CURSOR_COLOR = '#37e6c3';
function overlayLineMaterial(color: string, opacity = 1): Material {
  return new Material({
    name: 'SculptCursor',
    type: 'overlay',
    baseColor: color,
    side: 'double',
    depthTest: false,
    depthWrite: false,
    opacity,
    pointSize: 4
  });
}
function pickMesh(root: Node | null): MeshRef | null {
  if (!root || typeof root.traverse !== 'function') return null;
  let best: MeshRef | null = null;
  let fallback: MeshRef | null = null;
  root.traverse((node: any) => {
    if (!node || node.visible === false) return;
    if (!node.geometry?.data?.attributes?.position) return;
    const attr = node.geometry.data.attributes.position;
    if (!attr.data || attr.data.length < 9) return;
    const mode = node.geometry.data.drawMode;
    if (mode === 'lines' || mode === 'points') return;
    const idx = node.geometry.data.indices;
    if (!idx || idx.length < 3) return;
    if (typeof node.name === 'string' && node.name.startsWith('ContactShadow')) return;
    const size = attr.size || 3;
    const stride = attr.stride ? attr.stride / 4 : size;
    const offset = attr.offset ? attr.offset / 4 : 0;
    const vertexCount = node.geometry.vertexCount ?? Math.floor((attr.data.length - offset) / stride);
    if (vertexCount < 3) return;
    const candidate: MeshRef = {
      node,
      geometry: node.geometry,
      posAttr: attr,
      position: attr.data as Float32Array,
      stride,
      offset,
      vertexCount,
      triangleCount: Math.floor(idx.length / 3)
    };
    if (!fallback || vertexCount > fallback.vertexCount) fallback = candidate;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    const position = candidate.position;
    const count = Math.min(vertexCount, 65536);
    for (let i = 0; i < count; i++) {
      const b = offset + i * stride;
      const x = position[b], y = position[b + 1], z = position[b + 2];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
    const ex = maxX - minX, ey = maxY - minY, ez = maxZ - minZ;
    const maxExtent = Math.max(ex, ey, ez, 1e-6);
    const minExtent = Math.max(Math.min(ex, ey, ez), 0);
    if (minExtent / maxExtent < 0.02) return;
    if (!best || vertexCount > best.vertexCount) best = candidate;
  });
  return best ?? fallback;
}
class SpatialHash {
  readonly cell: number;
  private readonly ox: number;
  private readonly oy: number;
  private readonly oz: number;
  private readonly nx: number;
  private readonly ny: number;
  private readonly nz: number;
  private readonly start: Int32Array;
  private readonly items: Int32Array;
  private readonly position: Float32Array;
  private readonly stride: number;
  private readonly offset: number;
  constructor(position: Float32Array, offset: number, stride: number, count: number, perCell = 6) {
    this.position = position;
    this.stride = stride;
    this.offset = offset;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < count; i++) {
      const b = offset + i * stride;
      const x = position[b], y = position[b + 1], z = position[b + 2];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
    if (!isFinite(minX) || maxX <= minX) { maxX = minX + 1; maxY = minY + 1; maxZ = minZ + 1; }
    const ex = maxX - minX, ey = maxY - minY, ez = maxZ - minZ;
    const gridN = Math.max(2, Math.ceil(Math.cbrt(Math.max(1, count) / perCell)));
    const maxExtent = Math.max(ex, ey, ez, 1e-5);
    const cell = maxExtent / gridN;
    const nx = Math.max(1, Math.ceil(ex / cell) + 1);
    const ny = Math.max(1, Math.ceil(ey / cell) + 1);
    const nz = Math.max(1, Math.ceil(ez / cell) + 1);
    this.cell = cell;
    this.ox = minX - cell * 0.5;
    this.oy = minY - cell * 0.5;
    this.oz = minZ - cell * 0.5;
    this.nx = nx;
    this.ny = ny;
    this.nz = nz;
    const total = nx * ny * nz;
    this.start = new Int32Array(total + 1);
    this.items = new Int32Array(count);
    const counts = new Int32Array(total);
    for (let i = 0; i < count; i++) {
      const b = offset + i * stride;
      const id = this.cellId(position[b], position[b + 1], position[b + 2]);
      if (id >= 0) counts[id]++;
    }
    let acc = 0;
    for (let c = 0; c < total; c++) {
      this.start[c] = acc;
      acc += counts[c];
    }
    this.start[total] = acc;
    const cursor = new Int32Array(total);
    for (let i = 0; i < count; i++) {
      const b = offset + i * stride;
      const id = this.cellId(position[b], position[b + 1], position[b + 2]);
      if (id >= 0) this.items[this.start[id] + cursor[id]++] = i;
    }
  }
  private cellId(x: number, y: number, z: number): number {
    const cx = Math.floor((x - this.ox) / this.cell);
    const cy = Math.floor((y - this.oy) / this.cell);
    const cz = Math.floor((z - this.oz) / this.cell);
    if (cx < 0 || cy < 0 || cz < 0 || cx >= this.nx || cy >= this.ny || cz >= this.nz) return -1;
    return (cz * this.ny + cy) * this.nx + cx;
  }
  querySphere(cx: number, cy: number, cz: number, r: number, out: Int32Array): number {
    const cell = this.cell;
    const r2 = r * r;
    const gx0 = Math.max(0, Math.floor((cx - r - this.ox) / cell));
    const gx1 = Math.min(this.nx - 1, Math.floor((cx + r - this.ox) / cell));
    const gy0 = Math.max(0, Math.floor((cy - r - this.oy) / cell));
    const gy1 = Math.min(this.ny - 1, Math.floor((cy + r - this.oy) / cell));
    const gz0 = Math.max(0, Math.floor((cz - r - this.oz) / cell));
    const gz1 = Math.min(this.nz - 1, Math.floor((cz + r - this.oz) / cell));
    let n = 0;
    for (let gz = gz0; gz <= gz1; gz++) {
      for (let gy = gy0; gy <= gy1; gy++) {
        let base = (gz * this.ny + gy) * this.nx + gx0;
        for (let gx = gx0; gx <= gx1; gx++, base++) {
          const s0 = this.start[base];
          const s1 = this.start[base + 1];
          for (let k = s0; k < s1; k++) {
            const vi = this.items[k];
            const b = this.offset + vi * this.stride;
            const dx = this.position[b] - cx;
            const dy = this.position[b + 1] - cy;
            const dz = this.position[b + 2] - cz;
            if (dx * dx + dy * dy + dz * dz <= r2) {
              if (n < out.length) out[n++] = vi;
            }
          }
        }
      }
    }
    return n;
  }
  pickSurface(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxT: number, scratch: Int32Array): { index: number; t: number; perp: number } | null {
    const step = this.cell * 0.5;
    const reach = this.cell * 1.2;
    let bestIndex = -1;
    let bestT = 0;
    let bestPerp = Infinity;
    for (let t = step; t < maxT; t += step) {
      const px = ox + dx * t;
      const py = oy + dy * t;
      const pz = oz + dz * t;
      const got = this.querySphere(px, py, pz, reach, scratch);
      for (let i = 0; i < got; i++) {
        const vi = scratch[i];
        const b = this.offset + vi * this.stride;
        const vx = this.position[b], vy = this.position[b + 1], vz = this.position[b + 2];
        const wx = vx - ox, wy = vy - oy, wz = vz - oz;
        const s = wx * dx + wy * dy + wz * dz;
        if (s < 0 || s > maxT) continue;
        const perp2 = (wx * wx + wy * wy + wz * wz) - s * s;
        if (perp2 > reach * reach) continue;
        if (bestIndex < 0 || s < bestT) {
          bestIndex = vi;
          bestT = s;
          bestPerp = Math.sqrt(Math.max(0, perp2));
        }
      }
      if (bestIndex >= 0 && t - bestT > step) break;            
    }
    return bestIndex >= 0 ? { index: bestIndex, t: bestT, perp: bestPerp } : null;
  }
}
function computeVertexNormals(position: Float32Array, indices: ArrayLike<number>, vertexCount: number): Float32Array {
  const normals = new Float32Array(vertexCount * 3);
  const triCount = Math.floor(indices.length / 3);
  for (let fi = 0; fi < triCount; fi++) {
    const a = indices[fi * 3], b = indices[fi * 3 + 1], c = indices[fi * 3 + 2];
    const abx = position[b * 3] - position[a * 3], aby = position[b * 3 + 1] - position[a * 3 + 1], abz = position[b * 3 + 2] - position[a * 3 + 2];
    const acx = position[c * 3] - position[a * 3], acy = position[c * 3 + 1] - position[a * 3 + 1], acz = position[c * 3 + 2] - position[a * 3 + 2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    normals[a * 3] += nx;
    normals[a * 3 + 1] += ny;
    normals[a * 3 + 2] += nz;
    normals[b * 3] += nx;
    normals[b * 3 + 1] += ny;
    normals[b * 3 + 2] += nz;
    normals[c * 3] += nx;
    normals[c * 3 + 1] += ny;
    normals[c * 3 + 2] += nz;
  }
  for (let i = 0; i < vertexCount; i++) {
    const x = normals[i * 3], y = normals[i * 3 + 1], z = normals[i * 3 + 2];
    const len = Math.sqrt(x * x + y * y + z * z);
    if (len > 1e-8) {
      normals[i * 3] = x / len;
      normals[i * 3 + 1] = y / len;
      normals[i * 3 + 2] = z / len;
    }
  }
  return normals;
}
export interface SculptStats {
  available: boolean;
  active: boolean;
  meshName: string;
  vertexCount: number;
  triangleCount: number;
  brush: SculptBrushMode;
  radius: number;
  strength: number;
  kappa: number;
  damping: number;
  strokeActive: boolean;
  dynamicsBlobs: number;
  dynamicsVertices: number;
  undoDepth: number;
  lastMaxMove: number;
  lastTouched: number;
  error?: string;
}
export class SculptBrush {
  private readonly options: SculptBrushOptions;
  private readonly engine: Engine;
  private readonly ray = new Ray();
  private readonly invWorld = new Mat4();
  private prepared: Prepared | null = null;
  private _active = false;
  private brushMode: SculptBrushMode = 'grab';
  radiusFrac = 0.08;
  strength = 0.6;
  kappa = 40;
  damping = 4;
  private readonly stroke: Stroke = {
    active: false,
    hit0: new Vec3(),
    axis: new Vec3(),
    center: new Vec3(),
    indices: new Int32Array(0),
    weights: new Float32Array(0),
    neighbors: new Int32Array(0),
    starts: new Float32Array(0),
    delta: new Vec3(),
    totalTwist: 0,
    blob: null
  };
  private shiftKey = false;
  private ctrlKey = false;
  private blobs: JellyBlob[] = [];
  private undoStack: StrokeUndoEntry[] = [];
  private lastMaxMove = 0;
  private lastTouched = 0;
  private strokeMove = 0;
  private cursorMesh: Mesh | null = null;
  private cursorGeometry: any = null;
  private cursorPositions: Float32Array | null = null;
  private hoverX = -1;
  private hoverY = -1;
  private lastCursor: Vec3 = new Vec3();
  private haveLastCursor = false;
  constructor(options: SculptBrushOptions) {
    this.options = options;
    this.engine = options.engine;
    this.engine.onUpdate(this.settleTickBound);
  }
  get active(): boolean {
    return this._active;
  }
  get brush(): SculptBrushMode {
    return this.brushMode;
  }
  enter(): boolean {
    if (this._active) return true;
    const root = this.options.getActiveModelRoot();
    if (!root) {
      this.options.notify('请先载入 GLB/GLTF 模型或生成场景后再进入雕刻模式', true);
      return false;
    }
    try {
      const mesh = pickMesh(root);
      if (!mesh) {
        this.options.notify('场景里没有可雕刻的三角网格', true);
        return false;
      }
      const position = mesh.position;
      const normals = computeVertexNormals(position, mesh.geometry.data.indices, mesh.vertexCount);
      const hash = new SpatialHash(position, mesh.offset, mesh.stride, mesh.vertexCount);
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < mesh.vertexCount; i++) {
        const b = mesh.offset + i * mesh.stride;
        const x = position[b], y = position[b + 1], z = position[b + 2];
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (z < minZ) minZ = z;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (z > maxZ) maxZ = z;
      }
      const radius = Math.max(maxX - minX, maxY - minY, maxZ - minZ) || 1;
      this.prepared = {
        mesh,
        orig: position.slice(0, position.length) as Float32Array,
        normals,
        hash,
        radius,
        min: [minX, minY, minZ],
        max: [maxX, maxY, maxZ]
      };
      this._active = true;
      this.options.controls.enabled = false;
      this.rebuildCursor();
      this.options.onActiveChanged?.(true);
      this.options.notify('雕刻模式已开启：左键拖动雕刻 · Shift 平滑 · Ctrl 反向 · [ ] 半径 · Ctrl+Z 撤销');
      return true;
    } catch (e) {
      this.prepared = null;
      this.options.notify('雕刻准备失败：' + (e instanceof Error ? e.message : String(e)), true);
      return false;
    }
  }
  exit(): void {
    if (!this._active) return;
    this.endStroke();
    this.blobs.length = 0;
    this.undoStack.length = 0;
    this.clearCursor();
    this.prepared = null;
    this._active = false;
    this.options.controls.enabled = true;
    this.options.onActiveChanged?.(false);
    this.options.notify('雕刻模式已退出');
  }
  setBrush(mode: SculptBrushMode): void {
    this.brushMode = mode;
  }
  setRadiusFrac(frac: number): void {
    this.radiusFrac = Math.max(0.01, Math.min(0.5, frac));
  }
  setStrength(s: number): void {
    this.strength = Math.max(0.02, Math.min(2, s));
  }
  setKappa(k: number): void {
    this.kappa = Math.max(4, Math.min(300, k));
  }
  setDamping(d: number): void {
    this.damping = Math.max(0.2, Math.min(16, d));
  }
  private updateRay(x: number, y: number): void {
    const cameraNode = this.engine.world.mainCameraNode;
    if (!cameraNode) throw new Error('没有主相机');
    cameraNode.camera.screenPointToRay(
      x,
      y,
      this.options.canvas.clientWidth,
      this.options.canvas.clientHeight,
      this.ray.origin,
      this.ray.direction
    );
  }
  private pickSurfaceLocal(): { point: Vec3; normal: Vec3 } | null {
    const p = this.prepared;
    if (!p) return null;
    this.invWorld.copy(p.mesh.node.worldMatrix).invert();
    const localOrigin = this.invWorld.transformPoint(this.ray.origin);
    const localDir = this.invWorld.transformDirection(this.ray.direction);
    const len = localDir.length();
    if (len < 1e-9) return null;
    const hit = p.hash.pickSurface(
      localOrigin.x, localOrigin.y, localOrigin.z,
      localDir.x / len, localDir.y / len, localDir.z / len,
      p.radius * 8,
      this.scratchIndices
    );
    if (!hit) return null;
    const b = p.mesh.offset + hit.index * p.mesh.stride;
    const point = new Vec3(p.mesh.position[b], p.mesh.position[b + 1], p.mesh.position[b + 2]);
    const normal = new Vec3(p.normals[hit.index * 3], p.normals[hit.index * 3 + 1], p.normals[hit.index * 3 + 2]);
    return { point, normal };
  }
  private readonly scratchIndices = new Int32Array(16384);
  private pickSurfaceWorld(): { point: Vec3; normal: Vec3 } | null {
    const hit = this.pickSurfaceLocal();
    if (!hit) return null;
    return {
      point: this.prepared!.mesh.node.worldMatrix.transformPoint(hit.point),
      normal: this.prepared!.mesh.node.worldMatrix.transformDirection(hit.normal).normalize()
    };
  }
  handlePointer = (event: { type: string; x: number; y: number; raw?: unknown }): void => {    if (!this._active || !this.prepared) return;
    if ((event.raw as { deltaY?: number } | undefined)?.deltaY !== undefined) return;
    const mods = event.raw as { shiftKey?: boolean; ctrlKey?: boolean } | undefined;
    if (mods) {
      if (typeof mods.shiftKey === 'boolean') this.shiftKey = mods.shiftKey;
      if (typeof mods.ctrlKey === 'boolean') this.ctrlKey = mods.ctrlKey;
    }
    if (event.type === 'pointerdown') {
      if (this.stroke.active) return;
      this.updateRay(event.x, event.y);
      const hit = this.pickSurfaceLocal();                    
      if (!hit) return;
      this.beginStroke(hit.point, hit.normal);
    } else if (event.type === 'pointermove') {
      if (this.stroke.active) {
        this.moveStroke(event.x, event.y);
      } else {
        this.updateCursorHover(event.x, event.y);
      }
    } else if (event.type === 'pointerup') {
      if (this.stroke.active) {
        this.endStroke();
        this.hoverX = -1;
        this.hoverY = -1;
        this.updateCursorHover(event.x, event.y);
      }
    }
  };
  handleKey = (type: 'down' | 'up', code: string): void => {
    if (type !== 'down') return;
    if (!this._active || !this.prepared) return;
    if (code === 'BracketLeft' || code === 'BracketRight') {
      this.setRadiusFrac(this.radiusFrac + (code === 'BracketRight' ? 0.02 : -0.02));
      this.options.notify(`笔刷半径 ${(this.radiusFrac * 100).toFixed(0)}% 模型半径`);
      return;
    }
    if (code === 'KeyZ') {
      this.undo();
    }
  };
  private beginStroke(hit: Vec3, normal: Vec3): void {
    const p = this.prepared!;
    const radius = p.radius * this.radiusFrac;
    const got = p.hash.querySphere(hit.x, hit.y, hit.z, radius, this.scratchIndices);
    if (got <= 0) return;
    const indices = new Int32Array(got);
    indices.set(this.scratchIndices.subarray(0, got));
    const weights = new Float32Array(got);
    const starts = new Float32Array(got * 3);
    const { position, offset, stride } = p.mesh;
    for (let i = 0; i < got; i++) {
      const vi = indices[i];
      const b = offset + vi * stride;
      const dx = position[b] - hit.x, dy = position[b + 1] - hit.y, dz = position[b + 2] - hit.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      weights[i] = Math.exp(-4 * d2 / Math.max(radius * radius, 1e-12));
      starts[i * 3] = position[b];
      starts[i * 3 + 1] = position[b + 1];
      starts[i * 3 + 2] = position[b + 2];
    }
    const neighbors = this.buildNeighbors(indices, got);
    this.stroke.active = true;
    this.stroke.hit0.copy(hit);
    this.stroke.axis.copy(normal);
    this.stroke.center.copy(hit);
    this.stroke.indices = indices;
    this.stroke.weights = weights;
    this.stroke.neighbors = neighbors;
    this.stroke.starts = starts;
    this.stroke.delta.set(0, 0, 0);
    this.stroke.totalTwist = 0;
    this.stroke.blob = null;
    this.strokeMove = 0;
    if (this.brush === 'jelly') {
      this.stroke.blob = this.pushBlob(indices, starts);
    }
  }
  private buildNeighbors(indices: Int32Array, count: number): Int32Array {
    const p = this.prepared!;
    const neighbors = new Int32Array(count * KNN_K);
    const searchR = p.radius * this.radiusFrac * 0.6 + p.hash.cell * 2.5;
    for (let i = 0; i < count; i++) {
      const vi = indices[i];
      const b = p.mesh.offset + vi * p.mesh.stride;
      const got = p.hash.querySphere(
        p.mesh.position[b], p.mesh.position[b + 1], p.mesh.position[b + 2],
        searchR, this.scratchIndices
      );
      const bestD = new Float64Array(KNN_K).fill(Infinity);
      let found = 0;
      for (let k = 0; k < got; k++) {
        const uj = this.scratchIndices[k];
        if (uj === vi) continue;
        const bb = p.mesh.offset + uj * p.mesh.stride;
        const dx = p.mesh.position[bb] - p.mesh.position[b];
        const dy = p.mesh.position[bb + 1] - p.mesh.position[b + 1];
        const dz = p.mesh.position[bb + 2] - p.mesh.position[b + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        for (let slot = 0; slot < KNN_K; slot++) {
          if (d2 < bestD[slot]) {
            for (let j = KNN_K - 1; j > slot; j--) {
              bestD[j] = bestD[j - 1];
              neighbors[i * KNN_K + j] = neighbors[i * KNN_K + j - 1];
            }
            bestD[slot] = d2;
            neighbors[i * KNN_K + slot] = uj;
            found++;
            break;
          }
        }
      }
      for (let slot = found; slot < KNN_K; slot++) neighbors[i * KNN_K + slot] = vi;
    }
    return neighbors;
  }
  private pushBlob(indices: Int32Array, starts: Float32Array): JellyBlob {
    const blob: JellyBlob = {
      indices,
      neighbors: this.stroke.neighbors,
      rest: starts.slice(0, starts.length),
      target: starts.slice(0, starts.length),
      vel: new Float32Array(starts.length),
      velScratch: new Float32Array(starts.length),
      maxV: 0
    };
    this.blobs.push(blob);
    return blob;
  }
  private cursorOnPlane(x: number, y: number): Vec3 | null {
    const p = this.prepared;
    if (!p) return null;
    this.updateRay(x, y);
    const cameraNode = this.engine.world.mainCameraNode;
    if (!cameraNode) return null;
    const camPos = cameraNode.transform.position;
    const hit0W = p.mesh.node.worldMatrix.transformPoint(this.stroke.hit0);
    const px = camPos.x, py = camPos.y, pz = camPos.z;
    const nx = px - hit0W.x;                    
    const ny = py - hit0W.y;
    const nz = pz - hit0W.z;
    const d = this.ray.direction;
    const denom = nx * d.x + ny * d.y + nz * d.z;
    if (Math.abs(denom) < 1e-9) return null;
    const wx = this.ray.origin.x - hit0W.x;
    const wy = this.ray.origin.y - hit0W.y;
    const wz = this.ray.origin.z - hit0W.z;
    const t = -(nx * wx + ny * wy + nz * wz) / denom;
    if (t <= 0 || !isFinite(t)) return null;
    const o = this.ray.origin;
    return new Vec3(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t);
  }
  private moveStroke(x: number, y: number): void {
    const p = this.prepared!;
    const s = this.stroke;
    const cursorW = this.cursorOnPlane(x, y);
    if (!cursorW) return;
    this.invWorld.copy(p.mesh.node.worldMatrix).invert();
    const cursor = this.invWorld.transformPoint(cursorW);
    const { position, offset, stride } = p.mesh;
    let moved = false;
    let maxMove = 0;
    const radius = Math.max(p.radius * this.radiusFrac, 1e-5);
    const mode = this.effectiveBrush();
    switch (mode) {
      case 'grab': {
        const delta = cursor.clone().sub(s.hit0);
        s.delta.copy(delta);
        const deltaArr = [delta.x, delta.y, delta.z];
        const amount = delta.length();
        if (amount >= 1e-7) {
          const cap = p.radius * 0.5;
          const scale = amount > cap ? cap / amount : 1;
          for (let i = 0; i < s.indices.length; i++) {
            const b = offset + s.indices[i] * stride;
            for (let c = 0; c < 3; c++) {
              const target = s.starts[i * 3 + c] + s.weights[i] * deltaArr[c] * scale;
              const d = target - position[b + c];
              position[b + c] = target;
              const ad = Math.abs(d);
              if (ad > maxMove) maxMove = ad;
            }
          }
          moved = true;
        }
        break;
      }
      case 'jelly': {
        const delta = cursor.clone().sub(s.hit0);
        s.delta.copy(delta);
        const deltaArr = [delta.x, delta.y, delta.z];
        const amount = delta.length();
        if (amount >= 1e-7 && s.blob) {
          const cap = p.radius * 0.5;
          const scale = amount > cap ? cap / amount : 1;
          for (let i = 0; i < s.indices.length; i++) {
            for (let c = 0; c < 3; c++) {
              s.blob.target[i * 3 + c] = s.starts[i * 3 + c] + s.weights[i] * deltaArr[c] * scale;
            }
          }
          moved = true;
        }
        break;
      }
      case 'smooth': {
        const lambda = Math.max(0.02, Math.min(0.5, this.strength * 0.4));
        const count = s.indices.length;
        const next = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          const vi = s.indices[i];
          const b = offset + vi * stride;
          let sw = 0, sx = 0, sy = 0, sz = 0;
          for (let k = 0; k < KNN_K; k++) {
            const uj = s.neighbors[i * KNN_K + k];
            if (uj === vi) continue;
            const bb = offset + uj * stride;
            const dx = position[bb] - position[b];
            const dy = position[bb + 1] - position[b + 1];
            const dz = position[bb + 2] - position[b + 2];
            const d2 = dx * dx + dy * dy + dz * dz;
            const w = Math.exp(-2 * d2 / Math.max(radius * radius, 1e-12));
            sw += w;
            sx += w * position[bb];
            sy += w * position[bb + 1];
            sz += w * position[bb + 2];
          }
          if (sw <= 1e-9) {
            next[i * 3] = position[b];
            next[i * 3 + 1] = position[b + 1];
            next[i * 3 + 2] = position[b + 2];
          } else {
            next[i * 3] = position[b] + lambda * (sx / sw - position[b]);
            next[i * 3 + 1] = position[b + 1] + lambda * (sy / sw - position[b + 1]);
            next[i * 3 + 2] = position[b + 2] + lambda * (sz / sw - position[b + 2]);
          }
        }
        for (let i = 0; i < count; i++) {
          const b = offset + s.indices[i] * stride;
          const ox = position[b], oy = position[b + 1], oz = position[b + 2];
          position[b] = next[i * 3];
          position[b + 1] = next[i * 3 + 1];
          position[b + 2] = next[i * 3 + 2];
          maxMove = Math.max(maxMove, Math.abs(position[b] - ox), Math.abs(position[b + 1] - oy), Math.abs(position[b + 2] - oz));
        }
        moved = true;
        break;
      }
      case 'inflate': {
        const sign = this.reverseActive() ? -1 : 1;
        const stepLen = 0.004 * this.strength * p.radius;
        for (let i = 0; i < s.indices.length; i++) {
          const vi = s.indices[i];
          const b = offset + vi * stride;
          const w = s.weights[i];
          for (let c = 0; c < 3; c++) {
            position[b + c] += sign * stepLen * w * p.normals[vi * 3 + c];
          }
          if (stepLen * w > maxMove) maxMove = stepLen * w;
        }
        moved = true;
        break;
      }
      case 'twist': {
        if (s.axis.lengthSq() < 1e-12) break;
        const camNode = this.engine.world.mainCameraNode;
        if (!camNode) break;
        const camL = this.invWorld.transformPoint(camNode.transform.position);
        const tx = camL.x - s.center.x;
        const ty = camL.y - s.center.y;
        const tz = camL.z - s.center.z;
        let tangentX = s.axis.y * tz - s.axis.z * ty;
        let tangentY = s.axis.z * tx - s.axis.x * tz;
        let tangentZ = s.axis.x * ty - s.axis.y * tx;
        const tLen = Math.sqrt(tangentX * tangentX + tangentY * tangentY + tangentZ * tangentZ);
        if (tLen < 1e-9) break;
        tangentX /= tLen; tangentY /= tLen; tangentZ /= tLen;
        if (this.haveLastCursor) {
          const dxC = cursor.x - this.lastCursor.x;
          const dyC = cursor.y - this.lastCursor.y;
          const dzC = cursor.z - this.lastCursor.z;
          const tangential = dxC * tangentX + dyC * tangentY + dzC * tangentZ;
          s.totalTwist += (tangential / radius) * this.strength;
        }
        for (let i = 0; i < s.indices.length; i++) {
          const b = offset + s.indices[i] * stride;
          const angle = s.totalTwist * s.weights[i];
          const rx = s.starts[i * 3] - s.center.x;
          const ry = s.starts[i * 3 + 1] - s.center.y;
          const rz = s.starts[i * 3 + 2] - s.center.z;
          const rLen = Math.sqrt(rx * rx + ry * ry + rz * rz);
          const cosA = Math.cos(angle), sinA = Math.sin(angle);
          const dot = s.axis.x * rx + s.axis.y * ry + s.axis.z * rz;
          const cx = s.axis.y * rz - s.axis.z * ry;
          const cy = s.axis.z * rx - s.axis.x * rz;
          const cz = s.axis.x * ry - s.axis.y * rx;
          const nxR = rx * cosA + cx * sinA + s.axis.x * dot * (1 - cosA);
          const nyR = ry * cosA + cy * sinA + s.axis.y * dot * (1 - cosA);
          const nzR = rz * cosA + cz * sinA + s.axis.z * dot * (1 - cosA);
          position[b] = s.center.x + nxR;
          position[b + 1] = s.center.y + nyR;
          position[b + 2] = s.center.z + nzR;
          if (Math.abs(angle) * rLen > maxMove) maxMove = Math.abs(angle) * rLen;
        }
        moved = true;
        break;
      }
    }
    this.lastCursor.copy(cursor);
    this.haveLastCursor = true;
    if (moved) {
      this.strokeMove = Math.max(this.strokeMove, maxMove);
      p.mesh.geometry.markDirty();
    }
  }
  private effectiveBrush(): SculptBrushMode {
    return this.shiftKey ? 'smooth' : this.brushMode;
  }
  private reverseActive(): boolean {
    return this.ctrlKey;
  }
  private endStroke(): void {
    if (!this.stroke.active) return;
    this.stroke.active = false;
    if (this.stroke.indices.length > 0) {
      if (this.undoStack.length >= MAX_UNDO) this.undoStack.shift();
      this.undoStack.push({
        label: this.labelOf(this.effectiveBrush()),
        indices: this.stroke.indices,
        before: this.stroke.starts.slice(0, this.stroke.starts.length)
      });
      this.lastTouched = this.stroke.indices.length;
    }
    if (this.stroke.blob) {
      this.stroke.blob.target.set(this.stroke.blob.rest);
      this.stroke.blob = null;
    }
    this.lastMaxMove = this.strokeMove;
    this.strokeMove = 0;
    this.haveLastCursor = false;
  }
  private labelOf(mode: SculptBrushMode): string {
    return SCULPT_BRUSH_LABELS[mode] ?? mode;
  }
  undo(): void {
    const entry = this.undoStack.pop();
    if (!entry) {
      this.options.notify('没有可撤销的雕刻步骤');
      return;
    }
    this.blobs.length = 0;
    const p = this.prepared;
    if (!p) return;
    const { position, offset, stride } = p.mesh;
    for (let i = 0; i < entry.indices.length; i++) {
      const b = offset + entry.indices[i] * stride;
      position[b] = entry.before[i * 3];
      position[b + 1] = entry.before[i * 3 + 1];
      position[b + 2] = entry.before[i * 3 + 2];
    }
    p.mesh.geometry.markDirty();
    this.options.notify(`已撤销：${entry.label}`);
  }
  restore(): boolean {
    const p = this.prepared;
    if (!p) return false;
    this.endStroke();
    this.blobs.length = 0;
    this.undoStack.length = 0;
    p.mesh.position.set(p.orig);
    p.mesh.geometry.markDirty();
    this.options.notify('雕刻已复原');
    return true;
  }
  private rebuildCursor(): void {
    this.clearCursor();
    const p = this.prepared;
    if (!p) return;
    const n = CURSOR_SEGMENTS * 2;
    this.cursorPositions = new Float32Array(n * 3);
    this.cursorGeometry = GeometryFactory.fromData(
      { attributes: { position: { size: 3, data: this.cursorPositions } }, drawMode: 'lines' },
      false
    );
    this.cursorMesh = new Mesh(this.cursorGeometry, overlayLineMaterial(CURSOR_COLOR, 0.9), 'SculptCursorMesh');
    this.cursorMesh.renderOrder = 120;
    this.cursorMesh.visible = false;
    p.mesh.node.add(this.cursorMesh);
    this.updateCursorGeometry();
  }
  private updateCursorGeometry(): void {
    if (!this.cursorGeometry || !this.cursorPositions) return;
    const p = this.prepared;
    if (!p) return;
    const radius = p.radius * this.radiusFrac;
    const positions = this.cursorPositions;
    for (let i = 0; i < CURSOR_SEGMENTS; i++) {
      const i1 = i * 6, i2 = ((i + 1) % CURSOR_SEGMENTS) * 6;
      const a = i / CURSOR_SEGMENTS * Math.PI * 2;
      const ax = Math.cos(a) * radius, ay = Math.sin(a) * radius;
      positions[i1] = ax;
      positions[i1 + 1] = ay;
      positions[i1 + 2] = 0;
      const bAngle = ((i + 1) % CURSOR_SEGMENTS) / CURSOR_SEGMENTS * Math.PI * 2;
      positions[i1 + 3] = Math.cos(bAngle) * radius;
      positions[i1 + 4] = Math.sin(bAngle) * radius;
      positions[i1 + 5] = 0;
    }
    this.cursorGeometry.markDirty();
  }
  private placeCursorAtWorld(worldHit: Vec3, worldNormal: Vec3): void {
    const p = this.prepared;
    if (!p || !this.cursorGeometry || !this.cursorPositions || !this.cursorMesh) return;
    this.invWorld.copy(p.mesh.node.worldMatrix).invert();
    const local = this.invWorld.transformPoint(worldHit);
    const nLocal = this.invWorld.transformDirection(worldNormal).normalize();
    const radius = Math.max(p.radius * this.radiusFrac, 1e-5);
    let ux: number, uy: number, uz: number;
    if (Math.abs(nLocal.z) < 0.9) {
      ux = nLocal.y; uy = -nLocal.x; uz = 0;                     
    } else {
      ux = 0; uy = nLocal.z; uz = -nLocal.y;                     
    }
    const uLen = Math.sqrt(ux * ux + uy * uy + uz * uz);
    if (uLen < 1e-9) return;
    ux /= uLen; uy /= uLen; uz /= uLen;
    const vx = nLocal.y * uz - nLocal.z * uy;
    const vy = nLocal.z * ux - nLocal.x * uz;
    const vz = nLocal.x * uy - nLocal.y * ux;
    const positions = this.cursorPositions;
    for (let i = 0; i < CURSOR_SEGMENTS; i++) {
      const a1 = (i / CURSOR_SEGMENTS) * Math.PI * 2;
      const a2 = (((i + 1) % CURSOR_SEGMENTS) / CURSOR_SEGMENTS) * Math.PI * 2;
      const c1 = Math.cos(a1) * radius, s1 = Math.sin(a1) * radius;
      const c2 = Math.cos(a2) * radius, s2 = Math.sin(a2) * radius;
      positions[i * 6] = local.x + ux * c1 + vx * s1;
      positions[i * 6 + 1] = local.y + uy * c1 + vy * s1;
      positions[i * 6 + 2] = local.z + uz * c1 + vz * s1;
      positions[i * 6 + 3] = local.x + ux * c2 + vx * s2;
      positions[i * 6 + 4] = local.y + uy * c2 + vy * s2;
      positions[i * 6 + 5] = local.z + uz * c2 + vz * s2;
    }
    this.cursorMesh.visible = true;
    this.cursorGeometry.markDirty();
  }
  private updateCursorHover(x: number, y: number): void {
    if (!this._active || !this.prepared) return;
    if (Math.hypot(x - this.hoverX, y - this.hoverY) < 4 && this.hoverX >= 0) return;
    this.hoverX = x;
    this.hoverY = y;
    this.updateRay(x, y);
    const hit = this.pickSurfaceWorld();
    if (!hit) {
      if (this.cursorMesh) this.cursorMesh.visible = false;
      return;
    }
    this.placeCursorAtWorld(hit.point, hit.normal);
  }
  private clearCursor(): void {
    if (this.cursorMesh) {
      const node = this.cursorMesh;
      node.visible = false;
      if (this.prepared) {
        try { this.prepared.mesh.node.remove(node); } catch {          }
      }
      this.cursorMesh = null;
      this.cursorGeometry = null;
      this.cursorPositions = null;
    }
  }
  private readonly settleTickBound = (dt: number): void => {
    this.settleTick(dt);
  };
  private settleTick(dtIn: number): void {
    if (!this.blobs.length) return;
    const p = this.prepared;
    if (!p) {
      this.blobs.length = 0;
      return;
    }
    let dt = dtIn;
    if (dt > 0.5) dt = dt / 1000;        
    dt = Math.min(Math.max(dt, 0), 1 / 30);
    if (dt <= 0) return;
    const { position, offset, stride } = p.mesh;
    const kappa = this.kappa;
    const kappaC = kappa * 0.35;
    const damp = this.damping;
    const vCap = p.radius * 3;
    let anyMoved = false;
    const alive: JellyBlob[] = [];
    for (const blob of this.blobs) {
      const count = blob.indices.length;
      const vOld = blob.vel;
      const vNew = blob.velScratch;
      const lookup = blobLookup(blob);
      let maxVNew = 0;
      let maxDNew2 = 0;
      for (let i = 0; i < count; i++) {
        const b = offset + blob.indices[i] * stride;
        const xi = position[b], yi = position[b + 1], zi = position[b + 2];
        const dxR = xi - blob.rest[i * 3];
        const dyR = yi - blob.rest[i * 3 + 1];
        const dzR = zi - blob.rest[i * 3 + 2];
        const dR2 = dxR * dxR + dyR * dyR + dzR * dzR;
        if (dR2 > maxDNew2) maxDNew2 = dR2;
        let fX = -kappa * (xi - blob.target[i * 3]);
        let fY = -kappa * (yi - blob.target[i * 3 + 1]);
        let fZ = -kappa * (zi - blob.target[i * 3 + 2]);
        for (let k = 0; k < KNN_K; k++) {
          const uj = blob.neighbors[i * KNN_K + k];
          const loc = lookup.get(uj);
          if (loc === undefined || loc === i) continue;
          const bb = offset + uj * stride;
          fX -= kappaC * ((xi - position[bb]) - (blob.rest[i * 3] - blob.rest[loc * 3]));
          fY -= kappaC * ((yi - position[bb + 1]) - (blob.rest[i * 3 + 1] - blob.rest[loc * 3 + 1]));
          fZ -= kappaC * ((zi - position[bb + 2]) - (blob.rest[i * 3 + 2] - blob.rest[loc * 3 + 2]));
        }
        fX -= damp * vOld[i * 3];
        fY -= damp * vOld[i * 3 + 1];
        fZ -= damp * vOld[i * 3 + 2];
        fX = vOld[i * 3] + fX * dt;
        fY = vOld[i * 3 + 1] + fY * dt;
        fZ = vOld[i * 3 + 2] + fZ * dt;
        const vLen = Math.sqrt(fX * fX + fY * fY + fZ * fZ);
        if (vLen > maxVNew) maxVNew = vLen;
        if (vLen > vCap) {
          const s = vCap / vLen;
          fX *= s; fY *= s; fZ *= s;
        }
        vNew[i * 3] = fX;
        vNew[i * 3 + 1] = fY;
        vNew[i * 3 + 2] = fZ;
      }
      for (let i = 0; i < count; i++) {
        const b = offset + blob.indices[i] * stride;
        position[b] += vNew[i * 3] * dt;
        position[b + 1] += vNew[i * 3 + 1] * dt;
        position[b + 2] += vNew[i * 3 + 2] * dt;
      }
      blob.vel = vNew;
      blob.velScratch = vOld;
      anyMoved = true;
      const inStroke = this.stroke.blob === blob && this.stroke.active;
      const settleV = SETTLE_RATIO * p.radius;
      const settleD = SETTLE_RATIO * 0.6 * p.radius;
      const maxDNew = Math.sqrt(maxDNew2);
      if (!inStroke && (maxVNew < settleV || maxDNew < settleD)) {
        for (let i = 0; i < count; i++) {
          const b = offset + blob.indices[i] * stride;
          position[b] = blob.rest[i * 3];
          position[b + 1] = blob.rest[i * 3 + 1];
          position[b + 2] = blob.rest[i * 3 + 2];
        }
      } else {
        alive.push(blob);
      }
    }
    this.blobs = alive;
    if (anyMoved) p.mesh.geometry.markDirty();
  }
  probeScreen(): { ok: boolean; x: number; y: number } {
    const p = this.prepared;
    if (!p) return { ok: false, x: 0, y: 0 };
    const cx = (p.min[0] + p.max[0]) / 2;
    const cy = (p.min[1] + p.max[1]) / 2;
    const cz = (p.min[2] + p.max[2]) / 2;
    const world = p.mesh.node.worldMatrix.transformPoint(new Vec3(cx, cy, cz));
    const cameraNode = this.engine.world.mainCameraNode;
    if (!cameraNode) return { ok: false, x: 0, y: 0 };
    const vp = cameraNode.camera.viewProjectionMatrix.transformPoint(world);
    if (vp.z < 0 || vp.z > 1) return { ok: false, x: 0, y: 0 };
    const w = this.options.canvas.clientWidth;
    const h = this.options.canvas.clientHeight;
    return { ok: true, x: (vp.x * 0.5 + 0.5) * w, y: (-vp.y * 0.5 + 0.5) * h };
  }
  strokeAt(sx: number, sy: number, dx: number, dy: number, moves = 12): { ok: boolean; maxMove: number; touched: number } {
    if (!this._active && !this.enter()) return { ok: false, maxMove: 0, touched: 0 };
    const emit = (type: string, x: number, y: number) => this.handlePointer({ type, x, y });
    emit('pointerdown', sx, sy);
    for (let i = 1; i <= moves; i++) {
      emit('pointermove', sx + dx * (i / moves), sy + dy * (i / moves));
    }
    emit('pointerup', sx + dx, sy + dy);
    return { ok: true, maxMove: this.lastMaxMove, touched: this.lastTouched };
  }
  state(): SculptStats {
    const p = this.prepared;
    let dynV = 0;
    for (const blob of this.blobs) dynV += blob.indices.length;
    return {
      available: this._active || !!pickMesh(this.options.getActiveModelRoot()),
      active: this._active,
      meshName: p ? String(p.mesh.node.name || 'Mesh') : '',
      vertexCount: p?.mesh.vertexCount ?? 0,
      triangleCount: p?.mesh.triangleCount ?? 0,
      brush: this.brushMode,
      radius: p ? p.radius * this.radiusFrac : 0,
      strength: this.strength,
      kappa: this.kappa,
      damping: this.damping,
      strokeActive: this.stroke.active,
      dynamicsBlobs: this.blobs.length,
      dynamicsVertices: dynV,
      undoDepth: this.undoStack.length,
      lastMaxMove: this.lastMaxMove,
      lastTouched: this.lastTouched,
      error: undefined
    };
  }
}
function blobLookup(blob: JellyBlob): Map<number, number> {
  const holder = blob as unknown as { _lookup?: Map<number, number> };
  if (!holder._lookup) {
    const map = new Map<number, number>();
    for (let i = 0; i < blob.indices.length; i++) map.set(blob.indices[i], i);
    holder._lookup = map;
  }
  return holder._lookup;
}
export function installSculptBrush(options: SculptBrushOptions): SculptBrush {
  const brush = new SculptBrush(options);
  options.engine.onPointer.push(brush.handlePointer);
  options.engine.onKey.push(brush.handleKey);
  return brush;
}
export function bindSculptPanel(doc: Document, brush: SculptBrush): void {
  const $ = <T extends HTMLElement>(id: string): T => doc.getElementById(id) as T;
  const toggle = $('sculpt-toggle');
  const stateLabel = $('sculpt-state');
  const refreshToggle = (): void => {
    toggle.textContent = brush.active ? '退出雕刻模式' : '进入雕刻模式';
    const st = brush.state();
    stateLabel.textContent = brush.active
      ? `${st.meshName} · ${st.vertexCount.toLocaleString()} 顶点`
      : st.available ? '' : '需先载入模型';
  };
  toggle.addEventListener('click', () => {
    if (brush.active) brush.exit();
    else brush.enter();
    refreshToggle();
  });
  const brushBtns: Array<[SculptBrushMode, HTMLButtonElement]> = [
    ['grab', $('sculpt-brush-grab')],
    ['smooth', $('sculpt-brush-smooth')],
    ['inflate', $('sculpt-brush-inflate')],
    ['twist', $('sculpt-brush-twist')],
    ['jelly', $('sculpt-brush-jelly')]
  ];
  const refreshBrushes = (): void => {
    for (const [mode, btn] of brushBtns) btn.classList.toggle('active', brush.brush === mode);
  };
  for (const [mode, btn] of brushBtns) {
    btn.addEventListener('click', () => {
      brush.setBrush(mode);
      refreshBrushes();
    });
  }
  const bindRange = (
    id: string,
    apply: (v: number) => void,
    fmt: (v: number) => string
  ): void => {
    const input = $<HTMLInputElement>(id);
    const output = $(id + '-value');
    const sync = (): void => {
      const v = parseFloat(input.value);
      apply(v);
      output.textContent = fmt(v);
    };
    input.addEventListener('input', sync);
    sync();
  };
  bindRange('sculpt-radius', (v) => brush.setRadiusFrac(v / 100), (v) => `${v.toFixed(0)}%`);
  bindRange('sculpt-strength', (v) => brush.setStrength(v / 100), (v) => `${v.toFixed(0)}%`);
  bindRange('sculpt-kappa', (v) => brush.setKappa(v), (v) => v.toFixed(0));
  bindRange('sculpt-damping', (v) => brush.setDamping(v), (v) => v.toFixed(1));
  $('sculpt-undo').addEventListener('click', () => brush.undo());
  $('sculpt-restore').addEventListener('click', () => brush.restore());
  (doc.defaultView as any)?.addEventListener('nova3d:sculpt', () => refreshToggle());
}
