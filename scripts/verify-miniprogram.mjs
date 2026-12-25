import { copyFileSync, existsSync, unlinkSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { buildSync } from 'esbuild';
const ROOT = process.cwd();
const bundle = join(ROOT, 'examples', 'miniprogram', 'miniprogram', 'engine', 'index.js');
const probe = join(ROOT, 'output', '.mp-probe.cjs');
if (!existsSync(bundle)) {
  console.error('[verify-miniprogram] 缺少产物，请先运行 npm run build:examples');
  process.exit(1);
}
copyFileSync(bundle, probe);
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const check = (name, cond, info = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`);
  cond ? pass++ : fail++;
};
try {
  const nova = require(probe);
  const apis = ['start', 'switchScene', 'getScene', 'setAutoRotate', 'resize', 'stop', 'destroy', 'getEngine', 'getStats'];
  for (const key of apis) check(`导出 ${key}()`, typeof nova[key] === 'function');
  check('SCENES 为 3 个场景', Array.isArray(nova.SCENES) && nova.SCENES.length === 3,
    nova.SCENES?.map(s => s.key).join(','));
  const keys = nova.SCENES?.map(s => s.key).join(',');
  check('场景含 planet/sculpture/matrix', keys === 'planet,sculpture,matrix', keys);
  check('每场景含 name/desc', nova.SCENES?.every(s => s.name && s.desc));
  check('getStats() 未启动返回 null', nova.getStats() === null);
  check('getScene() 默认 planet', nova.getScene() === 'planet', nova.getScene());
  check('getEngine() 未启动返回 null', nova.getEngine() === null);
  let safe = true;
  try { nova.switchScene('matrix'); nova.setAutoRotate(false); nova.resize(); nova.stop(); }
  catch (e) { safe = false; console.log('  异常:', e.message); }
  check('未启动时场景/旋转/尺寸/暂停调用安全', safe);
  const src = readFileSync(bundle, 'utf8');
  check('产物含引擎装配痕迹', /createEngine|installXiaomoVmm|OrbitControls/.test(src));
  check('产物含 xray 黑球材质', /xray/.test(src));
  check('产物含三场景构建函数', /buildPlanet/.test(src) && /buildSculpture/.test(src) && /buildMatrix/.test(src));
  check('产物含 icosphere/sphere/box 几何', /icosphere/.test(src) && /sphere/.test(src) && /box/.test(src));
  check('产物显式 force weapp', /force:\s*["']weapp["']/.test(src));
  check('产物含小程序页面栈判定', /typeof\s+\w+\.Page\s*!==\s*["']undefined["']/.test(src));
  check('产物关闭 WebGL2 偏好', /preferWebGL2:\s*false/.test(src));
  const rendererSrc = join(ROOT, 'packages', 'renderer-webgl', 'src', 'index.ts');
  if (existsSync(rendererSrc)) {
    const rendererProbe = join(ROOT, 'output', '.renderer-probe.cjs');
    buildSync({ entryPoints: [rendererSrc], bundle: true, platform: 'node', format: 'cjs', outfile: rendererProbe, logLevel: 'silent' });
    try {
      const { createWebGLRenderer } = require(rendererProbe);
      const calls = [];
      const gl1Stub = { getExtension() { return null; }, getParameter() { return ''; } };
      const canvas = {
        getContext(type) {
          calls.push(type);
          if (type === 'webgl2') throw new Error('Invalid context type [webgl2]');
          if (type === 'webgl') return gl1Stub;
          return null;
        }
      };
      const factory = createWebGLRenderer();
      const renderer = factory({});
      try { renderer.init({ canvas, antialias: false, alpha: false }); } catch (_) {                   }
      check('webgl2 抛错被捕获并降级调用 webgl', calls.includes('webgl2') && calls.includes('webgl'), calls.join(','));
      unlinkSync(rendererProbe);
    } catch (e) {
      const leaked = /Invalid context type/.test(e.message || '');
      check('webgl2 抛错未冒泡到调用方', !leaked, e.message);
      if (existsSync(rendererProbe)) unlinkSync(rendererProbe);
    }
  }
  const platformSrc = join(ROOT, 'packages', 'platform', 'src', 'factory', 'createPlatform.ts');
  if (existsSync(platformSrc)) {
    const platformProbe = join(ROOT, 'output', '.platform-probe.cjs');
    buildSync({ entryPoints: [platformSrc], bundle: true, platform: 'node', format: 'cjs', outfile: platformProbe, logLevel: 'silent' });
    try {
      const { detectPlatformKind } = require(platformProbe);
      const originals = {};
      const setG = (k, v) => { originals[k] = globalThis[k]; if (v === undefined) delete globalThis[k]; else globalThis[k] = v; };
      const restore = () => { for (const k of Object.keys(originals)) { if (originals[k] === undefined) delete globalThis[k]; else globalThis[k] = originals[k]; } };
      setG('wx', { createCanvas() {}, getSystemInfoSync() { return {}; } });
      setG('Page', function () {});
      delete globalThis.document;
      check('小程序(createCanvas+Page) 判定为 weapp', detectPlatformKind() === 'weapp', detectPlatformKind());
      restore();
      setG('wx', { createCanvas() {}, getSystemInfoSync() { return {}; } });
      delete globalThis.Page; delete globalThis.App; delete globalThis.document;
      check('小游戏(createCanvas 无 Page) 判定为 minigame', detectPlatformKind() === 'minigame', detectPlatformKind());
      restore();
      setG('wx', undefined); setG('Page', undefined); setG('App', undefined);
      setG('document', { createElement() {} });
      check('浏览器判定为 web', detectPlatformKind() === 'web', detectPlatformKind());
      restore();
      unlinkSync(platformProbe);
      const engineSrc = join(ROOT, 'packages', 'engine', 'src', 'control', 'xiaomoVmm.ts');
      if (existsSync(engineSrc)) {
        const vmmProbe = join(ROOT, 'output', '.vmm-probe.cjs');
        buildSync({ entryPoints: [engineSrc], bundle: true, platform: 'node', format: 'cjs', outfile: vmmProbe, logLevel: 'silent' });
        try {
          const savedET = globalThis.EventTarget;
          delete globalThis.EventTarget;                       
          const vmm = require(vmmProbe);
          const driver = vmm.installXiaomoVmm();
          check('无 EventTarget 时 installXiaomoVmm 成功', driver && driver.id === 'xiaomo-vmm', driver?.id);
          check('无 EventTarget 时守卫通过', vmm.isXiaomoVmmInstalled() === true);
          vmm.shutdownXiaomoVmm();
          check('shutdown 后守卫失效', vmm.isXiaomoVmmInstalled() === false);
          if (savedET !== undefined) globalThis.EventTarget = savedET;
          unlinkSync(vmmProbe);
        } catch (e) {
          check('非 DOM VMM 回归执行', false, e.message);
          if (existsSync(join(ROOT, 'output', '.vmm-probe.cjs'))) unlinkSync(join(ROOT, 'output', '.vmm-probe.cjs'));
        }
      }
    } catch (e) {
      check('平台探测回归执行', false, e.message);
      if (existsSync(join(ROOT, 'output', '.platform-probe.cjs'))) unlinkSync(join(ROOT, 'output', '.platform-probe.cjs'));
    }
  }
  const wxmlPath = join(ROOT, 'examples', 'miniprogram', 'miniprogram', 'pages', 'index', 'index.wxml');
  if (existsSync(wxmlPath)) {
    const wxml = readFileSync(wxmlPath, 'utf8');
    check('UI 层用 cover-view 覆盖原生 canvas', /<cover-view/.test(wxml) && /<cover-text/.test(wxml));
    check('无裸 view 覆盖层(brand/dock/hud)', !/<view\s+class="(brand|dock|hud|scene-info)"/.test(wxml));
    const bareText = [...wxml.matchAll(/<cover-text(?![^>]*\bclass=)[^>]*>/g)].map(m => m[0]);
    check('所有 cover-text 都带 class(避免文字隐形)', bareText.length === 0, bareText.join(' | '));
    const wxssPath = join(ROOT, 'examples', 'miniprogram', 'miniprogram', 'pages', 'index', 'index.wxss');
    if (existsSync(wxssPath)) {
      const wxss = readFileSync(wxssPath, 'utf8');
      const textClasses = ['brand-word', 'scene-name', 'scene-desc', 'tab-mark', 'tab-label', 'tool-label', 'hint-label', 'hud-line', 'kicker-label'];
      const missing = textClasses.filter(c => {
        const re = new RegExp('\\.' + c + '\\s*\\{[^}]*color:', 'm');
        const hasDirect = re.test(wxss);
        return !hasDirect && !new RegExp('\\.' + c + '-active\\s*\\{[^}]*color:', 'm').test(wxss);
      });
      check('所有文本 class 自带 color', missing.length === 0, missing.join(','));
    }
  }
  try {
    const saved = { wx: globalThis.wx, Page: globalThis.Page, App: globalThis.App, EventTarget: globalThis.EventTarget, document: globalThis.document };
    let queriedId = null;
    const fakeCanvasNode = {
      width: 0, height: 0,
      addEventListener() {}, removeEventListener() {},
      requestAnimationFrame() { return 1; }, cancelAnimationFrame() {},
      getContext() { return null; }                                          
    };
    globalThis.wx = {
      createCanvas() { return fakeCanvasNode; },
      getSystemInfoSync() { return { windowWidth: 375, windowHeight: 667, pixelRatio: 2 }; },
      createSelectorQuery() {
        return {
          select(id) { queriedId = id; return this; },
          fields() { return this; },
          exec(cb) { cb([{ node: fakeCanvasNode, width: 375, height: 667 }]); }
        };
      },
      onHide() {}, onShow() {}
    };
    globalThis.Page = function () {};
    delete globalThis.App;
    delete globalThis.EventTarget;            
    delete globalThis.document;
    try { await nova.start({ canvasId: 'stageCanvas', scene: 'planet' }); } catch (_) {                     }
    check('start() 查询 #stageCanvas 而非 #gameCanvas', queriedId === '#stageCanvas', String(queriedId));
    try { nova.destroy(); } catch (_) {}
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
  } catch (e) {
    check('端到端 canvasId 回归执行', false, e.message);
  }
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
} finally {
  if (existsSync(probe)) unlinkSync(probe);
}
