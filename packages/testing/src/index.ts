export { CDPClient, type CDPMessage, type CDPEventListener, type CDPOptions } from './driver/CDPClient';
export {
  Browser,
  findChrome,
  CHROME_CANDIDATES,
  type BrowserOptions,
  type ConsoleEntry,
  type PageError
} from './driver/Browser';
export {
  decodePNG,
  analyzePixels,
  saveScreenshot,
  imageToAscii,
  encodeSolidPNG,
  type DecodedImage,
  type PixelStats
} from './analysis/Pixels';
export {
  validateRender,
  printValidationReport,
  type EngineRuntimeState,
  type RenderValidationOptions,
  type ValidationResult
} from './validation/validateRender';