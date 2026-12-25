#!/usr/bin/env node
import { build } from 'esbuild';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PY_SCRIPT = join(ROOT, 'scripts', 'blender', 'scene_to_blend.py');
const DEFAULT_OUT = join(ROOT, 'output', 'blender');
const ENV_KEYS = ['NOVA_BLENDER', 'BLENDER_BIN', 'BLENDER_PATH'];
export function aliasPlugin() {
  return {
    name: 'nova3d-alias',
    setup(builder) {
      builder.onResolve({ filter: /^@nova3d\/[\w-]+(?:\/(?:data|operators))?$/ }, (args) => {
        const match = /^@nova3d\/([\w-]+)(?:\/(data|operators))?$/.exec(args.path);
        if (!match) return undefined;
        const [, pkg, sub] = match;
        const entry = sub === 'data' ? join('data', 'sceneSchema.ts')
          : sub === 'operators' ? join('operators', 'index.ts')
            : 'index.ts';
        return { path: join(ROOT, 'packages', pkg, 'src', entry) };
      });
    }
  };
}
export function parseArgs(argv) {
  const options = {
    template: '', keyword: '', legacyKeyword: '', scene: '', catalog: false, limit: 1000,
    out: DEFAULT_OUT, render: false, width: 1280, height: 720,
    samples: 64, fps: 24, seconds: 10, blender: '', status: false, dryRun: false,
    enrich: true, view: 'hero', views: ''
  };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith('--')) continue;
    const equal = token.indexOf('=');
    const key = equal > 0 ? token.slice(2, equal) : token.slice(2);
    let value = equal > 0 ? token.slice(equal + 1) : '';
    if (!value && ['template', 'keyword', 'legacy-keyword', 'scene', 'out', 'blender', 'limit',
      'width', 'height', 'samples', 'fps', 'seconds', 'view', 'views'].includes(key)) {
      value = argv[index + 1] ?? '';
      if (value && !value.startsWith('--')) index += 1;
      else value = '';
    }
    switch (key) {
      case 'template': options.template = value; break;
      case 'keyword': options.keyword = value; break;
      case 'legacy-keyword': options.legacyKeyword = value; break;
      case 'scene': options.scene = value; break;
      case 'catalog': options.catalog = true; break;
      case 'limit': options.limit = Number(value) || 1000; break;
      case 'out': options.out = resolve(value); break;
      case 'render': options.render = true; break;
      case 'width': options.width = Number(value) || 1280; break;
      case 'height': options.height = Number(value) || 720; break;
      case 'samples': options.samples = Number(value) || 64; break;
      case 'fps': options.fps = Number(value) || 24; break;
      case 'seconds': options.seconds = Number(value) || 10; break;
      case 'blender': options.blender = value; break;
      case 'status': options.status = true; break;
      case 'dry-run': options.dryRun = true; break;
      case 'enrich': options.enrich = true; break;
      case 'no-enrich': options.enrich = false; break;
      case 'view': options.view = value || 'hero'; break;
      case 'views': options.views = value; break;
      default: break;
    }
  }
  return options;
}
function versionOf(path) {
  const name = basename(dirname(path));
  const match = /(\d+)\.(\d+)/.exec(name);
  if (!match) return [0, 0];
  return [Number(match[1]), Number(match[2])];
}
function candidatesFrom(root) {
  if (!root || !existsSync(root)) return [];
  const found = [];
  const direct = join(root, process.platform === 'win32' ? 'blender.exe' : 'blender');
  if (existsSync(direct)) found.push(direct);
  let entries = [];
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (!/blender/i.test(entry.name)) continue;
    const nested = join(root, entry.name);
    for (const exe of candidatesFrom(nested)) found.push(exe);
  }
  return found;
}
export function findBlender(explicit = '') {
  const candidates = [];
  if (explicit) candidates.push(explicit);
  for (const key of ENV_KEYS) {
    if (process.env[key]) candidates.push(process.env[key]);
  }
  if (process.platform === 'win32') {
    try {
      const output = execFileSync('where', ['blender'], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']
      });
      for (const line of output.split(/\r?\n/)) if (line.trim()) candidates.push(line.trim());
    } catch {                   }
    const roots = [];
    for (let code = 67; code <= 90; code += 1) {
      const drive = String.fromCharCode(code);
      if (!existsSync(`${drive}:/`)) continue;
      roots.push(`${drive}:/Program Files/Blender Foundation`);
      roots.push(`${drive}:/Program Files (x86)/Blender Foundation`);
      roots.push(`${drive}:/Blender Foundation`);
      roots.push(`${drive}:/Blender`);
    }
    for (const root of roots) for (const path of candidatesFrom(root)) candidates.push(path);
  } else {
    candidates.push('/usr/bin/blender', '/usr/local/bin/blender', '/opt/blender/blender');
  }
  const unique = [...new Set(candidates.map((path) => resolve(path)))];
  const valid = unique.filter((path) => {
    try {
      return existsSync(path) && /^blender(\.exe)?$/i.test(basename(path));
    } catch {
      return false;
    }
  });
  if (valid.length === 0) return null;
  valid.sort((left, right) => {
    const a = versionOf(left);
    const b = versionOf(right);
    return b[0] - a[0] || b[1] - a[1] || left.localeCompare(right);
  });
  return valid[0];
}
export function blenderVersion(path) {
  if (!path || !existsSync(path)) return '';
  try {
    const result = spawnSync(path, ['--version'], { encoding: 'utf8', timeout: 20000 });
    return (result.stdout || '').split(/\r?\n/)[0]?.trim() ?? '';
  } catch {
    return '';
  }
}
const FACTORY_SOURCE = `
import { createTemplateCatalog, materializeTemplate, filterTemplates } from './examples/web/src/sceneTemplates.ts';
import { createTemplateScene } from '@nova3d/xiaomo';

export function byTemplate(selector) {
  const catalog = createTemplateCatalog();
  let meta;
  if (/^tpl-\\d+$/.test(selector)) meta = catalog.find((item) => item.id === selector);
  else if (/^\\d+$/.test(selector)) meta = catalog[Number(selector) - 1];
  else meta = catalog.find((item) => item.family === selector || item.name.includes(selector));
  if (!meta) throw new Error('模板未找到: ' + selector);
  return { name: meta.id, scene: materializeTemplate(meta) };
}

export function byKeyword(keyword) {
  // 走 Web 侧重写后的语义化模板工厂，与页面加载的 1000 个模板保持同一质量基准。
  const matches = filterTemplates(createTemplateCatalog(), keyword);
  if (!matches.length) throw new Error('关键词未命中模板: ' + keyword);
  const meta = matches[0];
  return { name: meta.id + '_' + keyword, scene: materializeTemplate(meta) };
}

export function byLegacyKeyword(keyword) {
  // xiaomo 旧模板（suite/interior/cat 等精细室内场景），不在新工厂 18 族里。
  const scene = createTemplateScene(keyword);
  if (!scene) throw new Error('旧模板未命中: ' + keyword);
  return { name: 'legacy_' + keyword, scene };
}

export function byCatalog(limit) {
  const safe = Math.max(1, Math.min(1000, Math.floor(limit)));
  return createTemplateCatalog(safe).map((meta) => ({
    name: meta.id, scene: materializeTemplate(meta)
  }));
}
`;
async function loadFactory(tempDir) {
  const outfile = join(tempDir, 'factory.mjs');
  await build({
    stdin: { contents: FACTORY_SOURCE, resolveDir: ROOT, loader: 'ts' },
    bundle: true, platform: 'node', format: 'esm', outfile,
    plugins: [aliasPlugin()], logLevel: 'silent'
  });
  return import(`file://${outfile.replace(/\\/g, '/')}?t=${Date.now()}`);
}
function safeName(name) {
  return String(name).replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '_').slice(0, 80);
}
function runBlender(blender, specPath, blendPath, pngPath, options, view = options.view) {
  const args = [
    '--background', '--factory-startup',
    '--python', PY_SCRIPT, '--',
    '--spec', specPath,
    '--out', blendPath,
    '--width', String(options.width),
    '--height', String(options.height),
    '--samples', String(options.samples),
    '--fps', String(options.fps),
    '--seconds', String(options.seconds),
    '--enrich', options.enrich ? '1' : '0',
    '--view', view
  ];
  if (pngPath) args.push('--render', pngPath);
  if (options.dryRun) {
    console.log('[dry-run]', blender, args.join(' '));
    return null;
  }
  const result = spawnSync(blender, args, {
    encoding: 'utf8', timeout: 15 * 60 * 1000, maxBuffer: 32 * 1024 * 1024
  });
  const output = `${result.stdout || ''}\n${result.stderr || ''}`;
  if (result.status !== 0) {
    const tail = output.split(/\r?\n/).filter(Boolean).slice(-25).join('\n');
    throw new Error(`Blender 退出码 ${result.status}：\n${tail}`);
  }
  const line = output.split(/\r?\n/).find((row) => row.startsWith('NOVA_EXPORT_SUMMARY='));
  if (!line) {
    throw new Error('Blender 未返回导出摘要：\n' + output.slice(-800));
  }
  return JSON.parse(line.slice('NOVA_EXPORT_SUMMARY='.length));
}
export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  const blender = findBlender(options.blender);
  if (options.status || !blender) {
    console.log('Blender 路径:', blender || '未找到');
    if (blender) console.log('Blender 版本:', blenderVersion(blender));
    console.log('Python 脚本:', PY_SCRIPT);
    if (!blender) {
      console.log('请用 --blender=<path> 或环境变量 NOVA_BLENDER 指定 blender.exe');
      process.exitCode = 1;
    }
    return;
  }
  if (!existsSync(PY_SCRIPT)) {
    throw new Error('Blender Python 脚本不存在: ' + PY_SCRIPT);
  }
  const modes = [options.scene, options.template, options.keyword, options.legacyKeyword,
    options.catalog ? 'catalog' : ''].filter(Boolean).length;
  if (modes === 0) {
    console.log('未指定场景来源。示例：');
    console.log('  npm run blender:export -- --template=tpl-0001 --render');
    console.log('  npm run blender:export -- --keyword=雪人 --render');
    console.log('  npm run blender:export -- --legacy-keyword=总统套房 --render');
    console.log('  npm run blender:export -- --scene=scene.json --render');
    console.log('  npm run blender:export -- --catalog --limit=10 --render');
    return;
  }
  if (modes > 1) throw new Error('--scene / --template / --keyword / --catalog 只能选一个');
  const tempDir = mkdtempSync(join(tmpdir(), 'nova-blender-'));
  const results = [];
  try {
    let entries;
    if (options.scene) {
      const scenePath = resolve(options.scene);
      entries = [{ name: basename(scenePath, '.json'), scene: JSON.parse(readFileSync(scenePath, 'utf8')) }];
    } else {
      const factory = await loadFactory(tempDir);
      if (options.template) entries = [factory.byTemplate(options.template)];
      else if (options.keyword) entries = [factory.byKeyword(options.keyword)];
      else if (options.legacyKeyword) entries = [factory.byLegacyKeyword(options.legacyKeyword)];
      else entries = factory.byCatalog(options.limit);
    }
    mkdirSync(options.out, { recursive: true });
    console.log(`[Blender] ${blenderVersion(blender)}`);
    const views = options.views
      ? options.views.split(',').map((item) => item.trim()).filter(Boolean)
      : [options.view];
    console.log(`[导出] ${entries.length} 个场景 × ${views.length} 机位 -> ${options.out}`);
    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];
      const name = safeName(entry.name);
      const specPath = join(tempDir, `${name}-${index}.json`);
      writeFileSync(specPath, JSON.stringify(entry.scene), 'utf8');
      for (const view of views) {
        const suffix = views.length > 1 ? `_${view}` : '';
        const blendPath = join(options.out, `${name}${suffix}.blend`);
        const pngPath = options.render ? join(options.out, `${name}${suffix}.png`) : '';
        const summary = runBlender(blender, specPath, blendPath, pngPath, options, view);
        results.push({ name, view, blendPath, pngPath, summary });
        if (summary) {
          console.log(`  [${index + 1}/${entries.length}] ${name}@${view}: ${summary.objects} 件, `
            + `动画增强=${summary.enrichedAnimations}, 运镜=${summary.cameraMotion}, `
            + `${summary.frameEnd} 帧, ${summary.engine}`);
        } else {
          console.log(`  [${index + 1}/${entries.length}] ${name}@${view}: dry-run`);
        }
      }
    }
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
  const saved = results.filter((item) => existsSync(item.blendPath)).length;
  const rendered = results.filter((item) => item.pngPath && existsSync(item.pngPath)).length;
  console.log(`[完成] .blend ${saved}/${results.length}，PNG ${rendered}/${results.length}`);
  return results;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error('[Blender 导出失败]', error.message);
    process.exit(1);
  });
}
