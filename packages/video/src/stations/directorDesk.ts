import type { Shot } from '../model/types';
import { emit, log, type StationContext } from './context';
import { BlockingStation } from './blockingStation';
import { CameraStation } from './cameraStation';
import { LightingStation } from './lightingStation';
import { VfxStation } from './vfxStation';
import { EditStation } from './editStation';
import { ActorStation } from './actorStation';
import { PropStation } from './propStation';
import { SceneStation } from './sceneStation';
export interface DirectorCue {
  shotId: string;
  action: string;
  frame: number;
  note: string;
}
export class DirectorDesk {
  readonly blocking: BlockingStation;
  readonly camera: CameraStation;
  readonly lighting: LightingStation;
  readonly vfx: VfxStation;
  readonly edit: EditStation;
  readonly actors: ActorStation;
  readonly props: PropStation;
  readonly scenes: SceneStation;
  constructor(private readonly ctx: StationContext) {
    this.blocking = new BlockingStation(ctx);
    this.camera = new CameraStation(ctx);
    this.lighting = new LightingStation(ctx);
    this.vfx = new VfxStation(ctx);
    this.edit = new EditStation(ctx);
    this.actors = new ActorStation(ctx);
    this.props = new PropStation(ctx);
    this.scenes = new SceneStation(ctx);
  }
  setCredits(director: string, producer: string): void {
    this.ctx.project.production.director = director;
    this.ctx.project.production.producer = producer;
    emit(this.ctx, 'project:changed', { reason: 'director:credits', project: this.ctx.project });
  }
  note(shotId: string, note: string): void {
    const shot = this.ctx.project.shots.find((item) => item.id === shotId);
    if (!shot) throw new Error(`[video] 镜头不存在: ${shotId}`);
    shot.notes = note;
    emit(this.ctx, 'shot:updated', { shotId, reason: 'director:note' });
  }
  cues(): DirectorCue[] {
    const clips = this.ctx.project.timeline.tracks.find((track) => track.kind === 'video')?.clips ?? [];
    const cues: DirectorCue[] = [];
    for (const clip of clips) {
      const shot = this.ctx.project.shots.find((item) => item.id === clip.shotId);
      if (!shot) continue;
      const actions = [
        `机位 ${shot.camera.motion} / FOV ${Math.round(shot.camera.fov)}`,
        `布光 ${shot.lighting.preset}`,
        `演员 ${shot.actors.length} 人 / 道具 ${shot.props.length} 件`,
        shot.effects.length ? `特效 ${shot.effects.map((effect) => effect.type).join('+')}` : '无特效'
      ];
      for (let index = 0; index < actions.length; index++) {
        cues.push({
          shotId: shot.id,
          action: actions[index],
          frame: clip.start + Math.floor((index / actions.length) * clip.duration),
          note: shot.notes
        });
      }
      emit(this.ctx, 'director:cue', { shotId: shot.id, action: 'standby', frame: clip.start });
    }
    return cues;
  }
  autoDirect(): void {
    this.actors.announce();
    this.props.inventory();
    this.blocking.autoBlock();
    this.camera.autoPlace();
    this.lighting.autoLight();
    this.vfx.autoGrade();
    this.edit.rebuild();
    log(this.ctx, 'info', `导演台：完成 ${this.ctx.project.shots.length} 个镜头的自动调度`);
  }
  shots(): readonly Shot[] {
    return this.ctx.project.shots;
  }
}
