export interface ModelRasterSnapshot {
  ok: boolean;
  name: string;
  meshCount: number;
  sourceVertices: number;
  sourceTriangles: number;
  verts: number[];                       
  triangles: number[];                 
  error?: string;
}
interface NovaHandle {
  engine?: { world?: { root?: any } };
  cameraNode?: any;
  activeModel?: { root?: any } | null;
}
const MAX_VERTICES = 12000;
const MAX_TRIANGLES = 6000;
interface HighlightRef {
  material: any;
  r: number; g: number; b: number;                   
  intensity: number;                                       
}
let highlightRefs: HighlightRef[] = [];
export function setModelHighlight(progress: number): void {
  const p = Math.max(0, Math.min(1, progress));
  for (const ref of highlightRefs) {
    if (!ref.material) continue;
    try {
      const c = ref.material.emissive;
      if (c && typeof c.set === 'function') c.set(0.15 + p * 0.25, 0.45 + p * 0.35, 0.7 + p * 0.3);
      ref.material.emissiveIntensity = 1 + p * 1.6;
    } catch (_) {}
  }
}
export function restoreModelHighlight(): void {
  for (const ref of highlightRefs) {
    try {
      const c = ref.material?.emissive;
      if (c && typeof c.set === 'function') c.set(ref.r, ref.g, ref.b);
      if (ref.material) ref.material.emissiveIntensity = ref.intensity;
    } catch (_) {}
  }
  highlightRefs = [];
}
function projectPoint(e: Float32Array, x: number, y: number, z: number, width: number, height: number): [number, number] | null {
  const cw = e[3] * x + e[7] * y + e[11] * z + e[15];
  if (Math.abs(cw) < 1e-9) return null;
  const inv = 1 / cw;
  const ndcX = (e[0] * x + e[4] * y + e[8] * z + e[12]) * inv;
  const ndcY = (e[1] * x + e[5] * y + e[9] * z + e[13]) * inv;
  const ndcZ = (e[2] * x + e[6] * y + e[10] * z + e[14]) * inv;
  if (ndcZ < -1 || ndcZ > 1) return null;              
  return [(ndcX * 0.5 + 0.5) * width, (0.5 - ndcY * 0.5) * height];
}
export function captureModelRaster(width = 96, height = 64): ModelRasterSnapshot {
  const nova = (window as any).nova as NovaHandle | undefined;
  if (!nova || !nova.engine || !nova.cameraNode) {
    return { ok: false, name: '', meshCount: 0, sourceVertices: 0, sourceTriangles: 0, verts: [], triangles: [], error: '模型运行时未就绪' };
  }
  const camera = nova.cameraNode.camera;
  if (!camera) {
    return { ok: false, name: '', meshCount: 0, sourceVertices: 0, sourceTriangles: 0, verts: [], triangles: [], error: '相机未就绪' };
  }
  const vpm = camera.viewProjectionMatrix.elements as Float32Array;
  const multiply = (a: Float32Array, b: Float32Array): Float32Array => {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] = a[0 * 4 + r] * b[c * 4 + 0] + a[1 * 4 + r] * b[c * 4 + 1] +
                         a[2 * 4 + r] * b[c * 4 + 2] + a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  };
  const roots: any[] = [];
  if (nova.activeModel && nova.activeModel.root) roots.push(nova.activeModel.root);
  else if (nova.engine.world && nova.engine.world.root) roots.push(nova.engine.world.root);
  if (!roots.length) {
    return { ok: false, name: '', meshCount: 0, sourceVertices: 0, sourceTriangles: 0, verts: [], triangles: [], error: '场景中没有可渲染的模型' };
  }
  const verts: number[] = [];
  const triangles: number[] = [];
  let meshCount = 0;
  let sourceVertices = 0;
  let sourceTriangles = 0;
  const meshNames: string[] = [];
  const AUX_PREFIX = ['GeneratedGround', 'PerspectiveGrid', 'Axis', 'ContactShadow', 'CoreContactShadow', 'GeneratedMovingLight', 'Nova3DLogoBillboard', 'VmRender'];
  for (const root of roots) {
    root.traverse((node: any) => {
      if (!node || node.visible === false) return;
      if (!node.geometry || !node.geometry.data) return;
      if (node.geometry.data.drawMode === 'lines' || node.geometry.data.drawMode === 'points') return;
      const name = String(node.name || 'Mesh');
      if (AUX_PREFIX.some((p) => name.startsWith(p))) return;
      if (verts.length / 2 >= MAX_VERTICES || triangles.length / 3 >= MAX_TRIANGLES) return;
      const posAttr = node.geometry.data.attributes?.position;
      if (!posAttr || !posAttr.data) return;
      const pos = posAttr.data as ArrayLike<number>;
      const size = posAttr.size || 3;
      const stride = posAttr.stride ? posAttr.stride / 4 : size;
      const offset = posAttr.offset ? posAttr.offset / 4 : 0;
      const indices = node.geometry.data.indices as ArrayLike<number> | undefined;
      const vertCount = node.geometry.vertexCount ?? Math.floor((pos.length - offset) / stride);
      const indexCount = indices ? indices.length : vertCount;
      let mvp: Float32Array;
      try {
        mvp = multiply(vpm, node.worldMatrix.elements as Float32Array);
      } catch (_) {
        return;
      }
      const triCount = Math.floor(indexCount / 3);
      const budget = Math.min(MAX_TRIANGLES - Math.floor(triangles.length / 3), 3000);
      const step = Math.max(1, Math.ceil(triCount / budget));
      const localToGlobal = new Map<number, number>();
      const projectVertex = (vi: number): number => {
        if (localToGlobal.has(vi)) return localToGlobal.get(vi)!;
        const base = offset + vi * stride;
        const p = projectPoint(mvp, pos[base], pos[base + 1], pos[base + 2], width, height);
        const g = p ? verts.length / 2 : -1;
        localToGlobal.set(vi, g);
        if (p) verts.push(p[0], p[1]);
        return g;
      };
      let taken = 0;
      for (let t = 0; t < triCount && triangles.length / 3 < MAX_TRIANGLES; t += step) {
        const ia = indices ? indices[t * 3] : t * 3;
        const ib = indices ? indices[t * 3 + 1] : t * 3 + 1;
        const ic = indices ? indices[t * 3 + 2] : t * 3 + 2;
        const a = projectVertex(ia), b = projectVertex(ib), c = projectVertex(ic);
        if (a < 0 || b < 0 || c < 0 || a === b || b === c || a === c) continue;
        triangles.push(a, b, c);
        taken++;
      }
      if (taken > 0) {
        meshCount++;
        meshNames.push(name);
        sourceVertices += vertCount;
        sourceTriangles += triCount;
        if (node.material && node.material.emissive) {
          highlightRefs.push({
            material: node.material,
            r: node.material.emissive.r, g: node.material.emissive.g, b: node.material.emissive.b,
            intensity: node.material.emissiveIntensity ?? 1
          });
        }
      }
    });
  }
  if (!triangles.length) {
    return { ok: false, name: meshNames[0] || '', meshCount, sourceVertices, sourceTriangles, verts: [], triangles: [], error: '模型没有可光栅化的三角形（可能全部在视锥外）' };
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < verts.length; i += 2) {
    if (verts[i] < minX) minX = verts[i];
    if (verts[i] > maxX) maxX = verts[i];
    if (verts[i + 1] < minY) minY = verts[i + 1];
    if (verts[i + 1] > maxY) maxY = verts[i + 1];
  }
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const margin = 0.94;
  const scale = Math.min((width * margin) / spanX, (height * margin) / spanY);
  const centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
  const fitted = new Array(verts.length);
  for (let i = 0; i < verts.length; i += 2) {
    fitted[i] = (verts[i] - centerX) * scale + width / 2;
    fitted[i + 1] = (verts[i + 1] - centerY) * scale + height / 2;
  }
  return {
    ok: true,
    name: meshNames.slice(0, 3).join(' / ') + (meshNames.length > 3 ? ` +${meshNames.length - 3}` : ''),
    meshCount,
    sourceVertices,
    sourceTriangles,
    verts: fitted,
    triangles
  };
}
export function installModelRasterBridge(): void {
  (window as any).__novaModelRaster = {
    snapshot: (width = 96, height = 64) => captureModelRaster(width, height),
    highlight: (progress: number) => setModelHighlight(progress),
    restore: () => restoreModelHighlight()
  };
}
