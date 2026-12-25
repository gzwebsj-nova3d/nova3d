import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unlink, writeFile } from 'node:fs/promises';
import { buildTensorScript, parseTensorOutput } from '../operators/tensorScript';
import type {
  TensorRequest,
  XiaomoCallOptions,
  XiaomoCommandResult,
  XiaomoInferenceResult,
  XiaomoTensorResult
} from '../operators/types';
const DEFAULT_TIMEOUT_MS = 120_000;
const DEFAULT_MAX_BUFFER_BYTES = 16 * 1024 * 1024;
const MAX_INFER_INPUT_BYTES = 2047;
export interface XiaomoClientOptions {
  executable?: string;
  operatorExecutable?: string;
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  maxBufferBytes?: number;
}
interface ResolvedCallOptions {
  cwd?: string;
  env: NodeJS.ProcessEnv;
  timeoutMs: number;
  maxBufferBytes: number;
  signal?: AbortSignal;
}
export class XiaomoError extends Error {
  readonly command: string;
  readonly args: string[];
  readonly exitCode: number | null;
  readonly signal: NodeJS.Signals | null;
  readonly stdout: string;
  readonly stderr: string;
  constructor(message: string, result: XiaomoCommandResult) {
    super(message);
    this.name = 'XiaomoError';
    this.command = result.command;
    this.args = result.args;
    this.exitCode = result.exitCode;
    this.signal = result.signal;
    this.stdout = result.stdout;
    this.stderr = result.stderr;
  }
}
export class XiaomoTimeoutError extends XiaomoError {
  constructor(result: XiaomoCommandResult) {
    super(`小默命令执行超时（${result.elapsedMs}ms）`, result);
    this.name = 'XiaomoTimeoutError';
  }
}
export class XiaomoAbortedError extends XiaomoError {
  constructor(result: XiaomoCommandResult) {
    super('小默命令已取消', result);
    this.name = 'XiaomoAbortedError';
  }
}
export class XiaomoClient {
  private readonly executable: string;
  private readonly operatorExecutable: string;
  private readonly cwd?: string;
  private readonly env: NodeJS.ProcessEnv;
  private readonly timeoutMs: number;
  private readonly maxBufferBytes: number;
  constructor(options: XiaomoClientOptions = {}) {
    this.executable = options.executable ?? process.env.XIAOMO_BIN ?? 'xiaomo';
    this.operatorExecutable = options.operatorExecutable ?? process.env.XIAOMO_CORE_BIN ?? this.executable;
    this.cwd = options.cwd ?? process.env.XIAOMO_CWD;
    this.env = { ...(process.env ?? {}), ...(options.env ?? {}) };
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxBufferBytes = options.maxBufferBytes ?? DEFAULT_MAX_BUFFER_BYTES;
  }
  async runFile(filePath: string, options: XiaomoCallOptions = {}): Promise<XiaomoCommandResult> {
    return this.execute(this.operatorExecutable, ['run', filePath], options);
  }
  async runMo(source: string, options: XiaomoCallOptions = {}): Promise<XiaomoCommandResult> {
    if (typeof source !== 'string' || source.length === 0) throw new Error('Mo 源码不能为空');
    if (Buffer.byteLength(source, 'utf8') > this.maxBufferBytes) throw new Error('Mo 源码超过大小限制');
    const filePath = join(tmpdir(), `nova-xiaomo-${randomUUID()}.mo`);
    try {
      await writeFile(filePath, source, 'utf8');
      return await this.runFile(filePath, options);
    } finally {
      await unlink(filePath).catch(() => undefined);
    }
  }
  async tensor(request: TensorRequest, options: XiaomoCallOptions = {}): Promise<XiaomoTensorResult> {
    const script = buildTensorScript(request);
    const result = await this.runMo(script.source, options);
    return { ...result, data: parseTensorOutput(result.stdout) };
  }
  async infer(modelPath: string, input: string, options: XiaomoCallOptions = {}): Promise<XiaomoInferenceResult> {
    if (typeof input !== 'string') throw new Error('推理输入必须是字符串');
    if (input.includes('\0') || /[\r\n]/.test(input)) throw new Error('推理输入不能包含 NUL 或换行符');
    if (Buffer.byteLength(input, 'utf8') > MAX_INFER_INPUT_BYTES) {
      throw new Error('推理输入超过 2047 字节，小默 KVM 输入队列会截断');
    }
    const result = await this.execute(this.executable, ['infer', modelPath, 'text', input], {
      ...options,
      env: { ...(options.env ?? {}), XM_TIMING: undefined }
    });
    if (result.stderr.includes('[infer] VM 停机于错误')) {
      throw new XiaomoError(`小默推理运行失败: ${result.stderr.trim()}`, result);
    }
    return {
      ...result,
      outputs: result.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    };
  }
  private resolveOptions(options: XiaomoCallOptions): ResolvedCallOptions {
    return {
      cwd: options.cwd ?? this.cwd,
      env: { ...this.env, ...(options.env ?? {}) },
      timeoutMs: options.timeoutMs ?? this.timeoutMs,
      maxBufferBytes: options.maxBufferBytes ?? this.maxBufferBytes,
      signal: options.signal
    };
  }
  private execute(command: string, args: string[], options: XiaomoCallOptions): Promise<XiaomoCommandResult> {
    const resolved = this.resolveOptions(options);
    if (resolved.signal?.aborted) {
      return Promise.reject(new Error('小默命令已取消'));
    }
    return new Promise((resolve, reject) => {
      const started = Date.now();
      let stdout = '';
      let stderr = '';
      let stdoutBytes = 0;
      let stderrBytes = 0;
      let settled = false;
      let timedOut = false;
      let aborted = false;
      let overflowed = false;
      let closeSignal: NodeJS.Signals | null = null;
      let closeCode: number | null = null;
      const child = spawn(command, args, {
        cwd: resolved.cwd,
        env: resolved.env,
        windowsHide: true,
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe']
      });
      const result = (): XiaomoCommandResult => ({
        command,
        args: [...args],
        stdout,
        stderr,
        exitCode: closeCode,
        signal: closeSignal,
        elapsedMs: Date.now() - started
      });
      const cleanup = (): void => {
        clearTimeout(timer);
        resolved.signal?.removeEventListener('abort', onAbort);
      };
      const finish = (error?: Error): void => {
        if (settled) return;
        settled = true;
        cleanup();
        if (error) reject(error);
        else resolve(result());
      };
      const stop = (): void => {
        child.kill();
      };
      const onAbort = (): void => {
        aborted = true;
        stop();
      };
      const timer = setTimeout(() => {
        timedOut = true;
        stop();
      }, resolved.timeoutMs);
      resolved.signal?.addEventListener('abort', onAbort, { once: true });
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (chunk: string) => {
        stdout += chunk;
        stdoutBytes += Buffer.byteLength(chunk, 'utf8');
        if (stdoutBytes > resolved.maxBufferBytes) {
          overflowed = true;
          stop();
        }
      });
      child.stderr.on('data', (chunk: string) => {
        stderr += chunk;
        stderrBytes += Buffer.byteLength(chunk, 'utf8');
        if (stderrBytes > resolved.maxBufferBytes) {
          overflowed = true;
          stop();
        }
      });
      child.on('error', (error) => {
        finish(new XiaomoError(`无法启动小默命令 ${command}: ${error.message}`, result()));
      });
      child.on('close', (code, signal) => {
        closeCode = code;
        closeSignal = signal;
        const commandResult = result();
        if (timedOut) {
          finish(new XiaomoTimeoutError(commandResult));
        } else if (aborted) {
          finish(new XiaomoAbortedError(commandResult));
        } else if (overflowed) {
          finish(new XiaomoError('小默命令输出超过大小限制', commandResult));
        } else if (code !== 0) {
          const detail = stderr.trim() || `退出码 ${String(code)}`;
          finish(new XiaomoError(`小默命令执行失败: ${detail}`, commandResult));
        } else {
          finish();
        }
      });
    });
  }
}
