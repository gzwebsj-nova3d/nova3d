import type { Light } from '../render/Light';
import { Node } from '../scene/Node';
export class LightNode extends Node {
  light: Light;
  constructor(light: Light, name?: string) {
    super(name ?? light.name);
    this.light = light;
  }
}