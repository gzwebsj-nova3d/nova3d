import type { FlowDomain, FlowEdge } from '../domain';
import { createDomain } from '../domain';
import type { FlowParticle } from '../particle';
import { createParticle } from '../particle';
import type { Mat3, Vec3 } from '../vec';
import { IDENTITY3 } from '../vec';
import type { BoneRotation, SkeletonBinding, SkinBinding } from '../operators/skeleton';
export interface ScenarioConfig {
  cubeSide: number;
  cubeSpacing: number;
  boneCount: number;
  skinPerBone: number;
  r0Sq: number;
  epsSq: number;
  approachDelta: Vec3;
  spinAngle: number;
  poolSize: number;
}
export const PAPER_SCENARIO: ScenarioConfig = {
  cubeSide: 6,
  cubeSpacing: 0.5,
  boneCount: 14,
  skinPerBone: 22,
  r0Sq: 1.0,
  epsSq: 0.09,
  approachDelta: [0.3, 0, 0],
  spinAngle: 0.05,
  poolSize: 64
};
export interface ScenarioSetup {
  domain: FlowDomain;
  faces: number[][];
  pool: FlowParticle[];
  cubeIds: number[];
  agentIds: number[];
  binding: SkeletonBinding;
}
const BONE_ID_BASE = 100_000;
const SKIN_ID_BASE = 200_000;
const POOL_ID_BASE = 900_000;
export function buildScenario(config: ScenarioConfig = PAPER_SCENARIO): ScenarioSetup {
  if (!Number.isInteger(config.cubeSide) || config.cubeSide < 2) throw new Error('cubeSide 必须是 ≥2 的整数');
  if (config.cubeSpacing <= 0) throw new Error('cubeSpacing 必须为正');
  if (!Number.isInteger(config.boneCount) || config.boneCount < 1) throw new Error('boneCount 必须是正整数');
  if (!Number.isInteger(config.skinPerBone) || config.skinPerBone < 1) throw new Error('skinPerBone 必须是正整数');
  if (config.r0Sq <= 0) throw new Error('r0Sq 必须为正');
  if (config.epsSq <= 0) throw new Error('epsSq 必须为正');
  const side = config.cubeSide;
  const spacing = config.cubeSpacing;
  const cubeId = (i: number, j: number, k: number) => (i * side + j) * side + k;
  const particles: FlowParticle[] = [];
  const cubeIds: number[] = [];
  for (let i = 0; i < side; i++) {
    for (let j = 0; j < side; j++) {
      for (let k = 0; k < side; k++) {
        const id = cubeId(i, j, k);
        particles.push(
          createParticle({
            id,
            tags: ['cube'],
            x: [i * spacing, j * spacing, k * spacing],
            t: (i + j + k) / (3 * (side - 1))
          })
        );
        cubeIds.push(id);
      }
    }
  }
  const cubeWidth = (side - 1) * spacing;
  const agentX = cubeWidth + 3;
  const ringRadius = 0.6;
  const agentIds: number[] = [];
  const bindingBones: BoneRotation[] = [];
  const bindingSkins: SkinBinding[] = [];
  for (let b = 0; b < config.boneCount; b++) {
    const boneId = BONE_ID_BASE + b;
    const boneY = b * 0.5;
    particles.push(
      createParticle({
        id: boneId,
        tags: ['bone'],
        x: [agentX, boneY, 0],
        v: [0.5, 0, 0],
        t: 0.5
      })
    );
    agentIds.push(boneId);
    bindingBones.push({ boneId, rotation: IDENTITY3 as Mat3 });
    for (let m = 0; m < config.skinPerBone; m++) {
      const skinId = SKIN_ID_BASE + b * config.skinPerBone + m;
      const angle = (2 * Math.PI * m) / config.skinPerBone;
      particles.push(
        createParticle({
          id: skinId,
          tags: ['skin'],
          x: [agentX + ringRadius * Math.cos(angle), boneY, ringRadius * Math.sin(angle)],
          v: [0.5, 0, 0],
          t: 0.5
        })
      );
      agentIds.push(skinId);
      bindingSkins.push({ skinId, weights: [{ boneId, w: 1 }] });
    }
  }
  const faces: number[][] = [
    [cubeId(0, 0, 0), cubeId(side - 1, 0, 0), cubeId(side - 1, side - 1, 0), cubeId(0, side - 1, 0)],
    [cubeId(0, 0, side - 1), cubeId(side - 1, 0, side - 1), cubeId(side - 1, side - 1, side - 1), cubeId(0, side - 1, side - 1)],
    [cubeId(0, 0, 0), cubeId(side - 1, 0, 0), cubeId(side - 1, 0, side - 1), cubeId(0, 0, side - 1)],
    [cubeId(0, side - 1, 0), cubeId(side - 1, side - 1, 0), cubeId(side - 1, side - 1, side - 1), cubeId(0, side - 1, side - 1)],
    [cubeId(0, 0, 0), cubeId(0, side - 1, 0), cubeId(0, side - 1, side - 1), cubeId(0, 0, side - 1)],
    [cubeId(side - 1, 0, 0), cubeId(side - 1, side - 1, 0), cubeId(side - 1, side - 1, side - 1), cubeId(side - 1, 0, side - 1)]
  ];
  const edges: FlowEdge[] = [];
  const pool: FlowParticle[] = [];
  for (let i = 0; i < config.poolSize; i++) {
    pool.push(createParticle({ id: POOL_ID_BASE + i, tags: ['pool'], x: [0, 0, 0], weight: 0.5 }));
  }
  const domain = createDomain(particles, edges);
  const binding: SkeletonBinding = { bones: bindingBones, skins: bindingSkins };
  return { domain, faces, pool, cubeIds, agentIds, binding };
}
