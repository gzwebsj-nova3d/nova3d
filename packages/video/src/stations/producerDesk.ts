import type { BudgetLine, CrewMember, ScheduleItem } from '../model/types';
import { framesToSec, stableHash } from '../operators/time';
import { emit, log, type StationContext } from './context';
export interface RateCard {
  actorPerDay?: number;
  crewPerDay?: number;
  locationPerDay?: number;
  propPerItem?: number;
  renderPerMinute?: number;
  postPerShot?: number;
}
const DEFAULT_RATES: Required<RateCard> = {
  actorPerDay: 1200,
  crewPerDay: 900,
  locationPerDay: 1500,
  propPerItem: 120,
  renderPerMinute: 36,
  postPerShot: 180
};
function clockFromHour(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.round((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
export class ProducerDesk {
  constructor(private readonly ctx: StationContext) {}
  buildPlan(rateCard: RateCard = {}, shootHours = 8): void {
    const rates = { ...DEFAULT_RATES, ...rateCard };
    const project = this.ctx.project;
    const sceneCount = Math.max(1, project.scenes.length);
    const shootDays = Math.max(1, Math.ceil(project.shots.length / 6));
    const renderMinutes = Math.max(1, Math.ceil(framesToSec(project.timeline.duration, project.fps) / 60));
    const crew: CrewMember[] = [
      { id: 'crew-director', role: '导演', name: project.production.director, rate: rates.crewPerDay * 1.4, days: shootDays },
      { id: 'crew-producer', role: '制片', name: project.production.producer, rate: rates.crewPerDay * 1.2, days: shootDays },
      { id: 'crew-dp', role: '摄影', name: '待定', rate: rates.crewPerDay, days: shootDays },
      { id: 'crew-light', role: '灯光', name: '待定', rate: rates.crewPerDay * 0.8, days: shootDays },
      { id: 'crew-editor', role: '剪辑', name: '待定', rate: rates.crewPerDay * 0.9, days: Math.max(1, Math.ceil(shootDays / 2)) }
    ];
    project.production.crew = crew;
    const schedule: ScheduleItem[] = project.scenes.map((scene, index) => {
      const day = Math.min(shootDays, Math.floor(index / Math.max(1, Math.ceil(sceneCount / shootDays))) + 1);
      const startHour = 8 + (index % 3) * shootHours / 3;
      return {
        id: `schedule-${index + 1}`,
        day,
        sceneId: scene.id,
        callTime: clockFromHour(startHour),
        wrapTime: clockFromHour(startHour + shootHours / 3),
        location: scene.location,
        note: scene.timeOfDay
      };
    });
    project.production.schedule = schedule;
    const budget: BudgetLine[] = [
      { id: 'budget-cast', category: 'cast', label: `演员 ${project.actors.length} 人 × ${shootDays} 天`, amount: project.actors.length * rates.actorPerDay * shootDays, note: '按主要角色日薪估算' },
      { id: 'budget-crew', category: 'crew', label: `剧组 ${crew.length} 人`, amount: crew.reduce((sum, member) => sum + member.rate * member.days, 0), note: '含导演/制片/摄影/灯光/剪辑' },
      { id: 'budget-location', category: 'location', label: `场地 ${sceneCount} 处`, amount: sceneCount * rates.locationPerDay, note: '按单日场地费估算' },
      { id: 'budget-props', category: 'props', label: `道具 ${project.props.length} 件`, amount: project.props.length * rates.propPerItem, note: '含租赁与耗材' },
      { id: 'budget-render', category: 'render', label: `渲染 ${renderMinutes} 分钟`, amount: renderMinutes * rates.renderPerMinute, note: '按软件渲染机时估算' },
      { id: 'budget-post', category: 'post', label: `后期 ${project.shots.length} 镜`, amount: project.shots.length * rates.postPerShot, note: '含调色与合成' }
    ];
    project.production.budget = budget;
    project.production.contingency = 0.1;
    const total = this.total();
    emit(this.ctx, 'producer:plan', { budget: total, days: shootDays });
    log(this.ctx, 'info', `制片台：${shootDays} 个拍摄日 / 预算 ¥${Math.round(total)}（含 10% 预备金）`);
  }
  total(): number {
    const subtotal = this.ctx.project.production.budget.reduce((sum, line) => sum + line.amount, 0);
    return subtotal * (1 + (this.ctx.project.production.contingency || 0));
  }
  report(): string {
    const plan = this.ctx.project.production;
    return [
      `片名：${plan.title}`,
      `导演：${plan.director} / 制片：${plan.producer}`,
      `拍摄日：${plan.schedule.length ? Math.max(...plan.schedule.map((item) => item.day)) : 0} 天`,
      `预算：¥${Math.round(this.total())}`,
      ...plan.budget.map((line) => `  - ${line.label}：¥${Math.round(line.amount)}`)
    ].join('\n');
  }
  stableSeed(): number {
    return stableHash(this.ctx.project.id + this.ctx.project.title) % 100000;
  }
}
