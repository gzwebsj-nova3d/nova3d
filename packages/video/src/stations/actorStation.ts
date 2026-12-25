import type { Actor, ActorPlacement, Shot } from '../model/types';
import { ensureActor } from '../model/defaults';
import { emit, log, type StationContext } from './context';
export class ActorStation {
  constructor(private readonly ctx: StationContext) {}
  list(): readonly Actor[] {
    return this.ctx.project.actors;
  }
  cast(name: string, role = name): Actor {
    const actor = ensureActor(this.ctx.project, name);
    actor.role = role;
    emit(this.ctx, 'actor:cast', { actorId: actor.id, name: actor.name });
    return actor;
  }
  assign(actorId: string, shotId: string): ActorPlacement {
    const shot = this.requireShot(shotId);
    const existing = shot.actors.find((placement) => placement.actorId === actorId);
    if (existing) return existing;
    const placement: ActorPlacement = {
      actorId,
      entry: 0,
      exit: shot.duration,
      blocking: [{ frame: 0, position: [0, 0, 1], facing: 0, pose: 'idle' }],
      heldProps: []
    };
    shot.actors.push(placement);
    emit(this.ctx, 'shot:updated', { shotId, reason: 'actor:assign' });
    return placement;
  }
  setAppearance(actorId: string, patch: Partial<Pick<Actor, 'color' | 'accentColor' | 'height' | 'traits'>>): Actor {
    const actor = this.ctx.project.actors.find((item) => item.id === actorId);
    if (!actor) throw new Error(`[video] 演员不存在: ${actorId}`);
    Object.assign(actor, patch);
    emit(this.ctx, 'project:changed', { reason: 'actor:appearance', project: this.ctx.project });
    return actor;
  }
  private requireShot(shotId: string): Shot {
    const shot = this.ctx.project.shots.find((item) => item.id === shotId);
    if (!shot) throw new Error(`[video] 镜头不存在: ${shotId}`);
    return shot;
  }
  summary(): string {
    return `演员台：${this.ctx.project.actors.length} 位演员 / ${this.ctx.project.actors.filter((a) => a.archetype === 'lead').length} 位主角`;
  }
  announce(): void {
    log(this.ctx, 'info', this.summary());
  }
}
