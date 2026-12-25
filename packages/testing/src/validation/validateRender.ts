import { Browser, type BrowserOptions } from '../driver/Browser';
import { decodePNG, analyzePixels, saveScreenshot, imageToAscii, type PixelStats } from '../analysis/Pixels';
export interface EngineRuntimeState {
  ok: boolean;
  reason?: string;
  fps?: number;
  frameCount?: number;
  drawCalls?: number;
  triangles?: number;
  gpuObjects?: number;
  frameTimeMs?: number;
  backend?: string;
  caps?: {
    glVersion: number;
    maxTextureSize: number;
    maxVertexAttributes: number;
    floatTextures: boolean;
    vertexArrayObjects: boolean;
    instancing: boolean;
    uint32Indices: boolean;
  };
  canvasWidth?: number;
  canvasHeight?: number;
  glError?: number;
  [key: string]: unknown;
}
export interface RenderValidationOptions {
  url: string;
  waitMs?: number;
  screenshotPath?: string;
  printAscii?: boolean;
  minNonBackgroundRatio?: number;
  minCenterLuminance?: number;
  browser?: BrowserOptions;
}
export interface ValidationResult {
  passed: boolean;
  state: EngineRuntimeState;
  pixels: PixelStats;
  errors: string[];
  consoleLines: string[];
  failures: string[];
}
const READ_STATE_EXPR = `(() => {
  // 注意：这段字符串会直接注入浏览器执行，必须是纯 JS，不能含 TypeScript 语法
  const n = window.nova;
  if (!n || !n.engine) return { ok: false, reason: 'window.nova 未定义（引擎启动失败）' };
  const e = n.engine;
  const c = document.getElementById('scene') || document.querySelector('canvas');
  const gl = c && (c.getContext('webgl2') || c.getContext('webgl'));
  return {
    ok: true,
    fps: e.clock.fps,
    frameCount: e.clock.frameCount,
    drawCalls: e.stats.drawCalls,
    triangles: e.stats.triangles,
    gpuObjects: e.stats.gpuObjects,
    frameTimeMs: e.stats.frameTimeMs,
    backend: e.renderer.backendName,
    caps: e.renderer.capabilities,
    running: e.running,
    canvasWidth: c ? c.width : 0,
    canvasHeight: c ? c.height : 0,
    glError: gl ? gl.getError() : -1,
    hudText: document.getElementById('hud')?.textContent
  };
})()`;
export async function validateRender(options: RenderValidationOptions): Promise<ValidationResult> {
  const {
    url,
    waitMs = 4000,
    screenshotPath,
    printAscii = false,
    minNonBackgroundRatio = 0.01,
    minCenterLuminance = 18
  } = options;
  const browser = new Browser(options.browser);
  const failures: string[] = [];
  try {
    await browser.launch();
    await browser.enableDomains();
    await browser.navigate(url);
    await browser.wait(waitMs);
    const state = await browser.evaluate<EngineRuntimeState>(READ_STATE_EXPR);
    const base64 = await browser.screenshot('png');
    if (screenshotPath) {
      saveScreenshot(base64, screenshotPath);
    }
    const image = decodePNG(Buffer.from(base64, 'base64'));
    const pixels = analyzePixels(image);
    if (printAscii) {
      console.log(imageToAscii(image));
    }
    if (!state.ok) {
      failures.push(state.reason ?? '引擎未正常启动');
    }
    if ((state.drawCalls ?? 0) <= 0) {
      failures.push(`无绘制调用 (drawCalls=${state.drawCalls})`);
    }
    if ((state.glError ?? 0) !== 0) {
      failures.push(`WebGL 错误码 ${state.glError}`);
    }
    if (pixels.nonBackgroundRatio < minNonBackgroundRatio) {
      failures.push(
        `画面内容过少：非背景像素 ${(pixels.nonBackgroundRatio * 100).toFixed(2)}% < ${(minNonBackgroundRatio * 100).toFixed(2)}%` +
        '（典型原因：有 drawCall 但几何体未真正绘制）'
      );
    }
    if (pixels.centerLuminance < minCenterLuminance) {
      failures.push(`中心区域过暗：亮度 ${pixels.centerLuminance.toFixed(1)} < ${minCenterLuminance}`);
    }
    if (browser.errors.length > 0) {
      failures.push(`${browser.errors.length} 个运行时错误`);
    }
    return {
      passed: failures.length === 0,
      state,
      pixels,
      errors: browser.errors.map((e) => e.message),
      consoleLines: browser.console.map((c) => `[${c.type}] ${c.text}`),
      failures
    };
  } finally {
    await browser.close();
  }
}
export function printValidationReport(result: ValidationResult): void {
  console.log('\n===== 运行时状态 =====');
  console.log(JSON.stringify(result.state, null, 2));
  console.log('\n===== 像素统计 =====');
  console.log(JSON.stringify(result.pixels, null, 2));
  if (result.consoleLines.length) {
    console.log('\n===== 控制台输出（最后 15 条） =====');
    for (const line of result.consoleLines.slice(-15)) {
      console.log(line.slice(0, 400));
    }
  }
  if (result.errors.length) {
    console.log('\n===== 页面错误 =====');
    for (const e of result.errors) console.log('! ' + e.slice(0, 800));
  }
  if (result.failures.length) {
    console.log('\n===== 验证失败 =====');
    for (const f of result.failures) console.log('✗ ' + f);
  } else {
    console.log('\n✓ 渲染验证通过：无运行时错误，画面有内容');
  }
}
