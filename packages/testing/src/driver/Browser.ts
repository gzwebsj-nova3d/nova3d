import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { CDPClient } from './CDPClient';
export interface BrowserOptions {
  chromePath?: string;
  port?: number;
  userDataDir?: string;
  headless?: boolean;
  viewport?: { width: number; height: number };
  softwareRendering?: boolean;
  args?: string[];
  timeout?: number;
}
export interface ConsoleEntry {
  type: string;
  text: string;
  timestamp: number;
}
export interface PageError {
  message: string;
  stack?: string;
  timestamp: number;
}
export const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
];
export function findChrome(explicit?: string): string {
  if (explicit) {
    if (!existsSync(explicit)) {
      throw new Error(`[Browser] Chrome 路径不存在: ${explicit}`);
    }
    return explicit;
  }
  for (const p of CHROME_CANDIDATES) {
    if (existsSync(p)) return p;
  }
  throw new Error('[Browser] 未找到 Chrome，请通过 chromePath 指定');
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export class Browser {
  private _options: Required<Omit<BrowserOptions, 'chromePath' | 'userDataDir' | 'args'>> & BrowserOptions;
  private _process: ChildProcess | null = null;
  private _cdp: CDPClient | null = null;
  private _ownsTempProfile = false;
  readonly console: ConsoleEntry[] = [];
  readonly errors: PageError[] = [];
  private _unsubscribers: Array<() => void> = [];
  constructor(options: BrowserOptions = {}) {
    this._options = {
      port: 9222,
      headless: true,
      viewport: { width: 1280, height: 800 },
      softwareRendering: true,
      timeout: 30000,
      ...options
    };
  }
  get cdp(): CDPClient {
    if (!this._cdp) throw new Error('[Browser] 尚未启动，请先调用 launch()');
    return this._cdp;
  }
  get running(): boolean {
    return this._cdp !== null && !this._cdp.closed;
  }
  async launch(): Promise<this> {
    const opts = this._options;
    const chromePath = findChrome(opts.chromePath);
    const port = opts.port;
    let userDataDir = opts.userDataDir;
    if (!userDataDir) {
      userDataDir = join(process.cwd(), `.nova-browser-${port}`);
      this._ownsTempProfile = true;
    }
    mkdirSync(userDataDir, { recursive: true });
    const args: string[] = [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      opts.headless ? '--headless=new' : '',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu-sandbox',
      '--hide-scrollbars',
      `--window-size=${opts.viewport.width},${opts.viewport.height}`,
      ...(opts.softwareRendering ? ['--enable-unsafe-swiftshader'] : []),
      ...(opts.args ?? []),
      'about:blank'
    ].filter(Boolean);
    this._process = spawn(chromePath, args, { stdio: 'ignore' });
    let targets: any[] = [];
    for (let i = 0; i < 60; i++) {
      await sleep(200);
      try {
        const res = await fetch(`http://127.0.0.1:${port}/json/list`);
        targets = await res.json() as any[];
        if (targets.length) break;
      } catch {
      }
    }
    if (!targets.length) {
      this._process.kill();
      throw new Error(`[Browser] Chrome 调试端口 ${port} 未就绪`);
    }
    const page = targets.find((t) => t.type === 'page');
    if (!page) {
      this._process.kill();
      throw new Error('[Browser] 未找到可用的 page target');
    }
    this._cdp = await CDPClient.connect(page.webSocketDebuggerUrl, { timeout: opts.timeout });
    this._bindEventCollectors();
    return this;
  }
  async connect(wsUrl: string): Promise<this> {
    this._cdp = await CDPClient.connect(wsUrl, { timeout: this._options.timeout });
    this._bindEventCollectors();
    return this;
  }
  private _bindEventCollectors(): void {
    const cdp = this.cdp;
    this._unsubscribers.push(
      cdp.on('Runtime.consoleAPICalled', (params) => {
        const text = (params.args ?? [])
          .map((a: any) => a.value ?? a.description ?? JSON.stringify(a.preview ?? ''))
          .join(' ');
        this.console.push({
          type: params.type,
          text,
          timestamp: Date.now()
        });
      })
    );
    this._unsubscribers.push(
      cdp.on('Runtime.exceptionThrown', (params) => {
        this.errors.push({
          message: params.exceptionDetails?.exception?.description
            ?? params.exceptionDetails?.text
            ?? 'unknown exception',
          stack: params.exceptionDetails?.exception?.description,
          timestamp: Date.now()
        });
      })
    );
    this._unsubscribers.push(
      cdp.on('Log.entryAdded', (params) => {
        const entry = params.entry;
        if (entry?.level === 'error') {
          this.errors.push({
            message: `[${entry.source}] ${entry.text}`,
            timestamp: Date.now()
          });
        }
      })
    );
  }
  async enableDomains(): Promise<void> {
    await Promise.all([
      this.cdp.send('Runtime.enable'),
      this.cdp.send('Log.enable'),
      this.cdp.send('Page.enable')
    ]);
  }
  async navigate(url: string): Promise<void> {
    await this.cdp.send('Page.navigate', { url });
  }
  async wait(ms: number): Promise<void> {
    await sleep(ms);
  }
  async evaluate<T = any>(expression: string): Promise<T> {
    const res = await this.cdp.send<{ result: { value: T }; exceptionDetails?: any }>(
      'Runtime.evaluate',
      { expression, returnByValue: true, awaitPromise: true }
    );
    if (res.exceptionDetails) {
      throw new Error(`[Browser] 页面脚本异常: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result.value;
  }
  async screenshot(format: 'png' | 'jpeg' = 'png'): Promise<string> {
    const res = await this.cdp.send<{ data: string }>('Page.captureScreenshot', { format });
    return res.data;
  }
  clearLogs(): void {
    this.console.length = 0;
    this.errors.length = 0;
  }
  async close(): Promise<void> {
    for (const off of this._unsubscribers) off();
    this._unsubscribers.length = 0;
    this._cdp?.close();
    this._cdp = null;
    if (this._process && !this._process.killed) {
      this._process.kill();
    }
    this._process = null;
    if (this._ownsTempProfile && this._options.userDataDir) {
      try {
        rmSync(this._options.userDataDir, { recursive: true, force: true });
      } catch {
      }
    }
    await sleep(100);
  }
}