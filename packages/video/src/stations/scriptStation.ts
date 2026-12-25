import type {
  ActorPlacement,
  CameraMotion,
  EffectInstance,
  PropPlacement,
  ScriptLine,
  ScriptLineKind,
  ScriptScene,
  Screenplay,
  Shot,
  ShotSize,
  Vec3Tuple
} from '../model/types';
import { ensureActor, ensureProp, makeCameraShot, makeLightingRig, presetForTime } from '../model/defaults';
import { deriveBlockingKeys } from '../operators/blocking';
import { secToFrames, stableHash } from '../operators/time';
import { createSceneAsset } from './sceneStation';
import { emit, log, type StationContext } from './context';
export interface ScriptParseOptions {
  fps?: number;
  id?: string;
  title?: string;
  logline?: string;
}
const HEADING = /^(INT|EXT|内景|外景)[./．\s：:]+(.+)$/i;
const DIALOGUE = /^([^\s:：]{1,14})[：:]\s*(.+)$/;
const TRANSITION = /^(CUT TO|FADE IN|FADE OUT|DISSOLVE|切至|淡入|淡出|转场)/i;
function durationFor(kind: ScriptLineKind, text: string, fps: number): number {
  if (kind === 'dialogue') return secToFrames(Math.max(0.8, text.length / 4.2), fps);
  if (kind === 'action') return secToFrames(Math.max(1.4, text.length / 12), fps);
  if (kind === 'heading') return secToFrames(0.6, fps);
  if (kind === 'transition') return secToFrames(0.5, fps);
  return secToFrames(0.4, fps);
}
export function parseScreenplay(text: string, options: ScriptParseOptions = {}): Screenplay {
  const fps = options.fps ?? 24;
  const lines = text.split(/\r?\n/);
  const scenes: ScriptScene[] = [];
  let current: ScriptScene | undefined;
  let logline = options.logline ?? '';
  let cursor = 0;
  const pushLine = (kind: ScriptLineKind, content: string, actorName?: string): void => {
    if (!current) {
      current = {
        id: 'scene-001',
        slug: '场景 1',
        location: '室内',
        timeOfDay: '日',
        synopsis: '',
        lines: [],
        duration: 0
      };
      scenes.push(current);
    }
    const line: ScriptLine = {
      id: `line-${current.id}-${current.lines.length + 1}`,
      kind,
      text: content,
      actorId: actorName,
      start: cursor,
      duration: durationFor(kind, content, fps)
    };
    current.lines.push(line);
    cursor += line.duration;
    current.duration = cursor;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      if (!logline) logline = line.replace(/^#+\s*/, '');
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      const slugParts = heading[2].split(/\s+[-—–]\s+/);
      const location = slugParts[0].trim() || '室内';
      const timeOfDay = slugParts[1]?.trim() ?? '日';
      const id = `scene-${String(scenes.length + 1).padStart(3, '0')}`;
      current = { id, slug: line, location, timeOfDay, synopsis: '', lines: [], duration: 0 };
      scenes.push(current);
      cursor = 0;
      pushLine('heading', line);
      continue;
    }
    if (TRANSITION.test(line)) {
      pushLine('transition', line);
      continue;
    }
    const dialogue = DIALOGUE.exec(line);
    if (dialogue) {
      pushLine('dialogue', dialogue[2].trim(), dialogue[1].trim());
      continue;
    }
    pushLine('action', line);
  }
  if (scenes.length === 0) {
    scenes.push({ id: 'scene-001', slug: '场景 1', location: '室内', timeOfDay: '日', synopsis: '', lines: [], duration: 0 });
  }
  for (const scene of scenes) {
    const firstAction = scene.lines.find((line) => line.kind === 'action');
    scene.synopsis = firstAction?.text ?? scene.slug;
  }
  return {
    id: options.id ?? 'script-001',
    title: options.title ?? '未命名影片',
    logline,
    scenes
  };
}
function shotSizeFor(kind: ScriptLineKind, index: number): ShotSize {
  if (kind === 'heading') return index === 0 ? 'establishing' : 'wide';
  if (kind === 'dialogue') return index % 3 === 0 ? 'close' : 'medium';
  if (kind === 'transition') return 'wide';
  return index % 2 === 0 ? 'medium' : 'insert';
}
function motionFor(size: ShotSize, hash: number): CameraMotion {
  if (size === 'establishing') return 'orbit';
  if (size === 'insert') return 'dolly';
  if (size === 'wide') return hash % 3 === 0 ? 'truck' : 'static';
  return hash % 5 === 0 ? 'handheld' : 'static';
}
export function generateShots(screenplay: Screenplay, fps: number): Shot[] {
  const shots: Shot[] = [];
  let globalIndex = 0;
  for (const scene of screenplay.scenes) {
    const total = scene.lines.length;
    for (let i = 0; i < total; i++) {
      const line = scene.lines[i];
      const hash = stableHash(`${scene.id}-${line.id}`);
      const size = shotSizeFor(line.kind, i);
      const camera = makeCameraShot(hash, size);
      camera.motion = motionFor(size, hash);
      camera.motionSpeed = 0.8 + (hash % 4) * 0.1;
      const actorName = line.actorId ?? '主角';
      const actorId = actorName.startsWith('actor-')
        ? actorName
        : `actor-${stableHash(actorName).toString(16).slice(0, 6)}`;
      const actors: ActorPlacement[] = [];
      if (line.kind === 'dialogue') {
        const speakers = Array.from(new Set(
          scene.lines.filter((item) => item.kind === 'dialogue').map((item) => item.actorId ?? '主角')
        ));
        speakers.forEach((name, index) => {
          const id = name.startsWith('actor-')
            ? name
            : `actor-${stableHash(name).toString(16).slice(0, 6)}`;
          actors.push({
            actorId: id,
            entry: 0,
            exit: line.duration,
            blocking: deriveBlockingKeys(0, line.duration, index, speakers.length, id === actorId),
            heldProps: []
          });
        });
      } else {
        actors.push({
          actorId,
          entry: 0,
          exit: line.duration,
          blocking: deriveBlockingKeys(0, line.duration, 0, 1, false),
          heldProps: []
        });
      }
      const props: PropPlacement[] = [];
      if (line.kind === 'action' && hash % 2 === 0) {
        const position: Vec3Tuple = [((hash % 5) - 2) * 0.7, 0.7, -0.6];
        props.push({ propId: `prop-${String((hash % 3) + 1).padStart(3, '0')}`, position });
      }
      const effects: EffectInstance[] = [];
      if (globalIndex === 0) {
        effects.push({ id: 'effect-fade-in', type: 'fadeIn', start: 0, duration: Math.min(12, line.duration), intensity: 1 });
      }
      if (i === total - 1 && scene === screenplay.scenes[screenplay.scenes.length - 1]) {
        effects.push({ id: 'effect-fade-out', type: 'fadeOut', start: Math.max(0, line.duration - 12), duration: 12, intensity: 1 });
      }
      if (line.kind === 'dialogue' && hash % 4 === 0) {
        effects.push({ id: `effect-grade-${hash}`, type: 'colorGrade', start: 0, duration: line.duration, intensity: 0.6, params: { temperature: 8, saturation: 1.06, contrast: 1.04 } });
      }
      shots.push({
        id: `shot-${String(globalIndex + 1).padStart(3, '0')}`,
        sceneId: scene.id,
        scriptLineIds: [line.id],
        size,
        start: 0,
        duration: Math.max(Math.round(fps / 2), line.duration),
        camera,
        lighting: makeLightingRig(presetForTime(scene.timeOfDay)),
        actors,
        props,
        effects,
        transitionOut: { id: `transition-${globalIndex + 1}`, type: i === total - 1 ? 'dissolve' : 'cut', duration: i === total - 1 ? 8 : 0 },
        notes: ''
      });
      globalIndex++;
    }
  }
  return shots;
}
export class ScriptStation {
  constructor(private readonly ctx: StationContext) {}
  parse(text: string): Screenplay {
    const screenplay = parseScreenplay(text, { fps: this.ctx.project.fps, title: this.ctx.project.title });
    this.ctx.project.screenplay = screenplay;
    emit(this.ctx, 'script:parsed', { scenes: screenplay.scenes.length, lines: screenplay.scenes.reduce((sum, scene) => sum + scene.lines.length, 0) });
    log(this.ctx, 'info', `脚本台：解析 ${screenplay.scenes.length} 场 / ${screenplay.scenes.reduce((sum, scene) => sum + scene.lines.length, 0)} 行`);
    return screenplay;
  }
  stage(text: string): Shot[] {
    const screenplay = this.parse(text);
    this.ctx.project.scenes = [];
    for (const scene of screenplay.scenes) {
      const created = createSceneAsset(scene.location, scene.timeOfDay, stableHash(scene.id) % 100);
      this.ctx.project.scenes.push(created);
      scene.id = created.id;
    }
    for (const actorName of Array.from(new Set(
      screenplay.scenes.flatMap((scene) => scene.lines
        .filter((line) => line.kind === 'dialogue')
        .map((line) => line.actorId ?? '主角'))
    ))) {
      const actor = ensureActor(this.ctx.project, actorName);
      for (const scene of screenplay.scenes) {
        for (const line of scene.lines) {
          if (line.kind === 'dialogue' && (line.actorId ?? '主角') === actorName) {
            line.actorId = actor.id;
          }
        }
      }
    }
    ensureActor(this.ctx.project, '主角');
    for (const name of ['道具箱', '文件', '台灯']) ensureProp(this.ctx.project, name);
    const shots = generateShots(screenplay, this.ctx.project.fps);
    const fallbackActor = this.ctx.project.actors.find((actor) => actor.name === '主角') ?? this.ctx.project.actors[0];
    for (const shot of shots) {
      shot.actors.forEach((placement) => {
        const exists = this.ctx.project.actors.some((item) => item.id === placement.actorId);
        if (!exists && fallbackActor) placement.actorId = fallbackActor.id;
      });
      emit(this.ctx, 'shot:created', { shot, index: this.ctx.project.shots.length });
    }
    this.ctx.project.shots = shots;
    return shots;
  }
}
