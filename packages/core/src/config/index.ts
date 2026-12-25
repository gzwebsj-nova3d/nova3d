import { Vec3, Quat } from '../math';
import type { GPUPreference } from '../render/IRenderer';
const devicePixelRatioSafe = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
export interface CameraConfig {
  fov: number;
  aspectRatio: number;
  near: number;
  far: number;
  target: Vec3;
  position: Vec3;
  targetQuat: Quat;
}
export interface LightingConfig {
  ambientColor: Vec3;
  ambientIntensity: number;
  keyLightColor: Vec3;
  keyLightIntensity: number;
  keyLightDirection: Vec3;
  pointLightColor: Vec3;
  pointLightIntensity: number;
  pointLightPosition: Vec3;
  shadowStrength: number;
  exposure: number;
  envIntensity: number;
  realShadowStrength: number;
  aoIntensity: number;
  reflectionStrength: number;
}
export interface RendererConfig {
  antialias: boolean;
  maxPixelRatio: number;
  frustumCulling: boolean;
  powerPreference: GPUPreference;
  enableShadows: boolean;
  shadowResolution: number;
  enableSSAO: boolean;
  saoResolution: number;
  enableReflection: boolean;
  reflectionResolution: number;
}
export interface PerformanceConfig {
  targetFPS: number;
  maxDrawCalls: number;
  enableLOD: boolean;
  enableMeshPooling: boolean;
  maxMeshPoolSize: number;
  batchMaxSize: number;
  cullInactive: boolean;
}
export interface GlobalConfig {
  camera: CameraConfig;
  lighting: LightingConfig;
  renderer: RendererConfig;
  performance: PerformanceConfig;
}
export class ConfigManager {
  private static instance: ConfigManager;
  public config: GlobalConfig;
  private constructor() {
    this.config = {
      camera: {
        fov: 45,
        aspectRatio: devicePixelRatioSafe,
        near: 0.1,
        far: 100,
        target: new Vec3(0, 0.9, 0),
        position: new Vec3(4, 3.4, 6),
        targetQuat: new Quat()
      },
      lighting: {
        ambientColor: new Vec3(0.2, 0.2, 0.2),
        ambientIntensity: 0.2,
        keyLightColor: new Vec3(1, 0.99, 0.87),
        keyLightIntensity: 1,
        keyLightDirection: new Vec3(Math.cos(0.5) * 6, 7, Math.sin(0.5) * 6),
        pointLightColor: new Vec3(0.48, 0.65, 0.99),
        pointLightIntensity: 1.5,
        pointLightPosition: new Vec3(3, 2.4, 0),
        shadowStrength: 1,
        exposure: 0.8,
        envIntensity: 1,
        realShadowStrength: 1,
        aoIntensity: 1,
        reflectionStrength: 1
      },
      renderer: {
        antialias: true,
        maxPixelRatio: 2,
        frustumCulling: true,
        powerPreference: 'default',
        enableShadows: true,
        shadowResolution: 1024,
        enableSSAO: true,
        saoResolution: 512,
        enableReflection: true,
        reflectionResolution: 1024
      },
      performance: {
        targetFPS: 60,
        maxDrawCalls: 1000,
        enableLOD: true,
        enableMeshPooling: true,
        maxMeshPoolSize: 128,
        batchMaxSize: 32,
        cullInactive: true
      }
    };
  }
  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }
  public getCameraConfig(): CameraConfig {
    return this.config.camera;
  }
  public getLightingConfig(): LightingConfig {
    return this.config.lighting;
  }
  public getRendererConfig(): RendererConfig {
    return this.config.renderer;
  }
  public getPerformanceConfig(): PerformanceConfig {
    return this.config.performance;
  }
  public setCameraConfig(config: Partial<CameraConfig>): void {
    const current = this.config.camera;
    this.config.camera = {
      ...current,
      ...config
    };
  }
  public setLightingConfig(config: Partial<LightingConfig>): void {
    const current = this.config.lighting;
    this.config.lighting = {
      ...current,
      ...config
    };
  }
  public setRendererConfig(config: Partial<RendererConfig>): void {
    const current = this.config.renderer;
    this.config.renderer = {
      ...current,
      ...config
    };
  }
  public setPerformanceConfig(config: Partial<PerformanceConfig>): void {
    const current = this.config.performance;
    this.config.performance = {
      ...current,
      ...config
    };
  }
  public getGlobalConfig(): GlobalConfig {
    return this.config;
  }
  public reset(): void {
    this.config = {
      camera: {
        fov: 45,
        aspectRatio: devicePixelRatioSafe,
        near: 0.1,
        far: 100,
        target: new Vec3(0, 0.9, 0),
        position: new Vec3(4, 3.4, 6),
        targetQuat: new Quat()
      },
      lighting: {
        ambientColor: new Vec3(0.2, 0.2, 0.2),
        ambientIntensity: 0.2,
        keyLightColor: new Vec3(1, 0.99, 0.87),
        keyLightIntensity: 1,
        keyLightDirection: new Vec3(Math.cos(0.5) * 6, 7, Math.sin(0.5) * 6),
        pointLightColor: new Vec3(0.48, 0.65, 0.99),
        pointLightIntensity: 1.5,
        pointLightPosition: new Vec3(3, 2.4, 0),
        shadowStrength: 1,
        exposure: 0.8,
        envIntensity: 1,
        realShadowStrength: 1,
        aoIntensity: 1,
        reflectionStrength: 1
      },
      renderer: {
        antialias: true,
        maxPixelRatio: 2,
        frustumCulling: true,
        powerPreference: 'default',
        enableShadows: true,
        shadowResolution: 1024,
        enableSSAO: true,
        saoResolution: 512,
        enableReflection: true,
        reflectionResolution: 1024
      },
      performance: {
        targetFPS: 60,
        maxDrawCalls: 1000,
        enableLOD: true,
        enableMeshPooling: true,
        maxMeshPoolSize: 128,
        batchMaxSize: 32,
        cullInactive: true
      }
    };
  }
}
export const config = ConfigManager.getInstance();
