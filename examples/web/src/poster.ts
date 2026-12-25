export interface PosterPanelOptions {
  captureScene: () => HTMLCanvasElement | null;
}
export interface PosterPanel {
  render: () => void;
}
type LayoutKey = 'portrait' | 'square' | 'wide' | 'long';
type TemplateKey = 'deepspace' | 'minimal' | 'neon' | 'film' | 'blueprint' | 'guofeng';
interface PosterState {
  title: string;
  subtitle: string;
  tag: string;
  accent: string;
}
const LAYOUTS: Record<LayoutKey, { width: number; height: number }> = {
  portrait: { width: 1080, height: 1440 },
  square: { width: 1200, height: 1200 },
  wide: { width: 1920, height: 1080 },
  long: { width: 1080, height: 1920 }
};
const FONT_STACK = '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
const MONO_STACK = 'Consolas, "Courier New", monospace';
const ORANGE_ACCENT = '#FF8A3D';
function withAlpha(hex: string, alpha: number): string {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const value = Number.parseInt(full, 16);
  if (!Number.isFinite(value)) return `rgba(87, 196, 255, ${alpha})`;
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}
function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  if (!image.width || !image.height) return;
  const scale = Math.max(width / image.width, height / image.height);
  const sw = width / scale;
  const sh = height / scale;
  ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, width, height);
}
function paintFallback(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  accent: string
): void {
  const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, '#101A28');
  gradient.addColorStop(1, withAlpha(accent, 0.35));
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, width, height);
}
function paintBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: HTMLCanvasElement | null
): void {
  if (snapshot) {
    drawCover(ctx, snapshot, 0, 0, width, height);
    return;
  }
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#0C1522');
  gradient.addColorStop(1, '#05080D');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const lines: string[] = [];
  let line = '';
  let truncated = false;
  for (const char of text) {
    if (char === '\n') {
      lines.push(line);
      line = '';
      if (lines.length >= maxLines) break;
      continue;
    }
    const candidate = line + char;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = char;
      if (lines.length >= maxLines) {
        truncated = true;
        break;
      }
    } else {
      line = candidate;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}
function dateText(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
}
function drawDeepSpace(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: HTMLCanvasElement | null,
  state: PosterState
): void {
  const unit = Math.min(width, height);
  const margin = width * 0.07;
  paintBackdrop(ctx, width, height, snapshot);
  const bottom = ctx.createLinearGradient(0, height * 0.3, 0, height);
  bottom.addColorStop(0, 'rgba(3, 6, 11, 0)');
  bottom.addColorStop(0.6, 'rgba(3, 6, 11, 0.78)');
  bottom.addColorStop(1, 'rgba(2, 5, 9, 0.97)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, 0, width, height);
  const top = ctx.createLinearGradient(0, 0, 0, height * 0.22);
  top.addColorStop(0, 'rgba(3, 6, 11, 0.7)');
  top.addColorStop(1, 'rgba(3, 6, 11, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, width, height * 0.25);
  ctx.strokeStyle = withAlpha(state.accent, 0.45);
  ctx.lineWidth = Math.max(1.5, unit * 0.002);
  ctx.strokeRect(margin * 0.55, margin * 0.55, width - margin * 1.1, height - margin * 1.1);
  const kicker = unit * 0.019;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 ${kicker}px ${FONT_STACK}`;
  ctx.fillStyle = state.accent;
  ctx.fillText(state.tag, margin, margin * 1.42 + kicker);
  ctx.fillRect(width - margin - kicker * 0.7, margin * 1.33 + kicker * 0.18, kicker * 0.7, kicker * 0.7);
  const titleSize = unit * 0.084;
  const subtitleSize = unit * 0.031;
  ctx.font = `700 ${titleSize}px ${FONT_STACK}`;
  const lines = wrapText(ctx, state.title, width - margin * 2 - titleSize * 0.5, 2);
  const lineHeight = titleSize * 1.16;
  const firstBaseline = height - margin * 1.35 - subtitleSize * 2.6 - (lines.length - 1) * lineHeight;
  ctx.fillStyle = state.accent;
  ctx.fillRect(margin, firstBaseline - titleSize * 0.86, titleSize * 0.16, titleSize * 0.96);
  ctx.font = `700 ${titleSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#F5F9FF';
  lines.forEach((line, index) => {
    ctx.fillText(line, margin + titleSize * 0.42, firstBaseline + index * lineHeight);
  });
  const subtitleBaseline = firstBaseline + (lines.length - 1) * lineHeight + subtitleSize * 2.1;
  ctx.font = `400 ${subtitleSize}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(226, 237, 250, 0.78)';
  ctx.fillText(fitText(ctx, state.subtitle, width - margin * 2), margin, subtitleBaseline);
  const foot = unit * 0.016;
  ctx.font = `500 ${foot}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(190, 205, 225, 0.55)';
  ctx.fillText('NOVA3D · 生成式三维视觉', margin, height - margin * 0.72);
  ctx.textAlign = 'right';
  ctx.fillText(dateText(), width - margin, height - margin * 0.72);
  ctx.textAlign = 'left';
}
function drawMinimal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: HTMLCanvasElement | null,
  state: PosterState
): void {
  const unit = Math.min(width, height);
  const margin = width * 0.07;
  ctx.fillStyle = '#F1EEE8';
  ctx.fillRect(0, 0, width, height);
  const photoY = margin * 1.45;
  const photoHeight = height - photoY - height * 0.3;
  if (snapshot) drawCover(ctx, snapshot, margin, photoY, width - margin * 2, photoHeight);
  else paintFallback(ctx, margin, photoY, width - margin * 2, photoHeight, state.accent);
  ctx.strokeStyle = 'rgba(22, 25, 31, 0.16)';
  ctx.lineWidth = Math.max(1, width * 0.0012);
  ctx.strokeRect(margin + 0.5, photoY + 0.5, width - margin * 2 - 1, photoHeight - 1);
  const kicker = unit * 0.018;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 ${kicker}px ${FONT_STACK}`;
  ctx.fillStyle = '#6C737C';
  ctx.fillText(state.tag, margin, margin * 0.95);
  const base = photoY + photoHeight;
  const titleSize = unit * 0.06;
  const subtitleSize = unit * 0.026;
  const titleBaseline = base + titleSize * 1.9;
  const square = titleSize * 0.3;
  ctx.fillStyle = state.accent;
  ctx.fillRect(margin, titleBaseline - titleSize * 0.74, square, square);
  ctx.font = `700 ${titleSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#16191F';
  const lines = wrapText(ctx, state.title, width - margin * 2 - square * 1.9, 2);
  lines.forEach((line, index) => {
    ctx.fillText(line, margin + square * 1.9, titleBaseline + index * titleSize * 1.14);
  });
  const subtitleBaseline = titleBaseline + (lines.length - 1) * titleSize * 1.14 + subtitleSize * 2.3;
  ctx.font = `400 ${subtitleSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#6C737C';
  ctx.fillText(fitText(ctx, state.subtitle, width - margin * 2), margin, subtitleBaseline);
  const foot = unit * 0.015;
  const hairlineY = height - margin * 0.95 - foot * 1.8;
  ctx.fillStyle = 'rgba(22, 25, 31, 0.18)';
  ctx.fillRect(margin, hairlineY, width - margin * 2, Math.max(1, width * 0.0009));
  ctx.font = `500 ${foot}px ${FONT_STACK}`;
  ctx.fillStyle = '#8B9199';
  ctx.fillText('NOVA3D · 生成式三维视觉', margin, height - margin * 0.78);
  ctx.textAlign = 'right';
  ctx.fillText(dateText(), width - margin, height - margin * 0.78);
  ctx.textAlign = 'left';
}
function drawNeon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: HTMLCanvasElement | null,
  state: PosterState
): void {
  const unit = Math.min(width, height);
  const margin = width * 0.07;
  paintBackdrop(ctx, width, height, snapshot);
  ctx.fillStyle = 'rgba(5, 7, 14, 0.38)';
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(
    width * 0.18,
    height * 0.88,
    0,
    width * 0.18,
    height * 0.88,
    Math.max(width, height) * 0.72
  );
  glow.addColorStop(0, withAlpha(state.accent, 0.34));
  glow.addColorStop(0.55, withAlpha(state.accent, 0.08));
  glow.addColorStop(1, withAlpha(state.accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  const top = ctx.createLinearGradient(0, 0, 0, height * 0.25);
  top.addColorStop(0, 'rgba(4, 6, 12, 0.82)');
  top.addColorStop(1, 'rgba(4, 6, 12, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, width, height * 0.3);
  const lineWidth = Math.max(2, unit * 0.0026);
  ctx.fillStyle = withAlpha(state.accent, 0.85);
  ctx.fillRect(margin, margin * 0.7, width - margin * 2, lineWidth);
  ctx.fillRect(margin, height - margin * 0.7 - lineWidth, width - margin * 2, lineWidth);
  const kicker = unit * 0.018;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 ${kicker}px ${FONT_STACK}`;
  ctx.fillStyle = state.accent;
  ctx.fillText(state.tag, margin, margin * 1.5 + kicker);
  const titleSize = unit * 0.088;
  const subtitleSize = unit * 0.03;
  ctx.font = `700 ${titleSize}px ${FONT_STACK}`;
  const lines = wrapText(ctx, state.title, width - margin * 2, 2);
  const lineHeight = titleSize * 1.14;
  const firstBaseline = height - margin * 1.3 - subtitleSize * 2.6 - (lines.length - 1) * lineHeight;
  ctx.save();
  ctx.shadowColor = state.accent;
  ctx.shadowBlur = unit * 0.055;
  ctx.fillStyle = '#FFFFFF';
  lines.forEach((line, index) => {
    ctx.fillText(line, margin, firstBaseline + index * lineHeight);
  });
  ctx.restore();
  const subtitleBaseline = firstBaseline + (lines.length - 1) * lineHeight + subtitleSize * 2.15;
  ctx.save();
  ctx.shadowColor = state.accent;
  ctx.shadowBlur = unit * 0.02;
  ctx.font = `500 ${subtitleSize}px ${FONT_STACK}`;
  ctx.fillStyle = withAlpha(state.accent, 0.95);
  ctx.fillText(fitText(ctx, state.subtitle, width - margin * 2), margin, subtitleBaseline);
  ctx.restore();
  const foot = unit * 0.016;
  ctx.font = `500 ${foot}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(196, 214, 236, 0.55)';
  ctx.fillText('NOVA3D · 生成式三维视觉', margin, height - margin * 0.95);
  ctx.textAlign = 'right';
  ctx.fillText(dateText(), width - margin, height - margin * 0.95);
  ctx.textAlign = 'left';
}
function drawFilm(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: HTMLCanvasElement | null,
  state: PosterState
): void {
  const unit = Math.min(width, height);
  const margin = width * 0.065;
  const titleSize = unit * 0.058;
  const subtitleSize = unit * 0.024;
  const foot = unit * 0.015;
  ctx.fillStyle = '#08090B';
  ctx.fillRect(0, 0, width, height);
  const captionReserve = Math.max(
    height * 0.26,
    titleSize * 4.4 + subtitleSize * 3.4 + foot * 3
  );
  const frameX = margin;
  const frameY = margin * 1.2;
  const frameWidth = width - margin * 2;
  const frameHeight = height - frameY - captionReserve;
  if (snapshot) drawCover(ctx, snapshot, frameX, frameY, frameWidth, frameHeight);
  else paintFallback(ctx, frameX, frameY, frameWidth, frameHeight, state.accent);
  const arm = Math.min(frameWidth, frameHeight) * 0.06;
  ctx.strokeStyle = 'rgba(245, 245, 240, 0.85)';
  ctx.lineWidth = Math.max(2, unit * 0.0018);
  const corners: Array<[number, number, number, number]> = [
    [frameX, frameY, 1, 1],
    [frameX + frameWidth, frameY, -1, 1],
    [frameX, frameY + frameHeight, 1, -1],
    [frameX + frameWidth, frameY + frameHeight, -1, -1]
  ];
  for (const [x, y, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + dx * arm, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * arm);
    ctx.stroke();
  }
  const kicker = unit * 0.017;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${kicker}px ${MONO_STACK}`;
  ctx.fillStyle = 'rgba(240, 240, 235, 0.6)';
  ctx.fillText('NOVA3D / 35MM', margin, margin * 0.85 + kicker);
  const footerBaseline = height - margin * 0.85;
  const lineY = footerBaseline - foot * 2.4;
  const subtitleBaseline = lineY - subtitleSize * 1.7;
  ctx.font = `700 ${titleSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#F4F2EC';
  const lines = wrapText(ctx, state.title, width - margin * 2, 2);
  const titleBaseline = subtitleBaseline - subtitleSize * 2.6 - (lines.length - 1) * titleSize * 1.16;
  lines.forEach((line, index) => {
    ctx.fillText(line, margin, titleBaseline + index * titleSize * 1.16);
  });
  ctx.font = `400 ${subtitleSize}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(228, 228, 222, 0.6)';
  ctx.fillText(fitText(ctx, state.subtitle, width - margin * 2), margin, subtitleBaseline);
  ctx.fillStyle = 'rgba(240, 240, 235, 0.22)';
  ctx.fillRect(margin, lineY, width - margin * 2, Math.max(1, unit * 0.0012));
  ctx.font = `500 ${foot}px ${MONO_STACK}`;
  ctx.fillStyle = withAlpha(state.accent, 0.9);
  ctx.fillText('●', margin, footerBaseline);
  ctx.fillStyle = 'rgba(240, 240, 235, 0.55)';
  ctx.fillText(state.tag, margin + foot * 1.2, footerBaseline);
  ctx.textAlign = 'right';
  ctx.fillText(dateText(), width - margin, footerBaseline);
  ctx.textAlign = 'left';
}
function drawCrop(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  cx: number,
  cy: number,
  frac: number,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  if (!image.width || !image.height) return;
  const base = Math.min(image.width, image.height) * frac;
  let sw = base;
  let sh = base;
  const aspect = width / height;
  if (sw / sh < aspect) sw = sh * aspect;
  else sh = sw / aspect;
  sw = Math.min(sw, image.width);
  sh = Math.min(sh, image.height);
  const sx = Math.min(Math.max(image.width * cx - sw / 2, 0), image.width - sw);
  const sy = Math.min(Math.max(image.height * cy - sh / 2, 0), image.height - sh);
  ctx.drawImage(image, sx, sy, sw, sh, x, y, width, height);
}
function drawTechFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  accent: string,
  unit: number
): void {
  ctx.strokeStyle = withAlpha(accent, 0.32);
  ctx.lineWidth = Math.max(1, unit * 0.0011);
  ctx.strokeRect(x, y, width, height);
  const arm = Math.min(width, height) * 0.1;
  ctx.strokeStyle = withAlpha(accent, 0.85);
  ctx.lineWidth = Math.max(1.5, unit * 0.0016);
  const corners: Array<[number, number, number, number]> = [
    [x, y, 1, 1],
    [x + width, y, -1, 1],
    [x, y + height, 1, -1],
    [x + width, y + height, -1, -1]
  ];
  for (const [px, py, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(px + dx * arm, py);
    ctx.lineTo(px, py);
    ctx.lineTo(px, py + dy * arm);
    ctx.stroke();
  }
}
interface PanelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
function drawCropPanel(
  ctx: CanvasRenderingContext2D,
  snapshot: HTMLCanvasElement | null,
  panel: PanelRect,
  crop: { cx: number; cy: number; frac: number; code: string; label: string },
  accent: string,
  unit: number
): void {
  const { x, y, w, h } = panel;
  ctx.fillStyle = '#091420';
  ctx.fillRect(x, y, w, h);
  if (snapshot) drawCrop(ctx, snapshot, crop.cx, crop.cy, crop.frac, x, y, w, h);
  else paintFallback(ctx, x, y, w, h, accent);
  const shade = ctx.createLinearGradient(0, y + h * 0.55, 0, y + h);
  shade.addColorStop(0, 'rgba(4, 10, 18, 0)');
  shade.addColorStop(1, 'rgba(4, 10, 18, 0.85)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h);
  drawTechFrame(ctx, x, y, w, h, accent, unit);
  const labelSize = unit * 0.0115;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${labelSize}px ${MONO_STACK}`;
  ctx.fillStyle = 'rgba(190, 225, 245, 0.4)';
  ctx.fillText(crop.code, x + labelSize * 1.2, y + labelSize * 2.2);
  ctx.fillStyle = withAlpha(accent, 0.85);
  ctx.fillText(crop.label, x + labelSize * 1.2, y + h - labelSize * 1.5);
  ctx.fillStyle = ORANGE_ACCENT;
  ctx.beginPath();
  ctx.arc(x + w - labelSize * 2, y + h - labelSize * 1.8, labelSize * 0.34, 0, Math.PI * 2);
  ctx.fill();
}
function drawDialPanel(
  ctx: CanvasRenderingContext2D,
  panel: PanelRect,
  accent: string,
  unit: number
): void {
  const { x, y, w, h } = panel;
  ctx.fillStyle = '#091420';
  ctx.fillRect(x, y, w, h);
  drawTechFrame(ctx, x, y, w, h, accent, unit);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const radius = Math.min(w, h) * 0.32;
  ctx.strokeStyle = withAlpha(accent, 0.55);
  ctx.lineWidth = Math.max(1, unit * 0.0012);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(accent, 0.25);
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(accent, 0.75);
  ctx.lineWidth = Math.max(1, unit * 0.0009);
  for (let index = 0; index < 36; index++) {
    const angle = (index / 36) * Math.PI * 2;
    const inner = index % 3 === 0 ? radius * 0.8 : radius * 0.9;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.stroke();
  }
  ctx.strokeStyle = withAlpha(accent, 0.22);
  ctx.beginPath();
  ctx.moveTo(cx - radius * 1.2, cy);
  ctx.lineTo(cx + radius * 1.2, cy);
  ctx.moveTo(cx, cy - radius * 1.2);
  ctx.lineTo(cx, cy + radius * 1.2);
  ctx.stroke();
  const needle = -Math.PI * 0.32;
  ctx.strokeStyle = ORANGE_ACCENT;
  ctx.lineWidth = Math.max(2, unit * 0.0022);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * radius * 0.78, cy + Math.sin(needle) * radius * 0.78);
  ctx.stroke();
  ctx.fillStyle = ORANGE_ACCENT;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(needle) * radius * 0.78, cy + Math.sin(needle) * radius * 0.78, unit * 0.0032, 0, Math.PI * 2);
  ctx.fill();
  const labelSize = unit * 0.0115;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${labelSize}px ${MONO_STACK}`;
  ctx.fillStyle = 'rgba(190, 225, 245, 0.4)';
  ctx.fillText('SPEC', x + labelSize * 1.2, y + labelSize * 2.2);
  ctx.fillStyle = withAlpha(accent, 0.8);
  ctx.fillText('SCAN 360°', x + labelSize * 1.2, y + h - labelSize * 1.5);
}
function drawBlueprint(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: HTMLCanvasElement | null,
  state: PosterState
): void {
  const unit = Math.min(width, height);
  const accent = state.accent;
  const margin = unit * 0.05;
  const gap = unit * 0.018;
  const titleSize = unit * 0.05;
  const bandHeight = Math.max(height * 0.17, Math.min(height * 0.3, titleSize * 5.2));
  ctx.fillStyle = '#060C15';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = withAlpha(accent, 0.055);
  ctx.lineWidth = Math.max(1, unit * 0.0008);
  const grid = unit * 0.06;
  ctx.beginPath();
  for (let gx = margin * 0.6; gx < width - margin * 0.4; gx += grid) {
    ctx.moveTo(gx, margin * 0.4);
    ctx.lineTo(gx, height - margin * 0.4);
  }
  for (let gy = margin * 0.4; gy < height - margin * 0.4; gy += grid) {
    ctx.moveTo(margin * 0.4, gy);
    ctx.lineTo(width - margin * 0.4, gy);
  }
  ctx.stroke();
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.42, 0, width * 0.5, height * 0.42, Math.max(width, height) * 0.6);
  glow.addColorStop(0, withAlpha(accent, 0.1));
  glow.addColorStop(0.55, withAlpha(accent, 0.03));
  glow.addColorStop(1, withAlpha(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  const vignette = ctx.createRadialGradient(width / 2, height * 0.45, Math.min(width, height) * 0.22, width / 2, height * 0.45, Math.max(width, height) * 0.8);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  const topStrip = unit * 0.062;
  const contentTop = margin + topStrip;
  const contentBottom = height - margin - bandHeight;
  const contentHeight = contentBottom - contentTop;
  const sideWidth = Math.min(width * 0.21, height * 0.3);
  const heroWidth = width - margin * 2 - (sideWidth + gap) * 2;
  const heroX = margin + sideWidth + gap;
  const leftX = margin;
  const rightX = width - margin - sideWidth;
  const panelHeight = (contentHeight - gap * 2) / 3;
  ctx.save();
  ctx.shadowColor = withAlpha(accent, 0.5);
  ctx.shadowBlur = unit * 0.055;
  ctx.fillStyle = '#0A1622';
  ctx.fillRect(heroX, contentTop, heroWidth, contentHeight);
  ctx.restore();
  if (snapshot) drawCover(ctx, snapshot, heroX, contentTop, heroWidth, contentHeight);
  else paintFallback(ctx, heroX, contentTop, heroWidth, contentHeight, accent);
  ctx.strokeStyle = withAlpha(accent, 0.5);
  ctx.lineWidth = Math.max(1.5, unit * 0.0016);
  ctx.strokeRect(heroX, contentTop, heroWidth, contentHeight);
  const heroCx = heroX + heroWidth / 2;
  const heroCy = contentTop + contentHeight / 2;
  const cross = unit * 0.022;
  ctx.strokeStyle = withAlpha(accent, 0.3);
  ctx.lineWidth = Math.max(1, unit * 0.0009);
  ctx.beginPath();
  ctx.moveTo(heroCx - cross, heroCy);
  ctx.lineTo(heroCx + cross, heroCy);
  ctx.moveTo(heroCx, heroCy - cross);
  ctx.lineTo(heroCx, heroCy + cross);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(accent, 0.18);
  ctx.beginPath();
  ctx.arc(heroCx, heroCy, unit * 0.012, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(accent, 0.26);
  ctx.lineWidth = Math.max(1, unit * 0.0009);
  for (const ratio of [0.22, 0.62]) {
    const guideY = contentTop + contentHeight * ratio;
    ctx.beginPath();
    ctx.moveTo(heroX, guideY);
    ctx.lineTo(leftX + sideWidth, guideY);
    ctx.moveTo(heroX + heroWidth, guideY);
    ctx.lineTo(rightX, guideY);
    ctx.stroke();
    ctx.fillStyle = ORANGE_ACCENT;
    for (const dotX of [heroX, heroX + heroWidth]) {
      ctx.beginPath();
      ctx.arc(dotX, guideY, unit * 0.0022, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const crops = [
    { cx: 0.3, cy: 0.26, frac: 0.36, code: '01', label: 'FRONT VIEW' },
    { cx: 0.66, cy: 0.5, frac: 0.36, code: '02', label: 'DETAIL A' },
    { cx: 0.4, cy: 0.76, frac: 0.34, code: '03', label: 'DETAIL B' },
    { cx: 0.26, cy: 0.58, frac: 0.32, code: '04', label: 'SIDE VIEW' },
    { cx: 0.62, cy: 0.28, frac: 0.32, code: '05', label: 'TOP VIEW' },
    { cx: 0.74, cy: 0.78, frac: 0.32, code: '06', label: 'DETAIL C' }
  ];
  for (let index = 0; index < 3; index++) {
    const panelY = contentTop + index * (panelHeight + gap);
    drawCropPanel(ctx, snapshot, { x: leftX, y: panelY, w: sideWidth, h: panelHeight }, crops[index], accent, unit);
    const rightPanel: PanelRect = { x: rightX, y: panelY, w: sideWidth, h: panelHeight };
    if (index === 1) drawDialPanel(ctx, rightPanel, accent, unit);
    else drawCropPanel(ctx, snapshot, rightPanel, crops[index === 0 ? 3 : 5], accent, unit);
  }
  const badgeHeight = unit * 0.038;
  const badgeWidth = unit * 0.105;
  const badgeY = contentTop - topStrip * 0.72;
  const badgeRadius = badgeHeight / 2;
  ctx.strokeStyle = withAlpha(accent, 0.65);
  ctx.lineWidth = Math.max(1, unit * 0.0012);
  ctx.beginPath();
  ctx.moveTo(margin + badgeRadius, badgeY);
  ctx.lineTo(margin + badgeWidth - badgeRadius, badgeY);
  ctx.arc(margin + badgeWidth - badgeRadius, badgeY + badgeRadius, badgeRadius, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(margin + badgeRadius, badgeY + badgeHeight);
  ctx.arc(margin + badgeRadius, badgeY + badgeRadius, badgeRadius, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  const badgeSize = unit * 0.0145;
  ctx.font = `500 ${badgeSize}px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = withAlpha(accent, 0.9);
  ctx.fillText('AI 生成', margin + badgeRadius * 1.1, badgeY + badgeHeight / 2);
  ctx.textBaseline = 'alphabetic';
  const stripSize = unit * 0.0125;
  ctx.font = `500 ${stripSize}px ${MONO_STACK}`;
  ctx.fillStyle = 'rgba(160, 220, 255, 0.45)';
  ctx.textAlign = 'right';
  ctx.fillText('NOVA3D / CONCEPT SHEET', width - margin, contentTop - topStrip * 0.34);
  ctx.textAlign = 'left';
  ctx.fillStyle = withAlpha(accent, 0.22);
  ctx.fillRect(margin, contentBottom + gap * 0.3, width - margin * 2, Math.max(1, unit * 0.001));
  const foot = unit * 0.014;
  const subtitleSize = unit * 0.019;
  const footerBaseline = height - margin * 1.2;
  const subtitleBaseline = footerBaseline - subtitleSize * 2;
  ctx.font = `700 ${titleSize}px ${FONT_STACK}`;
  const lines = wrapText(ctx, state.title, width - margin * 2 - unit * 0.22, 2);
  const lineHeight = titleSize * 1.12;
  const lastBaseline = subtitleBaseline - subtitleSize * 2.2;
  const firstBaseline = lastBaseline - (lines.length - 1) * lineHeight;
  const kicker = unit * 0.0145;
  const kickerBaseline = firstBaseline - titleSize * 1.02;
  ctx.fillStyle = ORANGE_ACCENT;
  ctx.fillRect(margin, kickerBaseline - kicker * 0.75, kicker * 0.62, kicker * 0.62);
  ctx.font = `500 ${kicker}px ${MONO_STACK}`;
  ctx.fillStyle = withAlpha(accent, 0.85);
  ctx.fillText(state.tag, margin + kicker, kickerBaseline);
  ctx.font = `700 ${titleSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#EAF7FF';
  lines.forEach((line, index) => {
    ctx.fillText(line, margin, firstBaseline + index * lineHeight);
  });
  ctx.font = `400 ${subtitleSize}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(180, 214, 238, 0.7)';
  ctx.fillText(fitText(ctx, state.subtitle, width - margin * 2 - unit * 0.2), margin, subtitleBaseline);
  ctx.textAlign = 'right';
  ctx.font = `600 ${unit * 0.018}px ${FONT_STACK}`;
  ctx.fillStyle = withAlpha(accent, 0.9);
  ctx.fillText('NOVA3D', width - margin, footerBaseline - unit * 0.026);
  ctx.font = `500 ${foot}px ${MONO_STACK}`;
  ctx.fillStyle = 'rgba(150, 190, 220, 0.5)';
  ctx.fillText(dateText(), width - margin, footerBaseline);
  ctx.textAlign = 'left';
}
const PAPER_BASE = '#EFE3C6';
const PAPER_LIGHT = '#F6ECD6';
const INK_BROWN = '#6E2A1F';
const SEAL_RED = '#8E3427';
const GOLD_INK = '#B98A47';
const ROOF_GREEN = '#3C5A4A';
function createRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
function drawPaperBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = PAPER_BASE;
  ctx.fillRect(0, 0, width, height);
  const random = createRandom(20261201);
  const unit = Math.min(width, height);
  for (let index = 0; index < 7; index++) {
    const radius = unit * (0.08 + random() * 0.18);
    const cx = random() * width;
    const cy = random() * height;
    const stain = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    stain.addColorStop(0, 'rgba(126, 96, 52, 0.06)');
    stain.addColorStop(1, 'rgba(126, 96, 52, 0)');
    ctx.fillStyle = stain;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }
  ctx.lineWidth = 1;
  for (let index = 0; index < 90; index++) {
    const x = random() * width;
    const y = random() * height;
    const length = 8 + random() * unit * 0.08;
    ctx.strokeStyle = `rgba(120, 92, 52, ${0.02 + random() * 0.035})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y + (random() - 0.5) * 2);
    ctx.stroke();
  }
  for (let index = 0; index < 260; index++) {
    const x = random() * width;
    const y = random() * height;
    ctx.fillStyle = `rgba(110, 82, 46, ${0.03 + random() * 0.06})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.6 + random() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const edge = ctx.createRadialGradient(width / 2, height * 0.45, unit * 0.35, width / 2, height * 0.45, Math.max(width, height) * 0.78);
  edge.addColorStop(0, 'rgba(120, 90, 50, 0)');
  edge.addColorStop(1, 'rgba(120, 90, 50, 0.16)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, width, height);
}
function drawPaperCorners(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  margin: number,
  unit: number
): void {
  const arm = unit * 0.05;
  const inner = unit * 0.012;
  const corners: Array<[number, number, number, number]> = [
    [margin, margin, 1, 1],
    [width - margin, margin, -1, 1],
    [margin, height - margin, 1, -1],
    [width - margin, height - margin, -1, -1]
  ];
  for (const [x, y, dx, dy] of corners) {
    ctx.strokeStyle = withAlpha(INK_BROWN, 0.55);
    ctx.lineWidth = Math.max(1.5, unit * 0.0014);
    ctx.beginPath();
    ctx.moveTo(x + dx * arm, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * arm);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(GOLD_INK, 0.55);
    ctx.lineWidth = Math.max(1, unit * 0.0009);
    ctx.beginPath();
    ctx.moveTo(x + dx * arm * 0.64, y + dy * inner * 1.6);
    ctx.lineTo(x + dx * inner * 1.6, y + dy * inner * 1.6);
    ctx.lineTo(x + dx * inner * 1.6, y + dy * arm * 0.64);
    ctx.stroke();
  }
}
function drawPaperTone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  ctx.fillStyle = 'rgba(239, 227, 198, 0.13)';
  ctx.fillRect(x, y, width, height);
}
function drawPlaque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  width: number,
  height: number,
  title: string,
  unit: number
): void {
  const x = cx - width / 2;
  ctx.fillStyle = 'rgba(90, 60, 30, 0.18)';
  ctx.fillRect(x + unit * 0.004, y + unit * 0.004, width, height);
  ctx.fillStyle = SEAL_RED;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = withAlpha(GOLD_INK, 0.85);
  ctx.lineWidth = Math.max(2, unit * 0.002);
  ctx.strokeRect(x + unit * 0.006, y + unit * 0.006, width - unit * 0.012, height - unit * 0.012);
  ctx.strokeStyle = withAlpha(PAPER_LIGHT, 0.32);
  ctx.lineWidth = Math.max(1, unit * 0.001);
  ctx.strokeRect(x + unit * 0.014, y + unit * 0.014, width - unit * 0.028, height - unit * 0.028);
  const nub = unit * 0.012;
  ctx.fillStyle = withAlpha(GOLD_INK, 0.9);
  for (const [nx, ny] of [[x, y], [x + width, y], [x, y + height], [x + width, y + height]]) {
    ctx.fillRect(nx - nub / 2, ny - nub / 2, nub, nub);
  }
  const maxTextWidth = width - unit * 0.09;
  let size = unit * 0.055;
  ctx.font = `700 ${size}px ${FONT_STACK}`;
  while (size > unit * 0.028 && ctx.measureText(title).width > maxTextWidth) {
    size *= 0.94;
    ctx.font = `700 ${size}px ${FONT_STACK}`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PAPER_LIGHT;
  ctx.fillText(fitText(ctx, title, maxTextWidth), cx, y + height / 2 + unit * 0.004);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}
function drawSealMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  text: string
): void {
  ctx.fillStyle = withAlpha(SEAL_RED, 0.92);
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = withAlpha(PAPER_LIGHT, 0.8);
  ctx.lineWidth = Math.max(1, size * 0.045);
  ctx.strokeRect(x + size * 0.08, y + size * 0.08, size * 0.84, size * 0.84);
  ctx.fillStyle = PAPER_LIGHT;
  ctx.font = `700 ${size * 0.5}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + size / 2, y + size / 2 + size * 0.03);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}
function drawCircleDetail(
  ctx: CanvasRenderingContext2D,
  snapshot: HTMLCanvasElement | null,
  crop: { cx: number; cy: number; frac: number },
  cx: number,
  cy: number,
  radius: number,
  label: string,
  unit: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = PAPER_BASE;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  if (snapshot) {
    drawCrop(ctx, snapshot, crop.cx, crop.cy, crop.frac, cx - radius, cy - radius, radius * 2, radius * 2);
  }
  drawPaperTone(ctx, cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();
  ctx.strokeStyle = withAlpha(SEAL_RED, 0.85);
  ctx.lineWidth = Math.max(2, radius * 0.035);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(GOLD_INK, 0.6);
  ctx.lineWidth = Math.max(1, unit * 0.001);
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `500 ${unit * 0.014}px ${FONT_STACK}`;
  ctx.fillStyle = withAlpha(INK_BROWN, 0.75);
  ctx.fillText(label, cx, cy + radius + unit * 0.03);
  ctx.textAlign = 'left';
}
function drawVerticalSteps(
  ctx: CanvasRenderingContext2D,
  snapshot: HTMLCanvasElement | null,
  x: number,
  top: number,
  width: number,
  bottom: number,
  unit: number
): void {
  const arrow = unit * 0.045;
  const stepHeight = (bottom - top - arrow * 2) / 3;
  if (stepHeight < unit * 0.04) return;
  const stepWidth = width * 0.72;
  const stepX = x + (width - stepWidth) / 2;
  const crops = [
    { cx: 0.42, cy: 0.2, frac: 0.34 },
    { cx: 0.5, cy: 0.5, frac: 0.3 },
    { cx: 0.4, cy: 0.78, frac: 0.34 }
  ];
  const labels = ['壹', '贰', '叁'];
  crops.forEach((crop, index) => {
    const y = top + index * (stepHeight + arrow);
    ctx.fillStyle = withAlpha(PAPER_LIGHT, 0.75);
    ctx.fillRect(stepX, y, stepWidth, stepHeight);
    if (snapshot) drawCrop(ctx, snapshot, crop.cx, crop.cy, crop.frac, stepX, y, stepWidth, stepHeight);
    drawPaperTone(ctx, stepX, y, stepWidth, stepHeight);
    ctx.strokeStyle = withAlpha(INK_BROWN, 0.3);
    ctx.lineWidth = Math.max(1, unit * 0.001);
    ctx.strokeRect(stepX, y, stepWidth, stepHeight);
    const badge = unit * 0.016;
    ctx.fillStyle = SEAL_RED;
    ctx.beginPath();
    ctx.arc(stepX + badge * 0.95, y + badge * 0.95, badge, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAPER_LIGHT;
    ctx.font = `600 ${badge * 1.02}px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[index], stepX + badge * 0.95, y + badge * 0.95 + badge * 0.05);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if (index < 2) {
      const baseY = y + stepHeight;
      const centerX = stepX + stepWidth / 2;
      ctx.strokeStyle = withAlpha(SEAL_RED, 0.55);
      ctx.lineWidth = Math.max(1.5, unit * 0.0014);
      ctx.beginPath();
      ctx.moveTo(centerX, baseY + arrow * 0.16);
      ctx.lineTo(centerX, baseY + arrow * 0.74);
      ctx.stroke();
      ctx.fillStyle = withAlpha(SEAL_RED, 0.65);
      ctx.beginPath();
      ctx.moveTo(centerX, baseY + arrow * 0.9);
      ctx.lineTo(centerX - unit * 0.008, baseY + arrow * 0.68);
      ctx.lineTo(centerX + unit * 0.008, baseY + arrow * 0.68);
      ctx.closePath();
      ctx.fill();
    }
  });
}
function drawInfoCard(
  ctx: CanvasRenderingContext2D,
  snapshot: HTMLCanvasElement | null,
  panel: PanelRect,
  crop: { cx: number; cy: number; frac: number },
  header: string,
  unit: number
): void {
  const { x, y, w, h } = panel;
  ctx.fillStyle = withAlpha(PAPER_LIGHT, 0.92);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = withAlpha(INK_BROWN, 0.42);
  ctx.lineWidth = Math.max(1.2, unit * 0.0013);
  ctx.strokeRect(x, y, w, h);
  const headerHeight = unit * 0.036;
  ctx.fillStyle = SEAL_RED;
  ctx.fillRect(x, y, w, headerHeight);
  ctx.font = `600 ${unit * 0.015}px ${FONT_STACK}`;
  ctx.fillStyle = PAPER_LIGHT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(header, x + w / 2, y + headerHeight / 2 + unit * 0.002);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const padding = unit * 0.008;
  const imageX = x + padding;
  const imageY = y + headerHeight + padding;
  const imageW = w - padding * 2;
  const imageH = h - headerHeight - padding * 2;
  if (imageW <= 0 || imageH <= 0) return;
  ctx.fillStyle = PAPER_BASE;
  ctx.fillRect(imageX, imageY, imageW, imageH);
  if (snapshot) drawCrop(ctx, snapshot, crop.cx, crop.cy, crop.frac, imageX, imageY, imageW, imageH);
  drawPaperTone(ctx, imageX, imageY, imageW, imageH);
  ctx.strokeStyle = withAlpha(INK_BROWN, 0.25);
  ctx.lineWidth = 1;
  ctx.strokeRect(imageX + 0.5, imageY + 0.5, imageW - 1, imageH - 1);
}
function drawRouteStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  unit: number
): void {
  ctx.fillStyle = withAlpha(PAPER_LIGHT, 0.7);
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = withAlpha(INK_BROWN, 0.3);
  ctx.lineWidth = Math.max(1, unit * 0.0011);
  ctx.strokeRect(x, y, width, height);
  const lineY = y + height * 0.42;
  const startX = x + width * 0.12;
  const endX = x + width * 0.88;
  ctx.strokeStyle = withAlpha(SEAL_RED, 0.6);
  ctx.lineWidth = Math.max(2, unit * 0.0018);
  ctx.beginPath();
  ctx.moveTo(startX, lineY);
  ctx.lineTo(endX, lineY);
  ctx.stroke();
  const labels = ['全景 · OVERVIEW', '形制 · FORM', '工艺 · CRAFT'];
  for (let index = 0; index < 3; index++) {
    const dotX = startX + ((endX - startX) * index) / 2;
    ctx.fillStyle = PAPER_LIGHT;
    ctx.beginPath();
    ctx.arc(dotX, lineY, unit * 0.011, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = withAlpha(SEAL_RED, 0.8);
    ctx.lineWidth = Math.max(1.5, unit * 0.0016);
    ctx.beginPath();
    ctx.arc(dotX, lineY, unit * 0.011, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = SEAL_RED;
    ctx.beginPath();
    ctx.arc(dotX, lineY, unit * 0.0045, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = `500 ${unit * 0.0115}px ${FONT_STACK}`;
    ctx.fillStyle = withAlpha(INK_BROWN, 0.78);
    ctx.fillText(labels[index], dotX, lineY + unit * 0.034);
    ctx.textAlign = 'left';
  }
}
function drawParagraph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  text: string,
  unit: number
): void {
  ctx.fillStyle = withAlpha(PAPER_LIGHT, 0.55);
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = withAlpha(INK_BROWN, 0.28);
  ctx.lineWidth = Math.max(1, unit * 0.0011);
  ctx.strokeRect(x, y, width, height);
  const padding = unit * 0.016;
  const fontSize = unit * 0.0125;
  const lineHeight = fontSize * 1.85;
  ctx.font = `400 ${fontSize}px ${FONT_STACK}`;
  ctx.fillStyle = withAlpha(INK_BROWN, 0.72);
  const maxLines = Math.min(3, Math.max(1, Math.floor((height - padding * 2) / lineHeight)));
  const lines = wrapText(ctx, text, width - padding * 2, maxLines);
  lines.forEach((line, index) => {
    ctx.fillText(line, x + padding, y + padding + fontSize + index * lineHeight);
  });
}
function drawGuofeng(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: HTMLCanvasElement | null,
  state: PosterState
): void {
  const unit = Math.min(width, height);
  const margin = unit * 0.045;
  const gap = unit * 0.016;
  drawPaperBackground(ctx, width, height);
  ctx.strokeStyle = withAlpha(INK_BROWN, 0.35);
  ctx.lineWidth = Math.max(1, unit * 0.0012);
  ctx.strokeRect(margin * 0.6, margin * 0.6, width - margin * 1.2, height - margin * 1.2);
  drawPaperCorners(ctx, width, height, margin, unit);
  const plaqueWidth = Math.min(width * 0.62, width - margin * 4);
  const plaqueHeight = unit * 0.075;
  const plaqueY = margin * 1.25;
  const plaqueMidY = plaqueY + plaqueHeight / 2;
  ctx.strokeStyle = withAlpha(GOLD_INK, 0.6);
  ctx.lineWidth = Math.max(1, unit * 0.001);
  ctx.beginPath();
  ctx.moveTo(margin * 1.4, plaqueMidY);
  ctx.lineTo(width / 2 - plaqueWidth / 2 - unit * 0.03, plaqueMidY);
  ctx.moveTo(width / 2 + plaqueWidth / 2 + unit * 0.03, plaqueMidY);
  ctx.lineTo(width - margin * 1.4, plaqueMidY);
  ctx.stroke();
  ctx.fillStyle = withAlpha(GOLD_INK, 0.8);
  for (const diamondX of [width / 2 - plaqueWidth / 2 - unit * 0.02, width / 2 + plaqueWidth / 2 + unit * 0.02]) {
    ctx.beginPath();
    ctx.moveTo(diamondX, plaqueMidY - unit * 0.006);
    ctx.lineTo(diamondX + unit * 0.008, plaqueMidY);
    ctx.lineTo(diamondX, plaqueMidY + unit * 0.006);
    ctx.lineTo(diamondX - unit * 0.008, plaqueMidY);
    ctx.closePath();
    ctx.fill();
  }
  drawPlaque(ctx, width / 2, plaqueY, plaqueWidth, plaqueHeight, state.title, unit);
  const subtitleBaseline = plaqueY + plaqueHeight + unit * 0.045;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${unit * 0.02}px ${FONT_STACK}`;
  ctx.fillStyle = withAlpha(INK_BROWN, 0.85);
  ctx.fillText(fitText(ctx, state.subtitle, width - margin * 4), width / 2, subtitleBaseline);
  ctx.font = `600 ${unit * 0.0125}px ${MONO_STACK}`;
  ctx.fillStyle = withAlpha(ROOF_GREEN, 0.85);
  ctx.fillText(state.tag, width / 2, subtitleBaseline + unit * 0.03);
  ctx.textAlign = 'left';
  const contentTop = subtitleBaseline + unit * 0.07;
  const bottomArea = height * 0.245;
  const heroBottom = height - margin - bottomArea;
  const heroHeight = heroBottom - contentTop;
  const sideWidth = Math.min(width * 0.19, height * 0.26);
  const heroWidth = width - margin * 2 - (sideWidth + gap) * 2;
  const heroX = margin + sideWidth + gap;
  const rightX = width - margin - sideWidth;
  ctx.fillStyle = withAlpha(PAPER_LIGHT, 0.7);
  ctx.fillRect(heroX, contentTop, heroWidth, heroHeight);
  if (snapshot) drawCover(ctx, snapshot, heroX, contentTop, heroWidth, heroHeight);
  drawPaperTone(ctx, heroX, contentTop, heroWidth, heroHeight);
  ctx.strokeStyle = withAlpha(INK_BROWN, 0.55);
  ctx.lineWidth = Math.max(2, unit * 0.0018);
  ctx.strokeRect(heroX, contentTop, heroWidth, heroHeight);
  ctx.strokeStyle = withAlpha(GOLD_INK, 0.5);
  ctx.lineWidth = Math.max(1, unit * 0.001);
  ctx.strokeRect(heroX + unit * 0.008, contentTop + unit * 0.008, heroWidth - unit * 0.016, heroHeight - unit * 0.016);
  const radius = Math.min(sideWidth * 0.46, heroHeight * 0.176);
  const circleCx = margin + sideWidth / 2;
  const circles: Array<{ cy: number; crop: { cx: number; cy: number; frac: number }; label: string }> = [
    {
      cy: contentTop + radius + unit * 0.012,
      crop: { cx: 0.32, cy: 0.32, frac: 0.4 },
      label: '细部 · 构件'
    }
  ];
  const secondCircleY = contentTop + radius * 3 + unit * 0.09;
  if (secondCircleY + radius + unit * 0.05 < heroBottom) {
    circles.push({
      cy: secondCircleY,
      crop: { cx: 0.7, cy: 0.62, frac: 0.4 },
      label: '纹样 · 装饰'
    });
  }
  for (const circle of circles) {
    drawCircleDetail(ctx, snapshot, circle.crop, circleCx, circle.cy, radius, circle.label, unit);
    ctx.strokeStyle = withAlpha(INK_BROWN, 0.4);
    ctx.lineWidth = Math.max(1, unit * 0.0009);
    ctx.setLineDash([unit * 0.008, unit * 0.007]);
    ctx.beginPath();
    ctx.moveTo(circleCx + radius, circle.cy);
    ctx.lineTo(heroX, circle.cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = withAlpha(SEAL_RED, 0.8);
    ctx.beginPath();
    ctx.arc(circleCx + radius, circle.cy, unit * 0.0026, 0, Math.PI * 2);
    ctx.fill();
  }
  const lastCircle = circles[circles.length - 1];
  drawVerticalSteps(
    ctx,
    snapshot,
    margin,
    lastCircle.cy + radius + unit * 0.1,
    sideWidth,
    heroBottom,
    unit
  );
  const cardGap = gap;
  const cardHeight = (heroHeight - cardGap * 2) / 3;
  const cards = [
    { header: '正立面 · FRONT', crop: { cx: 0.5, cy: 0.4, frac: 0.42 } },
    { header: '侧立面 · SIDE', crop: { cx: 0.28, cy: 0.55, frac: 0.4 } },
    { header: '细部 · DETAIL', crop: { cx: 0.72, cy: 0.62, frac: 0.38 } }
  ];
  cards.forEach((card, index) => {
    drawInfoCard(
      ctx,
      snapshot,
      { x: rightX, y: contentTop + index * (cardHeight + cardGap), w: sideWidth, h: cardHeight },
      card.crop,
      card.header,
      unit
    );
  });
  const routeY = heroBottom + gap * 1.3;
  const routeHeight = unit * 0.085;
  drawRouteStrip(ctx, margin, routeY, width - margin * 2, routeHeight, unit);
  const paragraphY = routeY + routeHeight + gap;
  const footerBaseline = height - margin * 1.35;
  const paragraphHeight = footerBaseline - unit * 0.055 - paragraphY;
  if (paragraphHeight > unit * 0.05) {
    drawParagraph(
      ctx,
      margin,
      paragraphY,
      width - margin * 2,
      paragraphHeight,
      `本图由 NOVA3D 实时三维场景取景合成，版式取自复古文旅科普长图 · ${state.tag}`,
      unit
    );
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 ${unit * 0.013}px ${FONT_STACK}`;
  ctx.fillStyle = withAlpha(INK_BROWN, 0.6);
  ctx.fillText('NOVA3D · 生成式三维视觉', margin, footerBaseline);
  ctx.textAlign = 'right';
  ctx.fillStyle = withAlpha(INK_BROWN, 0.55);
  ctx.fillText(dateText(), width - margin - unit * 0.075, footerBaseline);
  ctx.textAlign = 'left';
  drawSealMark(ctx, width - margin - unit * 0.058, footerBaseline - unit * 0.046, unit * 0.058, '印');
}
function drawPoster(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: HTMLCanvasElement | null,
  template: TemplateKey,
  state: PosterState
): void {
  ctx.clearRect(0, 0, width, height);
  switch (template) {
    case 'minimal':
      drawMinimal(ctx, width, height, snapshot, state);
      break;
    case 'neon':
      drawNeon(ctx, width, height, snapshot, state);
      break;
    case 'film':
      drawFilm(ctx, width, height, snapshot, state);
      break;
    case 'blueprint':
      drawBlueprint(ctx, width, height, snapshot, state);
      break;
    case 'guofeng':
      drawGuofeng(ctx, width, height, snapshot, state);
      break;
    default:
      drawDeepSpace(ctx, width, height, snapshot, state);
  }
}
export function setupPosterPanel(options: PosterPanelOptions): PosterPanel {
  const titleInput = document.getElementById('poster-title') as HTMLInputElement | null;
  const subtitleInput = document.getElementById('poster-subtitle') as HTMLInputElement | null;
  const tagInput = document.getElementById('poster-tag') as HTMLInputElement | null;
  const layoutSelect = document.getElementById('poster-layout') as HTMLSelectElement | null;
  const templateSelect = document.getElementById('poster-template') as HTMLSelectElement | null;
  const accentInput = document.getElementById('poster-accent') as HTMLInputElement | null;
  const preview = document.getElementById('poster-preview') as HTMLCanvasElement | null;
  const refreshButton = document.getElementById('poster-refresh') as HTMLButtonElement | null;
  const downloadButton = document.getElementById('poster-download') as HTMLButtonElement | null;
  const status = document.getElementById('poster-status') as HTMLDivElement | null;
  const menuButton = document.getElementById('poster-menu-btn') as HTMLButtonElement | null;
  const noop: PosterPanel = { render: () => undefined };
  if (!titleInput || !subtitleInput || !tagInput || !layoutSelect || !templateSelect || !accentInput || !preview) {
    return noop;
  }
  const ctx = preview.getContext('2d');
  if (!ctx) return noop;
  const canvasContext = ctx;
  const titleField = titleInput;
  const subtitleField = subtitleInput;
  const tagField = tagInput;
  const layoutField = layoutSelect;
  const templateField = templateSelect;
  const accentField = accentInput;
  const previewCanvas = preview;
  let timer = 0;
  function renderNow(): void {
    const layout = LAYOUTS[layoutField.value as LayoutKey] ?? LAYOUTS.portrait;
    const template = (templateField.value as TemplateKey) ?? 'deepspace';
    const state: PosterState = {
      title: titleField.value.trim() || '未命名海报',
      subtitle: subtitleField.value.trim(),
      tag: tagField.value.trim(),
      accent: accentField.value || '#57C4FF'
    };
    const snapshot = options.captureScene();
    if (previewCanvas.width !== layout.width) previewCanvas.width = layout.width;
    if (previewCanvas.height !== layout.height) previewCanvas.height = layout.height;
    drawPoster(canvasContext, layout.width, layout.height, snapshot, template, state);
    if (status) {
      status.textContent = snapshot
        ? `已合成 ${layout.width}×${layout.height} 海报 · 场景源图 ${snapshot.width}×${snapshot.height}`
        : `未读取到 3D 画面，已用纯色背景合成 ${layout.width}×${layout.height} 海报`;
    }
  }
  function schedule(): void {
    window.clearTimeout(timer);
    timer = window.setTimeout(renderNow, 120);
  }
  for (const input of [titleField, subtitleField, tagField]) {
    input.addEventListener('input', schedule);
  }
  for (const select of [layoutField, templateField]) {
    select.addEventListener('change', schedule);
  }
  accentField.addEventListener('change', schedule);
  refreshButton?.addEventListener('click', renderNow);
  menuButton?.addEventListener('click', () => {
    window.setTimeout(renderNow, 0);
  });
  downloadButton?.addEventListener('click', () => {
    renderNow();
    previewCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nova3d-poster-${Date.now()}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      if (status) status.textContent = `已导出 ${previewCanvas.width}×${previewCanvas.height} 海报 PNG`;
    }, 'image/png');
  });
  return { render: renderNow };
}
