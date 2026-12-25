import { describe, expect, it } from 'vitest';
import {
  TEMPLATE_TOTAL,
  analyzeDiversity,
  createTemplateCatalog,
  filterTemplates,
  materializeTemplate,
  sceneSignature
} from '../src/sceneTemplates';
const catalog = createTemplateCatalog();
describe('场景模板工厂', () => {
  it('目录默认生成 1000 条模板，id 唯一且元数据齐全', () => {
    expect(catalog).toHaveLength(TEMPLATE_TOTAL);
    expect(new Set(catalog.map((item) => item.id)).size).toBe(TEMPLATE_TOTAL);
    for (const meta of catalog) {
      expect(meta.id).toMatch(/^tpl-\d{4}$/);
      expect(meta.name.length).toBeGreaterThan(0);
      expect(meta.seed).toBeGreaterThanOrEqual(0);
      expect(meta.tags.length).toBeGreaterThan(0);
    }
  });
  it('全量 1000 个模板拓扑签名两两不同（不是同骨架换皮）', () => {
    const stats = analyzeDiversity(catalog);
    expect(stats.total).toBe(TEMPLATE_TOTAL);
    expect(stats.uniqueTopologies).toBe(TEMPLATE_TOTAL);
    expect(stats.isFullyUnique).toBe(true);
  });
  it('同拓扑换色/换相机不算不同场景（签名只看几何结构）', () => {
    const scene = materializeTemplate(catalog[0]);
    const recolored = {
      ...scene,
      background: '#FF0000',
      fog: '#00FF00',
      cameraDistance: 16,
      ambient: 0.9,
      objects: scene.objects.map((object) => ({
        ...object,
        color: '#123456',
        emissive: '#654321',
        metallic: 0.9,
        roughness: 0.1
      }))
    };
    expect(sceneSignature(recolored)).toBe(sceneSignature(scene));
  });
  it('同一族内存在足够多的不同结构，证明不是同骨架换皮', () => {
    const byFamily = new Map<string, Set<string>>();
    for (const meta of catalog) {
      const signatures = byFamily.get(meta.family) ?? new Set<string>();
      signatures.add(sceneSignature(materializeTemplate(meta)));
      byFamily.set(meta.family, signatures);
    }
    expect(byFamily.size).toBe(18);
    for (const [family, signatures] of byFamily) {
      expect(signatures.size, `${family} 的结构变体不足`).toBeGreaterThanOrEqual(40);
    }
  });
  it('签名稳定：同一模板重复物化后拓扑签名一致', () => {
    const meta = catalog[42];
    expect(sceneSignature(materializeTemplate(meta))).toBe(sceneSignature(materializeTemplate(meta)));
  });
  it('物化结果确定：同一模板两次生成完全一致', () => {
    const meta = catalog[42];
    const first = materializeTemplate(meta);
    const second = materializeTemplate(meta);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
  });
  it('物化结果通过统一校验契约，字段合法', () => {
    for (const index of [0, 1, 17, 128, 500, 999]) {
      const scene = materializeTemplate(catalog[index]);
      expect(scene.title).toBe(catalog[index].name);
      expect(scene.objects.length).toBeGreaterThan(0);
      expect(scene.objects.length).toBeLessThanOrEqual(128);
      expect(scene.cameraDistance).toBeGreaterThanOrEqual(4);
      expect(scene.cameraDistance).toBeLessThanOrEqual(18);
      for (const object of scene.objects) {
        expect(object.position).toHaveLength(3);
        expect(object.scale).toHaveLength(3);
        expect(object.rotation).toHaveLength(3);
        expect(object.color).toMatch(/^#[0-9A-F]{6}$/);
        expect(object.metallic).toBeGreaterThanOrEqual(0);
        expect(object.roughness).toBeLessThanOrEqual(1);
      }
    }
  });
  it('族分布覆盖全部 18 个族，无空缺', () => {
    const stats = analyzeDiversity(catalog);
    expect(Object.keys(stats.families)).toHaveLength(18);
    for (const count of Object.values(stats.families)) expect(count).toBeGreaterThan(0);
  });
  it('搜索按名称与分类过滤，空查询返回全部', () => {
    expect(filterTemplates(catalog, '')).toHaveLength(TEMPLATE_TOTAL);
    const street = filterTemplates(catalog, '街景');
    expect(street.length).toBeGreaterThan(0);
    expect(street.every((meta) => meta.family === 'street')).toBe(true);
    expect(filterTemplates(catalog, '不存在的场景')).toHaveLength(0);
  });
});
