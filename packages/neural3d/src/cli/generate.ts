import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Neural3DEngine } from '../inference';
import type { DdpdmRefineOptions } from '../geometry/ddpdmField';
function arg(name: string): string | null {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : null;
}
function flag(name: string): boolean { return process.argv.includes(name); }
function numArg(name: string, fallback: number): number {
  const raw = arg(name);
  if (raw === null) return fallback;
  const v = Number(raw);
  return Number.isFinite(v) ? v : fallback;
}
const ROOT = resolve(process.cwd());
const text = arg('--text');
const image = arg('--image');
const out = resolve(ROOT, arg('--out') ?? 'output/neural3d.glb');
const textWeights = resolve(ROOT, arg('--text-weights') ?? 'packages/neural3d/weights/text.json');
const imageWeights = resolve(ROOT, arg('--image-weights') ?? 'packages/neural3d/weights/image.json');
if (!text && !image) {
  console.error('用法：generate.mjs (--text "描述" | --image 图片.png) [--out xxx.glb] [--text-weights path] [--image-weights path]');
  console.error('  DDPDM 粒子域细化：[--ddpdm] [--ddpdm-steps N] [--ddpdm-density N] [--ddpdm-size F] [--ddpdm-amplitude F]');
  console.error('  推送到 Blender：[--blender] [--blender-host 127.0.0.1] [--blender-port 9571]（需 Blender 端启用 Nova3D Bridge 插件）');
  process.exit(1);
}
const ddpdm: DdpdmRefineOptions | undefined = flag('--ddpdm') ? {
  enabled: true,
  steps: numArg('--ddpdm-steps', 8),
  detailDensity: numArg('--ddpdm-density', 48),
  detailSize: numArg('--ddpdm-size', 0.085),
  amplitude: numArg('--ddpdm-amplitude', 0.35),
} : undefined;
const engine = new Neural3DEngine({ textWeights, imageWeights, ddpdm });
let result;
if (text) {
  console.log(`文生3D： "${text}"${ddpdm ? ' [DDPDM 粒子域细化]' : ''}`);
  const spec = engine.textToSpec(text);
  console.log('  形状规格：', JSON.stringify(spec.parts.map((p) => ({ type: p.type, scale: p.scale.map((v) => +v.toFixed(2)), color: p.color.map((v) => +v.toFixed(2)) }))));
  if (ddpdm) {
    const d = engine.textToSpecRefined(text).diagnostics;
    console.log(`  DDPDM：部件 ${d.N0}→${d.N1}（融合 ${d.fused} / 分裂 ${d.split}），γ=${d.gamma.toFixed(4)}，V1/V2=${d.split1}/${d.split2}`);
  }
  result = engine.textToGLB(text, 'TextTo3D');
} else {
  console.log(`图生3D： ${image}${ddpdm ? ' [DDPDM 粒子域细化]' : ''}`);
  const png = readFileSync(resolve(ROOT, image!));
  const spec = engine.imageToSpec(png);
  console.log('  形状规格：', JSON.stringify(spec.parts.map((p) => ({ type: p.type, scale: p.scale.map((v) => +v.toFixed(2)), color: p.color.map((v) => +v.toFixed(2)) }))));
  if (ddpdm) {
    const d = engine.imageToSpecRefined(png).diagnostics;
    console.log(`  DDPDM：部件 ${d.N0}→${d.N1}（融合 ${d.fused} / 分裂 ${d.split}），γ=${d.gamma.toFixed(4)}，V1/V2=${d.split1}/${d.split2}`);
  }
  result = engine.imageToGLB(png, 'ImageTo3D');
}
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, result.bytes);
console.log(`已生成 ${out}（${result.vertices} 顶点 / ${result.triangles} 三角形 / ${(result.bytes.length / 1024).toFixed(1)} KB）`);
if (flag('--blender')) {
  const { createBlenderClient } = await import('../blenderClient');
  const host = arg('--blender-host') ?? '127.0.0.1';
  const port = numArg('--blender-port', 9571);
  const client = createBlenderClient({ host, port });
  await client.sendGLB(result.bytes, text ?? 'ImageTo3D');
  await client.close();
  console.log(`已推送到 Blender（${host}:${port}），模型已导入当前场景`);
}
