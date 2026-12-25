export type Vec3Tuple = [number, number, number];
export type Frame = number;
export interface AssetRef {
  id: string;
  name: string;
  kind: 'scene' | 'image' | 'audio' | 'model' | 'font' | 'prop';
  path?: string;
  tags?: string[];
}
export type PrimitiveShape = 'box' | 'sphere' | 'cylinder' | 'cone' | 'plane' | 'capsule';
export interface ScenePrimitive {
  id: string;
  shape: PrimitiveShape;
  position: Vec3Tuple;
  scale: Vec3Tuple;
  rotation?: Vec3Tuple;
  color: string;
  emissive?: number;
}
export interface SceneAsset extends AssetRef {
  kind: 'scene';
  location: string;
  timeOfDay: string;
  palette: string[];
  geometry: ScenePrimitive[];
  duration: Frame;
}
export interface Actor {
  id: string;
  name: string;
  role: string;
  archetype: 'lead' | 'support' | 'extra' | 'creature';
  height: number;
  color: string;
  accentColor: string;
  traits: string[];
}
export interface Prop {
  id: string;
  name: string;
  shape: PrimitiveShape;
  color: string;
  size: Vec3Tuple;
  owner?: string;
  tags?: string[];
}
export type ScriptLineKind = 'heading' | 'action' | 'dialogue' | 'transition' | 'note';
export interface ScriptLine {
  id: string;
  kind: ScriptLineKind;
  text: string;
  actorId?: string;
  start: Frame;
  duration: Frame;
}
export interface ScriptScene {
  id: string;
  slug: string;
  location: string;
  timeOfDay: string;
  synopsis: string;
  lines: ScriptLine[];
  duration: Frame;
}
export interface Screenplay {
  id: string;
  title: string;
  logline: string;
  scenes: ScriptScene[];
}
export type ShotSize = 'establishing' | 'wide' | 'medium' | 'close' | 'insert' | 'over-shoulder';
export type CameraMotion = 'static' | 'pan' | 'tilt' | 'dolly' | 'truck' | 'crane' | 'orbit' | 'handheld';
export interface CameraKeyframe {
  frame: Frame;
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov?: number;
  roll?: number;
}
export interface CameraRig {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  roll: number;
  motion: CameraMotion;
  motionSpeed: number;
  keyframes: CameraKeyframe[];
}
export interface LightSpec {
  id: string;
  type: 'key' | 'fill' | 'rim' | 'practical';
  color: string;
  intensity: number;
  position: Vec3Tuple;
}
export type LightingPreset = 'three-point' | 'daylight' | 'night' | 'golden-hour' | 'studio' | 'dramatic';
export interface LightingRig {
  preset: LightingPreset;
  ambient: number;
  ambientColor: string;
  key: LightSpec;
  fill?: LightSpec;
  rim?: LightSpec;
  practicals: LightSpec[];
  flicker: number;
}
export type ActorPose = 'idle' | 'walk' | 'sit' | 'point' | 'act' | 'exit';
export interface BlockingKeyframe {
  frame: Frame;
  position: Vec3Tuple;
  facing?: number;
  pose?: ActorPose;
}
export interface ActorPlacement {
  actorId: string;
  entry: Frame;
  exit: Frame;
  blocking: BlockingKeyframe[];
  heldProps: string[];
}
export interface PropPlacement {
  propId: string;
  position: Vec3Tuple;
  rotation?: Vec3Tuple;
  scale?: Vec3Tuple;
  motion?: { from: Vec3Tuple; to: Vec3Tuple; start: Frame; duration: Frame };
}
export type EffectType =
  | 'fadeIn' | 'fadeOut' | 'flash' | 'vignette'
  | 'grain' | 'colorGrade' | 'shake' | 'iris' | 'blur';
export interface EffectInstance {
  id: string;
  type: EffectType;
  start: Frame;
  duration: Frame;
  intensity: number;
  params?: Record<string, number | string>;
}
export type TransitionType = 'cut' | 'dissolve' | 'fade' | 'wipe';
export interface Transition {
  id: string;
  type: TransitionType;
  duration: Frame;
}
export interface Shot {
  id: string;
  sceneId: string;
  scriptLineIds: string[];
  size: ShotSize;
  start: Frame;
  duration: Frame;
  camera: CameraRig;
  lighting: LightingRig;
  actors: ActorPlacement[];
  props: PropPlacement[];
  effects: EffectInstance[];
  transitionOut: Transition;
  notes: string;
}
export type TrackKind = 'video' | 'vfx' | 'title' | 'audio';
export interface Clip {
  id: string;
  shotId: string;
  label?: string;
  track: TrackKind;
  start: Frame;
  duration: Frame;
  sourceIn: Frame;
  transitionIn?: Transition;
  transitionOut?: Transition;
  enabled: boolean;
  effectIds: string[];
}
export interface Track {
  id: string;
  kind: TrackKind;
  clips: Clip[];
  locked: boolean;
  muted: boolean;
}
export interface Timeline {
  fps: number;
  duration: Frame;
  tracks: Track[];
}
export interface BudgetLine {
  id: string;
  category: 'cast' | 'crew' | 'location' | 'props' | 'lighting' | 'render' | 'post';
  label: string;
  amount: number;
  note: string;
}
export interface CrewMember {
  id: string;
  role: string;
  name: string;
  rate: number;
  days: number;
}
export interface ScheduleItem {
  id: string;
  day: number;
  sceneId: string;
  callTime: string;
  wrapTime: string;
  location: string;
  note: string;
}
export interface ProductionPlan {
  title: string;
  director: string;
  producer: string;
  crew: CrewMember[];
  schedule: ScheduleItem[];
  budget: BudgetLine[];
  contingency: number;
}
export type RenderQuality = 'draft' | 'preview' | 'final';
export interface RenderSettings {
  width: number;
  height: number;
  fps: number;
  startFrame: Frame;
  endFrame: Frame;
  quality: RenderQuality;
  samples: number;
  outputDir: string;
  writeFrames: boolean;
}
export interface RenderReport {
  frames: number;
  skipped: number;
  elapsedMs: number;
  warnings: string[];
  outputFiles: string[];
}
export type ContainerFormat = 'avi' | 'frames' | 'ffmpeg';
export interface ExportReport {
  container: ContainerFormat;
  frameCount: number;
  videoPath?: string;
  manifestPath: string;
  playerPath: string;
  totalBytes: number;
  ffmpegCommand?: string;
  warnings: string[];
}
export interface VideoProject {
  id: string;
  title: string;
  version: number;
  fps: number;
  resolution: [number, number];
  screenplay: Screenplay;
  scenes: SceneAsset[];
  actors: Actor[];
  props: Prop[];
  shots: Shot[];
  timeline: Timeline;
  production: ProductionPlan;
}
