import type { Engine, Node, WebGLRenderer } from '@nova3d/engine';
export type BrushMode = 'smooth' | 'gaussian' | 'sculpt' | 'pressure';
export interface BrushParams {
  radius: number;
  strength: number;
  pressure: number;
  sign: 1 | -1;
}
export interface BrushStats {
  mode: BrushMode | null;
  radius: number;
  strength: number;
  pressure: number;
  givenPressure: number;
  sign: 1 | -1;
  painting: boolean;
  affectedLast: number;
  affectedTotal: number;
  meshName: string;
  vertexCount: number;
  cachedVertices: number;
  maxDelta: number;
}
export interface BrushToolsOptions {
  engine: Engine;
  renderer: WebGLRenderer;
  canvas: HTMLCanvasElement;
  sceneRoot: Node;
  getActiveModelRoot: () => Node | null;
  getCameraNode: () => { camera: any } | null;
  notify?: (message: string, isError?: boolean) => void;
}
interface BrushMesh {
  node: any;
  name: string;
  position: Float32Array;
  stride: number;
  offset: number;
  vertexCount: number;
  normal: Float32Array | null;
  normalStride: number;
  normalOffset: number;
  screen: Float32Array;
  local: Float32Array;
  depth: Float32Array;
}
interface BrushCache {
  key: string;
  width: number;
  height: number;
  meshes: BrushMesh[];
  grid: Map<number, number[]>;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  radiusLocal: number;
  worldPerPixel: number;
}
const AUX_PREFIX = [
  'GeneratedGround', 'PerspectiveGrid', 'Axis', 'ContactShadow', 'CoreContactShadow',
  'GeneratedMovingLight', 'Nova3DLogoBillboard', 'VmRender', 'Editor', 'SelectionOverlay', 'BrushCursor'
];
const KEY_STRIDE = 0x1000000;
const CELL = 24;
const MAX_AFFECTED = 20000;
const MAX_SAMPLES = 12;
const MODE_LABEL: Record<BrushMode, string> = {
  smooth: '平滑画笔',
  gaussian: '高斯模糊画笔',
  sculpt: '雕塑画笔',
  pressure: '压感画笔'
};
const MODE_COLOR: Record<BrushMode, string> = {
  smooth: '#4fd1a5',
  gaussian: '#7aa8ff',
  sculpt: '#ff8a5c',
  pressure: '#d68cff'
};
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
function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
export function installBrushTools(options: BrushToolsOptions): void {
  const { engine, canvas, sceneRoot } = options;
  const hud = document.getElementById('brush-hud');
  const hudMode = document.getElementById('brush-hud-mode');
  const hudInfo = document.getElementById('brush-hud-info');
  const radiusInput = document.getElementById('brush-radius') as HTMLInputElement | null;
  const strengthInput = document.getElementById('brush-strength') as HTMLInputElement | null;
  const pressureInput = document.getElementById('brush-pressure') as HTMLInputElement | null;
  const signButton = document.getElementById('brush-sign') as HTMLButtonElement | null;
  const restoreButton = document.getElementById('brush-restore') as HTMLButtonElement | null;
  const cursor = document.getElementById('brush-cursor') as HTMLDivElement | null;
  let mode: BrushMode | null = null;
  let cache: BrushCache | null = null;
  let geometryEpoch = 0;
  let painting = false;
  let altDown = false;
  let affectedLast = 0;
  let affectedTotal = 0;
  let maxDelta = 0;
  let params: BrushParams = { radius: 64, strength: 0.45, pressure: 0.65, sign: 1 };
  let lastPressure = 0;
  const originals = new Map<any, Float32Array>();
  function cameraKey(): string {
    const cam = options.getCameraNode()?.camera;
    if (!cam?.viewProjectionMatrix) return 'no-camera';
    const e = cam.viewProjectionMatrix.elements as Float32Array;
    let s = '';
    for (let i = 0; i < 16; i++) s += (Math.round(e[i] * 100000) / 100000) + ',';
    const vp = cam.viewport ?? { x: 0, y: 0, width: 1, height: 1 };
    return s + `${vp.x},${vp.y},${vp.width},${vp.height}`;
  }
  function paneRect(): { left: number; top: number; width: number; height: number } {
    const vp = options.getCameraNode()?.camera?.viewport ?? { x: 0, y: 0, width: 1, height: 1 };
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    return {
      left: vp.x * width,
      top: (1 - vp.y - vp.height) * height,
      width: Math.max(1, vp.width * width),
      height: Math.max(1, vp.height * height)
    };
  }
  function buildCache(): BrushCache | null {
    const root = options.getActiveModelRoot() ?? sceneRoot;
    const camera = options.getCameraNode()?.camera;
    if (!root || !camera?.viewProjectionMatrix) return null;
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const rect = paneRect();
    const vp = camera.viewProjectionMatrix.elements as Float32Array;
    const meshes: BrushMesh[] = [];
    const grid = new Map<number, number[]>();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    root.traverse((item: any) => {
      if (!item || item.visible === false || !item.geometry?.data) return;
      const data = item.geometry.data;
      if (data.drawMode === 'lines' || data.drawMode === 'points') return;
      const name = String(item.name || 'Mesh');
      if (AUX_PREFIX.some((p) => name.startsWith(p))) return;
      if (data.material?.type === 'overlay' || item.material?.type === 'overlay') return;
      const attr = data.attributes?.position;
      if (!attr?.data) return;
      const pos = attr.data as Float32Array;
      const size = attr.size || 3;
      const stride = attr.stride ? attr.stride / 4 : size;
      const offset = attr.offset ? attr.offset / 4 : 0;
      const vertexCount = item.geometry.vertexCount ?? Math.floor((pos.length - offset) / stride);
      if (vertexCount < 3) return;
      item.updateWorldMatrix?.(item.parent ? item.parent.worldMatrix : null);
      const world = item.worldMatrix?.elements as Float32Array | undefined;
      if (!world) return;
      const mvp = multiplyMat4(vp, world);
      const normalAttr = data.attributes?.normal;
      const normal = normalAttr?.data ? (normalAttr.data as Float32Array) : null;
      const normalStride = normalAttr?.stride ? normalAttr.stride / 4 : 3;
      const normalOffset = normalAttr?.offset ? normalAttr.offset / 4 : 0;
      const screen = new Float32Array(vertexCount * 2);
      const local = new Float32Array(vertexCount * 3);
      const depth = new Float32Array(vertexCount);
      for (let v = 0; v < vertexCount; v++) {
        const base = offset + v * stride;
        const x = pos[base], y = pos[base + 1], z = pos[base + 2];
        local[v * 3] = x; local[v * 3 + 1] = y; local[v * 3 + 2] = z;
        const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
        if (Math.abs(cw) < 1e-9) {
          screen[v * 2] = NaN; screen[v * 2 + 1] = NaN; depth[v] = Infinity;
          continue;
        }
        const inv = 1 / cw;
        const ndcX = (mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12]) * inv;
        const ndcY = (mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13]) * inv;
        depth[v] = (mvp[2] * x + mvp[6] * y + mvp[10] * z + mvp[14]) * inv;
        const sx = rect.left + (ndcX * 0.5 + 0.5) * rect.width;
        const sy = rect.top + (0.5 - ndcY * 0.5) * rect.height;
        screen[v * 2] = sx; screen[v * 2 + 1] = sy;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
        const key = meshes.length * KEY_STRIDE + v;
        const ck = cellKey(Math.floor(sx / CELL), Math.floor(sy / CELL));
        let cell = grid.get(ck);
        if (!cell) { cell = []; grid.set(ck, cell); }
        cell.push(key);
      }
      meshes.push({
        node: item, name, position: pos, stride, offset, vertexCount,
        normal, normalStride, normalOffset, screen, local, depth
      });
    });
    if (!meshes.length) return null;
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    let extent = 0;
    for (const mesh of meshes) {
      for (let v = 0; v < mesh.vertexCount; v += Math.max(1, Math.floor(mesh.vertexCount / 2048))) {
        const x = mesh.local[v * 3], y = mesh.local[v * 3 + 1], z = mesh.local[v * 3 + 2];
        const r = Math.hypot(x, y, z);
        if (r > extent) extent = r;
      }
    }
    const worldPerPixel = (extent * 2) / Math.max(spanX, spanY);
    return {
      key: `${cameraKey()}|${width}x${height}|e${geometryEpoch}`,
      width, height, meshes, grid, minX, minY, maxX, maxY,
      radiusLocal: extent || 1, worldPerPixel
    };
  }
  function ensureCache(): BrushCache | null {
    const key = `${cameraKey()}|${canvas.clientWidth || 1}x${canvas.clientHeight || 1}|e${geometryEpoch}`;
    if (cache?.key === key) return cache;
    cache = buildCache();
    return cache;
  }
  function invalidate(): void {
    cache = null;
    geometryEpoch++;
  }
  function ensureOriginal(mesh: BrushMesh): void {
    if (!originals.has(mesh.node)) originals.set(mesh.node, mesh.position.slice() as Float32Array);
  }
  function restore(): boolean {
    if (!originals.size) return false;
    for (const [node, data] of originals) {
      const attr = node?.geometry?.data?.attributes?.position;
      if (!attr?.data) continue;
      (attr.data as Float32Array).set(data);
      node.geometry.markDirty();
    }
    originals.clear();
    affectedLast = 0;
    affectedTotal = 0;
    maxDelta = 0;
    invalidate();
    options.notify?.('画笔修改已复原');
    return true;
  }
  function currentPressure(raw: any): number {
    if (raw?.pointerType === 'pen' && typeof raw.pressure === 'number' && raw.pressure > 0) {
      return clamp(raw.pressure, 0, 1);
    }
    return clamp(params.pressure, 0, 1);
  }
  function effectiveRadius(pressure: number): number {
    return mode === 'pressure' ? params.radius * (0.35 + 0.65 * pressure) : params.radius;
  }
  function collect(x: number, y: number, radius: number): { key: number; dist: number; weight: number }[] {
    const active = cache;
    if (!active) return [];
    const list: { key: number; dist: number; weight: number }[] = [];
    const r2 = radius * radius;
    const c0x = Math.floor((x - radius) / CELL), c1x = Math.floor((x + radius) / CELL);
    const c0y = Math.floor((y - radius) / CELL), c1y = Math.floor((y + radius) / CELL);
    for (let cx = c0x; cx <= c1x; cx++) {
      for (let cy = c0y; cy <= c1y; cy++) {
        const cell = active.grid.get(cellKey(cx, cy));
        if (!cell) continue;
        for (const key of cell) {
          const [mi, vi] = decodeKey(key);
          const mesh = active.meshes[mi];
          if (!mesh) continue;
          const sx = mesh.screen[vi * 2], sy = mesh.screen[vi * 2 + 1];
          if (!Number.isFinite(sx)) continue;
          const d2 = (sx - x) * (sx - x) + (sy - y) * (sy - y);
          if (d2 > r2) continue;
          const d = Math.sqrt(d2);
          const t = d / Math.max(1, radius);
          const weight = (1 - t * t) * (1 - t * t);
          list.push({ key, dist: d, weight });
        }
      }
    }
    if (list.length > MAX_AFFECTED) {
      const stride = list.length / MAX_AFFECTED;
      const sampled: typeof list = [];
      for (let i = 0; i < MAX_AFFECTED; i++) sampled.push(list[Math.floor(i * stride)]);
      return sampled;
    }
    list.sort((a, b) => a.dist - b.dist);
    return list;
  }
  function livePos(mesh: BrushMesh, vi: number, out: number[]): void {
    const b = mesh.offset + vi * mesh.stride;
    out[0] = mesh.position[b];
    out[1] = mesh.position[b + 1];
    out[2] = mesh.position[b + 2];
  }
  function neighborAverage(meshIndex: number, vi: number, x: number, y: number, radius: number): number[] {
    const active = cache!;
    const mesh = active.meshes[meshIndex];
    const out = [0, 0, 0];
    let n = 0;
    const c0x = Math.floor((x - radius) / CELL), c1x = Math.floor((x + radius) / CELL);
    const c0y = Math.floor((y - radius) / CELL), c1y = Math.floor((y + radius) / CELL);
    outer:
    for (let cx = c0x; cx <= c1x; cx++) {
      for (let cy = c0y; cy <= c1y; cy++) {
        const cell = active.grid.get(cellKey(cx, cy));
        if (!cell) continue;
        const step = Math.max(1, Math.floor(cell.length / 8));
        for (let i = 0; i < cell.length; i += step) {
          const key = cell[i];
          const [mi, vj] = decodeKey(key);
          if (mi !== meshIndex || vj === vi) continue;
          const m = active.meshes[mi];
          const sx = m.screen[vj * 2], sy = m.screen[vj * 2 + 1];
          if (!Number.isFinite(sx)) continue;
          if ((sx - x) ** 2 + (sy - y) ** 2 > radius * radius) continue;
          const p: number[] = [];
          livePos(m, vj, p);
          out[0] += p[0]; out[1] += p[1]; out[2] += p[2];
          n++;
          if (n >= MAX_SAMPLES) break outer;
        }
      }
    }
    if (n) { out[0] /= n; out[1] /= n; out[2] /= n; return out; }
    livePos(mesh, vi, out);
    return out;
  }
  function localNormal(mesh: BrushMesh, vi: number, out: number[]): void {
    if (mesh.normal) {
      const b = mesh.normalOffset + vi * mesh.normalStride;
      if (b + 2 < mesh.normal.length) {
        const nx = mesh.normal[b], ny = mesh.normal[b + 1], nz = mesh.normal[b + 2];
        const len = Math.hypot(nx, ny, nz);
        if (len > 1e-8) { out[0] = nx / len; out[1] = ny / len; out[2] = nz / len; return; }
      }
    }
    const x = mesh.local[vi * 3], y = mesh.local[vi * 3 + 1], z = mesh.local[vi * 3 + 2];
    const len = Math.hypot(x, y, z) || 1;
    out[0] = x / len; out[1] = y / len; out[2] = z / len;
  }
  function paintAt(x: number, y: number, pressure: number): number {
    const active = ensureCache();
    if (!active) return 0;
    const radius = effectiveRadius(pressure);
    const hits = collect(x, y, radius);
    if (!hits.length) return 0;
    const strength = clamp(params.strength, 0, 1);
    const amplitude = radius * active.worldPerPixel * strength * 0.4;
    const sign = altDown ? (params.sign === 1 ? -1 : 1) : params.sign;
    const centroid = [0, 0, 0];
    let wsum = 0;
    if (mode === 'gaussian' || mode === 'pressure') {
      const sigma = Math.max(1, radius * 0.4);
      const twoSigma2 = 2 * sigma * sigma;
      const p: number[] = [];
      for (const hit of hits) {
        const [mi, vi] = decodeKey(hit.key);
        const mesh = active.meshes[mi];
        if (!mesh) continue;
        livePos(mesh, vi, p);
        const w = Math.exp(-(hit.dist * hit.dist) / twoSigma2);
        centroid[0] += p[0] * w; centroid[1] += p[1] * w; centroid[2] += p[2] * w;
        wsum += w;
      }
      if (wsum > 0) { centroid[0] /= wsum; centroid[1] /= wsum; centroid[2] /= wsum; }
    }
    const p: number[] = [];
    const n: number[] = [];
    let applied = 0;
    let localMax = 0;
    const touched = new Set<any>();
    for (const hit of hits) {
      const [mi] = decodeKey(hit.key);
      const mesh = active.meshes[mi];
      if (mesh) touched.add(mesh);
    }
    for (const mesh of touched) ensureOriginal(mesh);
    for (const hit of hits) {
      const [mi, vi] = decodeKey(hit.key);
      const mesh = active.meshes[mi];
      if (!mesh) continue;
      livePos(mesh, vi, p);
      let dx = 0, dy = 0, dz = 0;
      if (mode === 'smooth') {
        const target = neighborAverage(mi, vi, x, y, Math.max(6, radius * 0.28));
        const k = strength * hit.weight * 0.55;
        dx = (target[0] - p[0]) * k;
        dy = (target[1] - p[1]) * k;
        dz = (target[2] - p[2]) * k;
      } else if (mode === 'gaussian') {
        const k = strength * hit.weight * 0.45;
        dx = (centroid[0] - p[0]) * k;
        dy = (centroid[1] - p[1]) * k;
        dz = (centroid[2] - p[2]) * k;
      } else if (mode === 'sculpt') {
        localNormal(mesh, vi, n);
        const k = amplitude * hit.weight * sign;
        dx = n[0] * k; dy = n[1] * k; dz = n[2] * k;
      } else {
        localNormal(mesh, vi, n);
        const k = amplitude * hit.weight * sign * pressure;
        dx = n[0] * k; dy = n[1] * k; dz = n[2] * k;
      }
      const d = Math.hypot(dx, dy, dz);
      if (!(d > 0)) continue;
      const base = mesh.offset + vi * mesh.stride;
      mesh.position[base] += dx;
      mesh.position[base + 1] += dy;
      mesh.position[base + 2] += dz;
      if (d > localMax) localMax = d;
      applied++;
      touched.add(mesh);
    }
    for (const mesh of touched) mesh.node.geometry.markDirty();
    affectedLast = applied;
    affectedTotal += applied;
    if (localMax > maxDelta) maxDelta = localMax;
    updateHud();
    return applied;
  }
  function updateCursor(x: number, y: number, pressure: number): void {
    if (!cursor) return;
    if (!mode) { cursor.hidden = true; return; }
    const rect = canvas.getBoundingClientRect();
    const r = effectiveRadius(pressure);
    cursor.style.left = `${rect.left + x}px`;
    cursor.style.top = `${rect.top + y}px`;
    cursor.style.width = `${r * 2}px`;
    cursor.style.height = `${r * 2}px`;
    cursor.style.borderColor = MODE_COLOR[mode];
    cursor.style.boxShadow = `0 0 18px ${MODE_COLOR[mode]}55, inset 0 0 24px ${MODE_COLOR[mode]}22`;
    cursor.hidden = false;
  }
  function hideCursor(): void {
    if (cursor) cursor.hidden = true;
  }
  function updateHud(): void {
    if (!hud) return;
    hud.hidden = !mode;
    if (!mode) return;
    hud.dataset.mode = mode;
    if (hudMode) {
      hudMode.textContent = MODE_LABEL[mode];
      hudMode.style.color = MODE_COLOR[mode];
    }
    if (hudInfo) {
      hudInfo.textContent =
        `R ${params.radius.toFixed(0)}px · 力 ${params.strength.toFixed(2)} · 压 ${lastPressure.toFixed(2)} · ` +
        `本笔 ${affectedLast} · 累计 ${affectedTotal} · 位移 ${maxDelta.toExponential(1)}`;
    }
    if (signButton) signButton.textContent = params.sign === 1 ? '推 +' : '拉 −';
  }
  function setMode(next: BrushMode | null): void {
    mode = next;
    painting = false;
    affectedLast = 0;
    hideCursor();
    updateHud();
    if (next) options.notify?.(`${MODE_LABEL[next]}已启用：在模型上拖动即可修改顶点`);
  }
  function setParams(next: Partial<BrushParams>): void {
    params = { ...params, ...next };
    if (radiusInput) radiusInput.value = String(params.radius);
    if (strengthInput) strengthInput.value = String(params.strength);
    if (pressureInput) pressureInput.value = String(params.pressure);
    updateHud();
  }
  function onPointer(event: any): void {
    if (!mode || event.raw?.deltaY !== undefined) return;
    if (event.type === 'pointerdown' && event.button !== 0) return;
    const x = event.x as number;
    const y = event.y as number;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const pressure = currentPressure(event.raw);
    lastPressure = pressure;
    if (event.raw?.altKey !== undefined) altDown = !!event.raw.altKey;
    if (event.type === 'pointerdown') {
      painting = true;
      ensureCache();
      paintAt(x, y, pressure);
      updateCursor(x, y, pressure);
    } else if (event.type === 'pointermove') {
      updateCursor(x, y, pressure);
      if (painting) paintAt(x, y, pressure);
    } else if (event.type === 'pointerup') {
      painting = false;
    }
  }
  engine.onPointer.push(onPointer);
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Alt') altDown = true;
    if (e.key === 'Escape' && mode) {
      setMode(null);
      document.dispatchEvent(new CustomEvent('nova3d:tool', { detail: { tool: 'rotate' } }));
    }
  });
  window.addEventListener('keyup', (e: KeyboardEvent) => {
    if (e.key === 'Alt') altDown = false;
  });
  canvas.addEventListener('pointerleave', hideCursor);
  radiusInput?.addEventListener('input', () => setParams({ radius: Number(radiusInput.value) }));
  strengthInput?.addEventListener('input', () => setParams({ strength: Number(strengthInput.value) }));
  pressureInput?.addEventListener('input', () => setParams({ pressure: Number(pressureInput.value) }));
  signButton?.addEventListener('click', (e) => {
    e.stopPropagation();
    setParams({ sign: params.sign === 1 ? -1 : 1 });
  });
  restoreButton?.addEventListener('click', (e) => {
    e.stopPropagation();
    restore();
  });
  document.addEventListener('nova3d:tool', (event: Event) => {
    const tool = (event as CustomEvent<{ tool: string }>).detail?.tool;
    const next: BrushMode | null =
      tool === 'smooth-brush' ? 'smooth' :
      tool === 'gaussian-brush' ? 'gaussian' :
      tool === 'sculpt-brush' ? 'sculpt' :
      tool === 'pressure-brush' ? 'pressure' : null;
    setMode(next);
  });
  Object.assign(window as unknown as Record<string, unknown>, {
    __novaBrush: {
      get mode() { return mode; },
      setMode,
      setParams,
      paint: (x: number, y: number, p?: number) => {
        const pressure = p ?? currentPressure(null);
        lastPressure = pressure;
        const n = paintAt(x, y, pressure);
        updateCursor(x, y, pressure);
        return n;
      },
      stats: (): BrushStats => ({
        mode, radius: params.radius, strength: params.strength,
        pressure: params.pressure, givenPressure: lastPressure, sign: params.sign,
        painting, affectedLast, affectedTotal,
        meshName: cache?.meshes[0]?.name ?? '',
        vertexCount: cache?.meshes.reduce((s, m) => s + m.vertexCount, 0) ?? 0,
        cachedVertices: cache?.meshes.reduce((s, m) => s + m.vertexCount, 0) ?? 0,
        maxDelta
      }),
      invalidate,
      restore,
      sample: () => {
        const active = ensureCache();
        if (!active) return null;
        return {
          x: (active.minX + active.maxX) / 2,
          y: (active.minY + active.maxY) / 2,
          minX: active.minX, minY: active.minY, maxX: active.maxX, maxY: active.maxY
        };
      }
    }
  });
  updateHud();
}
