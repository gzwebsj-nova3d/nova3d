# AGENTS.md

> 项目记忆文件：LocModel Agent 每次开始任务都会先读它，新对话也能接着之前的进度做。可以直接编辑。

## 项目概况

Nova3D 是一个跨端 TypeScript 3D 游戏引擎底层架构，支持 Web / 移动端浏览器 / 微信小程序 / 微信小游戏四端运行。核心设计理念是"一套代码，跨端运行"，通过分层架构将平台差异收敛到两个接缝上：platform（平台适配层）和 renderer-webgl（渲染器层）。核心包 `core` 是零运行时依赖的契约层，只定义数学、场景图、渲染接口和平台契约，不关心具体实现。

技术栈：TypeScript 5.9+、ESBuild 打包、Vitest 测试、Electron（桌面）、WebGL2（渲染）。采用工作空间（Workspaces）管理多个核心包：`@nova3d/core`、`@nova3d/engine`、`@nova3d/platform`、`@nova3d/renderer-webgl`、`@nova3d/accel`、`@nova3d/xiaomo`、`@nova3d/testing`、`@nova3d/game-engine`、`@nova3d/game-ai`、`@nova3d/game-content`、`@nova3d/video`。

## 目录结构

- `packages/core/` - 契约层（零依赖）：数学运算（Vec3/4/Quat/Mat4）、场景图（Node/Transform/Mesh/Camera/Light）、渲染接口（IRenderer/Geometry/Material）、平台契约（IPlatform）、资源管理（AssetManager）、事件总线（EventBus）、时钟（Clock）
- `packages/platform/` - 平台适配：Web/小程序/微信小游戏/Node 的 canvas、输入、IO、帧循环差异适配（MiniGamePlatform 用 wx.createCanvas + 全局 rAF + wx.onTouchStart）
- `packages/renderer-webgl/` - WebGL 后端：WebGL2→WebGL1 降级、绘制提交、阴影/SSAO/反射
- `packages/engine/` - 装配层：引擎生命周期、世界管理、渲染收集（RenderCollector 剔除 + 排序）、场景构建（SceneBuilder）、网格编辑（editMesh）
- `packages/accel/` - 加速层：KAU 传播缓存、分层缓存（TieredCache）、参数寻优、资源规划、模型调用缓存
- `packages/xiaomo/` - AI 业务层：LLM 场景生成（模板/Qwen/ComfyUI）、张量算子脚本编译、概念图生成
- `packages/game-ai/` - 游戏 AI：矩阵算子前向/反向传播、训练与早停
- `packages/game-content/` - 游戏内容：角色、关卡、场景规格、胜负规则
- `packages/video/` - 视频引擎：脚本台/演员台/道具台/场景台/走位台/镜头台/灯光台/特效台/剪辑台/导演台/制片台/渲染台/成片导出台，纯 TS 软件渲染 + PNG 序列 + 无损 AVI + 可选 ffmpeg 合成 mp4
- `packages/testing/` - 测试工具：CDP 浏览器驱动、PNG 像素分析、端到端渲染验证
- `examples/web/` - 浏览器示例：引擎 demo、AI 场景生成 demo、3D 探索游戏 demo、视频工作台（video.html，含与首页同款 3D 舞台）；视口共享件在 `src/viewportKit.ts`（网格地面/128 Mesh 动画池/四视窗/输入绑定/HUD，首页与视频舞台共用）
- `examples/miniprogram/` - 微信小程序示例
- `examples/minigame/` - 微信小游戏示例（game.js + MiniGameBridge，compileType=game，CJS bundle）
- `examples/minigame-defense/` - 完整微信小游戏《余烬防线》：3D 攻防射击（sim 纯逻辑 / nova3d 渲染 / 触摸HUD / 浏览器预览 / 压力测试 / miniprogram-ci 上传配置）
- `examples/xiaomo/` - 小默算子/远程大模型场景生成示例
- `scripts/` - 构建脚本：build.mjs（打包）、dev.mjs（开发服务器）、verify-render.mjs（无头验证）、train-game-policy.mjs（策略训练）
- `native/xiaomo-addon/` - 小默算子原生模块（MinGW 编译的 Node.js addon）
- `docs/` - 文档：CODE_ARCHITECTURE.md（代码分层地图）、template-generator-guide.md（场景模板生成指南）、算子系统评估报告.md

## 运行与测试

### 核心命令

```bash
# 安装依赖
npm install

# 类型检查（含构建声明文件）
npm run typecheck

# 跑单元测试（vitest）
npm test
npm run test:watch

# 构建引擎产物（所有包）
npm run build

# 构建示例（web/miniprogram/xiaomo）
npm run build:examples

# 开发服务器（watch+ 热刷新，默认启动本地场景服务）
npm run dev

# 桌面构建（打包为 Electron 应用）
npm run desktop

# Windows 便携版打包
npm run dist:win

# 场景冒烟测试
npm run scene:smoke -- [场景名]
npm run scene:smoke -- 街景 --validate

# 游戏冒烟测试
npm run game:smoke

# 游戏压力测试
npm run game:stress

# 策略权重训练
npm run game:train

# 小默算子原生编译（需 MinGW-W64 g++ + node-gyp）
npm run xiaomo:native:build

# 显卡设置（强制 Chrome/Edge 用高性能独显）
npm run gpu:high
npm run gpu:low
npm run gpu:auto
npm run gpu:status

# 视频引擎端到端示例（脚本→导演→制片→渲染→成片）
npm run video:demo
```

### 测试说明

- 单元测试：`npm test` 运行所有 vitest 用例，当前 26 文件 / 270 用例
- 端到端验证：`npm run verify` 启动浏览器、加载页面、截图并像素分析
- 场景测试：`npm run scene:smoke` 无头浏览器运行内置模板场景
- 游戏测试：`npm run game:smoke` 冒烟，`npm run game:stress` 压力测试

### 运行方式

**Web 示例**：`npm run dev` 后打开 http://localhost:5173
- `/` - 场景生成页面
- `/game.html` - 3D 探索游戏
- `/ai-scene.html` - AI 场景生成演示

**微信小程序**：`npm run build:examples` 后导入开发者工具 `examples/miniprogram`

**桌面应用**：`npm run desktop` 后运行 `desktop/build/main.cjs`，或打包后双击 `release/Nova3D-0.1.0-portable.exe`

## 项目约定

- 核心包必须通过 `npm run typecheck`（tsc -b --force 通过）
- 所有包必须有 `src/index.ts` 作为入口
- 包名格式：`@nova3d/<package-name>`
- 内部包依赖用 `external: ['@nova3d/*']` 避免拖入产物
- 场景 Schema 使用 JSON，非法字段不崩、坏节点跳过
- 变换用四元数（Quat），欧拉角通过 `setEuler()`/`getEuler()` 读写
- 位置/缩放用 Proxy 包装的 `ObservableVec3`（避免 `.set()` 不触发脏标记）
- 世界矩阵惰性重算（脏标记驱动）
- 渲染列表与场景图分离（RenderCollector 剔除 + 排序）
- PBR-lite（Lambert + Blinn-Phong + 半球环境光 + ACES），非完整 PBR
- GLSL ES 1.00（WebGL1/2 兼容，小程序覆盖最广）
- 属性位置显式绑定（bindAttribLocation）
- 订阅模式统一使用 EventBus，裸数组不符合规范
- 工厂模式建议用注册表，避免直接 new
- 所有场景模板使用 `GeneratedScene` schema（10 种几何体），通过 `SceneSpec` 转换层构建引擎场景
- 内置场景模板数量为 22 个，通过 `templateRegistry` 注册管理
- 张量算子系统使用 `OperatorRegistry` 注册表管理 21 个内置算子
- 视频引擎：工作台（Station）各司其职，经 `StationContext`（EventBus + project getter）互联；`VideoEngine.produce()` 按 脚本→导演→制片→渲染→导出 顺序串流水线；走位/机位/灯光全部确定性 seed 驱动，可复现；无 ffmpeg 时导出无损 AVI + ffmpeg 命令清单

## 需求清单

- [x] 深度分析整个文件夹的所有代码
- [x] 分析算子系统代码（21 个内置算子，注册表 + 脚本编译）
- [x] 生成 22 个高质量内置场景模板
- [x] 撰写算子系统评估报告
- [x] 配置管理模块：增加 `packages/core/src/config` 目录，集中管理全局配置（相机、光照、渲染、性能等）
- [x] 错误处理机制：增加全局 ErrorHandler 和统一错误类型
- [x] 日志系统：增加 `packages/core/src/utils/logger.ts`，支持控制台/文件输出
- [x] 版本控制：增加版本号和语义化版本管理（VERSION = '0.1.0'）
- [x] 桌面端菜单栏场景管理：点击场景从列表中选择，点击加载按钮加载选中场景
- [x] 小默算子原生模块编译（需 MinGW-W64 g++ + node-gyp 环境）
- [ ] 添加更多场景模板（当前 22 个，可考虑扩展）
- [ ] 性能优化：进一步优化移动端和小程序的性能瓶颈

## 进度记录

- 2026-12-12 Nova3D 微信小程序展示工程（在 `examples/miniprogram` 已有工程上增量扩展，未重新 scaffold）：新增 `src/showcase.ts` 装配 nova3d 引擎的三场景展示（planet 黑色星球 xray 边缘光+线描轨道+四芒星 / sculpture 线框二十面体+双环+轨道方块 / matrix 64 立方体 PBR 批量渲染），导出 start/switchScene/getScene/setAutoRotate/resize/stop/destroy/getStats + SCENES；build.mjs 入口由 main.ts 切到 showcase.ts。页面：首页全屏 3D 舞台（顶部居中 logo 无菜单栏、场景切换胶囊、自动旋转开关、性能 HUD）+ 关于页（四端/6 特性卡），app.json 两页 + lazyCodeLoading + custom 导航，logo 复制进 miniprogram/assets。线框二十面体用 meshToWire() 把索引三角形转线段（icosphere 直接渲染会成实心白球）。验证：`npm run miniprogram:verify` 20/20（产物为 CJS 用 require 加载）、三场景浏览器实际渲染 planet 6dc/60fps、sculpture 9dc/60fps、matrix 64dc/50fps，截图 output/mp-scene-*.png；原生结构校验 31 项（sitemap.json 的 URL // 曾被误判为注释，实际合法）
- 2026-12-12 修复微信开发者工具 3D 加载失败：根因是产物 ESM（`export {...}`）与页面 `require()` 不匹配，开发者工具 require ESM 拿不到命名导出 → nova.start undefined。build.mjs 小程序段 format 改 'cjs'（与小游戏一致），verify-miniprogram.mjs 改回 require(.cjs)。端到端 mock wx 环境实测三场景渲染通过。**项目约定：小程序产物必须 CJS + require，不可用 ESM**
- 2026-12-12 官网 banner 黑色星球 + Three.js 性能对照：Hero 星球改为实心球（`GeometryFactory.sphere(1.35,48,32)`）+ `xray` 材质 Fresnel 边缘光（baseColor 近黑 #161d24 / emissive 冷白 #d6e8f4 / side:'double' / blend），开场从 0 浮现放大 + 边缘光呼吸，轨道/星尘/立方体线描保留（`siteHero.ts`）。新增同场景真实对照 `examples/web/src/bench-compare.ts` + `examples/web/public/bench.html`：两引擎同浏览器/同画布 1280×720/同场景（600 盒 10×10×6 + 3 个 64×48 高模球、共享几何材质、150 帧、关 AA、pixelRatio 1），指标 initMs/setupMs/firstFrameMs/cpuFrameMs/avgFrameMs/fps/drawCalls/triangles 挂 `window.__BENCH_RESULT__`。安装 `three@0.187.0`（devDep）；build.mjs 新增 bench-compare 入口与 clean 项，`npm run bench:compare`。实测（SwiftShader）：Nova3D init 206.5ms/setup 2.7ms/首帧 6.2ms/CPU 4.73ms/60fps；Three.js init 13.2ms/setup 4.1ms/首帧 1.8ms/CPU 1.61ms/61fps/543 drawcall/24528 面——基础绘制 Three.js CPU 开销更低，如实呈现。官网新增 `#bench` 区块（数据条 + 7 行对照表 + 说明 + 链接 bench.html），reveal 观察器选择器补 `.bench-bars,.bench-wrap`。截图 site-black-planet.png、site-bench-section.png、site-bench-mobile.png、bench-page.png
- 2026-12-12 官网「创意线条」迭代：Hero 三重动效（逐笔生长 strokeGeometry 动态顶点 + pointcloud 180 星尘沿轨道流动 + 呼吸闪烁），页面级手绘曲线流动背景/标题下划线绘制/星星自转/卡片描边旋转/滚动渐入。顶部按用户要求去掉传统菜单栏，只留居中 logo，header 背景透明无黑块，eyebrow 去边框。60FPS/9 线描对象。截图 site-creative-final/features/mobile.png、site-header-clean.png
- 2026-12-12 官网按 logo 版式风格重构：`siteHero.ts` 改为纯白线框星球（wireSphere 经纬线 + 3 倾斜 wireRing + wireCube 立方体 + wireStar 四芒星 + 淡 wireGrid），材质 `type:'unlit'` + `lit:false` + baseColor 白 + blend 透明 + drawMode:'lines'，9 线框对象 60FPS，与 logo 图标同构；`site.html` 全站单色化（黑白灰 CSS 变量、✦ 四芒星装饰、描边卡片/按钮、圆润 nova3d 字标标题、平台图标内联 SVG stroke 线描、logo-white.png）。截图 site-logo-hero/demos/mobile.png
- 2026-12-12 Nova3D 官方网站 `examples/web/public/site.html`：深色科技风单页官网，Hero 区由 `examples/web/src/siteHero.ts` 用引擎实时渲染悬浮几何雕塑（icosphere 核心 + 双 torus 环 + 6 个轨道几何体 + 双层网格地面，OrbitControls 自动旋转/可拖动，60FPS/13 Mesh，HUD 实时显示）。栏目：跨端平台/核心设计/四层架构图/6 个在线演示入口（CamSketch/Sketch3D/Neural3D/场景工作台/Video Studio/AI 管线，配图存 `examples/web/public/shots/`）/快速开始代码块/数据条/页脚。响应式（900px 断点）、移动端菜单、文字遮罩增强可读性。build.mjs 新增 site hero 入口与 clean 项，产物 `public/site.js`。`npm run site:build`。截图 output/site-desktop.png、site-demos2.png、site-mobile-final.png；审计 6 section/6 demo/6 card/4 platform、无坏图、无横向溢出
- 2026-12-12 局域网手机访问：dev 服务器绑定 0.0.0.0:5173，本机 LAN IP 192.168.1.3；因手机 getUserMedia 需 HTTPS/localhost，新增 `scripts/https-proxy.mjs`（`npm run https:proxy`）自签名 HTTPS 反代 5443→5173（支持 WS 升级），证书 output/cam-key.pem + cam-cert.pem（SAN 含 IP:192.168.1.3）。手机访问 `https://192.168.1.3:5443/sketch-camera.html` 信任证书后可用相机。IP 变更需重签证书
- 2026-12-12 CamSketch 相机实时取景勾勒转 3D（Sketch3D 的相机增强版）：新增 `examples/web/public/sketch-camera.html` + `examples/web/src/cameraSketch.ts`。`<video>` 后置摄像头铺底、`createEngine({alpha:true})` + `world.clearColor=(0,0,0,0)` 透明 WebGL 叠加；Sobel 边缘辅助层（280px 降采样、每 0.12s 提取、mix-blend screen）帮用户沿真实物体轮廓勾勒；屏幕点经相机射线投到「相机前方虚拟平面」沿视线挤出立体带（relief 浮雕 / slab 闭合厚板），半透明叠加伪 AR。支持前后摄切换、定格、透明度/宽度/厚度/色相调节、撤销清空、双指缩放。无相机环境用 `loadDemoScene()` 程序化街景降级（独立 `<img id=cam-still>` 铺底，注意 display 必须设 'block' 不能设 ''）。build.mjs 新增 camera-sketch 入口与 clean 项。验证 `npm run camsketch:verify` 11/11 通过（含边缘检测/两模式/定格/HUD），截图 output/camsketch.png、camsketch-mobile.png，60FPS
- 2026-12-12 修复小程序菜单文字全部消失：根因是 cover-view/cover-text 样式不继承父级，之前菜单文字包在无 class 的 cover-text 里 → 无 color/font-size，深色背景上完全隐形。修复 `pages/index/index.wxml`：每个 cover-text 带明确 class；`index.wxss`：字号/颜色/选中态(-active)直接作用于文本节点 class（不靠后代继承）。`scripts/verify-miniprogram.mjs` 新增断言（cover-text 必带 class + 文本 class 自带 color），33→35 例通过；全量 69 文件 568 用例通过。
- 2026-12-12 修复小程序「有动画但看不到 UI」：根因是 canvas 为原生组件、层级永远高于普通 view/text，覆盖其上的 logo/场景信息/dock/HUD 被完全遮住。修复 `examples/miniprogram/miniprogram/pages/index/index.wxml`：全部覆盖层 view/text/image 改为 cover-view/cover-text/cover-image（about 页无 canvas，保持普通 view）。`scripts/verify-miniprogram.mjs` 新增静态断言（UI 用 cover-view、无裸 view 覆盖层），31→33 例通过；全量 69 文件 568 用例通过。
- 2026-12-12 修复小程序 Invalid context type [webgl2]：微信小程序 canvas.getContext('webgl2') 会直接抛错（非返回 null），旧代码无 try/catch 导致异常冒泡、走不到 webgl1 降级。修复两层：`packages/renderer-webgl/src/WebGLRenderer.ts` 的 webgl2 分支加 try/catch 降级（对所有端有益）；`examples/miniprogram/src/showcase.ts` 显式 `preferWebGL2: false`。`scripts/verify-miniprogram.mjs` 新增回归（模拟 webgl2 抛错，断言调用序列 webgl2→webgl），29→31 例通过；全量 69 文件 568 用例通过。
- 2026-12-12 修复小程序 canvas 节点找不到（#gameCanvas）：根因是顶层 `canvasId` 没传给 platform —— `Engine` 构造里只调 `createPlatform(options.platformOptions)`，而 `canvasId` 是 `EngineOptions` 顶层字段。修复 `packages/engine/src/control/Engine.ts`：createPlatform 时把顶层 canvasId 并入参数。`scripts/verify-miniprogram.mjs` 新增端到端 mock（模拟小程序全局 env 跑 start()，断言 selectorQuery 查的是 #stageCanvas），28→29 例通过；全量 69 文件 568 用例通过。
- 2026-12-12 修复小程序 VMM 安装失败（非 DOM 环境）：`installXiaomoVmm()` 原把驱动挂到 `EventTarget.prototype`，而 `createEngine` 守卫也从那里读，小程序/小游戏无 `EventTarget` 导致初始化直接抛错「当前环境不存在 EventTarget 原型链」。改造 `packages/engine/src/control/xiaomoVmm.ts`：新增 `getDriverHost()`，有 EventTarget 走原型链（Web 行为不变），无则降级挂 `globalThis`；`isXiaomoVmmInstalled()`/`shutdownXiaomoVmm()` 对称使用同一目标。`scripts/verify-miniprogram.mjs` 新增无 EventTarget 下安装/守卫/卸载回归，25→28 例通过；全量 69 文件 568 用例通过。
- 2026-12-12 修复微信小程序 3D 场景加载失败（真凶：平台误判）：根因是 `detectPlatformKind()` 旧逻辑「wx.createCanvas 且无 document → minigame」，但基础库 2.16.1+ 的小程序同样有 `wx.createCanvas`（离屏 canvas），导致小程序被判成小游戏、渲染进离屏画布、页面 `<canvas type="webgl">` 一片空白。修复三处：① `packages/platform/src/factory/createPlatform.ts` 判定增加页面栈条件（有 `Page`/`App` 全局即 weapp，无则为 minigame）；② `examples/miniprogram/src/showcase.ts` 的 `createEngine` 显式 `platformOptions: { force: 'weapp' }` 双保险；③ `scripts/verify-miniprogram.mjs` 增加平台探测回归（模拟小程序/小游戏/浏览器三种全局环境）+ 产物断言，20→25 例通过。另装 `@types/three` 修复 bench-compare.ts 的 TS7016 遗留错误。typecheck / build / build:examples / 全量 69 文件 568 用例均通过。
- 2026-12-12 手机端「实时勾勒 → 3D 场景」网页 Sketch3D：新增 `examples/web/public/sketch.html`（移动优先 UI：引导层/模式切换/高度粗细滑块/颜色/撤销/清空/演示/复位/自动旋转，safe-area 适配）+ `examples/web/src/sketch3d.ts`（核心：相机 screenPointToRay 把屏幕笔画投到 y=0 地面平面 → 沿路径增量挤出几何，三模式 wall 墙带/ribbon 缎带/blocks 方块串；Geometry+markDirty 实时预览，松手固化 Mesh；单指勾勒/双指捏合缩放/右键或空白拖动旋转/Esc 取消；gridGeometry 双层网格地面）。build.mjs 新增 sketch 入口与 clean 项，产物 `examples/web/public/sketch.js`。访问 `/sketch.html?gpu=default`。专项 CDP 验证 `node scripts/verify-sketch3d.mjs` 9/9 通过（就绪/单指生成笔画/三模式/参数/撤销/清空/演示/HUD/截图），桌面 60FPS、手机竖屏 500×693 布局正常，截图 `output/sketch3d-hero.png`、`output/sketch3d-mobile.png`
- 2026-12-10 完整微信小游戏《余烬防线 EMBERLINE》：3D 攻防射击（第一/第三人称切换、hitscan 射击、4 类怪物 AI、4 关波次、RPG 成长、HUD/加载动画/设置）。目录 `examples/minigame-defense`，AppID wx293356803435385e 写入 project.config.json（AppSecret 仅服务端环境变量，上传用 miniprogram-ci + 代码上传私钥而非 AppSecret，见 server/）。架构关键：`src/sim/` 纯逻辑零依赖（可 node headless 压测），`src/render/SceneView` 用 nova3d 场景图+对象池，`src/input/Controls` 触摸/键鼠归一，`src/platform/HudCanvas` 第二 2D canvas HUD，`src/main.ts` 装配备忘动画/主循环；另有 `src/web-preview.ts` + `examples/web/public/emberline.html` 供浏览器试玩/压测。压测：逻辑层 8 局通关 + 极限 259 敌人 P99 0.046ms；浏览器冒烟 60FPS/零GL错误；并发 3/6 实例均 60FPS。报告 `examples/minigame-defense/STRESS_REPORT.md`；脚本 `npm run emberline:stress`、`node scripts/smoke-emberline.mjs`。全量 56 文件/496 用例通过。
- 2026-12-10 微信小游戏对接落地：新增 `PlatformKind='minigame'` 与 `MiniGamePlatform`（wx.createCanvas 同步建画布、全局 rAF、wx.onTouchStart 全局触摸、wx.request/FS IO、onShow/onHide 生命周期）；工厂 `detectPlatformKind` 以「wx.createCanvas 且无 document」优先判定小游戏，新增 `createMiniGamePlatform` 导出；engine 新增对接门面 `MiniGameBridge`（VMM 安装 + 平台 + 引擎生命周期 + 触摸/更新订阅 + 统计，支持 rendererFactory 注入）；新增示例 `examples/minigame`（game.js/game.json/project.config.json/src/main.ts/README，CJS 产物）+ build.mjs 小游戏构建 + `npm run minigame:verify` 冒烟脚本；测试 14 例（platform/minigame 10 + engine/minigameBridge 4），全量 56 文件/496 用例通过，typecheck 与 build:examples 通过
- 2026-12-03 完成项目初始化：深度分析代码库，整理 AGENTS.md，完成 22 个内置场景模板，完成算子系统评估报告，确认 26 文件 / 270 测试用例通过，完成配置模块、错误处理、日志系统、版本控制、桌面端场景管理、小默算子原生模块编译
- 2026-12-03 完成视频引擎 `@nova3d/video`：13 个工作台（脚本/演员/道具/场景/走位/镜头/灯光/特效/剪辑/导演/制片/渲染/成片导出）、纯 TS 软件光栅渲染、PNG 编码器、无损 AVI 封装、ffmpeg 计划导出、Web 视频工作台（examples/web/public/video.html）、CLI 端到端示例（npm run video:demo），视频包 28 用例全绿
- 2026-12-03 视频工作台加入 3D 舞台（examples/web/src/videoStage.ts）：与首页同款 WebGL 视口（createEngine + SceneSpec 投影 + 反射地面 + 程序化贴图 + OrbitControls），镜头跟随/演员走位/道具/灯光逐镜驱动，双视图切换（3D 舞台 ↔ 2D 成片预览），CDP 冒烟验证通过（scripts/verify-video-stage.mjs）
- 2026-12-03 首页 3D 视口原样搬入视频工作台：抽出共享件 `examples/web/src/viewportKit.ts`（createGridGeometry/hslToColor/shortGPUName 原样共享，首页已改为导入），视频舞台复用 createStageEnvironment（反射地面+双层透视网格）、createMeshPool（128 Mesh+接触阴影）、createQuadView（顶/前/左正交四视窗）、bindViewportControls（拖拽/滚轮/触摸/空格自动旋转）、GPU HUD；另含程序化核心+环境环待机画面、圆角方块判定、运镜 setCinematic；首页 `npm run verify -- http://localhost:5173/?gpu=default` 通过（全新 profile 需带 ?gpu= 参数跳过显卡首次配置弹窗）

---
- 2026-12-03 视频页物体选择（编辑器式点选，替代此前误做的模型导入）：videoStage 实现屏幕空间包围球拾取（Camera.viewProjectionMatrix 投影物体中心 + Geometry.boundingRadius，命中取深度最近），点击（非拖拽 ≤5px/≤450ms）选中并自发光高亮（保存/恢复 emissive 现场，重建场景时清空选中态）；VideoStage 接口加 getSelected/setSelected/isHighlighted；video.html「3D 模型选择」卡片改为「物体选择」（场景对象/演员/道具三段列表 + 取消选中），videoConsole renderPickList 双向联动（列表点选 ↔ 视口 stagepick 事件）。已删除 videoModelPanel.ts 与 verify-video-models.mjs。专项验证 node scripts/verify-video-pick.mjs（8 项断言全过，截图 output/video-pick.png）
- 2026-12-03 视频页 3D 模型选择（已撤销，见上条：需求是选择物体不是导入场景）：videoStage 新增 applyModel/clearModel（用户模型覆盖舞台，clearModel 后恢复项目场景；refresh/update 均尊重覆盖态）；新增 examples/web/src/videoModelPanel.ts（复用首页 1000 模板目录：搜索/分页/选中/双击载入）；video.html 左侧新增「3D 模型选择」卡片；videoConsole 物化模板（materializeTemplate）后投给 applyModel。专项验证 node scripts/verify-video-models.mjs（8 项断言全过，截图 output/video-model-panel.png）
- 2026-12-03 首页菜单栏加「视频」菜单（index.html，位于代码与显卡之间）：下拉面板含视频引擎说明 + 「打开视频工作台」（location.href 跳转）/「新标签页打开」两按钮，绑定在页面内联脚本的菜单 IIFE 内；CDP 验证菜单展开/按钮齐全/点击跳转 /video.html 通过（截图 output/video-menu.png）
- 2026-12-03 视频页可拖拽剪辑时间轴：重写 videoConsole drawTimeline 为绝对定位多轨时间轴——秒/帧刻度标尺（自动步长 ≤16 刻度）、红色播放头+F 帧号签可拖拽走帧（rAF 合帧联动 3D/2D 监视器）、片段条按 start/duration 定位可点击选中与拖动重排（插入语义：拖动中所有片段联动腾位预览，松手按新序 edit.move 落盘，永不重叠）、「播放头分割」按钮调 edit.split。专项验证 node scripts/verify-video-timeline.mjs（9 项断言全过，截图 output/video-timeline.png）
- 2026-12-03 视频页适配修复：引擎新增 `sizeMode: 'screen' | 'canvas'` 选项（默认 screen，首页行为不变）——canvas 模式渲染尺寸跟随画布元素布局并用 ResizeObserver 跟随（注意 PlatformCanvas 是包装对象，须用 `.native` 取底层元素再读 clientWidth/observe）；videoStage 传 `sizeMode:'canvas'`，video.html 的 HUD/四视窗 overlay 从整页 fixed 改为监视器容器内 absolute（`.monitor` 包裹）；bindViewportControls 新增 `wheelScope`（'window' 默认 / 'canvas' 内嵌不劫持页面滚动）；2D 视图隐藏 HUD 与四视窗并按原状态恢复；窄屏 ≤1180px 三栏改单列。专项验证 `node scripts/verify-video-adapt.mjs`（10 项断言全过）；此前 `sizeMode:'canvas'` 直接 observe 包装对象曾抛 `parameter 1 is not of type 'Element'` 导致舞台初始化失败，已修复
- 2026-12-03 任务「初始化项目记忆」：改动了 1 个文件
- 2026-12-12 完成 `@nova3d/mocode-flow`（统计粒子流动力学演算框架，独立推理引擎）：基于三篇上传论文（论文1 统计粒子流 + 论文2/3 mocode-vmodel）推导选定“接近—接触”场景——空间层实现论文2 三公理/七算子（S/ℛ/K_s/N/C_ε/Π/ℬ + 复合 + 均匀网格索引等价暴力）与 §5 应用流程；内部状态层逐字实现论文1 E/K/Q_int 方程、Q 阻尼更新、§9 六步闭环、§7 拓扑三算子（消除/追加/重聚合，阈值人工给定）；训练框架按论文1 §11 后续工作1（残差损失 + 中心差分投影梯度标定，早停/验证划分/确定性种子）；推理引擎 `FlowInferenceEngine` 支持参数包 JSON、门控 F≥gate 间歇移动、接触面估计（数量+法向）、快照回滚与确定性回放。新增 scripts/train-mocode-flow.mjs / infer-mocode-flow.mjs 与 npm scripts（mocode-flow:train/infer），推导文档 docs/mocode-flow-derivation.md（含实现选择与边界声明：不做自适应阈值等超论文内容）。验证：typecheck 全仓通过；包测试 11 文件 56 用例全绿；训练损失 0.4295→0.1738；推理 60 步两次运行逐字节一致，第 41 步建立接触
- 2026-12-12 mocode-flow 图像推理测试：新增 scripts/infer-mocode-flow-image.mjs——图片降采样 64×64 映射为论文1 粒子域（w=亮度、b=Sobel 边缘、T=亮度、V=边缘活动度），加载标定参数跑 §9 闭环 40 步；效果：E 场边缘响应约为平坦 2 倍且随 k 场反哺逐步点亮，拓扑三算子全触发（消除 6 暗部/追加 200 池耗尽/重聚合 79），Q 平滑升至 0.161 越过 gate 放行，两次闭环逐字节一致；产物 output/mocode-flow/image-test/（flow-image-report.html 含 10 热图+曲线，浏览器渲染已验证）
- 2026-12-12 远程 4060 neural3d CUDA 训练：经 cpolar 隧道（5.tcp.cpolar.top，端口随隧道重启变化，本次 11256）以 Posh-SSH/paramiko 连接 RTX 4060 Laptop 机器（USER-20260315FB，已装 CUDA 11.8 + VS2026，C:\Users\Administrator\neural3d_cuda 就绪），走既有 scripts/neural3d-cuda-bridge.py 流水线（build-neural3d → cuda-prepare → bridge 上传/编译/训练/回传）；首次 lr=0.006 从预训练权重续训发散（0.063→0.124），改 lr=0.001/150 轮后收敛 0.0488→0.0370（11.8s），权重回传 packages/neural3d/weights/text-cuda.json；本地对比评估（200 验证样本）：原权重已近饱和（类型命中 99.5%、颜色/尺度误差 0），训练后 99.0%，任务级无提升——损失下降≠指标提升，评估必须双轨
- 2026-12-12 按确认方案将稳定微调配置固化为 scripts/neural3d-cuda-prepare.mjs 默认值（dataset 1536 / epochs 150 / lr 0.001，原默认 lr=0.006 会发散）；新默认端到端复跑：epoch1 0.0488→150 0.0376 单调收敛，11.6s，回传权重验证类型命中 99.5%（与训练前持平）。注：CUDA 梯度原子加使各次训练轨迹近似但非逐位一致（0.0370 vs 0.0376 量级差）
- 2026-12-12 多部件加难训练（突破 easy 任务 99.5% 饱和）：dataset.ts 新增 generateHardTextDataset（1~3 部件拼接文本，零新词入表，槽位=文本出现顺序，CODE_DIM=60 原生支持）；prepare 增 --hard/--mix。关键发现：① textToSpec 的颜色/scale 被 keywordColor/keywordScale 规则覆写，评估模型必须走 TextTo3DModel.forward+decodeShapeCode 原始路径；② hard-only 训练致灾难遗忘（单部件 99.5→5%），mix（easy+hard 各半）完全修复；③ 4060 实测：部件数命中 28→100%，槽位类型 26.7→54%、集合一致 19.7→41%，但槽位类型在数据×2、轮数×2、低 lr 下均平台于 ~54%——小 MLP 的 token→slot 绑定容量上限，再提升需改架构（per-token 输出头/注意力），属内核级改动超出训练运行范畴。最优权重 packages/neural3d/weights/text-cuda-mix.json（2560 mix 样本/200 轮/lr 0.0015/25.4s）；实验对照 mix2/mix3
- 2026-12-12 绑定平台突破（探针→课程学习，不改内核）：新脚本 neural3d-cuda-init.mjs（生成任意 hidden/layers 随机初始化权重，确定性）/eval-neural3d-weights.mjs（原始输出路径评估：部件数/槽位类型/集合一致/单部件回归，严格类型相等），prepare 增 --hard3（纯3件）/--mix3（四等份 easy/1件/2件/3件）。探针链：①容量 512宽×6层（174万参数）从头训 mix——2件槽位 58→92%，3件仍 0/109（集合正确率）→非欠收敛（续训 loss 0.007 依旧）；②hard3 专项——3件槽位 95.1%→证明平 MLP 可学 3 件绑定；③mix3 重平衡直接训——3件仍 20.6%→多任务梯度干扰塌到错误局部解，调数据比例无效；④课程学习：hard3 专项 → mix3 数据低 lr(0.0004) 退火——槽位类型 54→94.2%，1件 hard 风格 81%；⑤mix3 补入 hard 裸1件（全库仅 160 种去重文本）再退火——最终 text-cuda-mp4.json：部件数 100%/槽位类型 96.0%/集合一致 92.3%（1件 100%、2件 100%、3件 92.4%）/单部件回归 98.5%，槽位正确跟随文本语序（蓝方块红球→box@左+sphere@右）。教训：评估脚本曾报 >100%（分部件数分母误用样本数）；本机 node 偶发 0xC0000409 静默崩溃（prepare/eval 均遇过，重跑即愈）；prepare 失败会静默复用过期 cuda_train_data.json（本轮 250 轮请求实际跑了 150 轮旧数据）——bridge 前务必核对 prepare 输出行与 epoch 总数，或显式传 --out 隔离
- 2026-12-12 slot-head 架构突破（per-token 槽位头，击穿 3 件绑定天花板）：f4 数据侧手段用尽后（mix3w 双倍正监督 3 件仍 93.6%、错误集中于 slot2 81.7% 且 16/21 为 cone），平展 MLP 的槽位2 绑定在多任务下确认为架构性硬上限。新类 SlotHeadTextModel（textModel.ts）：trunk=原 MLP 去 fc3（embed→flatten→fc1→fc2→fcx2→h），slot k 头输入 concat(embed[tok2k], embed[tok2k+1], h)→MLP(2E+H→H→ReLU→20)，3 头 concat 60 维与 decodeShapeCode 布局兼容；createTextModel 按 arch.config.slotHeads 分派（inference/engine 同步接入，旧权重路径不变）；easy 文本（修饰词+形状词末位）走 trunk h 路径，hard 文本每 mention 恰 2 token 与槽位严格对齐（≤MAX_TOKENS=12 已验证）。训练 scripts/neural3d-slot-train.mjs：TS autograd 全流程（无需 CUDA 内核），f4 trunk 热启动+heads 随机，mix3w 数据 1536（easy/h2/h3=1/4·1/4·1/2），冻结 trunk，heads lr=0.002，确定性早停，「3件+单件」并列择优落盘，约 22s/轮数分钟收敛。最终 text-slot.json：部件数/槽位类型/集合一致全 100%，1/2/3件全 100%，3件分槽位 slot0/1/2 全 100%（slot2 81.7→100），单部件回归 99.0%（f4 99.5%，差 1/200，冻结 trunk 下已达标线）；单测 slotHead.test.ts 8 例（架构前提/梯度流通/冻结 trunk/热启动/确定性）。教训：① TS autograd 训小模型完全够用，CUDA bridge 仅在追求吞吐时才需要；② 冻结热启动 trunk 会导致 h→类型 通路轻微退化（单件回归 -0.5pt），解冻低 lr 微调可作后续选项；③ head0 同时承担 easy h 路径与 hard token 路径，两类信号共享一头是单件回归小幅回落的根源

- 2026-12-24 随机多维算子自动运算脚本 `scripts/random-multidim-ops.ts`（`npm run ops:random`）：随机生成 1~4 维张量，从 `@nova3d/neural3d` 21 个内置张量算子（add/sub/mul/div/neg/relu/sigmoid/tanh/exp/log/softmax/reshape/flatten/transpose2d/matmul/sum/mean/embedding/concat/conv2d/maxpool2d，二元算子标量+同形张量两种变体共 25 执行入口）随机组合自动适配形状连续运算；每步校验 shape/数据一致 + 数值有限（NaN/Inf 自动回滚），可选随机上游梯度反向传播校验（embedding 断链记 n/a），汇总成功率/直方图/耗时写 `output/random-multidim-ops/report.json`。实测默认 30 轮×4 算子 120 次运算全通过、梯度 ✓27/n/a3/✗0、总耗时 25ms
- 2026-12-24 无人守候矩阵联合训练（`npm run train:matrix`，tsx 跑 TS 脚本，底座用 `@nova3d/neural3d` 自研 autograd + `@nova3d/accel` ResourcePlanner 资源分配）：`scripts/matrix-tasks.ts` 定义三任务域与联合模型（共享 trunk + 色域/运动/并发三输出头）：色域= sRGB→XYZ/YCbCr/线性RGB（Color 类，容差 0.03）；运动= 2D 刚体 R(θ)v+p（容差 0.05）；并发= 分块矩阵乘成本模型 argmin 最优 worker 数（1..16，±1 容差），trunk 输入 18 维分任务切片。`scripts/matrix-train-candidate.ts` 候选 worker（Adam+wd 1e-4+余弦退火→0.1lr+早停+双轨评估），`scripts/matrix-unattended-train.ts` supervisor（ResourcePlanner 按 CPU/内存定并行进程与 batch、首轮 宽度×lr 网格 6 候选并行锦标赛、后续轮冠军变异+热启动、checkpoint state.json 续训 --resume、达标即停、全新测试集独立复评）。设计教训：① HSL 色相 0/1 环绕不连续、slerp 在 dot=0 翻符号跳变→不可回归，改连续映射；② 3D 四元数刚体(10→3)太难以小 MLP 学（MAE 0.07），改 2D(5→2)；③ Adam 步长≈lr，lr 0.002 太慢，0.004+余弦退火 w96 即可；④ conc 成本系数调优后 worker 分布均衡。实测首轮冠军 r1-03(w96x2,lr0.004) val color 94.5/motion 92.8/conc 98.3 composite 95.17%，独立测试集 93.8/95.0/98.8 composite 95.83%，target-reached 一轮达标，耗时约 6 分钟（6 进程并行）；权重 `packages/neural3d/weights/matrix-unattended.json`，报告 `output/matrix-unattended/report.json`

## 项目总结

**项目名称**：Nova3D - 跨端 TypeScript 3D 游戏引擎

**项目规模**：
- 26 个 TypeScript 测试文件 / 270 个测试用例
- 10 个核心包（core、engine、platform、renderer-webgl、accel、xiaomo、game-ai、game-content、testing）
- 22 个内置场景模板
- 21 个内置张量算子

**已完成状态**：
- ✅ 核心架构完整（core + engine + platform + renderer）
- ✅ 场景模板系统（22 个高质量模板）
- ✅ 算子系统（21 个内置算子）
- ✅ 跨端支持（Web + 小程序 + 微信小游戏 + 桌面）
- ✅ 桌面端场景管理功能
- ✅ 小默算子原生模块已编译

**待完成事项**：
- 可选：扩展更多场景模板
- 可选：进一步优化移动端性能

---

## 关键文件位置

- 主入口：`examples/web/src/main.ts`
- 桌面主入口：`desktop/build/main.cjs`
- 构建脚本：`scripts/build.mjs`、`scripts/dev.mjs`
- 配置文件：`package.json`、`tsconfig.json`
- 文档：`docs/CODE_ARCHITECTURE.md`、`docs/算子系统评估报告.md`
- 测试：`packages/*/__tests__/`
- 原生模块：`native/xiaomo-addon/`
