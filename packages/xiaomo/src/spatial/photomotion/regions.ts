import type { ImageBuf } from './image';
import { cloneImage } from './image';
import { FaceMotion, PART_SPECS, type FacePartSpec } from './face';
import { figureMotion } from './figures';
import type { FrameEffect } from './effects';
export interface RegionBox {
  part: string;
  box: [number, number, number, number];
  score?: number;
}
export interface RegionDetection {
  width: number;
  height: number;
  regions: RegionBox[];
  source?: string;
}
export function boxToMask(
  box: [number, number, number, number],
  h: number,
  w: number,
  shape: 'rect' | 'ellipse' = 'rect'
): Uint8Array {
  const mask = new Uint8Array(h * w);
  let [x0, y0, x1, y1] = box;
  if (x0 > x1) [x0, x1] = [x1, x0];
  if (y0 > y1) [y0, y1] = [y1, y0];
  x0 = Math.max(0, Math.min(1, x0)); x1 = Math.max(0, Math.min(1, x1));
  y0 = Math.max(0, Math.min(1, y0)); y1 = Math.max(0, Math.min(1, y1));
  const px0 = Math.floor(x0 * w);
  const px1 = Math.ceil(x1 * w) - 1;
  const py0 = Math.floor(y0 * h);
  const py1 = Math.ceil(y1 * h) - 1;
  const cx = (px0 + px1) / 2;
  const cy = (py0 + py1) / 2;
  const rx = Math.max(px1 - px0, 1) / 2 + 0.5;
  const ry = Math.max(py1 - py0, 1) / 2 + 0.5;
  for (let y = Math.max(0, py0); y <= Math.min(h - 1, py1); y++) {
    for (let x = Math.max(0, px0); x <= Math.min(w - 1, px1); x++) {
      if (shape === 'ellipse') {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1) mask[y * w + x] = 1;
      } else {
        mask[y * w + x] = 1;
      }
    }
  }
  return mask;
}
export function boxToEllipseMask(box: [number, number, number, number], h: number, w: number): Uint8Array {
  return boxToMask(box, h, w, 'ellipse');
}
export function regionsToFaceMasks(
  detection: RegionDetection,
  h: number,
  w: number,
  knownParts: Record<string, FacePartSpec>
): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  for (const r of detection.regions) {
    if (!knownParts[r.part]) continue;
    const shape = r.part === 'hair' ? 'rect' : 'ellipse';
    out[r.part] = boxToMask(r.box, h, w, shape);
  }
  return out;
}
export function regionsToFigureMask(detection: RegionDetection, h: number, w: number): Uint8Array | null {
  const person = detection.regions.find(
    (r) => r.part === 'person' || r.part === 'figure' || r.part === 'body'
  );
  return person ? boxToMask(person.box, h, w, 'rect') : null;
}
export interface PhotoAnimatorOptions {
  nFrames?: number;
  fps?: number;
  face?: boolean;
  figure?: boolean;
  swayPx?: number;
  ambient?: boolean;
}
export class PhotoAnimator {
  readonly img: ImageBuf;
  readonly detection: RegionDetection;
  readonly nFrames: number;
  readonly fps: number;
  private faceMotion: FaceMotion | null = null;
  private figureEffect: FrameEffect | null = null;
  private enabledFace = false;
  private enabledFigure = false;
  private frameIndex = 0;
  private faceParts: string[] = [];
  constructor(img: ImageBuf, detection: RegionDetection, options: PhotoAnimatorOptions = {}) {
    this.img = img;
    this.detection = detection;
    this.nFrames = options.nFrames ?? 48;
    this.fps = options.fps ?? 14;
    const { h, w } = img;
    if (options.figure !== false) {
      const figMask = regionsToFigureMask(detection, h, w);
      if (figMask) {
        this.figureEffect = figureMotion(img, figMask, { swayPx: options.swayPx ?? 2 });
        this.enabledFigure = true;
      }
    }
    this.initFace(PART_SPECS);
  }
  initFace(partSpecs: Record<string, FacePartSpec>): void {
    const masks = regionsToFaceMasks(this.detection, this.img.h, this.img.w, partSpecs);
    this.faceParts = Object.keys(masks);
    if (this.faceParts.length > 0) {
      this.faceMotion = new FaceMotion(this.img, masks, { nFrames: this.nFrames, fps: this.fps });
      this.enabledFace = this.faceMotion.active;
    }
  }
  at(frame: number): ImageBuf {
    const t = frame / this.fps;
    this.frameIndex = frame;
    let out = cloneImage(this.img);
    if (this.enabledFigure && this.figureEffect) out = this.figureEffect(out, t);
    if (this.enabledFace && this.faceMotion) out = this.faceMotion.at(out, t);
    return out;
  }
  stats(): {
    frame: number;
    fps: number;
    nFrames: number;
    faceActive: boolean;
    figureActive: boolean;
    faceParts: string[];
    figureBoxes: number[];
  } {
    return {
      frame: this.frameIndex,
      fps: this.fps,
      nFrames: this.nFrames,
      faceActive: this.enabledFace,
      figureActive: this.enabledFigure,
      faceParts: this.faceParts.slice(),
      figureBoxes: this.detection.regions.filter((r) => r.part === 'person' || r.part === 'figure').map((r) => r.box[0])
    };
  }
}
