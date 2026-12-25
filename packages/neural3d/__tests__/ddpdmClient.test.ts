import { describe, it, expect } from 'vitest';
import { DdpdmWorkerClient } from '../src/workers/ddpdmClient';
import { refineShapeSpec } from '../src/geometry/ddpdmField';
import type { ShapeSpec } from '../src/models/shapeSpec';
const spec: ShapeSpec = {
  parts: [
    { type: 'box', position: [0, 0, 0], scale: [0.5, 0.5, 0.5], color: [0.9, 0.2, 0.1], presence: 1 },
    { type: 'box', position: [0.1, 0.2, 0], scale: [0.2, 0.2, 0.2], color: [0.1, 0.2, 0.9], presence: 1 },
  ],
};
describe('DdpdmWorkerClient', () => {
  it('无 Worker 环境回退为主线程同步 refine，结果与直接调用一致', async () => {
    const client = new DdpdmWorkerClient(null);
    expect(client.isWorker).toBe(false);
    const viaClient = await client.refine(spec, { enabled: true, steps: 4 });
    const direct = refineShapeSpec(spec, { enabled: true, steps: 4 });
    expect(viaClient.spec.parts.length).toBe(direct.spec.parts.length);
    expect(viaClient.diagnostics.steps).toBe(direct.diagnostics.steps);
    client.dispose();
  });
  it('refine 抛错时 Promise reject', async () => {
    const client = new DdpdmWorkerClient(null);
    await expect(client.refine({ parts: null } as unknown as ShapeSpec, { enabled: true })).rejects.toThrow();
  });
  it('dispose 后仍可调用（回退路径无副作用）', async () => {
    const client = new DdpdmWorkerClient(null);
    client.dispose();
    const r = await client.refine(spec, { enabled: false });
    expect(r.diagnostics.steps).toBe(0);
  });
});
