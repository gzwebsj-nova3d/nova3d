export type TemplateName =
  | 'alpaca' | 'nezha' | 'doll' | 'camera' | 'cabin' | 'snowman' | 'castle' | 'tree'
  | 'robot' | 'car' | 'rocket' | 'spaceship' | 'windmill' | 'street' | 'tank' | 'cooler'
  | 'badge' | 'knife' | 'interior' | 'cat' | 'livingroom' | 'suite';
export interface TemplatePattern {
  name: TemplateName;
  pattern: RegExp;
}
export class TemplateRegistry {
  private readonly _patterns: TemplatePattern[] = [];
  register(name: TemplateName, pattern: RegExp): this {
    this._patterns.push({ name, pattern });
    return this;
  }
  match(prompt: string): TemplateName | null {
    const text = String(prompt ?? '').toLowerCase();
    for (const entry of this._patterns) {
      if (entry.pattern.test(text)) return entry.name;
    }
    return null;
  }
  get names(): readonly TemplateName[] {
    return this._patterns.map((entry) => entry.name);
  }
  get size(): number {
    return this._patterns.length;
  }
}
export const templateRegistry = new TemplateRegistry()
  .register('tank', /坦克|tank|装甲车|战车/)
  .register('cat', /猫|猫咪|小猫|英短|橘猫|\bcat\b|\bkitten\b|feline/)
  .register('suite', /总统套房|套房|酒店|客房|行政套房|presidential suite|hotel suite|\bsuite\b/)
  .register('livingroom', /客厅|起居室|休闲区|沙发|living room|sofa|现代简约|简约风/)
  .register('interior', /室内|客餐厅|客厅|餐厅|厨房|卧室|家居|家装|软装|空间设计|interior|indoor|kitchen|dining|living room/)
  .register('cooler', /散热|型材|格栅|百叶|通风槽|通风口|铝挤|铝合金|heatsink|cooler|aluminum|extrusion/)
  .register('knife', /匕首|战术刀|军刀|折刀|战刀|小刀|刀具|knife|dagger/)
  .register('badge', /徽章|勋章|奖章|徽记|盾徽|宝石|金币|按钮|emblem|badge|medal|gem|jewel/)
  .register('street', /街道|街景|街区|马路|道路|公路|城市|小镇|都市|广场|建筑|大楼|高楼|大厦|street|city|town|road|urban|downtown|block|building/)
  .register('alpaca', /羊驼|alpaca|草泥马/)
  .register('nezha', /哪吒|娜扎|nezha|nazha/)
  .register('doll', /洋娃娃|娃娃|玩偶|doll/)
  .register('camera', /相机|摄像机|照相机|camera/)
  .register('snowman', /雪人|snowman/)
  .register('cabin', /小屋|木屋|房子|房屋|房车|cabin|house|home/)
  .register('castle', /城堡|宫殿|堡垒|castle|palace|fortress/)
  .register('spaceship', /飞船|宇宙飞船|太空船|spaceship|space ship|ufo/)
  .register('rocket', /火箭|rocket/)
  .register('robot', /机器人|robot|android/)
  .register('car', /汽车|小车|赛车|car|vehicle/)
  .register('windmill', /风车|windmill|wind turbine/)
  .register('tree', /树|森林|tree|forest/);
