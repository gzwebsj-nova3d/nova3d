import type { CameraKeyframe, CameraRig, Vec3Tuple } from '../model/types';
import { easing, hash01, mixVec3 } from './time';
export interface SolvedCamera {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  roll: number;
}
export interface CameraSolver {
  name: string;
  solve(rig: CameraRig, frame: number, fps: number): SolvedCamera;
}
export const cameraSolver: CameraSolver = {
  name: 'compose',
  solve(rig, frame, fps) {
    const base = sampleKeyframes(rig, frame);
    const t = frame / Math.max(1, fps);
    const speed = Number.isFinite(rig.motionSpeed) ? rig.motionSpeed : 1;
    const position: Vec3Tuple = [...base.position];
    const target: Vec3Tuple = [...base.target];
    let roll = base.roll;
    switch (rig.motion) {
      case 'orbit': {
        const angle = t * 0.35 * speed;
        const dx = position[0] - target[0];
        const dz = position[2] - target[2];
        position[0] = target[0] + dx * Math.cos(angle) - dz * Math.sin(angle);
        position[2] = target[2] + dx * Math.sin(angle) + dz * Math.cos(angle);
        break;
      }
      case 'dolly': {
        const dx = target[0] - position[0];
        const dy = target[1] - position[1];
        const dz = target[2] - position[2];
        const len = Math.hypot(dx, dy, dz) || 1;
        const push = Math.sin(t * 0.8 * speed) * 1.2;
        position[0] += dx / len * push;
        position[1] += dy / len * push;
        position[2] += dz / len * push;
        break;
      }
      case 'truck': {
        const dx = position[0] - target[0];
        const dz = position[2] - target[2];
        const len = Math.hypot(dx, dz) || 1;
        const shift = Math.sin(t * 0.55 * speed) * 1.4;
        position[0] += -dz / len * shift;
        position[2] += dx / len * shift;
        target[0] += -dz / len * shift;
        target[2] += dx / len * shift;
        break;
      }
      case 'crane': {
        position[1] += Math.sin(t * 0.45 * speed) * 1.5;
        target[1] -= Math.sin(t * 0.45 * speed) * 0.25;
        break;
      }
      case 'pan': {
        target[0] += Math.sin(t * 0.7 * speed) * 1.6;
        break;
      }
      case 'tilt': {
        target[1] += Math.sin(t * 0.6 * speed) * 0.8;
        break;
      }
      case 'handheld': {
        const n1 = hash01(frame * 17 + 3) - 0.5;
        const n2 = hash01(frame * 31 + 7) - 0.5;
        position[0] += n1 * 0.1 * speed;
        position[1] += n2 * 0.07 * speed;
        roll += n1 * 0.7 * speed;
        break;
      }
      default:
        break;
    }
    return { position, target, fov: base.fov, roll };
  }
};
function sampleKeyframes(rig: CameraRig, frame: number): SolvedCamera {
  const keys: CameraKeyframe[] = [...rig.keyframes].sort((a, b) => a.frame - b.frame);
  if (keys.length === 0) {
    return { position: [...rig.position], target: [...rig.target], fov: rig.fov, roll: rig.roll };
  }
  if (frame <= keys[0].frame) {
    const key = keys[0];
    return { position: [...key.position], target: [...key.target], fov: key.fov ?? rig.fov, roll: key.roll ?? rig.roll };
  }
  const last = keys[keys.length - 1];
  if (frame >= last.frame) {
    return { position: [...last.position], target: [...last.target], fov: last.fov ?? rig.fov, roll: last.roll ?? rig.roll };
  }
  let left = keys[0];
  let right = keys[1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (frame >= keys[i].frame && frame <= keys[i + 1].frame) {
      left = keys[i];
      right = keys[i + 1];
      break;
    }
  }
  const span = Math.max(1, right.frame - left.frame);
  const t = easing('easeInOut', (frame - left.frame) / span);
  return {
    position: mixVec3(left.position, right.position, t),
    target: mixVec3(left.target, right.target, t),
    fov: (left.fov ?? rig.fov) + ((right.fov ?? rig.fov) - (left.fov ?? rig.fov)) * t,
    roll: (left.roll ?? rig.roll) + ((right.roll ?? rig.roll) - (left.roll ?? rig.roll)) * t
  };
}
export function solveCamera(rig: CameraRig, frame: number, fps: number): SolvedCamera {
  return cameraSolver.solve(rig, frame, fps);
}
export const cameraPresets: Record<string, Partial<CameraRig>> = {
  'hero-front': { position: [0, 2.4, 7.5], target: [0, 1.3, 0], fov: 46, motion: 'static' },
  'low-angle': { position: [1.2, 0.75, 5.2], target: [0, 1.7, 0], fov: 42, motion: 'crane' },
  'orbit': { position: [5.5, 2.6, 5.5], target: [0, 1.4, 0], fov: 50, motion: 'orbit' },
  'tracking': { position: [-3.2, 1.8, 5.8], target: [0, 1.3, 0], fov: 48, motion: 'truck' },
  'overhead': { position: [0.1, 8.4, 1.2], target: [0, 0.2, 0], fov: 55, motion: 'static' },
  'insert': { position: [0.6, 1.5, 2.6], target: [0.3, 1.1, 0], fov: 36, motion: 'dolly' }
};
