import type { ActorPose, BlockingKeyframe, Vec3Tuple } from '../model/types';
import { easing, mixAngle, mixVec3 } from './time';
export interface ResolvedBlocking {
  position: Vec3Tuple;
  facing: number;
  pose: ActorPose;
  phase: number;
}
export interface BlockingSolver {
  name: string;
  solve(keys: readonly BlockingKeyframe[], frame: number): ResolvedBlocking;
}
const EMPTY: ResolvedBlocking = { position: [0, 0, 0], facing: 0, pose: 'idle', phase: 0 };
function sorted(keys: readonly BlockingKeyframe[]): BlockingKeyframe[] {
  return [...keys].sort((a, b) => a.frame - b.frame);
}
export const linearBlockingSolver: BlockingSolver = {
  name: 'linear',
  solve(keys, frame) {
    if (keys.length === 0) return EMPTY;
    const ordered = sorted(keys);
    if (frame <= ordered[0].frame) {
      const key = ordered[0];
      return { position: [...key.position], facing: key.facing ?? 0, pose: key.pose ?? 'idle', phase: 0 };
    }
    const last = ordered[ordered.length - 1];
    if (frame >= last.frame) {
      return { position: [...last.position], facing: last.facing ?? 0, pose: last.pose ?? 'idle', phase: 1 };
    }
    let left = ordered[0];
    let right = ordered[1];
    for (let i = 0; i < ordered.length - 1; i++) {
      if (frame >= ordered[i].frame && frame <= ordered[i + 1].frame) {
        left = ordered[i];
        right = ordered[i + 1];
        break;
      }
    }
    const span = Math.max(1, right.frame - left.frame);
    const t = easing('easeInOut', (frame - left.frame) / span);
    return {
      position: mixVec3(left.position, right.position, t),
      facing: mixAngle(left.facing ?? 0, right.facing ?? 0, t),
      pose: t < 0.5 ? left.pose ?? 'idle' : right.pose ?? 'idle',
      phase: (frame - left.frame) / span
    };
  }
};
export function createArcBlockingSolver(seed = 1): BlockingSolver {
  return {
    name: 'arc',
    solve(keys, frame) {
      const base = linearBlockingSolver.solve(keys, frame);
      const ordered = sorted(keys);
      if (ordered.length < 2) return base;
      const span = ordered[ordered.length - 1].frame - ordered[0].frame;
      if (span <= 0) return base;
      const t = Math.min(1, Math.max(0, (frame - ordered[0].frame) / span));
      const lift = Math.sin(Math.PI * t) * ((seed % 5) * 0.12 + 0.15);
      base.position = [base.position[0] + lift, base.position[1], base.position[2] + lift * 0.4];
      return base;
    }
  };
}
export function deriveBlockingKeys(
  start: number,
  duration: number,
  index: number,
  total: number,
  isSpeaking: boolean
): BlockingKeyframe[] {
  const spread = total <= 1 ? 0 : (index - (total - 1) / 2) * 1.25;
  const baseZ = isSpeaking ? -1.1 : 0.7;
  const sway = isSpeaking ? 0.22 : 0.08;
  return [
    { frame: Math.max(0, start - 6), position: [spread * 0.75, 0, baseZ + sway], facing: -spread * 6, pose: 'idle' },
    { frame: start + Math.floor(duration * 0.45), position: [spread, 0, baseZ], facing: 0, pose: isSpeaking ? 'act' : 'idle' },
    { frame: start + duration + 4, position: [spread * 1.05, 0, baseZ + sway * 0.5], facing: spread * 4, pose: 'idle' }
  ];
}
