import { MathUtils } from './Constants';
export class Color {
  r: number;
  g: number;
  b: number;
  a: number;
  constructor(r = 1, g = 1, b = 1, a = 1) {
    this.r = r;
    this.g = g;
    this.b = b;
    this.a = a;
  }
  static white(): Color {
    return new Color(1, 1, 1, 1);
  }
  static black(): Color {
    return new Color(0, 0, 0, 1);
  }
  static fromString(str: string): Color {
    const s = str.trim();
    if (s.startsWith('#')) {
      let hex = s.slice(1);
      if (hex.length === 3) {
        hex = hex.split('').map((c) => c + c).join('');
      }
      if (hex.length === 6) hex += 'ff';
      const v = parseInt(hex, 16);
      return new Color(
        ((v >> 24) & 0xff) / 255,
        ((v >> 16) & 0xff) / 255,
        ((v >> 8) & 0xff) / 255,
        (v & 0xff) / 255
      );
    }
    const m = s.match(/rgba?\(([^)]+)\)/i);
    if (m) {
      const parts = m[1].split(',').map((p) => parseFloat(p));
      return new Color(
        (parts[0] ?? 255) / 255,
        (parts[1] ?? 255) / 255,
        (parts[2] ?? 255) / 255,
        parts[3] ?? 1
      );
    }
    return Color.white();
  }
  set(r: number, g: number, b: number, a = this.a): this {
    this.r = r;
    this.g = g;
    this.b = b;
    this.a = a;
    return this;
  }
  copy(c: Color): this {
    this.r = c.r;
    this.g = c.g;
    this.b = c.b;
    this.a = c.a;
    return this;
  }
  clone(): Color {
    return new Color(this.r, this.g, this.b, this.a);
  }
  getHex(): number {
    const to = (v: number) => Math.round(MathUtils.clamp(v, 0, 1) * 255);
    return (to(this.r) << 16) | (to(this.g) << 8) | to(this.b);
  }
  setHex(hex: number): this {
    this.r = ((hex >> 16) & 0xff) / 255;
    this.g = ((hex >> 8) & 0xff) / 255;
    this.b = (hex & 0xff) / 255;
    return this;
  }
  lerp(c: Color, t: number): this {
    this.r += (c.r - this.r) * t;
    this.g += (c.g - this.g) * t;
    this.b += (c.b - this.b) * t;
    this.a += (c.a - this.a) * t;
    return this;
  }
  toCss(): string {
    const to = (v: number) => Math.round(MathUtils.clamp(v, 0, 1) * 255);
    return `rgba(${to(this.r)},${to(this.g)},${to(this.b)},${this.a})`;
  }
  toArray(out: number[] | Float32Array = [], offset = 0): number[] | Float32Array {
    out[offset] = this.r;
    out[offset + 1] = this.g;
    out[offset + 2] = this.b;
    out[offset + 3] = this.a;
    return out;
  }
}