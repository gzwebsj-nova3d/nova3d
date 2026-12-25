import {
  GeometryFactory,
  Material,
  Mesh,
  type Engine,
  type Node,
  type WebGLRenderer
} from '@nova3d/engine';
export type SelectionMode = 'box' | 'point' | 'line' | 'face';
export interface SelectionCounts {
  vertices: number;
  edges: number;
  faces: number;
}
export interface SelectionDetail {
  mesh: string;
  index: number;
}
export interface SelectionResult {
  mode: SelectionMode | null;
  counts: SelectionCounts;
  vertices: SelectionDetail[];
  edges: Array<{ mesh: string; a: number; b: number }>;
  faces: SelectionDetail[];
  meshes: string[];
}
export interface SelectionToolsOptions {
  engine: Engine;
  renderer: WebGLRenderer;
  canvas: HTMLCanvasElement;
  sceneRoot: Node;
  getActiveModelRoot: () => Node | null;
  getCameraNode: () => { camera: any } | null;
  notify?: (message: string, isError?: boolean) => void;
}
interface PickMesh {
  node: any;
  name: string;
  vertexCount: number;
  triangleCount: number;
  screen: Float32Array;
  world: Float32Array;
  depth: Float32Array;
  indices: Uint32Array;
}
interface ProjectionCache {
  key: string;
  width: number;
  height: number;
  meshes: PickMesh[];
  grid: Map<number, number[]>;
  totalVertices: number;
  totalTriangles: number;
}
const AUX_PREFIX = [
  'GeneratedGround', 'PerspectiveGrid', 'Axis', 'ContactShadow', 'CoreContactShadow',
  'GeneratedMovingLight', 'Nova3DLogoBillboard', 'VmRender', 'Editor', 'SelectionOverlay'
];
const KEY_STRIDE = 0x1000000;                          
const CELL = 24;
const POINT_RADIUS = 14;
const EDGE_RADIUS = 12;
const FACE_RADIUS = 12;
const MAX_DETAIL = 2000;
const MAX_OVERLAY_POINTS = 20000;
const MAX_OVERLAY_EDGES = 20000;
const MAX_OVERLAY_FACES = 10000;
const SEL_COLOR = '#ff7a1a';
const SEL_LINE_COLOR = '#ffb347';
const SEL_FACE_COLOR = '#ff5f1f';
const SEL_BACK_COLOR = '#2a0f00';
function overlayMaterial(color: string, opacity: number, pointSize = 10): Material {
  return new Material({
    name: 'SelectionOverlay',
    type: 'overlay',
    baseColor: color,
    side: 'double',
    depthTest: false,
    depthWrite: false,
    opacity,
    pointSize
  });
}
function multiplyMat4(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[r] * b[c * 4] +
        a[4 + r] * b[c * 4 + 1] +
        a[8 + r] * b[c * 4 + 2] +
        a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}
function cellKey(cx: number, cy: number): number {
  return (cx + 32768) * 65536 + (cy + 32768);
}
function decodeKey(key: number): [number, number] {
  return [Math.floor(key / KEY_STRIDE), key % KEY_STRIDE];
}
function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-8) return Math.hypot(px - ax, py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function pointInTriangle(px: number, py: number, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): boolean {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}
export function installSelectionTools(options: SelectionToolsOptions): void {
  const { engine, renderer, canvas, sceneRoot } = options;
  const hud = document.getElementById('selection-hud');
  const hudMode = document.getElementById('selection-hud-mode');
  const hudCount = document.getElementById('selection-hud-count');
  const clearButton = document.getElementById('selection-clear');
  const marquee = document.getElementById('selection-marquee');
  const marker = document.getElementById('selection-marker');
  const markerLabel = document.getElementById('selection-marker-label');
  let mode: SelectionMode | null = null;
  let cache: ProjectionCache | null = null;
  let overlays: Mesh[] = [];
  let dragStart: { x: number; y: number } | null = null;
  let shiftDown = false;
  const selectedVertices = new Set<number>();
  const selectedFaces = new Set<number>();
  const selectedEdges: Array<Set<number>> = [];
  const selectedMeshes = new Set<number>();
  function edgeSet(mi: number): Set<number> {
    let set = selectedEdges[mi];
    if (!set) {
      set = new Set<number>();
      selectedEdges[mi] = set;
    }
    return set;
  }
  function edgeCount(): number {
    let n = 0;
    for (const set of selectedEdges) if (set) n += set.size;
    return n;
  }
  function clearSelected(): void {
    selectedVertices.clear();
    selectedFaces.clear();
    for (const set of selectedEdges) if (set) set.clear();
    selectedMeshes.clear();
  }
  function cameraKey(): string {
    const node = options.getCameraNode();
    const cam = node?.camera;
    if (!cam?.viewProjectionMatrix) return 'no-camera';
    const e = cam.viewProjectionMatrix.elements as Float32Array;
    let s = '';
    for (let i = 0; i < 16; i++) s += (Math.round(e[i] * 100000) / 100000) + ',';
    const vp = cam.viewport ?? { x: 0, y: 0, width: 1, height: 1 };
    s += `${vp.x},${vp.y},${vp.width},${vp.height}`;
    return s;
  }
  function paneRect(): { left: number; top: number; width: number; height: number } {
    const node = options.getCameraNode();
    const vp = node?.camera?.viewport ?? { x: 0, y: 0, width: 1, height: 1 };
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    return {
      left: vp.x * width,
      top: (1 - vp.y - vp.height) * height,
      width: Math.max(1, vp.width * width),
      height: Math.max(1, vp.height * height)
    };
  }
  function buildCache(): ProjectionCache | null {
    const root = options.getActiveModelRoot() ?? sceneRoot;
    const node = options.getCameraNode();
    const camera = node?.camera;
    if (!root || !camera?.viewProjectionMatrix) return null;
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const rect = paneRect();
    const vp = camera.viewProjectionMatrix.elements as Float32Array;
    let geoKey = '';
    const meshes: PickMesh[] = [];
    const grid = new Map<number, number[]>();
    let totalVertices = 0;
    let totalTriangles = 0;
    root.traverse((item: any) => {
      if (!item || item.visible === false || !item.geometry?.data) return;
      const data = item.geometry.data;
      if (data.drawMode === 'lines' || data.drawMode === 'points') return;
      const name = String(item.name || 'Mesh');
      if (AUX_PREFIX.some((p) => name.startsWith(p))) return;
      if (data.material?.type === 'overlay' || item.material?.type === 'overlay') return;
      const attr = data.attributes?.position;
      if (!attr?.data) return;
      const pos = attr.data as ArrayLike<number>;
      const size = attr.size || 3;
      const stride = attr.stride ? attr.stride / 4 : size;
      const offset = attr.offset ? attr.offset / 4 : 0;
      const vertexCount = item.geometry.vertexCount ?? Math.floor((pos.length - offset) / stride);
      const srcIndices = data.indices as ArrayLike<number> | undefined;
      const indexCount = srcIndices ? srcIndices.length : vertexCount;
      if (vertexCount < 3 || indexCount < 3) return;
      item.updateWorldMatrix?.(item.parent ? item.parent.worldMatrix : null);
      const world = item.worldMatrix?.elements as Float32Array | undefined;
      if (!world) return;
      const mvp = multiplyMat4(vp, world);
      geoKey += `${name}:${vertexCount}:${indexCount}:${item.geometry.version}|`;
      const screen = new Float32Array(vertexCount * 2);
      const worldPos = new Float32Array(vertexCount * 3);
      const depth = new Float32Array(vertexCount);
      for (let v = 0; v < vertexCount; v++) {
        const base = offset + v * stride;
        const x = pos[base];
        const y = pos[base + 1];
        const z = pos[base + 2];
        worldPos[v * 3] = x;
        worldPos[v * 3 + 1] = y;
        worldPos[v * 3 + 2] = z;
        const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
        if (Math.abs(cw) < 1e-9) {
          screen[v * 2] = NaN;
          screen[v * 2 + 1] = NaN;
          depth[v] = Infinity;
          continue;
        }
        const inv = 1 / cw;
        const ndcX = (mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12]) * inv;
        const ndcY = (mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13]) * inv;
        const ndcZ = (mvp[2] * x + mvp[6] * y + mvp[10] * z + mvp[14]) * inv;
        screen[v * 2] = rect.left + (ndcX * 0.5 + 0.5) * rect.width;
        screen[v * 2 + 1] = rect.top + (0.5 - ndcY * 0.5) * rect.height;
        depth[v] = ndcZ;
        const key = meshes.length * KEY_STRIDE + v;
        const ck = cellKey(Math.floor(screen[v * 2] / CELL), Math.floor(screen[v * 2 + 1] / CELL));
        let cell = grid.get(ck);
        if (!cell) {
          cell = [];
          grid.set(ck, cell);
        }
        cell.push(key);
      }
      const indices = new Uint32Array(indexCount);
      if (srcIndices) indices.set(srcIndices);
      else for (let i = 0; i < indexCount; i++) indices[i] = i;
      const meshIndex = meshes.length;
      meshes.push({
        node: item,
        name,
        vertexCount,
        triangleCount: Math.floor(indexCount / 3),
        screen,
        world: worldPos,
        depth,
        indices
      });
      totalVertices += vertexCount;
      totalTriangles += Math.floor(indexCount / 3);
      void meshIndex;
    });
    const key = `${cameraKey()}|${width}x${height}|${geoKey}`;
    return { key, width, height, meshes, grid, totalVertices, totalTriangles };
  }
  function geometryKey(): string {
    const root = options.getActiveModelRoot() ?? sceneRoot;
    if (!root) return '';
    let key = '';
    root.traverse((item: any) => {
      if (!item?.geometry) return;
      key += `${item.name || ''}:${item.geometry.version}:${item.geometry.vertexCount || 0}|`;
    });
    return key;
  }
  function ensureCache(): ProjectionCache | null {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const key = `${cameraKey()}|${width}x${height}|${geometryKey()}`;
    if (cache && cache.key === key) return cache;
    cache = buildCache();
    if (cache) cache.key = key;
    return cache;
  }
  function showMarker(x: number, y: number, kind: SelectionMode): void {
    if (!marker) return;
    const rect = canvas.getBoundingClientRect();
    marker.style.left = `${rect.left + x}px`;
    marker.style.top = `${rect.top + y}px`;
    marker.dataset.kind = kind;
    marker.hidden = false;
    if (markerLabel) markerLabel.textContent = ({ point: '点', line: '线', face: '面' } as Record<SelectionMode, string>)[kind];
  }
  function hideMarker(): void {
    if (marker) marker.hidden = true;
  }
  function clearOverlays(): void {
    for (const mesh of overlays) {
      if (mesh.parent) mesh.parent.remove(mesh);
      try { renderer.disposeGeometry(mesh.geometry); } catch (_) {              }
    }
    overlays = [];
  }
  function addOverlay(
    data: Float32Array,
    drawMode: 'points' | 'lines' | 'triangles',
    color: string,
    opacity: number,
    pointSize: number,
    name: string,
    order = 120
  ): void {
    if (!data.length) return;
    const geometry = GeometryFactory.fromData(
      { attributes: { position: { size: 3, data } }, drawMode },
      false
    );
    const mesh = new Mesh(geometry, overlayMaterial(color, opacity, pointSize), name);
    mesh.renderOrder = order;
    sceneRoot.add(mesh);
    overlays.push(mesh);
  }
  function rebuildOverlays(): void {
    clearOverlays();
    const active = cache;
    if (!active || !active.meshes.length) return;
    if (selectedVertices.size) {
      const count = Math.min(selectedVertices.size, MAX_OVERLAY_POINTS);
      const data = new Float32Array(count * 3);
      let k = 0;
      for (const key of selectedVertices) {
        if (k / 3 >= count) break;
        const [mi, vi] = decodeKey(key);
        const mesh = active.meshes[mi];
        if (!mesh || vi >= mesh.vertexCount) continue;
        data[k++] = mesh.world[vi * 3];
        data[k++] = mesh.world[vi * 3 + 1];
        data[k++] = mesh.world[vi * 3 + 2];
      }
      addOverlay(data.subarray(0, k), 'points', SEL_BACK_COLOR, 1, 20, 'SelectionOverlayVertexHalo', 120);
      addOverlay(data.subarray(0, k), 'points', SEL_COLOR, 1, 11, 'SelectionOverlayVertices', 121);
    }
    const edgeTotal = edgeCount();
    if (edgeTotal) {
      const count = Math.min(edgeTotal, MAX_OVERLAY_EDGES);
      const data = new Float32Array(count * 6);
      const dots = new Float32Array(count * 9);
      let k = 0;
      let d = 0;
      for (let mi = 0; mi < selectedEdges.length && k / 6 < count; mi++) {
        const set = selectedEdges[mi];
        const mesh = active.meshes[mi];
        if (!set || !mesh) continue;
        for (const key of set) {
          if (k / 6 >= count) break;
          const via = Math.floor(key / KEY_STRIDE);
          const vib = key % KEY_STRIDE;
          if (via >= mesh.vertexCount || vib >= mesh.vertexCount) continue;
          const ax = mesh.world[via * 3], ay = mesh.world[via * 3 + 1], az = mesh.world[via * 3 + 2];
          const bx = mesh.world[vib * 3], by = mesh.world[vib * 3 + 1], bz = mesh.world[vib * 3 + 2];
          data[k++] = ax; data[k++] = ay; data[k++] = az;
          data[k++] = bx; data[k++] = by; data[k++] = bz;
          dots[d++] = ax; dots[d++] = ay; dots[d++] = az;
          dots[d++] = bx; dots[d++] = by; dots[d++] = bz;
          dots[d++] = (ax + bx) / 2; dots[d++] = (ay + by) / 2; dots[d++] = (az + bz) / 2;
        }
      }
      addOverlay(data.subarray(0, k), 'lines', SEL_LINE_COLOR, 1, 6, 'SelectionOverlayEdges', 122);
      addOverlay(dots.subarray(0, d), 'points', SEL_COLOR, 1, 10, 'SelectionOverlayEdgeDots', 123);
    }
    if (selectedFaces.size) {
      const count = Math.min(selectedFaces.size, MAX_OVERLAY_FACES);
      const data = new Float32Array(count * 9);
      const dots = new Float32Array(count * 12);
      let k = 0;
      let d = 0;
      for (const key of selectedFaces) {
        if (k / 9 >= count) break;
        const [mi, fi] = decodeKey(key);
        const mesh = active.meshes[mi];
        if (!mesh || fi >= mesh.triangleCount) continue;
        const ia = mesh.indices[fi * 3];
        const ib = mesh.indices[fi * 3 + 1];
        const ic = mesh.indices[fi * 3 + 2];
        const a = ia * 3, b = ib * 3, c = ic * 3;
        for (const base of [a, b, c]) {
          data[k++] = mesh.world[base];
          data[k++] = mesh.world[base + 1];
          data[k++] = mesh.world[base + 2];
          dots[d++] = mesh.world[base];
          dots[d++] = mesh.world[base + 1];
          dots[d++] = mesh.world[base + 2];
        }
        dots[d++] = (mesh.world[a] + mesh.world[b] + mesh.world[c]) / 3;
        dots[d++] = (mesh.world[a + 1] + mesh.world[b + 1] + mesh.world[c + 1]) / 3;
        dots[d++] = (mesh.world[a + 2] + mesh.world[b + 2] + mesh.world[c + 2]) / 3;
      }
      addOverlay(data.subarray(0, k), 'triangles', SEL_FACE_COLOR, 0.5, 6, 'SelectionOverlayFaces', 124);
      addOverlay(dots.subarray(0, d), 'points', SEL_COLOR, 1, 12, 'SelectionOverlayFaceDots', 125);
    }
  }
  function result(): SelectionResult {
    const active = cache;
    const detail = (set: Set<number>): SelectionDetail[] => {
      const out: SelectionDetail[] = [];
      for (const key of set) {
        if (out.length >= MAX_DETAIL) break;
        const [mi, idx] = decodeKey(key);
        out.push({ mesh: active?.meshes[mi]?.name ?? `Mesh${mi}`, index: idx });
      }
      return out;
    };
    const edges: SelectionResult['edges'] = [];
    for (let mi = 0; mi < selectedEdges.length && edges.length < MAX_DETAIL; mi++) {
      const set = selectedEdges[mi];
      if (!set) continue;
      for (const key of set) {
        if (edges.length >= MAX_DETAIL) break;
        edges.push({
          mesh: active?.meshes[mi]?.name ?? `Mesh${mi}`,
          a: Math.floor(key / KEY_STRIDE),
          b: key % KEY_STRIDE
        });
      }
    }
    const meshes = new Set<string>();
    for (const mi of selectedMeshes) {
      const name = active?.meshes[mi]?.name;
      if (name) meshes.add(name);
    }
    return {
      mode,
      counts: { vertices: selectedVertices.size, edges: edgeCount(), faces: selectedFaces.size },
      vertices: detail(selectedVertices),
      edges,
      faces: detail(selectedFaces),
      meshes: [...meshes]
    };
  }
  function updateHud(): void {
    if (!hud) return;
    const has = selectedVertices.size + edgeCount() + selectedFaces.size > 0;
    hud.hidden = !mode && !has;
    if (hudMode) hudMode.textContent = mode
      ? ({ box: '方框区域', point: '单点', line: '线', face: '面' } as Record<SelectionMode, string>)[mode]
      : '未启用';
    if (hudCount) {
      hudCount.textContent = `点 ${selectedVertices.size} · 线 ${edgeCount()} · 面 ${selectedFaces.size}`;
    }
  }
  function emitChange(): void {
    const payload = result();
    document.dispatchEvent(new CustomEvent('nova3d:selection', { detail: payload }));
  }
  function commit(): void {
    rebuildOverlays();
    updateHud();
    emitChange();
  }
  function clear(): void {
    clearSelected();
    hideMarker();
    commit();
  }
  function addVertex(key: number): void {
    if (!shiftDown) clearSelected();
    selectedVertices.add(key);
    selectedMeshes.add(decodeKey(key)[0]);
  }
  function addEdge(ka: number, kb: number): void {
    const [mia, via] = decodeKey(ka);
    const [mib, vib] = decodeKey(kb);
    if (mia !== mib) return;              
    if (!shiftDown) clearSelected();
    const lo = Math.min(via, vib);
    const hi = Math.max(via, vib);
    edgeSet(mia).add(lo * KEY_STRIDE + hi);
    selectedMeshes.add(mia);
  }
  function addFace(key: number): void {
    if (!shiftDown) clearSelected();
    selectedFaces.add(key);
    selectedMeshes.add(decodeKey(key)[0]);
  }
  function pickVertex(x: number, y: number): number | null {
    const active = ensureCache();
    if (!active) return null;
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    let bestKey: number | null = null;
    let bestDepth = Infinity;
    let bestDist = Infinity;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const cell = active.grid.get(cellKey(cx + ox, cy + oy));
        if (!cell) continue;
        for (const key of cell) {
          const [mi, vi] = decodeKey(key);
          const mesh = active.meshes[mi];
          if (!mesh) continue;
          const sx = mesh.screen[vi * 2];
          const sy = mesh.screen[vi * 2 + 1];
          if (!Number.isFinite(sx)) continue;
          const dist = Math.hypot(sx - x, sy - y);
          if (dist > POINT_RADIUS) continue;
          const d = mesh.depth[vi];
          if (d < bestDepth - 0.0005 || (Math.abs(d - bestDepth) <= 0.0005 && dist < bestDist)) {
            bestDepth = d;
            bestDist = dist;
            bestKey = key;
          }
        }
      }
    }
    return bestKey;
  }
  function pickEdge(x: number, y: number): [number, number] | null {
    const active = ensureCache();
    if (!active) return null;
    let best: [number, number] | null = null;
    let bestDist = EDGE_RADIUS;
    let bestDepth = Infinity;
    const pad = EDGE_RADIUS;
    for (let mi = 0; mi < active.meshes.length; mi++) {
      const mesh = active.meshes[mi];
      const { screen, depth, indices } = mesh;
      const base = mi * KEY_STRIDE;
      const consider = (a: number, b: number): void => {
        const ax = screen[a * 2], ay = screen[a * 2 + 1];
        const bx = screen[b * 2], by = screen[b * 2 + 1];
        if (!Number.isFinite(ax) || !Number.isFinite(bx)) return;
        if (x < Math.min(ax, bx) - pad || x > Math.max(ax, bx) + pad ||
            y < Math.min(ay, by) - pad || y > Math.max(ay, by) + pad) return;
        const dist = distanceToSegment(x, y, ax, ay, bx, by);
        if (dist > EDGE_RADIUS) return;
        const d = (depth[a] + depth[b]) * 0.5;
        if (dist < bestDist - 0.5 || (Math.abs(dist - bestDist) <= 0.5 && d < bestDepth)) {
          bestDist = dist;
          bestDepth = d;
          best = [base + a, base + b];
        }
      };
      for (let t = 0; t < mesh.triangleCount; t++) {
        const ia = indices[t * 3];
        const ib = indices[t * 3 + 1];
        const ic = indices[t * 3 + 2];
        consider(ia, ib);
        consider(ib, ic);
        consider(ic, ia);
      }
    }
    return best;
  }
  function pickFace(x: number, y: number): number | null {
    const active = ensureCache();
    if (!active) return null;
    let best: number | null = null;
    let bestDepth = Infinity;
    let bestScore = FACE_RADIUS;
    const pad = FACE_RADIUS;
    for (let mi = 0; mi < active.meshes.length; mi++) {
      const mesh = active.meshes[mi];
      const { screen, depth, indices } = mesh;
      const base = mi * KEY_STRIDE;
      for (let t = 0; t < mesh.triangleCount; t++) {
        const ia = indices[t * 3];
        const ib = indices[t * 3 + 1];
        const ic = indices[t * 3 + 2];
        const ax = screen[ia * 2], ay = screen[ia * 2 + 1];
        const bx = screen[ib * 2], by = screen[ib * 2 + 1];
        const cx = screen[ic * 2], cy = screen[ic * 2 + 1];
        if (!Number.isFinite(ax) || !Number.isFinite(bx) || !Number.isFinite(cx)) continue;
        const minX = Math.min(ax, bx, cx), maxX = Math.max(ax, bx, cx);
        const minY = Math.min(ay, by, cy), maxY = Math.max(ay, by, cy);
        if (x < minX - pad || x > maxX + pad || y < minY - pad || y > maxY + pad) continue;
        let score = 0;
        if (!pointInTriangle(x, y, ax, ay, bx, by, cx, cy)) {
          score = Math.min(
            distanceToSegment(x, y, ax, ay, bx, by),
            distanceToSegment(x, y, bx, by, cx, cy),
            distanceToSegment(x, y, cx, cy, ax, ay)
          );
          if (score > FACE_RADIUS) continue;
        }
        const d = (depth[ia] + depth[ib] + depth[ic]) / 3;
        if (score < bestScore - 0.5 || (Math.abs(score - bestScore) <= 0.5 && d < bestDepth)) {
          bestScore = score;
          bestDepth = d;
          best = base + t;
        }
      }
    }
    return best;
  }
  function selectBox(x0: number, y0: number, x1: number, y1: number): void {
    const active = ensureCache();
    if (!active) return;
    const left = Math.min(x0, x1);
    const right = Math.max(x0, x1);
    const top = Math.min(y0, y1);
    const bottom = Math.max(y0, y1);
    if (!shiftDown) clearSelected();
    hideMarker();
    for (let mi = 0; mi < active.meshes.length; mi++) {
      const mesh = active.meshes[mi];
      const inside = new Uint8Array(mesh.vertexCount);
      for (let v = 0; v < mesh.vertexCount; v++) {
        const sx = mesh.screen[v * 2];
        const sy = mesh.screen[v * 2 + 1];
        if (!Number.isFinite(sx)) continue;
        if (sx >= left && sx <= right && sy >= top && sy <= bottom) {
          inside[v] = 1;
          selectedVertices.add(mi * KEY_STRIDE + v);
          selectedMeshes.add(mi);
        }
      }
      for (let t = 0; t < mesh.triangleCount; t++) {
        const ia = mesh.indices[t * 3];
        const ib = mesh.indices[t * 3 + 1];
        const ic = mesh.indices[t * 3 + 2];
        if (inside[ia] && inside[ib] && inside[ic]) {
          selectedFaces.add(mi * KEY_STRIDE + t);
          selectedMeshes.add(mi);
        }
        if (inside[ia] && inside[ib]) {
          const lo = ia < ib ? ia : ib;
          const hi = ia < ib ? ib : ia;
          edgeSet(mi).add(lo * KEY_STRIDE + hi);
          selectedMeshes.add(mi);
        }
        if (inside[ib] && inside[ic]) {
          const lo = ib < ic ? ib : ic;
          const hi = ib < ic ? ic : ib;
          edgeSet(mi).add(lo * KEY_STRIDE + hi);
          selectedMeshes.add(mi);
        }
        if (inside[ic] && inside[ia]) {
          const lo = ic < ia ? ic : ia;
          const hi = ic < ia ? ia : ic;
          edgeSet(mi).add(lo * KEY_STRIDE + hi);
          selectedMeshes.add(mi);
        }
      }
    }
    commit();
  }
  function updateMarquee(x0: number, y0: number, x1: number, y1: number): void {
    if (!marquee) return;
    const rect = canvas.getBoundingClientRect();
    const left = Math.min(x0, x1);
    const top = Math.min(y0, y1);
    marquee.style.left = `${rect.left + left}px`;
    marquee.style.top = `${rect.top + top}px`;
    marquee.style.width = `${Math.abs(x1 - x0)}px`;
    marquee.style.height = `${Math.abs(y1 - y0)}px`;
    marquee.hidden = false;
  }
  function hideMarquee(): void {
    if (marquee) marquee.hidden = true;
  }
  function setMode(next: SelectionMode | null): void {
    mode = next;
    dragStart = null;
    hideMarquee();
    hideMarker();
    if (next && !cache) {
      const built = buildCache();
      if (built) {
        cache = built;
        rebuildOverlays();
      }
    }
    canvas.style.cursor = next === 'box' ? 'crosshair' : next ? 'cell' : 'default';
    updateHud();
  }
  function onPointer(event: any): void {
    if (!mode || (event.raw?.deltaY !== undefined)) return;
    if (event.type === 'pointerdown' && event.button !== 0) return;
    const x = event.x as number;
    const y = event.y as number;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (event.type === 'pointerdown') {
      if (mode === 'box') {
        dragStart = { x, y };
        updateMarquee(x, y, x, y);
      } else if (mode === 'point') {
        const key = pickVertex(x, y);
        if (key !== null) {
          addVertex(key);
          showMarker(x, y, 'point');
        } else if (!shiftDown) {
          clearSelected();
          hideMarker();
        }
        commit();
      } else if (mode === 'line') {
        const pair = pickEdge(x, y);
        if (pair) {
          addEdge(pair[0], pair[1]);
          showMarker(x, y, 'line');
        } else if (!shiftDown) {
          clearSelected();
          hideMarker();
        }
        commit();
      } else if (mode === 'face') {
        const key = pickFace(x, y);
        if (key !== null) {
          addFace(key);
          showMarker(x, y, 'face');
        } else if (!shiftDown) {
          clearSelected();
          hideMarker();
        }
        commit();
      }
    } else if (event.type === 'pointermove' && mode === 'box' && dragStart) {
      updateMarquee(dragStart.x, dragStart.y, x, y);
    } else if (event.type === 'pointerup' && mode === 'box' && dragStart) {
      const dx = x - dragStart.x;
      const dy = y - dragStart.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) selectBox(dragStart.x, dragStart.y, x, y);
      dragStart = null;
      hideMarquee();
    }
  }
  engine.onPointer.push(onPointer);
  window.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Shift') shiftDown = true;
    if (event.key === 'Escape' && mode) {
      clear();
      setMode(null);
      document.dispatchEvent(new CustomEvent('nova3d:tool', { detail: { tool: 'rotate' } }));
    }
  });
  window.addEventListener('keyup', (event: KeyboardEvent) => {
    if (event.key === 'Shift') shiftDown = false;
  });
  clearButton?.addEventListener('click', (event) => {
    event.stopPropagation();
    clear();
  });
  document.addEventListener('nova3d:tool', (event: Event) => {
    const tool = (event as CustomEvent<{ tool: string }>).detail?.tool;
    const next: SelectionMode | null =
      tool === 'box-select' ? 'box' :
      tool === 'point-select' ? 'point' :
      tool === 'line-select' ? 'line' :
      tool === 'face-select' ? 'face' : null;
    setMode(next);
  });
  Object.assign(window as unknown as Record<string, unknown>, {
    __novaSelection: {
      get mode() { return mode; },
      setMode,
      clear,
      result,
      invalidate: () => { cache = null; rebuildOverlays(); },
      selectBox,
      bounds: () => {
        const active = ensureCache();
        if (!active) return null;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, valid = 0;
        for (const mesh of active.meshes) {
          for (let v = 0; v < mesh.vertexCount; v++) {
            const x = mesh.screen[v * 2];
            const y = mesh.screen[v * 2 + 1];
            if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            valid++;
          }
        }
        return valid ? { minX, maxX, minY, maxY, valid } : null;
      },
      sample: () => {
        const active = ensureCache();
        if (!active || !active.meshes.length) return null;
        const cx = canvas.clientWidth / 2;
        const cy = canvas.clientHeight / 2;
        let best: { x: number; y: number; mode: 'point' | 'line' | 'face'; key: number } | null = null;
        let bestDist = Infinity;
        for (let mi = 0; mi < active.meshes.length; mi++) {
          const mesh = active.meshes[mi];
          for (let v = 0; v < mesh.vertexCount; v++) {
            const x = mesh.screen[v * 2];
            const y = mesh.screen[v * 2 + 1];
            if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
            const dist = Math.hypot(x - cx, y - cy);
            if (dist < bestDist) {
              bestDist = dist;
              best = { x, y, mode: 'point', key: mi * KEY_STRIDE + v };
            }
          }
        }
        return best;
      },
      stats: () => ({
        mode,
        counts: result().counts,
        cacheVertices: cache?.totalVertices ?? 0,
        cacheTriangles: cache?.totalTriangles ?? 0,
        overlays: overlays.length
      })
    }
  });
  updateHud();
}
