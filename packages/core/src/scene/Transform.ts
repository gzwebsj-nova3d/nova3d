import { Mat4, Quat, Vec3 } from '../math';
export class ObservableVec3 extends Vec3 {
  private _onChange: (() => void) | null = null;
  constructor(x = 0, y = 0, z = 0) {
    super(x, y, z);
    return new Proxy(this, {
      set: (target, prop, value) => {
        const key = prop as 'x' | 'y' | 'z';
        const old = (target as any)[key];
        (target as any)[key] = value;
        if (old !== value && (key === 'x' || key === 'y' || key === 'z')) {
          (target as any)._onChange?.();
        }
        return true;
      }
    }) as any;
  }
  bind(onChange: () => void): void {
    this._onChange = onChange;
  }
  notifyChanged(): void {
    this._onChange?.();
  }
}
export class Transform {
  readonly position: Vec3;
  readonly rotation: Quat;
  readonly scale: Vec3;
  readonly localMatrix: Mat4;
  private _dirty = true;
  constructor(
    position: Vec3 = new Vec3(),
    rotation: Quat = new Quat(),
    scale: Vec3 = new Vec3(1, 1, 1)
  ) {
    const pos = position instanceof ObservableVec3
      ? position
      : new ObservableVec3(position.x, position.y, position.z);
    const scl = scale instanceof ObservableVec3
      ? scale
      : new ObservableVec3(scale.x, scale.y, scale.z);
    (pos as ObservableVec3).bind(() => this.markDirty());
    (scl as ObservableVec3).bind(() => this.markDirty());
    this.position = pos;
    this.rotation = rotation;
    this.scale = scl;
    this.localMatrix = new Mat4();
    this._dirty = true;
  }
  get dirty(): boolean {
    return this._dirty;
  }
  clearDirty(): void {
    this._dirty = false;
  }
  setPosition(x: number, y: number, z: number): this {
    this.position.set(x, y, z);
    return this.markDirty();
  }
  setEuler(x: number, y: number, z: number): this {
    this.rotation.setFromEuler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180);
    return this.markDirty();
  }
  getEuler(out: Vec3 = new Vec3()): Vec3 {
    const v = this.rotation.toEuler();
    return out.set(v.x * 180 / Math.PI, v.y * 180 / Math.PI, v.z * 180 / Math.PI);
  }
  setScale(x: number, y: number = x, z: number = x): this {
    this.scale.set(x, y, z);
    return this.markDirty();
  }
  rotateY(rad: number): this {
    const q = new Quat().setFromAxisAngle(new Vec3(0, 1, 0), rad);
    this.rotation.premultiply(q);
    return this.markDirty();
  }
  updateLocalMatrix(): Mat4 {
    if (this._dirty) {
      this.localMatrix.compose(this.position, this.rotation, this.scale);
    }
    return this.localMatrix;
  }
  markDirty(): this {
    this._dirty = true;
    return this;
  }
  lookAt(target: Vec3, up: Vec3 = new Vec3(0, 1, 0)): this {
    const zAxis = new Vec3().subVectors(this.position, target).normalize();
    const xAxis = new Vec3().crossVectors(up, zAxis);
    if (xAxis.lengthSq() < 1e-8) xAxis.set(1, 0, 0).cross(zAxis);
    xAxis.normalize();
    const yAxis = new Vec3().crossVectors(zAxis, xAxis);
    const m = new Mat4().set(
      xAxis.x, yAxis.x, zAxis.x, 0,
      xAxis.y, yAxis.y, zAxis.y, 0,
      xAxis.z, yAxis.z, zAxis.z, 0,
      0, 0, 0, 1
    );
    this.rotation.setFromRotationMatrix(m);
    return this.markDirty();
  }
  clone(): Transform {
    return new Transform(this.position.clone(), this.rotation.clone(), this.scale.clone());
  }
}