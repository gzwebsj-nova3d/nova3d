export { BasePlatform } from './implementations/BasePlatform';
export { WebPlatform } from './implementations/WebPlatform';
export { WeappPlatform } from './implementations/WeappPlatform';
export { MiniGamePlatform } from './implementations/MiniGamePlatform';
export { NullPlatform } from './implementations/NullPlatform';
export {
  createPlatform,
  detectPlatformKind,
  createMiniGamePlatform,
  type CreatePlatformOptions
} from './factory/createPlatform';
