import type { Geometry, AttributeName } from '@nova3d/core';
import { typedArrayToGLType, type GLContext } from './GLContext';
import { ATTRIBUTE_SLOTS } from './ShaderProgram';
export { ATTRIBUTE_SLOTS };
interface AttributeBinding {
  name: AttributeName;
  buffer: WebGLBuffer;
  size: number;
  glType: number;
  normalized: boolean;
  stride: number;
  offset: number;
}
export class GPUGeometry {
  readonly geometry: Geometry;
  private readonly _gl: GLContext;
  private readonly _vaoExt: any;
  private readonly _gl2: WebGL2RenderingContext | null;
  private _vao: WebGLVertexArrayObject | null = null;
  private _indexBuffer: WebGLBuffer | null = null;
  private _indexCount = 0;
  private _indexType = 0;
  private _uploadedVersion = -1;
  private _attributes: AttributeBinding[] = [];
  private _disposed = false;
  constructor(gl: GLContext, geometry: Geometry, isWebGL2: boolean, vaoExt: any) {
    this._gl = gl;
    this.geometry = geometry;
    this._vaoExt = vaoExt;
    this._gl2 = isWebGL2 ? (gl as WebGL2RenderingContext) : null;
  }
  get disposed(): boolean {
    return this._disposed;
  }
  get indexCount(): number {
    return this._indexCount;
  }
  get indexType(): number {
    return this._indexType;
  }
  ensureUploaded(): void {
    if (this._uploadedVersion === this.geometry.version) return;
    this._upload();
    this._uploadedVersion = this.geometry.version;
  }
  private _upload(): void {
    const gl = this._gl;
    const data = this.geometry.data;
    if (this._gl2) this._gl2.bindVertexArray(null);
    else this._vaoExt?.bindVertexArrayOES(null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    this._releaseBuffers();
    this._attributes = [];
    for (const key of Object.keys(data.attributes) as AttributeName[]) {
      const attr = data.attributes[key];
      if (!attr || !attr.data) continue;
      const buffer = gl.createBuffer();
      if (!buffer) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, attr.data as ArrayBufferView, gl.STATIC_DRAW);
      const { glType } = typedArrayToGLType(attr.data);
      this._attributes.push({
        name: key,
        buffer,
        size: attr.size,
        glType,
        normalized: attr.normalized ?? false,
        stride: attr.stride ?? 0,
        offset: attr.offset ?? 0
      });
    }
    if (data.indices) {
      const ibo = gl.createBuffer();
      if (ibo) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
        this._indexBuffer = ibo;
        this._indexCount = data.indices.length;
        this._indexType = data.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      }
    } else {
      this._indexBuffer = null;
      this._indexCount = this.geometry.vertexCount;
      this._indexType = 0;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    this._rebuildVAO();
  }
  private _rebuildVAO(): void {
    const gl = this._gl;
    if (this._gl2) this._gl2.bindVertexArray(null);
    else this._vaoExt?.bindVertexArrayOES(null);
    if (this._vao) {
      if (this._gl2) this._gl2.deleteVertexArray(this._vao);
      else this._vaoExt?.deleteVertexArrayOES(this._vao);
      this._vao = null;
    }
    const vao = this._gl2
      ? this._gl2.createVertexArray()
      : this._vaoExt?.createVertexArrayOES();
    if (!vao) return;
    this._vao = vao;
    if (this._gl2) this._gl2.bindVertexArray(vao);
    else this._vaoExt.bindVertexArrayOES(vao);
    for (const a of this._attributes) {
      gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer);
      const slot = ATTRIBUTE_SLOTS[a.name];
      if (slot === undefined) continue;
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, a.size, a.glType, a.normalized, a.stride, a.offset);
    }
    if (this._indexBuffer) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._indexBuffer);
    }
    if (this._gl2) this._gl2.bindVertexArray(null);
    else this._vaoExt?.bindVertexArrayOES(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  bind(): boolean {
    if (!this._vao) return false;
    if (this._gl2) this._gl2.bindVertexArray(this._vao);
    else this._vaoExt.bindVertexArrayOES(this._vao);
    return true;
  }
  unbind(): void {
    if (this._gl2) this._gl2.bindVertexArray(null);
    else this._vaoExt?.bindVertexArrayOES(null);
  }
  bindAttributesFallback(program: { getAttributeLocation(name: string): number }): void {
    const gl = this._gl;
    for (const a of this._attributes) {
      const loc = program.getAttributeLocation(`a${a.name.charAt(0).toUpperCase()}${a.name.slice(1)}`);
      if (loc < 0) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, a.size, a.glType, a.normalized, a.stride, a.offset);
    }
    if (this._indexBuffer) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._indexBuffer);
    }
  }
  private _releaseBuffers(): void {
    const gl = this._gl;
    for (const a of this._attributes) {
      gl.deleteBuffer(a.buffer);
    }
    this._attributes = [];
    if (this._indexBuffer) {
      gl.deleteBuffer(this._indexBuffer);
      this._indexBuffer = null;
    }
  }
  dispose(): void {
    if (this._disposed) return;
    this._releaseBuffers();
    if (this._vao) {
      if (this._gl2) this._gl2.deleteVertexArray(this._vao);
      else this._vaoExt?.deleteVertexArrayOES(this._vao);
      this._vao = null;
    }
    this._disposed = true;
  }
}