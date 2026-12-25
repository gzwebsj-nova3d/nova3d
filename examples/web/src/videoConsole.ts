import {
  MemoryStorage,
  VideoEngine,
  type Clip,
  type RenderSettings
} from '@nova3d/video';
import { createVideoStage, type StageSelection, type VideoStage } from './videoStage';
import { setupVideoHomeFeatures } from './videoHomeFeatures';
import { setupVideoPane } from './videoPane';
import { setupVideoLink, type VideoLink } from './videoLink';
import { setupVideoMotion, type VideoMotion } from './videoMotion';
function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`[video console] 缺少元素 #${id}`);
  return node as T;
}
const DEFAULT_SCRIPT = `# 霓虹夜巡：一桩消失的案卷
EXT. 旧城区街道 - 夜
雨后的街面映着招牌。侦探林从街角走入画面。
林：这案子今晚必须结。
同事周站在车旁，手里拿着一份文件。
周：可卷宗不见了。

INT. 侦探事务所 - 夜
台灯照着桌面。林把文件摊开。
林：看这里，时间戳被改过。
周：那我们就去现场。

EXT. 旧城区街道 - 黄昏
两人并肩走过长街。`;
const storage = new MemoryStorage();
const engine = new VideoEngine({ storage, seed: 7331 });
const canvas = el<HTMLCanvasElement>('video-canvas');
const ctx = canvas.getContext('2d');
const status = el<HTMLSpanElement>('video-status');
const logBox = el<HTMLDivElement>('video-log');
const timelineBox = el<HTMLDivElement>('video-timeline');
const frameLabel = el<HTMLSpanElement>('video-frame');
const downloadButton = el<HTMLButtonElement>('video-download');
let currentFrame = 1;
let aviBytes: Uint8Array | undefined;
let selectedClipId: string | undefined;
let tlBody: HTMLDivElement | undefined;
let tlPlayhead: HTMLDivElement | undefined;
let tlFrameChip: HTMLDivElement | undefined;
let tlInfo: HTMLSpanElement | undefined;
let scrubbing = false;
let clipDrag: {
  clipId: string;
  others: Array<{ id: string; start: number; duration: number }>;
  dragDuration: number;
  insertIdx: number;
  node: HTMLDivElement | null;
  body: HTMLDivElement;
} | undefined;
let scrubRaf = 0;
let pending2DFrame: number | undefined;
const TRACK_LABELS: Record<string, string> = { video: '视频', vfx: '特效', title: '字幕', audio: '音频' };
function findClip(clipId: string): { clip: Clip; trackId: string } | undefined {
  for (const track of engine.project.timeline.tracks) {
    const clip = track.clips.find((item) => item.id === clipId);
    if (clip) return { clip, trackId: track.id };
  }
  return undefined;
}
function clipLabel(clip: Clip): string {
  return clip.label ?? (clip.shotId ? clip.shotId.replace('shot-', 'S') : clip.id);
}
let stage: VideoStage | undefined;
let use3DView = true;
let quadOn = false;
let videoLink: VideoLink | undefined;
let videoMotion: VideoMotion | undefined;
try {
  setupVideoPane((message, level) => logLine(level ?? 'info', message));
  videoLink = setupVideoLink({
    getStage: () => stage,
    drawFrame,
    timelineDuration: () => engine.project.timeline.duration,
    log: (message, level) => logLine(level ?? 'info', message)
  });
  videoMotion = setupVideoMotion({
    getStage: () => stage,
    log: (message, level) => logLine(level ?? 'info', message)
  });
} catch (error: unknown) {
  logLine('error', `视频视窗初始化失败：${String(error)}`);
}
void createVideoStage('video-stage-3d').then((created) => {
  stage = created;
  (window as unknown as Record<string, unknown>).__videoStage = created;
  stage.refresh(engine.project, currentFrame);
  renderPickList();
  updatePanels();
  setupVideoHomeFeatures(created, (message, isError) => logLine(isError ? 'error' : 'info', message));
}).catch((error: unknown) => {
  console.error('[video console] 3D 舞台初始化失败', error);
  logBox.appendChild(Object.assign(document.createElement('div'), {
    className: 'error',
    textContent: `3D 舞台初始化失败：${String(error)}`
  }));
});
function setView(use3D: boolean): void {
  use3DView = use3D;
  el<HTMLCanvasElement>('video-stage-3d').hidden = !use3D;
  el<HTMLCanvasElement>('video-canvas').hidden = use3D;
  el<HTMLButtonElement>('video-view-3d').classList.toggle('toggled', use3D);
  el<HTMLButtonElement>('video-view-2d').classList.toggle('toggled', !use3D);
  el<HTMLElement>('hud').hidden = !use3D;
  if (use3D) {
    if (quadOn) stage?.setQuadView(true);
    stage?.refresh(engine.project, currentFrame);
  } else {
    stage?.setQuadView(false);
    drawFrame(currentFrame);
  }
  syncViewportInfo();
}
function syncViewportInfo(): void {
  const canvas = document.getElementById('video-stage-3d') as HTMLCanvasElement | null;
  const [w, h] = engine.project.resolution;
  const res = document.getElementById('vp-resolution');
  const fps = document.getElementById('vp-fps');
  const frame = document.getElementById('vp-frame');
  const view = document.getElementById('vp-view');
  if (res) res.textContent = `${w}×${h}`;
  if (fps) fps.textContent = `${engine.project.fps} fps`;
  if (frame) frame.textContent = String(currentFrame);
  if (view) view.textContent = use3DView ? '透视' : '成片';
  document.querySelectorAll<HTMLElement>('.vp-layer').forEach((node) => { node.hidden = !use3DView; });
  if (canvas && use3DView && canvas.width > 0) {
  }
}
function setFollow(enabled: boolean): void {
  stage?.setFollow(enabled);
  el<HTMLButtonElement>('video-follow').classList.toggle('toggled', enabled);
}
engine.on('log', ({ level, message }) => {
  const line = document.createElement('div');
  line.className = level === 'warn' ? 'warn' : level === 'error' ? 'error' : '';
  line.textContent = message;
  logBox.appendChild(line);
  logBox.scrollTop = logBox.scrollHeight;
});
function settings(): RenderSettings {
  const [width, height] = engine.project.resolution;
  return {
    width,
    height,
    fps: engine.project.fps,
    startFrame: 1,
    endFrame: Math.max(1, engine.project.timeline.duration),
    quality: 'preview',
    samples: engine.seed,
    outputDir: 'output/video/web',
    writeFrames: false
  };
}
function setText(id: string, text: string): void {
  el<HTMLPreElement>(id).textContent = text || '（暂无数据）';
}
function updatePlayhead(): void {
  const duration = Math.max(1, engine.project.timeline.duration);
  const pct = `${(Math.min(currentFrame, duration) / duration) * 100}%`;
  if (tlPlayhead) tlPlayhead.style.left = pct;
  if (tlFrameChip) {
    tlFrameChip.style.left = pct;
    tlFrameChip.textContent = `F${currentFrame}`;
  }
}
function drawFrame(frame: number): void {
  currentFrame = Math.max(1, Math.min(Math.max(1, engine.project.timeline.duration), frame));
  frameLabel.textContent = `帧 ${currentFrame} / ${engine.project.timeline.duration}`;
  syncViewportInfo();
  updatePlayhead();
  videoLink?.syncFrom3D(currentFrame);
  if (use3DView) {
    stage?.update(engine.project, currentFrame);
    return;
  }
  if (scrubbing) {
    pending2DFrame = currentFrame;
    if (!scrubRaf) {
      scrubRaf = requestAnimationFrame(() => {
        scrubRaf = 0;
        if (pending2DFrame !== undefined) render2DFrame(pending2DFrame);
        pending2DFrame = undefined;
      });
    }
    return;
  }
  render2DFrame(currentFrame);
}
function render2DFrame(frame: number): void {
  if (!ctx) return;
  if (engine.project.shots.length === 0) {
    ctx.fillStyle = '#0b0d13';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return;
  }
  const result = engine.render.frame(engine.project, frame, settings());
  const offscreen = document.createElement('canvas');
  offscreen.width = result.image.width;
  offscreen.height = result.image.height;
  const offCtx = offscreen.getContext('2d');
  if (!offCtx) return;
  offCtx.putImageData(new ImageData(new Uint8ClampedArray(result.image.data), offscreen.width, offscreen.height), 0, 0);
  ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);
}
function setSelectedClip(clipId: string | undefined): void {
  selectedClipId = clipId;
  if (tlBody) {
    for (const node of Array.from(tlBody.querySelectorAll<HTMLElement>('.tl-clip'))) {
      node.classList.toggle('selected', node.dataset.clipId === clipId);
    }
  }
  if (tlInfo) {
    const found = clipId ? findClip(clipId) : undefined;
    tlInfo.textContent = found
      ? `已选 ${clipLabel(found.clip)} · ${found.clip.start} → ${found.clip.start + found.clip.duration}（${found.clip.duration} 帧）`
      : '点击片段选中 · 拖动移动位置 · 拖标尺/空白区走帧';
  }
}
function splitAtPlayhead(): void {
  const duration = Math.max(1, engine.project.timeline.duration);
  const frame = Math.min(currentFrame, duration);
  let target = selectedClipId ? findClip(selectedClipId) : undefined;
  if (target && !(frame > target.clip.start && frame < target.clip.start + target.clip.duration)) {
    target = undefined;
  }
  if (!target) {
    for (const track of engine.project.timeline.tracks) {
      const clip = track.clips.find((item) => frame > item.start && frame < item.start + item.duration);
      if (clip) {
        target = { clip, trackId: track.id };
        break;
      }
    }
  }
  if (!target) {
    logLine('warn', '播放头处没有可分割的片段（需落在片段内部）');
    return;
  }
  const label = clipLabel(target.clip);
  engine.edit.split(target.clip.id, frame);
  const left = findClip(target.clip.id)?.clip;
  logLine('info', `分割 ${label} @帧 ${frame} → 左 ${left?.duration ?? 0} 帧 + 右片段`);
  updatePanels();
}
function logLine(level: 'info' | 'warn' | 'error', message: string): void {
  logBox.appendChild(Object.assign(document.createElement('div'), { className: level, textContent: message }));
  logBox.scrollTop = logBox.scrollHeight;
}
function frameFromPointer(event: PointerEvent, body: HTMLDivElement): number {
  const rect = body.getBoundingClientRect();
  const ratio = (event.clientX - rect.left) / Math.max(1, rect.width);
  const duration = Math.max(1, engine.project.timeline.duration);
  return Math.round(Math.min(1, Math.max(0, ratio)) * duration);
}
function drawTimeline(): void {
  const project = engine.project;
  const duration = Math.max(1, project.timeline.duration);
  timelineBox.replaceChildren();
  tlBody = undefined;
  tlPlayhead = undefined;
  tlFrameChip = undefined;
  tlInfo = undefined;
  const tools = document.createElement('div');
  tools.className = 'tl-tools';
  const splitButton = document.createElement('button');
  splitButton.className = 'action';
  splitButton.textContent = '✂ 播放头分割';
  splitButton.title = '在当前播放头位置把片段切成两段';
  splitButton.addEventListener('click', () => splitAtPlayhead());
  tools.appendChild(splitButton);
  const info = document.createElement('span');
  info.className = 'tl-info';
  tools.appendChild(info);
  timelineBox.appendChild(tools);
  tlInfo = info;
  if (project.timeline.tracks.every((track) => track.clips.length === 0)) {
    const empty = document.createElement('div');
    empty.className = 'tl-body empty';
    const hint = document.createElement('div');
    hint.className = 'tl-empty';
    hint.textContent = '时间轴为空：生成分镜后自动铺设轨道';
    empty.appendChild(hint);
    timelineBox.appendChild(empty);
    setSelectedClip(selectedClipId);
    return;
  }
  const body = document.createElement('div');
  body.className = 'tl-body';
  tlBody = body;
  const fps = Math.max(1, project.fps);
  const totalSec = duration / fps;
  let stepSec = 1;
  for (const candidate of [1, 2, 5, 10, 30, 60]) {
    stepSec = candidate;
    if (totalSec / candidate <= 16) break;
  }
  const ruler = document.createElement('div');
  ruler.className = 'tl-ruler';
  for (let sec = 0; sec * fps <= duration; sec += stepSec) {
    const tick = document.createElement('div');
    tick.className = 'tl-tick';
    tick.style.left = `${((sec * fps) / duration) * 100}%`;
    tick.textContent = `${sec}s · ${sec * fps}f`;
    ruler.appendChild(tick);
  }
  body.appendChild(ruler);
  for (const track of project.timeline.tracks) {
    if (track.clips.length === 0) continue;
    const row = document.createElement('div');
    row.className = 'tl-track';
    const label = document.createElement('div');
    label.className = 'tl-track-label';
    label.textContent = TRACK_LABELS[track.kind] ?? track.kind;
    row.appendChild(label);
    for (const clip of track.clips) {
      const node = document.createElement('div');
      node.className = `tl-clip ${track.kind}${clip.id === selectedClipId ? ' selected' : ''}${clip.enabled ? '' : ' disabled'}`;
      node.style.left = `${(clip.start / duration) * 100}%`;
      node.style.width = `calc(${(clip.duration / duration) * 100}% - 2px)`;
      node.textContent = `${clipLabel(clip)} ${clip.duration}f`;
      node.title = `${clipLabel(clip)} · ${clip.start} → ${clip.start + clip.duration} 帧（${clip.duration} 帧）`;
      node.dataset.clipId = clip.id;
      row.appendChild(node);
    }
    body.appendChild(row);
  }
  const playhead = document.createElement('div');
  playhead.className = 'tl-playhead';
  const chip = document.createElement('div');
  chip.className = 'tl-frame-chip';
  chip.textContent = `F${currentFrame}`;
  playhead.appendChild(chip);
  body.appendChild(playhead);
  tlPlayhead = playhead;
  tlFrameChip = chip;
  updatePlayhead();
  body.addEventListener('pointerdown', (event) => {
    if (!(event.target instanceof Element)) return;
    try {
      body.setPointerCapture(event.pointerId);
    } catch {
    }
    const clipNode = event.target.closest<HTMLElement>('.tl-clip');
    if (clipNode?.dataset.clipId) {
      const clipId = clipNode.dataset.clipId;
      const found = findClip(clipId);
      if (!found) return;
      setSelectedClip(clipId);
      const track = engine.project.timeline.tracks.find((item) => item.id === found.trackId);
      const others = (track?.clips ?? [])
        .filter((item) => item.id !== clipId)
        .sort((a, b) => a.start - b.start)
        .map((item) => ({ id: item.id, start: item.start, duration: item.duration }));
      clipDrag = {
        clipId,
        others,
        dragDuration: found.clip.duration,
        insertIdx: others.findIndex((item) => item.start > found.clip.start),
        node: clipNode instanceof HTMLDivElement ? clipNode : null,
        body
      };
      if (clipDrag.insertIdx < 0) clipDrag.insertIdx = others.length;
    } else {
      scrubbing = true;
      drawFrame(frameFromPointer(event, body));
    }
  });
  body.addEventListener('pointermove', (event) => {
    if (clipDrag) {
      const cursorFrame = frameFromPointer(event, clipDrag.body);
      let idx = 0;
      for (const other of clipDrag.others) {
        if (cursorFrame > other.start + other.duration / 2) idx++;
        else break;
      }
      clipDrag.insertIdx = idx;
      const order = [...clipDrag.others.slice(0, idx),
        { id: clipDrag.clipId, start: -1, duration: clipDrag.dragDuration },
        ...clipDrag.others.slice(idx)];
      let cursor = 0;
      for (const item of order) {
        const node = item.id === clipDrag.clipId
          ? clipDrag.node
          : clipDrag.body.querySelector<HTMLElement>(`.tl-clip[data-clip-id="${item.id}"]`);
        if (node) node.style.left = `${(cursor / duration) * 100}%`;
        cursor += item.duration;
      }
    } else if (scrubbing) {
      drawFrame(frameFromPointer(event, body));
    }
  });
  const endDrag = (): void => {
    if (clipDrag) {
      const { clipId, others, insertIdx, dragDuration } = clipDrag;
      clipDrag = undefined;
      const order = [...others.slice(0, insertIdx),
        { id: clipId, start: -1, duration: dragDuration },
        ...others.slice(insertIdx)];
      let cursor = 0;
      let moved = 0;
      for (const item of order) {
        if (item.start !== cursor) {
          engine.edit.move(item.id, cursor);
          moved++;
        }
        cursor += item.duration;
      }
      if (moved > 0) logLine('info', `片段重排：插入到槽位 ${insertIdx}，移动 ${moved} 个片段`);
      updatePanels();
      return;
    }
    scrubbing = false;
    if (pending2DFrame !== undefined && !use3DView) {
      render2DFrame(pending2DFrame);
      pending2DFrame = undefined;
    }
  };
  body.addEventListener('pointerup', endDrag);
  body.addEventListener('pointercancel', endDrag);
  timelineBox.appendChild(body);
  setSelectedClip(selectedClipId);
}
function updatePanels(): void {
  const project = engine.project;
  setText('out-script', project.screenplay.scenes.map((scene) => [
    scene.slug,
    ...scene.lines.map((line) => {
      const who = line.actorId ? `${project.actors.find((a) => a.id === line.actorId)?.name ?? line.actorId}：` : '';
      return `  [${line.kind}] ${who}${line.text}`;
    })
  ].join('\n')).join('\n\n'));
  drawTimeline();
  if (use3DView) {
    stage?.refresh(engine.project, currentFrame);
  } else {
    drawFrame(currentFrame);
  }
  renderPickList();
}
function run(label: string, task: () => void | Promise<void>): void {
  status.textContent = `${label}…`;
  try {
    void Promise.resolve(task()).then(() => {
      status.textContent = `${label}完成`;
      updatePanels();
    }).catch((error: unknown) => {
      status.textContent = `${label}失败`;
      logBox.appendChild(Object.assign(document.createElement('div'), { className: 'error', textContent: String(error) }));
    });
  } catch (error) {
    status.textContent = `${label}失败`;
    logBox.appendChild(Object.assign(document.createElement('div'), { className: 'error', textContent: String(error) }));
  }
}
el<HTMLButtonElement>('video-stage').addEventListener('click', () => run('生成分镜', () => {
  const scriptInput = document.getElementById('video-script') as HTMLTextAreaElement | null;
  engine.script.stage(scriptInput?.value || DEFAULT_SCRIPT);
  engine.edit.rebuild();
  currentFrame = 1;
}));
el<HTMLButtonElement>('video-direct').addEventListener('click', () => run('自动导演', () => {
  engine.director.autoDirect();
}));
el<HTMLButtonElement>('video-plan').addEventListener('click', () => run('制片预算', () => {
  engine.producer.buildPlan();
}));
el<HTMLButtonElement>('video-render').addEventListener('click', () => run('预演渲染', async () => {
  await engine.render.sequence(engine.project, settings(), storage, { collect: false });
}));
el<HTMLButtonElement>('video-export').addEventListener('click', () => run('导出电影', async () => {
  const report = await engine.export.export(engine.project, settings(), storage, 'avi');
  aviBytes = storage.bytes(report.videoPath ?? '');
  downloadButton.disabled = !aviBytes;
}));
downloadButton.addEventListener('click', () => {
  if (!aviBytes) return;
  const blob = new Blob([aviBytes.slice()], { type: 'video/x-msvideo' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nova3d-film.avi';
  link.click();
  URL.revokeObjectURL(url);
});
el<HTMLButtonElement>('video-prev').addEventListener('click', () => drawFrame(currentFrame - 1));
el<HTMLButtonElement>('video-next').addEventListener('click', () => drawFrame(currentFrame + 1));
el<HTMLButtonElement>('video-view-3d').addEventListener('click', () => setView(true));
el<HTMLButtonElement>('video-view-2d').addEventListener('click', () => setView(false));
el<HTMLButtonElement>('video-follow').addEventListener('click', () => {
  setFollow(!stage?.isFollow());
});
el<HTMLButtonElement>('video-quad').addEventListener('click', () => {
  const button = el<HTMLButtonElement>('video-quad');
  quadOn = !button.classList.contains('toggled');
  stage?.setQuadView(quadOn);
  button.classList.toggle('toggled', quadOn);
});
el<HTMLCanvasElement>('video-stage-3d').addEventListener('stagefollow', () => setFollow(false));
const pickInfo = document.getElementById('video-pick-info') as HTMLDivElement | null;
const pickList = document.getElementById('video-pick-list') as HTMLDivElement | null;
function activeSceneIndex(): number {
  const project = engine.project;
  const shot = project.shots.find((item) => currentFrame >= item.start && currentFrame < item.start + item.duration)
    ?? project.shots[project.shots.length - 1];
  const index = project.scenes.findIndex((item) => item.id === shot?.sceneId);
  return index >= 0 ? index : 0;
}
const PICK_KIND_LABELS: Record<StageSelection['kind'], string> = { object: '场景', actor: '演员', prop: '道具' };
function selectionEquals(a: StageSelection | undefined, b: StageSelection | undefined): boolean {
  return a?.kind === b?.kind && a?.index === b?.index;
}
function renderPickList(): void {
  if (!pickList) return;
  const project = engine.project;
  const selected = stage?.getSelected();
  const sections: Array<{ kind: StageSelection['kind']; rows: Array<{ index: number; label: string; note: string }> }> = [];
  const scene = project.scenes[activeSceneIndex()];
  if (scene) {
    sections.push({
      kind: 'object',
      rows: scene.geometry.slice(0, 96).map((prim, index) => ({
        index,
        label: `#${index + 1} ${prim.shape}`,
        note: prim.color
      }))
    });
  }
  if (project.shots.length > 0) {
    const shot = project.shots.find((item) => currentFrame >= item.start && currentFrame < item.start + item.duration)
      ?? project.shots[project.shots.length - 1];
    sections.push({
      kind: 'actor',
      rows: shot.actors.map((placement, index) => {
        const actor = project.actors.find((item) => item.id === placement.actorId);
        const onStage = currentFrame >= placement.entry && currentFrame <= placement.exit;
        return { index, label: actor?.name ?? placement.actorId, note: onStage ? '在台上' : '未上场' };
      })
    });
    sections.push({
      kind: 'prop',
      rows: shot.props.map((placement, index) => {
        const prop = project.props.find((item) => item.id === placement.propId);
        return { index, label: prop?.name ?? placement.propId, note: prop?.shape ?? '' };
      })
    });
  } else {
    sections.push(
      { kind: 'actor', rows: project.actors.map((actor, index) => ({ index, label: actor.name, note: actor.role })) },
      { kind: 'prop', rows: project.props.map((prop, index) => ({ index, label: prop.name, note: prop.shape })) }
    );
  }
  if (pickInfo) {
    pickInfo.textContent = selected
      ? `已选中：${selected.label}（${PICK_KIND_LABELS[selected.kind]}）`
      : '在 3D 视口中点击物体即可选中';
  }
  pickList.replaceChildren();
  for (const section of sections) {
    if (section.rows.length === 0) continue;
    const head = document.createElement('div');
    head.className = 'pick-section';
    head.textContent = `${PICK_KIND_LABELS[section.kind]}（${section.rows.length}）`;
    pickList.appendChild(head);
    for (const row of section.rows) {
      const node = document.createElement('div');
      node.className = `model-row-item${selectionEquals(selected, { kind: section.kind, index: row.index, label: row.label }) ? ' selected' : ''}`;
      const name = document.createElement('span');
      name.className = 'model-name';
      name.textContent = row.label;
      const note = document.createElement('span');
      note.className = 'model-family';
      note.textContent = row.note;
      node.appendChild(name);
      node.appendChild(note);
      node.addEventListener('click', () => {
        const selection: StageSelection = { kind: section.kind, index: row.index, label: row.label };
        stage?.setSelected(selection);
        if (pickInfo) pickInfo.textContent = `已选中：${selection.label}（${PICK_KIND_LABELS[section.kind]}）`;
        renderPickList();
      });
      pickList.appendChild(node);
    }
  }
  if (pickList.children.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'tl-empty';
    empty.textContent = '暂无物体：生成分镜后这里列出场景对象 / 演员 / 道具';
    pickList.appendChild(empty);
  }
}
el<HTMLCanvasElement>('video-stage-3d').addEventListener('stagepick', (event) => {
  const detail = (event as CustomEvent<StageSelection | null>).detail;
  if (detail) {
    logLine('info', `选中物体：${detail.label}`);
  } else {
    logLine('info', '点击空白处，取消选中');
  }
  renderPickList();
});
document.getElementById('video-pick-clear')?.addEventListener('click', () => {
  stage?.setSelected(undefined);
  renderPickList();
});
document.getElementById('view-tools')?.addEventListener('click', (event) => {
  const target = event.target;
  if (target instanceof HTMLButtonElement && target.dataset.view) {
    const view = document.getElementById('vp-view');
    if (view) view.textContent = target.textContent?.trim() || '透视';
  }
  if (target instanceof HTMLButtonElement && target.id === 'view-quad') {
    const view = document.getElementById('vp-view');
    if (view) view.textContent = '四视窗';
  }
});
const tabs = el<HTMLElement>('video-tabs');
tabs.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;
  const panel = target.dataset.panel;
  if (!panel) return;
  for (const button of Array.from(tabs.querySelectorAll('button'))) button.classList.toggle('active', button === target);
  for (const node of Array.from(document.querySelectorAll<HTMLElement>('.panel'))) node.classList.toggle('active', node.id === `panel-${panel}`);
  const title = el<HTMLElement>('video-panel-title');
  title.textContent = target.textContent ?? '';
});
updatePanels();
status.textContent = '就绪';
