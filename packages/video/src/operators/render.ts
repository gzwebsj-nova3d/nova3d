import type { EffectInstance, Frame, Shot, VideoProject } from '../model/types';
import { createRegistry } from '../factory/registry';
import { applyEffects } from './effects';
import { linearBlockingSolver } from './blocking';
import { solveCamera } from './camera';
import { lightingSolver } from './lighting';
import { renderRaster, type RasterLight, type RasterObject } from './raster';
import { locateFrame } from './timeline';
import { blendPixel, cloneImage, createImageBuffer, type ImageBuffer } from './image';
import { clamp, colorToRgb, mixVec3 } from './time';
export interface FrameRenderOptions {
  width: number;
  height: number;
  fps: number;
  quality: 'draft' | 'preview' | 'final';
  seed?: number;
}
export interface FrameRenderResult {
  image: ImageBuffer;
  shotId: string;
  localFrame: number;
  warnings: string[];
}
export type RenderBackend = (
  project: VideoProject,
  shot: Shot,
  localFrame: Frame,
  options: FrameRenderOptions
) => FrameRenderResult;
export const renderBackends = createRegistry<RenderBackend>('渲染后端');
renderBackends.register('software', (project, shot, localFrame, options) => {
  const warnings: string[] = [];
  const camera = solveCamera(shot.camera, localFrame, options.fps);
  const lighting = lightingSolver(shot.lighting, localFrame, options.fps);
  const scene = project.scenes.find((item) => item.id === shot.sceneId);
  const objects: RasterObject[] = [];
  for (const primitive of scene?.geometry ?? []) {
    objects.push({
      shape: primitive.shape,
      position: primitive.position,
      scale: primitive.scale,
      rotation: primitive.rotation,
      color: primitive.color,
      emissive: primitive.emissive ?? 0,
      shadow: primitive.shape !== 'plane'
    });
  }
  for (const placement of shot.props) {
    const prop = project.props.find((item) => item.id === placement.propId);
    if (!prop) {
      warnings.push(`镜头 ${shot.id} 引用了不存在的道具 ${placement.propId}`);
      continue;
    }
    let position = placement.position;
    if (placement.motion) {
      const t = clamp((localFrame - placement.motion.start) / Math.max(1, placement.motion.duration), 0, 1);
      position = mixVec3(placement.motion.from, placement.motion.to, t);
    }
    objects.push({
      shape: prop.shape,
      position,
      scale: placement.scale ?? prop.size,
      rotation: placement.rotation,
      color: prop.color,
      shadow: true
    });
  }
  for (const actorPlacement of shot.actors) {
    const actor = project.actors.find((item) => item.id === actorPlacement.actorId);
    if (!actor) {
      warnings.push(`镜头 ${shot.id} 引用了不存在的演员 ${actorPlacement.actorId}`);
      continue;
    }
    if (localFrame < actorPlacement.entry - 8 || localFrame > actorPlacement.exit + 8) continue;
    const blocking = linearBlockingSolver.solve(actorPlacement.blocking, localFrame);
    const walkBob = blocking.pose === 'walk' ? Math.sin(blocking.phase * Math.PI * 6) * 0.04 : 0;
    const base: [number, number, number] = [
      blocking.position[0],
      blocking.position[1] + walkBob,
      blocking.position[2]
    ];
    const yaw = blocking.facing;
    objects.push({
      shape: 'capsule',
      position: [base[0], base[1] + actor.height * 0.44, base[2]],
      scale: [actor.height * 0.28, actor.height * 0.62, actor.height * 0.24],
      rotation: [0, yaw, 0],
      color: actor.color,
      shadow: true
    });
    objects.push({
      shape: 'sphere',
      position: [base[0], base[1] + actor.height * 0.93, base[2]],
      scale: [actor.height * 0.19, actor.height * 0.2, actor.height * 0.19],
      color: actor.accentColor,
      shadow: false
    });
    for (const propId of actorPlacement.heldProps) {
      const prop = project.props.find((item) => item.id === propId);
      if (!prop) continue;
      objects.push({
        shape: prop.shape,
        position: [base[0] + Math.sin(yaw * Math.PI / 180) * 0.32, base[1] + actor.height * 0.55, base[2] + Math.cos(yaw * Math.PI / 180) * 0.32],
        scale: prop.size,
        rotation: [0, yaw, 0],
        color: prop.color,
        shadow: false
      });
    }
  }
  const lights: RasterLight[] = lighting.lights.map((light) => ({
    position: light.position,
    color: light.color,
    intensity: light.intensity
  }));
  const image = renderRaster(objects, camera, {
    width: options.width,
    height: options.height,
    background: scene?.palette[0] ?? '#141a2b',
    fogColor: scene?.palette[1] ?? '#1b2238',
    ambient: lighting.ambient,
    ambientColor: lighting.ambientColor,
    lights,
    grid: options.quality !== 'final' || !scene
  });
  applyEffects(shot.effects as readonly EffectInstance[], localFrame, options.fps, image, options.seed ?? 1)
    .forEach((warning) => warnings.push(warning));
  return { image, shotId: shot.id, localFrame, warnings };
});
export function renderProjectFrame(project: VideoProject, frame: Frame, options: FrameRenderOptions): FrameRenderResult {
  const located = locateFrame(project.timeline, frame);
  if (!located) {
    const fallback = project.shots[0];
    if (!fallback) {
      return {
        image: createImageBuffer(options.width, options.height, [8, 10, 16]),
        shotId: '',
        localFrame: 0,
        warnings: ['项目中没有镜头，输出黑场']
      };
    }
    return renderBackends.get('software')(project, fallback, 0, options);
  }
  const shot = project.shots.find((item) => item.id === located.clip.shotId);
  if (!shot) {
    return {
      image: createImageBuffer(options.width, options.height, [8, 10, 16]),
      shotId: located.clip.shotId,
      localFrame: located.localFrame,
      warnings: [`找不到镜头 ${located.clip.shotId}`]
    };
  }
  const backend = renderBackends.get('software');
  const primary = backend(project, shot, located.localFrame, options);
  const nextClip = nextEnabledClip(project, located.clip.start);
  const outTransition = located.clip.transitionOut;
  if (outTransition && outTransition.type !== 'cut' && outTransition.duration > 0 && nextClip) {
    const remaining = located.clip.start + located.clip.duration - frame;
    if (remaining <= outTransition.duration) {
      const nextShot = project.shots.find((item) => item.id === nextClip.shotId);
      if (nextShot) {
        const t = clamp(1 - remaining / outTransition.duration, 0, 1);
        const secondary = backend(project, nextShot, Math.round(t * outTransition.duration), options);
        primary.image = blend(primary.image, secondary.image, t, outTransition.type);
        primary.warnings.push(...secondary.warnings);
      }
    }
  }
  const inTransition = located.clip.transitionIn;
  if (inTransition && inTransition.type !== 'cut' && inTransition.duration > 0) {
    const elapsed = frame - located.clip.start;
    if (elapsed < inTransition.duration) {
      const previousClip = previousEnabledClip(project, located.clip.start);
      const previousShot = previousClip && project.shots.find((item) => item.id === previousClip.shotId);
      if (previousShot) {
        const t = clamp(elapsed / inTransition.duration, 0, 1);
        const elapsedInPrevious = Math.max(0, previousClip.duration - inTransition.duration + elapsed);
        const secondary = backend(project, previousShot, Math.min(elapsedInPrevious, previousShot.duration - 1), options);
        primary.image = blend(secondary.image, primary.image, t, inTransition.type);
        primary.warnings.push(...secondary.warnings);
      }
    }
  }
  return primary;
}
function nextEnabledClip(project: VideoProject, start: number) {
  const clips = project.timeline.tracks.find((track) => track.kind === 'video')?.clips ?? [];
  return clips.find((clip) => clip.enabled && clip.start > start);
}
function previousEnabledClip(project: VideoProject, start: number) {
  const clips = project.timeline.tracks.find((track) => track.kind === 'video')?.clips ?? [];
  return [...clips].reverse().find((clip) => clip.enabled && clip.start + clip.duration <= start);
}
function blend(a: ImageBuffer, b: ImageBuffer, t: number, type: 'cut' | 'dissolve' | 'fade' | 'wipe'): ImageBuffer {
  const out = cloneImage(a);
  if (type === 'fade') {
    const gain = t < 0.5 ? 1 - t * 2 : (t - 0.5) * 2;
    for (let i = 0; i < out.data.length; i += 4) {
      out.data[i] *= gain;
      out.data[i + 1] *= gain;
      out.data[i + 2] *= gain;
    }
    return out;
  }
  if (type === 'wipe') {
    const divider = Math.floor(b.width * t);
    for (let y = 0; y < b.height; y++) {
      for (let x = 0; x < divider; x++) {
        const from = (y * b.width + x) * 4;
        out.data[from] = b.data[from];
        out.data[from + 1] = b.data[from + 1];
        out.data[from + 2] = b.data[from + 2];
      }
    }
    return out;
  }
  for (let y = 0; y < b.height; y++) {
    for (let x = 0; x < b.width; x++) {
      const index = (y * b.width + x) * 4;
      blendPixel(out, x, y, b.data[index], b.data[index + 1], b.data[index + 2], t);
    }
  }
  return out;
}
export function drawTitle(image: ImageBuffer, text: string, x: number, y: number, color = '#ffffff', scale = 2): void {
  const rgb = colorToRgb(color);
  let offsetX = x;
  for (const char of text.toUpperCase()) {
    const glyph = FONT[char] ?? FONT[' '];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] !== '1') continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            blendPixel(image, offsetX + col * scale + sx, y + row * scale + sy, rgb[0], rgb[1], rgb[2], 0.95);
          }
        }
      }
    }
    offsetX += 6 * scale;
  }
}
const FONT: Record<string, string[]> = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  'I': ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  'G': ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001']
};
