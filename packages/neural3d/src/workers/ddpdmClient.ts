import { refineShapeSpec, type DdpdmRefineOptions, type DdpdmRefineResult } from '../geometry/ddpdmField';
import type { ShapeSpec } from '../models/shapeSpec';
type WorkerLike = Worker;
interface DoneMsg { type: 'done'; id: number; spec: ShapeSpec; diagnostics: DdpdmRefineResult['diagnostics'] }
interface ErrMsg { type: 'error'; id: number; message: string }
type WorkerMsg = DoneMsg | ErrMsg;
export class DdpdmWorkerClient {
  private worker: WorkerLike | null = null;
  private nextId = 1;
  private pending = new Map<number, { resolve: (r: DdpdmRefineResult) => void; reject: (e: Error) => void }>();
  constructor(worker: WorkerLike | null) {
    this.worker = worker;
    if (worker) {
      worker.onmessage = (ev: MessageEvent<WorkerMsg>) => {
        const msg = ev.data;
        const entry = this.pending.get(msg.id);
        if (!entry) return;
        this.pending.delete(msg.id);
        if (msg.type === 'done') entry.resolve({ spec: msg.spec, diagnostics: msg.diagnostics });
        else entry.reject(new Error(`DDPDM worker：${msg.message}`));
      };
      worker.onerror = (ev) => {
        const err = new Error(`DDPDM worker 异常：${ev.message ?? 'unknown'}`);
        for (const [, p] of this.pending) p.reject(err);
        this.pending.clear();
      };
    }
  }
  get isWorker(): boolean {
    return this.worker !== null;
  }
  refine(spec: ShapeSpec, options?: DdpdmRefineOptions): Promise<DdpdmRefineResult> {
    if (!this.worker) {
      try {
        return Promise.resolve(refineShapeSpec(spec, options));
      } catch (err) {
        return Promise.reject(err instanceof Error ? err : new Error(String(err)));
      }
    }
    const id = this.nextId++;
    return new Promise<DdpdmRefineResult>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker!.postMessage({ type: 'refine', id, spec, options });
    });
  }
  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
    this.pending.clear();
  }
}
function supportsWorker(): boolean {
  return typeof Worker !== 'undefined';
}
export async function createDdpdmWorker(workerUrl?: URL | string, module?: boolean): Promise<DdpdmWorkerClient> {
  if (!supportsWorker()) return new DdpdmWorkerClient(null);
  try {
    const url = workerUrl ?? new URL('./ddpdmWorker.ts', import.meta.url);
    const isModule = module ?? (typeof url === 'string' ? !url.endsWith('.js') : url.pathname.endsWith('.ts'));
    const worker = new Worker(url, { type: isModule ? 'module' : 'classic' });
    await Promise.resolve();
    return new DdpdmWorkerClient(worker);
  } catch {
    return new DdpdmWorkerClient(null);
  }
}
