import type {
  DrawItem,
  IRenderer,
  Material,
  RenderFrame,
  RendererCapabilities,
  RendererInitOptions,
  RenderStats,
  Rect,
  ResolvedLight
} from '@nova3d/core';
import { detectGPUInfo } from './gl/GPUInfo';
import { CompositeDisposable, Geometry, Mat4, Vec3 } from '@nova3d/core';
import { GPUGeometry } from './gl/GPUGeometry';
import { ShaderProgram } from './gl/ShaderProgram';
import { ShaderLib } from './shaders/ShaderLib';
import { DefaultTextures, Texture } from './gl/Texture';
import { GLRenderTarget } from './gl/RenderTarget';
import type { GLContext, GLContextWrapper } from './gl/GLContext';
const MAX_LIGHTS = 4;
const SHADOW_CASCADES = 2;
export interface RendererEnvironment {
  exposure: number;
  envIntensity: number;
  skyColor: { r: number; g: number; b: number };
  groundColor: { r: number; g: number; b: number };
}
export interface RendererShadowConfig {
  enabled: boolean;
  strength: number;
  softness: number;
  bias: number;
  resolution: number;
}
export interface RendererSSAOConfig {
  enabled: boolean;
  intensity: number;
  radius: number;
}
export interface RendererReflectionConfig {
  enabled: boolean;
  strength: number;
}
export class WebGLRenderer implements IRenderer {
  readonly backendName = 'webgl';
  private _gl!: GLContext;
  private _wrapper!: GLContextWrapper;
  private _initialized = false;
  private _capabilities: RendererCapabilities = {
    glVersion: 0,
    maxTextureSize: 0,
    maxVertexAttributes: 0,
    floatTextures: false,
    vertexArrayObjects: false,
    instancing: false,
    uint32Indices: false
  };
  private _stats: RenderStats = {
    drawCalls: 0,
    triangles: 0,
    culled: 0,
    gpuObjects: 0,
    frameTimeMs: 0
  };
  private _geometryCache = new WeakMap<Geometry, GPUGeometry>();
  private _liveGeometry = new Set<GPUGeometry>();
  private _programs = new Map<string, ShaderProgram>();
  private _width = 1;
  private _height = 1;
  private _maxPixelRatio = 2;
  private _vaoExt: any = null;
  private _instancingExt: any = null;
  private _uint32Ext: any = null;
  private _currentProgram: ShaderProgram | null = null;
  private _environment: RendererEnvironment = {
    exposure: 1.15,
    envIntensity: 0.9,
    skyColor: { r: 0.55, g: 0.66, b: 0.82 },
    groundColor: { r: 0.26, g: 0.24, b: 0.22 }
  };
  private _scissorRect: Rect | null = null;
  private _normalMatrixBuf = new Float32Array(9);
  private _lightColorBuf = new Float32Array(MAX_LIGHTS * 4);
  private _lightDirPosBuf = new Float32Array(MAX_LIGHTS * 4);
  private _lightParamsBuf = new Float32Array(MAX_LIGHTS * 4);
  private _shadowConfig: RendererShadowConfig = {
    enabled: true,
    strength: 0.75,
    softness: 1,
    bias: 0.003,
    resolution: 2048
  };
  private _ssaoConfig: RendererSSAOConfig = {
    enabled: true,
    intensity: 0.55,
    radius: 0.5
  };
  private _shadowActiveThisFrame = false;
  private _ssaoActiveThisFrame = false;
  private _shadowTargets: GLRenderTarget[] = [];
  private _auxPrograms = new Map<string, ShaderProgram>();
  private _ssaoDepth: GLRenderTarget | null = null;
  private _ssaoNormal: GLRenderTarget | null = null;
  private _ssaoAO: GLRenderTarget | null = null;
  private _ssaoAOBlur: GLRenderTarget | null = null;
  private _quadGeometry: Geometry | null = null;
  private _shadowLightIndex = -1;
  private _reflectionConfig: RendererReflectionConfig = { enabled: true, strength: 0.6 };
  private _reflectPassActive = false;
  private _reflectionTarget: GLRenderTarget | null = null;
  private _reflMirror = new Mat4();
  private _reflVP = new Mat4();
  private _reflPlane = new Float32Array(4);
  private _suppressStats = false;
  private readonly _cascadeViewProj: Mat4[] = [new Mat4(), new Mat4()];
  private readonly _tmpProj = new Mat4();
  private readonly _tmpInvVP = new Mat4();
  private readonly _tmpVecA = new Vec3();
  private readonly _tmpVecB = new Vec3();
  private readonly _tmpVecC = new Vec3();
  private readonly _tmpVecD = new Vec3();
  private _frameVpW = 1;
  private _frameVpH = 1;
  init(options: RendererInitOptions): boolean {
    const canvas = options.canvas;
    if (!canvas) {
      console.error('[Nova3D] WebGLRenderer 需要传入 canvas');
      return false;
    }
    this._maxPixelRatio = options.maxPixelRatio ?? 2;
    const attrs: WebGLContextAttributes = {
      alpha: options.alpha ?? false,
      antialias: options.antialias ?? true,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: options.preserveDrawingBuffer ?? false,
      powerPreference: options.powerPreference === 'default'
        ? undefined
        : (options.powerPreference ?? 'high-performance'),
      desynchronized: false
    } as WebGLContextAttributes;
    if (options.powerPreference === 'default') delete attrs.powerPreference;
    let gl: GLContext | null = null;
    let isWebGL2 = false;
    if (options.preferWebGL2 !== false) {
      try {
        gl = canvas.getContext?.('webgl2', attrs) ?? null;
      } catch (_) {
        gl = null;
      }
      if (!gl) gl = options.context ?? null;
      if (gl) isWebGL2 = true;
    }
    if (!gl) {
      gl = canvas.getContext?.('webgl', attrs)
        ?? canvas.getContext?.('experimental-webgl', attrs)
        ?? null;
    }
    if (!gl) {
      console.error('[Nova3D] 当前环境不支持 WebGL');
      return false;
    }
    this._gl = gl as GLContext;
    this._vaoExt = isWebGL2 ? null : gl.getExtension('OES_vertex_array_object');
    this._instancingExt = isWebGL2 ? null : gl.getExtension('ANGLE_instanced_arrays');
    this._uint32Ext = isWebGL2 ? null : gl.getExtension('OES_element_index_uint');
    const floatTexExt = isWebGL2
      ? gl.getExtension('EXT_color_buffer_float')
      : gl.getExtension('OES_texture_float');
    this._wrapper = {
      gl: this._gl,
      gl2: isWebGL2 ? (gl as WebGL2RenderingContext) : null,
      isWebGL2,
      canvas,
      lost: false
    };
    this._capabilities = {
      glVersion: isWebGL2 ? 2 : 1,
      maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
      maxVertexAttributes: gl.getParameter(gl.MAX_VERTEX_ATTRIBS) as number,
      floatTextures: !!floatTexExt,
      vertexArrayObjects: isWebGL2 || !!this._vaoExt,
      instancing: isWebGL2 || !!this._instancingExt,
      uint32Indices: isWebGL2 || !!this._uint32Ext,
      gpu: detectGPUInfo(gl)
    };
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);
    gl.clearColor(0, 0, 0, 1);
    this._bindContextLossHandlers(canvas);
    this._initialized = true;
    return true;
  }
  get initialized(): boolean {
    return this._initialized;
  }
  get capabilities(): RendererCapabilities {
    return this._capabilities;
  }
  get stats(): RenderStats {
    return this._stats;
  }
  get environment(): RendererEnvironment {
    return this._environment;
  }
  setEnvironment(patch: Partial<RendererEnvironment>): void {
    const env = this._environment;
    if (patch.exposure !== undefined) env.exposure = Math.max(0, patch.exposure);
    if (patch.envIntensity !== undefined) env.envIntensity = Math.max(0, patch.envIntensity);
    if (patch.skyColor) env.skyColor = { ...patch.skyColor };
    if (patch.groundColor) env.groundColor = { ...patch.groundColor };
  }
  get shadowConfig(): RendererShadowConfig {
    return this._shadowConfig;
  }
  setShadows(patch: Partial<RendererShadowConfig>): void {
    const cfg = this._shadowConfig;
    if (patch.enabled !== undefined) cfg.enabled = patch.enabled;
    if (patch.strength !== undefined) cfg.strength = Math.min(1, Math.max(0, patch.strength));
    if (patch.softness !== undefined) cfg.softness = Math.min(4, Math.max(0.2, patch.softness));
    if (patch.bias !== undefined) cfg.bias = Math.min(0.05, Math.max(0.0002, patch.bias));
    if (patch.resolution !== undefined) {
      const res = Math.min(4096, Math.max(512, Math.floor(patch.resolution)));
      if (res !== cfg.resolution) {
        cfg.resolution = res;
        for (const t of this._shadowTargets) t.dispose();
        this._shadowTargets.length = 0;
      }
    }
  }
  get ssaoConfig(): RendererSSAOConfig {
    return this._ssaoConfig;
  }
  setSSAO(patch: Partial<RendererSSAOConfig>): void {
    const cfg = this._ssaoConfig;
    if (patch.enabled !== undefined) cfg.enabled = patch.enabled;
    if (patch.intensity !== undefined) cfg.intensity = Math.min(1, Math.max(0, patch.intensity));
    if (patch.radius !== undefined) cfg.radius = Math.min(3, Math.max(0.05, patch.radius));
  }
  get reflectionConfig(): RendererReflectionConfig {
    return this._reflectionConfig;
  }
  setReflection(patch: Partial<RendererReflectionConfig>): void {
    const cfg = this._reflectionConfig;
    if (patch.enabled !== undefined) cfg.enabled = patch.enabled;
    if (patch.strength !== undefined) cfg.strength = Math.min(1, Math.max(0, patch.strength));
  }
  private _findShadowKeyLight(lights: ResolvedLight[]): { light: ResolvedLight; index: number } | null {
    let placed: { light: ResolvedLight; index: number; intensity: number } | null = null;
    let fallback: { light: ResolvedLight; index: number; intensity: number } | null = null;
    for (let i = 0; i < lights.length; i++) {
      const light = lights[i];
      if (light.type !== 'directional' || light.intensity <= 0.001 || light.castShadow === false) continue;
      const entry = { light, index: i, intensity: light.intensity };
      const hasPosition = Math.abs(light.position.x) + Math.abs(light.position.y) + Math.abs(light.position.z) > 1e-4;
      if (hasPosition) {
        if (!placed || light.intensity > placed.intensity) placed = entry;
      } else if (!fallback || light.intensity > fallback.intensity) {
        fallback = entry;
      }
    }
    if (placed) return { light: placed.light, index: placed.index };
    if (fallback) return { light: fallback.light, index: fallback.index };
    return null;
  }
  private _collectCasters(items: DrawItem[]): DrawItem[] {
    const casters: DrawItem[] = [];
    for (const item of items) {
      const material = item.material;
      if (material.type !== 'standard') continue;
      if (material.transparent || material.castShadow === false) continue;
      if (item.geometry.drawMode !== 'triangles') continue;
      casters.push(item);
    }
    return casters;
  }
  private _buildCascades(camera: RenderFrame['camera'], light: ResolvedLight, casters: DrawItem[]): boolean {
    const invVP = this._tmpInvVP.copy(camera.viewProjectionMatrix).invert();
    const p = camera.projectionMatrix.elements;
    const isPersp = camera.projection !== 'orthographic';
    const pCenter = this._tmpVecA.set(0, 0, -1).applyMat4(invVP);
    const pRight = this._tmpVecB.set(1, 0, -1).applyMat4(invVP);
    const pUp = this._tmpVecC.set(0, 1, -1).applyMat4(invVP);
    const pFar = this._tmpVecD.set(0, 0, 1).applyMat4(invVP);
    const camPos = camera.getWorldPosition();
    const cam = [camPos.x, camPos.y, camPos.z];
    const forward = norm3([pFar.x - pCenter.x, pFar.y - pCenter.y, pFar.z - pCenter.z]);
    const camRight = norm3([pRight.x - pCenter.x, pRight.y - pCenter.y, pRight.z - pCenter.z]);
    const camUp = norm3([pUp.x - pCenter.x, pUp.y - pCenter.y, pUp.z - pCenter.z]);
    let sumX = cam[0], sumY = cam[1], sumZ = cam[2], count = 1;
    for (const item of casters) {
      const w = worldTranslation(item.worldMatrix);
      sumX += w[0]; sumY += w[1]; sumZ += w[2];
      count++;
    }
    const center = [sumX / count, sumY / count, sumZ / count];
    let radius = 2.5;
    for (const item of casters) {
      const w = worldTranslation(item.worldMatrix);
      const d = Math.hypot(w[0] - center[0], w[1] - center[1], w[2] - center[2]);
      if (d > radius) radius = d;
    }
    radius = radius * 1.2 + 1.2;
    const camDist = Math.max(0.5, Math.hypot(cam[0] - center[0], cam[1] - center[1], cam[2] - center[2]));
    const shadowT = Math.min(55, Math.max(8, camDist + radius * 1.6));
    const split0 = shadowT * 0.42;
    const split1 = shadowT;
    const lv = light.direction;
    const zaxis = norm3([lv.x, lv.y, lv.z]);
    const upBase: [number, number, number] = Math.abs(zaxis[1]) > 0.97 ? [1, 0, 0] : [0, 1, 0];
    const xaxis = norm3(cross3(upBase, zaxis));
    const yaxis = cross3(zaxis, xaxis);
    const eyeHeight = radius * 1.8 + shadowT * 0.3 + 5;
    const eye = [center[0] + zaxis[0] * eyeHeight, center[1] + zaxis[1] * eyeHeight, center[2] + zaxis[2] * eyeHeight];
    const tanY = 1 / p[5];
    const tanX = 1 / p[0];
    const orthoHalfY = isPersp ? 0 : 1 / p[5];
    const orthoHalfX = isPersp ? 0 : 1 / p[0];
    const buildOne = (t0: number, t1: number, out: Mat4): void => {
      const pts: number[][] = [[cam[0], cam[1], cam[2]]];
      for (const t of [t0, t1]) {
        const hw = isPersp ? tanX * t : orthoHalfX;
        const hh = isPersp ? tanY * t : orthoHalfY;
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            pts.push([
              cam[0] + forward[0] * t + camRight[0] * hw * sx + camUp[0] * hh * sy,
              cam[1] + forward[1] * t + camRight[1] * hw * sx + camUp[1] * hh * sy,
              cam[2] + forward[2] * t + camRight[2] * hw * sx + camUp[2] * hh * sy
            ]);
          }
        }
      }
      for (const item of casters) {
        if (item.depth < t0 * 0.5 || item.depth > t1 + radius) continue;
        const w = worldTranslation(item.worldMatrix);
        pts.push([w[0], w[1], w[2]]);
      }
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minVZ = Infinity, maxVZ = -Infinity;
      for (const pt of pts) {
        const rel0 = pt[0] - eye[0];
        const rel1 = pt[1] - eye[1];
        const rel2 = pt[2] - eye[2];
        const dx = rel0 * xaxis[0] + rel1 * xaxis[1] + rel2 * xaxis[2];
        const dy = rel0 * yaxis[0] + rel1 * yaxis[1] + rel2 * yaxis[2];
        const dz = rel0 * zaxis[0] + rel1 * zaxis[1] + rel2 * zaxis[2];
        if (dx < minX) minX = dx;
        if (dx > maxX) maxX = dx;
        if (dy < minY) minY = dy;
        if (dy > maxY) maxY = dy;
        if (dz < minVZ) minVZ = dz;
        if (dz > maxVZ) maxVZ = dz;
      }
      if (!(maxX > minX) || !(maxY > minY)) return;
      const pad2D = radius * 0.3 + 1;
      minX -= pad2D; maxX += pad2D; minY -= pad2D; maxY += pad2D;
      const distNear = Math.max(-maxVZ, 0.05);
      const distFar = Math.max(-minVZ, distNear + 1);
      const padZ = radius * 0.9 + 2.5;
      const near = Math.max(0.25, distNear - padZ * 0.25);
      const far = distFar + padZ;
      const e = out.elements;
      e[0] = xaxis[0]; e[1] = yaxis[0]; e[2] = zaxis[0]; e[3] = 0;
      e[4] = xaxis[1]; e[5] = yaxis[1]; e[6] = zaxis[1]; e[7] = 0;
      e[8] = xaxis[2]; e[9] = yaxis[2]; e[10] = zaxis[2]; e[11] = 0;
      e[12] = -(eye[0] * xaxis[0] + eye[1] * xaxis[1] + eye[2] * xaxis[2]);
      e[13] = -(eye[0] * yaxis[0] + eye[1] * yaxis[1] + eye[2] * yaxis[2]);
      e[14] = -(eye[0] * zaxis[0] + eye[1] * zaxis[1] + eye[2] * zaxis[2]);
      e[15] = 1;
      this._tmpProj.makeOrthographic(minX, maxX, minY, maxY, near, far);
      out.multiplyMatrices(this._tmpProj, out);
    };
    buildOne(Math.max(0.2, camera.near * 0.9), split0, this._cascadeViewProj[0]);
    buildOne(split0 * 0.86, split1, this._cascadeViewProj[1]);
    return true;
  }
  private _drawShadowMap(index: number, casters: DrawItem[]): void {
    const target = this._ensureShadowTarget(index);
    if (!target) {
      this._shadowActiveThisFrame = false;
      return;
    }
    const gl = this._gl;
    const program = this._getAuxProgram('prepass');
    if (!program) {
      this._shadowActiveThisFrame = false;
      return;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.width, target.height);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);                                   
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);                          
    program.use();
    this._currentProgram = program;
    const locVP = program.getUniformLocation('uViewProjection');
    if (locVP) gl.uniformMatrix4fv(locVP, false, this._cascadeViewProj[index].elements);
    for (const item of casters) this._drawAuxItem(program, item);
  }
  private _drawSSAOPasses(frame: RenderFrame, casters: DrawItem[]): void {
    const gl = this._gl;
    const vp = frame.camera.viewProjectionMatrix.elements;
    const vw = this._frameVpW;
    const vh = this._frameVpH;
    const halfW = Math.max(1, Math.floor(vw / 2));
    const halfH = Math.max(1, Math.floor(vh / 2));
    const depthProgram = this._getAuxProgram('prepass');
    const normalProgram = this._getAuxProgram('prepassNormal');
    const ssaoProgram = this._getAuxProgram('ssao');
    const blurProgram = this._getAuxProgram('ssaoBlur');
    if (!depthProgram || !normalProgram || !ssaoProgram || !blurProgram) {
      this._ssaoActiveThisFrame = false;
      return;
    }
    const depthTarget = this._ensureSSAOTarget('_ssaoDepth', halfW, halfH, true);
    const normalTarget = this._ensureSSAOTarget('_ssaoNormal', halfW, halfH, true);
    const aoTarget = this._ensureSSAOTarget('_ssaoAO', halfW, halfH, false);
    const blurTarget = this._ensureSSAOTarget('_ssaoAOBlur', halfW, halfH, false);
    if (!depthTarget || !normalTarget || !aoTarget || !blurTarget) {
      this._ssaoActiveThisFrame = false;
      return;
    }
    const runPrepass = (program: ShaderProgram, target: GLRenderTarget): void => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.width, target.height);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.CULL_FACE);
      program.use();
      this._currentProgram = program;
      const locVP = program.getUniformLocation('uViewProjection');
      if (locVP) gl.uniformMatrix4fv(locVP, false, vp);
      for (const item of casters) this._drawAuxItem(program, item);
    };
    runPrepass(depthProgram, depthTarget);
    runPrepass(normalProgram, normalTarget);
    gl.bindFramebuffer(gl.FRAMEBUFFER, aoTarget.fbo);
    gl.viewport(0, 0, halfW, halfH);
    gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    ssaoProgram.use();
    this._currentProgram = ssaoProgram;
    const camera = frame.camera;
    const invProj = this._tmpProj.copy(camera.projectionMatrix).invert();
    const uDepth = ssaoProgram.getUniformLocation('uDepthTexture');
    const uNormal = ssaoProgram.getUniformLocation('uNormalTexture');
    if (uDepth) {
      depthTarget.color.bind(0);
      gl.uniform1i(uDepth, 0);
    }
    if (uNormal) {
      normalTarget.color.bind(1);
      gl.uniform1i(uNormal, 1);
    }
    const uProj = ssaoProgram.getUniformLocation('uProj');
    if (uProj) gl.uniformMatrix4fv(uProj, false, camera.projectionMatrix.elements);
    const uInvProj = ssaoProgram.getUniformLocation('uInvProj');
    if (uInvProj) gl.uniformMatrix4fv(uInvProj, false, invProj.elements);
    const uView = ssaoProgram.getUniformLocation('uView');
    if (uView) gl.uniformMatrix4fv(uView, false, camera.viewMatrix.elements);
    const uParams = ssaoProgram.getUniformLocation('uSSAOParams');
    if (uParams) gl.uniform4f(uParams, this._ssaoConfig.radius, 0, halfW, halfH);
    this._drawQuad(ssaoProgram);
    gl.bindFramebuffer(gl.FRAMEBUFFER, blurTarget.fbo);
    gl.disable(gl.DEPTH_TEST);
    blurProgram.use();
    this._currentProgram = blurProgram;
    const uAO = blurProgram.getUniformLocation('uAOTexture');
    if (uAO) {
      aoTarget.color.bind(0);
      gl.uniform1i(uAO, 0);
    }
    const uBlur = blurProgram.getUniformLocation('uBlurParams');
    if (uBlur) gl.uniform4f(uBlur, 1 / halfW, 1 / halfH, 0, 0);
    this._drawQuad(blurProgram);
  }
  private _drawQuad(program: ShaderProgram): void {
    const gl = this._gl;
    if (!this._quadGeometry) {
      const data = {
        attributes: {
          position: { size: 3, data: new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]) }
        },
        drawMode: 'triangles' as const
      };
      this._quadGeometry = new Geometry(data as never);
    }
    const quad = this._quadGeometry;
    const gpuGeo = this._getGPUGeometry(quad);
    if (!gpuGeo) return;
    gpuGeo.ensureUploaded();
    if (!gpuGeo.bind()) gpuGeo.bindAttributesFallback(program);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private _drawAuxItem(program: ShaderProgram, item: DrawItem): void {
    const gl = this._gl;
    const gpuGeo = this._getGPUGeometry(item.geometry);
    if (!gpuGeo) return;
    gpuGeo.ensureUploaded();
    const uModel = program.getUniformLocation('uModel');
    if (uModel) gl.uniformMatrix4fv(uModel, false, item.worldMatrix);
    if (!gpuGeo.bind()) gpuGeo.bindAttributesFallback(program);
    const instanceCount = item.instanceCount ?? 1;
    if (this._capabilities.instancing && instanceCount > 1) {
      this._drawInstanced(gl.TRIANGLES, gpuGeo.indexCount, gpuGeo.indexType, instanceCount);
    } else if (gpuGeo.indexType !== 0) {
      gl.drawElements(gl.TRIANGLES, gpuGeo.indexCount, gpuGeo.indexType, 0);
    } else {
      gl.drawArrays(gl.TRIANGLES, 0, gpuGeo.indexCount);
    }
  }
  private _getAuxProgram(key: 'prepass' | 'prepassNormal' | 'ssao' | 'ssaoBlur'): ShaderProgram | null {
    const existing = this._auxPrograms.get(key);
    if (existing) return existing;
    const entry = ShaderLib[key] as { vertex: string; fragment: string };
    const program = new ShaderProgram(this._gl, entry.vertex, entry.fragment, []);
    if (program.errorLog) {
      console.error(`[WebGLRenderer] 辅助程序 ${key} 编译失败:`, program.errorLog);
      return null;
    }
    this._auxPrograms.set(key, program);
    return program;
  }
  private _ensureShadowTarget(index: number): GLRenderTarget | null {
    const resolution = Math.min(this._capabilities.maxTextureSize, this._shadowConfig.resolution);
    if (this._shadowTargets.length < SHADOW_CASCADES) {
      this._lazyBuildShadowTargets(resolution);
      if (this._shadowTargets.length < SHADOW_CASCADES) return null;
    }
    const target = this._shadowTargets[index];
    if (target.color.width !== resolution) target.resize(resolution, resolution);
    return target;
  }
  private _lazyBuildShadowTargets(resolution: number): void {
    for (let i = 0; i < SHADOW_CASCADES; i++) {
      const texture = this.createTexture();
      texture.fromEmpty(resolution, resolution);
      this._shadowTargets.push(new GLRenderTarget(this._gl, texture, true));
    }
  }
  private _ensureSSAOTarget(slot: '_ssaoDepth' | '_ssaoNormal' | '_ssaoAO' | '_ssaoAOBlur', w: number, h: number, withDepth: boolean): GLRenderTarget | null {
    const existing = this[slot] as GLRenderTarget | null;
    if (existing) {
      if (existing.color.width !== w || existing.color.height !== h) existing.resize(w, h);
      return existing;
    }
    const texture = this.createTexture();
    texture.fromEmpty(w, h);
    const target = new GLRenderTarget(this._gl, texture, withDepth);
    this[slot] = target;
    return target;
  }
  private _drawReflectionPassIfAny(frame: RenderFrame, vx: number, vy: number, vw: number, vh: number): void {
    this._reflectPassActive = false;
    if (!this._reflectionConfig.enabled || this._reflectionConfig.strength <= 0.01) return;
    const reflector = this._findPrimaryReflector(frame.items);
    if (!reflector) return;
    const m = reflector.worldMatrix;
    const len = Math.hypot(m[4], m[5], m[6]);
    if (len < 1e-6) return;
    const ux = m[4] / len, uy = m[5] / len, uz = m[6] / len;
    const px = m[12], py = m[13], pz = m[14];
    const d = ux * px + uy * py + uz * pz;             
    const camPos = frame.camera.getWorldPosition();
    const camSide = (camPos.x - px) * ux + (camPos.y - py) * uy + (camPos.z - pz) * uz;
    if (camSide <= 0.05) return;                     
    const target = this._ensureReflectionTarget(Math.max(2, vw >> 1), Math.max(2, vh >> 1));
    if (!target) return;
    const me = this._reflMirror.elements;
    me[0] = 1 - 2 * ux * ux; me[1] = -2 * uy * ux; me[2] = -2 * uz * ux; me[3] = 0;
    me[4] = -2 * ux * uy; me[5] = 1 - 2 * uy * uy; me[6] = -2 * uz * uy; me[7] = 0;
    me[8] = -2 * ux * uz; me[9] = -2 * uy * uz; me[10] = 1 - 2 * uz * uz; me[11] = 0;
    me[12] = 2 * ux * d; me[13] = 2 * uy * d; me[14] = 2 * uz * d; me[15] = 1;
    this._reflVP.multiplyMatrices(frame.camera.viewProjectionMatrix, this._reflMirror);
    this._reflPlane[0] = ux;
    this._reflPlane[1] = uy;
    this._reflPlane[2] = uz;
    this._reflPlane[3] = -d;
    const t = -2 * camSide;
    const reflCam = {
      x: camPos.x + t * ux,
      y: camPos.y + t * uy,
      z: camPos.z + t * uz
    };
    const gl = this._gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.width, target.height);
    gl.disable(gl.SCISSOR_TEST);
    const c = frame.clearColor;
    if (c) gl.clearColor(c.r, c.g, c.b, c.a);
    else gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);                   
    const reflOpaque: DrawItem[] = [];
    const reflTransparent: DrawItem[] = [];
    for (const item of frame.items) {
      if (item === reflector) continue;                          
      if (item.material.transparent) reflTransparent.push(item);
      else reflOpaque.push(item);
    }
    reflOpaque.sort((a, b) => a.depth - b.depth);
    reflTransparent.sort((a, b) => b.depth - a.depth);
    this._reflectPassActive = true;
    this._suppressStats = true;
    const reflVP = this._reflVP.elements;
    for (const item of reflOpaque) this._drawItem(item, reflVP, reflCam);
    for (const item of reflTransparent) this._drawItem(item, reflVP, reflCam);
    this._suppressStats = false;
    this._reflectPassActive = false;
    this._restoreMainPassState(vx, vy, vw, vh);
  }
  private _findPrimaryReflector(items: DrawItem[]): DrawItem | null {
    for (const item of items) {
      const mat = item.material;
      if (mat.type !== 'standard' || mat.transparent) continue;
      if (mat.reflection > 0.005) return item;
    }
    return null;
  }
  private _ensureReflectionTarget(w: number, h: number): GLRenderTarget | null {
    if (this._reflectionTarget) {
      if (this._reflectionTarget.color.width !== w || this._reflectionTarget.color.height !== h) {
        this._reflectionTarget.resize(w, h);
      }
      return this._reflectionTarget;
    }
    const texture = this.createTexture();
    texture.fromEmpty(w, h);
    const target = new GLRenderTarget(this._gl, texture, true);
    this._reflectionTarget = target;
    return target;
  }
  private _restoreMainPassState(vx: number, vy: number, vw: number, vh: number): void {
    const gl = this._gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(vx, vy, vw, vh);
    if (this._scissorRect) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(this._scissorRect.x, this._scissorRect.y, this._scissorRect.width, this._scissorRect.height);
    } else {
      gl.disable(gl.SCISSOR_TEST);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.activeTexture(gl.TEXTURE0);
  }
  get context(): WebGLRenderingContext | WebGL2RenderingContext {
    return this._gl;
  }
  private readonly _subscriptions = new CompositeDisposable();
  private _bindContextLossHandlers(canvas: any): void {
    if (typeof canvas.addEventListener !== 'function') return;
    this._subscriptions.clear();
    const onLost = (e: Event): void => {
      e.preventDefault();
      this._wrapper.lost = true;
      this._disposeAuxResources();
      console.warn('[Nova3D] WebGL 上下文丢失，等待恢复');
    };
    const onRestored = (): void => {
      this._wrapper.lost = false;
      this._liveGeometry.clear();
      this._geometryCache = new WeakMap();
      for (const p of this._programs.values()) p.dispose();
      this._programs.clear();
      DefaultTextures.dispose();
      console.warn('[Nova3D] WebGL 上下文已恢复，资源将在下一帧重建');
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    this._subscriptions.add(() => canvas.removeEventListener('webglcontextlost', onLost));
    this._subscriptions.add(() => canvas.removeEventListener('webglcontextrestored', onRestored));
  }
  resize(width: number, height: number, pixelRatio: number): void {
    const dpr = Math.min(pixelRatio, this._maxPixelRatio);
    const w = Math.max(1, Math.floor(width * dpr));
    const h = Math.max(1, Math.floor(height * dpr));
    this._width = w;
    this._height = h;
    const canvas = this._gl.canvas as HTMLCanvasElement;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    this._gl.viewport(0, 0, w, h);
  }
  setScissor(rect: Rect | null): void {
    this._scissorRect = rect;
  }
  render(frame: RenderFrame): void {
    if (!this._initialized || this._wrapper.lost) return;
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const gl = this._gl;
    this._stats.drawCalls = 0;
    this._stats.triangles = 0;
    this._stats.culled = 0;
    const vp = frame.camera.viewport;
    const vx = Math.floor(vp.x * this._width);
    const vy = Math.floor(vp.y * this._height);
    const vw = Math.floor(vp.width * this._width);
    const vh = Math.floor(vp.height * this._height);
    gl.viewport(vx, vy, vw, vh);
    if (this._scissorRect) {
      const r = this._scissorRect;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(r.x, r.y, r.width, r.height);
    } else {
      gl.disable(gl.SCISSOR_TEST);
    }
    if (frame.clearColor) {
      const c = frame.clearColor;
      gl.clearColor(c.r, c.g, c.b, c.a);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
    const vpMatrix = frame.camera.viewProjectionMatrix.elements;
    const camPos = frame.camera.getWorldPosition();
    this._packLights(frame.lights);
    this._frameVpW = vw;
    this._frameVpH = vh;
    const opaque: DrawItem[] = [];
    const transparent: DrawItem[] = [];
    for (const item of frame.items) {
      if (item.material.transparent) transparent.push(item);
      else opaque.push(item);
    }
    opaque.sort((a, b) => {
      if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
      return a.depth - b.depth;
    });
    transparent.sort((a, b) => {
      if (a.renderOrder !== b.renderOrder) return a.renderOrder - b.renderOrder;
      return b.depth - a.depth;        
    });
    const shadowKey = this._findShadowKeyLight(frame.lights);
    this._shadowActiveThisFrame = this._shadowConfig.enabled
      && this._shadowConfig.strength > 0.01
      && shadowKey !== null;
    this._shadowLightIndex = this._shadowActiveThisFrame && shadowKey ? shadowKey.index : -1;
    this._ssaoActiveThisFrame = this._ssaoConfig.enabled && this._ssaoConfig.intensity > 0.01;
    if (this._shadowActiveThisFrame || this._ssaoActiveThisFrame) {
      const casters = this._collectCasters(frame.items);
      if (casters.length > 0) {
        if (this._shadowActiveThisFrame && shadowKey) {
          const fitted = this._buildCascades(frame.camera, shadowKey.light, casters);
          if (fitted) {
            for (let i = 0; i < SHADOW_CASCADES; i++) {
              this._drawShadowMap(i, casters);
            }
          } else {
            this._shadowActiveThisFrame = false;
          }
        }
        if (this._ssaoActiveThisFrame) {
          this._drawSSAOPasses(frame, casters);
        }
        this._restoreMainPassState(vx, vy, vw, vh);
      } else {
        this._shadowActiveThisFrame = false;
        this._ssaoActiveThisFrame = false;
      }
    }
    this._drawReflectionPassIfAny(frame, vx, vy, vw, vh);
    for (const item of opaque) this._drawItem(item, vpMatrix, camPos);
    for (const item of transparent) this._drawItem(item, vpMatrix, camPos);
    if (this._wrapper.isWebGL2) {
      (gl as WebGL2RenderingContext).bindVertexArray(null);
    }
    gl.disable(gl.SCISSOR_TEST);
    this._stats.gpuObjects = this._liveGeometry.size + this._programs.size;
    this._stats.frameTimeMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start;
  }
  private _packLights(lights: ResolvedLight[]): void {
    const colors = this._lightColorBuf;
    const dirPos = this._lightDirPosBuf;
    const params = this._lightParamsBuf;
    this._ambientBuf[0] = 1;
    this._ambientBuf[1] = 1;
    this._ambientBuf[2] = 1;
    this._ambientBuf[3] = 0.15;
    let slot = 0;
    for (const light of lights) {
      if (light.type === 'ambient') {
        this._ambientBuf[0] = light.color.r;
        this._ambientBuf[1] = light.color.g;
        this._ambientBuf[2] = light.color.b;
        this._ambientBuf[3] = light.intensity;
        continue;
      }
      if (slot >= MAX_LIGHTS) break;
      const i4 = slot * 4;
      colors[i4] = light.color.r;
      colors[i4 + 1] = light.color.g;
      colors[i4 + 2] = light.color.b;
      colors[i4 + 3] = light.intensity;
      if (light.type === 'directional') {
        dirPos[i4] = light.direction.x;
        dirPos[i4 + 1] = light.direction.y;
        dirPos[i4 + 2] = light.direction.z;
        dirPos[i4 + 3] = 0;               
      } else {
        dirPos[i4] = light.position.x;
        dirPos[i4 + 1] = light.position.y;
        dirPos[i4 + 2] = light.position.z;
        dirPos[i4 + 3] = 1;              
      }
      params[i4] = light.range;
      params[i4 + 1] = light.decay;
      params[i4 + 2] = 0;
      params[i4 + 3] = 0;
      slot++;
    }
    for (let s = slot; s < MAX_LIGHTS; s++) {
      colors[s * 4 + 3] = 0;
    }
  }
  private _ambientBuf = new Float32Array(4);
  private _drawItem(item: DrawItem, vpMatrix: Float32Array, camPos: any): void {
    const gl = this._gl;
    const material = item.material;
    const gpuGeo = this._getGPUGeometry(item.geometry);
    if (!gpuGeo) return;
    gpuGeo.ensureUploaded();
    const program = this._getProgram(material, !!item.geometry.data.attributes.color);
    if (!program) return;
    if (this._currentProgram !== program) {
      program.use();
      this._currentProgram = program;
    }
    this._applyMaterialState(material);
    const uModel = program.getUniformLocation('uModel');
    if (uModel) gl.uniformMatrix4fv(uModel, false, item.worldMatrix);
    const uNormal = program.getUniformLocation('uNormalMatrix');
    if (uNormal) {
      this._computeNormalMatrix(item.worldMatrix, this._normalMatrixBuf);
      gl.uniformMatrix3fv(uNormal, false, this._normalMatrixBuf);
    }
    const uVP = program.getUniformLocation('uViewProjection');
    if (uVP) gl.uniformMatrix4fv(uVP, false, vpMatrix);
    const uCam = program.getUniformLocation('uCameraPos');
    if (uCam) gl.uniform3f(uCam, camPos.x, camPos.y, camPos.z);
    const uBase = program.getUniformLocation('uBaseColor');
    if (uBase) {
      const c = material.baseColor;
      gl.uniform3f(uBase, c.r, c.g, c.b);
    }
    const uOpacity = program.getUniformLocation('uOpacity');
    if (uOpacity) gl.uniform1f(uOpacity, material.opacity);
    const uEmissive = program.getUniformLocation('uEmissive');
    if (uEmissive) {
      const e = material.emissive;
      gl.uniform3f(uEmissive, e.r, e.g, e.b);
    }
    const uEmissiveInt = program.getUniformLocation('uEmissiveIntensity');
    if (uEmissiveInt) gl.uniform1f(uEmissiveInt, material.emissiveIntensity);
    const uMetallic = program.getUniformLocation('uMetallic');
    if (uMetallic) gl.uniform1f(uMetallic, material.metallic);
    const uRoughness = program.getUniformLocation('uRoughness');
    if (uRoughness) gl.uniform1f(uRoughness, material.roughness);
    const uAlphaCutoff = program.getUniformLocation('uAlphaCutoff');
    if (uAlphaCutoff) gl.uniform1f(uAlphaCutoff, material.alphaCutoff);
    const uPointSize = program.getUniformLocation('uPointSize');
    if (uPointSize) gl.uniform1f(uPointSize, material.pointSize);
    for (const [name, value] of Object.entries(material.uniforms)) {
      const location = program.getUniformLocation(name);
      if (!location) continue;
      if (typeof value === 'number') {
        gl.uniform1f(location, value);
      } else if (typeof value === 'boolean') {
        gl.uniform1f(location, value ? 1 : 0);
      } else {
        const array = value instanceof Float32Array ? value : new Float32Array(value as number[]);
        if (array.length === 1) gl.uniform1fv(location, array);
        else if (array.length === 2) gl.uniform2fv(location, array);
        else if (array.length === 3) gl.uniform3fv(location, array);
        else if (array.length === 4) gl.uniform4fv(location, array);
        else if (array.length === 9) gl.uniformMatrix3fv(location, false, array);
        else if (array.length === 16) gl.uniformMatrix4fv(location, false, array);
      }
    }
    this._bindMaterialTextures(program, material);
    const uLightColor = program.getUniformLocation('uLightColor');
    if (uLightColor) gl.uniform4fv(uLightColor, this._lightColorBuf);
    const uLightDirPos = program.getUniformLocation('uLightDirPos');
    if (uLightDirPos) gl.uniform4fv(uLightDirPos, this._lightDirPosBuf);
    const uLightParams = program.getUniformLocation('uLightParams');
    if (uLightParams) gl.uniform4fv(uLightParams, this._lightParamsBuf);
    const uAmbient = program.getUniformLocation('uAmbient');
    if (uAmbient) gl.uniform4fv(uAmbient, this._ambientBuf);
    const env = this._environment;
    const uExposure = program.getUniformLocation('uExposure');
    if (uExposure) gl.uniform1f(uExposure, env.exposure);
    const uEnvIntensity = program.getUniformLocation('uEnvIntensity');
    if (uEnvIntensity) gl.uniform1f(uEnvIntensity, env.envIntensity);
    const uEnvSkyColor = program.getUniformLocation('uEnvSkyColor');
    if (uEnvSkyColor) {
      gl.uniform3f(uEnvSkyColor, env.skyColor.r, env.skyColor.g, env.skyColor.b);
    }
    const uEnvGroundColor = program.getUniformLocation('uEnvGroundColor');
    if (uEnvGroundColor) {
      gl.uniform3f(uEnvGroundColor, env.groundColor.r, env.groundColor.g, env.groundColor.b);
    }
    if (this._shadowActiveThisFrame && this._shadowTargets.length >= SHADOW_CASCADES) {
      const s0 = program.getUniformLocation('uShadowMap0');
      if (s0) {
        this._shadowTargets[0].color.bind(5);
        this._shadowTargets[1].color.bind(6);
        gl.uniform1i(s0, 5);
        const s1 = program.getUniformLocation('uShadowMap1');
        if (s1) gl.uniform1i(s1, 6);
        const m0 = program.getUniformLocation('uShadowMat0');
        if (m0) gl.uniformMatrix4fv(m0, false, this._cascadeViewProj[0].elements);
        const m1 = program.getUniformLocation('uShadowMat1');
        if (m1) gl.uniformMatrix4fv(m1, false, this._cascadeViewProj[1].elements);
        const sp = program.getUniformLocation('uShadowParams');
        if (sp) {
          const s = this._shadowConfig;
          gl.uniform4f(sp, s.bias, s.strength, s.softness, 0);
        }
        const slIdx = program.getUniformLocation('uShadowLightIndex');
        if (slIdx) gl.uniform1f(slIdx, this._shadowLightIndex);
      }
    }
    const reflParams = program.getUniformLocation('uReflectionParams');
    if (reflParams) {
      const strength = this._reflectPassActive
        ? 0
        : this._reflectionConfig.strength * material.reflection;
      gl.uniform4f(reflParams, this._frameVpW, this._frameVpH, strength, 0);
      const reflMap = program.getUniformLocation('uReflectionMap');
      if (reflMap) {
        if (this._reflectPassActive || !this._reflectionTarget) {
          DefaultTextures.white(this._gl, this._wrapper.isWebGL2).bind(8);
        } else {
          this._reflectionTarget.color.bind(8);
        }
        gl.uniform1i(reflMap, 8);
      }
    }
    const clipEnabled = program.getUniformLocation('uClipEnabled');
    if (clipEnabled) {
      gl.uniform1f(clipEnabled, this._reflectPassActive ? 1 : 0);
      const clipPlane = program.getUniformLocation('uClipPlane');
      if (clipPlane) gl.uniform4fv(clipPlane, this._reflPlane);
    }
    if (this._ssaoActiveThisFrame && this._ssaoAOBlur) {
      const aoLoc = program.getUniformLocation('uAOTexture');
      if (aoLoc) {
        this._ssaoAOBlur.color.bind(7);
        gl.uniform1i(aoLoc, 7);
        const aoParams = program.getUniformLocation('uAOParams');
        if (aoParams) {
          gl.uniform4f(aoParams, this._frameVpW, this._frameVpH, this._ssaoConfig.intensity, 0);
        }
      }
    }
    if (!gpuGeo.bind()) {
      gpuGeo.bindAttributesFallback(program);
    }
    const mode = item.geometry.drawMode === 'lines' ? gl.LINES
      : item.geometry.drawMode === 'points' ? gl.POINTS
      : gl.TRIANGLES;
    const count = gpuGeo.indexCount;
    if (this._capabilities.instancing && (item.instanceCount ?? 1) > 1) {
      this._drawInstanced(mode, count, gpuGeo.indexType, item.instanceCount!);
    } else if (gpuGeo.indexType !== 0) {
      gl.drawElements(mode, count, gpuGeo.indexType, 0);
    } else {
      gl.drawArrays(mode, 0, count);
    }
    if (!this._suppressStats) {
      this._stats.drawCalls++;
      if (mode === gl.TRIANGLES) {
        this._stats.triangles += Math.floor(count / 3) * (item.instanceCount ?? 1);
      }
    }
  }
  private _drawInstanced(mode: number, count: number, indexType: number, instances: number): void {
    const gl = this._gl;
    if (this._wrapper.isWebGL2) {
      const gl2 = gl as WebGL2RenderingContext;
      if (indexType !== 0) gl2.drawElementsInstanced(mode, count, indexType, 0, instances);
      else gl2.drawArraysInstanced(mode, 0, count, instances);
    } else if (this._instancingExt) {
      const ext = this._instancingExt;
      if (indexType !== 0) ext.drawElementsInstancedANGLE(mode, count, indexType, 0, instances);
      else ext.drawArraysInstancedANGLE(mode, 0, count, instances);
    }
  }
  private _bindMaterialTextures(program: ShaderProgram, material: Material): void {
    const gl = this._gl;
    const white = DefaultTextures.white(this._gl, this._wrapper.isWebGL2);
    const normal = material.normalTexture as Texture | undefined;
    const entries: Array<[string, number, Texture]> = [
      ['uBaseColorTexture', 0, (material.baseColorTexture as Texture | undefined) ?? white],
      ['uNormalTexture', 1, normal ?? DefaultTextures.flatNormal(this._gl, this._wrapper.isWebGL2)],
      ['uMetallicRoughnessTexture', 2, (material.metallicRoughnessTexture as Texture | undefined) ?? white],
      ['uEmissiveTexture', 3, (material.emissiveTexture as Texture | undefined) ?? white]
    ];
    for (const [name, unit, texture] of entries) {
      const location = program.getUniformLocation(name);
      if (!location) continue;
      texture.bind(unit);
      gl.uniform1i(location, unit);
    }
    const transform = program.getUniformLocation('uBaseColorTextureTransform');
    const value = material.baseColorTextureTransform;
    if (transform) {
      gl.uniform4f(transform, value?.[0] ?? 1, value?.[1] ?? 1, value?.[2] ?? 0, value?.[3] ?? 0);
    }
    const rotation = program.getUniformLocation('uBaseColorTextureRotation');
    if (rotation) gl.uniform1f(rotation, value?.[4] ?? 0);
  }
  private _applyMaterialState(material: Material): void {
    const gl = this._gl;
    if (material.depthTest) gl.enable(gl.DEPTH_TEST);
    else gl.disable(gl.DEPTH_TEST);
    gl.depthMask(material.depthWrite);
    if (material.side === 'double') {
      gl.disable(gl.CULL_FACE);
    } else {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(material.side === 'front' ? gl.BACK : gl.FRONT);
    }
    if (material.transparent) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    } else {
      gl.disable(gl.BLEND);
    }
  }
  private _computeNormalMatrix(modelMatrix: Float32Array, out: Float32Array): void {
    const m = modelMatrix;
    const a00 = m[0], a01 = m[1], a02 = m[2];
    const a10 = m[4], a11 = m[5], a12 = m[6];
    const a20 = m[8], a21 = m[9], a22 = m[10];
    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    let det = a00 * b01 + a01 * b11 + a02 * b21;
    if (Math.abs(det) < 1e-8) {
      out[0] = 1; out[1] = 0; out[2] = 0;
      out[3] = 0; out[4] = 1; out[5] = 0;
      out[6] = 0; out[7] = 0; out[8] = 1;
      return;
    }
    det = 1 / det;
    out[0] = b01 * det;
    out[1] = b11 * det;
    out[2] = b21 * det;
    out[3] = (-a22 * a01 + a02 * a21) * det;
    out[4] = (a22 * a00 - a02 * a20) * det;
    out[5] = (-a21 * a00 + a01 * a20) * det;
    out[6] = (a12 * a01 - a02 * a11) * det;
    out[7] = (-a12 * a00 + a02 * a10) * det;
    out[8] = (a11 * a00 - a01 * a10) * det;
  }
  private _getGPUGeometry(geometry: Geometry): GPUGeometry | null {
    let gpu = this._geometryCache.get(geometry);
    if (!gpu || gpu.disposed) {
      gpu = new GPUGeometry(
        this._gl,
        geometry,
        this._wrapper.isWebGL2,
        this._vaoExt
      );
      this._geometryCache.set(geometry, gpu);
      this._liveGeometry.add(gpu);
    }
    return gpu;
  }
  private _getProgram(material: Material, hasVertexColor = false): ShaderProgram | null {
    const defines: string[] = [];
    if (material.side === 'double') defines.push('USE_DOUBLE_SIDE');
    if (material.alphaMode === 'mask') defines.push('ALPHA_MASK');
    if (material.baseColorTexture) defines.push('USE_BASE_COLOR_TEXTURE');
    if (material.normalTexture) defines.push('USE_NORMAL_MAP');
    if (material.metallicRoughnessTexture) defines.push('USE_METALLIC_ROUGHNESS_TEXTURE');
    if (material.emissiveTexture) defines.push('USE_EMISSIVE_TEXTURE');
    if (hasVertexColor) defines.push('USE_VERTEX_COLOR');
    if (this._shadowActiveThisFrame && material.receiveShadow !== false) {
      defines.push('USE_SHADOWS');
    }
    if (this._ssaoActiveThisFrame) {
      defines.push('USE_SSAO');
    }
    const base = material.type === 'pointcloud'
      ? 'pointcloud'
      : material.type === 'unlit' || material.type === 'wireframe'
        ? 'unlit'
        : material.type === 'overlay'
        ? 'overlay'
        : material.type === 'xray'
          ? 'xray'
          : material.type === 'normal'
            ? 'normal'
            : material.type === 'algorithm'
              ? 'algorithm'
              : material.type === 'roughcast'
                ? 'roughcast'
                : 'standard';
    const key = `${base}|${defines.join(',')}`;
    let program = this._programs.get(key);
    if (!program) {
      const src = ShaderLib[base];
      program = new ShaderProgram(this._gl, src.vertex, src.fragment, defines);
      if (program.errorLog) {
        console.error(`[Nova3D] shader 变体 "${key}" 创建失败: ${program.errorLog}`);
      }
      this._programs.set(key, program);
    }
    return program;
  }
  createTexture(): Texture {
    return new Texture(this._gl, this._wrapper.isWebGL2);
  }
  disposeGeometry(geometry: Geometry): void {
    const gpu = this._geometryCache.get(geometry);
    if (gpu) {
      gpu.dispose();
      this._liveGeometry.delete(gpu);
      this._geometryCache.delete(geometry);
    }
  }
  disposeMaterial(_material: Material): void {
  }
  disposeAll(): void {
    this._subscriptions.dispose();
    for (const gpu of this._liveGeometry) gpu.dispose();
    this._liveGeometry.clear();
    this._geometryCache = new WeakMap();
    for (const p of this._programs.values()) p.dispose();
    this._programs.clear();
    this._disposeAuxResources();
    DefaultTextures.dispose();
    this._currentProgram = null;
    this._initialized = false;
  }
  private _disposeAuxResources(): void {
    for (const t of this._shadowTargets) t.dispose();
    this._shadowTargets.length = 0;
    for (const slot of ['_ssaoDepth', '_ssaoNormal', '_ssaoAO', '_ssaoAOBlur'] as const) {
      const target = this[slot] as GLRenderTarget | null;
      if (target) {
        target.dispose();
        this[slot] = null;
      }
    }
    if (this._reflectionTarget) {
      this._reflectionTarget.dispose();
      this._reflectionTarget = null;
    }
    for (const program of this._auxPrograms.values()) program.dispose();
    this._auxPrograms.clear();
    this._quadGeometry = null;
  }
}
function norm3(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}
function cross3(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function worldTranslation(m: Float32Array): [number, number, number] {
  return [m[12], m[13], m[14]];
}