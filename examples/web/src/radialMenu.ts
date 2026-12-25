interface RadialAction {
  label: string;
  run: () => void;
}
interface RadialEntry {
  label: string;
  children: RadialAction[];
}
const MENU_SIZE = 380;
const RADIUS = 158;
export interface RadialMenu {
  close: () => void;
}
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
export function setupRadialMenu(canvasId = 'scene'): RadialMenu {
  const canvas = document.getElementById(canvasId);
  const menubar = document.getElementById('menubar');
  if (!canvas || !menubar) return { close: () => undefined };
  const canvasField = canvas;
  const menubarField = menubar;
  function openMenu(label: string): void {
    const menu = Array.from(menubarField.querySelectorAll<HTMLElement>('.menu'))
      .find((item) => (item.querySelector('.menu-btn')?.textContent ?? '').trim() === label);
    if (menu && !menu.classList.contains('open')) {
      menu.querySelector<HTMLButtonElement>('.menu-btn')?.click();
    }
  }
  function clickById(id: string): void {
    (document.getElementById(id) as HTMLElement | null)?.click();
  }
  function setSelect(id: string, value: string): void {
    const select = document.getElementById(id) as HTMLSelectElement | null;
    if (!select) return;
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function applyMaterial(presetId: string): void {
    document.querySelector<HTMLButtonElement>(`.material-swatch[data-material-id="${presetId}"]`)?.click();
  }
  const ITEMS: RadialEntry[] = [
    {
      label: '生成',
      children: [
        { label: '打开生成', run: () => openMenu('生成') },
        { label: '开始生成', run: () => clickById('generate') },
        { label: '图片转 3D', run: () => clickById('reverse-generate') }
      ]
    },
    {
      label: '模型',
      children: [
        { label: '打开配置', run: () => openMenu('模型') }
      ]
    },
    {
      label: '概念图',
      children: [
        { label: '打开配置', run: () => openMenu('概念图') }
      ]
    },
    {
      label: '导入',
      children: [
        { label: '打开导入', run: () => openMenu('导入') },
        { label: '加载模型', run: () => clickById('load-model') },
        { label: '缓慢旋转', run: () => clickById('model-rotate') }
      ]
    },
    {
      label: '作品',
      children: [
        { label: '打开作品库', run: () => openMenu('作品') },
        { label: '刷新列表', run: () => clickById('gallery-refresh') },
        { label: '导出场景 GLB', run: () => clickById('compose-export') },
        { label: '导出到 Blender 5.3', run: () => clickById('compose-blender') },
        { label: '清空组合', run: () => clickById('compose-clear') }
      ]
    },
    {
      label: '网格',
      children: [
        { label: '编辑模式', run: () => clickById('meshedit-toggle') },
        { label: '点', run: () => clickById('meshedit-mode-vertex') },
        { label: '线', run: () => clickById('meshedit-mode-edge') },
        { label: '面', run: () => clickById('meshedit-mode-face') },
        { label: '挤出', run: () => clickById('meshedit-extrude') },
        { label: '撤销', run: () => clickById('meshedit-undo') }
      ]
    },
    {
      label: '镜头',
      children: [
        { label: '顶视图', run: () => clickById('view-top') },
        { label: '前视图', run: () => clickById('view-front') },
        { label: '左视图', run: () => clickById('view-left') },
        { label: '右视图', run: () => clickById('view-right') },
        { label: '透视图', run: () => clickById('view-perspective') },
        { label: '四视窗', run: () => clickById('view-quad') },
        { label: '重置镜头', run: () => clickById('lens-reset') }
      ]
    },
    {
      label: '光影',
      children: [
        { label: 'X 光透视', run: () => clickById('xray-toggle') },
        { label: '法线追踪', run: () => clickById('normal-toggle') },
        { label: '打开调节', run: () => openMenu('光影') }
      ]
    },
    {
      label: '插件',
      children: [
        { label: '独立算法', run: () => clickById('algorithm-toggle') },
        { label: '毛坯视觉', run: () => clickById('roughcast-toggle') },
        { label: '粒子运动', run: () => clickById('particle-toggle') },
        { label: '头发', run: () => clickById('hair-mode-hair') },
        { label: '毛发', run: () => clickById('hair-mode-fur') },
        { label: '细线', run: () => clickById('hair-mode-fiber') },
        { label: '打开插件', run: () => openMenu('插件') }
      ]
    },
    {
      label: '海报',
      children: [
        { label: '打开海报', run: () => openMenu('海报') },
        { label: '更新预览', run: () => clickById('poster-refresh') },
        { label: '下载 PNG', run: () => clickById('poster-download') }
      ]
    },
    {
      label: '材质',
      children: [
        { label: '拉丝钢', run: () => applyMaterial('steel') },
        { label: '玻璃', run: () => applyMaterial('glass') },
        { label: '胡桃木', run: () => applyMaterial('walnut') },
        { label: '大理石', run: () => applyMaterial('marble') },
        { label: '冷光', run: () => applyMaterial('glow-cyan') },
        { label: '还原材质', run: () => clickById('material-restore') }
      ]
    },
    {
      label: '代码',
      children: [
        { label: '打开代码', run: () => openMenu('代码') },
        { label: '运行代码', run: () => clickById('code-run') },
        { label: '同步场景', run: () => clickById('code-sync') },
        { label: '还原模型', run: () => clickById('code-reset') }
      ]
    },
    {
      label: '场景',
      children: [
        { label: '打开场景', run: () => openMenu('场景') }
      ]
    },
    {
      label: '显卡',
      children: [
        { label: '打开显卡', run: () => openMenu('显卡') }
      ]
    }
  ];
  const root = document.createElement('div');
  root.className = 'radial-menu';
  root.setAttribute('role', 'menu');
  root.style.display = 'none';
  const ringOuter = document.createElement('div');
  ringOuter.className = 'radial-ring radial-ring-outer';
  const ringInner = document.createElement('div');
  ringInner.className = 'radial-ring radial-ring-inner';
  const hub = document.createElement('div');
  hub.className = 'radial-hub';
  const hubTitle = document.createElement('strong');
  hubTitle.textContent = 'NOVA';
  const hubHint = document.createElement('span');
  hubHint.textContent = 'MENU';
  hub.append(hubTitle, hubHint);
  const primaryLayer = document.createElement('div');
  primaryLayer.className = 'radial-layer radial-primary';
  const subLayer = document.createElement('div');
  subLayer.className = 'radial-layer radial-sub';
  root.append(ringOuter, ringInner, hub, primaryLayer, subLayer);
  document.body.append(root);
  function makeItem(label: string, index: number, total: number, onClick: () => void): HTMLButtonElement {
    const angle = total === 1
      ? -Math.PI / 2
      : (index / total) * Math.PI * 2 - Math.PI / 2;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'radial-item';
    button.textContent = label;
    button.style.setProperty('--x', `${(Math.cos(angle) * RADIUS).toFixed(2)}px`);
    button.style.setProperty('--y', `${(Math.sin(angle) * RADIUS).toFixed(2)}px`);
    button.style.transitionDelay = `${index * 22}ms`;
    button.addEventListener('click', onClick);
    return button;
  }
  ITEMS.forEach((entry, index) => {
    primaryLayer.append(makeItem(entry.label, index, ITEMS.length, () => enterSubmenu(entry)));
  });
  function enterSubmenu(entry: RadialEntry): void {
    subLayer.replaceChildren();
    entry.children.forEach((child, index) => {
      subLayer.append(makeItem(child.label, index, entry.children.length, () => {
        close();
        child.run();
        openMenu(entry.label);
      }));
    });
    hubTitle.textContent = entry.label;
    hubHint.textContent = '返回';
    root.classList.add('sub-open');
  }
  function resetToPrimary(): void {
    root.classList.remove('sub-open');
    subLayer.replaceChildren();
    hubTitle.textContent = 'NOVA';
    hubHint.textContent = 'MENU';
  }
  function open(clientX: number, clientY: number): void {
    resetToPrimary();
    const half = MENU_SIZE / 2;
    const x = clamp(clientX, half + 4, window.innerWidth - half - 4);
    const y = clamp(clientY, half + 4, window.innerHeight - half - 4);
    root.style.left = `${x.toFixed(1)}px`;
    root.style.top = `${y.toFixed(1)}px`;
    root.style.display = 'block';
    root.getBoundingClientRect();
    root.classList.add('open');
  }
  function close(): void {
    if (!root.classList.contains('open')) return;
    root.classList.remove('open');
    window.setTimeout(() => {
      if (root.classList.contains('open')) return;
      root.style.display = 'none';
      resetToPrimary();
    }, 260);
  }
  hub.addEventListener('click', () => {
    if (root.classList.contains('sub-open')) resetToPrimary();
  });
  canvasField.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    if (root.classList.contains('open')) {
      close();
      return;
    }
    open(event.clientX, event.clientY);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!root.classList.contains('open')) return;
    if (root.contains(event.target as Node)) return;
    close();
  });
  window.addEventListener('blur', close);
  window.addEventListener('resize', close);
  return { close };
}
