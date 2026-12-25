import { refineShapeSpec, type DdpdmRefineOptions, type DdpdmRefineResult } from '../geometry/ddpdmField';
import type { ShapeSpec } from '../models/shapeSpec';
interface RefineRequest {
  type: 'refine';
  id: number;
  spec: ShapeSpec;
  options?: DdpdmRefineOptions;
}
self.onmessage = (ev: MessageEvent<RefineRequest>) => {
  const { id, spec, options } = ev.data;
  if (ev.data?.type !== 'refine') return;
  try {
    const result: DdpdmRefineResult = refineShapeSpec(spec, options);
    (self as unknown as Worker).postMessage({ type: 'done', id, spec: result.spec, diagnostics: result.diagnostics });
  } catch (err) {
    (self as unknown as Worker).postMessage({ type: 'error', id, message: err instanceof Error ? err.message : String(err) });
  }
};
