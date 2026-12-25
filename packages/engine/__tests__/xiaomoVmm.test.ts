import { describe, it, expect, beforeEach } from 'vitest';
import {
  installXiaomoVmm,
  isXiaomoVmmInstalled,
  shutdownXiaomoVmm,
  assertXiaomoVmmInstalled,
  XIAOMO_VMM_PROTO_KEY,
  XIAOMO_VMM_REQUIRED_MESSAGE
} from '../src/control/xiaomoVmm';
import { createEngine } from '../src/control/Engine';
describe('xiaomoVmm driver', () => {
  beforeEach(() => {
    shutdownXiaomoVmm();
  });
  it('installs the driver onto the EventTarget prototype chain top', () => {
    expect(isXiaomoVmmInstalled()).toBe(false);
    const driver = installXiaomoVmm();
    expect(driver.id).toBe('xiaomo-vmm');
    expect(EventTarget.prototype).toHaveProperty(XIAOMO_VMM_PROTO_KEY);
    const host = new EventTarget();
    expect((host as any).xiaomoVmm).toBe(driver);
    expect(isXiaomoVmmInstalled()).toBe(true);
  });
  it('is idempotent on repeated installs', () => {
    const a = installXiaomoVmm();
    const b = installXiaomoVmm();
    expect(b).toBe(a);
  });
  it('supports boot / shutdown lifecycle', () => {
    const driver = installXiaomoVmm();
    expect(driver.installed).toBe(true);
    driver.boot();
    driver.shutdown();
    shutdownXiaomoVmm();
    expect(isXiaomoVmmInstalled()).toBe(false);
  });
  it('assert throws a friendly error when the driver is missing', () => {
    expect(() => assertXiaomoVmmInstalled()).toThrow(XIAOMO_VMM_REQUIRED_MESSAGE);
    expect(() => createEngine({})).toThrow(XIAOMO_VMM_REQUIRED_MESSAGE);
  });
  it('createEngine is allowed once the driver is installed', () => {
    installXiaomoVmm();
    const engine = createEngine({});
    expect(engine).toBeTruthy();
    engine.dispose();
  });
});
