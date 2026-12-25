export class Clock {
  private _lastTime = 0;
  deltaTime = 0;
  elapsedTime = 0;
  frameCount = 0;
  timeScale = 1;
  maxDeltaTime = 0.1;
  fps = 0;
  private _fpsAccum = 0;
  private _fpsFrames = 0;
  start(now: number): void {
    this._lastTime = now;
    this.deltaTime = 0;
    this.elapsedTime = 0;
    this.frameCount = 0;
  }
  tick(now: number): number {
    if (this._lastTime === 0) {
      this._lastTime = now;
      return 0;
    }
    let raw = (now - this._lastTime) / 1000;
    this._lastTime = now;
    if (raw < 0) raw = 0;                    
    if (raw > this.maxDeltaTime) raw = this.maxDeltaTime;
    this.deltaTime = raw * this.timeScale;
    this.elapsedTime += this.deltaTime;
    this.frameCount++;
    this._fpsAccum += raw;
    this._fpsFrames++;
    if (this._fpsAccum >= 0.5) {
      this.fps = this._fpsFrames / this._fpsAccum;
      this._fpsAccum = 0;
      this._fpsFrames = 0;
    }
    return this.deltaTime;
  }
  resume(now: number): void {
    this._lastTime = now;
  }
  reset(): void {
    this._lastTime = 0;
    this.deltaTime = 0;
    this.elapsedTime = 0;
    this.frameCount = 0;
  }
}