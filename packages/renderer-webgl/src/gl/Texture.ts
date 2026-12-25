import { MathUtils } from '@nova3d/core';
import type { GLContext } from './GLContext';
export type TextureFilter = 'nearest' | 'linear' | 'mipmap';
export type TextureWrap = 'repeat' | 'clamp' | 'mirror';
export interface TextureOptions {
  filter?: TextureFilter;
  wrap?: TextureWrap;
  flipY?: boolean;
  srgb?: boolean;
  generateMipmaps?: boolean;
  width?: number;
  height?: number;
}
export class Texture {
  readonly id: string;
  private readonly _gl: GLContext;
  private readonly _isWebGL2: boolean;
  readonly handle: WebGLTexture | null;
  width = 0;
  height = 0;
  private _disposed = false;
  constructor(gl: GLContext, isWebGL2: boolean) {
    this._gl = gl;
    this._isWebGL2 = isWebGL2;
    this.id = Math.random().toString(36).slice(2, 10);
    this.handle = gl.createTexture();
  }
  get disposed(): boolean {
    return this._disposed;
  }
  fromImage(
    source: any,
    options: TextureOptions = {}
  ): this {
    const gl = this._gl;
    const {
      filter = 'mipmap',
      wrap = 'repeat',
      flipY = true,
      generateMipmaps = filter === 'mipmap'
    } = options;
    gl.bindTexture(gl.TEXTURE_2D, this.handle);
    try {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY ? 1 : 0);
    } catch {
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    this.width = source.width ?? 0;
    this.height = source.height ?? 0;
    const isPOT = MathUtils.isPowerOfTwo(this.width) && MathUtils.isPowerOfTwo(this.height);
    const safeWrap = !this._isWebGL2 && !isPOT ? 'clamp' : wrap;
    const safeMipmap = generateMipmaps && (this._isWebGL2 || isPOT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, this._wrapToGL(safeWrap));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, this._wrapToGL(safeWrap));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (safeMipmap) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        filter === 'nearest' ? gl.NEAREST_MIPMAP_NEAREST : gl.LINEAR_MIPMAP_LINEAR
      );
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter === 'nearest' ? gl.NEAREST : gl.LINEAR);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    return this;
  }
  fromData(
    data: Uint8Array | Uint8ClampedArray,
    width: number,
    height: number,
    options: TextureOptions = {}
  ): this {
    const gl = this._gl;
    const { filter = 'linear', wrap = 'clamp', flipY = false } = options;
    gl.bindTexture(gl.TEXTURE_2D, this.handle);
    try {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY ? 1 : 0);
    } catch {            }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    this.width = width;
    this.height = height;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, this._wrapToGL(wrap));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, this._wrapToGL(wrap));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === 'nearest' ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter === 'nearest' ? gl.NEAREST : gl.LINEAR);
    if (filter === 'mipmap') {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    return this;
  }
  fromEmpty(width = 1, height = 1): this {
    const gl = this._gl;
    gl.bindTexture(gl.TEXTURE_2D, this.handle);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.width = width;
    this.height = height;
    return this;
  }
  bind(unit = 0): void {
    const gl = this._gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, this.handle);
  }
  private _wrapToGL(wrap: TextureWrap): number {
    const gl = this._gl;
    switch (wrap) {
      case 'clamp': return gl.CLAMP_TO_EDGE;
      case 'mirror': return gl.MIRRORED_REPEAT;
      default: return gl.REPEAT;
    }
  }
  dispose(): void {
    if (this._disposed) return;
    this._gl.deleteTexture(this.handle);
    this._disposed = true;
  }
}
export class DefaultTextures {
  private static _white: Texture | null = null;
  private static _flatNormal: Texture | null = null;
  static white(gl: GLContext, isWebGL2: boolean): Texture {
    if (!DefaultTextures._white || DefaultTextures._white.disposed) {
      DefaultTextures._white = new Texture(gl, isWebGL2).fromData(
        new Uint8Array([255, 255, 255, 255]),
        1, 1
      );
    }
    return DefaultTextures._white;
  }
  static flatNormal(gl: GLContext, isWebGL2: boolean): Texture {
    if (!DefaultTextures._flatNormal || DefaultTextures._flatNormal.disposed) {
      DefaultTextures._flatNormal = new Texture(gl, isWebGL2).fromData(
        new Uint8Array([128, 128, 255, 255]),
        1, 1
      );
    }
    return DefaultTextures._flatNormal;
  }
  static dispose(): void {
    DefaultTextures._white?.dispose();
    DefaultTextures._white = null;
    DefaultTextures._flatNormal?.dispose();
    DefaultTextures._flatNormal = null;
  }
}