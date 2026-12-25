import {
  graphs, ops,
  edgeMidpointStep, taubinStep, detectSymmetryAxis, mirrorPairs, symmetryStep, symmetryError,
  type Field, type Edges, type EvolveStep, type SymmetryPlane
} from '@nova3d/xiaomo/spatial';
export type ModelOperator = 'denoise' | 'smooth' | 'inpaint' | 'edges';
export type ModelPointMode = 'smooth' | 'denoise';
export type ModelQualityMode = 'edgeSmooth' | 'vertexFlatten' | 'faceSymmetry';
export interface QualityParams extends ModelDeformParams {
  strength?: number;
}
export interface ModelDeformParams {
  kappa?: number;
  mu?: number;
  steps?: number;
  k?: number;
  amplitude?: number;
}
export interface ModelDeformState {
  ok: boolean;
  modelName: string;
  meshName: string;
  vertexCount: number;
  controlCount: number;
  edgeCount: number;
  operator: string;
  step: number;
  totalSteps: number;
  energy: number;
  maxDelta: number;
  maxMove: number;
  running: boolean;
  applied: boolean;
  symmetry?: { axis: 'X' | 'Y' | 'Z'; error: number };
  error?: string;
}
export interface ModelDeformBridge {
  available: boolean;
  state: () => ModelDeformState;
  info: () => { ok: boolean; modelName: string; meshName: string; vertices: number; triangles: number; ready: boolean };
  prepare: (controlCount?: number, k?: number) => ModelDeformState;
  applyOperator: (op: ModelOperator, params?: ModelDeformParams, onFrame?: (s: ModelDeformState) => void) => Promise<ModelDeformState>;
  applyPointCloud: (mode: ModelPointMode, params?: ModelDeformParams, onFrame?: (s: ModelDeformState) => void) => Promise<ModelDeformState>;
  applyComparison: (params?: ModelDeformParams, onFrame?: (s: ModelDeformState) => void) => Promise<ModelDeformState[]>;
  applyQuality: (mode: ModelQualityMode, params?: QualityParams, onFrame?: (s: ModelDeformState) => void) => Promise<ModelDeformState>;
  restore: () => boolean;
}
interface MeshRef {
  mesh: any;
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
  modelName: string;
  orig: Float32Array;
  controls: Field;
  ctrlIndices: Int32Array;
  edges: Edges;
  mapJ0: Int32Array;
  mapJ1: Int32Array;
  mapT: Float32Array;
  mask: Uint8Array;
  radius: number;
}
function cloneField(X: Field): Field {
  return { data: Float64Array.from(X.data), rows: X.rows, cols: X.cols };
}
function pickMesh(): MeshRef | null {
  const nova = (window as any).nova;
  const root = nova?.activeModel?.root || nova?.engine?.world?.root;
  if (!root || typeof root.traverse !== 'function') return null;
  let best: MeshRef | null = null;
  root.traverse((node: any) => {
    if (!node || node.visible === false || !node.geometry?.data?.attributes?.position) return;
    const attr = node.geometry.data.attributes.position;
    if (!attr.data || attr.data.length < 9) return;
    const size = attr.size || 3;
    const stride = attr.stride ? attr.stride / 4 : size;
    const offset = attr.offset ? attr.offset / 4 : 0;
    const vertexCount = node.geometry.vertexCount ?? Math.floor((attr.data.length - offset) / stride);
    if (vertexCount < 3) return;
    if (!best || vertexCount > best.vertexCount) {
      const idx = node.geometry.data.indices;
      best = {
        mesh: node,
        geometry: node.geometry,
        posAttr: attr,
        position: attr.data as Float32Array,
        stride,
        offset,
        vertexCount,
        triangleCount: idx ? Math.floor(idx.length / 3) : Math.floor(vertexCount / 3)
      };
    }
  });
  return best;
}
function modelRadius(mesh: MeshRef): number {
  let maxR = 0;
  const { position, offset, stride, vertexCount } = mesh;
  let cx = 0, cy = 0, cz = 0;
  const sample = Math.min(vertexCount, 4096);
  const stepC = Math.max(1, Math.floor(vertexCount / sample));
  for (let i = 0; i < vertexCount; i += stepC) {
    const b = offset + i * stride;
    cx += position[b]; cy += position[b + 1]; cz += position[b + 2];
  }
  cx /= sample; cy /= sample; cz /= sample;
  for (let i = 0; i < vertexCount; i += stepC) {
    const b = offset + i * stride;
    const dx = position[b] - cx, dy = position[b + 1] - cy, dz = position[b + 2] - cz;
    const r = dx * dx + dy * dy + dz * dz;
    if (r > maxR) maxR = r;
  }
  return Math.sqrt(maxR) || 1;
}
export function installModelDeformBridge(): void {
  let prepared: Prepared | null = null;
  let state: ModelDeformState = {
    ok: false, modelName: '', meshName: '', vertexCount: 0, controlCount: 0, edgeCount: 0,
    operator: '', step: 0, totalSteps: 0, energy: 0, maxDelta: 0, maxMove: 0,
    running: false, applied: false
  };
  function baseState(): ModelDeformState {
    const p = prepared;
    return {
      ...state,
      ok: !!p,
      modelName: p?.modelName ?? '',
      meshName: p?.mesh.mesh.name ?? '',
      vertexCount: p?.mesh.vertexCount ?? 0,
      controlCount: p?.controls.rows ?? 0,
      edgeCount: p ? Math.floor(p.edges.count / 2) : 0
    };
  }
  function prepare(controlCount = 1400, k = 8): ModelDeformState {
    const mesh = pickMesh();
    if (!mesh) {
      state = { ...baseState(), error: '场景中未找到可变形的模型网格', applied: false };
      return state;
    }
    try {
      const V = mesh.vertexCount;
      const n = Math.max(64, Math.min(controlCount, V));
      const ctrlData = new Float64Array(n * 3);
      const ctrlIndices = new Int32Array(n);
      for (let j = 0; j < n; j++) {
        const vi = Math.min(V - 1, Math.floor(j * V / n));
        ctrlIndices[j] = vi;
        const b = mesh.offset + vi * mesh.stride;
        ctrlData[j * 3] = mesh.position[b];
        ctrlData[j * 3 + 1] = mesh.position[b + 1];
        ctrlData[j * 3 + 2] = mesh.position[b + 2];
      }
      const controls: Field = { data: ctrlData, rows: n, cols: 3 };
      const edges = graphs.knnGraph(controls, k);
      const mapJ0 = new Int32Array(V);
      const mapJ1 = new Int32Array(V);
      const mapT = new Float32Array(V);
      for (let vi = 0; vi < V; vi++) {
        const p = vi * n / V;
        let a = Math.floor(p);
        if (a < 0) a = 0;
        if (a >= n) a = n - 1;
        let b = a + 1;
        if (b >= n) b = n - 1;
        mapJ0[vi] = a;
        mapJ1[vi] = b;
        mapT[vi] = Math.max(0, Math.min(1, p - a));
      }
      const mask = new Uint8Array(n).fill(1);
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < n; j++) { cx += ctrlData[j * 3]; cy += ctrlData[j * 3 + 1]; cz += ctrlData[j * 3 + 2]; }
      cx /= n; cy /= n; cz /= n;
      const rad = modelRadius(mesh);
      for (let j = 0; j < n; j++) {
        const dx = ctrlData[j * 3] - cx, dy = ctrlData[j * 3 + 1] - cy, dz = ctrlData[j * 3 + 2] - cz;
        if (dx * dx + dy * dy + dz * dz < (rad * 0.42) ** 2) mask[j] = 0;
      }
      prepared = {
        mesh,
        modelName: (window as any).nova?.activeModel ? '当前模型' : '场景模型',
        orig: (mesh.position.slice(0, mesh.position.length) as Float32Array),
        controls, ctrlIndices, edges, mapJ0, mapJ1, mapT, mask, radius: rad
      };
      state = {
        ok: true, modelName: prepared.modelName, meshName: String(mesh.mesh.name || 'Mesh'),
        vertexCount: V, controlCount: n, edgeCount: Math.floor(edges.count / 2),
        operator: '', step: 0, totalSteps: 0, energy: 0, maxDelta: 0, maxMove: 0,
        running: false, applied: false, error: undefined
      };
      return state;
    } catch (e) {
      prepared = null;
      state = { ...baseState(), error: e instanceof Error ? e.message : String(e), applied: false };
      return state;
    }
  }
  function ensurePrepared(controlCount = 1400, k = 8): ModelDeformState {
    if (!prepared) return prepare(controlCount, k);
    const mesh = pickMesh();
    if (!mesh || mesh.vertexCount !== prepared.mesh.vertexCount || mesh.geometry !== prepared.mesh.geometry) {
      return prepare(controlCount, k);
    }
    return baseState();
  }
  function writeDeform(delta: Float64Array, amplitude: number): number {
    const p = prepared!;
    const m = p.mesh;
    const { position, offset, stride, vertexCount } = m;
    const V = vertexCount;
    let peak = 0;
    for (let i = 0; i < delta.length; i++) {
      const a = Math.abs(delta[i]);
      if (a > peak) peak = a;
    }
    const cap = p.radius * amplitude;
    const scale = peak > cap ? cap / peak : 1;
    let maxMove = 0;
    for (let vi = 0; vi < V; vi++) {
      const a = p.mapJ0[vi] * 3, b = p.mapJ1[vi] * 3, t = p.mapT[vi];
      const base = offset + vi * stride;
      for (let c = 0; c < 3; c++) {
        const d = (delta[a + c] * (1 - t) + delta[b + c] * t) * scale;
        const nv = p.orig[base + c] + d;
        position[base + c] = nv;
        const ad = Math.abs(d);
        if (ad > maxMove) maxMove = ad;
      }
    }
    m.geometry.markDirty();
    return maxMove;
  }
  function restore(): boolean {
    if (!prepared) return false;
    const m = prepared.mesh;
    m.position.set(prepared.orig);
    m.geometry.markDirty();
    state = { ...baseState(), applied: false, step: 0, totalSteps: 0, energy: 0, maxDelta: 0, maxMove: 0 };
    return true;
  }
  function safeDt(kappa: number, mu: number): number {
    const maxDeg = 16;
    const byDiff = (0.6 * 2.7) / Math.max(kappa * 2 * maxDeg, 1e-12);
    const byAnchor = mu > 0 ? 0.9 / (mu + 1e-9) : Infinity;
    return Math.min(byDiff, byAnchor, 0.25);
  }
  function nextFrame(): Promise<void> {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }
  async function evolveOnModel(
    label: string,
    buildStep: (step: number, total: number) => { delta: Float64Array; energy: number; maxDelta: number },
    params: ModelDeformParams,
    onFrame?: (s: ModelDeformState) => void,
    extraState?: Partial<ModelDeformState>
  ): Promise<ModelDeformState> {
    const steps = Math.max(1, Math.min(240, Math.floor(params.steps ?? 40)));
    state = { ...baseState(), ...extraState, operator: label, running: true, step: 0, totalSteps: steps, applied: true, error: undefined };
    try {
      for (let s = 0; s < steps; s++) {
        const { delta, energy, maxDelta } = buildStep(s, steps);
        const maxMove = writeDeform(delta, params.amplitude ?? 0.22);
        state = { ...baseState(), ...extraState, operator: label, running: true, step: s + 1, totalSteps: steps, energy, maxDelta, maxMove, applied: true };
        onFrame?.(state);
        await nextFrame();
      }
      state = { ...state, running: false };
      return state;
    } catch (e) {
      state = { ...baseState(), ...extraState, operator: label, running: false, error: e instanceof Error ? e.message : String(e) };
      return state;
    }
  }
  async function applyOperator(
    op: ModelOperator,
    params: ModelDeformParams = {},
    onFrame?: (s: ModelDeformState) => void
  ): Promise<ModelDeformState> {
    ensurePrepared();
    if (!prepared) return { ...baseState(), error: '模型未就绪' };
    const p = prepared;
    const kappa = Math.max(0.05, Math.min(10, params.kappa ?? 1));
    const mu = Math.max(0, Math.min(50, params.mu ?? 2));
    const dt = safeDt(kappa, mu);
    const X0 = p.controls;
    let X = cloneField(X0);
    let energy = 0, maxDelta = 0;
    let edgeDelta: Float64Array | null = null;
    if (op === 'edges') {
      const O = ops.edgeResponse(X0, p.edges, kappa, 1, 1, 1, { dt });
      edgeDelta = Float64Array.from(O.data);
    }
    const buildStep = (step: number, total: number): { delta: Float64Array; energy: number; maxDelta: number } => {
      if (op === 'edges') {
        const t = (step + 1) / total;
        const delta = new Float64Array(edgeDelta!.length);
        for (let i = 0; i < delta.length; i++) delta[i] = edgeDelta![i] * t;
        let e = 0;
        for (let i = 0; i < delta.length; i++) e += delta[i] * delta[i];
        energy = e / Math.max(1, delta.length);
        maxDelta = t;
        return { delta, energy, maxDelta };
      }
      const extra: any = { steps: 1, kappa, dt, observer: (info: EvolveStep) => { energy = info.energy; maxDelta = info.maxDelta; } };
      if (op === 'denoise') { extra.mu = mu; extra.anchor = X0; }
      if (op === 'inpaint') { extra.mu = mu; extra.anchor = X0; extra.mask = p.mask; extra.pin = true; }
      const res = ops.evolve(X, p.edges, extra);
      X = res.X;
      const delta = new Float64Array(X.data.length);
      for (let i = 0; i < X.data.length; i++) delta[i] = X.data[i] - X0.data[i];
      return { delta, energy, maxDelta };
    };
    return evolveOnModel(`模型·${op}`, buildStep, params, onFrame);
  }
  async function applyPointCloud(
    mode: ModelPointMode,
    params: ModelDeformParams = {},
    onFrame?: (s: ModelDeformState) => void
  ): Promise<ModelDeformState> {
    ensurePrepared();
    if (!prepared) return { ...baseState(), error: '模型未就绪' };
    const p = prepared;
    const kappa = Math.max(0.05, Math.min(10, params.kappa ?? 1));
    const mu = Math.max(0, Math.min(50, params.mu ?? 0.6));
    const dt = safeDt(kappa, mu);
    const X0 = p.controls;
    let X = cloneField(X0);
    let energy = 0, maxDelta = 0;
    const buildStep = (_step: number, _total: number): { delta: Float64Array; energy: number; maxDelta: number } => {
      const res = mode === 'denoise'
        ? ops.denoisePoints(X, p.edges, 1, kappa, mu, { dt, observer: (i: EvolveStep) => { energy = i.energy; maxDelta = i.maxDelta; } })
        : ops.smoothPoints(X, p.edges, 1, kappa, { dt, observer: (i: EvolveStep) => { energy = i.energy; maxDelta = i.maxDelta; } });
      X = res;
      const delta = new Float64Array(X.data.length);
      for (let i = 0; i < X.data.length; i++) delta[i] = X.data[i] - X0.data[i];
      return { delta, energy, maxDelta };
    };
    return evolveOnModel(`模型点云·${mode}`, buildStep, params, onFrame);
  }
  async function applyComparison(
    params: ModelDeformParams = {},
    onFrame?: (s: ModelDeformState) => void
  ): Promise<ModelDeformState[]> {
    const results: ModelDeformState[] = [];
    for (const op of ['denoise', 'smooth', 'inpaint', 'edges'] as ModelOperator[]) {
      restore();
      const r = await applyOperator(op, params, onFrame);
      results.push(r);
    }
    return results;
  }
  async function applyQuality(
    mode: ModelQualityMode,
    params: QualityParams = {},
    onFrame?: (s: ModelDeformState) => void
  ): Promise<ModelDeformState> {
    ensurePrepared();
    if (!prepared) return { ...baseState(), error: '模型未就绪' };
    const p = prepared;
    const X0 = p.controls;
    const strength = Math.max(0.01, Math.min(0.95, params.strength ?? 0.3));
    let plane: SymmetryPlane | null = null;
    let pairs: Int32Array | null = null;
    let extraState: Partial<ModelDeformState> | undefined;
    if (mode === 'faceSymmetry') {
      plane = detectSymmetryAxis(X0);
      pairs = mirrorPairs(X0, plane);
      const axisName = (['X', 'Y', 'Z'] as const)[plane.axis];
      extraState = { symmetry: { axis: axisName, error: plane.error } };
    }
    let X = cloneField(X0);
    let energy = 0, maxDelta = 0;
    const buildStep = (_step: number, _total: number): { delta: Float64Array; energy: number; maxDelta: number } => {
      let next: Field;
      if (mode === 'edgeSmooth') {
        next = edgeMidpointStep(X, p.edges, strength);
      } else if (mode === 'vertexFlatten') {
        const lambda = strength;
        const mu = Math.min(0.95, lambda * 1.15);
        next = taubinStep(X, p.edges, lambda, mu);
      } else {
        next = symmetryStep(X, pairs!, plane!, strength);
      }
      let d2 = 0, md = 0;
      for (let i = 0; i < next.data.length; i++) {
        const d = next.data[i] - X.data[i];
        const ad = Math.abs(d);
        if (ad > md) md = ad;
        d2 += d * d;
      }
      energy = mode === 'faceSymmetry' ? symmetryError(next, plane!) : md;
      maxDelta = md;
      X = next;
      const delta = new Float64Array(X.data.length);
      for (let i = 0; i < X.data.length; i++) delta[i] = X.data[i] - X0.data[i];
      return { delta, energy, maxDelta };
    };
    const label = mode === 'edgeSmooth' ? '模型·线平滑' : mode === 'vertexFlatten' ? '模型·点平整' : '模型·面对称';
    return evolveOnModel(label, buildStep, params, onFrame, extraState);
  }
  const bridge: ModelDeformBridge = {
    available: true,
    state: () => ({ ...state, ...baseState() }),
    info: () => {
      const mesh = pickMesh();
      return {
        ok: !!mesh,
        modelName: (window as any).nova?.activeModel ? '当前模型' : '场景模型',
        meshName: mesh ? String(mesh.mesh.name || 'Mesh') : '',
        vertices: mesh?.vertexCount ?? 0,
        triangles: mesh?.triangleCount ?? 0,
        ready: !!prepared
      };
    },
    prepare,
    applyOperator,
    applyPointCloud,
    applyComparison,
    applyQuality,
    restore
  };
  (window as unknown as Record<string, unknown>).__novaModelDeform = bridge;
}
