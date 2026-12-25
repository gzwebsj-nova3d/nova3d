import type { Geometry } from '../render/Geometry';
export interface GeometryCache {
  get(key: string): Geometry | undefined;
  set(key: string, geometry: Geometry): void;
}
