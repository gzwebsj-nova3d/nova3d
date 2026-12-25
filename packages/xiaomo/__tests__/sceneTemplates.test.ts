import { describe, expect, it } from 'vitest';
import { createTemplateScene, enhanceGeneratedScene, isStructuredScenePrompt } from '../src/business/sceneTemplates';
import type { GeneratedScene, GeneratedSceneObject } from '../src/data/sceneSchema';
function scene(objects: GeneratedSceneObject[]): GeneratedScene {
  return {
    title: 'Test',
    background: '#101827',
    fog: '#101827',
    cameraDistance: 10,
    ambient: 0.4,
    objects
  };
}
function object(overrides: Partial<GeneratedSceneObject> = {}): GeneratedSceneObject {
  return {
    geometry: 'box',
    position: [0, 0.5, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#FFFFFF',
    metallic: 0,
    roughness: 0.8,
    emissive: '#000000',
    animation: 'static',
    ...overrides
  };
}
describe('scene quality templates', () => {
  it('creates a template scene without calling Qwen', () => {
    const result = createTemplateScene('森林小屋');
    expect(result?.objects.length).toBeGreaterThanOrEqual(12);
    expect(result?.cameraDistance).toBe(10);
    expect(createTemplateScene('unknown subject')).toBeNull();
  });
  it('builds a cute alpaca with long ears, wool, four legs, and hooves', () => {
    const result = createTemplateScene('可爱的小羊驼')!;
    expect(result.objects).toHaveLength(24);
    expect(result.cameraDistance).toBe(9);
    expect(result.objects.filter((item) => item.geometry === 'cone' && item.position[1] === 3.65)).toHaveLength(4);
    expect(result.objects.filter((item) => item.geometry === 'cylinder' && item.position[1] === 0.55)).toHaveLength(4);
    expect(result.objects.filter((item) => item.geometry === 'box' && item.position[1] === 0.1)).toHaveLength(4);
    expect(result.objects.filter((item) => item.color === '#2B2118')).toHaveLength(2);
    expect(result.objects.every((item) => item.animation === 'static' && item.emissive === '#000000')).toBe(true);
  });
  it('builds a stylized Nezha with dynamic pose, faceted forms, and flowing ribbons', () => {
    const result = createTemplateScene('娜扎')!;
    expect(result.objects).toHaveLength(24);
    expect(result.cameraDistance).toBe(8.5);
    expect(result.objects.filter((item) => item.geometry === 'icosphere' && item.color === '#17151C')).toHaveLength(3);
    expect(result.objects.filter((item) => item.geometry === 'capsule')).toHaveLength(5);
    expect(result.objects.filter((item) => item.geometry === 'ribbon' && item.color === '#E53935')).toHaveLength(2);
    expect(result.objects.filter((item) => item.geometry === 'ribbon' && item.color === '#C62828')).toHaveLength(2);
    expect(result.objects.filter((item) => item.geometry === 'torus' && item.color === '#F2C14E')).toHaveLength(1);
    expect(result.objects.some((item) => item.geometry === 'cone' && item.color === '#C9D2DC')).toBe(true);
    expect(result.objects.some((item) => item.geometry === 'cylinder' && item.color === '#5B3A29')).toBe(true);
    expect(result.objects.filter((item) => item.rotation[2] !== 0).length).toBeGreaterThanOrEqual(8);
    expect(createTemplateScene('哪吒')?.objects).toHaveLength(24);
    expect(result.objects.every((item) => item.emissive === '#000000')).toBe(true);
  });
  it('builds a cute doll with a dress, face, hair, and matching shoes', () => {
    const result = createTemplateScene('可爱的洋娃娃')!;
    const faceDetails = result.objects.filter((item) => item.position[1] >= 3 && item.position[2] >= 0.6);
    expect(result.objects).toHaveLength(24);
    expect(result.cameraDistance).toBe(9);
    expect(result.objects.some((item) => item.geometry === 'cone' && item.color === '#F28FB4')).toBe(true);
    expect(faceDetails.filter((item) => item.color === '#2B1B28')).toHaveLength(2);
    expect(faceDetails.filter((item) => item.color === '#F48FB1')).toHaveLength(2);
    expect(result.objects.filter((item) => item.color === '#8B5E83')).toHaveLength(2);
    expect(result.objects.every((item) => item.animation === 'static' && item.emissive === '#000000')).toBe(true);
  });
  it('builds a recognizable film camera with a forward lens and viewfinder', () => {
    const result = createTemplateScene('复古胶片相机')!;
    const lensParts = result.objects.filter((item) => item.position[0] === 0 && item.position[2] > 0.7);
    expect(result.objects.length).toBeGreaterThanOrEqual(16);
    expect(result.cameraDistance).toBe(8);
    expect(lensParts.filter((item) => item.geometry === 'cylinder')).toHaveLength(4);
    expect(lensParts.some((item) => item.geometry === 'torus')).toBe(true);
    expect(lensParts.every((item) => item.rotation[0] === 0 || item.rotation[0] === 90)).toBe(true);
    expect(result.objects.some((item) => item.geometry === 'box' && item.position[1] > 2 && item.position[2] > 0)).toBe(true);
    expect(result.objects.every((item) => item.emissive === '#000000')).toBe(true);
  });
  it('builds a cabin with a gable roof and attached details', () => {
    const result = createTemplateScene('森林小屋');
    expect(result?.objects.length).toBeGreaterThanOrEqual(12);
    expect(result?.objects.some((item) => item.geometry === 'wedge')).toBe(true);
    expect(result?.objects.filter((item) => item.emissive !== '#000000')).toHaveLength(2);
  });
  it('builds a snowman with spherical eyes and a forward-pointing nose', () => {
    const result = createTemplateScene('雪人')!;
    const blackSpheres = result.objects.filter((item) => item.geometry === 'sphere' && item.color === '#111827');
    const nose = result.objects.find((item) => item.geometry === 'cone' && item.color === '#FB923C');
    expect(blackSpheres).toHaveLength(5);
    expect(nose?.rotation).toEqual([90, 0, 0]);
    expect(result.objects.every((item) => item.emissive === '#000000')).toBe(true);
  });
  it('builds a castle with four towers and four roofs', () => {
    const result = createTemplateScene('太空城堡')!;
    expect(result.objects.filter((item) => item.geometry === 'cylinder')).toHaveLength(4);
    expect(result.objects.filter((item) => item.geometry === 'cone')).toHaveLength(4);
    expect(result.cameraDistance).toBe(13);
  });
  it('builds a finned cooler block with a slanted end and logo panel', () => {
    const result = createTemplateScene('蓝色散热器')!;
    expect(result.cameraDistance).toBe(7);
    expect(result.objects.filter((item) => item.geometry === 'box' && item.scale[0] === 0.075)).toHaveLength(9);
    expect(result.objects.some((item) => item.rotation[0] === 19)).toBe(true);
    expect(result.objects.some((item) => item.color === '#123A7C')).toBe(true);
    expect(result.objects.every((item) => item.emissive === '#000000')).toBe(true);
    expect(isStructuredScenePrompt('铝型材散热块')).toBe(true);
  });
  it('builds a gem badge with a gold frame and green dome', () => {
    const result = createTemplateScene('金色宝石按钮')!;
    expect(result.cameraDistance).toBe(6.5);
    expect(result.objects.some((item) => item.geometry === 'sphere' && item.color === '#0E9A3C')).toBe(true);
    expect(result.objects.filter((item) => item.geometry === 'torus').length).toBeGreaterThanOrEqual(4);
    expect(result.objects.some((item) => item.rotation[0] === 90)).toBe(true);
    expect(isStructuredScenePrompt('宝石徽章')).toBe(true);
  });
  it('builds a tactical knife with a wedged tip, guard, serrations and glowing handle', () => {
    const result = createTemplateScene('高科技多功能战术匕首')!;
    expect(result.cameraDistance).toBe(9);
    expect(result.objects.some((item) => item.geometry === 'wedge' && item.position[1] > 4.5)).toBe(true);
    expect(result.objects.filter((item) => item.geometry === 'wedge' && item.rotation[2] === 90).length).toBe(6);
    expect(result.objects.filter((item) => item.geometry === 'torus').length).toBeGreaterThanOrEqual(2);
    expect(result.objects.some((item) => item.emissive === '#2BE3F2')).toBe(true);
    expect(result.objects.length).toBeGreaterThanOrEqual(40);
    expect(isStructuredScenePrompt('战术匕首')).toBe(true);
  });
  it('builds a warm 3D interior with dining, kitchen and tea area', () => {
    const result = createTemplateScene('生成一个3D室内设计图')!;
    expect(result.cameraDistance).toBe(18);
    expect(result.background).toBe('#C4BBAA');
    expect(result.objects.filter((item) => item.geometry === 'box').length).toBeGreaterThan(30);
    expect(result.objects.some((item) => item.emissive === '#FFD9A0')).toBe(true);
    expect(result.objects.some((item) => item.geometry === 'capsule' && item.rotation[2] === 90)).toBe(true);
    expect(result.objects.length).toBeGreaterThanOrEqual(70);
    expect(isStructuredScenePrompt('室内设计')).toBe(true);
  });
  it('builds a chubby orange British Shorthair cat in a cozy warm room', () => {
    const result = createTemplateScene('胖乎乎的橘色英国短毛猫，3D卡通渲染')!;
    expect(result.cameraDistance).toBe(8.5);
    expect(result.background).toBe('#2A1D15');
    expect(result.objects.filter((item) => item.color === '#E07A2F').length).toBeGreaterThanOrEqual(6);
    expect(result.objects.filter((item) => item.geometry === 'cone')).toHaveLength(5);
    expect(result.objects.some((item) => item.geometry === 'torus')).toBe(true);
    expect(result.objects.filter((item) => item.color === '#E58F80').length).toBeGreaterThanOrEqual(3);
    expect(result.objects.some((item) => item.emissive === '#FFC879')).toBe(true);
    expect(result.objects.length).toBeGreaterThanOrEqual(45);
    expect(isStructuredScenePrompt('橘猫')).toBe(true);
  });
  it('builds a bright modern minimalist living room with curved sofas and large windows', () => {
    const result = createTemplateScene('现代简约客厅')!;
    expect(result.cameraDistance).toBe(13);
    expect(result.background).toBe('#E9EFF1');
    expect(result.objects.filter((item) => item.color === '#BCD3DC').length).toBe(4);
    expect(result.objects.filter((item) => item.color === '#2B2B2B').length).toBe(12);
    expect(result.objects.filter((item) => item.color === '#9CAF94').length).toBeGreaterThanOrEqual(2);
    expect(result.objects.some((item) => item.color === '#5B8FD6')).toBe(true);
    expect(result.objects.length).toBeGreaterThanOrEqual(80);
    expect(isStructuredScenePrompt('现代简约客厅')).toBe(true);
  });
  it('builds a luxury presidential suite with a big bed, lounge area and gold accents', () => {
    const result = createTemplateScene('随机生成一个总统套房的室内装修')!;
    expect(result.cameraDistance).toBe(17);
    expect(result.background).toBe('#CBBFAF');
    expect(result.objects.filter((item) => item.color === '#C9A227').length).toBeGreaterThanOrEqual(8);
    expect(result.objects.filter((item) => item.color === '#2F3B4F').length).toBeGreaterThanOrEqual(5);
    expect(result.objects.filter((item) => item.color === '#B9CBD4').length).toBe(2);
    expect(result.objects.some((item) => item.geometry === 'torus')).toBe(true);
    expect(result.objects.some((item) => item.emissive === '#FFDFAE')).toBe(true);
    expect(result.objects.length).toBeGreaterThanOrEqual(90);
    expect(isStructuredScenePrompt('总统套房')).toBe(true);
  });
  it('preserves model-authored objects even when the prompt matches a template', () => {
    const result = enhanceGeneratedScene(scene([object({ geometry: 'cylinder', color: '#F8FAFC' })]));
    expect(result.objects).toHaveLength(1);
    expect(result.objects[0].geometry).toBe('cylinder');
    expect(result.objects[0].color).toBe('#F8FAFC');
  });
  it('deduplicates free-form scenes and removes accidental white glow', () => {
    const duplicate = object({ emissive: '#FFFFFF' });
    const result = enhanceGeneratedScene(scene([duplicate, duplicate, object({ position: [2, 0.5, 0] })]));
    expect(result.objects).toHaveLength(2);
    expect(result.objects[0].emissive).toBe('#000000');
  });
});
