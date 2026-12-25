import type { ActorPlacement, BlockingKeyframe, Shot } from '../model/types';
import { deriveBlockingKeys } from '../operators/blocking';
import { emit, log, type StationContext } from './context';
export class BlockingStation {
  constructor(private readonly ctx: StationContext) {}
  set(shotId: string, actorId: string, keys: BlockingKeyframe[]): void {
    const placement = this.requirePlacement(shotId, actorId);
    placement.blocking = [...keys].sort((a, b) => a.frame - b.frame);
    emit(this.ctx, 'blocking:updated', { shotId, actorId, keys: placement.blocking.length });
  }
  addKey(shotId: string, actorId: string, key: BlockingKeyframe): void {
    const placement = this.requirePlacement(shotId, actorId);
    placement.blocking.push(key);
    placement.blocking.sort((a, b) => a.frame - b.frame);
    emit(this.ctx, 'blocking:updated', { shotId, actorId, keys: placement.blocking.length });
  }
  autoBlock(): number {
    let count = 0;
    for (const shot of this.ctx.project.shots) {
      const speakers = shot.actors.length;
      shot.actors.forEach((placement, index) => {
        const speaking = speakers === 1 || index === 0;
        const keys = deriveBlockingKeys(0, shot.duration, index, Math.max(1, speakers), speaking);
        placement.blocking = keys;
        emit(this.ctx, 'blocking:updated', { shotId: shot.id, actorId: placement.actorId, keys: keys.length });
        count++;
      });
    }
    log(this.ctx, 'info', `走位台：自动编排 ${count} 条演员动线`);
    return count;
  }
  private requirePlacement(shotId: string, actorId: string): ActorPlacement {
    const shot: Shot | undefined = this.ctx.project.shots.find((item) => item.id === shotId);
    const placement = shot?.actors.find((item) => item.actorId === actorId);
    if (!placement) throw new Error(`[video] 镜头 ${shotId} 中没有演员 ${actorId}`);
    return placement;
  }
}
