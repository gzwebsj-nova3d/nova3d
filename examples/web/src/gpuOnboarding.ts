import { classifyGPU, gpuKindLabel, type GPUPreference, type GPUInfo } from '@nova3d/engine';
const STORAGE_KEY = 'nova3d.gpuPreference';
const PREFS: GPUPreference[] = ['high-performance', 'low-power', 'default'];
interface Choice {
  value: GPUPreference;
  title: string;
  subtitle: string;
  detail: string;
  icon: string;
}
const CHOICES: Choice[] = [
  {
    value: 'high-performance',
    title: '高性能显卡',
    subtitle: '优先使用独立显卡',
    detail: '适合 3D 建模、复杂场景与高帧率渲染；功耗与发热更高。',
    icon: '⚡'
  },
  {
    value: 'low-power',
    title: '省电显卡',
    subtitle: '优先使用集成显卡',
    detail: '适合笔记本电池供电、轻量浏览；功耗更低但复杂场景帧率受限。',
    icon: '🔋'
  },
  {
    value: 'default',
    title: '系统自动',
    subtitle: '由浏览器/系统决定',
    detail: '不指定偏好，交给定制策略（如双显卡机器的驱动自动切换）。',
    icon: '⚙'
  }
];
function isValidPref(value: string | null): value is GPUPreference {
  return value !== null && (PREFS as string[]).includes(value);
}
export function readSavedGPUPreference(): GPUPreference | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return isValidPref(saved) ? saved : null;
  } catch {
    return null;
  }
}
export function saveGPUPreference(pref: GPUPreference): void {
  try {
    localStorage.setItem(STORAGE_KEY, pref);
  } catch {
  }
}
export function clearGPUPreference(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
  }
}
export function probeGPU(preference: GPUPreference): GPUInfo | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const attrs: WebGLContextAttributes = {
    powerPreference: preference === 'default' ? 'default' : preference,
    failIfMajorPerformanceCaveat: false
  };
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    gl = (canvas.getContext('webgl2', attrs) ??
      canvas.getContext('webgl', attrs)) as WebGLRenderingContext | WebGL2RenderingContext | null;
    if (!gl) return null;
    const UNMASKED_VENDOR = 0x9245;
    const UNMASKED_RENDERER = 0x9246;
    let vendor = String(gl.getParameter(gl.VENDOR) ?? 'unknown');
    let renderer = String(gl.getParameter(gl.RENDERER) ?? 'unknown');
    let unmasked = false;
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const rv = String(gl.getParameter(UNMASKED_VENDOR) ?? vendor);
        const rr = String(gl.getParameter(UNMASKED_RENDERER) ?? renderer);
        if (rr !== renderer || rv !== vendor) {
          vendor = rv;
          renderer = rr;
          unmasked = true;
        }
      }
    } catch {
    }
    const label = `${vendor} ${renderer}`;
    const software = /swiftshader|llvmpipe|softpipe|software\s*rasterizer|basic\s*render/i.test(label);
    const kind = software ? 'software' : classifyGPU(renderer, vendor);
    return { vendor, renderer, unmasked, software, kind };
  } catch {
    return null;
  } finally {
    try {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
    }
  }
}
export function resolveInitialGPUPreference(): GPUPreference | null {
  const params = new URLSearchParams(location.search);
  if (params.get('gpu_setup') === '1') return null;
  const urlPref = params.get('gpu');
  if (isValidPref(urlPref)) {
    saveGPUPreference(urlPref);
    return urlPref;
  }
  return readSavedGPUPreference();
}
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
export function showGPUOnboarding(): Promise<GPUPreference> {
  return new Promise((resolve) => {
    const overlay = el('div', 'gpu-onboard-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '首次显卡配置');
    const card = el('div', 'gpu-onboard-card');
    card.appendChild(el('div', 'gpu-onboard-kicker', 'NOVA3D · 首次配置'));
    card.appendChild(el('h1', 'gpu-onboard-title', '选择渲染显卡'));
    card.appendChild(el(
      'p',
      'gpu-onboard-lead',
      '本应用是 3D 渲染程序，显卡选择会影响流畅度与功耗。浏览器无法列出物理显卡清单，' +
      '请选择偏好，由浏览器映射到实际设备。你的选择会保存在本机，下次自动沿用。'
    ));
    const detected = probeGPU('default');
    const probe = el('div', 'gpu-onboard-probe');
    if (detected) {
      const name = detected.unmasked ? detected.renderer : `${detected.renderer}（浏览器未披露型号）`;
      const kind = detected.kind ?? classifyGPU(detected.renderer, detected.vendor);
      probe.appendChild(el('span', 'gpu-onboard-probe-label', '浏览器实际使用：'));
      probe.appendChild(el('span', 'gpu-onboard-probe-value', name));
      const badge = el('span', `gpu-onboard-kind gpu-kind-${kind}`, gpuKindLabel(kind));
      probe.appendChild(badge);
      if (detected.software) {
        probe.appendChild(el('span', 'gpu-onboard-warn',
          '当前是软件渲染，未启用硬件加速。请检查浏览器的硬件加速设置。'));
      }
    } else {
      probe.appendChild(el('span', 'gpu-onboard-probe-label', '当前环境未提供 WebGL，将使用兼容渲染。'));
    }
    card.appendChild(probe);
    const detectedKind = detected ? (detected.kind ?? classifyGPU(detected.renderer, detected.vendor)) : 'unknown';
    if (detectedKind !== 'discrete') {
      const notice = el('div', 'gpu-onboard-notice');
      notice.appendChild(el('div', 'gpu-onboard-notice-title', '⚠ Windows 双显卡说明'));
      notice.appendChild(el('div', 'gpu-onboard-notice-body',
        '你机器的网页渲染目前没有用上 NVIDIA 独显。Windows 下浏览器的 powerPreference 只是「提示」，' +
        'Chrome/Edge 会始终使用系统指定的那块卡，因此仅在本窗口选「高性能显卡」无法真正切到独显。' +
        '要强制浏览器使用独显，请在项目根目录运行：'));
      const code = el('code', 'gpu-onboard-code', 'npm run gpu:high');
      notice.appendChild(code);
      notice.appendChild(el('div', 'gpu-onboard-notice-foot',
        '该命令会写入 Windows 每应用 GPU 偏好（GpuPreference=2）。运行后需完全关闭浏览器再重新打开，' +
        '刷新本页面确认 HUD 显示 NVIDIA。可用 npm run gpu:status 查看当前状态，npm run gpu:auto 恢复自动。'));
      card.appendChild(notice);
    }
    const list = el('div', 'gpu-onboard-list');
    let settled = false;
    let onKey: ((event: KeyboardEvent) => void) | null = null;
    function choose(pref: GPUPreference): void {
      if (settled) return;
      settled = true;
      saveGPUPreference(pref);
      try {
        const url = new URL(location.href);
        if (url.searchParams.has('gpu_setup')) {
          url.searchParams.delete('gpu_setup');
          history.replaceState(null, '', url.toString());
        }
      } catch {
      }
      if (onKey) window.removeEventListener('keydown', onKey);
      overlay.classList.add('gpu-onboard-leaving');
      window.setTimeout(() => {
        overlay.remove();
        resolve(pref);
      }, 180);
    }
    for (const choice of CHOICES) {
      const button = el('button', 'gpu-onboard-option');
      button.type = 'button';
      button.dataset.pref = choice.value;
      const icon = el('span', 'gpu-onboard-icon', choice.icon);
      icon.setAttribute('aria-hidden', 'true');
      const body = el('span', 'gpu-onboard-option-body');
      body.appendChild(el('span', 'gpu-onboard-option-title', choice.title));
      body.appendChild(el('span', 'gpu-onboard-option-sub', choice.subtitle));
      body.appendChild(el('span', 'gpu-onboard-option-detail', choice.detail));
      button.appendChild(icon);
      button.appendChild(body);
      button.addEventListener('click', () => choose(choice.value));
      list.appendChild(button);
    }
    card.appendChild(list);
    const foot = el(
      'div',
      'gpu-onboard-foot',
      '选择后立即生效并保存在本机，下次自动沿用；可在顶部菜单「显卡」随时重新选择。'
    );
    card.appendChild(foot);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    onKey = (event: KeyboardEvent): void => {
      const index = Number(event.key) - 1;
      if (index >= 0 && index < CHOICES.length) {
        event.preventDefault();
        choose(CHOICES[index].value);
      }
    };
    window.addEventListener('keydown', onKey);
  });
}
export function restartGPUOnboarding(): void {
  clearGPUPreference();
  const url = new URL(location.href);
  url.searchParams.delete('gpu');
  url.searchParams.set('gpu_setup', '1');
  location.replace(url.toString());
}
