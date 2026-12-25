import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setupScenePanel } from '../src/scenePanel';
import type { GeneratedScene } from '@nova3d/xiaomo/data';
class FakeClassList {
  private readonly classes = new Set<string>();
  constructor(initial?: string) {
    if (initial) initial.split(/\s+/).forEach((name) => this.classes.add(name));
  }
  add(name: string): void { this.classes.add(name); }
  remove(name: string): void { this.classes.delete(name); }
  contains(name: string): boolean { return this.classes.has(name); }
  toggle(name: string, force?: boolean): void {
    const on = force ?? !this.classes.has(name);
    if (on) this.classes.add(name); else this.classes.delete(name);
  }
  values(): string[] { return [...this.classes]; }
}
class FakeElement {
  readonly tagName: string;
  readonly cls: FakeClassList;
  readonly dataset: Record<string, string> = {};
  readonly children: FakeElement[] = [];
  parentNode: FakeElement | null = null;
  textContent = '';
  innerHTML = '';
  value = '';
  type = '';
  disabled = false;
  private readonly listeners = new Map<string, Array<(event: any) => void>>();
  constructor(tagName: string, className?: string) {
    this.tagName = tagName;
    this.cls = new FakeClassList(className);
  }
  get classList(): FakeClassList { return this.cls; }
  get className(): string { return this.cls.values().join(' '); }
  set className(value: string) {
    for (const name of this.cls.values()) this.cls.remove(name);
    value.split(/\s+/).filter(Boolean).forEach((name) => this.cls.add(name));
  }
  appendChild(child: FakeElement): FakeElement {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  addEventListener(type: string, handler: (event: any) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(handler);
    this.listeners.set(type, list);
  }
  fire(type: string, event: any = {}): void {
    const payload = { target: this, ...event };
    let node: FakeElement | null = this;
    while (node) {
      for (const handler of node.listeners.get(type) ?? []) handler(payload);
      node = node.parentNode;
    }
  }
  closest(selector: string): FakeElement | null {
    const target = selector.replace(/^\./, '');
    let node: FakeElement | null = this;
    while (node) {
      if (node.cls.contains(target)) return node;
      node = node.parentNode;
    }
    return null;
  }
}
function installDom(): { byId: Map<string, FakeElement> } {
  const byId = new Map<string, FakeElement>();
  const ids = [
    'scene-settings', 'scene-list', 'scene-load', 'scene-clear',
    'scene-count', 'scene-search', 'scene-prev', 'scene-next', 'scene-page'
  ];
  for (const id of ids) byId.set(id, new FakeElement('div'));
  (globalThis as any).document = {
    getElementById: (id: string) => byId.get(id) ?? null,
    createElement: (tag: string) => new FakeElement(tag)
  };
  return { byId };
}
describe('场景管理面板', () => {
  let dom: ReturnType<typeof installDom>;
  beforeEach(() => {
    dom = installDom();
    vi.restoreAllMocks();
  });
  it('初始化显示 1000 个模板，首分页 50 条，计数与页码正确', () => {
    const notify = vi.fn();
    setupScenePanel({ onLoadScene: vi.fn(), notify, total: 1000 });
    expect(dom.byId.get('scene-count')!.textContent).toBe('1000 / 1000 个场景模板');
    expect(dom.byId.get('scene-page')!.textContent).toBe('1 / 20');
    expect(dom.byId.get('scene-list')!.children).toHaveLength(50);
    const first = dom.byId.get('scene-list')!.children[0];
    expect(first.cls.contains('scene-item')).toBe(true);
    expect(first.dataset.id).toMatch(/^tpl-\d{4}$/);
  });
  it('点击行设置选中态，加载按钮把物化后的真实场景交给回调', () => {
    const onLoad = vi.fn();
    const notify = vi.fn();
    setupScenePanel({ onLoadScene: onLoad, notify, total: 1000 });
    const list = dom.byId.get('scene-list')!;
    const first = list.children[0];
    first.fire('click');
    expect(first.cls.contains('selected')).toBe(true);
    dom.byId.get('scene-load')!.fire('click');
    expect(onLoad).toHaveBeenCalledTimes(1);
    const scene = onLoad.mock.calls[0][0] as GeneratedScene;
    expect(scene.objects.length).toBeGreaterThan(0);
    expect(notify.mock.calls[0][0]).toContain('已加载场景模板');
  });
  it('搜索框过滤模板，分页控件切页', () => {
    setupScenePanel({ onLoadScene: vi.fn(), notify: vi.fn(), total: 1000 });
    const search = dom.byId.get('scene-search')!;
    search.value = '街景';
    search.fire('input');
    expect(dom.byId.get('scene-count')!.textContent).toMatch(/^\d+ \/ 1000 个场景模板$/);
    const filteredCount = Number(dom.byId.get('scene-count')!.textContent!.split(' ')[0]);
    expect(filteredCount).toBeGreaterThan(0);
    expect(filteredCount).toBeLessThan(1000);
    search.value = '';
    search.fire('input');
    dom.byId.get('scene-next')!.fire('click');
    expect(dom.byId.get('scene-page')!.textContent).toBe('2 / 20');
    expect(dom.byId.get('scene-prev')!.disabled).toBe(false);
  });
  it('tiny 目录（total=3）不会出现空页或越界', () => {
    setupScenePanel({ onLoadScene: vi.fn(), notify: vi.fn(), total: 3 });
    expect(dom.byId.get('scene-list')!.children).toHaveLength(3);
    expect(dom.byId.get('scene-page')!.textContent).toBe('1 / 1');
    expect(dom.byId.get('scene-next')!.disabled).toBe(true);
  });
});
