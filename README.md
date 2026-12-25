# Nova3D

跨端 TypeScript 3D 游戏引擎底层架构。**一套代码，跑 Web / 移动端浏览器 / 微信小程序 / 微信小游戏。**

---

## 为什么这样分层

3D 引擎最难的不是写 shader，而是**跨端**。浏览器有 `window`、`fetch`、`HTMLCanvasElement`；微信小程序没有 `document`，canvas 要异步查询节点，触摸坐标语义不同，资源走 `wx.request`。如果把这些差异散落在引擎各处用 `if (typeof wx !== 'undefined')` 处理，代码会在三个月内变得无法维护。

Nova3D 的做法是把差异收敛到**两个接缝**上：

```
┌──────────────────────────────────────────────────────┐
│  engine        装配层：生命周期 / 世界 / 渲染收集      │
├──────────────────────────────────────────────────────┤
│  core          契约层：数学 / 场景图 / 渲染接口（零依赖）│
├────────────────────────┬─────────────────────────────┤
│  platform（可替换）     │  renderer-webgl（可替换）    │
│  Web / 小程序 / Headless│  WebGL2 → WebGL1 自动降级    │
└────────────────────────┴─────────────────────────────┘
```

- **core 不认识 GL，也不认识 `wx`**。它只定义「要画什么」（几何体、材质、相机、灯光）和「平台该提供什么」（`IPlatform`）。
- **platform 和 renderer 是插件**。想接支付宝小程序？加一个 `AlipayPlatform` 即可，引擎主线和 core 一行都不用改。
- **engine 只做装配**。它把平台、渲染器、场景连起来，不含任何平台判断。

上图是**引擎核心**的四层；在此之上还有两个可选包，不参与跨平台接缝：**accel**（KAU 传播缓存、模型调用缓存、参数寻优、资源规划）和 **xiaomo**（LLM 场景生成业务：模板、张量算子、Qwen/ComfyUI 客户端）。它们只依赖 core/engine 的公开契约，可独立使用。完整的代码分层地图见 `docs/CODE_ARCHITECTURE.md`。

---

## 目录结构

```
nova3d/
├── packages/
│   ├── core/                       # 契约层（零运行时依赖）：数学 / 场景图 / 渲染接口
│   │   └── src/
│   │       ├── math/               # Vec2/3、Quat、Mat4、Euler、Color、Rect、AABB、Ray
│   │       ├── scene/              # Node、Transform、Mesh、CameraNode、LightNode
│   │       ├── render/             # Geometry、Material、Camera、Light、IRenderer、GeometryFactory
│   │       ├── platform/IPlatform.ts  # 平台契约
│   │       ├── contracts/          # GeometryCache 跨包契约
│   │       ├── assets/             # AssetManager（引用计数 + 缓存去重）
│   │       ├── algorithms/         # 确定性哈希、稀疏网格、分片调度、相似度推荐
│   │       └── utils/              # EventBus、Clock、Subscription（统一订阅契约）
│   │
│   ├── platform/                   # 平台适配实现（可替换）
│   │   └── src/
│   │       ├── implementations/    # Web / Weapp / MiniGame / Null / Base
│   │       └── factory/            # createPlatform / detectPlatformKind / createMiniGamePlatform
│   │
│   ├── renderer-webgl/             # WebGL 后端（可替换）
│   │   └── src/
│   │       ├── WebGLRenderer.ts    # 上下文、状态机、绘制提交
│   │       ├── shaders/            # ShaderLib（GLSL ES 1.00）
│   │       └── gl/                 # GLContext、ShaderProgram、GPUGeometry、Texture、RenderTarget
│   │
│   ├── engine/                     # 装配层（门面）
│   │   └── src/
│   │       ├── control/            # Engine（生命周期 / 帧循环）、World、OrbitControls
│   │       ├── bridge/             # MiniGameBridge（微信小游戏宿主对接门面）
│   │       ├── pipeline/           # RenderCollector（剔除 + 深度排序 + 对象池）
│   │       ├── workflow/           # SceneBuilder / SceneSpec / adapters（场景生成与转换）
│   │       └── mesh/               # editMesh（网格编辑算子）
│   │
│   ├── accel/                      # 加速层：KAU 缓存、TieredCache、Sweep、资源规划
│   │   └── src/
│   │       ├── operators/          # KAU / Sweep / ResourcePlanner / Compressor
│   │       ├── cache/              # TieredCache
│   │       └── clients/            # ModelClient
│   │
│   ├── xiaomo/                     # AI 场景业务层：LLM 客户端 / 模板 / 张量算子
│   │   └── src/
│   │       ├── business/           # sceneGeneration / keywordOptimizer / sceneTemplates / templateRegistry
│   │       ├── operators/          # tensorScript / operatorRegistry / types(TensorOp)
│   │       ├── clients/            # XiaomoClient / qwenScene / conceptImage
│   │       └── data/               # sceneSchema（场景 JSON 协议与校验）
│   │
│   └── testing/                    # 测试工具（Node 专用）
│       └── src/
│           ├── driver/             # CDPClient / Browser（Chrome 驱动）
│           ├── analysis/           # Pixels（PNG 解码 + 像素统计）
│           └── validation/         # validateRender（端到端渲染验证器）
│
├── examples/
│   ├── web/                        # 浏览器示例（Vite-less，esbuild + 原生 HTTP）
│   ├── miniprogram/                # 微信小程序示例（可直接导入开发者工具）
│   ├── minigame/                   # 微信小游戏示例（game.js + MiniGameBridge，compileType=game）
│   └── xiaomo/                     # 小默算子 / 远程大模型场景生成示例
│
├── docs/
│   └── CODE_ARCHITECTURE.md        # 五维代码地图（业务/算子/控制/工厂/订阅）+ 重构执行记录
│
└── scripts/
    ├── build.mjs                   # 打包（产物见 CODE_ARCHITECTURE.md 第 13 节）
    ├── dev.mjs                     # 开发服务器（watch + 热刷新）
    ├── verify-render.mjs           # 无头浏览器渲染验证
    └── scene-server.mjs            # 本地场景生成服务
```

---

## 快速开始

```bash
npm install

# 类型检查（含构建声明文件）
npm run typecheck

# 跑单元测试
npm test

# 无浏览器跑一个内置模板场景（端到端冒烟）
npm run scene:smoke -- 雪人
npm run scene:smoke -- 街景 --validate          # 走 template 宽边界
npm run scene:smoke -- 街景 --validate --preset=llm  # 复现 diorama 上限钳制

# 启动 Web 示例（打开 http://localhost:5173）
npm run dev

# 仅打包
npm run build

# 重新训练游戏策略权重（可选，产物为 game-policy.json）
npm run game:train

# 无头浏览器冒烟（需先 npm run dev）
npm run game:smoke

# 复杂 3D 场景压力测试（默认关卡 echo-spire，报告写入 output/game-stress-*.json）
npm run game:stress

# 把 xiaomo 解释器编译为 Node 原生模块（需 MinGW-W64 g++ + node-gyp 头文件）
npm run xiaomo:native:build
# 与 xiaomo-core.exe 逐字节差分测试（21 个算子 + 语言基础）
npm run xiaomo:native:diff
```

`xiaomo.node` 位于 `native/xiaomo-addon/bin/`，通过 `@nova3d/xiaomo/native` 的 `NativeXiaomoClient` 调用（Node-only，不进入浏览器包）。它保持 `run/parse/tokens(source)` 接口与 C 版 `xiaomo-core.exe` 输出逐字节一致。

addon 以 `-static` 全静态链接 MinGW 运行库，产物不依赖 `libgcc_s_seh-1.dll` / `libstdc++-6.dll` / `libwinpthread-1.dll`，拷到任意目录、任意电脑都能被 Node 直接加载，无需把 MinGW 的 bin 加入 PATH。若换机器/换 Node 版本后 `npm run dev` 报 `ERR_DLOPEN_FAILED`，在项目根目录重跑 `npm run xiaomo:native:build` 即可。所有路径均按脚本/模块位置相对解析，不含硬编码盘符。

运行时分工：

- `npm run dev`（Web 场景服务）默认用 `NativeXiaomoClient` 执行算子，不再 spawn `xiaomo-core.exe`；
- `infer`（本地 xiaomo 模型推理）未编译进 addon，仅当设置 `XIAOMO_MODEL` 时才回退 `XiaomoClient` + exe 的 `infer`；
- `XiaomoClient`（spawn C exe）实现保留不变，供桌面端及需要 infer 的路径使用；桌面端 Electron 因 ABI 与 Node 22 不同，暂仍走 exe。

### 算子驱动的 3D 探索游戏

打开 `http://localhost:5173/game.html`。代码分三层，互不混放：

- `packages/game-engine`：固定步长驱动、实体组件、系统调度、网格碰撞、输入与事件，零依赖。
- `packages/game-ai`：matmul/add/tanh/softmax 算子前向、解析梯度、确定性训练与早停。
- `packages/game-content`：角色、关卡、场景规格、观察向量、BFS 教师策略与胜负规则。

`examples/web/src/game/main.ts` 只做装配。按键：`WASD` 手动移动、`M` 切换 AI/手动、`N` 下一关、`R` 重开、`1/2` 切换角色。权重由 `npm run game:train` 离线生成，运行时只做算子前向推理。

**复杂场景测试**：第四关「回环尖塔」是 21×21 确定性迷宫（环路 + 6 处能量 + 5 盏灯 + 271 个网格）。用 `?level=echo-spire` 直达，`?timeScale=6` 只加速模拟步进、不改变渲染帧率：

```
http://localhost:5173/game.html?level=echo-spire&timeScale=6
```

策略观察向量为 16 维（基础 11 维 + 4 维 BFS 距离梯度 + 1 维路径距离），距离梯度让算子网络能学习迷宫绕路，而不是被曼哈顿方向误导。

### 小程序

1. 先构建引擎产物：`npm run build:examples`
2. 微信开发者工具 → 导入项目 → 选择 `examples/miniprogram` 目录
3. 编译预览（`project.config.json` 里用的是 `touristappid`，换成自己的 AppID 即可真机调试）

### 微信小游戏

小程序页面与小游戏是两种运行环境（前者有 WXML/DOM、canvas 走 `createSelectorQuery` 异步查询；后者只有 `game.js`、canvas 由 `wx.createCanvas()` 同步创建、全局 rAF 与全局触摸）。引擎用小游戏专用平台实现 + 对接门面收敛差异，主线无需改动。

1. 构建产物：`npm run build:examples`（生成 `examples/minigame/engine/index.js`，CJS 格式）
2. 微信开发者工具 → 导入项目 → 选择 `examples/minigame` 目录（`compileType: "game"`）
3. 编译预览即可看到旋转立方体 + 环绕光球

宿主 `game.js` 只需几行：

```js
const nova = require('./engine/index.js');
await nova.start({ wxApi: wx });   // 初始化并启动
nova.resize();                      // 屏幕旋转时调用
nova.getStats();                    // { fps, drawCalls, triangles, backend, glVersion }
```

也可用 `pause()` / `resume()` / `stop()` / `destroy()` 控制生命周期。编程式接入可直接用 `createMiniGameBridge()`（`@nova3d/engine` 导出），它封装 VMM 安装、平台创建、引擎生命周期与触摸订阅。冒烟验证：`npm run minigame:verify`。

---

## 最小可运行示例

```ts
import { createEngine, GeometryFactory, Material, Mesh, Color, Vec3 } from '@nova3d/engine';

const engine = createEngine({ canvasId: 'gameCanvas' });
await engine.init();                          // 小程序这里是异步的

const cameraNode = engine.createDefaultScene({
  position: new Vec3(3, 3, 5),
  target: new Vec3(0, 0, 0)
});

const cube = new Mesh(
  GeometryFactory.box({ width: 1, height: 1, depth: 1 }),
  new Material({ baseColor: Color.fromString('#4a9eff'), metallic: 0.2, roughness: 0.5 })
);
engine.addMesh(cube);

engine.onUpdate((dt) => {
  cube.transform.rotation.setFromAxisAngle(new Vec3(0, 1, 0), dt);
  cube.transform.markDirty();                 // 直接改四元数后需置脏
});

engine.start();
```

---

## 关键设计决策

### 1. 变换用四元数，欧拉角只是视图

`Transform.rotation` 内部永远是 `Quat`。欧拉角通过 `setEuler()` / `getEuler()` 读写，避免「两种表示同时存在、互相覆盖」的经典 bug。

位置和缩放用 `ObservableVec3`（Proxy 拦截写入）。原因是 `transform.position.set(x, y, z)` 太常见，如果只监听整体赋值，就地修改会**静默不生效**——我们的测试就抓到了这个 bug。

### 2. 世界矩阵惰性重算

每个节点带脏标记，只有变更时才重算 `worldMatrix`。静止场景每帧的矩阵开销接近零。这是移动端保持 60 FPS 的必要条件。

### 3. 渲染列表与场景图分离

场景图是逻辑结构（树、父子、变换），渲染列表是扁平绘制指令。中间夹一层 `RenderCollector` 做剔除和排序，渲染器就不必理解树结构，也方便未来加遮挡剔除或 GPU 驱动的合批。

### 4. PBR-lite 而非完整 PBR

着色器用「Lambert 漫反射 + Blinn-Phong 高光 + 半球环境光 + ACES 近似色调映射」，不是 Cook-Torrance。这是刻意的取舍：GGX 每像素开销约为它的 3~5 倍，而中低端手机屏幕上视觉差异几乎不可分辨。

### 5. GLSL ES 1.00 而非 3.00

WebGL1 和 WebGL2 都能直接编译 1.00；WebGL2 向下兼容。小程序各家 canvas 的 WebGL 实现版本参差，1.00 覆盖最广。变体通过 `#define` 注入，不维护多份源码。

### 6. Attribute location 显式绑定

在链接前调用 `bindAttribLocation` 固定 `aPosition=0 / aNormal=1 / aUv=2`。不这么做的话，某些驱动会把 `aNormal` 分到 0 号槽，VAO 里写的指针就全错位了。

---

## 已修复的两个真实坑（供参考）

这两个 bug 都是「有 drawCall 但画面空白」，非常典型：

### 坑一：VAO 索引缓冲被污染

`_upload()` 在上传新几何体时，如果**上一个物体的 VAO 仍处于绑定状态**，`bindBuffer(ELEMENT_ARRAY_BUFFER, ...)` 会改写那个 VAO 的索引状态。结果前一个物体的 `drawElements` 报 `INVALID_OPERATION (1282)`，完全不绘制。

修复：上传前先 `bindVertexArray(null)`。这个 bug 只在「多物体 + 首次上传」时出现，极难从表象定位。

### 坑二：`transform.position.set()` 不触发脏标记

早期版本只监听 `transform.position = new Vec3(...)`，直接 `.set()` 修改时脏标记不动，物体位置改了但画面不动。

修复：位置/缩放换成 Proxy 包装的 `ObservableVec3`。

---

## 端到端验证

验证能力已沉淀为正式包 `@nova3d/testing`（Node 22+）。它会真实启动 Chrome、加载页面、捕获 shader 编译错误与 GL 错误、截图并做像素统计。核心实现来自 `webbridge-browser` 的 CDP 思路，已按 TypeScript 严格类型重写：

```bash
npm run dev       # 终端 A：启动示例
npm run verify    # 终端 B：端到端渲染验证
```

在代码中直接使用：

```ts
import { validateRender, printValidationReport } from '@nova3d/testing';

const result = await validateRender({
  url: 'http://localhost:5173/',
  screenshotPath: './output/frame.png',
  minNonBackgroundRatio: 0.01,
  browser: { port: 9222 }
});

printValidationReport(result);
if (!result.passed) process.exit(1);
```

`CDPClient` / `Browser` / `decodePNG` / `analyzePixels` 都可单独引入复用。

输出示例：

```
"fps": 59.94, "drawCalls": 9, "triangles": 6926, "gpuObjects": 5
"caps": { "glVersion": 2, "instancing": true, "vertexArrayObjects": true }
非背景像素占比: 9.63%   中心区亮度: 46.4   glError: 0
✓ 渲染验证通过：无运行时错误，画面有内容
```

---

## 性能约束（移动端 / 小程序）

| 项目 | 策略 |
|---|---|
| 像素比 | 上限 2（`maxPixelRatio`），避免 3x 屏按原生分辨率渲染 |
| 灯光 | 硬上限 4 盏动态光（shader 数组定长），超出忽略 |
| 帧时间 | `Clock` 对 dt 做 100ms 上限钳制，防切后台回来物理穿透 |
| 上下文丢失 | 监听 `webglcontextlost/restored`，恢复后清空 GPU 缓存自动重建 |
| 对象分配 | 渲染列表、矩阵缓冲、灯光数组全部复用，避免每帧 GC |
| 剔除 | 包围球 vs 6 平面（Gribb-Hartmann 提取） |

---

## 后续扩展点

架构已经预留但对当前阶段非必需的方向：

- **阴影**：2 级级联 shadow map 已实现，可用 `renderer.setShadows({ enabled, strength, softness, resolution })` 配置；要做的是更高级联数与更软的 PCSS 滤波
- **后处理**：`IRenderer.setScissor` + 已建好的渲染目标抽象，可挂 Bloom/色调映射链
- **骨骼动画**：`Geometry` 的 `AttributeName` 已含 `joints` / `weights`
- **实例化**：`Mesh.instanceCount > 1` 时后端自动走 `drawElementsInstanced`
- **资源热重载**：`Geometry.version` 驱动 GPUBuffer 惰性重建（`markDirty()` 后下次绘制自动重传）；材质则每帧全量上传 uniform、按 defines 重选 shader 变体，修改即时生效（`Material.version` 仅作上层变更追踪）
- **WebGPU 后端**：实现 `IRenderer` 接口即可替换，引擎主线无需改动

---

## 算法工具箱（`@nova3d/core` 的 `algorithms/`）

从 Knowledge 仓库（gzwebsj1/Knowledge）提炼并重写的可复用算法，均为零依赖、严格泛型、跨端安全（无 BigInt / 无定时器 / 无 Node API）：

| 模块 | 用途 | 来源算法的改造 |
|---|---|---|
| `DeterministicHash` | `stableFeature` 资源指纹、`driftCode` 可追踪漂移、`hashCoords` 空间哈希 | 原 BigInt 31 进制哈希改为 FNV-1a 32 位 + Murmur3 末混，并引入键排序规范化保证同内容同指纹 |
| `SparseGrid<T>` | 大世界分块稀疏索引、按分值/标签范围查询、压缩同步 | 修复原实现「同分值互相覆盖」「空网格 bounds=1×1」等 bug |
| `ShardBalancer<T>` | 实体分片、AOI 分区、负载再平衡、按 opcode 路由 | 从 Knowledge 的 angent 引擎提炼通用骨架，去掉 console.log 与空壳类型，修复负载值过期导致再平衡不触发的问题 |
| `Similarity` | 预制体/材质关联推荐、资源检索排序、标签统计 | 原 Jaccard 只按空格分词对中文失效，改为 CJK 逐字符 + 拉丁词元双粒度 |

这些模块目前作为工具箱提供，尚未接入渲染主线——大世界分块与网络同步形态确定后再决定如何落地。

---

## AI 场景生成接入（`@nova3d/engine` 的 SceneSpec / SceneBuilder）

面向 `Qwen3.5-4B-3D-Coder` 这类场景生成模型，提供一条**不执行模型代码**的接入路径：

```
用户提示词 → LLM 生成 SceneSpec JSON → validateSceneSpec → buildScene → Nova3D 场景图 → 渲染
```

为什么不让模型直接输出框架代码再转译：外部框架与 Nova3D 是两套 API/生命周期，代码转译器脆弱且带执行风险；纯数据 JSON 更稳定，也天然适合小程序（无 `eval`）。

**核心 API**（`@nova3d/engine`）：

```ts
import { validateSceneSpec, buildScene, type SceneSpec } from '@nova3d/engine';

const spec = JSON.parse(llmOutput) as SceneSpec;
const check = validateSceneSpec(spec);     // 先校验，拿到 errors/warnings
if (!check.ok) console.warn(check.errors);  // 仍可继续：buildScene 会跳过坏节点
const report = buildScene(engine.world, spec);
// report: { meshes, lights, camera, skipped, warnings }
```

模型只需输出这种纯 JSON（11 类几何体 box/sphere/plane/cylinder/cone/torus/icosphere/capsule/pyramid/wedge/ribbon + PBR-lite 材质 + 灯光/相机/节点层级），字段都可省略并有默认值。**非法颜色、未知几何体、坏 JSON 都不会崩**，坏节点跳过、其余照常出画面。

若输入来自小默 `GeneratedScene`（另一套 schema，10 类几何体、角度用度数），可用 `@nova3d/engine` 的 `convertGeneratedScene()` 无损转成 `SceneSpec`，或 `projectSceneToMeshPool()` 直接产出应用层对象池所需的视图数据——两者都不让 engine 反向依赖 `@nova3d/xiaomo`。

配套示例：`examples/web/public/ai-scene.html`（访问 `/ai-scene.html`），场景截图见 `output/nova3d-ai-scene.png`。要让模型稳定产出该格式，建议用 few-shot 给 1~2 个完整 SceneSpec 示例作为输出模板。

### 接入远程大模型

生成式 3D 示例支持在页面右上角切换“本地 Qwen”“远程大模型”和“3D LoRA 概念图”。远程模式使用 OpenAI 兼容的 `/chat/completions` 接口，支持服务端环境变量和页面内配置。

Windows PowerShell 配置示例：

```powershell
$env:NOVA_REMOTE_LLM_URL = "服务商提供的 Base URL，通常以 /v1 结尾"
$env:NOVA_REMOTE_LLM_MODEL = "服务商提供的模型 ID"
$env:NOVA_REMOTE_LLM_API_KEY = "你的 API Key"
$env:NOVA_REMOTE_LLM_TIMEOUT_MS = "240000"
npm run dev
```

也兼容 `OPENAI_BASE_URL`、`OPENAI_MODEL` 和 `OPENAI_API_KEY`。页面右上角选择“远程大模型”后，可直接展开“远程模型配置”填写 Base URL、模型 ID、API Key 和超时时间；页面配置优先于环境变量，全部留空时使用环境变量。API Key 只保留在当前页面内存，不写入 localStorage。未配置远程模型时选择远程模式会返回明确的 503 错误；远程请求失败时，若关键词命中模板则回退模板，否则回退小默算子网络。本地模式仍保持模板优先。

生成页面还提供底部透视网格、环境光、主光强度、主光角度、点光强度和接触阴影强度调节。当前接触阴影为轻量近似效果，不是阴影贴图。

底部「自研推理引擎 · Neural3D」面板同样支持双模式：左侧下拉框可在「本地自研」（加载 self-trained 权重、纯浏览器推理）与「远程大模型」间切换。远程模式复用上面同一组 Base URL / 模型 ID / API Key 配置（页面「模型」菜单或 `NOVA_REMOTE_LLM_*` 环境变量），通过本地场景服务的 `POST /api/neural/spec` 代理调用 OpenAI 兼容接口，由远程模型输出 1–3 个 `ShapeSpec` 图元，再走本地 `specToGLB` 写入当前页面模型。API Key 不落 localStorage；远程失败会自动回退本地权重并在状态栏标注「本地回退」。可用 `npm run neural3d:verify:remote` 做端到端验证（含 mock 大模型服务）。

#### 远端 4060 显卡推理（自研 CUDA kernel）

文生3D 也可在远端 RTX 4060 上跑纯 CUDA forward（embedding / linear / relu 全手写 kernel，不链接 cuBLAS/cuDNN/PyTorch）：

```bash
NEURAL3D_PROMPT='红色的大球' REMOTE_SSH_PASS='你的 SSH 密码' npm run neural3d:infer:cuda
```

流程：`neural3d-cuda-prepare-infer.mjs` 把 v2 权重与提示词 token 打成 `infer.bin` → `neural3d-cuda-infer.py` 通过 SSH/SFTP 上传、远端 nvcc 编译并执行 → 取回 60 维形状码 → `neural3d-cuda-decode-infer.mjs` 解码并与本地 CPU 推理对比，输出 `output/neural3d/cuda_infer.glb`。连接参数可用 `REMOTE_SSH_HOST/PORT/USER/PASS`、`REMOTE_CUDA_DIR`、`REMOTE_VCVARS` 覆盖；提示词用 `NEURAL3D_PROMPT` 指定，权重路径可用 `NEURAL3D_TEXT_WEIGHTS` 覆盖。注意：xiaomo-vmm 的 RV64 guest 内没有 GPU 设备节点，显卡计算发生在远端宿主 4060，guest 只能通过 SSH/网络调用结果。

#### 在远端 4060 宿主部署通用大模型（方案 C）

xiaomo-vmm 的 guest 是 riscv64、无 GPU 设备、外网不通，原生安装通用 LLM 只能跑 1–3 tok/s 的量化小模型，没有实用价值。推荐做法是**模型留在宿主 4060，guest / 本机做瘦客户端**：

- 宿主用 llama.cpp 的 **Vulkan 版**（`llama-b*-bin-win-vulkan-x64.zip`，约 37MB，4060 原生支持，性能接近 CUDA），模型从 ModelScope 下载（Qwen2.5-7B-Instruct Q4_K_M，两片共约 4.5GB）。
- `llama-server` 以 `-ngl 99 --host 0.0.0.0 --port 11434` 启动，暴露 OpenAI 兼容 `/v1/chat/completions`。
- guest 经 slirp 网关 `10.0.2.2:11434` 直接调用（`ping` 不通是 slirp 丢弃 ICMP，TCP 正常）；本机经 `npm run llm:forward` 的 SSH 端口转发访问 `127.0.0.1:11434`。
- nova3d 面板「远程大模型」模式填 Base URL `http://127.0.0.1:11434/v1`、模型 ID `qwen2.5-7b`，即可让 4060 输出 ShapeSpec 并写入页面模型；0.5B 小模型对结构化 ShapeSpec 输出不可靠，仅适合通用对话验证。

宿主侧部署脚本：`REMOTE_SSH_PASS='...' python scripts/llm-host-setup.py --model 7b`（`--status` 查看服务/GPU 状态）。转发脚本：`REMOTE_SSH_PASS='...' npm run llm:forward`。两者都不把密码写进文件，连接参数可用 `REMOTE_SSH_HOST/PORT/USER` 覆盖，端口用 `LLM_HOST_PORT` / `FORWARD_LOCAL_PORT` / `FORWARD_REMOTE_PORT` 覆盖。

全链路验证（需宿主服务与本机转发均已启动）：`npm run neural3d:verify:4060`，实测 7B 经面板输出蓝色 torus、2304 面写入页面模型，截图 `output/neural-web-4060.png`。guest 内可直接用 `curl -X POST http://10.0.2.2:11434/v1/chat/completions ...` 调用同一份 4060 算力，无需在 VM 内安装任何模型。

**生成结果的取景与画质**：程序化图元本身是 ±1 的合理尺寸，加载时**跳过** `loadGltf` 的按高度归一化（该归一化是给竖立人形用的，会把躺平的 torus 从 0.56 高放大约 6.8 倍导致相机贴脸）。生成后按模型**世界包围盒**立即 `setViewFrame()` 框到 3/4 斜俯视角，并收起坐标球。顶点色在 GLB 编码时做 sRGB→linear 转换（符合 glTF 规范），材质用 roughness 0.85 避免高光洗白颜色。图元细分已提高（sphere 32×20、torus 48×24、icosphere subdiv 2），单件约 2304 面。附带修复了渲染器 `RenderCollector` 的一个通用 bug：`visible=false` 之前不向子节点继承，导致坐标球 root 隐藏后轴环仍绘制；现与 `enabled` 一样跳过整棵子树，并有回归测试 `packages/engine/__tests__/RenderCollector.test.ts`。

### 接入 Qwen-Image-2.1 3D LoRA 概念图

`E:\model\Qwen-Image-2.1-3D-lora_c2-st1000.safetensors` 是 **Qwen-Image-2.1 文生图 LoRA**，触发词为 `3D`，输出 3D 风格概念图，不直接输出 GLB 或三角网格。Nova3D 将其接入为“概念图生成 + 场景构造”链路：

```
关键词 → ComfyUI / Qwen-Image-2.1 + 3D LoRA → 概念图
      → 本地 Qwen 或语义模板 → GeneratedScene → 张量算子网络 → WebGL 3D 场景
```

使用前需在 ComfyUI 中准备官方 Qwen-Image-2.1 基础模型：

- `models/diffusion_models/qwen_image_2.1_int8_convrot.safetensors`
- `models/text_encoders/qwen3vl_8b_int8_convrot.safetensors`
- `models/vae/qwen_image_2.1_vae_bf16.safetensors`
- `models/loras/Qwen-Image-2.1-3D-lora_c2-st1000.safetensors`

开发服务器默认连接 `http://127.0.0.1:8188`，可通过环境变量覆盖：

```powershell
$env:NOVA_COMFYUI_URL = "http://127.0.0.1:8188"
$env:NOVA_QWEN_IMAGE_MODEL = "qwen_image_2.1_int8_convrot.safetensors"
$env:NOVA_QWEN_IMAGE_CLIP = "qwen3vl_8b_int8_convrot.safetensors"
$env:NOVA_QWEN_IMAGE_VAE = "qwen_image_2.1_vae_bf16.safetensors"
$env:NOVA_QWEN_IMAGE_3D_LORA = "Qwen-Image-2.1-3D-lora_c2-st1000.safetensors"
$env:NOVA_QWEN_IMAGE_LORA_STRENGTH = "0.9"
$env:NOVA_QWEN_IMAGE_STEPS = "25"
npm run dev
```

页面选择“3D LoRA 概念图”后，可展开“3D LoRA 概念图配置”修改 ComfyUI 地址、LoRA 文件名、强度和采样步数。生成成功后面板会显示概念图，同时继续构造可旋转、缩放的 Nova3D 场景；ComfyUI 不可用时会记录原因并回退到场景构造，不会阻塞整个页面。

### Windows 桌面 EXE

不想每次启动开发服务器和打开浏览器时，可以直接打包为单文件便携版 EXE：

```bash
npm install
npm run dist:win
```

产物位于 `release/Nova3D-0.1.0-portable.exe`。双击即可运行，应用会自行启动本地场景服务并打开 3D 窗口，无需安装 Node.js 或 Chrome。Xiaomo 算子程序已随包携带；桌面版会检测 `http://127.0.0.1:8080/v1`，本地 Qwen 未运行时自动启动已安装的 `llama-server.exe`，默认加载 `E:\model\Qwen3.5-4B-Q4_K_M.gguf`，并只关闭由本应用启动的进程。远程大模型和 ComfyUI 仍按各自运行方式准备。

可通过环境变量调整本地运行时：`NOVA_QWEN_URL`、`NOVA_QWEN_MODEL_PATH`、`NOVA_LLAMA_SERVER`、`NOVA_QWEN_GPU_LAYERS`、`NOVA_GPU_FIT_TARGET_MIB` 和 `NOVA_QWEN_CTX_SIZE`；视觉模型另有 `NOVA_VISION_GPU_LAYERS`。

**GPU / CPU 分层（显存占用）**：`NOVA_QWEN_GPU_LAYERS` 与 `NOVA_VISION_GPU_LAYERS` 默认为整数 `24`——只把前 24 层留在 GPU（Vulkan），其余层交给 CPU。实测同一 4B 模型在 5GB 显卡上：99 层约 4785 MiB，24 层约 4266 MiB，**省约 520 MiB**。数字越大显存占用越高、CPU 分担越少；设 `0` 为全 CPU。

可选值：`auto` 用 llama.cpp 的 `--fit on --fit-target <MIB>` 让引擎自适应（此时 `NOVA_GPU_FIT_TARGET_MIB` 默认 `1024` 生效，它是 fit 的"目标余量"，调大不一定降显存）；`all` 或 `99` 为全量上 GPU（显存充足时可用）。

> 旧版本硬编码 `--gpu-layers 99`，既掐断了 llama.cpp 的自动适配（日志：`n_gpu_layers already set by user to 99, abort`），也在 5GB 显卡上把显存打满；现默认改为 24 层，把一部分计算挪到 CPU。

单次完整场景生成默认最长等待 600 秒，可用 `NOVA_QWEN_TIMEOUT_MS` 调整；输出上限默认 3072 tokens，可用 `NOVA_QWEN_MAX_TOKENS` 调整。启动日志保存在应用用户数据目录的 `llama-server.log`。

**双显卡（集显 + 独显）适配**：桌面端不再无条件强制 SwiftShader 软件渲染，默认按系统策略使用硬件 GPU。用 `NOVA_GPU_MODE` 控制显卡策略：

| 值 | 行为 |
|---|---|
| `auto`（默认） | 忽略 GPU 黑名单、启用 GPU 光栅化，按系统/驱动策略自动选卡 |
| `high-performance` | 额外强制 ANGLE 走 D3D11（Windows），倾向独显；WebGL `powerPreference=high-performance` |
| `low-power` | 倾向集显；WebGL `powerPreference=low-power` |
| `software` | 仅无物理 GPU 的环境（CI/远程桌面）使用，显式回退 SwiftShader |

**首次进入显卡引导（Web）**：首次打开页面会弹出显卡选择窗口，提供「高性能显卡（独显优先）/ 省电显卡（集显优先）/ 系统自动」三项，并用临时 WebGL 上下文探测当前显卡型号供参考；选择立即生效并写入 localStorage，之后自动沿用。浏览器出于指纹防护不提供物理显卡清单，故引导按「偏好」而非枚举设备。顶部菜单「显卡 → 重新选择显卡…」可随时重新引导（重载后重新选择）。URL `?gpu=high-performance|low-power|default` 优先级高于本地保存值，`?gpu_setup=1` 强制重新引导。运行时实际用的显卡可在 HUD 看到精简型号，鼠标悬停 HUD 可查看完整厂商/型号、是否未遮蔽、是否为软件渲染。相关类型见 `GPUPreference` / `GPUInfo`，探测函数为 `detectGPUInfo()`，引导逻辑在 `examples/web/src/gpuOnboarding.ts`。

**Windows 双显卡强制使用 NV 独显（重要）**：Windows 下 WebGL 的 `powerPreference:'high-performance'` 只是「提示」，Chrome/Edge 无法在网页层面选卡，始终使用系统/驱动指定的那块卡（这是 Chrome 官方限制，非本项目缺陷）。因此仅在引导弹窗里选「高性能」无法真正切到独显。真正生效的是 Windows 每应用 GPU 偏好，本项目提供脚本一键设置（只写 HKCU，无需管理员）：

```bash
npm run gpu:status        # 查询当前浏览器 GPU 偏好与已发现的浏览器 exe
npm run gpu:high          # 强制 Chrome/Edge 用高性能独显（GpuPreference=2）
npm run gpu:low           # 强制用集成显卡（GpuPreference=1）
npm run gpu:auto          # 恢复让 Windows 决定（GpuPreference=0）
npm run gpu:high -- --dry-run          # 仅预览命令，不改注册表
npm run gpu:high -- --browser=edge     # 只处理 Edge
```

浏览器 exe 路径由环境变量（PROGRAMFILES / PROGRAMFILES(X86) / LOCALAPPDATA）自动发现，不硬编码盘符。修改后**必须完全关闭浏览器再重新打开**才生效。页面弹窗与顶部「显卡」菜单会如实显示当前是独显/集显/软件渲染：若探测到非独显，会直接提示运行 `npm run gpu:high`。显卡分类由 `classifyGPU()` 判定（`GPUInfo.kind`，值 `discrete|integrated|software|unknown`）。也可用 NVIDIA 控制面板「管理 3D 设置 → 程序设置 → 添加浏览器 exe → 高性能 NVIDIA 处理器」达到同样效果。

开发桌面界面：

```bash
npm run desktop
```

---

## License

MIT
