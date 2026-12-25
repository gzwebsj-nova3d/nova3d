import type { GPUKind } from './IRenderer';
const SOFTWARE_PATTERNS: RegExp[] = [
  /swiftshader/i,
  /llvmpipe/i,
  /softpipe/i,
  /software\s*rasterizer/i,
  /mesa\s*offscreen/i,
  /microsoft\s*basic\s*render/i,
  /google\s*swiftshader/i,
  /warp\b/i
];
const DISCRETE_PATTERNS: RegExp[] = [
  /\bnvidia\b/i,
  /\bgeforce\b/i,
  /\bquadro\b/i,
  /\btesla\b/i,
  /\brtx\b/i,
  /\bgtx\b/i,
  /\barc\s*(?:a\d|graphics)/i,                         
  /\bradeon\s*(?:rx|pro|vii)\b/i,                             
  /\bamd\s*radeon\s*(?:rx|pro)\b/i
];
const INTEGRATED_PATTERNS: RegExp[] = [
  /\bintel\b.*\b(?:hd|uhd|iris)\s*graphics\b/i,
  /\bintel\s*(?:hd|uhd|iris)\s*graphics\b/i,
  /\bintel\(r\)\s*(?:hd|uhd|iris)/i,
  /\bamd\s*radeon\s*graphics\b/i,                              
  /\bvega\s*\d+\s*graphics\b/i,
  /\bintel\b.*\bgraphics\b/i
];
const MASKED_PATTERNS: RegExp[] = [
  /^webkit\s*webgl$/i,
  /^webkit$/i,
  /^unknown$/i,
  /^google inc\.$/i,
  /^mozilla$/i
];
export function classifyGPU(renderer: string, vendor = ''): GPUKind {
  const label = `${vendor} ${renderer}`
    .replace(/\((?:r|tm|c)\)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!label || MASKED_PATTERNS.some((p) => p.test(renderer.trim()))) return 'unknown';
  if (SOFTWARE_PATTERNS.some((p) => p.test(label))) return 'software';
  if (DISCRETE_PATTERNS.some((p) => p.test(label))) return 'discrete';
  if (INTEGRATED_PATTERNS.some((p) => p.test(label))) return 'integrated';
  return 'unknown';
}
export function gpuKindLabel(kind: GPUKind): string {
  switch (kind) {
    case 'discrete': return '独立显卡';
    case 'integrated': return '集成显卡';
    case 'software': return '软件渲染';
    case 'unknown': return '未知显卡';
  }
}
