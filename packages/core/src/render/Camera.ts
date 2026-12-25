import { Mat4, Quat, Vec3 } from '../math';
export type ProjectionType = 'perspective' | 'orthographic';
export class Camera {
  readonly id: string;
  name: string;
  projection: ProjectionType = 'perspective';
  fov = 45;
  near = 0.1;
  far = 1000;
  orthoHeight = 10;
  aspect = 1;
  viewport = { x: 0, y: 0, width: 1, height: 1 };
  readonly projectionMatrix: Mat4 = new Mat4();
  readonly viewMatrix: Mat4 = new Mat4();
  readonly viewProjectionMatrix: Mat4 = new Mat4();
  readonly frustumPlanes: Float32Array = new Float32Array(24);
  private _projDirty = true;
  private _lastAspect = -1;
  constructor(name = 'Camera') {
    this.id = Math.random().toString(36).slice(2, 10);
    this.name = name;
  }
  setPerspective(fov: number, near: number, far: number): this {
    this.projection = 'perspective';
    this.fov = fov;
    this.near = near;
    this.far = far;
    this._projDirty = true;
    return this;
  }
  setOrthographic(height: number, near: number, far: number): this {
    this.projection = 'orthographic';
    this.orthoHeight = height;
    this.near = near;
    this.far = far;
    this._projDirty = true;
    return this;
  }
  setAspect(aspect: number): this {
    if (aspect !== this._lastAspect) {
      this._lastAspect = aspect;
      this.aspect = aspect;
      this._projDirty = true;
    }
    return this;
  }
  updateProjectionMatrix(): Mat4 {
    if (!this._projDirty) return this.projectionMatrix;
    if (this.projection === 'perspective') {
      this.projectionMatrix.makePerspective(
        (this.fov * Math.PI) / 180,
        this.aspect,
        this.near,
        this.far
      );
    } else {
      const h = this.orthoHeight * 0.5;
      const w = h * this.aspect;
      this.projectionMatrix.makeOrthographic(-w, w, h, -h, this.near, this.far);
    }
    this._projDirty = false;
    return this.projectionMatrix;
  }
  updateFromWorldMatrix(worldMatrix: Mat4): void {
    this.viewMatrix.copy(worldMatrix).invert();
    this.updateProjectionMatrix();
    this.viewProjectionMatrix.multiplyMatrices(this.projectionMatrix, this.viewMatrix);
    this._extractFrustumPlanes();
  }
  getWorldPosition(out: Vec3 = new Vec3()): Vec3 {
    const inv = this.viewMatrix.clone().invert().elements;
    return out.set(inv[12], inv[13], inv[14]);
  }
  private _extractFrustumPlanes(): void {
    const m = this.viewProjectionMatrix.elements;
    const p = this.frustumPlanes;
    const r0x = m[0], r0y = m[4], r0z = m[8], r0w = m[12];
    const r1x = m[1], r1y = m[5], r1z = m[9], r1w = m[13];
    const r2x = m[2], r2y = m[6], r2z = m[10], r2w = m[14];
    const r3x = m[3], r3y = m[7], r3z = m[11], r3w = m[15];
    const set = (i: number, a: number, b: number, c: number, d: number) => {
      const len = Math.hypot(a, b, c) || 1;
      p[i * 4] = a / len;
      p[i * 4 + 1] = b / len;
      p[i * 4 + 2] = c / len;
      p[i * 4 + 3] = d / len;
    };
    set(0, r3x + r0x, r3y + r0y, r3z + r0z, r3w + r0w);        
    set(1, r3x - r0x, r3y - r0y, r3z - r0z, r3w - r0w);         
    set(2, r3x + r1x, r3y + r1y, r3z + r1z, r3w + r1w);          
    set(3, r3x - r1x, r3y - r1y, r3z - r1z, r3w - r1w);       
    set(4, r3x + r2x, r3y + r2y, r3z + r2z, r3w + r2w);        
    set(5, r3x - r2x, r3y - r2y, r3z - r2z, r3w - r2w);       
  }
  isSphereVisible(center: Vec3, radius: number): boolean {
    const p = this.frustumPlanes;
    for (let i = 0; i < 6; i++) {
      const a = p[i * 4], b = p[i * 4 + 1], c = p[i * 4 + 2], d = p[i * 4 + 3];
      if (a * center.x + b * center.y + c * center.z + d < -radius) {
        return false;
      }
    }
    return true;
  }
  screenPointToRay(
    screenX: number,
    screenY: number,
    viewportWidth: number,
    viewportHeight: number,
    outOrigin: Vec3,
    outDirection: Vec3
  ): void {
    const ndcX = (screenX / viewportWidth) * 2 - 1;
    const ndcY = -((screenY / viewportHeight) * 2 - 1);
    const invVP = this.viewProjectionMatrix.clone().invert();
    const near = new Vec3(ndcX, ndcY, -1).applyMat4(invVP);
    const far = new Vec3(ndcX, ndcY, 1).applyMat4(invVP);
    outOrigin.copy(near);
    outDirection.subVectors(far, near).normalize();
  }
  clone(): Camera {
    const c = new Camera(this.name);
    c.projection = this.projection;
    c.fov = this.fov;
    c.near = this.near;
    c.far = this.far;
    c.orthoHeight = this.orthoHeight;
    c.aspect = this.aspect;
    c._projDirty = true;
    return c;
  }
}
export function cameraLookAt(
  cameraNode: { transform: { position: Vec3; rotation: Quat } },
  target: Vec3
): void {
  const dir = new Vec3().subVectors(target, cameraNode.transform.position).normalize();
  const q = new Quat().setFromUnitVectors(new Vec3(0, 0, -1), dir);
  cameraNode.transform.rotation.copy(q);
}