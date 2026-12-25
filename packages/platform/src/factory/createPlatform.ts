import type { IPlatform, PlatformKind } from '@nova3d/core';
import { WebPlatform } from '../implementations/WebPlatform';
import { WeappPlatform } from '../implementations/WeappPlatform';
import { MiniGamePlatform } from '../implementations/MiniGamePlatform';
export interface CreatePlatformOptions {
  force?: PlatformKind;
  canvasId?: string;
  wxApi?: any;
}
export function detectPlatformKind(): PlatformKind {
  const g: any = typeof globalThis !== 'undefined' ? globalThis : {};
  const hasMiniProgramPage = typeof g.Page !== 'undefined' || typeof g.App !== 'undefined';
  if (
    typeof g.wx !== 'undefined' &&
    typeof g.wx?.createCanvas === 'function' &&
    typeof document === 'undefined' &&
    !hasMiniProgramPage
  ) {
    return 'minigame';
  }
  if (typeof g.wx !== 'undefined' && g.wx?.getSystemInfoSync) return 'weapp';
  if (typeof g.tt !== 'undefined' && g.tt?.getSystemInfoSync) return 'tt';
  if (typeof g.my !== 'undefined' && g.my?.getSystemInfoSync) return 'alipay';
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') return 'web';
  if (typeof process !== 'undefined' && process.versions?.node) return 'node';
  return 'unknown';
}
export function createPlatform(options: CreatePlatformOptions = {}): IPlatform {
  const kind = options.force ?? detectPlatformKind();
  switch (kind) {
    case 'weapp': {
      const wxApi = options.wxApi ?? (typeof globalThis !== 'undefined' ? (globalThis as any).wx : undefined);
      const platform = new WeappPlatform(wxApi);
      if (options.canvasId) {
        (platform as any)._canvasId = options.canvasId;
      }
      return platform;
    }
    case 'minigame': {
      const wxApi = options.wxApi ?? (typeof globalThis !== 'undefined' ? (globalThis as any).wx : undefined);
      return new MiniGamePlatform(wxApi);
    }
    case 'web':
      return new WebPlatform();
    default:
      return new WebPlatform();
  }
}
export function createMiniGamePlatform(wxApi?: any): MiniGamePlatform {
  return new MiniGamePlatform(wxApi);
}
export { WebPlatform, WeappPlatform, MiniGamePlatform };
export { BasePlatform } from '../implementations/BasePlatform';
export { NullPlatform } from '../implementations/NullPlatform';