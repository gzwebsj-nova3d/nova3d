import { writeOutputToModuleUrl } from './lib/temp-import.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(root, 'training', 'data');
const bundled = await build({
  stdin: {
    contents: `
      export { createTemplateScene } from './packages/xiaomo/src/business/sceneTemplates';
      export { parseGeneratedScene, QWEN_SCENE_SYSTEM_PROMPT } from './packages/xiaomo/src/data/sceneSchema';
    `,
    resolveDir: root,
    loader: 'ts'
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'node20'
});
const source = bundled.outputFiles[0].text;
const { createTemplateScene, parseGeneratedScene, QWEN_SCENE_SYSTEM_PROMPT } = await import(
  writeOutputToModuleUrl(source, 'scene-training-data')
);
const groups = [
  {
    category: 'alpaca',
    split: 'validation',
    prompts: ['可爱的小羊驼', '一只站立的羊驼', '长耳朵羊驼', '奶油色小羊驼', '萌萌的草泥马']
  },
  {
    category: 'doll',
    split: 'train',
    prompts: ['可爱的洋娃娃', '粉色裙子娃娃', '棕色卷发玩偶', '站立的布娃娃', '微笑的小女孩娃娃']
  },
  {
    category: 'camera',
    split: 'validation',
    prompts: ['复古胶片相机', '银色胶片相机', '黑色镜头相机', '老式照相机', '带快门按钮的相机']
  },
  {
    category: 'cabin',
    split: 'train',
    prompts: ['森林小屋', '木制小屋', '有烟囱的房子', '森林里的木屋', '温暖灯光的小屋']
  },
  {
    category: 'snowman',
    split: 'train',
    prompts: ['可爱的雪人', '戴帽子的雪人', '胡萝卜鼻子雪人', '围红围巾的雪人', '微笑的雪人']
  },
  {
    category: 'castle',
    split: 'train',
    prompts: ['童话城堡', '有四座塔楼的城堡', '蓝色旗帜的城堡', '石头宫殿', '中世纪堡垒']
  },
  {
    category: 'tree',
    split: 'train',
    prompts: ['一棵苹果树', '绿色大树', '红色果实的树', '三层树冠的树', '森林里的树']
  },
  {
    category: 'robot',
    split: 'train',
    prompts: ['可爱的机器人', '蓝色金属机器人', '发光眼睛的机器人', '黄色胸口机器人', '站立的小机器人']
  },
  {
    category: 'car',
    split: 'train',
    prompts: ['红色小汽车', '蓝色挡风玻璃汽车', '四个轮子的小车', '复古小汽车', '黄色车灯的汽车']
  },
  {
    category: 'rocket',
    split: 'train',
    prompts: ['白色火箭', '红色尖头火箭', '蓝色舷窗火箭', '正在升空的火箭', '带尾焰的火箭']
  },
  {
    category: 'spaceship',
    split: 'train',
    prompts: ['银灰色宇宙飞船', '蓝色座舱飞船', '双引擎太空船', '悬浮的 UFO', '带蓝色尾焰的飞船']
  },
  {
    category: 'windmill',
    split: 'train',
    prompts: ['紫色屋顶的风车', '四叶风车', '带发光窗户的风车', '田野里的风车', '高塔风车']
  }
];
const rows = { train: [], validation: [] };
for (const group of groups) {
  for (const prompt of group.prompts) {
    const scene = createTemplateScene(prompt, { title: group.category });
    if (!scene) throw new Error(`模板未匹配：${prompt}`);
    parseGeneratedScene(JSON.stringify(scene));
    rows[group.split].push({
      category: group.category,
      system: QWEN_SCENE_SYSTEM_PROMPT,
      instruction: prompt,
      output: JSON.stringify(scene)
    });
  }
}
await mkdir(outputDir, { recursive: true });
for (const split of ['train', 'validation']) {
  const file = path.join(outputDir, `nova3d-scene-${split}.jsonl`);
  await writeFile(file, `${rows[split].map((row) => JSON.stringify(row)).join('\n')}\n`, 'utf8');
}
console.log(JSON.stringify({
  train: rows.train.length,
  validation: rows.validation.length,
  trainCategories: [...new Set(rows.train.map((row) => row.category))],
  validationCategories: [...new Set(rows.validation.map((row) => row.category))],
  outputDir
}, null, 2));
