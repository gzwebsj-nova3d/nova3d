export interface ResourceSnapshot {
  cpuPercent?: number | null;
  hostMemoryUsedBytes?: number | null;
  hostMemoryTotalBytes?: number | null;
  gpuMemoryUsedBytes?: number | null;
  gpuMemoryTotalBytes?: number | null;
}
export interface ResourceAllocation {
  cpuThreads: number;
  threadsBatch: number;
  batchSize: number;
  ubatchSize: number;
  gpuLayers: number | 'auto';
  gpuFitTargetMib: number | null;
  cpuCoresTotal: number;
  hostMemoryAvailableBytes: number | null;
  hostMemoryBudgetBytes: number | null;
  gpuMemoryAvailableBytes: number | null;
  gpuMemoryBudgetBytes: number | null;
}
export interface PlannerOptions {
  hostMemoryReserveBytes?: number;
  hostBatchBudgetBytes?: number;
  gpuMemoryReserveMib?: number;
  reservedCpuCores?: number;
  minimumBatchSize?: number;
}
export interface AllocateInput {
  snapshot?: ResourceSnapshot | null;
  logicalCores: number;
  maxBatchSize: number;
  maxThreadsBatch: number;
  maxUbatchSize?: number;
  maxThreads?: number;
  gpuLayers?: number | 'auto';
}
const MIB = 1024 ** 2;
const GIB = 1024 ** 3;
function assertNonNegativeInt(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 0) throw new RangeError(`${name} must be a non-negative integer`);
}
function assertPositiveInt(name: string, value: number): void {
  if (!Number.isInteger(value) || value < 1) throw new RangeError(`${name} must be a positive integer`);
}
function available(used: number | null | undefined, total: number | null | undefined): number | null {
  if (used == null || total == null) return null;
  if (used < 0 || total <= 0 || used > total) throw new RangeError('invalid memory snapshot values');
  return total - used;
}
export class ResourcePlanner {
  readonly hostMemoryReserveBytes: number;
  readonly hostBatchBudgetBytes: number;
  readonly gpuMemoryReserveMib: number;
  readonly reservedCpuCores: number;
  readonly minimumBatchSize: number;
  constructor(options: PlannerOptions = {}) {
    this.hostMemoryReserveBytes = options.hostMemoryReserveBytes ?? 2 * GIB;
    this.hostBatchBudgetBytes = options.hostBatchBudgetBytes ?? 2 * GIB;
    this.gpuMemoryReserveMib = options.gpuMemoryReserveMib ?? 1024;
    this.reservedCpuCores = options.reservedCpuCores ?? 1;
    this.minimumBatchSize = options.minimumBatchSize ?? 16;
    assertNonNegativeInt('hostMemoryReserveBytes', this.hostMemoryReserveBytes);
    assertNonNegativeInt('gpuMemoryReserveMib', this.gpuMemoryReserveMib);
    assertNonNegativeInt('reservedCpuCores', this.reservedCpuCores);
    assertPositiveInt('hostBatchBudgetBytes', this.hostBatchBudgetBytes);
    assertPositiveInt('minimumBatchSize', this.minimumBatchSize);
  }
  private _batchSize(maximum: number, availableBytes: number | null): number {
    if (availableBytes === null) return maximum;
    const budget = Math.max(0, availableBytes - this.hostMemoryReserveBytes);
    const scale = Math.min(1, budget / this.hostBatchBudgetBytes);
    if (scale >= 1) return maximum;
    const scaled = Math.floor(maximum * scale);
    const minimum = Math.min(maximum, this.minimumBatchSize);
    if (scaled < minimum) return minimum;
    const aligned = Math.floor(scaled / this.minimumBatchSize) * this.minimumBatchSize;
    return Math.min(maximum, Math.max(minimum, aligned));
  }
  allocate(input: AllocateInput): ResourceAllocation {
    const snapshot = input.snapshot ?? {};
    assertPositiveInt('logicalCores', input.logicalCores);
    assertPositiveInt('maxBatchSize', input.maxBatchSize);
    assertPositiveInt('maxThreadsBatch', input.maxThreadsBatch);
    if (input.maxUbatchSize !== undefined) assertPositiveInt('maxUbatchSize', input.maxUbatchSize);
    if (input.maxThreads !== undefined) assertPositiveInt('maxThreads', input.maxThreads);
    const gpuLayers = input.gpuLayers ?? 'auto';
    if (gpuLayers !== 'auto' && (!Number.isInteger(gpuLayers) || gpuLayers < 0 || gpuLayers > 99)) {
      throw new RangeError("gpuLayers must be 'auto' or an integer in [0, 99]");
    }
    const cpuPercent = snapshot.cpuPercent;
    if (cpuPercent != null && (!Number.isFinite(cpuPercent) || cpuPercent < 0 || cpuPercent > 100)) {
      throw new RangeError('cpuPercent must be within [0, 100]');
    }
    let freeCores = input.logicalCores;
    if (cpuPercent != null) {
      freeCores = Math.floor((input.logicalCores * (100 - cpuPercent)) / 100);
    }
    const reservedLimit = Math.max(1, input.logicalCores - this.reservedCpuCores);
    const loadLimit = Math.max(1, freeCores - this.reservedCpuCores);
    let cpuThreads = Math.min(reservedLimit, loadLimit);
    if (input.maxThreads !== undefined) cpuThreads = Math.min(cpuThreads, input.maxThreads);
    cpuThreads = Math.max(1, cpuThreads);
    const hostAvailable = available(snapshot.hostMemoryUsedBytes, snapshot.hostMemoryTotalBytes);
    const gpuAvailable = available(snapshot.gpuMemoryUsedBytes, snapshot.gpuMemoryTotalBytes);
    const batchSize = this._batchSize(input.maxBatchSize, hostAvailable);
    const ubatchSize = Math.min(
      batchSize,
      input.maxUbatchSize ?? Math.min(batchSize, 128)
    );
    const gpuReserveBytes = this.gpuMemoryReserveMib * MIB;
    return {
      cpuThreads,
      threadsBatch: Math.min(input.maxThreadsBatch, cpuThreads),
      batchSize,
      ubatchSize,
      gpuLayers,
      gpuFitTargetMib: gpuLayers === 'auto' ? this.gpuMemoryReserveMib : null,
      cpuCoresTotal: input.logicalCores,
      hostMemoryAvailableBytes: hostAvailable,
      hostMemoryBudgetBytes:
        hostAvailable !== null ? Math.max(0, hostAvailable - this.hostMemoryReserveBytes) : null,
      gpuMemoryAvailableBytes: gpuAvailable,
      gpuMemoryBudgetBytes:
        gpuAvailable !== null ? Math.max(0, gpuAvailable - gpuReserveBytes) : null
    };
  }
}
export function toLlamaArgs(allocation: ResourceAllocation): string[] {
  const args: string[] = [
    '-t', String(allocation.cpuThreads),
    '-b', String(allocation.batchSize),
    '-ub', String(allocation.ubatchSize)
  ];
  if (allocation.gpuLayers === 'auto') args.push('--fit', String(allocation.gpuFitTargetMib));
  else args.push('-ngl', String(allocation.gpuLayers));
  return args;
}
