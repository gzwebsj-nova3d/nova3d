import { AABB, Vec3 } from '../math';
export type AttributeName =
  | 'position'
  | 'normal'
  | 'uv'
  | 'uv1'
  | 'tangent'
  | 'color'
  | 'joints'
  | 'weights'
  | `custom_${string}`;
export interface VertexAttribute {
  size: number;
  offset?: number;
  stride?: number;
  normalized?: boolean;
  data: Float32Array | Uint16Array | Uint32Array | Uint8Array | Int16Array | Int8Array;
}
export interface GeometryData {
  attributes: Partial<Record<AttributeName, VertexAttribute>>;
  indices?: Uint16Array | Uint32Array;
  drawMode?: 'triangles' | 'lines' | 'points';
  instanceCount?: number;
  vertexCount?: number;
}
export class Geometry {
  readonly id: string;
  data: GeometryData;
  version = 0;
  readonly boundingBox = AABB.empty();
  readonly boundingSphereCenter = new Vec3();
  private _boundingRadius = 0;
  private _boundsDirty = true;
  constructor(data: GeometryData) {
    this.id = Math.random().toString(36).slice(2, 10);
    this.data = data;
    this._computeBounds();
  }
  get drawMode(): 'triangles' | 'lines' | 'points' {
    return this.data.drawMode ?? 'triangles';
  }
  get indexCount(): number {
    return this.data.indices ? this.data.indices.length : this.vertexCount;
  }
  get vertexCount(): number {
    if (this.data.vertexCount !== undefined) return this.data.vertexCount;
    const pos = this.data.attributes.position;
    return pos ? pos.data.length / pos.size : 0;
  }
  get boundingRadius(): number {
    if (this._boundsDirty) this._computeBounds();
    return this._boundingRadius;
  }
  markDirty(): void {
    this.version++;
    this._boundsDirty = true;
  }
  private _computeBounds(): void {
    const pos = this.data.attributes.position;
    const box = this.boundingBox;
    box.makeEmpty();
    if (!pos) {
      this._boundingRadius = 0;
      this._boundsDirty = false;
      return;
    }
    const arr = pos.data;
    const stride = pos.stride ? pos.stride / 4 : pos.size;
    const offset = pos.offset ? pos.offset / 4 : 0;
    const count = arr.length;
    const p = new Vec3();
    for (let i = offset; i + 2 < count; i += stride) {
      p.set(arr[i], arr[i + 1], arr[i + 2]);
      box.expandByPoint(p);
    }
    box.getCenter(this.boundingSphereCenter);
    this._boundingRadius = box.getRadius();
    this._boundsDirty = false;
  }
}