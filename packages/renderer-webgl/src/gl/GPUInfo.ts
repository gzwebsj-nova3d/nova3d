import { classifyGPU, type GPUInfo } from '@nova3d/core';
import type { GLContext } from './GLContext';
const UNMASKED_VENDOR_WEBGL = 0x9245;
const UNMASKED_RENDERER_WEBGL = 0x9246;
const SOFTWARE_PATTERNS = [
  /swiftshader/i,
  /llvmpipe/i,
  /softpipe/i,
  /software\s*rasterizer/i,
  /mesa\s*offscreen/i,
  /microsoft\s*basic\s*render/i,
  /google\s*swiftshader/i
];
function asString(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}
export function detectGPUInfo(gl: GLContext): GPUInfo {
  let vendor = asString(gl.getParameter(gl.VENDOR), 'unknown');
  let renderer = asString(gl.getParameter(gl.RENDERER), 'unknown');
  let unmasked = false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const realVendor = asString(
        gl.getParameter(UNMASKED_VENDOR_WEBGL),
        vendor
      );
      const realRenderer = asString(
        gl.getParameter(UNMASKED_RENDERER_WEBGL),
        renderer
      );
      if (realRenderer !== renderer || realVendor !== vendor) {
        vendor = realVendor;
        renderer = realRenderer;
        unmasked = true;
      }
    }
  } catch {
  }
  const label = `${vendor} ${renderer}`;
  const software = SOFTWARE_PATTERNS.some((pattern) => pattern.test(label));
  const kind = software
    ? 'software'
    : classifyGPU(renderer, vendor);
  return { vendor, renderer, unmasked, software, kind };
}
