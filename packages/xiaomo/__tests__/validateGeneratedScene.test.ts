import { describe, expect, it } from 'vitest';
import { validateGeneratedScene } from '../src/data/sceneSchema';
import { createTemplateScene } from '../src/business/sceneTemplates';
import type { GeneratedSceneObject } from '../src/data/sceneSchema';
function makeObject(index = 0): GeneratedSceneObject {
  return {
    geometry: 'box',
    position: [index % 5, 1, 0],
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    color: '#8B4513',
    metallic: 0.1,
    roughness: 0.9,
    emissive: '#000000',
    animation: 'static'
  };
}
function makeScene(objects: GeneratedSceneObject[]) {
  return {
    title: '测试场景',
    background: '#2E4A3F',
    fog: '#1A2F23',
    cameraDistance: 8,
    ambient: 0.4,
    objects
  };
}
describe('validateGeneratedScene — 统一场景校验入口', () => {
  it('默认上限 24：多余对象被截断而非报错（对齐 LLM 协议）', () => {
    const objects = Array.from({ length: 30 }, (_, i) => makeObject(i));
    const scene = validateGeneratedScene(makeScene(objects));
    expect(scene.objects).toHaveLength(24);
  });
  it('自定义上限 128：容纳内置模板的大场景', () => {
    const objects = Array.from({ length: 119 }, (_, i) => makeObject(i));
    const scene = validateGeneratedScene(makeScene(objects), { maxObjects: 128 });
    expect(scene.objects).toHaveLength(119);
  });
  it('suite 模板（119 个部件）在 codeEditor 上限下校验通过', () => {
    const template = createTemplateScene('suite');
    expect(template).not.toBeNull();
    expect(template!.objects.length).toBeGreaterThan(24);
    expect(() => validateGeneratedScene(template, { maxObjects: 128 })).not.toThrow();
  });
  it('字段规则与 parseGeneratedScene 一致：颜色大写、角度归一化、scale 限幅', () => {
    const object = makeObject();
    object.color = '#8b4513';
    object.rotation = [190, -200, 370];
    object.scale = [10, 0.01, 2];
    const scene = validateGeneratedScene(makeScene([object]));
    expect(scene.objects[0].color).toBe('#8B4513');
    expect(scene.objects[0].rotation).toEqual([-170, 160, 10]);
    expect(scene.objects[0].scale).toEqual([2.5, 0.12, 2]);
  });
  it('缺字段严格报错（不宽容补全，与 codeEditor 旧行为不同）', () => {
    const scene = makeScene([makeObject()]);
    delete (scene.objects[0] as Partial<GeneratedSceneObject>).color;
    expect(() => validateGeneratedScene(scene)).toThrow('objects[0].color');
  });
  it('非法几何体直接报错', () => {
    const object = makeObject();
    (object as unknown as { geometry: string }).geometry = 'dragon';
    expect(() => validateGeneratedScene(makeScene([object]), { maxObjects: 128 })).toThrow('geometry 不受支持');
  });
  it('template 预设保留模板的大尺寸数值，不按 diorama 上限钳制', () => {
    const object = makeObject();
    object.position = [-6.9, -0.08, -11.7];
    object.scale = [0.012, 0.02, 28];
    const scene = validateGeneratedScene(makeScene([object]), { preset: 'template' });
    expect(scene.objects[0].position).toEqual([-6.9, -0.08, -11.7]);
    expect(scene.objects[0].scale).toEqual([0.012, 0.02, 28]);
  });
  it('template 预设默认对象上限 128，llm 预设保持 24', () => {
    const objects = Array.from({ length: 119 }, (_, i) => makeObject(i));
    expect(validateGeneratedScene(makeScene(objects), { preset: 'template' }).objects).toHaveLength(119);
    expect(validateGeneratedScene(makeScene(objects)).objects).toHaveLength(24);
  });
  it('bounds 覆盖预设中的单项边界', () => {
    const object = makeObject();
    object.scale = [4, 4, 4];
    const scene = validateGeneratedScene(makeScene([object]), {
      preset: 'llm',
      bounds: { scale: [0.1, 5] }
    });
    expect(scene.objects[0].scale).toEqual([4, 4, 4]);
  });
  it('街景模板走 template 预设零钳制，走 llm 预设则会变形', () => {
    const template = createTemplateScene('street');
    expect(template).not.toBeNull();
    const wide = validateGeneratedScene(template, { preset: 'template' });
    expect(wide.objects).toEqual(template!.objects);
    const narrow = validateGeneratedScene(template, { preset: 'llm', maxObjects: 128 });
    expect(narrow.objects).not.toEqual(template!.objects);
    expect(narrow.objects[0].scale[2]).toBe(2.5);
  });
  it('向后兼容：不带镜头字段的旧场景默认为 static / 速度 1', () => {
    const scene = validateGeneratedScene(makeScene([makeObject()]));
    expect(scene.cameraMotion).toBe('static');
    expect(scene.cameraSpeed).toBe(1);
  });
  it('镜头运动字段合法时原样保留，速度限幅到 0.2~2', () => {
    const scene = makeScene([makeObject()]);
    (scene as Record<string, unknown>).cameraMotion = 'orbit';
    (scene as Record<string, unknown>).cameraSpeed = 5;
    const validated = validateGeneratedScene(scene);
    expect(validated.cameraMotion).toBe('orbit');
    expect(validated.cameraSpeed).toBe(2);
  });
  it('非法镜头运动值退化为 static，不报错（保护旧输出与模型幻觉）', () => {
    const scene = makeScene([makeObject()]);
    (scene as Record<string, unknown>).cameraMotion = 'teleport';
    (scene as Record<string, unknown>).cameraSpeed = 'fast';
    const validated = validateGeneratedScene(scene);
    expect(validated.cameraMotion).toBe('static');
    expect(validated.cameraSpeed).toBe(1);
  });
});
