import { CameraNode, MathUtils, Quat, Vec3 } from '@nova3d/core';
export type CameraMotionMode = 'static' | 'orbit' | 'dolly' | 'crane' | 'sway';
export interface OrbitControlsOptions {
  target?: Vec3;
  distance?: number;
  azimuth?: number;
  polar?: number;
  minDistance?: number;
  maxDistance?: number;
  minPolar?: number;
  maxPolar?: number;
  rotateSpeed?: number;
  zoomSpeed?: number;
  enableDamping?: boolean;
  dampingFactor?: number;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
}
export class OrbitControls {
  readonly cameraNode: CameraNode;
  readonly target: Vec3;
  distance: number;
  azimuth: number;
  polar: number;
  roll = 0;
  private readonly _rollAxis = new Vec3(0, 0, 1);
  private readonly _rollQuat = new Quat();
  minDistance = 0.5;
  maxDistance = 500;
  minPolar = 0.01;
  maxPolar = Math.PI - 0.01;
  rotateSpeed = 0.005;
  zoomSpeed = 0.1;
  enableDamping = true;
  dampingFactor = 8;
  autoRotate = false;
  autoRotateSpeed = 0.4;
  private _cinematicMode: CameraMotionMode = 'static';
  private _cinematicSpeed = 1;
  private _cinematicTime = 0;
  private _cinematicBase = { azimuth: 0, polar: 0, distance: 0 };
  enabled = true;
  private _targetAzimuth: number;
  private _targetPolar: number;
  private _targetDistance: number;
  private _dragging = false;
  private _lastX = 0;
  private _lastY = 0;
  private _pinchDistance = 0;
  private _lookUp = new Vec3(0, 1, 0);
  constructor(cameraNode: CameraNode, options: OrbitControlsOptions = {}) {
    this.cameraNode = cameraNode;
    this.target = options.target ? options.target.clone() : new Vec3(0, 0, 0);
    this.distance = options.distance ?? 6;
    this.azimuth = options.azimuth ?? Math.PI / 4;
    this.polar = options.polar ?? Math.PI / 3;
    this.minDistance = options.minDistance ?? this.minDistance;
    this.maxDistance = options.maxDistance ?? this.maxDistance;
    this.minPolar = options.minPolar ?? this.minPolar;
    this.maxPolar = options.maxPolar ?? this.maxPolar;
    this.rotateSpeed = options.rotateSpeed ?? this.rotateSpeed;
    this.zoomSpeed = options.zoomSpeed ?? this.zoomSpeed;
    this.enableDamping = options.enableDamping ?? this.enableDamping;
    this.dampingFactor = options.dampingFactor ?? this.dampingFactor;
    this.autoRotate = options.autoRotate ?? false;
    this.autoRotateSpeed = options.autoRotateSpeed ?? this.autoRotateSpeed;
    this._targetAzimuth = this.azimuth;
    this._targetPolar = this.polar;
    this._targetDistance = this.distance;
    this.apply(true);
  }
  onPointerDown(x: number, y: number): void {
    if (!this.enabled) return;
    if (this._cinematicMode !== 'static') this.setCinematic('static');
    this._dragging = true;
    this._lastX = x;
    this._lastY = y;
  }
  onPointerMove(x: number, y: number): void {
    if (!this.enabled || !this._dragging) return;
    const dx = x - this._lastX;
    const dy = y - this._lastY;
    this._lastX = x;
    this._lastY = y;
    this._targetAzimuth -= dx * this.rotateSpeed;
    this._targetPolar = MathUtils.clamp(
      this._targetPolar - dy * this.rotateSpeed,
      this.minPolar,
      this.maxPolar
    );
  }
  onPointerUp(): void {
    this._dragging = false;
  }
  onWheel(delta: number, deltaMode = 0): void {
    if (!this.enabled) return;
    const pixels = deltaMode === 1
      ? delta * 16
      : deltaMode === 2 ? delta * 400 : delta;
    if (!Number.isFinite(pixels) || pixels === 0) return;
    const step = MathUtils.clamp(
      pixels * 0.002 * (this.zoomSpeed / 0.1),
      -0.5,
      0.5
    );
    this._targetDistance = MathUtils.clamp(
      this._targetDistance * Math.exp(step),
      this.minDistance,
      this.maxDistance
    );
  }
  onWheelRotate(delta: number, deltaMode = 0, tilt = false): void {
    if (!this.enabled) return;
    const pixels = deltaMode === 1
      ? delta * 16
      : deltaMode === 2 ? delta * 400 : delta;
    if (!Number.isFinite(pixels) || pixels === 0) return;
    const step = MathUtils.clamp(pixels * this.rotateSpeed * 0.6, -0.5, 0.5);
    if (tilt) {
      this._targetPolar = MathUtils.clamp(this._targetPolar - step, this.minPolar, this.maxPolar);
    } else {
      this._targetAzimuth -= step;
    }
  }
  setDistance(distance: number): this {
    this._targetDistance = MathUtils.clamp(distance, this.minDistance, this.maxDistance);
    return this;
  }
  setOrientation(azimuth: number, polar: number): this {
    this.azimuth = azimuth;
    this.polar = MathUtils.clamp(polar, this.minPolar, this.maxPolar);
    this._targetAzimuth = this.azimuth;
    this._targetPolar = this.polar;
    this.apply(false);
    return this;
  }
  setViewFrame(target: Vec3, azimuth: number, polar: number, distance: number): this {
    this.target.copy(target);
    this.azimuth = azimuth;
    this.polar = MathUtils.clamp(polar, this.minPolar, this.maxPolar);
    this.distance = MathUtils.clamp(distance, this.minDistance, this.maxDistance);
    this._targetAzimuth = this.azimuth;
    this._targetPolar = this.polar;
    this._targetDistance = this.distance;
    this.apply(false);
    return this;
  }
  setRoll(roll: number): this {
    this.roll = MathUtils.clamp(roll, -Math.PI / 2, Math.PI / 2);
    this.apply(false);
    return this;
  }
  setCinematic(mode: CameraMotionMode = 'static', speed = 1): this {
    this._cinematicMode = mode;
    this._cinematicSpeed = MathUtils.clamp(Number.isFinite(speed) ? speed : 1, 0.2, 2);
    this._cinematicTime = 0;
    this._cinematicBase = {
      azimuth: this._targetAzimuth,
      polar: this._targetPolar,
      distance: this._targetDistance
    };
    if (mode !== 'static') this.autoRotate = false;
    return this;
  }
  get cinematicMode(): CameraMotionMode {
    return this._cinematicMode;
  }
  onTouch(touches: Array<{ x: number; y: number }>): void {
    if (!this.enabled) return;
    if (touches.length === 1) {
      const t = touches[0];
      this.onPointerMove(t.x, t.y);
    } else if (touches.length === 2) {
      const dist = Math.hypot(
        touches[0].x - touches[1].x,
        touches[0].y - touches[1].y
      );
      if (this._pinchDistance > 0) {
        const ratio = this._pinchDistance / dist;
        this._targetDistance = MathUtils.clamp(
          this._targetDistance * ratio,
          this.minDistance,
          this.maxDistance
        );
      }
      this._pinchDistance = dist;
    }
  }
  onTouchStart(touches: Array<{ x: number; y: number }>): void {
    if (!this.enabled) return;
    if (touches.length === 1) {
      this._dragging = true;
      this._lastX = touches[0].x;
      this._lastY = touches[0].y;
    } else if (touches.length === 2) {
      this._pinchDistance = Math.hypot(
        touches[0].x - touches[1].x,
        touches[0].y - touches[1].y
      );
    }
  }
  onTouchEnd(): void {
    this._dragging = false;
    this._pinchDistance = 0;
  }
  update(deltaTime: number): void {
    if (this.autoRotate && !this._dragging) {
      this._targetAzimuth -= this.autoRotateSpeed * deltaTime;
    }
    if (this._cinematicMode !== 'static' && !this._dragging) {
      this._cinematicTime += deltaTime * this._cinematicSpeed;
      const t = this._cinematicTime;
      const base = this._cinematicBase;
      switch (this._cinematicMode) {
        case 'orbit':
          this._targetAzimuth = base.azimuth - t * 0.45;
          break;
        case 'dolly':
          this._targetDistance = MathUtils.clamp(
            base.distance * (1 + 0.16 * Math.sin(t * 0.55)),
            this.minDistance,
            this.maxDistance
          );
          break;
        case 'crane':
          this._targetPolar = MathUtils.clamp(
            base.polar + 0.28 * Math.sin(t * 0.5),
            this.minPolar,
            this.maxPolar
          );
          break;
        case 'sway':
          this._targetAzimuth = base.azimuth + 0.22 * Math.sin(t * 0.7);
          break;
      }
    }
    if (this.enableDamping) {
      const t = 1 - Math.exp(-this.dampingFactor * deltaTime);
      this.azimuth += (this._targetAzimuth - this.azimuth) * t;
      this.polar += (this._targetPolar - this.polar) * t;
      this.distance += (this._targetDistance - this.distance) * t;
    } else {
      this.azimuth = this._targetAzimuth;
      this.polar = this._targetPolar;
      this.distance = this._targetDistance;
    }
    this.apply(false);
  }
  apply(immediate: boolean): void {
    if (immediate) {
      this.azimuth = this._targetAzimuth;
      this.polar = this._targetPolar;
      this.distance = this._targetDistance;
    }
    const sinPolar = Math.sin(this.polar);
    const x = this.target.x + this.distance * sinPolar * Math.sin(this.azimuth);
    const y = this.target.y + this.distance * Math.cos(this.polar);
    const z = this.target.z + this.distance * sinPolar * Math.cos(this.azimuth);
    this.cameraNode.transform.position.set(x, y, z);
    if (Math.abs(sinPolar) < 0.001) {
      this._lookUp.set(0, 0, this.polar <= Math.PI / 2 ? -1 : 1);
    } else {
      this._lookUp.set(0, 1, 0);
    }
    this.cameraNode.transform.lookAt(this.target, this._lookUp);
    if (Math.abs(this.roll) > 1e-6) {
      this._rollQuat.setFromAxisAngle(this._rollAxis, this.roll);
      this.cameraNode.transform.rotation.multiply(this._rollQuat);
    }
    this.cameraNode.transform.markDirty();
  }
  setTarget(target: Vec3): this {
    this.target.copy(target);
    return this;
  }
  copyPoseFrom(other: OrbitControls): this {
    this.target.copy(other.target);
    this.distance = other.distance;
    this.azimuth = other.azimuth;
    this.polar = other.polar;
    this.roll = other.roll;
    this._targetDistance = other._targetDistance;
    this._targetAzimuth = other._targetAzimuth;
    this._targetPolar = other._targetPolar;
    this.apply(true);
    return this;
  }
  setView(view: 'top' | 'front' | 'left' | 'right' | 'perspective'): this {
    if (view === 'perspective') {
      this.cameraNode.camera.setPerspective(this.cameraNode.camera.fov, this.cameraNode.camera.near, this.cameraNode.camera.far);
      this._targetPolar = Math.PI / 3.1;
      this._targetAzimuth = Math.PI / 5;
      this.apply(false);
      return this;
    }
    this.cameraNode.camera.setOrthographic(6.5, this.cameraNode.camera.near, this.cameraNode.camera.far);
    if (view === 'top') {
      this._targetPolar = 0.0001;
      this._targetAzimuth = 0;
      this.apply(true);
    } else if (view === 'front') {
      this._targetPolar = Math.PI / 2;
      this._targetAzimuth = 0;
      this.apply(true);
    } else if (view === 'left') {
      this._targetPolar = Math.PI / 2;
      this._targetAzimuth = -Math.PI / 2;
      this.apply(true);
    } else {
      this._targetPolar = Math.PI / 2;
      this._targetAzimuth = Math.PI / 2;
      this.apply(true);
    }
    return this;
  }
}