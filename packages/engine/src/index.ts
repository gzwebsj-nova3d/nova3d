export { Engine, createEngine, type EngineOptions, type EngineEvents, type UpdateCallback } from './control/Engine';
export { World } from './control/World';
export {
  buildScene,
  buildNodeTree,
  type BuildReport,
  type SceneBuildOptions
} from './workflow/SceneBuilder';
export {
  validateSceneSpec,
  type SceneSpec,
  type SceneNode,
  type SceneGeometry,
  type SceneGeometryType,
  type SceneMaterial,
  type SceneLight,
  type SceneCamera,
  type SceneSpecValidation
} from './workflow/SceneSpec';
export {
  convertGeneratedScene,
  generatedSceneToSpec,
  projectSceneToMeshPool,
  type ScenePoolProjection,
  type GeneratedSceneLike,
  type GeneratedSceneObjectLike,
  type GeneratedSceneConversion,
  type GeneratedGeometryType,
  type GeneratedAnimationType,
  type GeneratedVec3
} from './workflow/adapters';
export { RenderCollector } from './pipeline/RenderCollector';
export {
  installXiaomoVmm,
  isXiaomoVmmInstalled,
  shutdownXiaomoVmm,
  assertXiaomoVmmInstalled,
  XIAOMO_VMM_REQUIRED_MESSAGE,
  XIAOMO_VMM_PROTO_KEY,
  XIAOMO_VMM_PROTOTYPE_TARGET,
  type XiaomoVmmDriver
} from './control/xiaomoVmm';
export { OrbitControls, type OrbitControlsOptions, type CameraMotionMode } from './control/OrbitControls';
export {
  EditMesh,
  type EditMeshSnapshot,
  type EditFace,
  type EditEdge,
  type ExtrudeResult,
  selectCoplanarFaces,
  boundaryLoopOf,
  extrudeFaces,
  subdivideFaces,
  deleteFacesMesh,
  deleteVerticesMesh,
  applyTransformToVertices,
  weldVertices,
  recomputeNormals,
  rotateNormals
} from './mesh/editMesh';
export {
  MiniGameBridge,
  createMiniGameBridge,
  type MiniGameBridgeOptions,
  type MiniGameBridgeStats
} from './bridge/MiniGameBridge';
export * from '@nova3d/core';
export {
  createPlatform,
  detectPlatformKind,
  createMiniGamePlatform,
  WebPlatform,
  WeappPlatform,
  MiniGamePlatform,
  NullPlatform
} from '@nova3d/platform';
export { WebGLRenderer, ShaderLib, Texture, createWebGLRenderer } from '@nova3d/renderer-webgl';
