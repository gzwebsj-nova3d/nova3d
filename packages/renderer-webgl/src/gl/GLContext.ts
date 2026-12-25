export type GLContext = WebGLRenderingContext | WebGL2RenderingContext;
export interface GLContextWrapper {
  gl: GLContext;
  gl2: WebGL2RenderingContext | null;
  isWebGL2: boolean;
  canvas: any;
  lost: boolean;
}
export interface GLConstants {
  [key: string]: number;
}
export const ATTRIB_TYPE: Record<string, { glType: number; bytes: number }> = {
  float32: { glType: 0x1406            , bytes: 4 },
  uint16: { glType: 0x1403                     , bytes: 2 },
  uint32: { glType: 0x1405                   , bytes: 4 },
  uint8: { glType: 0x1401                    , bytes: 1 },
  int16: { glType: 0x1402            , bytes: 2 },
  int8: { glType: 0x1400           , bytes: 1 }
};
export function typedArrayToGLType(data: ArrayBufferView): { glType: number; bytes: number } {
  if (data instanceof Float32Array) return ATTRIB_TYPE.float32;
  if (data instanceof Uint16Array) return ATTRIB_TYPE.uint16;
  if (data instanceof Uint32Array) return ATTRIB_TYPE.uint32;
  if (data instanceof Uint8Array || data instanceof Uint8ClampedArray) return ATTRIB_TYPE.uint8;
  if (data instanceof Int16Array) return ATTRIB_TYPE.int16;
  if (data instanceof Int8Array) return ATTRIB_TYPE.int8;
  return ATTRIB_TYPE.float32;
}