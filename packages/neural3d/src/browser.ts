export { Tensor, tensor } from './tensor/Tensor';
export { TextTo3DModel, type TextModelConfig } from './models/textModel';
export { ImageTo3DModel, type ImageModelConfig } from './models/imageModel';
export { decodeShapeCode, SHAPE_TYPES, type ShapeSpec, type ShapePart, type ShapeType } from './models/shapeSpec';
export { encodeText, MAX_TOKENS, keywordColor, keywordScale } from './data/text';
export { specToGLB, specToMesh } from './geometry/pipeline';
export {
  refineShapeSpec, surfaceDetailMesh, refineGeometry,
  stepDdpdm, createDdpdmState, fuseParticles, splitDomain, logicalBits,
  DDPDM_C0, DDPDM_K_DENOM,
  DEFAULT_PART_DOMAIN_PARAMS, DEFAULT_SURFACE_PARAMS,
} from './geometry/ddpdmField';
export type {
  DdpdmParticle, DdpdmParams, DdpdmState, DdpdmDiagnostics, DdpdmBit,
  DdpdmRefineOptions, DdpdmRefineResult, DdpdmRefineDiagnostics,
} from './geometry/ddpdmField';
export { IMG_SIZE, IMG_CHANNELS } from './data/constants';
export type { GLBResult } from './geometry/glb';
