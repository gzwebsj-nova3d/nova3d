import { Tensor } from '../tensor/Tensor';
import * as O from '../tensor/ops';
import { Module, Conv2D, MaxPool2D, Linear, ReLU, seedRng } from '../nn';
import { IMG_SIZE } from '../data/constants';
import { CODE_DIM } from './shapeSpec';
export interface ImageModelConfig {
  baseChannels?: number;
  hidden?: number;
}
export class ImageTo3DModel extends Module {
  conv1: Conv2D; conv2: Conv2D; conv3: Conv2D;
  r1: ReLU; r2: ReLU; r3: ReLU;
  pool: MaxPool2D;
  fc1: Linear; fc2: Linear;
  r4: ReLU;
  readonly base: number;
  readonly hidden: number;
  constructor(cfg: ImageModelConfig = {}) {
    super();
    seedRng(0x1a9e12);
    this.base = cfg.baseChannels ?? 16;
    this.hidden = cfg.hidden ?? 128;
    this.conv1 = this.add('conv1', new Conv2D(3, this.base, 3, 1, 1)) as Conv2D;
    this.r1 = this.add('r1', new ReLU()) as ReLU;
    this.pool = this.add('pool', new MaxPool2D(2, 2)) as MaxPool2D;
    this.conv2 = this.add('conv2', new Conv2D(this.base, this.base * 2, 3, 1, 1)) as Conv2D;
    this.r2 = this.add('r2', new ReLU()) as ReLU;
    this.conv3 = this.add('conv3', new Conv2D(this.base * 2, this.base * 4, 3, 1, 1)) as Conv2D;
    this.r3 = this.add('r3', new ReLU()) as ReLU;
    const finalSize = Math.floor(IMG_SIZE / 4);
    const flatDim = this.base * 4 * finalSize * finalSize;
    this.fc1 = this.add('fc1', new Linear(flatDim, this.hidden)) as Linear;
    this.r4 = this.add('r4', new ReLU()) as ReLU;
    this.fc2 = this.add('fc2', new Linear(this.hidden, CODE_DIM)) as Linear;
  }
  override forward(x: Tensor): Tensor {
    let h = this.pool.forward(this.r1.forward(this.conv1.forward(x)));
    h = this.pool.forward(this.r2.forward(this.conv2.forward(h)));
    h = this.r3.forward(this.conv3.forward(h));                     
    const b = h.shape[0];
    const flat = O.reshape(h, [b, h.size / b]);
    return this.fc2.forward(this.r4.forward(this.fc1.forward(flat)));
  }
}
