import {
  PhotoAnimator,
  normalizeImage,
  toUint8,
  type RegionDetection,
  type RegionBox,
  type ImageBuf
} from '@nova3d/xiaomo/spatial';
export interface PhotoMotionBridge {
  ready: boolean;
  source: string;
  loadFromDataUrl: (dataUrl: string, width?: number, height?: number) => Promise<{
    ok: boolean;
    source: string;
    regions: number;
    parts: string[];
    width: number;
    height: number;
    error?: string;
  }>;
  renderFrame: (frame: number) => { frame: number; pixels: number; stats: ReturnType<PhotoAnimator['stats']> } | null;
  drawTo: (canvasId: string, frame: number) => boolean;
  stats: () => ReturnType<PhotoAnimator['stats']> | null;
  lastFrame: () => ImageBuf | null;
}
function decodeImage(dataUrl: string, targetW: number, targetH: number): Promise<ImageBuf> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = targetW > 0 ? targetW : img.naturalWidth;
      const h = targetH > 0 ? targetH : img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return reject(new Error('无法创建 2D Canvas 上下文'));
      ctx.drawImage(img, 0, 0, w, h);
      const px = ctx.getImageData(0, 0, w, h).data;
      const rgb = new Float64Array(w * h * 3);
      for (let i = 0; i < w * h; i++) {
        rgb[i * 3] = px[i * 4] / 255;
        rgb[i * 3 + 1] = px[i * 4 + 1] / 255;
        rgb[i * 3 + 2] = px[i * 4 + 2] / 255;
      }
      resolve(normalizeImage(rgb, h, w, 3));
    };
    img.onerror = () => reject(new Error('图片解码失败'));
    img.src = dataUrl;
  });
}
async function detectRegions(
  dataUrl: string,
  width: number,
  height: number
): Promise<RegionDetection> {
  const response = await fetch('/api/vision/regions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: dataUrl, width, height })
  });
  const text = await response.text();
  let payload: any;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(`视觉区域接口返回无效 JSON: ${text.slice(0, 160)}`);
  }
  if (!response.ok || payload?.error) {
    throw new Error(payload?.error ?? `视觉区域接口 HTTP ${response.status}`);
  }
  return {
    width: payload.width,
    height: payload.height,
    regions: (payload.regions ?? []) as RegionBox[],
    source: payload.source ?? 'unknown'
  };
}
function paintToCanvas(img: ImageBuf, canvas: HTMLCanvasElement): void {
  if (canvas.width !== img.w || canvas.height !== img.h) {
    canvas.width = img.w;
    canvas.height = img.h;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const imageData = ctx.createImageData(img.w, img.h);
  const u8 = toUint8(img);
  for (let i = 0; i < img.w * img.h; i++) {
    imageData.data[i * 4] = u8[i * 3];
    imageData.data[i * 4 + 1] = u8[i * 3 + 1];
    imageData.data[i * 4 + 2] = u8[i * 3 + 2];
    imageData.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(imageData, 0, 0);
}
export function installPhotoMotionBridge(): void {
  let animator: PhotoAnimator | null = null;
  let last: ImageBuf | null = null;
  let source = 'none';
  const bridge: PhotoMotionBridge = {
    get ready() { return animator !== null; },
    get source() { return source; },
    async loadFromDataUrl(dataUrl, width = 0, height = 0) {
      try {
        const img = await decodeImage(dataUrl, width, height);
        const detection = await detectRegions(dataUrl, img.w, img.h);
        source = detection.source ?? 'unknown';
        animator = new PhotoAnimator(img, detection, { nFrames: 48, fps: 14, face: true, figure: true });
        last = animator.at(0);
        const stats = animator.stats();
        return {
          ok: true,
          source,
          regions: detection.regions.length,
          parts: stats.faceParts,
          width: img.w,
          height: img.h
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { ok: false, source, regions: 0, parts: [], width: 0, height: 0, error: message };
      }
    },
    renderFrame(frame) {
      if (!animator) return null;
      last = animator.at(frame);
      return { frame, pixels: last.data.length / last.c, stats: animator.stats() };
    },
    drawTo(canvasId, frame) {
      if (!animator) return false;
      const canvas = document.getElementById(canvasId);
      if (!(canvas instanceof HTMLCanvasElement)) return false;
      last = animator.at(frame);
      paintToCanvas(last, canvas);
      return true;
    },
    stats() {
      return animator ? animator.stats() : null;
    },
    lastFrame() {
      return last;
    }
  };
  (window as unknown as Record<string, unknown>).__novaPhotoMotion = bridge;
}
