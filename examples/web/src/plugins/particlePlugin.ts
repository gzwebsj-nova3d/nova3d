import { Color, GeometryFactory, Material, Mesh } from '@nova3d/engine';
import {
  field,
  graphs,
  ops,
  type Field,
  type Edges
} from '@nova3d/xiaomo/spatial';
export interface ParticlePluginOptions {
  mount: HTMLElement;
  addMesh: (mesh: Mesh) => void;
  getAnchor: () => { x: number; y: number; z: number };
  getRadius: () => number;
}
export interface ParticlePluginStats {
  count: number;
  edges: number;
  energy: number;
  maxDelta: number;
  frames: number;
  kappa: number;
  mu: number;
}
export interface ParticlePlugin {
  id: 'particle';
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  update: (deltaTime: number) => void;
  stats: () => ParticlePluginStats;
  dispose: () => void;
}
const PARTICLE_COUNT = 84;
const COLD_COUNT = 60;
const K_NEIGHBORS = 8;
const KAPPA = 3.2;
const MU = 4.5;
const ON_TEXT = '关闭粒子运动';
const OFF_TEXT = '开启粒子运动';
interface Particle {
  mesh: Mesh;
  phase: number;
  speed: number;
  radiusFactor: number;
  riseSpeed: number;
  bobSpeed: number;
  bobAmp: number;
  seed: number;
}
function makeMaterial(name: string, color: string, emissive: string): Material {
  const material = new Material({
    name,
    baseColor: color,
    metallic: 0.1,
    roughness: 0.35
  });
  material.emissive.copy(Color.fromString(emissive));
  material.emissiveIntensity = 1.5;
  material.markDirty();
  return material;
}
export function installParticlePlugin(options: ParticlePluginOptions): ParticlePlugin {
  let enabled = false;
  let time = 0;
  let frames = 0;
  let lastMaxDelta = 0;
  const geometry = GeometryFactory.sphere(0.05, 8, 6);
  const coldMaterial = makeMaterial('ParticleCold', '#9BE7FF', '#2BE3F2');
  const warmMaterial = makeMaterial('ParticleWarm', '#FFD9A0', '#FFB86B');
  const particles: Particle[] = [];
  for (let index = 0; index < PARTICLE_COUNT; index++) {
    const material = index < COLD_COUNT ? coldMaterial : warmMaterial;
    const mesh = new Mesh(geometry, material, `Particle_${index}`);
    mesh.visible = false;
    options.addMesh(mesh);
    const seed = (index * 0.6180339887) % 1;
    particles.push({
      mesh,
      phase: seed * Math.PI * 2,
      speed: 0.35 + (index % 7) * 0.06,
      radiusFactor: 0.45 + ((index * 37) % 100) / 130,
      riseSpeed: 0.08 + ((index * 17) % 100) / 420,
      bobSpeed: 1.2 + (index % 5) * 0.35,
      bobAmp: 0.08 + ((index * 4) % 4) * 0.05,
      seed
    });
  }
  const button = document.createElement('button');
  button.id = 'particle-toggle';
  button.type = 'button';
  button.className = 'mini-btn';
  button.textContent = OFF_TEXT;
  options.mount.append(button);
  function setEnabled(next: boolean): void {
    enabled = next;
    for (const particle of particles) particle.mesh.visible = next;
    button.textContent = next ? ON_TEXT : OFF_TEXT;
    button.classList.toggle('active', next);
    if (next) {
      time = 0;
      frames = 0;
      resetField();
    }
  }
  let X: Field = field(PARTICLE_COUNT, 3);
  let edges: Edges = { from: new Int32Array(0), to: new Int32Array(0), count: 0 };
  let graphReady = false;
  function resetField(): void {
    X = field(PARTICLE_COUNT, 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const a = particles[i].phase;
      X.data[i * 3] = Math.cos(a) * 0.5;
      X.data[i * 3 + 1] = particles[i].seed * 2 - 0.5;
      X.data[i * 3 + 2] = Math.sin(a) * 0.5;
    }
    if (!graphReady) {
      edges = graphs.knnGraph(X, K_NEIGHBORS);
      graphReady = true;
    }
  }
  function targetField(anchor: { x: number; y: number; z: number }, baseRadius: number, t: number): Field {
    const target = field(PARTICLE_COUNT, 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];
      const a = t * p.speed + p.phase;
      const rise = (t * p.riseSpeed + p.seed) % 1;
      const radius = baseRadius * p.radiusFactor * (1.1 - rise * 0.5) + Math.sin(a * 1.7) * 0.12;
      target.data[i * 3] = anchor.x + Math.cos(a) * radius;
      target.data[i * 3 + 1] = anchor.y + 0.2 + rise * 2.6 + Math.sin(t * p.bobSpeed + p.phase) * p.bobAmp;
      target.data[i * 3 + 2] = anchor.z + Math.sin(a) * radius;
    }
    return target;
  }
  function update(deltaTime: number): void {
    if (!enabled) return;
    time += deltaTime;
    if (!graphReady) resetField();
    const anchor = options.getAnchor();
    const baseRadius = Math.max(1.2, options.getRadius());
    const target = targetField(anchor, baseRadius, time);
    const dt = Math.max(0.016, Math.min(0.06, deltaTime * 3));
    const before = X.data.slice();
    const res = ops.evolve(X, edges, {
      steps: 1,
      kappa: KAPPA,
      mu: MU,
      anchor: target,
      dt
    });
    X = res.X;
    let maxDelta = 0;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];
      const scale = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(time * 3.1 + p.phase * 5));
      const x = X.data[i * 3];
      const y = X.data[i * 3 + 1];
      const z = X.data[i * 3 + 2];
      const d = Math.hypot(x - before[i * 3], y - before[i * 3 + 1], z - before[i * 3 + 2]);
      if (d > maxDelta) maxDelta = d;
      const mesh = p.mesh;
      mesh.transform.position.set(x, y, z);
      mesh.transform.scale.set(scale, scale, scale);
      mesh.transform.markDirty();
    }
    lastMaxDelta = maxDelta;
    frames++;
  }
  button.addEventListener('click', () => setEnabled(!enabled));
  return {
    id: 'particle',
    isEnabled: () => enabled,
    setEnabled,
    update,
    stats: () => ({
      count: PARTICLE_COUNT,
      edges: edges.count / 2,
      energy: fieldEnergy(X),
      maxDelta: lastMaxDelta,
      frames,
      kappa: KAPPA,
      mu: MU
    }),
    dispose: () => {
      setEnabled(false);
      button.remove();
    }
  };
}
function fieldEnergy(X: Field): number {
  let sum = 0;
  for (let i = 0; i < X.data.length; i++) sum += X.data[i] * X.data[i];
  return sum / Math.max(1, X.rows);
}
