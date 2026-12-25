# Nova3D Bridge — 把 nova3d 直接嵌入 Blender 5.3

把 nova3d 的自研推理引擎（`neural3d`）完整嵌入 Blender：
**文生3D / 图生3D / DDPDM 粒子域细化**，全部离线运行，零外部依赖（仅需 Blender 自带 numpy）。
同时保留 GLB 桥接：接收 nova3d Web/CLI 通过 TCP 推送的 GLB 模型。

## 安装（Blender 5.3）

1. 打开打包好的 `output/nova3d_bridge_blender53.zip`（或 `packages/neural3d/blender-addon/nova3d_bridge` 文件夹）
2. Blender → Edit → Preferences → Add-ons → Install… → 选择该 zip
3. 勾选启用 **Nova3D Bridge**
4. 3D 视口按 `N` 打开侧栏 → **Nova3D** 标签

> 权重路径会自动发现（相对于仓库 `packages/neural3d/weights/`）。若插件单独安装、找不到权重，
> 在面板点「自动查找权重」或手动指定，也可设环境变量 `NOVA3D_WEIGHTS` / `NOVA3D_WEIGHTS_IMAGE`。

## 功能（N 面板）

### Nova3D · 生成
- **模式**：文生3D（提示词）/ 图生3D（图片文件）切换
- **提示词**：如「红色的大球」「蓝色立方体」「黄色圆柱」——颜色/尺寸/形状词会强制校正，结果确定
- **图片**：选 PNG/JPG，用自研 CNN 推理形状 + 前景色还原
- **存在阈值**：越高保留部件越少
- **形状词强制**：提示词含「球/立方体/圆柱」等词时强制对应形状（默认开，校正回归误差）
- **权重**：文本权重 `text.f16.nbw`、图像权重 `image.nbw`，自动发现
- **DDPDM 粒子域细化**：演化步数 / 最大部件 / 分裂阈值 / 融合半径，一键融合与分裂部件
- **生成 3D 模型**：结果直接建到场景的 `Nova3D` 集合并选中

### Nova3D · 桥接服务
- 设置端口（默认 9571）→ 启动服务
- 接收 nova3d 端推送的 GLB，实时导入当前场景

## 从 nova3d 端推送 GLB

```powershell
# CLI 生成 + 推送（一键）
npx tsx packages/neural3d/src/cli/generate.ts --text "一辆红色的小汽车" --out car.glb --blender

# 程序化调用
import { createBlenderClient } from '@nova3d/neural3d';
const client = createBlenderClient({ port: 9571 });
await client.sendGLB(glbBytes, '红色小汽车');
await client.close();
```

## 协议

小端字节流，一条连接可连续推送多个模型：

```
[0..3]  magic 'NV3D' (0x4433564E LE)
[4..7]  payload 长度 (uint32)
[8..]   JSON UTF-8: {"name": "模型名", "glb": "<base64>"}
空 payload (len=0) 表示客户端关闭
```

Blender 端收到后写入临时 `.glb` → glTF importer 导入 → 新对象归入独立集合并选中。
导入通过 `bpy.app.timers` 投递回主线程执行，线程安全。

## 技术实现

- `engine.py`：NBW 权重解码（f32/IEEE754 f16 逐位还原）、文生3D MLP、`data/text.ts` 关键词规则、
  图生3D CNN（conv→pool→fc）、`shapeSpec` 解码、`ddpdmField.ts` 部件域演化/融合/分裂——全部与 TS 版逐位对齐
- `__init__.py`：Blender 面板、操作符、权重自动发现、场景建模（Y-up→Z-up 轴序转换）
- `server.py`：后台线程 TCP 接收，timer 回调主线程

## 实测验证（Blender 5.3.0）

- f16 解码误差 < 0.0002（与 f32 权重对齐）
- 「红色的大球」→ 红色 sphere + DDPDM 分裂出 icosphere，颜色正确
- 图生3D：PNG → CNN → 部件 + 前景色还原
- GLB 桥接推送：导入 1 个对象、独立集合创建正确
- 插件注册/注销、面板、权重自动发现全部通过
