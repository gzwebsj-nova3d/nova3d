import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTensorScript, parseTensorOutput } from '../operators/tensorScript';
import type {
  TensorRequest,
  XiaomoCallOptions,
  XiaomoCommandResult,
  XiaomoTensorResult
} from '../operators/types';
const requireModule = createRequire(import.meta.url);
export interface RenderRowsConfig {
  width: number;
  height: number;
  rowStart: number;
  rowCount: number;
  sphere: [number, number, number];
  sphereRadius: number;
  camera: [number, number, number];
  light: [number, number, number];
  ambient: number;
  diffuse: number;
}
export interface RenderRowsResult {
  width: number;
  height: number;
  rowStart: number;
  rowCount: number;
  rows: number[][];
  steps: number;
  hits: number;
  exitCode: number;
}
export interface RasterizeRowsConfig {
  width: number;
  height: number;
  rowStart: number;
  rowCount: number;
  verts: number[];
  triangles: number[];
  mode?: 'fill' | 'wireframe';
}
export interface RasterizeRowsResult {
  width: number;
  height: number;
  rowStart: number;
  rowCount: number;
  rows: number[][];
  tests: number;
  covered: number;
  exitCode: number;
}
interface NativeAddon {
  run(source: string): NativeCommandResult;
  parse(source: string): NativeCommandResult;
  tokens(source: string): NativeCommandResult;
  trace?(source: string): NativeCommandResult;
  renderRows?(config: RenderRowsConfig): RenderRowsResult;
  rasterizeRows?(config: RasterizeRowsConfig): RasterizeRowsResult;
}
interface NativeCommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}
export interface NativeXiaomoClientOptions {
  nativeModule?: string;
  cwd?: string;
}
function candidateAddonPaths(): string[] {
  const result: string[] = [];
  const here = dirname(fileURLToPath(import.meta.url));
  const relative = join('native', 'xiaomo-addon', 'bin', 'xiaomo.node');
  result.push(resolve(here, '..', '..', '..', '..', relative));
  result.push(resolve(here, '..', '..', '..', '..', '..', '..', relative));
  result.push(resolve(process.cwd(), relative));
  return result;
}
function resolveAddonPath(explicit?: string): string {
  if (explicit) return resolve(explicit);
  if (process.env.XIAOMO_NATIVE_MODULE) return resolve(process.env.XIAOMO_NATIVE_MODULE);
  const found = candidateAddonPaths().find((item) => existsSync(item));
  if (found) return found;
  throw new Error(`xiaomo.node 不存在。请先运行: node native/xiaomo-addon/build.mjs`);
}
export class NativeXiaomoClient {
  private readonly addon: NativeAddon;
  readonly modulePath: string;
  constructor(options: NativeXiaomoClientOptions = {}) {
    const modulePath = resolveAddonPath(options.nativeModule);
    if (!existsSync(modulePath)) {
      throw new Error(`xiaomo.node 不存在: ${modulePath}。请先运行: node native/xiaomo-addon/build.mjs`);
    }
    this.modulePath = modulePath;
    this.addon = requireModule(modulePath) as NativeAddon;
    if (
      typeof this.addon.run !== 'function' ||
      typeof this.addon.parse !== 'function' ||
      typeof this.addon.tokens !== 'function'
    ) {
      throw new Error(`xiaomo.node 导出不完整: ${modulePath}`);
    }
  }
  private async invoke(mode: 'run' | 'parse' | 'tokens' | 'trace', source: string, options: XiaomoCallOptions = {}): Promise<XiaomoCommandResult> {
    if (options.signal?.aborted) throw new Error('小默命令已取消');
    if (mode === 'trace' && typeof this.addon.trace !== 'function') {
      throw new Error('当前 xiaomo.node 未编译 trace 入口，请重新运行: node native/xiaomo-addon/build.mjs');
    }
    const started = Date.now();
    const fn = this.addon[mode] as (src: string) => NativeCommandResult;
    const native = fn(source);
    const result: XiaomoCommandResult = {
      command: this.modulePath,
      args: [mode, '<source>'],
      stdout: native.stdout,
      stderr: native.stderr,
      exitCode: native.exitCode,
      signal: null,
      elapsedMs: Date.now() - started
    };
    if (native.exitCode !== 0) {
      const detail = native.stderr.trim() || `退出码 ${String(native.exitCode)}`;
      const error = new Error(`小默命令执行失败: ${detail}`) as Error & { result: XiaomoCommandResult };
      error.name = 'XiaomoError';
      error.result = result;
      throw error;
    }
    return result;
  }
  runMo(source: string, options: XiaomoCallOptions = {}): Promise<XiaomoCommandResult> {
    return this.invoke('run', source, options);
  }
  parse(source: string, options: XiaomoCallOptions = {}): Promise<XiaomoCommandResult> {
    return this.invoke('parse', source, options);
  }
  tokens(source: string, options: XiaomoCallOptions = {}): Promise<XiaomoCommandResult> {
    return this.invoke('tokens', source, options);
  }
  renderRows(config: RenderRowsConfig): RenderRowsResult {
    if (typeof this.addon.renderRows !== 'function') {
      throw new Error('当前 xiaomo.node 未编译 renderRows 入口，请重新运行: node native/xiaomo-addon/build.mjs');
    }
    return this.addon.renderRows(config);
  }
  rasterizeRows(config: RasterizeRowsConfig): RasterizeRowsResult {
    if (typeof this.addon.rasterizeRows !== 'function') {
      throw new Error('当前 xiaomo.node 未编译 rasterizeRows 入口，请重新运行: node native/xiaomo-addon/build.mjs');
    }
    return this.addon.rasterizeRows(config);
  }
  async tensor(request: TensorRequest, options: XiaomoCallOptions = {}): Promise<XiaomoTensorResult> {
    const script = buildTensorScript(request);
    const result = await this.runMo(script.source, options);
    return { ...result, data: parseTensorOutput(result.stdout) };
  }
  traceMo(source: string, options: XiaomoCallOptions = {}): Promise<XiaomoCommandResult> {
    return this.invoke('trace', source, options);
  }
  async tensorWithTrace(request: TensorRequest, options: XiaomoCallOptions = {}): Promise<XiaomoTensorResult & { trace: string[] }> {
    const script = buildTensorScript(request);
    const result = await this.invoke('trace', script.source, options);
    const trace = result.stdout.split(/\r?\n/).filter((line) => /^\d{4}\|/.test(line));
    return { ...result, data: parseTensorOutput(result.stdout), trace };
  }
  async infer(_modelPath: string, _input: string, _options: XiaomoCallOptions = {}): Promise<never> {
    throw new Error('xiaomo.node 未编译 infer 入口；请配置 XIAOMO_CORE_BIN 并回退 XiaomoClient');
  }
}
