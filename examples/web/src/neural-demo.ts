import { NeuralEngine } from '../../../packages/neural3d/src/engine';
import { createDdpdmWorker, type DdpdmWorkerClient } from '../../../packages/neural3d/src/workers/ddpdmClient';
import { specToGLB } from '../../../packages/neural3d/src/geometry/pipeline';
import type { ShapeSpec } from '../../../packages/neural3d/src/models/shapeSpec';
const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`缺元素 #${id}`);
  return el;
};
function log(msg: string): void {
  const box = $('log');
  const line = document.createElement('div');
  line.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}
function setBusy(b: boolean): void {
  ($('generate') as HTMLButtonElement).disabled = b;
  ($('generate-image') as HTMLButtonElement).disabled = b;
}
interface Vec3 { x: number; y: number; z: number }
function renderPreview(canvas: HTMLCanvasElement, spec: ShapeSpec): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#14161c';
  ctx.fillRect(0, 0, W, H);
  const angle = (performance.now() / 2000) % (Math.PI * 2);
  const cosA = Math.cos(angle), sinA = Math.sin(angle);
  const project = (x: number, y: number, z: number): [number, number, number] => {
    const rx = x * cosA - z * sinA;
    const rz = x * sinA + z * cosA;
    const depth = 4 + rz;
    const f = 320 / depth;
    return [W / 2 + rx * f, H / 2 - y * f, depth];
  };
  for (const part of spec.parts) {
    const [sx, sy, sz] = part.scale;
    const [px, py, pz] = part.position;
    const corners: Vec3[] = [];
    for (const dx of [-sx, sx]) for (const dy of [-sy, sy]) for (const dz of [-sz, sz]) {
      corners.push({ x: px + dx, y: py + dy, z: pz + dz });
    }
    const edges = [
      [0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7],
    ];
    const proj = corners.map((c) => project(c.x, c.y, c.z));
    const [r, g, b] = part.color;
    ctx.strokeStyle = `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},0.85)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const [a, bb] of edges) {
      ctx.moveTo(proj[a][0], proj[a][1]);
      ctx.lineTo(proj[bb][0], proj[bb][1]);
    }
    ctx.stroke();
    const c = project(px, py, pz);
    ctx.fillStyle = ctx.strokeStyle as string;
    ctx.fillRect(c[0] - 2, c[1] - 2, 4, 4);
  }
}
async function decodeImageFile(file: File): Promise<{ width: number; height: number; rgba: Uint8Array }> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d 上下文不可用');
  ctx.drawImage(bitmap, 0, 0);
  const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  bitmap.close();
  return { width: data.width, height: data.height, rgba: new Uint8Array(data.data.buffer) };
}
let textEngine: NeuralEngine | null = null;
let imageEngine: NeuralEngine | null = null;
let ddpdm: DdpdmWorkerClient | null = null;
let currentSpec: ShapeSpec | null = null;
let previewAnim = 0;
function startPreview(): void {
  if (previewAnim) return;
  const canvas = $('preview') as HTMLCanvasElement;
  const tick = () => {
    if (currentSpec) renderPreview(canvas, currentSpec);
    previewAnim = requestAnimationFrame(tick);
  };
  tick();
}
async function generate(spec: ShapeSpec, useDdpdm: boolean, label: string): Promise<void> {
  setBusy(true);
  try {
    let finalSpec = spec;
    let diag = '';
    if (useDdpdm && ddpdm) {
      const t0 = performance.now();
      const refined = await ddpdm.refine(spec, { enabled: true, steps: 8, surfaceField: true });
      finalSpec = refined.spec;
      diag = `DDPDM(worker)：steps=${refined.diagnostics.steps} N0=${refined.diagnostics.N0} N1=${refined.diagnostics.N1}` +
        ` fused=${refined.diagnostics.fused} split=${refined.diagnostics.split}` +
        ` 用时 ${(performance.now() - t0).toFixed(0)}ms`;
    }
    currentSpec = finalSpec;
    startPreview();
    const glb = specToGLB(finalSpec, label);
    const blob = new Blob([glb.bytes.slice().buffer as ArrayBuffer], { type: 'model/gltf-binary' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neural3d-${label}.glb`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    log(`${label} 完成：部件 ${finalSpec.parts.length}，GLB ${glb.triangles} 三角形 ${(glb.bytes.length / 1024).toFixed(0)}KB 已下载${diag ? '；' + diag : ''}`);
  } catch (err) {
    log(`生成失败：${err instanceof Error ? err.message : String(err)}`);
  } finally {
    setBusy(false);
  }
}
async function loadEngineFromUrl(url: string): Promise<NeuralEngine | null> {
  const res = await fetch(url);
  if (!res.ok) return null;
  const buf = await res.arrayBuffer();
  return NeuralEngine.fromWeights(new Uint8Array(buf));
}
async function loadDefaultWeights(): Promise<void> {
  for (const [url, slot] of [['/neural3d/text.f16.nbw', 'text'], ['/neural3d/text.nbw', 'text']] as const) {
    if (textEngine) break;
    try {
      textEngine = await loadEngineFromUrl(url);
      if (textEngine) log(`文生3D 权重加载成功：${url}（${textEngine.info.paramCount.toLocaleString()} 参数）`);
    } catch {
    }
  }
  try {
    imageEngine = await loadEngineFromUrl('/neural3d/image.nbw');
    if (imageEngine) log(`图生3D 权重加载成功：/neural3d/image.nbw（${imageEngine.info.paramCount.toLocaleString()} 参数）`);
  } catch (err) {
    log(`图生3D 权重不可用（/neural3d/image.nbw）：${err instanceof Error ? err.message : String(err)}`);
    ($('generate-image') as HTMLButtonElement).disabled = true;
  }
}
async function loadWeightsFromFile(file: File): Promise<void> {
  const buf = await file.arrayBuffer();
  const engine = NeuralEngine.fromWeights(new Uint8Array(buf));
  const model = engine.info.architecture?.model ?? 'text-to-3d';
  if (model === 'image-to-3d') {
    imageEngine = engine;
    log(`已从文件加载图生3D权重：${file.name}`);
    ($('generate-image') as HTMLButtonElement).disabled = false;
  } else {
    textEngine = engine;
    log(`已从文件加载文生3D权重：${file.name}`);
  }
}
async function init(): Promise<void> {
  log('Neural3D 浏览器 Demo 启动');
  ddpdm = await createDdpdmWorker('/neural3d/ddpdmWorker.js');
  log(`DDPDM 细化运行在 ${ddpdm.isWorker ? 'Web Worker' : '主线程（回退）'}`);
  $('generate').addEventListener('click', () => {
    if (!textEngine) { log('文生3D 权重尚未加载'); return; }
    const prompt = ($('prompt') as HTMLInputElement).value.trim() || '一辆红色的小汽车';
    const spec = textEngine.textToSpec(prompt);
    log(`文生3D：'${prompt}' → ${spec.parts.length} 部件`);
    void generate(spec, ($('ddpdm-on') as HTMLInputElement).checked, 'text3d');
  });
  $('generate-image').addEventListener('click', () => {
    if (!imageEngine) { log('图生3D 权重尚未加载'); return; }
    const file = ($('image-file') as HTMLInputElement).files?.[0];
    if (!file) { log('请先选择一张图片（PNG）'); return; }
    void (async () => {
      try {
        const rgba = await decodeImageFile(file);
        const spec = imageEngine!.imageToSpec(rgba);
        log(`图生3D：${file.name} → ${spec.parts.length} 部件`);
        await generate(spec, ($('ddpdm-on') as HTMLInputElement).checked, 'image3d');
      } catch (err) {
        log(`图片解码失败：${err instanceof Error ? err.message : String(err)}`);
      }
    })();
  });
  $('weights-file').addEventListener('change', () => {
    const f = ($('weights-file') as HTMLInputElement).files?.[0];
    if (f) void loadWeightsFromFile(f);
  });
  await loadDefaultWeights();
  if (!textEngine) log('默认文生3D权重不可用，请用「上传权重」加载 .nbw 或 .json');
}
void init();
