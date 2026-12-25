import type { Geometry } from '../render/Geometry';
import type { Material } from '../render/Material';
import { Node } from '../scene/Node';
export class Mesh extends Node {
  geometry: Geometry;
  material: Material;
  instanceCount = 1;
  constructor(geometry: Geometry, material: Material, name?: string) {
    super(name ?? 'Mesh');
    this.geometry = geometry;
    this.material = material;
  }
  setGeometry(g: Geometry): this {
    this.geometry = g;
    return this;
  }
  setMaterial(m: Material): this {
    this.material = m;
    return this;
  }
}