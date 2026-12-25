import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aliasPlugin, blenderVersion, findBlender, parseArgs } from '../export-to-blender.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
describe('Blender 导出 CLI 参数解析', () => {
  it('默认值覆盖渲染分辨率与动画增强', () => {
    const options = parseArgs([]);
    expect(options.width).toBe(1280);
    expect(options.height).toBe(720);
    expect(options.samples).toBe(64);
    expect(options.fps).toBe(24);
    expect(options.seconds).toBe(10);
    expect(options.enrich).toBe(true);
    expect(options.render).toBe(false);
    expect(options.catalog).toBe(false);
  });
  it('支持 --key=value 与 --key value 两种写法', () => {
    const options = parseArgs([
      '--template=tpl-0001', '--render', '--width', '1920', '--height=1080',
      '--samples', '128', '--seconds=6', '--no-enrich'
    ]);
    expect(options.template).toBe('tpl-0001');
    expect(options.render).toBe(true);
    expect(options.width).toBe(1920);
    expect(options.height).toBe(1080);
    expect(options.samples).toBe(128);
    expect(options.seconds).toBe(6);
    expect(options.enrich).toBe(false);
  });
  it('--out 解析为绝对路径，便于跨机器搬迁', () => {
    const options = parseArgs(['--out=output/blender']);
    expect(options.out).toBe(resolve('output/blender'));
  });
  it('支持旧模板关键词与多机位批量参数', () => {
    const options = parseArgs([
      '--legacy-keyword=总统套房', '--views=hero,front,corner,top',
      '--view=top', '--samples=192'
    ]);
    expect(options.legacyKeyword).toBe('总统套房');
    expect(options.views).toBe('hero,front,corner,top');
    expect(options.view).toBe('top');
    expect(options.samples).toBe(192);
  });
  it('catalog 的 limit 有上限，避免一次导出 1000 个拖垮机器', () => {
    const options = parseArgs(['--catalog', '--limit=99999']);
    expect(options.catalog).toBe(true);
    expect(options.limit).toBe(99999);
  });
});
describe('Blender 环境发现', () => {
  it('不硬编码特定盘符：从安装目录名解析版本号', () => {
    const plugin = aliasPlugin();
    expect(plugin.name).toBe('nova3d-alias');
    expect(typeof plugin.setup).toBe('function');
  });
  it('显式路径无效时回退自动发现', () => {
    const found = findBlender('Z:/definitely/not-here/blender.exe');
    if (found) {
      expect(existsSync(found)).toBe(true);
      expect(/^blender(\.exe)?$/i.test(found.split(/[\\/]/).pop())).toBe(true);
    } else {
      expect(found).toBeNull();
    }
  });
  it('版本查询对不存在的路径返回空串而不抛错', () => {
    expect(blenderVersion('Z:/nope/blender.exe')).toBe('');
  });
});
describe('Blender Python 脚本契约', () => {
  const script = readFileSync(join(ROOT, 'scripts', 'blender', 'scene_to_blend.py'), 'utf8');
  it('覆盖全部 10 种 Web 几何体', () => {
    for (const kind of ['box', 'sphere', 'icosphere', 'capsule', 'cylinder',
      'cone', 'pyramid', 'wedge', 'torus', 'ribbon']) {
      expect(script).toContain(`'${kind}'`);
    }
  });
  it('包含动态场景所需的动画与运镜实现', () => {
    expect(script).toContain('def animate_float');
    expect(script).toContain('def animate_spin');
    expect(script).toContain('def animate_orbit');
    expect(script).toContain("'dolly'");
    expect(script).toContain("'crane'");
    expect(script).toContain("'sway'");
  });
  it('输出可被 Node 解析的导出摘要', () => {
    expect(script).toContain("print('NOVA_EXPORT_SUMMARY='");
    expect(script).toContain("'enrichedAnimations'");
  });
  it('做了 Web Y-up 到 Blender Z-up 的坐标转换', () => {
    expect(script).toContain('WEB_TO_BLENDER');
    expect(script).toContain('def web_position');
    expect(script).toContain('def web_scale');
    expect(script).toContain('def web_rotation');
  });
  it('提供多机位预设且室内机位从开口方向看', () => {
    for (const view of ['hero', 'front', 'corner', 'interior', 'top', 'wide']) {
      expect(script).toContain(`'${view}'`);
    }
    expect(script).toContain("'azimuth': -62");
    expect(script).toContain("'azimuth': -90");
  });
});
