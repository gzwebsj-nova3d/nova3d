import { describe, it, expect } from 'vitest';
import { ResourcePlanner, toLlamaArgs } from '../src/operators/ResourcePlanner';
describe('ResourcePlanner', () => {
  it('空闲机器用满线程与 batch', () => {
    const planner = new ResourcePlanner();
    const plan = planner.allocate({
      snapshot: { cpuPercent: 0 },
      logicalCores: 8,
      maxBatchSize: 512,
      maxThreadsBatch: 128
    });
    expect(plan.cpuThreads).toBe(7);             
    expect(plan.batchSize).toBe(512);
    expect(plan.ubatchSize).toBe(128);
    expect(plan.gpuLayers).toBe('auto');
  });
  it('CPU 高负载时降线程', () => {
    const planner = new ResourcePlanner();
    const plan = planner.allocate({
      snapshot: { cpuPercent: 90 },
      logicalCores: 10,
      maxBatchSize: 512,
      maxThreadsBatch: 128
    });
    expect(plan.cpuThreads).toBeLessThan(3);
  });
  it('内存吃紧时缩小 batch', () => {
    const planner = new ResourcePlanner({
      hostMemoryReserveBytes: 1024,
      hostBatchBudgetBytes: 1024 * 1024,
      minimumBatchSize: 16
    });
    const plan = planner.allocate({
      snapshot: {
        cpuPercent: 0,
        hostMemoryUsedBytes: 900 * 1024,
        hostMemoryTotalBytes: 1024 * 1024
      },
      logicalCores: 4,
      maxBatchSize: 512,
      maxThreadsBatch: 128
    });
    expect(plan.batchSize).toBeLessThan(512);
    expect(plan.batchSize).toBeGreaterThanOrEqual(16);
  });
  it('未知内存不做激进缩放', () => {
    const planner = new ResourcePlanner();
    const plan = planner.allocate({
      logicalCores: 4,
      maxBatchSize: 256,
      maxThreadsBatch: 128
    });
    expect(plan.batchSize).toBe(256);
    expect(plan.hostMemoryAvailableBytes).toBeNull();
  });
  it('显式 GPU 层数禁用 auto fit', () => {
    const planner = new ResourcePlanner();
    const plan = planner.allocate({
      logicalCores: 4,
      maxBatchSize: 256,
      maxThreadsBatch: 128,
      gpuLayers: 20
    });
    expect(plan.gpuLayers).toBe(20);
    expect(plan.gpuFitTargetMib).toBeNull();
  });
  it('拒绝非法参数', () => {
    const planner = new ResourcePlanner();
    expect(() => planner.allocate({ logicalCores: 0, maxBatchSize: 1, maxThreadsBatch: 1 })).toThrow();
    expect(() => planner.allocate({ logicalCores: 4, maxBatchSize: 1, maxThreadsBatch: 1, gpuLayers: 100 })).toThrow();
    expect(() => planner.allocate({ logicalCores: 4, maxBatchSize: 1, maxThreadsBatch: 1, snapshot: { cpuPercent: 101 } })).toThrow();
    expect(() => new ResourcePlanner({ minimumBatchSize: 0 })).toThrow();
  });
  it('生成 llama 参数', () => {
    const planner = new ResourcePlanner();
    const auto = planner.allocate({ logicalCores: 4, maxBatchSize: 256, maxThreadsBatch: 128 });
    const args = toLlamaArgs(auto);
    expect(args).toContain('--fit');
    expect(args).toContain('-t');
    expect(args).toContain('-b');
    const manual = planner.allocate({ logicalCores: 4, maxBatchSize: 256, maxThreadsBatch: 128, gpuLayers: 30 });
    expect(toLlamaArgs(manual)).toContain('-ngl');
  });
});
