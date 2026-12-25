const nova = require('../../engine/index.js');
const SCENES = [
  { key: 'planet', name: '黑色星球', mark: '✦' },
  { key: 'sculpture', name: '几何雕塑', mark: '◇' },
  { key: 'matrix', name: '立方体矩阵', mark: '▦' }
];
Page({
  data: {
    scenes: SCENES,
    activeScene: 'planet',
    sceneName: '黑色星球',
    sceneDesc: 'xray 边缘光 · 线描轨道 · 星尘',
    fps: 0,
    drawCalls: 0,
    triangles: 0,
    backend: '-',
    autoRotate: true,
    ready: false
  },
  onLoad() {
    console.log('[Nova3D] 展示小程序启动');
  },
  onReady() {
    this.initEngine();
  },
  async initEngine() {
    try {
      await nova.start({ canvasId: 'stageCanvas', scene: 'planet' });
      this.setData({ ready: true });
      this._statsTimer = setInterval(() => {
        const s = nova.getStats();
        if (!s) return;
        this.setData({
          fps: s.fps || 0,
          drawCalls: s.drawCalls ?? 0,
          triangles: s.triangles ?? 0,
          backend: s.backend ? `${s.backend} · GL${s.glVersion}` : '-'
        });
      }, 600);
    } catch (err) {
      console.error('[Nova3D] 初始化失败', err);
      wx.showToast({ title: '3D 引擎初始化失败', icon: 'none' });
    }
  },
  switchScene(e) {
    const key = e.currentTarget.dataset.key;
    if (!key || key === this.data.activeScene) return;
    nova.switchScene(key);
    const found = SCENES.find(s => s.key === key);
    const descs = {
      planet: 'xray 边缘光 · 线描轨道 · 星尘',
      sculpture: '线框二十面体 · 双环 · 轨道体',
      matrix: '共享几何材质 · 批量渲染'
    };
    this.setData({ activeScene: key, sceneName: found ? found.name : key, sceneDesc: descs[key] });
    wx.vibrateShort({ type: 'light' });
  },
  toggleRotate() {
    const next = !this.data.autoRotate;
    nova.setAutoRotate(next);
    this.setData({ autoRotate: next });
  },
  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },
  onResize() {
    nova.resize();
  },
  onHide() {
    if (this._statsTimer) { clearInterval(this._statsTimer); this._statsTimer = null; }
  },
  onShow() {
    if (this.data.ready && !this._statsTimer) {
      this._statsTimer = setInterval(() => {
        const s = nova.getStats();
        if (!s) return;
        this.setData({ fps: s.fps || 0, drawCalls: s.drawCalls ?? 0, triangles: s.triangles ?? 0 });
      }, 600);
    }
  },
  onUnload() {
    if (this._statsTimer) clearInterval(this._statsTimer);
    nova.destroy();
  },
  onShareAppMessage() {
    return { title: 'Nova3D · 一套代码，跑遍四端', path: '/pages/index/index' };
  }
});
