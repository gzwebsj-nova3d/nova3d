export type KeywordCategory = 'architecture' | 'vehicle' | 'character' | 'animal' | 'plant' | 'object' | 'scene' | 'generic';
export interface KeywordAnalysis {
  raw: string;
  normalized: string;
  category: KeywordCategory;
  categories: KeywordCategory[];
  sceneCues: string[];
  modelCues: string[];
}
export interface EnrichedPrompt {
  prompt: string;
  analysis: KeywordAnalysis;
  enriched: boolean;
}
interface CategoryRule {
  category: KeywordCategory;
  patterns: RegExp;
  sceneCue: string;
  modelCue: string;
}
const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'architecture',
    patterns: /小屋|木屋|房子|房屋|住宅|别墅|城堡|塔|楼|教堂|庙|宫殿|桥|阁|谷屋|茅屋|cabin|house|home|castle|tower|church|temple|palace|bridge|cottage|hut/i,
    sceneCue: '主体建筑带坡屋顶、烟囱、门窗和台阶，周围配树木、小径或围栏，暖色墙体加深色屋顶',
    modelCue: 'build it as an architecture asset: bevelled walls, a pitched roof with tiles, recessed door/window frames, a chimney, plank or brick material contrast, and small trim details'
  },
  {
    category: 'vehicle',
    patterns: /车|汽车|卡车|赛车|船|帆船|舰|艇|飞机|飞机|火箭|火车|坦克|bus|car|truck|ship|boat|sailboat|plane|aircraft|rocket|train|tank|vehicle/i,
    sceneCue: '主体置于地面居中，带轮组或推进部件，周围配道路或平台，金属漆面与深色玻璃形成对比',
    modelCue: 'build it as a vehicle asset: smooth hull or body panels, proper wheel or engine groups, headlights, grilles, rivets, and glossy paint contrasted with dark glass or rubber'
  },
  {
    category: 'character',
    patterns: /娃娃|人偶|小人|人物|女孩|男孩|骑士|士兵|武士|法师|机器人|机甲|宇航员|robot|doll|girl|boy|knight|soldier|wizard|astronaut|mech|character|figure/i,
    sceneCue: '主体站在场景中央，比例夸张可爱（头大约占身高三分之一），用 capsule 做四肢、icosphere 做头部，配两三个道具烘托身份',
    modelCue: 'build it as a stylized character asset: oversized head, capsule limbs, layered clothing with separate collar/belt/boots parts, and expressive face details'
  },
  {
    category: 'animal',
    patterns: /猫|狗|兔|鼠|羊驼|羊|马|鹿|熊|狐狸|鸟|鹦鹉|鸡|鸭|鱼|恐龙|龙|cat|dog|rabbit|mouse|sheep|alpaca|horse|deer|bear|fox|bird|parrot|duck|fish|dino|dragon|animal/i,
    sceneCue: '主体姿态自然（卧姿或站立），icosphere 拼接圆润身体，配草地、食物或小窝等环境道具，绒毛感用中高 roughness',
    modelCue: 'build it as a stylized animal asset: rounded overlapping forms, visible ears/tail/paws as separate parts, subtle fur-like roughness, and a warm natural palette'
  },
  {
    category: 'plant',
    patterns: /树|松树|花|花坛|草|竹|仙人掌|蘑菇|森林|丛林|tree|pine|flower|grass|bamboo|cactus|mushroom|forest|jungle|plant|garden/i,
    sceneCue: '主体为丛生组合（多株高低错落），icosphere 或 cone 做树冠，配土地、石头和小径，绿意主导并点缀花色',
    modelCue: 'build it as a stylized plant asset: layered foliage clusters, a tapered trunk with bark ridges, scattered ground pebbles, and two-tone green variation'
  },
  {
    category: 'object',
    patterns: /相机|照相机|相机|椅子|桌|灯|剑|盾|钟|表|书|箱|杯|壶|琴|玩具|风筝|热气球|camera|chair|table|desk|lamp|sword|shield|clock|watch|book|chest|cup|kettle|guitar|toy|kite|balloon|prop/i,
    sceneCue: '主体居中放大展示，部件分件清晰（镜头、支架、按钮等），置于展示台或桌面上，重点材质对比',
    modelCue: 'build it as a game-ready prop asset: a recognizable silhouette, bevelled forms, separate functional parts (lenses, handles, straps, buttons), rivets and panels, strong material contrast'
  },
  {
    category: 'scene',
    patterns: /森林|城市|村庄|小镇|街道|大街|街区|马路|道路|沙漠|雪|海|岛|太空|星球|场景|公园|农场|营地|forest|city|village|town|street|road|avenue|desert|snow|sea|island|space|planet|park|farm|camp|scene/i,
    sceneCue: '按环境分区布置（前景大件、中景过渡、背景点缀），色彩随主题氛围统一，雾色与背景协调',
    modelCue: 'keep the asset focused on the most iconic single element of the scene so it stays readable as one model'
  }
];
const GENERIC_SCENE_CUE = '主体分件清晰、比例协调，使用 3-4 种主色调与材质对比，周围加少量陪衬道具';
const GENERIC_MODEL_CUE = 'keep a recognizable silhouette, bevelled forms, separate functional parts, rivets, and clear material contrast';
export function normalizeKeyword(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .normalize('NFKC')
    .replace(/[\s\u3000]+/g, ' ')
    .trim()
    .replace(/^[\s。.,，、;;::!!??…·~～*#|"'""''（）()【】[\]「」『』]+/, '')
    .replace(/[\s。.,，、;;::!!??…·~～*#|"'""''（）()【】[\]「」『』]+$/, '')
    .toLowerCase()
    .slice(0, 200);
}
export function analyzeKeyword(raw: string): KeywordAnalysis {
  const normalized = normalizeKeyword(raw);
  const matched = CATEGORY_RULES.filter((rule) => rule.patterns.test(normalized));
  const categories = matched.map((rule) => rule.category);
  const category: KeywordCategory = categories[0] ?? 'generic';
  const sceneCues = matched.map((rule) => rule.sceneCue);
  const modelCues = matched.map((rule) => rule.modelCue);
  if (sceneCues.length === 0) sceneCues.push(GENERIC_SCENE_CUE);
  if (modelCues.length === 0) modelCues.push(GENERIC_MODEL_CUE);
  return { raw, normalized, category, categories, sceneCues, modelCues };
}
const ENRICH_MAX_CHARS = 24;
function enrichPrompt(raw: string, cueKind: 'sceneCues' | 'modelCues', prefix: string): EnrichedPrompt {
  const analysis = analyzeKeyword(raw);
  const normalized = analysis.normalized;
  if (!normalized) throw new Error('关键字不能为空');
  const enriched = normalized.length <= ENRICH_MAX_CHARS;
  const cues = analysis[cueKind].slice(0, 2);
  const joiner = cueKind === 'sceneCues' ? '；' : '. ';
  const prompt = enriched ? `${normalized}。${prefix}${cues.join(joiner)}` : normalized;
  return { prompt, analysis, enriched };
}
export function enrichScenePrompt(raw: string): EnrichedPrompt {
  return enrichPrompt(raw, 'sceneCues', '构建要点：');
}
export function enrichModelPrompt(raw: string): EnrichedPrompt {
  return enrichPrompt(raw, 'modelCues', 'Asset direction: ');
}
