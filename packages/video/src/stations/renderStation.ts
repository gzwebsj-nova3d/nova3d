import type { RenderReport, RenderSettings, VideoProject } from '../model/types';
import type { VideoStorage } from '../model/defaults';
import { encodePng } from '../operators/encode';
import { renderProjectFrame, type FrameRenderOptions } from '../operators/render';
import { emit, log, type StationContext } from './context';
export interface RenderSequenceOptions {
  collect?: boolean;
  onProgress?: (done: number, total: number) => void;
}
export interface RenderSequenceResult {
  report: RenderReport;
  frames: ReturnType<typeof renderProjectFrame>['image'][];
}
export class RenderStation {
  constructor(private readonly ctx: StationContext) {}
  frame(project: VideoProject, frameNumber: number, settings: RenderSettings) {
    return renderProjectFrame(project, frameNumber, toFrameOptions(settings));
  }
  async sequence(
    project: VideoProject,
    settings: RenderSettings,
    storage: VideoStorage,
    options: RenderSequenceOptions = {}
  ): Promise<RenderSequenceResult> {
    const started = Date.now();
    const first = Math.max(0, Math.floor(settings.startFrame));
    const last = Math.max(first, Math.floor(settings.endFrame));
    const total = last - first + 1;
    const warnings: string[] = [];
    const outputFiles: string[] = [];
    const frames: RenderSequenceResult['frames'] = [];
    await storage.mkdir(settings.outputDir);
    for (let frameNumber = first; frameNumber <= last; frameNumber++) {
      const result = renderProjectFrame(project, frameNumber, toFrameOptions(settings));
      result.warnings.forEach((warning) => {
        if (warnings.length < 50 && !warnings.includes(warning)) warnings.push(warning);
      });
      if (options.collect) frames.push(result.image);
      if (settings.writeFrames) {
        const file = storage.join(settings.outputDir, `frame-${String(frameNumber).padStart(5, '0')}.png`);
        await storage.writeBytes(file, encodePng(result.image));
        outputFiles.push(file);
      }
      const done = frameNumber - first + 1;
      emit(this.ctx, 'render:progress', { done, total });
      options.onProgress?.(done, total);
    }
    const report: RenderReport = {
      frames: total,
      skipped: 0,
      elapsedMs: Date.now() - started,
      warnings,
      outputFiles
    };
    emit(this.ctx, 'render:done', { frames: total, elapsedMs: report.elapsedMs });
    log(this.ctx, 'info', `渲染台：${total} 帧 / ${report.elapsedMs}ms / ${outputFiles.length} 个 PNG`);
    return { report, frames };
  }
}
function toFrameOptions(settings: RenderSettings): FrameRenderOptions {
  return {
    width: settings.width,
    height: settings.height,
    fps: settings.fps,
    quality: settings.quality,
    seed: settings.samples
  };
}
