import type { Rect } from '../math';
import type { Camera } from './Camera';
import type { Geometry } from './Geometry';
import type { Material } from './Material';
export interface RenderStats {
  drawCalls: number;
  triangles: number;
  culled: number;
  gpuObjects: number;
  frameTimeMs: number;
}
export interface DrawItem {
  geometry: Geometry;
  material: Material;
  worldMatrix: Float32Array;
  depth: number;
  renderOrder: number;
  instanceCount?: number;
}
export interface ResolvedLight {
  type: 'directional' | 'point' | 'ambient';
  color: { r: number; g: number; b: number };
  intensity: number;
  direction: { x: number; y: number; z: number };
  position: { x: number; y: number; z: number };
  range: number;
  decay: number;
  castShadow: boolean;
}
export interface RenderFrame {
  camera: Camera;
  lights: ResolvedLight[];
  items: DrawItem[];
  clearColor: { r: number; g: number; b: number; a: number } | null;
  width: number;
  height: number;
  pixelRatio: number;
}
export interface IRenderer {
  readonly backendName: string;
  readonly initialized: boolean;
  readonly capabilities: RendererCapabilities;
  init(options: RendererInitOptions): boolean;
  resize(width: number, height: number, pixelRatio: number): void;
  render(frame: RenderFrame): void;
  disposeGeometry(geometry: Geometry): void;
  disposeMaterial(material: Material): void;
  disposeAll(): void;
  readonly stats: RenderStats;
  setScissor(rect: Rect | null): void;
}
export type GPUPreference = 'high-performance' | 'low-power' | 'default';
export type GPUKind = 'discrete' | 'integrated' | 'software' | 'unknown';
export interface GPUInfo {
  vendor: string;
  renderer: string;
  unmasked: boolean;
  software: boolean;
  kind?: GPUKind;
}
export interface RendererCapabilities {
  glVersion: 1 | 2 | 0;
  maxTextureSize: number;
  maxVertexAttributes: number;
  floatTextures: boolean;
  vertexArrayObjects: boolean;
  instancing: boolean;
  uint32Indices: boolean;
  gpu?: GPUInfo;
}
export interface RendererInitOptions {
  canvas: any;
  context?: any;
  preferWebGL2?: boolean;
  antialias?: boolean;
  preserveDrawingBuffer?: boolean;
  alpha?: boolean;
  logarithmicDepth?: boolean;
  maxPixelRatio?: number;
  powerPreference?: GPUPreference;
}
export type RendererFactory = (options: RendererInitOptions) => IRenderer;