import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  Neural3DEngine, refineShapeSpec, surfaceDetailMesh, refineGeometry,
  createDdpdmState, stepDdpdm, fuseParticles, splitDomain, logicalBits,
  DDPDM_C0, DDPDM_K_DENOM,
} from '../packages/neural3d/dist/esm/index.js';
const ROOT = resolve(process.cwd());
const outdir = resolve(ROOT, 'output/neural3d');
mkdirSync(outdir, { recursive: true });
let passed = 0, failed = 0;
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  ✓ ${name}${detail ? ` · ${detail}` : ''}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? ` · ${detail}` : ''}`); }
}
function parseGLB(bytes, label) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  check(`${label} GLB magic/version`, dv.getUint32(0, true) === 0x46546c67 && dv.getUint32(4, true) === 2);
  check(`${label} GLB 长度一致`, dv.getUint32(8, true) === bytes.length);
  const jsonLen = dv.getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen)));
}
console.log('== 1. DDPDM 核心公式 ==');
check('设计稿常量正确', Math.abs(DDPDM_C0 - 0.03241826826) < 1e-12 && Math.abs(DDPDM_K_DENOM - 0.012759210) < 1e-12);
const init = [
  { id: 0, x: 0, y: 0, w: 0.8, b: 0 },
  { id: 1, x: 0.2, y: 0.1, w: 0.6, b: 1 },
  { id: 2, x: 2, y: 2, w: 0.4, b: 0 },
];
const params = {
  sx: 0.05, sy: 0.02, P: 1.2, Pc: 0.5, k: 0.6, eta: 0.02,
  rho: 0.35, alpha: 1, beta: 1, S0: 1, P0: 1, theta: 0, seed: 7,
};
let state = createDdpdmState(init, params);
for (let i = 0; i < 6; i++) state = stepDdpdm(state, params);
check('Vo 由 C0 演化', state.Vo !== DDPDM_C0 && Number.isFinite(state.Vo), `Vo=${state.Vo.toFixed(5)}`);
check('K ≥ 0 且 γ ∈ [0,1)', state.diag.K >= 0 && state.diag.gamma >= 0 && state.diag.gamma < 1, `K=${state.diag.K.toFixed(3)} γ=${state.diag.gamma.toFixed(4)}`);
check('压力门 G_P=1', state.diag.GP === 1);
const frozenParams = { ...params, P: 0.1, strictPressureGate: true };
const frozen = stepDdpdm(createDdpdmState(init, frozenParams), frozenParams);
check('P≤Pc 时整个粒子域冻结（严格模式）',
  JSON.stringify(frozen.particles) === JSON.stringify(init.map((p) => ({ ...p, b: p.b }))));
const split = splitDomain(frozen.particles, 0, params.sx, params.sy);
check('V1/V2 互斥且并为全集', split.V1.length + split.V2.length === frozen.particles.length);
const bits = logicalBits(frozen.particles);
check('逻辑 OR/AND', bits.B_OR === 1 && bits.B_AND === 0, `OR=${bits.B_OR} AND=${bits.B_AND}`);
const merged = fuseParticles(frozen.particles[0], frozen.particles[1]);
check('融合取坐标/权重均值 + b OR',
  Math.abs(merged.x - 0.1) < 1e-9 && Math.abs(merged.w - 0.7) < 1e-9 && merged.b === 1);
let boundError = '';
try { createDdpdmState(init, { ...params, S0: 0 }); } catch (e) { boundError = e.message; }
check('边界校验 S0>0', boundError.includes('S0'), boundError);
console.log('== 2. 部件域细化 ==');
const spec = {
  parts: [
    { type: 'sphere', position: [0, 0, 0], scale: [1, 1, 1], color: [0.9, 0.2, 0.2], presence: 0.9 },
    { type: 'box', position: [0.12, 0, 0.05], scale: [0.6, 0.6, 0.6], color: [0.2, 0.4, 0.9], presence: 0.7 },
    { type: 'torus', position: [2, 0.5, 2], scale: [0.8, 0.8, 0.8], color: [0.9, 0.8, 0.2], presence: 0.5 },
  ],
};
const refineOpts = { enabled: true, steps: 8, partDomain: true, surfaceField: true, detailDensity: 24 };
const refined = refineShapeSpec(spec, refineOpts);
check('近邻部件被融合', refined.diagnostics.fused >= 1, `fused=${refined.diagnostics.fused}`);
check('高权重部件被分裂', refined.diagnostics.split >= 1, `split=${refined.diagnostics.split}`);
check('部件数受 maxParts 约束', refined.spec.parts.length <= 6 && refined.spec.parts.length >= 1, `N=${refined.spec.parts.length}`);
check('细化后几何参数全为有限值',
  refined.spec.parts.every((p) => p.position.every(Number.isFinite) && p.scale.every(Number.isFinite) && p.color.every((v) => v >= 0 && v <= 1)));
check('原 ShapeSpec 未被修改', spec.parts.length === 3 && spec.parts[0].position[0] === 0);
console.log('== 3. 表面粒子域 ==');
const surface = surfaceDetailMesh(refined.spec, refineOpts);
const verts = surface.positions.length / 3;
check('粒子壳网格非空', verts > 0 && surface.indices.length > 0, `${verts} 顶点 / ${surface.indices.length / 3} 三角形`);
check('粒子壳顶点数 = 6 × 粒子数', verts % 6 === 0 && verts / 6 === refined.spec.parts.length * 24,
  `粒子=${verts / 6}`);
check('粒子壳颜色合法', Array.from(surface.colors).every((v) => v >= 0 && v <= 1));
check('粒子壳法线为单位向量',
  Array.from({ length: surface.normals.length / 3 }, (_, i) => Math.hypot(surface.normals[i * 3], surface.normals[i * 3 + 1], surface.normals[i * 3 + 2]))
    .every((l) => Math.abs(l - 1) < 1e-6));
const combined = refineGeometry(spec, refineOpts);
check('refineGeometry 同时返回细化 spec 与粒子壳', combined.diagnostics.surfaceParticles === verts / 6);
console.log('== 4. 引擎集成 ==');
const textWeights = resolve(ROOT, 'packages/neural3d/weights/text.json');
const imageWeights = resolve(ROOT, 'packages/neural3d/weights/image.json');
check('权重文件存在', existsSync(textWeights) && existsSync(imageWeights));
const plain = new Neural3DEngine({ textWeights, imageWeights });
const ddpdmEngine = new Neural3DEngine({
  textWeights, imageWeights,
  ddpdm: { enabled: true, steps: 10, detailDensity: 32 },
});
const prompt = '红色的大球';
const plainGlb = plain.textToGLB(prompt, 'Plain');
const ddpdmGlb = ddpdmEngine.textToGLB(prompt, 'Ddpdm3D');
check('DDPDM 版本顶点增加', ddpdmGlb.vertices > plainGlb.vertices,
  `${plainGlb.vertices} → ${ddpdmGlb.vertices}`);
check('DDPDM 版本三角形增加', ddpdmGlb.triangles > plainGlb.triangles,
  `${plainGlb.triangles} → ${ddpdmGlb.triangles}`);
const plainJson = parseGLB(plainGlb.bytes, 'Plain');
const ddpdmJson = parseGLB(ddpdmGlb.bytes, 'Ddpdm3D');
check('GLB accessor 数与渲染统计一致',
  plainJson.accessors[0].count === plainGlb.vertices && ddpdmJson.accessors[0].count === ddpdmGlb.vertices);
const refinedMeta = ddpdmEngine.textToSpecRefined(prompt);
check('引擎暴露 textToSpecRefined', refinedMeta.diagnostics.steps === 10 && refinedMeta.spec.parts.length >= 1);
writeFileSync(resolve(outdir, 'ddpdm-on.glb'), ddpdmGlb.bytes);
writeFileSync(resolve(outdir, 'ddpdm-off.glb'), plainGlb.bytes);
console.log('== 5. 确定性与零依赖 ==');
const again = refineGeometry(spec, refineOpts);
check('细化结果可复现',
  JSON.stringify(again.spec) === JSON.stringify(combined.spec) &&
  JSON.stringify([...again.surface.positions]) === JSON.stringify([...combined.surface.positions]));
for (const f of ['dist/esm/index.js', 'dist/cli/generate.mjs']) {
  const code = readFileSync(resolve(ROOT, 'packages/neural3d', f), 'utf8');
  const imports = [...code.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]).filter((s) => !s.startsWith('node:') && !s.startsWith('.'));
  check(`${f} 零第三方运行时依赖`, imports.length === 0, imports.join(',') || '无 import');
}
console.log(`\n${failed === 0 ? 'ALL PASS' : 'FAILED'} · ${passed} passed / ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
