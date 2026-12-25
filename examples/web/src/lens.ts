import type { CameraNode, OrbitControls } from '@nova3d/engine';
export interface LensPanelOptions {
  controls: OrbitControls;
  cameraNode: CameraNode;
  canvas: HTMLCanvasElement;
}
export interface LensPanel {
  sync: () => void;
}
const DEG = Math.PI / 180;
const HALF_SENSOR = 18;
interface EffectRecipe {
  contrast: number;
  saturate: number;
  sepia: number;
  grayscale: number;
  hue: number;
  brightness: number;
  vignette: number;
}
const EFFECTS: Record<string, EffectRecipe> = {
  none: { contrast: 1, saturate: 1, sepia: 0, grayscale: 0, hue: 0, brightness: 1, vignette: 0 },
  cinema: { contrast: 1.12, saturate: 0.94, sepia: 0.1, grayscale: 0, hue: -6, brightness: 1, vignette: 0.45 },
  mono: { contrast: 1.18, saturate: 1, sepia: 0, grayscale: 1, hue: 0, brightness: 1, vignette: 0.35 },
  retro: { contrast: 1.06, saturate: 0.85, sepia: 0.42, grayscale: 0, hue: 0, brightness: 0.98, vignette: 0.5 },
  cool: { contrast: 1.05, saturate: 1.15, sepia: 0, grayscale: 0, hue: -12, brightness: 1.02, vignette: 0.25 },
  punch: { contrast: 1.4, saturate: 1.08, sepia: 0, grayscale: 0, hue: 0, brightness: 1, vignette: 0.15 }
};
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
function normalizeDegrees(radians: number): number {
  const degrees = radians / DEG;
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}
function buildFilter(recipe: EffectRecipe, amount: number): string {
  const parts: string[] = [];
  const contrast = 1 + (recipe.contrast - 1) * amount;
  const saturate = 1 + (recipe.saturate - 1) * amount;
  const brightness = 1 + (recipe.brightness - 1) * amount;
  if (Math.abs(contrast - 1) > 0.001) parts.push(`contrast(${contrast.toFixed(3)})`);
  if (Math.abs(saturate - 1) > 0.001) parts.push(`saturate(${saturate.toFixed(3)})`);
  if (Math.abs(brightness - 1) > 0.001) parts.push(`brightness(${brightness.toFixed(3)})`);
  if (recipe.sepia > 0) parts.push(`sepia(${(recipe.sepia * amount).toFixed(3)})`);
  if (recipe.grayscale > 0) parts.push(`grayscale(${(recipe.grayscale * amount).toFixed(3)})`);
  if (Math.abs(recipe.hue) > 0.1) parts.push(`hue-rotate(${(recipe.hue * amount).toFixed(1)}deg)`);
  return parts.length ? parts.join(' ') : 'none';
}
export function setupLensPanel(options: LensPanelOptions): LensPanel {
  const menuButton = document.getElementById('lens-menu-btn');
  const yawInput = document.getElementById('lens-yaw') as HTMLInputElement | null;
  const pitchInput = document.getElementById('lens-pitch') as HTMLInputElement | null;
  const rollInput = document.getElementById('lens-roll') as HTMLInputElement | null;
  const distanceInput = document.getElementById('lens-distance') as HTMLInputElement | null;
  const focalInput = document.getElementById('lens-focal') as HTMLInputElement | null;
  const presetSelect = document.getElementById('lens-preset') as HTMLSelectElement | null;
  const effectInput = document.getElementById('lens-effect') as HTMLInputElement | null;
  const resetButton = document.getElementById('lens-reset') as HTMLButtonElement | null;
  const syncButton = document.getElementById('lens-sync') as HTMLButtonElement | null;
  const overlay = document.getElementById('lens-overlay') as HTMLDivElement | null;
  const yawValue = document.getElementById('lens-yaw-value');
  const pitchValue = document.getElementById('lens-pitch-value');
  const rollValue = document.getElementById('lens-roll-value');
  const distanceValue = document.getElementById('lens-distance-value');
  const focalValue = document.getElementById('lens-focal-value');
  const effectValue = document.getElementById('lens-effect-value');
  const status = document.getElementById('lens-status');
  const noop: LensPanel = { sync: () => undefined };
  if (
    !yawInput || !pitchInput || !rollInput || !distanceInput || !focalInput ||
    !presetSelect || !effectInput || !resetButton || !syncButton
  ) {
    return noop;
  }
  const controls = options.controls;
  const camera = options.cameraNode.camera;
  const yawField = yawInput as HTMLInputElement;
  const pitchField = pitchInput as HTMLInputElement;
  const rollField = rollInput as HTMLInputElement;
  const distanceField = distanceInput as HTMLInputElement;
  const focalField = focalInput as HTMLInputElement;
  const presetField = presetSelect as HTMLSelectElement;
  const effectField = effectInput as HTMLInputElement;
  function updateLabels(): void {
    if (yawValue) yawValue.textContent = `${Math.round(Number(yawField.value))}°`;
    if (pitchValue) pitchValue.textContent = `${Math.round(Number(pitchField.value))}°`;
    if (rollValue) rollValue.textContent = `${Math.round(Number(rollField.value))}°`;
    if (distanceValue) distanceValue.textContent = `${Number(distanceField.value).toFixed(1)}`;
    if (focalValue) focalValue.textContent = `${Math.round(Number(focalField.value))}mm`;
    if (effectValue) effectValue.textContent = `${Math.round(Number(effectField.value))}%`;
  }
  function applyEffect(): void {
    const recipe = EFFECTS[presetField.value] ?? EFFECTS.none;
    const amount = clamp(Number(effectField.value) / 100, 0, 1);
    options.canvas.style.filter = buildFilter(recipe, amount);
    if (overlay) overlay.style.opacity = String(recipe.vignette * amount);
    if (status) {
      status.textContent = `视角 ${camera.fov.toFixed(0)}° · 距离 ${controls.distance.toFixed(1)} · 效果强度 ${Math.round(amount * 100)}%`;
    }
    updateLabels();
  }
  function applyDirection(): void {
    const azimuth = Number(yawField.value) * DEG;
    const polar = (90 - Number(pitchField.value)) * DEG;
    controls.setOrientation(azimuth, polar);
    updateLabels();
  }
  function applyFocal(): void {
    const focal = clamp(Number(focalField.value), 8, 200);
    const fov = clamp((2 * Math.atan(HALF_SENSOR / focal)) / DEG, 8, 120);
    camera.setPerspective(fov, camera.near, camera.far);
    applyEffect();
  }
  function sync(): void {
    const elevation = 90 - controls.polar / DEG;
    yawField.value = String(Math.round(normalizeDegrees(controls.azimuth)));
    pitchField.value = String(Math.round(clamp(elevation, -89, 89)));
    rollField.value = String(Math.round(controls.roll / DEG));
    distanceField.value = controls.distance.toFixed(1);
    const focal = HALF_SENSOR / Math.tan((camera.fov * DEG) / 2);
    focalField.value = String(Math.round(clamp(focal, 8, 200)));
    applyEffect();
  }
  yawField.addEventListener('input', applyDirection);
  pitchField.addEventListener('input', applyDirection);
  rollField.addEventListener('input', () => {
    controls.setRoll(Number(rollField.value) * DEG);
    applyEffect();
  });
  distanceField.addEventListener('input', () => {
    controls.setDistance(Number(distanceField.value));
    applyEffect();
  });
  focalField.addEventListener('input', applyFocal);
  presetField.addEventListener('change', applyEffect);
  effectField.addEventListener('input', applyEffect);
  syncButton.addEventListener('click', sync);
  resetButton.addEventListener('click', () => {
    yawField.value = '45';
    pitchField.value = '30';
    rollField.value = '0';
    distanceField.value = '10.5';
    focalField.value = '35';
    presetField.value = 'none';
    effectField.value = '60';
    applyDirection();
    controls.setRoll(0);
    controls.setDistance(10.5);
    applyFocal();
  });
  menuButton?.addEventListener('click', () => {
    window.setTimeout(sync, 0);
  });
  return { sync };
}
