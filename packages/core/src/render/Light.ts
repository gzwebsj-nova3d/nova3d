import { Color } from '../math';
export type LightType = 'directional' | 'point' | 'ambient';
export class Light {
  readonly id: string;
  name: string;
  type: LightType;
  color: Color;
  intensity: number;
  range: number;
  decay: number;
  castShadow = true;
  constructor(type: LightType = 'directional', color: Color | string = Color.white(), intensity = 1) {
    this.id = Math.random().toString(36).slice(2, 10);
    this.name = `Light_${type}`;
    this.type = type;
    this.color = typeof color === 'string' ? Color.fromString(color) : color.clone();
    this.intensity = intensity;
    this.range = 0;
    this.decay = 1;
  }
  static ambient(color: Color | string = '#ffffff', intensity = 0.25): Light {
    return new Light('ambient', color, intensity);
  }
  static directional(color: Color | string = '#ffffff', intensity = 1): Light {
    return new Light('directional', color, intensity);
  }
  static point(color: Color | string = '#ffffff', intensity = 1, range = 10): Light {
    const l = new Light('point', color, intensity);
    l.range = range;
    return l;
  }
}