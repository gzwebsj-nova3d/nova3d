import { Color, Geometry, Material, Mesh } from '@nova3d/engine';
import {
  createDdpdmState,
  stepDdpdm,
  type DdpdmParams,
  type DdpdmParticle,
  type DdpdmState
} from '@nova3d/xiaomo/spatial';
export interface DdpdmPluginOptions {
  mount: HTMLElement;
  addMesh: (mesh: Mesh) => void;
  getAnchor: () => { x: number; y: number; z: number };
  getRadius: () => number;
  onRequestExclusive?: () => void;
}
export interface DdpdmStats {
  enabled: boolean;
  N: number;
  step: number;
  Vo: number;
  K: number;
  gamma: number;
  fused: number;
  split1: number;
  split2: number;
  GP: number;
  B_OR: number;
  B_AND: number;
  P: number;
}
const TAU = Math.PI * 2;
const MAX_PARTICLES = 2200;
interface MeshRef {
  mesh: any;
  position: Float32Array;
  stride: number;
  offset: number;
  vertexCount: number;
}
function pickMesh(): MeshRef | null {
  const nova = (window as any).nova;
  const root = nova?.activeModel?.root || nova?.engine?.world?.root;
  if (!root || typeof root.traverse !== 'function') return null;
  let best: MeshRef | null = null;
  root.traverse((node: any) => {
    if (!node || node.visible === false || !node.geometry?.data?.attributes?.position) return;
    if (node.userData?.isPointCloudFX || node.userData?.isDdpdmFX) return;
    const attr = node.geometry.data.attributes.position;
    if (!attr.data || attr.data.length < 9) return;
    const size = attr.size || 3;
    const stride = attr.stride ? attr.stride / 4 : size;
    const offset = attr.offset ? attr.offset / 4 : 0;
    const vertexCount = node.geometry.vertexCount ?? Math.floor((attr.data.length - offset) / stride);
    if (vertexCount < 3) return;
    if (!best || vertexCount > best.vertexCount) {
      best = { mesh: node, position: attr.data as Float32Array, stride, offset, vertexCount };
    }
  });
  return best;
}
function sampleParticles(anchor: { x: number; y: number; z: number }, radius: number): Array<Omit<DdpdmParticle, 'w' | 'b'> & { w?: number; b?: number }> {
  const ref = pickMesh();
  const out: Array<Omit<DdpdmParticle, 'w' | 'b'> & { w?: number; b?: number }> = [];
  if (ref && ref.vertexCount > 8) {
    const N = Math.min(MAX_PARTICLES, ref.vertexCount);
    for (let i = 0; i < N; i++) {
      const vi = Math.min(ref.vertexCount - 1, Math.floor(i * ref.vertexCount / N));
      const base = ref.offset + vi * ref.stride;
      out.push({
        id: i,
        x: ref.position[base] - anchor.x,
        y: ref.position[base + 2] - anchor.z,                           
        w: 0.25 + ((i * 37) % 100) / 160,
        b: (i % 5 === 0) ? 1 : 0
      });
    }
    return out;
  }
  for (let i = 0; i < 900; i++) {
    const t = (i / 900) * TAU * 3;
    const p = Math.PI * (((i % 23) + 0.5) / 23) - Math.PI / 2;
    const r = radius * (0.6 + ((i * 13) % 17) / 40);
    out.push({
      id: i,
      x: r * Math.cos(p) * Math.cos(t),
      y: r * Math.cos(p) * Math.sin(t),
      w: 0.3 + ((i * 29) % 100) / 170,
      b: (i % 7 === 0) ? 1 : 0
    });
  }
  return out;
}
function createPanel(mount: HTMLElement, onChange: (key: keyof DdpdmParams, value: number) => void, onToggle: () => void): {
  panel: HTMLElement;
  readout: HTMLElement;
  destroy: () => void;
  setStateText: (text: string) => void;
  setToggleText: (text: string) => void;
} {
  const panel = document.createElement('div');
  panel.className = 'ddpdm-panel';
  panel.style.cssText = 'margin-top:10px;padding:10px;border:1px solid #354b66;border-radius:9px;background:rgba(20,32,48,.6);font-size:12px;color:#dce9fb;';
  panel.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
      <button type="button" data-ddpdm="toggle" class="mini-btn">启动 DDPDM 粒子域</button>
      <span data-ddpdm="state" style="opacity:.65">未启用</span>
    </div>
    <div class="ddpdm-sliders" style="display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;">
      ${([
        ['P', '压力 P', 0, 3, 1.2, 0.05],
        ['Pc', '阈值 Pc', 0, 3, 0.5, 0.05],
        ['sx', '偏移 sx', 0, 0.1, 0.012, 0.001],
        ['sy', '偏移 sy', 0, 0.1, 0.006, 0.001],
        ['k', '复合 k', 0, 5, 1.2, 0.1],
        ['eta', '耦合 η', 0, 0.2, 0.02, 0.005],
        ['rho', '平滑 ρ', 0.05, 1, 0.35, 0.05],
        ['theta', '分裂 θ', -1, 1, 0, 0.05]
      ] as Array<[string, string, number, number, number, number]>).map(([key, label, min, max, val, step]) =>
        `<label style="display:flex;flex-direction:column;gap:2px;">
           <span>${label} <b data-ddpdm="v-${key}">${val}</b></span>
           <input type="range" data-ddpdm-key="${key}" min="${min}" max="${max}" step="${step}" value="${val}" style="width:100%;">
         </label>`
      ).join('')}
    </div>
    <div class="ddpdm-readout" style="margin-top:9px;padding:6px 8px;border-radius:6px;background:rgba(8,16,28,.75);font-family:monospace;line-height:1.6;">待启动</div>
  `;
  mount.append(panel);
  const stateEl = panel.querySelector('[data-ddpdm="state"]') as HTMLElement;
  const readout = panel.querySelector('.ddpdm-readout') as HTMLElement;
  const toggleBtn = panel.querySelector('[data-ddpdm="toggle"]') as HTMLButtonElement;
  for (const input of Array.from(panel.querySelectorAll<HTMLInputElement>('input[data-ddpdm-key]'))) {
    input.addEventListener('input', () => {
      const key = input.dataset.ddpdmKey as keyof DdpdmParams;
      const value = Number(input.value);
      const label = panel.querySelector(`[data-ddpdm="v-${key}"]`);
      if (label) label.textContent = String(value);
      onChange(key, value);
    });
  }
  toggleBtn.addEventListener('click', onToggle);
  return {
    panel,
    readout,
    destroy: () => panel.remove(),
    setStateText: (text: string) => { stateEl.textContent = text; },
    setToggleText: (text: string) => { toggleBtn.textContent = text; }
  };
}
export function installDdpdmPlugin(options: DdpdmPluginOptions): {
  id: 'ddpdm-fx';
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  update: (deltaTime: number) => void;
  stats: () => DdpdmStats;
  dispose: () => void;
} {
  let enabled = false;
  let state: DdpdmState | null = null;
  let params: DdpdmParams = {
    sx: 0.012, sy: 0.006, P: 1.2, Pc: 0.5,
    k: 1.2, eta: 0.02, rho: 0.35, alpha: 1, beta: 1,
    S0: 1, P0: 1, theta: 0, seed: 0x5eed1234,
    maxParticles: MAX_PARTICLES, fuseRadius: 0.06,
    fusePerStep: 1, targetCount: MAX_PARTICLES, respawn: true
  };
  let anchor = { x: 0, y: 0, z: 0 };
  let radius = 2;
  let frames = 0;
  let lastReadout = 0;
  const material = new Material({
    name: 'DdpdmFX', type: 'pointcloud',
    baseColor: '#FFFFFF', emissive: '#2BE3F2', emissiveIntensity: 0.9,
    opacity: 0.95, alphaMode: 'blend', depthWrite: false, lit: false, pointSize: 7
  });
  material.uniforms.uPointScale = 18;
  let geometry = new Geometry({
    attributes: {
      position: { size: 3, data: new Float32Array([0, 0, 0]) },
      color: { size: 3, data: new Float32Array([1, 1, 1]) }
    },
    drawMode: 'points'
  });
  const mesh = new Mesh(geometry, material, 'DdpdmFX');
  (mesh as any).userData = { ...((mesh as any).userData || {}), isDdpdmFX: true };
  mesh.visible = false;
  options.addMesh(mesh);
  const ui = createPanel(
    options.mount,
    (key, value) => {
      params = { ...params, [key]: value };
    },
    () => setEnabled(!enabled)
  );
  function syncUi(): void {
    ui.setStateText(enabled ? '运行中' : '未启用');
    ui.setToggleText(enabled ? '停止 DDPDM 粒子域' : '启动 DDPDM 粒子域');
  }
  function rebuild(): void {
    anchor = options.getAnchor();
    radius = Math.max(1.2, options.getRadius());
    const initial = sampleParticles(anchor, radius);
    state = createDdpdmState(initial, params);
    frames = 0;
    syncGeometry();
  }
  function syncGeometry(): void {
    if (!state) return;
    const ps = state.particles;
    const positions = new Float32Array(ps.length * 3);
    const colors = new Float32Array(ps.length * 3);
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      positions[i * 3] = anchor.x + p.x;
      positions[i * 3 + 1] = anchor.y + p.w * radius * 0.55;
      positions[i * 3 + 2] = anchor.z + p.y;
      const lum = 0.45 + p.w * 0.55;
      if (p.b === 1) {
        colors[i * 3] = 1.0 * lum;
        colors[i * 3 + 1] = 0.62 * lum;
        colors[i * 3 + 2] = 0.22 * lum;
      } else {
        colors[i * 3] = 0.18 * lum;
        colors[i * 3 + 1] = 0.82 * lum;
        colors[i * 3 + 2] = 1.0 * lum;
      }
    }
    geometry = new Geometry({
      attributes: {
        position: { size: 3, data: positions },
        color: { size: 3, data: colors }
      },
      drawMode: 'points'
    });
    (mesh as any).geometry = geometry;
    material.pointSize = 6 + (state.diag.GP ? 2 : 0);
    material.emissive.copy(Color.fromString(state.diag.GP ? '#FFB545' : '#2BE3F2'));
    material.markDirty();
  }
  function setEnabled(next: boolean): void {
    if (next === enabled) return;
    enabled = next;
    if (next) {
      options.onRequestExclusive?.();
      rebuild();
      mesh.visible = true;
    } else {
      mesh.visible = false;
    }
    syncUi();
  }
  function update(deltaTime: number): void {
    if (!enabled || !state) return;
    frames++;
    if (frames % Math.max(1, Math.round(1 / Math.max(0.016, deltaTime) / 30)) !== 0) return;
    state = stepDdpdm(state, params);
    syncGeometry();
    if (performance.now() - lastReadout > 250) {
      lastReadout = performance.now();
      const d = state.diag;
      ui.readout.textContent =
        `步数 ${state.step}  N ${d.N}  Vo ${state.Vo.toFixed(5)}  K ${d.K.toFixed(3)}  γ ${d.gamma.toFixed(3)}\n` +
        `G_P ${d.GP}  B_OR ${d.B_OR}  B_AND ${d.B_AND}  分裂 ${d.split1}/${d.split2}  融合 ${d.fused}`;
    }
  }
  function stats(): DdpdmStats {
    const d = state?.diag;
    return {
      enabled,
      N: state?.particles.length ?? 0,
      step: state?.step ?? 0,
      Vo: state?.Vo ?? 0,
      K: d?.K ?? 0,
      gamma: d?.gamma ?? 0,
      fused: d?.fused ?? 0,
      split1: d?.split1 ?? 0,
      split2: d?.split2 ?? 0,
      GP: d?.GP ?? 0,
      B_OR: d?.B_OR ?? 0,
      B_AND: d?.B_AND ?? 0,
      P: Number(params.P)
    };
  }
  syncUi();
  return {
    id: 'ddpdm-fx',
    isEnabled: () => enabled,
    setEnabled,
    update,
    stats,
    dispose: () => {
      enabled = false;
      mesh.visible = false;
      ui.destroy();
    }
  };
}
