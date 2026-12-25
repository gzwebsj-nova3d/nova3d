import type { CameraKeyframe, CameraMotion, CameraRig, Shot } from '../model/types';
import { cameraPresets } from '../operators/camera';
import { emit, log, type StationContext } from './context';
export class CameraStation {
  constructor(private readonly ctx: StationContext) {}
  presets(): readonly string[] {
    return Object.keys(cameraPresets);
  }
  applyPreset(shotId: string, preset: string): CameraRig {
    const shot = this.requireShot(shotId);
    const values = cameraPresets[preset];
    if (!values) throw new Error(`[video] 未知机位预设: ${preset}（可用：${this.presets().join(', ')}）`);
    Object.assign(shot.camera, values);
    emit(this.ctx, 'camera:updated', { shotId, motion: shot.camera.motion });
    log(this.ctx, 'info', `镜头台：${shotId} 套用「${preset}」机位`);
    return shot.camera;
  }
  setMotion(shotId: string, motion: CameraMotion, speed = 1): void {
    const shot = this.requireShot(shotId);
    shot.camera.motion = motion;
    shot.camera.motionSpeed = speed;
    emit(this.ctx, 'camera:updated', { shotId, motion });
  }
  addKeyframe(shotId: string, keyframe: CameraKeyframe): void {
    const shot = this.requireShot(shotId);
    shot.camera.keyframes.push(keyframe);
    shot.camera.keyframes.sort((a, b) => a.frame - b.frame);
    emit(this.ctx, 'camera:updated', { shotId, motion: shot.camera.motion });
  }
  autoPlace(): number {
    let count = 0;
    for (const shot of this.ctx.project.shots) {
      const preset = shot.size === 'establishing' ? 'orbit'
        : shot.size === 'close' ? 'hero-front'
          : shot.size === 'insert' ? 'insert'
            : shot.size === 'wide' ? 'tracking' : 'hero-front';
      const values = cameraPresets[preset];
      if (values) Object.assign(shot.camera, values);
      count++;
    }
    log(this.ctx, 'info', `镜头台：自动摆放 ${count} 个机位`);
    return count;
  }
  private requireShot(shotId: string): Shot {
    const shot = this.ctx.project.shots.find((item) => item.id === shotId);
    if (!shot) throw new Error(`[video] 镜头不存在: ${shotId}`);
    return shot;
  }
}
