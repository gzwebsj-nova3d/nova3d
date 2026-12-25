export class Rect {
  x: number;
  y: number;
  width: number;
  height: number;
  constructor(x = 0, y = 0, width = 0, height = 0) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }
  set(x: number, y: number, width: number, height: number): this {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    return this;
  }
  copy(r: Rect): this {
    return this.set(r.x, r.y, r.width, r.height);
  }
  clone(): Rect {
    return new Rect(this.x, this.y, this.width, this.height);
  }
  get left(): number {
    return this.x;
  }
  get top(): number {
    return this.y;
  }
  get right(): number {
    return this.x + this.width;
  }
  get bottom(): number {
    return this.y + this.height;
  }
  get centerX(): number {
    return this.x + this.width * 0.5;
  }
  get centerY(): number {
    return this.y + this.height * 0.5;
  }
  get aspect(): number {
    return this.height === 0 ? 1 : this.width / this.height;
  }
  contains(px: number, py: number): boolean {
    return px >= this.x && px < this.right && py >= this.y && py < this.bottom;
  }
  equals(r: Rect): boolean {
    return this.x === r.x && this.y === r.y && this.width === r.width && this.height === r.height;
  }
}