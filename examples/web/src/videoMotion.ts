import {
  GeometryFactory,
  Material,
  Mesh,
  Node,
  Texture
} from '@nova3d/engine';
import type { VideoLogFn } from './videoPane';
import type { VideoStage } from './videoStage';
function need<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`[video motion] 缺少元素 #${id}`);
  return node as T;
}
declare global {
  interface Window {
    tf?: any;
    poseDetection?: any;
  }
}
const JOINT_IDS = [0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] as const;
const BONES: ReadonlyArray<readonly [number, number]> = [
  [1, 2],      
  [1, 7], [2, 8],        
  [7, 8],      
  [1, 3], [3, 5], [2, 4], [4, 6],      
  [7, 9], [9, 11], [8, 10], [10, 12]     
];
export interface VideoMotionOptions {
  getStage: () => VideoStage | undefined;
  log?: VideoLogFn;
}
export interface VideoMotion {
  dispose(): void;
}
interface MotionKey {
  t: number;
  x: number;
  z: number;
  joints: Float32Array;
}
interface SourceFrameInfo {
  t: number;
  pose: any;
}
type EndRef = number | readonly [number, number];
const PART_DEFS: Array<{
  name: string;
  a?: EndRef;
  b?: EndRef;
  widthK?: number;
  head?: boolean;
  zoff: number;
}> = [
  { name: '躯干', a: [1, 2], b: [7, 8], widthK: 1.25, zoff: 0 },
  { name: '左上臂', a: 1, b: 3, widthK: 0.3, zoff: 0.012 },
  { name: '右上臂', a: 2, b: 4, widthK: 0.3, zoff: 0.012 },
  { name: '左前臂', a: 3, b: 5, widthK: 0.3, zoff: 0.02 },
  { name: '右前臂', a: 4, b: 6, widthK: 0.3, zoff: 0.02 },
  { name: '左大腿', a: 7, b: 9, widthK: 0.3, zoff: -0.012 },
  { name: '右大腿', a: 8, b: 10, widthK: 0.3, zoff: -0.012 },
  { name: '左小腿', a: 9, b: 11, widthK: 0.3, zoff: -0.02 },
  { name: '右小腿', a: 10, b: 12, widthK: 0.3, zoff: -0.02 },
  { name: '头部', head: true, zoff: 0.03 }
];
interface PersonTrack {
  keys: MotionKey[];
  root: Node;
  jointMeshes: Mesh[];
  boneMeshes: Array<{ mesh: Mesh; a: number; b: number }>;
  color: string;
  partUpdaters: Array<(joints: Float32Array | null) => void>;
  textures: Texture[];
}
export function setupVideoMotion(options: VideoMotionOptions): VideoMotion {
  const { getStage, log } = options;
  const video = need<HTMLVideoElement>('video-pane-el');
  const motionBtn = need<HTMLButtonElement>('vp-motion');
  const partsBtn = need<HTMLButtonElement>('vp-parts');
  const statusLabel = need<HTMLElement>('vp-link-status');
  let detector: any = null;
  let busy = false;
  let tracks: PersonTrack[] = [];
  let motionRoot: Node | undefined;
  let animUnsub: (() => void) | undefined;
  let fallbackClock = 0;
  let partsMode = false;
  function setStatus(text: string): void {
    statusLabel.textContent = text;
  }
  function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-vsrc="${src}"]`);
      if (existing) {
        resolve();
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.dataset.vsrc = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`脚本加载失败：${src}`));
      document.head.appendChild(s);
    });
  }
  async function ensureModels(): Promise<void> {
    if (detector) return;
    setStatus('AI 模型加载中（TF.js ~3 MB + 权重 9.5 MB）…');
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js');
    await window.tf!.setBackend('webgl').catch(() => window.tf!.setBackend('cpu'));
    await window.tf!.ready();
    detector = await window.poseDetection!.createDetector(
      window.poseDetection!.SupportedModels.MoveNet,
      {
        modelType: window.poseDetection!.movenet.modelType.MULTIPOSE_LIGHTNING,
        modelUrl: './ai-models/movenet-multipose.json',
        minPoseScore: 0.1,
        enableSmoothing: true
      }
    );
    log?.('AI 模型就绪：MoveNet Multipose（本地权重 + 本地推理）');
  }
  function seekVideoTo(time: number): Promise<void> {
    return new Promise((resolve) => {
      const done = (): void => {
        video.removeEventListener('seeked', done);
        requestAnimationFrame(() => resolve());
      };
      video.addEventListener('seeked', done);
      video.currentTime = Math.min(video.duration - 0.01, Math.max(0, time));
    });
  }
  async function sampleFrames(count: number, width: number): Promise<Array<{ t: number; canvas: HTMLCanvasElement }>> {
    const wasTime = video.currentTime;
    const wasPlaying = !video.paused;
    if (wasPlaying) video.pause();
    const height = Math.max(
      64,
      Math.min(256, Math.round(width * (video.videoHeight || 9) / (video.videoWidth || 16)))
    );
    const out: Array<{ t: number; canvas: HTMLCanvasElement }> = [];
    const D = video.duration;
    let start = 0;
    let span = D;
    if (D > 20) {
      span = Math.min(12, D * 0.3);
      start = D * 0.25;
    }
    for (let i = 0; i < count; i++) {
      const t = start + ((i + 0.5) / count) * span;
      await seekVideoTo(t);
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const g = c.getContext('2d', { willReadFrequently: true });
      if (!g) throw new Error('canvas 2d 上下文不可用');
      g.drawImage(video, 0, 0, width, height);
      out.push({ t, canvas: c });
    }
    await seekVideoTo(wasTime);
    if (wasPlaying) void video.play().catch(() => undefined);
    return out;
  }
  function iou(a: number[], b: number[]): number {
    const x1 = Math.max(a[0], b[0]);
    const y1 = Math.max(a[1], b[1]);
    const x2 = Math.min(a[0] + a[2], b[0] + b[2]);
    const y2 = Math.min(a[1] + a[3], b[1] + b[3]);
    const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
    return inter / (a[2] * a[3] + b[2] * b[3] - inter || 1);
  }
  const WORLD_W = 7;                
  function poseBox(pose: any, fw: number, fh: number): number[] {
    const kps = (pose.keypoints ?? []).filter((kp: any) => (kp.score ?? 0) >= 0.2);
    if (kps.length >= 2) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const kp of kps) {
        x0 = Math.min(x0, kp.x); y0 = Math.min(y0, kp.y);
        x1 = Math.max(x1, kp.x); y1 = Math.max(y1, kp.y);
      }
      return [x0, y0, x1 - x0, y1 - y0];
    }
    const b = pose.box;
    if (!b) return [0, 0, fw, fh];
    const landscape = fw > fh;
    const resW = landscape ? 256 : Math.round(256 * fw / fh);
    const resH = landscape ? Math.round(256 * fh / fw) : 256;
    const padW = Math.ceil(resW / 32) * 32;
    const padH = Math.ceil(resH / 32) * 32;
    const sx = padW * fw / resW;
    const sy = padH * fh / resH;
    return [b.xMin * sx, b.yMin * sy, b.width * sx, b.height * sy];
  }
  function makeKey(fi: number, pose: any, t: number, fw: number, fh: number): MotionKey {
    const box = poseBox(pose, fw, fh);
    const cx = box[0] + box[2] / 2;
    const scale = Math.min(1.4, box[3] / fh);
    const joints = new Float32Array(JOINT_IDS.length * 3).fill(NaN);
    if (pose.keypoints) {
      pose.keypoints.forEach((kp: any, id: number) => {
        const slot = JOINT_IDS.indexOf(id as 0);
        if (slot < 0 || (kp.score ?? 0) < 0.2) return;
        const o = slot * 3;
        joints[o] = (kp.x - cx) / fw * WORLD_W;
        joints[o + 1] = (1 - kp.y / fh) * 1.75;
        joints[o + 2] = 0;
      });
    }
    return {
      t,
      x: cx / fw * WORLD_W - WORLD_W / 2,
      z: 3.5 - Math.min(1, scale * 1.6) * 5.5,
      joints
    };
  }
  function estimateCameraMotion(
    frames: Array<{ t: number; canvas: HTMLCanvasElement }>,
    personBoxes: number[][]
  ): Array<{ t: number; dx: number; dy: number }> {
    const FW = frames[0].canvas.width;
    const FH = frames[0].canvas.height;
    const BW = 40;
    const shifts: Array<{ t: number; dx: number; dy: number }> = [];
    const data: ImageData[] = [];
    for (const f of frames) {
      const g = f.canvas.getContext('2d');
      if (!g) return shifts;
      data.push(g.getImageData(0, 0, FW, FH));
    }
    for (let i = 0; i < frames.length - 1; i++) {
      const a = data[i];
      const b = data[i + 1];
      const dxs: number[] = [];
      const dys: number[] = [];
      for (let by = 0; by + BW <= FH; by += BW) {
        for (let bx = 0; bx + BW <= FW; bx += BW) {
          const overlaps = personBoxes.some(
            (p) => bx < p[0] + p[2] && bx + BW > p[0] && by < p[1] + p[3] && by + BW > p[1]
          );
          if (overlaps) continue;
          let bestScore = Infinity;
          let bestDx = 0;
          let bestDy = 0;
          for (let dy = -10; dy <= 10; dy += 2) {
            for (let dx = -10; dx <= 10; dx += 2) {
              let score = 0;
              for (let y = 2; y < BW; y += 6) {
                for (let x = 2; x < BW; x += 6) {
                  const pa = ((by + y) * FW + bx + x) * 4;
                  const pb = ((by + y + dy) * FW + bx + x + dx) * 4;
                  score += Math.abs(a.data[pa] - b.data[pb]);
                }
              }
              if (score < bestScore) {
                bestScore = score;
                bestDx = dx;
                bestDy = dy;
              }
            }
          }
          dxs.push(bestDx);
          dys.push(bestDy);
        }
      }
      const median = (arr: number[]): number => {
        if (arr.length === 0) return 0;
        const s = arr.slice().sort((m, n) => m - n);
        return s[Math.floor(s.length / 2)];
      };
      shifts.push({ t: frames[i + 1].t, dx: median(dxs), dy: median(dys) });
    }
    return shifts;
  }
  const TRACK_COLORS = ['#ff8856', '#56b4ff', '#7ee081', '#e07ee0', '#e0d47e', '#7ee0d4'];
  const JOINT_R = 0.055;
  const BONE_T = 0.055;
  function meshFor(geometry: ReturnType<typeof GeometryFactory.box>, color: string, name: string): Mesh {
    return new Mesh(geometry, new Material({ baseColor: color, roughness: 0.85 }), name);
  }
  function buildAvatar(index: number): PersonTrack {
    const color = TRACK_COLORS[index % TRACK_COLORS.length];
    const root = new Node(`avatar-${index + 1}`);
    const body = meshFor(GeometryFactory.cylinder(0.16, 0.2, 0.95), color, `avatar-body-${index + 1}`);
    body.transform.setPosition(0, 0.52, 0);
    root.add(body);
    const head = meshFor(GeometryFactory.sphere(0.13), '#f5d6b8', `avatar-head-${index + 1}`);
    head.transform.setPosition(0, 1.18, 0);
    root.add(head);
    const jointMeshes: Mesh[] = [];
    for (let j = 0; j < JOINT_IDS.length; j++) {
      const m = meshFor(GeometryFactory.sphere(JOINT_R), '#2c3444', `avatar-joint-${index + 1}-${j}`);
      m.visible = false;
      root.add(m);
      jointMeshes.push(m);
    }
    const boneMeshes: PersonTrack['boneMeshes'] = [];
    for (const [a, b] of BONES) {
      const m = meshFor(GeometryFactory.box({ width: 1, height: BONE_T, depth: BONE_T }), color, `avatar-bone-${index + 1}-${a}-${b}`);
      m.visible = false;
      root.add(m);
      boneMeshes.push({ mesh: m, a, b });
    }
    return { keys: [], root, jointMeshes, boneMeshes, color, partUpdaters: [], textures: [] };
  }
  function placeBone(bone: PersonTrack['boneMeshes'][number], joints: Float32Array): void {
    const ax = joints[bone.a * 3];
    const ay = joints[bone.a * 3 + 1];
    const az = joints[bone.a * 3 + 2];
    const bx = joints[bone.b * 3];
    const by = joints[bone.b * 3 + 1];
    const bz = joints[bone.b * 3 + 2];
    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (Number.isNaN(len) || len < 0.01) {
      bone.mesh.visible = false;
      return;
    }
    bone.mesh.visible = true;
    bone.mesh.transform.setPosition((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    bone.mesh.transform.scale.set(len, 1, 1);
    const rz = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
    const ry = Math.atan2(-dz, dx) * 180 / Math.PI;
    bone.mesh.transform.setEuler(0, ry, rz);
  }
  function endWorld(ref: EndRef, joints: Float32Array): [number, number] {
    if (typeof ref === 'number') return [joints[ref * 3], joints[ref * 3 + 1]];
    const a = ref[0] * 3;
    const b = ref[1] * 3;
    return [(joints[a] + joints[b]) / 2, (joints[a + 1] + joints[b + 1]) / 2];
  }
  function endPx(ref: EndRef, P: (slot: number) => [number, number] | undefined): [number, number] | undefined {
    if (typeof ref === 'number') return P(ref);
    const a = P(ref[0]);
    const b = P(ref[1]);
    if (!a || !b) return undefined;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }
  function removeBackground(g: CanvasRenderingContext2D, width: number, height: number): void {
    if (width < 3 || height < 3) return;
    const img = g.getImageData(0, 0, width, height);
    const d = img.data;
    const border: number[] = [];
    for (let x = 0; x < width; x++) {
      border.push(x, (height - 1) * width + x);
    }
    for (let y = 0; y < height; y++) {
      border.push(y * width, y * width + width - 1);
    }
    let sr = 0;
    let sg = 0;
    let sb = 0;
    for (const i of border) {
      sr += d[i * 4];
      sg += d[i * 4 + 1];
      sb += d[i * 4 + 2];
    }
    sr /= border.length;
    sg /= border.length;
    sb /= border.length;
    const tol2 = 40 * 40 * 3;
    const visited = new Uint8Array(width * height);
    const ref = new Float32Array(width * height * 3);
    const queue: number[] = [];
    for (const i of border) {
      const p = i * 4;
      const dr = d[p] - sr;
      const dg = d[p + 1] - sg;
      const db = d[p + 2] - sb;
      if (dr * dr + dg * dg + db * db > tol2 * 0.5) continue;
      visited[i] = 1;
      ref[i * 3] = d[p];
      ref[i * 3 + 1] = d[p + 1];
      ref[i * 3 + 2] = d[p + 2];
      queue.push(i);
    }
    let head = 0;
    while (head < queue.length) {
      const i = queue[head++];
      const ri = i * 3;
      const x = i % width;
      const y = (i - x) / width;
      for (let k = 0; k < 4; k++) {
        const nx = x + (k === 0 ? -1 : k === 1 ? 1 : 0);
        const ny = y + (k === 2 ? -1 : k === 3 ? 1 : 0);
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const ni = ny * width + nx;
        if (visited[ni]) continue;
        const p = ni * 4;
        const dr = d[p] - ref[ri];
        const dg = d[p + 1] - ref[ri + 1];
        const db = d[p + 2] - ref[ri + 2];
        if (dr * dr + dg * dg + db * db > tol2) continue;
        visited[ni] = 1;
        ref[ni * 3] = ref[ri];
        ref[ni * 3 + 1] = ref[ri + 1];
        ref[ni * 3 + 2] = ref[ri + 2];
        d[p + 3] = 0;
        queue.push(ni);
      }
    }
    g.putImageData(img, 0, 0);
  }
  function cutPart(
    frame: HTMLCanvasElement,
    ax: number,
    ay: number,
    bx: number,
    by: number,
    widthPx: number,
    round: boolean
  ): HTMLCanvasElement {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    const w = Math.max(4, Math.ceil(widthPx));
    const c = document.createElement('canvas');
    c.width = Math.max(w, Math.ceil(len) + w);
    c.height = w;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return c;
    g.translate(w / 2, w / 2);
    g.rotate(Math.atan2(dy, dx));
    g.drawImage(frame, -ax, -ay);
    g.globalCompositeOperation = 'destination-in';
    g.beginPath();
    if (round) {
      g.arc(0, 0, w / 2, 0, Math.PI * 2);
    } else {
      const r = w / 2;
      g.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5);
      g.arc(len, 0, r, Math.PI * 1.5, Math.PI / 2);
      g.closePath();
    }
    g.fill();
    removeBackground(g, c.width, c.height);
    return c;
  }
  async function buildPartsForTrack(
    track: PersonTrack,
    index: number,
    source: SourceFrameInfo,
    fw: number,
    fh: number
  ): Promise<number> {
    const renderer = getStage()?.getCore().renderer;
    if (!renderer) return 0;
    const kps = source.pose?.keypoints as Array<any> | undefined;
    if (!kps) return 0;
    const wasTime = video.currentTime;
    const wasPlaying = !video.paused;
    if (wasPlaying) video.pause();
    try {
      await seekVideoTo(source.t);
      const W = video.videoWidth;
      const H = video.videoHeight;
      if (!W || !H) return 0;
      const frame = document.createElement('canvas');
      frame.width = W;
      frame.height = H;
      const fg = frame.getContext('2d', { willReadFrequently: true });
      if (!fg) return 0;
      fg.drawImage(video, 0, 0, W, H);
      const k = W / fw;
      const P = (slot: number): [number, number] | undefined => {
        const kp = kps[JOINT_IDS[slot]];
        if (!kp || (kp.score ?? 0) < 0.2) return undefined;
        return [kp.x, kp.y];
      };
      const ls = P(1);
      const rs = P(2);
      if (!ls || !rs) return 0;
      const shoulderW = Math.hypot(rs[0] - ls[0], rs[1] - ls[1]);
      if (shoulderW < 2) return 0;
      const hipM = endPx([7, 8], P);
      const shoulderM = endPx([1, 2], P);
      if (!hipM || !shoulderM) return 0;
      const torsoLen = Math.hypot(hipM[0] - shoulderM[0], hipM[1] - shoulderM[1]);
      const unit = 1.75 / fh;                             
      let built = 0;
      for (const def of PART_DEFS) {
        try {
          let canvas: HTMLCanvasElement;
          let baseLen = 0;                 
          let partW: number;                
          if (def.head) {
            const nose = P(0);
            if (!nose) continue;
            const r = Math.max(6, torsoLen * 0.4);
            partW = r * 2;
            canvas = cutPart(frame, nose[0] * k, (nose[1] - r * 0.25) * k, nose[0] * k, (nose[1] - r * 0.25) * k, partW * k, true);
          } else {
            const pa = endPx(def.a!, P);
            const pb = endPx(def.b!, P);
            if (!pa || !pb) continue;
            baseLen = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
            if (baseLen < 2) continue;
            partW = Math.max(shoulderW * (def.widthK ?? 0.3), baseLen * 0.12);
            canvas = cutPart(frame, pa[0] * k, pa[1] * k, pb[0] * k, pb[1] * k, partW * k, false);
          }
          const texture = renderer
            .createTexture()
            .fromImage(canvas, { filter: 'linear', wrap: 'clamp', flipY: true, generateMipmaps: false });
          const material = new Material({
            baseColor: '#ffffff',
            type: 'standard',
            baseColorTexture: texture,
            roughness: 1,
            metallic: 0,
            alphaMode: 'blend',
            side: 'double',
            depthWrite: false
          });
          const geometry = def.head
            ? GeometryFactory.plane(partW * unit, partW * unit)
            : GeometryFactory.plane((baseLen + partW) * unit, partW * unit);
          const mesh = new Mesh(geometry, material, `avatar-part-${index + 1}-${def.name}`);
          mesh.visible = false;
          track.root.add(mesh);
          track.textures.push(texture);
          track.partUpdaters.push((joints) => {
            if (!joints) {
              mesh.visible = false;
              return;
            }
            if (def.head) {
              const nx = joints[0];
              const ny = joints[1];
              if (Number.isNaN(nx)) {
                mesh.visible = false;
                return;
              }
              mesh.visible = true;
              mesh.transform.setPosition(nx, ny, def.zoff);
              mesh.transform.markDirty();
              return;
            }
            const pa = endWorld(def.a!, joints);
            const pb = endWorld(def.b!, joints);
            const dx = pb[0] - pa[0];
            const dy = pb[1] - pa[1];
            const len = Math.hypot(dx, dy);
            if (Number.isNaN(len) || len < 0.01) {
              mesh.visible = false;
              return;
            }
            mesh.visible = true;
            mesh.transform.setPosition((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, def.zoff);
            mesh.transform.scale.set(len / Math.max(0.001, baseLen * unit), 1, 1);
            const rz = Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI;
            const ry = Math.atan2(0, dx) * 180 / Math.PI;
            mesh.transform.setEuler(0, ry, rz);
            mesh.transform.markDirty();
          });
          built++;
        } catch {
        }
      }
      return built;
    } finally {
      await seekVideoTo(wasTime);
      if (wasPlaying) void video.play().catch(() => undefined);
    }
  }
  function lerpTrack(track: PersonTrack, t: number): { x: number; z: number; joints: Float32Array } | undefined {
    const keys = track.keys;
    if (keys.length === 0) return undefined;
    if (t <= keys[0].t) return keys[0];
    if (t >= keys[keys.length - 1].t) {
      return keys[keys.length - 1];
    }
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (t >= a.t && t <= b.t) {
        const k = (t - a.t) / Math.max(0.0001, b.t - a.t);
        const joints = new Float32Array(a.joints.length);
        for (let j = 0; j < joints.length; j++) {
          const va = a.joints[j];
          const vb = b.joints[j];
          joints[j] = Number.isNaN(va) || Number.isNaN(vb) ? NaN : va + (vb - va) * k;
        }
        return {
          x: a.x + (b.x - a.x) * k,
          z: a.z + (b.z - a.z) * k,
          joints
        };
      }
    }
    return keys[keys.length - 1];
  }
  function bindAnim(): void {
    const engine = getStage()?.getCore().engine;
    if (!engine || animUnsub) return;
    animUnsub = engine.onUpdate((deltaTime: number) => {
      if (tracks.length === 0) return;
      const hasVideo = Number.isFinite(video.duration) && video.duration > 0;
      const t = hasVideo ? video.currentTime : (fallbackClock = (fallbackClock + deltaTime) % 8);
      for (const track of tracks) {
        const state = lerpTrack(track, t);
        if (!state) continue;
        track.root.transform.setPosition(state.x, 0, state.z);
        track.root.transform.markDirty();
        const useParts = partsMode && track.partUpdaters.length > 0;
        track.jointMeshes.forEach((mesh, j) => {
          const o = j * 3;
          const valid = !Number.isNaN(state.joints[o]) && !useParts;
          mesh.visible = valid;
          if (valid) {
            mesh.transform.setPosition(state.joints[o], state.joints[o + 1], state.joints[o + 2]);
            mesh.transform.markDirty();
          }
        });
        for (const bone of track.boneMeshes) {
          if (useParts) {
            bone.mesh.visible = false;
          } else {
            placeBone(bone, state.joints);
          }
        }
        for (const update of track.partUpdaters) update(useParts ? state.joints : null);
      }
    });
  }
  function clearTracks(): void {
    for (const track of tracks) {
      track.root.parent?.remove(track.root);
      for (const tex of track.textures) tex.dispose();
    }
    tracks = [];
    partsBtn.disabled = true;
    partsBtn.classList.remove('toggled');
    partsMode = false;
    if (motionRoot) {
      getStage()?.getCore().engine.world.root.remove(motionRoot);
      motionRoot = undefined;
    }
  }
  async function analyze(): Promise<void> {
    const stage = getStage();
    if (!stage) throw new Error('3D 舞台尚未就绪');
    if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('尚未载入视频');
    await ensureModels();
    const FR = 12;
    const SW = 384;
    setStatus('AI 分析中：采样视频帧…');
    const frames = await sampleFrames(FR, SW);
    const fw = frames[0].canvas.width;
    const fh = frames[0].canvas.height;
    setStatus('AI 分析中：检测人物 + 提取骨骼…');
    const posesPerFrame: Array<Array<any>> = [];
    for (const f of frames) {
      posesPerFrame.push(await detector.estimatePoses(f.canvas, { maxPoses: 6 }));
    }
    interface PersonFrame { fi: number; pose: any; box: number[] }
    const allPersons: PersonFrame[] = [];
    posesPerFrame.forEach((poses, fi) => {
      for (const pose of poses) {
        allPersons.push({ fi, pose, box: poseBox(pose, fw, fh) });
      }
    });
    if (allPersons.length === 0) {
      log?.('AI 未检测到人物（可换一段人物更明显的视频）', 'warn');
      setStatus('AI 分析：未检测到人物');
      return;
    }
    allPersons.sort((a, b) => a.fi - b.fi);
    const rawTracks: Array<{ frames: PersonFrame[] }> = [];
    for (const pf of allPersons) {
      let best: { frames: PersonFrame[] } | undefined;
      let bestScore = 0.2;
      for (const track of rawTracks) {
        const last = track.frames[track.frames.length - 1];
        if (pf.fi - last.fi > 3) continue;
        const score = iou(last.box, pf.box);
        if (score > bestScore) {
          best = track;
          bestScore = score;
        }
      }
      if (best) best.frames.push(pf);
      else rawTracks.push({ frames: [pf] });
    }
    const sorted = rawTracks
      .filter((t) => t.frames.length >= 3)
      .sort((a, b) => b.frames.length - a.frames.length)
      .slice(0, 2);
    if (sorted.length === 0) {
      log?.('AI 检测到人物但未形成连续走位轨迹（建议换一段人物动作较连续的片段）', 'warn');
      setStatus('AI 分析：人物轨迹不足');
      return;
    }
    log?.(`AI 检测到 ${sorted.length} 个人物的走位轨迹（采样 ${FR} 帧，共 ${allPersons.length} 次检测）`);
    clearTracks();
    motionRoot = new Node('video-motion');
    const personBoxes = allPersons.map((p) => p.box);
    for (let i = 0; i < sorted.length; i++) {
      const avatar = buildAvatar(i);
      avatar.keys = sorted[i].frames.map((pf) => makeKey(pf.fi, pf.pose, frames[pf.fi].t, fw, fh));
      const jointsCount = avatar.keys.filter((k) => !Number.isNaN(k.joints[0])).length;
      motionRoot.add(avatar.root);
      tracks.push(avatar);
      log?.(
        `人物 ${i + 1}：${avatar.keys.length} 个走位关键点` +
        (jointsCount > 0 ? ` · ${jointsCount} 帧骨骼动作` : '（未提取到骨骼，仅走位）')
      );
      let bestFrame: PersonFrame | undefined;
      let bestValid = 0;
      for (const pf of sorted[i].frames) {
        const valid = (pf.pose?.keypoints ?? []).filter((kp: any) => (kp.score ?? 0) >= 0.2).length;
        if (valid > bestValid) {
          bestValid = valid;
          bestFrame = pf;
        }
      }
      if (bestFrame && bestValid >= 4) {
        setStatus('AI 分析中：抠图切割人物部件…');
        try {
          const built = await buildPartsForTrack(
            avatar, i, { t: frames[bestFrame.fi].t, pose: bestFrame.pose }, fw, fh
          );
          if (built > 0) {
            partsBtn.disabled = false;
            log?.(`人物 ${i + 1}：已按身体部件抠图并导入 ${built} 个贴片（头/躯干/四肢），可在「分部件」中切换查看`);
          }
        } catch (error: unknown) {
          log?.(`人物 ${i + 1} 分部件抠图失败：${String(error)}`, 'warn');
        }
      }
    }
    const core = stage.getCore();
    core.showExternalModel(motionRoot);
    bindAnim();
    setStatus('AI 分析中：估计运镜…');
    const shifts = estimateCameraMotion(frames, personBoxes);
    const maxDx = Math.max(...shifts.map((s) => Math.abs(s.dx)), 0);
    const maxDy = Math.max(...shifts.map((s) => Math.abs(s.dy)), 0);
    const mainBox = sorted[0].frames.map((f) => f.box);
    const growth = mainBox[mainBox.length - 1][2] / Math.max(1, mainBox[0][2]);
    let mode: 'static' | 'orbit' | 'dolly' | 'crane' = 'static';
    if (maxDx > 15) mode = 'orbit';
    else if (maxDy > 12) mode = 'crane';
    else if (growth > 1.25 || growth < 0.8) mode = 'dolly';
    core.releaseFollow();
    core.setCinematicOverride(true, mode);
    log?.(
      `AI 估计运镜：${mode === 'static' ? '固定机位' : mode === 'orbit' ? '横向移动' : mode === 'crane' ? '升降' : '推拉'}` +
      `（画面位移 dx≈${maxDx}px dy≈${maxDy}px，主体宽度变化 ${(growth * 100).toFixed(0)}%）→ 已套用到 3D 运镜系统`
    );
    setStatus(`AI 分析：完成（${tracks.length} 个人物 + 运镜 ${mode}）`);
    log?.('视频走位/动作/运镜已重建到 3D 场景：人物替身随视频播放移动，动作按骨骼关键点重演');
  }
  motionBtn.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    motionBtn.disabled = true;
    setStatus('AI 分析：进行中…');
    void analyze()
      .catch((error: unknown) => {
        log?.(`AI 视频分析失败：${String(error)}（模型脚本需联网，权重已本地化）`, 'error');
        setStatus('AI 分析：失败');
      })
      .finally(() => {
        busy = false;
        motionBtn.disabled = false;
      });
  });
  partsBtn.addEventListener('click', () => {
    if (partsBtn.disabled) return;
    const hasParts = tracks.some((t) => t.partUpdaters.length > 0);
    if (!hasParts) {
      log?.('尚未构建分部件贴片：请先运行 AI 分析，并确保视频人物清晰可抠图', 'warn');
      return;
    }
    partsMode = !partsMode;
    partsBtn.classList.toggle('toggled', partsMode);
    setStatus(partsMode ? '分部件模式：人物按抠图贴片呈现' : '骨骼模式：人物按关节球/骨骼条呈现');
  });
  return {
    dispose() {
      animUnsub?.();
      clearTracks();
    }
  };
}
