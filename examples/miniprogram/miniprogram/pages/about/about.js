const features = [
  { mark: '01', title: '零依赖契约层', desc: 'core 只定义画什么与平台职责，不认识 GL 也不认识 wx。数学、场景图、渲染接口全部零运行时依赖。' },
  { mark: '02', title: '可替换的接缝', desc: 'platform 与 renderer 都是插件。这一页的 3D 就跑在微信小程序的 WeappPlatform + WebGL 后端上。' },
  { mark: '03', title: '为移动端调优', desc: '世界矩阵惰性重算、渲染列表与场景图分离、对象池复用、像素比上限 2，静止场景每帧开销接近零。' },
  { mark: '04', title: 'PBR-lite 渲染', desc: 'Lambert + Blinn-Phong + 半球环境光 + ACES。刻意不用 GGX，中低端手机上省 3~5 倍开销。' },
  { mark: '05', title: 'AI 场景生成', desc: 'SceneSpec JSON 协议让大模型输出纯数据而非代码，接 Qwen 或远程大模型，一条链路贯通。' },
  { mark: '06', title: '四端同源', desc: '一套代码跑 Web、移动端浏览器、微信小程序与微信小游戏——本页即小程序端实证。' }
];
const platforms = [
  { name: 'Web', desc: 'WebGL2 → WebGL1' },
  { name: '移动端', desc: '触摸 / 60 FPS' },
  { name: '小程序', desc: '异步 canvas' },
  { name: '小游戏', desc: '同步建画布' }
];
Page({
  data: {
    features: features,
    platforms: platforms
  },
  onLoad() {
    wx.setNavigationBarTitle({ title: '关于 Nova3D' });
  },
  goBack() {
    wx.navigateBack();
  },
  onShareAppMessage() {
    return { title: 'Nova3D · 跨端 TypeScript 3D 引擎', path: '/pages/index/index' };
  }
});
