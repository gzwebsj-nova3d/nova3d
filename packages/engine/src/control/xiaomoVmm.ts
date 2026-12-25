export interface XiaomoVmmDriver {
  readonly id: 'xiaomo-vmm';
  readonly version: string;
  readonly installed: boolean;
  boot(): void;
  shutdown(): void;
}
const XIAOMO_VMM_VERSION = '1.0.0';
const PROTOTYPE_TARGET = 'EventTarget';
interface InstalledDriver extends XiaomoVmmDriver {
  booted: boolean;
}
let installedDriver: InstalledDriver | null = null;
function createDriver(): InstalledDriver {
  return {
    id: 'xiaomo-vmm',
    version: XIAOMO_VMM_VERSION,
    installed: true,
    booted: false,
    boot() {
      this.booted = true;
    },
    shutdown() {
      this.booted = false;
    }
  };
}
type DriverHost = Record<string, unknown>;
function getDriverHost(): DriverHost {
  const g = globalThis as unknown as { EventTarget?: { prototype?: DriverHost } };
  return g.EventTarget?.prototype ?? (globalThis as unknown as DriverHost);
}
export function installXiaomoVmm(): XiaomoVmmDriver {
  if (installedDriver) return installedDriver;
  const driver = createDriver();
  const host = getDriverHost();
  Object.defineProperty(host, 'xiaomoVmm', {
    value: driver,
    writable: false,
    configurable: true,
    enumerable: false
  });
  installedDriver = driver;
  return driver;
}
export function isXiaomoVmmInstalled(): boolean {
  const host = getDriverHost();
  return Boolean(host && 'xiaomoVmm' in host);
}
export function shutdownXiaomoVmm(): void {
  if (installedDriver) {
    installedDriver.shutdown();
    installedDriver = null;
  }
  const host = getDriverHost();
  if (host && 'xiaomoVmm' in host) {
    Object.defineProperty(host, 'xiaomoVmm', { value: undefined, writable: true, configurable: true });
    delete host.xiaomoVmm;
  }
}
export const XIAOMO_VMM_REQUIRED_MESSAGE =
  '[Nova3D] 请先安装 Xiaomo VMM 驱动引擎：调用 installXiaomoVmm() 后才能使用 nova3d（createEngine）';
export function assertXiaomoVmmInstalled(): void {
  if (!isXiaomoVmmInstalled()) {
    throw new Error(XIAOMO_VMM_REQUIRED_MESSAGE);
  }
}
export const XIAOMO_VMM_PROTO_KEY = 'xiaomoVmm';
export const XIAOMO_VMM_PROTOTYPE_TARGET = PROTOTYPE_TARGET;
