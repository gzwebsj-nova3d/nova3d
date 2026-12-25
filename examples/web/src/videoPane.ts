interface VideoFrameMeta {
  mediaTime: number;
}
type FrameCallbackVideo = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: (now: number, meta: VideoFrameMeta) => void) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};
interface AudioProbeVideo extends HTMLVideoElement {
  mozHasAudio?: boolean;
  webkitAudioDecodedByteCount?: number;
  audioTracks?: { length: number };
}
export type VideoLogLevel = 'info' | 'warn' | 'error';
export type VideoLogFn = (message: string, level?: VideoLogLevel) => void;
function need<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`[video pane] 缺少元素 #${id}`);
  return node as T;
}
const VIDEO_EXT = /\.(mp4|webm|mov|mkv|m4v|avi|ogv|3gp)$/i;
function fmtBytes(n: number): string {
  if (n >= 1048576) return `${(n / 1048576).toFixed(2)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}
function fmtTime(t: number): string {
  if (!Number.isFinite(t)) return '0.00';
  return t.toFixed(2);
}
export function setupVideoPane(log?: VideoLogFn): void {
  const pane = need<HTMLElement>('pane-video');
  const video = need<HTMLVideoElement>('video-pane-el') as FrameCallbackVideo;
  const drop = need<HTMLElement>('video-pane-drop');
  const fileInput = need<HTMLInputElement>('video-pane-file');
  const info = need<HTMLElement>('video-pane-info');
  const edit = need<HTMLElement>('video-pane-edit');
  const playBtn = need<HTMLButtonElement>('vp-play');
  const seek = need<HTMLInputElement>('vp-seek');
  const timeLabel = need<HTMLElement>('vp-time');
  const inBtn = need<HTMLButtonElement>('vp-in');
  const outBtn = need<HTMLButtonElement>('vp-out');
  const trimResetBtn = need<HTMLButtonElement>('vp-trim-reset');
  const trimLabel = need<HTMLElement>('vp-trim-label');
  const rateSel = need<HTMLSelectElement>('vp-rate');
  const volume = need<HTMLInputElement>('vp-volume');
  const volumeValue = need<HTMLOutputElement>('vp-volume-value');
  const loopBox = need<HTMLInputElement>('vp-loop');
  const rotateBtn = need<HTMLButtonElement>('vp-rotate');
  const flipHBtn = need<HTMLButtonElement>('vp-fliph');
  const flipVBtn = need<HTMLButtonElement>('vp-flipv');
  const brightness = need<HTMLInputElement>('vp-brightness');
  const contrast = need<HTMLInputElement>('vp-contrast');
  const saturation = need<HTMLInputElement>('vp-saturation');
  const brightnessValue = need<HTMLOutputElement>('vp-brightness-value');
  const contrastValue = need<HTMLOutputElement>('vp-contrast-value');
  const saturationValue = need<HTMLOutputElement>('vp-saturation-value');
  const snapshotBtn = need<HTMLButtonElement>('vp-snapshot');
  const resetBtn = need<HTMLButtonElement>('vp-reset');
  let currentFile: File | undefined;
  let objectUrl: string | undefined;
  let trimIn = 0;
  let trimOut = 0;
  let rotation = 0;
  let flipH = false;
  let flipV = false;
  let fpsEstimate = '—';
  let audioLabel = '—';
  let scrubbing = false;
  function applyTransform(): void {
    video.style.transform = `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`;
    rotateBtn.textContent = `旋转 ${rotation}°`;
  }
  function filterString(): string {
    return `brightness(${brightness.value}) contrast(${contrast.value}) saturate(${saturation.value})`;
  }
  function applyFilters(): void {
    video.style.filter = filterString();
    brightnessValue.textContent = Number(brightness.value).toFixed(2);
    contrastValue.textContent = Number(contrast.value).toFixed(2);
    saturationValue.textContent = Number(saturation.value).toFixed(2);
  }
  function updateTrimLabel(): void {
    trimLabel.textContent = `区间 ${fmtTime(trimIn)} – ${fmtTime(trimOut)}s`;
  }
  function bufferedText(): string {
    return `缓冲 ${video.buffered.length} 段 / 可拖拽 ${video.seekable.length} 段`;
  }
  function renderInfo(): void {
    if (!currentFile) return;
    const lines = [
      `文件     ${currentFile.name}`,
      `类型     ${currentFile.type || '未知'}`,
      `大小     ${fmtBytes(currentFile.size)}（${currentFile.size.toLocaleString()} 字节）`,
      `修改时间 ${new Date(currentFile.lastModified).toLocaleString()}`,
      `分辨率   ${video.videoWidth}×${video.videoHeight}`,
      `时长     ${fmtTime(video.duration)}s`,
      `帧率     ${fpsEstimate}`,
      `音频     ${audioLabel}`,
      bufferedText()
    ];
    info.textContent = lines.join('\n');
  }
  function syncTimeLabel(): void {
    timeLabel.textContent = `${fmtTime(video.currentTime)} / ${fmtTime(video.duration)}s`;
    trimLabel.textContent = `区间 ${fmtTime(trimIn)} – ${fmtTime(trimOut)}s`;
  }
  function syncSeek(): void {
    if (scrubbing || !Number.isFinite(video.duration) || video.duration <= 0) return;
    seek.value = String((video.currentTime / video.duration) * 100);
  }
  function enforceTrim(): void {
    if (trimOut <= 0 || video.currentTime < trimOut) return;
    if (loopBox.checked && trimIn < trimOut) video.currentTime = trimIn;
    else {
      video.pause();
      video.currentTime = Math.max(trimIn, trimOut - 0.05);
    }
  }
  function probeAudio(): void {
    const v = video as AudioProbeVideo;
    if (typeof v.mozHasAudio === 'boolean') audioLabel = v.mozHasAudio ? '有音轨' : '无音轨';
    else if (typeof v.webkitAudioDecodedByteCount === 'number') {
      audioLabel = v.webkitAudioDecodedByteCount > 0 ? '有音轨' : '无音轨';
    } else if (v.audioTracks) {
      audioLabel = v.audioTracks.length > 0 ? `有音轨（${v.audioTracks.length}）` : '无音轨';
    } else audioLabel = '未知';
    renderInfo();
  }
  function estimateFps(): void {
    const rv = video.requestVideoFrameCallback;
    if (!rv) {
      fpsEstimate = '浏览器不支持估计';
      renderInfo();
      probeAudio();
      return;
    }
    let count = 0;
    const startedAt = performance.now();
    let handle = 0;
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      video.cancelVideoFrameCallback?.(handle);
      video.pause();
      video.muted = false;
      video.currentTime = 0;
      const secs = (performance.now() - startedAt) / 1000;
      fpsEstimate = secs > 0 && count > 1 ? `≈ ${Math.round(count / secs)} fps` : '—';
      renderInfo();
      probeAudio();
    };
    const tick = (): void => {
      count += 1;
      if (performance.now() - startedAt < 700) handle = rv.call(video, tick);
      else finish();
    };
    video.muted = true;
    handle = rv.call(video, tick);
    void video.play().catch(() => {
      fpsEstimate = '—';
      finish();
    });
  }
  function resetEditDefaults(): void {
    trimIn = 0;
    trimOut = Number.isFinite(video.duration) ? video.duration : 0;
    rotation = 0;
    flipH = false;
    flipV = false;
    rateSel.value = '1';
    video.playbackRate = 1;
    volume.value = '1';
    video.volume = 1;
    volumeValue.textContent = '1.00';
    loopBox.checked = false;
    video.loop = false;
    brightness.value = '1';
    contrast.value = '1';
    saturation.value = '1';
    seek.value = '0';
    applyTransform();
    applyFilters();
    updateTrimLabel();
    syncTimeLabel();
  }
  function loadFile(file: File): void {
    if (!file.type.startsWith('video/') && !VIDEO_EXT.test(file.name)) {
      log?.(`不是视频文件：${file.name}`, 'warn');
      return;
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    currentFile = file;
    fpsEstimate = '估计中…';
    audioLabel = '检测中…';
    drop.hidden = true;
    video.hidden = false;
    info.hidden = false;
    edit.hidden = false;
    info.textContent = '读取元数据…';
    video.src = objectUrl;
    video.load();
    log?.(`已载入视频：${file.name}（${fmtBytes(file.size)}）`);
  }
  for (const target of [pane, drop]) {
    target.addEventListener('dragover', (event: DragEvent) => {
      event.preventDefault();
      drop.classList.add('dragover');
    });
    target.addEventListener('dragleave', () => drop.classList.remove('dragover'));
  }
  pane.addEventListener('drop', (event: DragEvent) => {
    event.preventDefault();
    drop.classList.remove('dragover');
    const file = event.dataTransfer?.files?.[0];
    if (file) loadFile(file);
    else log?.('拖入的内容不是文件', 'warn');
  });
  const browse = (): void => fileInput.click();
  drop.addEventListener('click', browse);
  need<HTMLButtonElement>('video-pane-browse').addEventListener('click', (e) => {
    e.stopPropagation();
    browse();
  });
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) loadFile(file);
    fileInput.value = '';
  });
  video.addEventListener('loadedmetadata', () => {
    trimOut = video.duration;
    resetEditDefaults();
    renderInfo();
    estimateFps();
    log?.(`元数据就绪：${video.videoWidth}×${video.videoHeight}，${fmtTime(video.duration)}s`);
  });
  video.addEventListener('timeupdate', () => {
    syncSeek();
    syncTimeLabel();
    enforceTrim();
  });
  video.addEventListener('play', () => { playBtn.textContent = '暂停'; });
  video.addEventListener('pause', () => { playBtn.textContent = '播放'; });
  video.addEventListener('ended', () => { playBtn.textContent = '播放'; });
  video.addEventListener('progress', renderInfo);
  playBtn.addEventListener('click', () => {
    if (video.paused) void video.play().catch((err: unknown) => log?.(`播放失败：${String(err)}`, 'error'));
    else video.pause();
  });
  seek.addEventListener('pointerdown', () => { scrubbing = true; });
  seek.addEventListener('pointerup', () => { scrubbing = false; });
  seek.addEventListener('input', () => {
    if (video.duration > 0) video.currentTime = (Number(seek.value) / 100) * video.duration;
    syncTimeLabel();
  });
  inBtn.addEventListener('click', () => {
    trimIn = Math.min(Math.max(0, video.currentTime), trimOut > 0 ? trimOut - 0.05 : video.currentTime);
    updateTrimLabel();
    log?.(`入点 ${fmtTime(trimIn)}s`);
  });
  outBtn.addEventListener('click', () => {
    const dur = Number.isFinite(video.duration) ? video.duration : video.currentTime;
    trimOut = Math.min(Math.max(video.currentTime, trimIn + 0.05), dur);
    updateTrimLabel();
    log?.(`出点 ${fmtTime(trimOut)}s`);
  });
  trimResetBtn.addEventListener('click', () => {
    trimIn = 0;
    trimOut = Number.isFinite(video.duration) ? video.duration : 0;
    updateTrimLabel();
  });
  rateSel.addEventListener('change', () => { video.playbackRate = Number(rateSel.value); });
  volume.addEventListener('input', () => {
    video.volume = Number(volume.value);
    volumeValue.textContent = Number(volume.value).toFixed(2);
  });
  loopBox.addEventListener('change', () => { video.loop = loopBox.checked; });
  rotateBtn.addEventListener('click', () => {
    rotation = (rotation + 90) % 360;
    applyTransform();
  });
  flipHBtn.addEventListener('click', () => { flipH = !flipH; applyTransform(); });
  flipVBtn.addEventListener('click', () => { flipV = !flipV; applyTransform(); });
  for (const slider of [brightness, contrast, saturation]) {
    slider.addEventListener('input', applyFilters);
  }
  snapshotBtn.addEventListener('click', () => {
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) {
      log?.('尚未载入可截取的视频帧', 'warn');
      return;
    }
    const swap = rotation % 180 !== 0;
    const canvas = document.createElement('canvas');
    canvas.width = swap ? h : w;
    canvas.height = swap ? w : h;
    const g = canvas.getContext('2d');
    if (!g) return;
    g.filter = filterString();
    g.translate(canvas.width / 2, canvas.height / 2);
    g.rotate((rotation * Math.PI) / 180);
    g.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    g.drawImage(video, -w / 2, -h / 2, w, h);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `frame-${fmtTime(video.currentTime)}s.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      log?.(`已截取当前帧 → ${a.download}（${fmtBytes(blob.size)}）`);
    }, 'image/png');
  });
  resetBtn.addEventListener('click', resetEditDefaults);
  applyTransform();
  applyFilters();
}
