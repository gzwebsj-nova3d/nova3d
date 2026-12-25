import type { Camera } from '../render/Camera';
import { Node } from '../scene/Node';
export class CameraNode extends Node {
  camera: Camera;
  isMain = false;
  constructor(camera: Camera, name?: string) {
    super(name ?? camera.name);
    this.camera = camera;
  }
}