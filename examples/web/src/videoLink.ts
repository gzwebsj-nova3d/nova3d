import {
  Color,
  GeometryFactory,
  Material,
  Mesh,
  Node,
  Vec3
} from '@nova3d/engine';
import { NeuralEngine } from '../../../packages/neural3d/src/engine';
import { specToGLB } from '../../../packages/neural3d/src/geometry/pipeline';
import { loadGltf } from './gltfLoader';
import type { VideoLogFn } from './videoPane';
import type { VideoStage } from './videoStage';
function need<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`[video link] 缺少元素 #${id}`);
  return node as T;
}
export interface VideoLinkOptions {
  getStage: () => VideoStage | undefined;
  drawFrame: (frame: number) => void;
  timelineDuration: () => number;
  log?: VideoLogFn;
}
export interface VideoLink {
  syncFrom3D(frame: number): void;
  dispose(): void;
}
interface MeshWithMaterial {
  mesh: Mesh;
  original: Material;
}
export function setupVideoLink(options: VideoLinkOptions): VideoLink {
  const { getStage, drawFrame, timelineDuration, log } = options;
  const video = need<HTMLVideoElement>('video-pane-el');
  const linkBtn = need<HTMLButtonElement>('vp-link-sync');
  const ambienceBtn = need<HTMLButtonElement>('vp-ambience');
  const chromaBtn = need<HTMLButtonElement>('vp-chroma');
  const chromaThresh = need<HTMLInputElement>('vp-chroma-thresh');
  const chromaValue = need<HTMLOutputElement>('vp-chroma-value');
  const screenBtn = need<HTMLButtonElement>('vp-screen');
  const texSelectedBtn = need<HTMLButtonElement>('vp-tex-selected');
  const texResetBtn = need<HTMLButtonElement>('vp-tex-reset');
  const gen3dBtn = need<HTMLButtonElement>('vp-gen3d');
  const detectBtn = need<HTMLButtonElement>('vp-detect');
  const statusLabel = need<HTMLElement>('vp-link-status');
  let linkOn = false;
  let ambienceOn = false;
  let chromaOn = false;
  let screenOn = false;
  let syncingFrom3D = false;
  let imageEngine: NeuralEngine | null = null;
  let genBusy = false;
  const sample = document.createElement('canvas');
  const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
  const ambience = document.createElement('canvas');
  ambience.width = 8;
  ambience.height = 8;
  const ambienceCtx = ambience.getContext('2d', { willReadFrequently: true });
  let videoTexture = null as ReturnType<NonNullable<ReturnType<VideoStage['getCore']>['renderer']['createTexture']>> | null;
  let chromaScreen: Mesh | undefined;
  let virtualScreen: Mesh | undefined;
  const texturedOriginals = new Map<Mesh, MeshWithMaterial['original']>();
  function ensureTexture() {
    const renderer = getStage()?.getCore().renderer;
    if (!renderer) return undefined;
    if (!videoTexture) videoTexture = renderer.createTexture();
    return videoTexture;
  }
  function toggle(btn: HTMLButtonElement, on: boolean): void {
    btn.classList.toggle('toggled', on);
  }
  function setStatus(text: string): void {
    statusLabel.textContent = text;
  }
  function frameFromVideo(): number {
    const duration = timelineDuration();
    if (!Number.isFinite(video.duration) || video.duration <= 0 || duration <= 1) return -1;
    return Math.round((video.currentTime / video.duration) * duration);
  }
  video.addEventListener('timeupdate', onVideoTimeUpdate);
  function onVideoTimeUpdate(): void {
    if (syncingFrom3D) {
      syncingFrom3D = false;
      return;
    }
    if (!linkOn) return;
    const frame = frameFromVideo();
    if (frame >= 1) drawFrame(frame);
  }
  function syncFrom3D(frame: number): void {
    if (!linkOn || syncingFrom3D) return;
    const duration = timelineDuration();
    if (!Number.isFinite(video.duration) || video.duration <= 0 || duration <= 1) return;
    const target = (frame / duration) * video.duration;
    if (Math.abs(video.currentTime - target) < 0.04) return;
    syncingFrom3D = true;
    video.currentTime = Math.min(video.duration - 0.001, Math.max(0, target));
  }
  linkBtn.addEventListener('click', () => {
    linkOn = !linkOn;
    toggle(linkBtn, linkOn);
    setStatus(linkOn ? '走帧联动：开（视频 ↔ 3D 时间轴）' : '走帧联动：关');
    log?.(linkOn ? '双向走帧联动已开启' : '双向走帧联动已关闭');
  });
  function sampleAmbienceColor(): Color | undefined {
    if (!ambienceCtx || video.readyState < 2) return undefined;
    try {
      ambienceCtx.drawImage(video, 0, 0, ambience.width, ambience.height);
    } catch {
      return undefined;
    }
    const data = ambienceCtx.getImageData(0, 0, ambience.width, ambience.height).data;
    let r = 0;
    let g = 0;
    let b = 0;
    const pixels = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
    }
    const lift = (v: number): number => Math.min(1, (v / pixels / 255) * 1.6 + 0.15);
    return new Color(lift(r), lift(g), lift(b));
  }
  function chromaKeyFrame(): boolean {
    if (!sampleCtx || video.readyState < 2 || !video.videoWidth) return false;
    if (sample.width !== video.videoWidth || sample.height !== video.videoHeight) {
      sample.width = video.videoWidth;
      sample.height = video.videoHeight;
    }
    try {
      sampleCtx.drawImage(video, 0, 0);
    } catch {
      return false;
    }
    const image = sampleCtx.getImageData(0, 0, sample.width, sample.height);
    const data = image.data;
    const threshold = Number(chromaThresh.value);
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (g > 60 && g > r * (1 + threshold) && g > b * (1 + threshold)) {
        data[i + 3] = 0;
      }
    }
    sampleCtx.putImageData(image, 0, 0);
    return true;
  }
  function buildScreen(name: string, position: Vec3, scale: number): Mesh {
    const aspect = video.videoWidth > 0 ? video.videoHeight / video.videoWidth : 0.5625;
    const geometry = GeometryFactory.plane(1, 1);
    const material = new Material({
      baseColor: '#ffffff',
      type: 'standard',
      baseColorTexture: ensureTexture(),
      roughness: 1,
      metallic: 0,
      alphaMode: 'blend',
      side: 'double'
    });
    const mesh = new Mesh(geometry, material, name);
    mesh.transform.position.copy(position);
    mesh.transform.scale.set(scale, scale * aspect, 1);
    getStage()?.getCore().engine.world.root.add(mesh);
    return mesh;
  }
  function removeScreen(mesh: Mesh | undefined): void {
    if (!mesh) return;
    getStage()?.getCore().engine.world.root.remove(mesh);
  }
  function applyTextureToMesh(mesh: Mesh): void {
    const texture = ensureTexture();
    if (!texture) return;
    if (!texturedOriginals.has(mesh)) texturedOriginals.set(mesh, mesh.material.clone());
    mesh.material.baseColorTexture = texture;
    mesh.material.emissive.set(1, 1, 1);
    mesh.material.emissiveIntensity = 0.65;
    mesh.material.markDirty();
  }
  function resetTexturedMeshes(): void {
    for (const [mesh, original] of texturedOriginals) {
      mesh.material.baseColorTexture = original.baseColorTexture;
      mesh.material.emissive.copy(original.emissive);
      mesh.material.emissiveIntensity = original.emissiveIntensity;
      mesh.material.markDirty();
    }
    texturedOriginals.clear();
  }
  texSelectedBtn.addEventListener('click', () => {
    const stage = getStage();
    if (!stage) return;
    const selection = stage.getSelected();
    if (!selection) {
      log?.('请先在 3D 视口点选一个物体', 'warn');
      return;
    }
    const mesh = stage.getCore().currentLayers().find(
      (layer) => layer.name === selection.label
    )?.node;
    if (!mesh) {
      log?.(`未找到选中物体对应的网格：${selection.label}`, 'warn');
      return;
    }
    applyTextureToMesh(mesh);
    log?.(`已把视频贴到「${selection.label}」`);
  });
  texResetBtn.addEventListener('click', () => {
    resetTexturedMeshes();
    log?.('已恢复被贴图物体的原材质');
  });
  screenBtn.addEventListener('click', () => {
    screenOn = !screenOn;
    toggle(screenBtn, screenOn);
    if (screenOn) {
      if (!virtualScreen) {
        virtualScreen = buildScreen('virtual-screen', new Vec3(0, 1.8, -5.2), 6.4);
      }
      virtualScreen.visible = true;
      log?.('虚拟屏幕已开启：视频实时贴在 3D 场景中的大屏上');
    } else if (virtualScreen) {
      virtualScreen.visible = false;
      log?.('虚拟屏幕已关闭');
    }
  });
  chromaBtn.addEventListener('click', () => {
    chromaOn = !chromaOn;
    toggle(chromaBtn, chromaOn);
    if (chromaOn) {
      if (!chromaScreen) {
        chromaScreen = buildScreen('chroma-backdrop', new Vec3(0, 2.6, -9), 14);
      }
      chromaScreen.visible = true;
      log?.('绿幕合成已开启：视频去绿幕后铺在场景后方');
    } else if (chromaScreen) {
      chromaScreen.visible = false;
      log?.('绿幕合成已关闭');
    }
  });
  chromaThresh.addEventListener('input', () => {
    chromaValue.textContent = Number(chromaThresh.value).toFixed(2);
  });
  async function loadGenWeights(): Promise<boolean> {
    if (imageEngine) return true;
    try {
      const res = await fetch('/neural3d/image.nbw');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      imageEngine = NeuralEngine.fromWeights(new Uint8Array(await res.arrayBuffer()));
      log?.(`图生3D 权重加载成功（${imageEngine.info.paramCount.toLocaleString()} 参数）`);
      return true;
    } catch (error: unknown) {
      log?.(`图生3D 权重不可用（/neural3d/image.nbw）：${String(error)}`, 'error');
      return false;
    }
  }
  gen3dBtn.addEventListener('click', () => {
    if (genBusy) return;
    if (video.readyState < 2 || !video.videoWidth) {
      log?.('尚未载入可截取的视频', 'warn');
      return;
    }
    genBusy = true;
    gen3dBtn.disabled = true;
    setStatus('截帧生成 3D：推理中…');
    void (async () => {
      try {
        if (!(await loadGenWeights()) || !imageEngine) throw new Error('图生3D 权重未加载');
        const w = video.videoWidth;
        const h = video.videoHeight;
        const frameCanvas = document.createElement('canvas');
        frameCanvas.width = 256;
        frameCanvas.height = 256;
        const g = frameCanvas.getContext('2d');
        if (!g) throw new Error('canvas 2d 上下文不可用');
        g.drawImage(video, 0, 0, 256, 256);
        const data = g.getImageData(0, 0, 256, 256);
        const spec = imageEngine.imageToSpec({
          width: data.width,
          height: data.height,
          rgba: new Uint8Array(data.data.buffer)
        });
        const glb = specToGLB(spec, 'video-frame');
        const stage = getStage();
        if (!stage) throw new Error('3D 舞台尚未就绪');
        const model = await loadGltf(glb.bytes.slice().buffer as ArrayBuffer, stage.getCore().renderer);
        stage.getCore().showExternalModel(model.root);
        log?.(`截帧生成 3D 完成：${spec.parts.length} 部件 · ${glb.triangles} 三角形，已装入舞台`);
        setStatus('截帧生成 3D：完成');
      } catch (error: unknown) {
        log?.(`截帧生成 3D 失败：${String(error)}`, 'error');
        setStatus('截帧生成 3D：失败');
      } finally {
        genBusy = false;
        gen3dBtn.disabled = false;
      }
    })();
  });
  const DET_W = 128;
  const DET_H = 72;
  const CELL = 8;                                            
  interface DetectedAnim {
    root: Node;
    phase: number;
    baseY: number;
    elapsed: number;
  }
  const detectedAnims: DetectedAnim[] = [];
  function seekTo(time: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const done = (): void => {
        video.removeEventListener('seeked', done);
        requestAnimationFrame(() => resolve());
      };
      video.addEventListener('seeked', done);
      try {
        video.currentTime = Math.min(video.duration - 0.01, Math.max(0, time));
      } catch (error) {
        video.removeEventListener('seeked', done);
        reject(error);
      }
    });
  }
  async function sampleFrames(count: number): Promise<HTMLCanvasElement[]> {
    const wasTime = video.currentTime;
    const wasPlaying = !video.paused;
    if (wasPlaying) video.pause();
    const frames: HTMLCanvasElement[] = [];
    for (let i = 0; i < count; i++) {
      await seekTo(((i + 0.5) / count) * video.duration);
      const c = document.createElement('canvas');
      c.width = DET_W;
      c.height = DET_H;
      const g = c.getContext('2d', { willReadFrequently: true });
      if (!g) throw new Error('canvas 2d 上下文不可用');
      g.drawImage(video, 0, 0, DET_W, DET_H);
      frames.push(c);
    }
    await seekTo(wasTime);
    if (wasPlaying) void video.play().catch(() => undefined);
    return frames;
  }
  interface RegionBox {
    x: number;
    y: number;
    w: number;
    h: number;
    score: number;
  }
  function detectMotionRegions(frames: HTMLCanvasElement[], maxCount: number): RegionBox[] {
    const g0 = frames[0].getContext('2d');
    if (!g0) return [];
    const bg = g0.getImageData(0, 0, DET_W, DET_H).data;
    const acc = new Float32Array(DET_W * DET_H * 3);
    const datas: Uint8ClampedArray[] = [bg];
    for (let f = 1; f < frames.length; f++) {
      const g = frames[f].getContext('2d');
      if (!g) continue;
      const d = g.getImageData(0, 0, DET_W, DET_H).data;
      datas.push(d);
      for (let p = 0, q = 0; p < d.length; p += 4, q += 3) {
        acc[q] += d[p];
        acc[q + 1] += d[p + 1];
        acc[q + 2] += d[p + 2];
      }
    }
    const n = datas.length;
    const cols = DET_W / CELL;
    const rows = DET_H / CELL;
    const cellHits = new Uint8Array(cols * rows);
    const cellCount = CELL * CELL;
    for (const d of datas) {
      for (let y = 0; y < DET_H; y++) {
        for (let x = 0; x < DET_W; x++) {
          const p = (y * DET_W + x) * 4;
          const q = (y * DET_W + x) * 3;
          const br = acc[q] / n;
          const bgc = acc[q + 1] / n;
          const bb = acc[q + 2] / n;
          const diff = Math.abs(d[p] - br) + Math.abs(d[p + 1] - bgc) + Math.abs(d[p + 2] - bb);
          if (diff > 110) cellHits[Math.floor(y / CELL) * cols + Math.floor(x / CELL)]++;
        }
      }
    }
    const visited = new Uint8Array(cols * rows);
    const regions: RegionBox[] = [];
    for (let idx = 0; idx < cellHits.length; idx++) {
      if (visited[idx] || cellHits[idx] < cellCount * 0.35) continue;
      const stack = [idx];
      visited[idx] = 1;
      let minX = cols;
      let maxX = -1;
      let minY = rows;
      let maxY = -1;
      let score = 0;
      while (stack.length > 0) {
        const cur = stack.pop() as number;
        score += cellHits[cur];
        const cx = cur % cols;
        const cy = Math.floor(cur / cols);
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const ni = ny * cols + nx;
          if (!visited[ni] && cellHits[ni] >= cellCount * 0.35) {
            visited[ni] = 1;
            stack.push(ni);
          }
        }
      }
      const w = (maxX - minX + 1) * CELL;
      const h = (maxY - minY + 1) * CELL;
      if (w >= 16 && h >= 16) regions.push({ x: minX * CELL, y: minY * CELL, w, h, score });
    }
    return regions.sort((a, b) => b.w * b.h - a.w * a.h).slice(0, maxCount);
  }
  function cropRegion(frame: HTMLCanvasElement, box: RegionBox): { width: number; height: number; rgba: Uint8Array } {
    const pad = 2;
    const size = Math.max(box.w, box.h) + pad * 2;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const sx = Math.min(DET_W, Math.max(0, cx - size / 2));
    const sy = Math.min(DET_H, Math.max(0, cy - size / 2));
    const sw = Math.min(DET_W - sx, size);
    const sh = Math.min(DET_H - sy, size);
    const g = frame.getContext('2d');
    if (!g) throw new Error('canvas 2d 上下文不可用');
    const data = g.getImageData(Math.floor(sx), Math.floor(sy), Math.max(1, Math.floor(sw)), Math.max(1, Math.floor(sh)));
    return { width: data.width, height: data.height, rgba: new Uint8Array(data.data.buffer) };
  }
  async function detectAndAnimate(): Promise<void> {
    const stage = getStage();
    if (!stage) throw new Error('3D 舞台尚未就绪');
    if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('尚未载入视频');
    if (!(await loadGenWeights()) || !imageEngine) throw new Error('图生3D 权重未加载');
    const core = stage.getCore();
    setStatus('识别中：采样视频帧…');
    const frames = await sampleFrames(6);
    setStatus('识别中：检测运动区域…');
    const regions = detectMotionRegions(frames, 3);
    if (regions.length === 0) {
      log?.('未检测到明显运动的物体/人物（画面近似静止或差异过小）', 'warn');
      setStatus('识别生成动画：未检测到目标');
      return;
    }
    log?.(`检测到 ${regions.length} 个运动区域（物体/人物），逐个生成 3D 模型…`);
    const wrapper = new Node('video-detected');
    for (let i = 0; i < regions.length; i++) {
      setStatus(`识别中：生成模型 ${i + 1}/${regions.length}…`);
      const img = cropRegion(frames[Math.min(frames.length - 1, 2 + i)], regions[i]);
      const spec = imageEngine.imageToSpec(img);
      const glb = specToGLB(spec, `detect-${i + 1}`);
      const model = await loadGltf(glb.bytes.slice().buffer as ArrayBuffer, core.renderer);
      const x = (i - (regions.length - 1) / 2) * 2.2;
      model.root.transform.position.set(x, 0.9, 0);
      model.root.transform.scale.set(0.7, 0.7, 0.7);
      wrapper.add(model.root);
      detectedAnims.push({ root: model.root, phase: i * 1.7, baseY: 0.9, elapsed: 0 });
      log?.(`区域 ${i + 1}：${spec.parts.length} 部件 · ${glb.triangles} 三角形`);
    }
    core.showExternalModel(wrapper);
    setStatus(`识别生成动画：完成（${regions.length} 个模型）`);
    log?.(`已把 ${regions.length} 个识别模型放入 3D 场景并开始待机动画`);
  }
  detectBtn.addEventListener('click', () => {
    if (detectBtn.disabled) return;
    detectBtn.disabled = true;
    setStatus('识别生成动画：进行中…');
    void detectAndAnimate()
      .catch((error: unknown) => {
        log?.(`识别生成动画失败：${String(error)}`, 'error');
        setStatus('识别生成动画：失败');
      })
      .finally(() => {
        detectBtn.disabled = false;
      });
  });
  let lastAmbience = 0;
  let lastTexture = 0;
  let raf = 0;
  function tick(now: number): void {
    raf = requestAnimationFrame(tick);
    const stage = getStage();
    if (!stage) return;
    const core = stage.getCore();
    tryBindAnim();
    if (ambienceOn && now - lastAmbience > 120) {
      lastAmbience = now;
      const color = sampleAmbienceColor();
      if (color) {
        core.pointLight.color.lerp(color, 0.55);
        core.keyLightNode.light.color.lerp(color, 0.35);
      }
    }
    if ((chromaOn || screenOn || texturedOriginals.size > 0) && now - lastTexture > 50) {
      lastTexture = now;
      const texture = ensureTexture();
      if (texture && video.readyState >= 2 && video.videoWidth) {
        if (chromaOn && chromaKeyFrame()) {
          texture.fromImage(sample, { filter: 'linear', wrap: 'clamp', flipY: true });
        } else {
          texture.fromImage(video, { filter: 'linear', wrap: 'clamp', flipY: true });
        }
      }
    }
  }
  raf = requestAnimationFrame(tick);
  let animUnsub: (() => void) | undefined;
  function tryBindAnim(): void {
    const engine = getStage()?.getCore().engine;
    if (!engine || animUnsub) return;
    animUnsub = engine.onUpdate((deltaTime: number) => {
      for (const anim of detectedAnims) {
        anim.elapsed += deltaTime;
        anim.root.transform.position.y = anim.baseY + Math.sin(anim.elapsed * 2 + anim.phase) * 0.12;
        anim.root.transform.rotateY(deltaTime * 0.5);
      }
    });
  }
  ambienceBtn.addEventListener('click', () => {
    ambienceOn = !ambienceOn;
    toggle(ambienceBtn, ambienceOn);
    if (!ambienceOn) {
      const core = getStage()?.getCore();
      if (core) {
        core.pointLight.color.set(1, 0.96, 0.9);
        core.keyLightNode.light.color.set(1, 0.97, 0.92);
      }
    }
    setStatus(ambienceOn ? '氛围灯：开（视频画面映射灯光颜色）' : '氛围灯：关（已恢复灯光）');
    log?.(ambienceOn ? '视频氛围灯已开启' : '视频氛围灯已关闭，灯光已恢复');
  });
  setStatus('待命：载入视频后可开启联动 / 氛围灯 / 绿幕 / 贴屏 / 截帧生成');
  return {
    syncFrom3D,
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      animUnsub?.();
      video.removeEventListener('timeupdate', onVideoTimeUpdate);
      removeScreen(virtualScreen);
      removeScreen(chromaScreen);
      videoTexture?.dispose();
    }
  };
}
