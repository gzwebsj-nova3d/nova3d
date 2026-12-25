import { describe, expect, it } from 'vitest';
import { createRegistry, effectOperators, renderBackends, sceneLayouts } from '@nova3d/video';
describe('视频引擎工厂注册表', () => {
  it('注册与读取', () => {
    const registry = createRegistry<number>('测试');
    registry.register('a', 1).register('b', 2);
    expect(registry.get('a')).toBe(1);
    expect(registry.size).toBe(2);
    expect(registry.keys).toEqual(['a', 'b']);
  });
  it('未注册的 key 抛出可读错误', () => {
    const registry = createRegistry<string>('测试');
    expect(() => registry.get('missing')).toThrow(/未注册的 测试/);
  });
  it('拒绝空 key', () => {
    const registry = createRegistry<string>('测试');
    expect(() => registry.register('', 'x')).toThrow(/不能为空/);
  });
  it('内置算子已全部注册', () => {
    expect(effectOperators.size).toBeGreaterThanOrEqual(9);
    for (const type of ['fadeIn', 'fadeOut', 'flash', 'vignette', 'grain', 'colorGrade', 'shake', 'iris', 'blur']) {
      expect(effectOperators.has(type)).toBe(true);
    }
    expect(renderBackends.has('software')).toBe(true);
    expect(sceneLayouts.keys).toEqual(['interior', 'street', 'office']);
  });
});
