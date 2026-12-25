import { Texture } from './Texture';
export class GLRenderTarget {
  readonly color: Texture;
  readonly fbo: WebGLFramebuffer;
  width = 0;
  height = 0;
  private readonly _gl: WebGLRenderingContext;
  private readonly _depthBuffer: WebGLRenderbuffer | null;
  private readonly _depthSize = { width: 0, height: 0 };
  private _disposed = false;
  constructor(gl: WebGLRenderingContext, texture: Texture, withDepth: boolean) {
    this._gl = gl;
    this.fbo = gl.createFramebuffer()!;
    this.color = texture;
    this.width = texture.width;
    this.height = texture.height;
    this._depthBuffer = withDepth ? gl.createRenderbuffer() : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture.handle, 0);
    if (withDepth && this._depthBuffer) {
      this._resizeDepth(this.width, this.height);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  private _resizeDepth(width: number, height: number): void {
    const gl = this._gl;
    const rb = this._depthBuffer;
    if (!rb) return;
    if (this._depthSize.width !== width || this._depthSize.height !== height) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      this._depthSize.width = width;
      this._depthSize.height = height;
    }
  }
  resize(width: number, height: number): void {
    if (this._disposed) return;
    this.color.fromEmpty(width, height);
    if (this._depthBuffer) {
      const gl = this._gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      this._resizeDepth(width, height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    this.width = width;
    this.height = height;
  }
  dispose(): void {
    if (this._disposed) return;
    this._disposed = true;
    const gl = this._gl;
    gl.deleteFramebuffer(this.fbo);
    if (this._depthBuffer) gl.deleteRenderbuffer(this._depthBuffer);
    this.color.dispose();
  }
}
