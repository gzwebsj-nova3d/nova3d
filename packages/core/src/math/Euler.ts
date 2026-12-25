import { DEG2RAD, RAD2DEG } from './Constants';
import { Quat } from './Quat';
export class Euler {
  x: number;
  y: number;
  z: number;
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(e: Euler): this {
    return this.set(e.x, e.y, e.z);
  }
  clone(): Euler {
    return new Euler(this.x, this.y, this.z);
  }
  toQuat(out: Quat = new Quat()): Quat {
    return out.setFromEuler(this.x * DEG2RAD, this.y * DEG2RAD, this.z * DEG2RAD);
  }
  fromQuat(q: Quat): this {
    const v = q.toEuler();
    return this.set(v.x * RAD2DEG, v.y * RAD2DEG, v.z * RAD2DEG);
  }
}