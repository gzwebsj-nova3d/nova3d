export { WebGLRenderer } from './WebGLRenderer';
export { detectGPUInfo } from './gl/GPUInfo';
export { ShaderProgram, ATTRIBUTE_SLOTS } from './gl/ShaderProgram';
export { GPUGeometry } from './gl/GPUGeometry';
export { Texture, DefaultTextures, type TextureOptions, type TextureFilter, type TextureWrap } from './gl/Texture';
export {
  ShaderLib,
  VERT_STANDARD,
  FRAG_STANDARD,
  VERT_UNLIT,
  FRAG_UNLIT,
  VERT_SKYBOX,
  FRAG_SKYBOX,
  type ShaderKey
} from './shaders/ShaderLib';
export {
  typedArrayToGLType,
  ATTRIB_TYPE,
  type GLContext,
  type GLContextWrapper
} from './gl/GLContext';
import { WebGLRenderer } from './WebGLRenderer';
import type { IRenderer, RendererInitOptions } from '@nova3d/core';
export function createWebGLRenderer(): (options: RendererInitOptions) => IRenderer {
  return (_options: RendererInitOptions) => new WebGLRenderer();
}