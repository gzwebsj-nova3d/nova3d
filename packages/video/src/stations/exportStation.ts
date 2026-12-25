import type { ContainerFormat, ExportReport, RenderSettings, VideoProject } from '../model/types';
import type { VideoStorage } from '../model/defaults';
import { encodeAvi, ffmpegCommand } from '../operators/encode';
import { emit, log, type StationContext } from './context';
import { RenderStation } from './renderStation';
export interface ExportOptions {
  title?: string;
  ffmpegInput?: string;
  ffmpegOutput?: string;
}
function playerHtml(title: string, count: number, fps: number, width: number, height: number, firstFrame: number): string {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>${escapeHtml(title)} · 预览</title>
<style>body{margin:0;background:#0d0f16;color:#e8e8f0;font-family:sans-serif;display:grid;place-items:center;min-height:100vh}
canvas{background:#000;max-width:96vw;box-shadow:0 20px 80px #0008}footer{padding:12px;font-size:13px;opacity:.75}</style></head>
<body><div><canvas id="screen" width="${width}" height="${height}"></canvas>
<footer>${escapeHtml(title)} · ${count} 帧 · ${fps} fps</footer></div>
<script>
const canvas=document.getElementById('screen'),ctx=canvas.getContext('2d');
const frames=Array.from({length:${count}},(_,i)=>'frame-'+String(i+${Math.max(0, Math.floor(firstFrame))}).padStart(5,'0')+'.png');
let index=0,timer=null;
function draw(){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,canvas.width,canvas.height);img.onerror=()=>{};img.src=frames[index];}
function tick(){index=(index+1)%frames.length;draw();}
document.addEventListener('keydown',e=>{if(e.code==='Space'){if(timer){clearInterval(timer);timer=null}else{timer=setInterval(tick,${Math.round(1000 / Math.max(1, fps))})}}});
draw();
</script></body></html>`;
}
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char] ?? char));
}
export class ExportStation {
  private readonly render: RenderStation;
  constructor(private readonly ctx: StationContext) {
    this.render = new RenderStation(ctx);
  }
  async export(
    project: VideoProject,
    settings: RenderSettings,
    storage: VideoStorage,
    container: ContainerFormat = 'avi',
    options: ExportOptions = {}
  ): Promise<ExportReport> {
    const { frames, report } = await this.render.sequence(project, settings, storage, { collect: container === 'avi' });
    const warnings = [...report.warnings];
    const manifestPath = storage.join(settings.outputDir, 'manifest.json');
    const playerPath = storage.join(settings.outputDir, 'index.html');
    const count = report.frames;
    const manifest = {
      title: project.title,
      fps: settings.fps,
      resolution: [settings.width, settings.height],
      frameCount: count,
      durationSec: count / settings.fps,
      shots: project.shots.map((shot) => ({ id: shot.id, size: shot.size, duration: shot.duration, sceneId: shot.sceneId })),
      budget: project.production.budget.reduce((sum, line) => sum + line.amount, 0) * (1 + project.production.contingency),
      warnings,
      generatedAt: new Date().toISOString()
    };
    await storage.writeText(manifestPath, JSON.stringify(manifest, null, 2));
    await storage.writeText(playerPath, playerHtml(
      options.title ?? project.title, count, settings.fps, settings.width, settings.height, settings.startFrame
    ));
    let videoPath: string | undefined;
    let totalBytes = 0;
    let ffmpegCmd: string | undefined;
    if (container === 'avi') {
      const avi = encodeAvi(frames, settings.fps);
      videoPath = storage.join(settings.outputDir, 'film.avi');
      await storage.writeBytes(videoPath, avi);
      totalBytes = avi.length;
      ffmpegCmd = ffmpegCommand(options.ffmpegInput ?? 'film.avi', options.ffmpegOutput ?? 'film.mp4', settings.fps);
      await storage.writeText(storage.join(settings.outputDir, 'ffmpeg.txt'), ffmpegCmd);
    } else if (container === 'ffmpeg') {
      ffmpegCmd = ffmpegCommand(
        options.ffmpegInput ?? 'frame-%05d.png',
        options.ffmpegOutput ?? 'film.mp4',
        settings.fps
      );
      await storage.writeText(storage.join(settings.outputDir, 'ffmpeg.txt'), ffmpegCmd);
      warnings.push('当前模式只生成帧序列与 ffmpeg 命令；本机未检测到 ffmpeg 时请使用 avi 模式');
    } else {
      warnings.push('frames 模式只交付 PNG 序列与播放器');
    }
    const result: ExportReport = {
      container,
      frameCount: count,
      videoPath,
      manifestPath,
      playerPath,
      totalBytes,
      ffmpegCommand: ffmpegCmd,
      warnings
    };
    emit(this.ctx, 'export:done', { container, bytes: totalBytes });
    log(this.ctx, 'info', `成片导出：${container} / ${count} 帧 / ${Math.round(totalBytes / 1024)}KB`);
    return result;
  }
}
