import type { PrimitiveShape, Prop, PropPlacement, Shot } from '../model/types';
import { ensureProp } from '../model/defaults';
import { emit, log, type StationContext } from './context';
export class PropStation {
  constructor(private readonly ctx: StationContext) {}
  list(): readonly Prop[] {
    return this.ctx.project.props;
  }
  add(name: string, shape: PrimitiveShape = 'box', color = '#9b7653', size: [number, number, number] = [0.6, 0.6, 0.6]): Prop {
    const prop = ensureProp(this.ctx.project, name);
    prop.shape = shape;
    prop.color = color;
    prop.size = size;
    emit(this.ctx, 'prop:added', { propId: prop.id, name: prop.name });
    return prop;
  }
  place(shotId: string, propId: string, position: [number, number, number]): PropPlacement {
    const shot = this.ctx.project.shots.find((item) => item.id === shotId);
    if (!shot) throw new Error(`[video] 镜头不存在: ${shotId}`);
    const prop = this.ctx.project.props.find((item) => item.id === propId);
    if (!prop) throw new Error(`[video] 道具不存在: ${propId}`);
    const placement: PropPlacement = { propId, position };
    shot.props.push(placement);
    emit(this.ctx, 'shot:updated', { shotId, reason: 'prop:place' });
    return placement;
  }
  handTo(actorId: string, propId: string, shotId: string): void {
    const shot: Shot | undefined = this.ctx.project.shots.find((item) => item.id === shotId);
    const placement = shot?.actors.find((item) => item.actorId === actorId);
    if (!placement) throw new Error(`[video] 镜头 ${shotId} 中没有演员 ${actorId}`);
    if (!placement.heldProps.includes(propId)) placement.heldProps.push(propId);
    emit(this.ctx, 'shot:updated', { shotId, reason: 'prop:hand' });
  }
  inventory(): void {
    log(this.ctx, 'info', `道具台：登记 ${this.ctx.project.props.length} 件道具`);
  }
}
