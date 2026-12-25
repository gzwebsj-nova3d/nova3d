import type { GLContext } from './GLContext';
export const ATTRIBUTE_SLOTS: Record<string, number> = {
  position: 0,
  normal: 1,
  uv: 2,
  uv1: 3,
  color: 4,
  tangent: 5
};
export interface UniformInfo {
  location: WebGLUniformLocation;
  type: number;
  size: number;
}
export class ShaderProgram {
  readonly program: WebGLProgram;
  private readonly _gl: GLContext;
  private readonly _uniforms = new Map<string, WebGLUniformLocation | null>();
  private readonly _attributes = new Map<string, number>();
  readonly errorLog: string | null = null;
  constructor(gl: GLContext, vertexSource: string, fragmentSource: string, defines: string[] = []) {
    this._gl = gl;
    const prefix = defines.length > 0 ? defines.map((d) => `#define ${d}\n`).join('') : '';
    const vs = this._compile(gl.VERTEX_SHADER, prefix + vertexSource);
    const fs = this._compile(gl.FRAGMENT_SHADER, prefix + fragmentSource);
    if (!vs || !fs) {
      this.errorLog = 'shader 编译失败';
      this.program = gl.createProgram()!;
      return;
    }
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    for (const [name, slot] of Object.entries(ATTRIBUTE_SLOTS)) {
      gl.bindAttribLocation(program, slot, `a${name.charAt(0).toUpperCase()}${name.slice(1)}`);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      this.errorLog = gl.getProgramInfoLog(program) ?? '链接失败';
      gl.deleteProgram(program);
      this.program = gl.createProgram()!;
    } else {
      this.program = program;
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this._cacheLocations();
  }
  private _compile(type: number, source: string): WebGLShader | null {
    const gl = this._gl;
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      const typeName = type === gl.VERTEX_SHADER ? '顶点' : '片元';
      console.error(`[Nova3D] ${typeName}着色器编译失败:\n${log}`);
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }
  private _cacheLocations(): void {
    const gl = this._gl;
    const uniformCount = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < uniformCount; i++) {
      const info = gl.getActiveUniform(this.program, i);
      if (!info) continue;
      const name = info.name.replace(/\[0\]$/, '');
      this._uniforms.set(name, gl.getUniformLocation(this.program, info.name));
    }
    const attrCount = gl.getProgramParameter(this.program, gl.ACTIVE_ATTRIBUTES) as number;
    for (let i = 0; i < attrCount; i++) {
      const info = gl.getActiveAttrib(this.program, i);
      if (!info) continue;
      this._attributes.set(info.name, gl.getAttribLocation(this.program, info.name));
    }
  }
  getUniformLocation(name: string): WebGLUniformLocation | null {
    if (this._uniforms.has(name)) return this._uniforms.get(name) ?? null;
    return null;
  }
  getAttributeLocation(name: string): number {
    return this._attributes.get(name) ?? -1;
  }
  hasUniform(name: string): boolean {
    return this._uniforms.has(name) && this._uniforms.get(name) !== null;
  }
  use(): void {
    this._gl.useProgram(this.program);
  }
  dispose(): void {
    this._gl.deleteProgram(this.program);
    this._uniforms.clear();
    this._attributes.clear();
  }
}