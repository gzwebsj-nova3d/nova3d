import { Color } from '../math';
export type AlphaMode = 'opaque' | 'mask' | 'blend';
export type SideMode = 'front' | 'back' | 'double';
export type MaterialType = 'standard' | 'unlit' | 'wireframe' | 'skybox' | 'overlay' | 'xray' | 'normal' | 'algorithm' | 'roughcast' | 'pointcloud';
export interface MaterialOptions {
  name?: string;
  type?: MaterialType;
  baseColor?: Color | string;
  metallic?: number;
  roughness?: number;
  emissive?: Color | string;
  emissiveIntensity?: number;
  opacity?: number;
  alphaMode?: AlphaMode;
  alphaCutoff?: number;
  side?: SideMode;
  lit?: boolean;
  receiveShadow?: boolean;
  castShadow?: boolean;
  depthTest?: boolean;
  depthWrite?: boolean;
  pointSize?: number;
  reflection?: number;
  baseColorTexture?: unknown;
  normalTexture?: unknown;
  metallicRoughnessTexture?: unknown;
  emissiveTexture?: unknown;
  baseColorTextureTransform?: number[];
}
export class Material {
  readonly id: string;
  name: string;
  type: MaterialType;
  baseColor: Color;
  metallic: number;
  roughness: number;
  emissive: Color;
  emissiveIntensity: number;
  opacity: number;
  alphaMode: AlphaMode;
  alphaCutoff: number;
  side: SideMode;
  lit: boolean;
  receiveShadow: boolean;
  castShadow: boolean;
  depthTest: boolean;
  depthWrite: boolean;
  pointSize: number;
  reflection: number;
  baseColorTexture?: unknown;
  normalTexture?: unknown;
  metallicRoughnessTexture?: unknown;
  emissiveTexture?: unknown;
  baseColorTextureTransform?: number[];
  uniforms: Record<string, number | boolean | number[] | Float32Array> = {};
  version = 0;
  constructor(opts: MaterialOptions = {}) {
    this.id = Math.random().toString(36).slice(2, 10);
    this.name = opts.name ?? 'Material';
    this.type = opts.type ?? 'standard';
    this.baseColor = typeof opts.baseColor === 'string'
      ? Color.fromString(opts.baseColor)
      : (opts.baseColor ?? Color.white()).clone();
    this.metallic = opts.metallic ?? 0.0;
    this.roughness = opts.roughness ?? 0.8;
    this.emissive = typeof opts.emissive === 'string'
      ? Color.fromString(opts.emissive)
      : (opts.emissive ?? Color.black()).clone();
    this.emissiveIntensity = opts.emissiveIntensity ?? 1;
    this.opacity = opts.opacity ?? 1;
    this.alphaMode = opts.alphaMode ?? 'opaque';
    this.alphaCutoff = opts.alphaCutoff ?? 0.5;
    this.side = opts.side ?? 'front';
    this.lit = opts.lit ?? this.type !== 'unlit';
    this.receiveShadow = opts.receiveShadow ?? true;
    this.castShadow = opts.castShadow ?? true;
    this.depthTest = opts.depthTest ?? true;
    this.depthWrite = opts.depthWrite ?? this.alphaMode === 'opaque';
    this.pointSize = opts.pointSize ?? 8;
    this.reflection = opts.reflection ?? 0;
    this.baseColorTexture = opts.baseColorTexture;
    this.normalTexture = opts.normalTexture;
    this.metallicRoughnessTexture = opts.metallicRoughnessTexture;
    this.emissiveTexture = opts.emissiveTexture;
    this.baseColorTextureTransform = opts.baseColorTextureTransform;
  }
  get transparent(): boolean {
    return this.alphaMode === 'blend' || this.opacity < 1;
  }
  setBaseColor(c: Color | string): this {
    if (typeof c === 'string') this.baseColor = Color.fromString(c);
    else this.baseColor.copy(c);
    this.version++;
    return this;
  }
  setOpacity(v: number): this {
    this.opacity = v;
    if (v < 1 && this.alphaMode === 'opaque') this.alphaMode = 'blend';
    this.depthWrite = v >= 1 && this.alphaMode === 'opaque';
    this.version++;
    return this;
  }
  markDirty(): void {
    this.version++;
  }
  clone(): Material {
    return new Material({
      name: this.name,
      type: this.type,
      baseColor: this.baseColor,
      metallic: this.metallic,
      roughness: this.roughness,
      emissive: this.emissive,
      emissiveIntensity: this.emissiveIntensity,
      opacity: this.opacity,
      alphaMode: this.alphaMode,
      alphaCutoff: this.alphaCutoff,
      side: this.side,
      lit: this.lit,
      receiveShadow: this.receiveShadow,
      castShadow: this.castShadow,
      depthTest: this.depthTest,
      depthWrite: this.depthWrite,
      pointSize: this.pointSize,
      baseColorTexture: this.baseColorTexture,
      normalTexture: this.normalTexture,
      metallicRoughnessTexture: this.metallicRoughnessTexture,
      emissiveTexture: this.emissiveTexture,
      baseColorTextureTransform: this.baseColorTextureTransform?.slice()
    });
  }
}