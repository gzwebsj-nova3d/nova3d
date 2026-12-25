import type { ContainerFormat, ExportReport, RenderSettings, VideoProject } from '../model/types';
import { MemoryStorage, createEmptyProject, type VideoStorage } from '../model/defaults';
import { createVideoEventBus, type VideoEventBus, type VideoEvents } from '../control/events';
import { ActorStation } from '../stations/actorStation';
import { BlockingStation } from '../stations/blockingStation';
import { CameraStation } from '../stations/cameraStation';
import { DirectorDesk, type DirectorCue } from '../stations/directorDesk';
import { EditStation } from '../stations/editStation';
import { ExportStation } from '../stations/exportStation';
import { LightingStation } from '../stations/lightingStation';
import { ProducerDesk } from '../stations/producerDesk';
import { PropStation } from '../stations/propStation';
import { RenderStation } from '../stations/renderStation';
import { SceneStation } from '../stations/sceneStation';
import { ScriptStation } from '../stations/scriptStation';
import { VfxStation } from '../stations/vfxStation';
import type { Subscription } from '@nova3d/core';
export interface VideoEngineOptions {
  project?: VideoProject;
  storage?: VideoStorage;
  bus?: VideoEventBus;
  seed?: number;
}
export interface ProduceOptions {
  title?: string;
  script?: string;
  fps?: number;
  width?: number;
  height?: number;
  frames?: number;
  container?: ContainerFormat;
  outputDir?: string;
  director?: string;
  producer?: string;
  writeFrames?: boolean;
}
export interface ProduceResult {
  project: VideoProject;
  cues: DirectorCue[];
  plan: string;
  exportReport: ExportReport;
  warnings: string[];
}
export class VideoEngine {
  readonly bus: VideoEventBus;
  readonly storage: VideoStorage;
  readonly seed: number;
  readonly script: ScriptStation;
  readonly actors: ActorStation;
  readonly props: PropStation;
  readonly scenes: SceneStation;
  readonly blocking: BlockingStation;
  readonly camera: CameraStation;
  readonly lighting: LightingStation;
  readonly vfx: VfxStation;
  readonly edit: EditStation;
  readonly director: DirectorDesk;
  readonly producer: ProducerDesk;
  readonly render: RenderStation;
  readonly export: ExportStation;
  private _project: VideoProject;
  constructor(options: VideoEngineOptions = {}) {
    this.bus = options.bus ?? createVideoEventBus();
    this.storage = options.storage ?? new MemoryStorage();
    this.seed = options.seed ?? 20261203;
    this._project = options.project ?? createEmptyProject();
    const engine = this;
    const ctx: import('../stations/context').StationContext = {
      bus: this.bus,
      get project(): VideoProject { return engine._project; }
    };
    this.script = new ScriptStation(ctx);
    this.actors = new ActorStation(ctx);
    this.props = new PropStation(ctx);
    this.scenes = new SceneStation(ctx);
    this.blocking = new BlockingStation(ctx);
    this.camera = new CameraStation(ctx);
    this.lighting = new LightingStation(ctx);
    this.vfx = new VfxStation(ctx);
    this.edit = new EditStation(ctx);
    this.director = new DirectorDesk(ctx);
    this.producer = new ProducerDesk(ctx);
    this.render = new RenderStation(ctx);
    this.export = new ExportStation(ctx);
    this.bus.emit('project:loaded', this._project);
  }
  get project(): VideoProject {
    return this._project;
  }
  load(project: VideoProject): this {
    this._project = project;
    this.bus.emit('project:loaded', project);
    return this;
  }
  on<K extends keyof VideoEvents>(type: K, listener: (payload: VideoEvents[K]) => void): Subscription {
    return this.bus.on(type, listener);
  }
  settings(options: ProduceOptions = {}): RenderSettings {
    const fps = options.fps ?? this._project.fps;
    const [width, height] = this._project.resolution;
    const total = Math.max(1, this._project.timeline.duration);
    const frames = Math.max(1, options.frames ?? total);
    return {
      width: options.width ?? width,
      height: options.height ?? height,
      fps,
      startFrame: 1,
      endFrame: frames,
      quality: 'preview',
      samples: this.seed,
      outputDir: options.outputDir ?? 'output/video',
      writeFrames: options.writeFrames ?? true
    };
  }
  async produce(options: ProduceOptions = {}): Promise<ProduceResult> {
    if (options.title) {
      this._project.title = options.title;
      this._project.screenplay.title = options.title;
      this._project.production.title = options.title;
    }
    if (options.director || options.producer) {
      this.director.setCredits(options.director ?? this._project.production.director, options.producer ?? this._project.production.producer);
    }
    if (options.script) {
      this.script.stage(options.script);
    } else if (this._project.shots.length > 0) {
      this.edit.rebuild();
    }
    if (options.fps) this._project.fps = options.fps;
    this.director.autoDirect();
    this.producer.buildPlan();
    const cues = this.director.cues();
    const settings = this.settings(options);
    const exportReport = await this.export.export(this._project, settings, this.storage, options.container ?? 'avi');
    return {
      project: this._project,
      cues,
      plan: this.producer.report(),
      exportReport,
      warnings: exportReport.warnings
    };
  }
  static fromScript(text: string, options: VideoEngineOptions & { title?: string } = {}): VideoEngine {
    const project = options.project ?? createEmptyProject({ title: options.title });
    const engine = new VideoEngine({ ...options, project });
    engine.script.stage(text);
    return engine;
  }
}
