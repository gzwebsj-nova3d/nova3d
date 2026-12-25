"""
Nova3D Bridge —— Blender 5.x 插件（nova3d 直接嵌入 Blender）
================================================================

把 nova3d 的自研推理引擎完整嵌入 Blender 5.3：
  * 文生3D：输入提示词 → 内嵌 neural3d 前向 → 场景中直接建模
  * 图生3D：选择图片 → CNN 前向 → 前景色还原 → 场景中直接建模
  * DDPDM：部件域粒子演化 + 融合/分裂，一键细化
  * 桥接服务：接收 nova3d Web/CLI 通过 TCP 推送的 GLB（端口 9571）

功能全部离线，零外部依赖（仅需 Blender 自带 numpy）。

协议（小端）：
  [0..3] magic 'NV3D'  [4..7] payloadLen  [8..] JSON {"name","glb"(base64)}
  一条连接可连续推送多个模型；空 payload 表示关闭。

安装：Blender → Edit → Preferences → Add-ons → Install… → 选 nova3d_bridge 目录/zip → 启用
使用：3D 视口按 N → Nova3D 标签 → 文生3D / 图生3D / DDPDM / 桥接服务
"""
bl_info = {
    "name": "Nova3D Bridge",
    "author": "nova3d",
    "version": (2, 1, 0),
    "blender": (4, 2, 0),                               
    "location": "3D Viewport > Sidebar (N) > Nova3D",
    "description": "把 nova3d 文生3D/图生3D/DDPDM 推理引擎直接嵌入 Blender，并接收 GLB 推送",
    "category": "Import-Export",
}
import base64
import os
import tempfile
import threading
import bpy
from bpy.props import BoolProperty, EnumProperty, FloatProperty, IntProperty, StringProperty
from bpy.types import Panel, Operator, PropertyGroup
from .server import Nova3DServer
from . import engine
NV3D_MAGIC = 0x4433564e             
def _repo_root():
    """插件位于 <root>/packages/neural3d/blender-addon/nova3d_bridge。"""
    here = os.path.dirname(os.path.abspath(__file__))
    return os.path.abspath(os.path.join(here, '..', '..', '..', '..'))
def _auto_weights(kind):
    """自动发现权重路径，找不到时返回空串（UI 提示）。"""
    return engine.find_weights(kind, _repo_root())
def import_glb_bytes(data, name):
    """把 GLB 字节写临时文件并用 glTF importer 导入，返回新增对象列表。"""
    fd, path = tempfile.mkstemp(suffix=".glb", prefix="nova3d-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=path)
        new_objs = [o for o in bpy.data.objects if o not in before]
        collection = bpy.data.collections.new(name or "Nova3D")
        bpy.context.scene.collection.children.link(collection)
        for o in new_objs:
            for c in list(o.users_collection):
                c.objects.unlink(o)
            collection.objects.link(o)
        return new_objs
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass
def _frame_objects(objs):
    """把 3D 视口对准新导入对象，让模型推送后立刻出现在画面中。"""
    if not objs:
        return False
    try:
        for window in bpy.context.window_manager.windows:
            for area in window.screen.areas:
                if area.type != 'VIEW_3D':
                    continue
                for region in area.regions:
                    if region.type != 'WINDOW':
                        continue
                    with bpy.context.temp_override(window=window, area=area, region=region):
                        bpy.ops.view3d.view_selected(use_all_regions=False)
                    return True
    except Exception:                                  
        pass
    return False
def handle_payload(payload):
    """在主线程执行：导入 GLB 并选中，返回 (objects, message)。

    导入是核心步骤；导入成功后选中/对焦失败只影响体验，不算失败。
    """
    name = payload.get("name") or "Nova3D"
    glb_b64 = payload.get("glb")
    if not glb_b64:
        return [], "payload 缺少 glb 字段"
    objs = import_glb_bytes(base64.b64decode(glb_b64), name)
    if not objs:
        return [], f"导入 {name}：未解析出对象（GLB 可能为空）"
    framed = False
    try:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        framed = _frame_objects(objs)
    except Exception:                                            
        pass
    msg = f"已导入 {name}：{len(objs)} 个对象" + ("（视口已对准）" if framed else "")
    return objs, msg
def _run_in_main(fn, payload, timeout=120.0):
    """socket 线程 → Blender 主线程：timer 投递并阻塞等待导入完成，返回 ACK dict。

    阻塞发生在 socket 接收线程（非 Blender 主线程），安全；
    等待让接收线程能把真实导入结果作为回执发回推送方。
    """
    result = {"ok": False, "objects": 0, "message": "导入超时"}
    done = threading.Event()
    def run():
        try:
            objs, msg = fn(payload)
            result["ok"] = len(objs) > 0
            result["objects"] = len(objs)
            result["message"] = msg
        except Exception as e:                
            import traceback
            result["message"] = f"导入失败：{e}"
            traceback.print_exc()
        try:
            props = getattr(getattr(bpy.context, 'scene', None), 'nv3d_props', None)
            if props is not None:
                props.last_report = result["message"]
        except Exception:                
            pass
        done.set()
        return None
    bpy.app.timers.register(run)
    done.wait(timeout)
    return result
def build_part_object(part, name, collection=None):
    """按 ShapePart 在场景直接建模（bpy 原语 + 材质）。
    GLB 是 Y-up，Blender 是 Z-up：位置 (x,y,z)_glb → (x, z, -y)_bl，缩放交换 Y/Z。"""
    ptype = part['type']
    sx, sy, sz = part['scale']
    px, py, pz = part['position']
    r, g, b = part['color']
    loc = (px, pz, -py)
    before = set(bpy.data.objects)
    if ptype == 'box':
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif ptype == 'sphere':
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, segments=24, ring_count=16, location=loc)
    elif ptype == 'icosphere':
        bpy.ops.mesh.primitive_ico_sphere_add(radius=0.5, subdivisions=2, location=loc)
    elif ptype == 'cylinder':
        bpy.ops.mesh.primitive_cylinder_add(radius=0.5, depth=1, location=loc)
    elif ptype == 'cone':
        bpy.ops.mesh.primitive_cone_add(radius1=0.5, radius2=0.0, depth=1, location=loc)
    elif ptype == 'torus':
        bpy.ops.mesh.primitive_torus_add(major_radius=0.375, minor_radius=0.125, location=loc)
    elif ptype == 'capsule':
        try:
            bpy.ops.mesh.primitive_capsule_add(radius=0.35, length=0.5, location=loc)
        except AttributeError:
            bpy.ops.mesh.primitive_cylinder_add(radius=0.35, depth=0.5, location=loc)
    elif ptype == 'pyramid':
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.7, radius2=0.0, depth=1, location=loc)
    else:                         
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = next(o for o in bpy.data.objects if o not in before)
    obj.name = f"{name}_{ptype}"
    obj.scale = (sx, sz, sy)
    mat = bpy.data.materials.new(f"{name}_{ptype}_mat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.45
    obj.data.materials.append(mat)
    if collection:
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        collection.objects.link(obj)
    return obj
def place_parts(parts, name):
    """把 parts 建模到 Nova3D 集合并选中，返回对象列表。"""
    coll = bpy.data.collections.get("Nova3D") or bpy.data.collections.new("Nova3D")
    if coll.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(coll)
    objs = [build_part_object(p, name, coll) for p in parts]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    if objs:
        bpy.context.view_layer.objects.active = objs[0]
    return objs
class Nova3DProperties(PropertyGroup):
    port: IntProperty(name="端口", default=9571, min=1024, max=65535)
    status: StringProperty(name="状态", default="未启动")
    mode: EnumProperty(
        name="模式",
        items=[('TEXT', '文生3D', '输入提示词生成 3D'),
               ('IMAGE', '图生3D', '选择图片生成 3D')],
        default='TEXT',
    )
    prompt: StringProperty(name="提示词", default="一辆红色的小汽车")
    text_weights: StringProperty(name="文本权重", subtype='FILE_PATH', default="")
    image_weights: StringProperty(name="图像权重", subtype='FILE_PATH', default="")
    image_path: StringProperty(name="图片", subtype='FILE_PATH', default="")
    presence: FloatProperty(name="存在阈值", default=0.35, min=0.05, max=0.95)
    override_shape: BoolProperty(
        name="形状词强制", default=True,
        description="提示词含「球/立方体/圆柱」等词时强制对应形状，校正模型回归误差",
    )
    ddpdm_enabled: BoolProperty(name="DDPDM 细化", default=True)
    ddpdm_steps: IntProperty(name="演化步数", default=8, min=0, max=64)
    ddpdm_max_parts: IntProperty(name="最大部件", default=6, min=1, max=16)
    ddpdm_split: FloatProperty(name="分裂阈值", default=0.6, min=0.0, max=1.0)
    ddpdm_radius: FloatProperty(name="融合半径", default=0.55, min=0.0, max=2.0)
    last_report: StringProperty(name="上次结果", default="")
class NV3D_OT_toggle_server(Operator):
    bl_idname = "nv3d.toggle_server"
    bl_label = "启动 / 停止桥接服务"
    bl_options = {'REGISTER'}
    def execute(self, context):
        props = context.scene.nv3d_props
        srv = Nova3DServer.instance()
        if srv.running:
            srv.stop()
            props.status = "已停止"
        else:
            srv.start(props.port, on_model=lambda payload: _run_in_main(handle_payload, payload))
            props.status = f"监听 :{props.port}"
        props.last_report = f"桥接服务 {props.status}"
        self.report({'INFO'}, props.last_report)
        return {'FINISHED'}
class NV3D_OT_generate(Operator):
    """用内嵌 nova3d 引擎从提示词/图片直接生成 3D 模型"""
    bl_idname = "nv3d.generate"
    bl_label = "生成 3D 模型"
    bl_description = "内嵌 neural3d 推理（离线，零外部依赖）"
    bl_options = {'REGISTER', 'UNDO'}
    def execute(self, context):
        props = context.scene.nv3d_props
        try:
            if props.mode == 'TEXT':
                wpath = props.text_weights or _auto_weights('text')
                if not wpath or not os.path.isfile(wpath):
                    self.report({'ERROR'}, "文本权重未找到，请设置 NOVA3D_WEIGHTS 或手动指定路径")
                    return {'CANCELLED'}
                if not props.prompt.strip():
                    self.report({'ERROR'}, "提示词为空")
                    return {'CANCELLED'}
                parts = engine.text_to_parts(
                    wpath, props.prompt, presence_threshold=props.presence,
                    override_shape=props.override_shape,
                )
                name = props.prompt.strip()[:24]
            else:
                wpath = props.image_weights or _auto_weights('image')
                if not wpath or not os.path.isfile(wpath):
                    self.report({'ERROR'}, "图像权重未找到，请设置 NOVA3D_WEIGHTS_IMAGE 或手动指定路径")
                    return {'CANCELLED'}
                if not props.image_path or not os.path.isfile(props.image_path):
                    self.report({'ERROR'}, "图片文件不存在")
                    return {'CANCELLED'}
                img = bpy.data.images.load(props.image_path, check_existing=False)
                parts = engine.image_to_parts(wpath, img, presence_threshold=props.presence)
                name = os.path.splitext(os.path.basename(props.image_path))[0][:24]
            diag = None
            if props.ddpdm_enabled:
                parts, diag = engine.refine_parts(
                    parts, enabled=True, steps=props.ddpdm_steps,
                    params={'fuseRadius': props.ddpdm_radius},
                    max_parts=props.ddpdm_max_parts,
                    split_threshold=props.ddpdm_split,
                )
            objs = place_parts(parts, name)
            types = ', '.join(p['type'] for p in parts)
            msg = f"生成 {len(objs)} 个部件：{types}"
            if diag:
                msg += f" ｜ DDPDM {diag['N0']}→{diag['N1']}，融合 {diag['fused']}，分裂 {diag['split']}"
            props.last_report = msg
            self.report({'INFO'}, msg)
            return {'FINISHED'}
        except Exception as e:                
            props.last_report = f"生成失败：{e}"
            self.report({'ERROR'}, props.last_report)
            return {'CANCELLED'}
class NV3D_OT_autofill_weights(Operator):
    bl_idname = "nv3d.autofill_weights"
    bl_label = "自动查找权重"
    bl_description = "从仓库 packages/neural3d/weights 自动填充权重路径"
    bl_options = {'REGISTER'}
    def execute(self, context):
        props = context.scene.nv3d_props
        props.text_weights = _auto_weights('text')
        props.image_weights = _auto_weights('image')
        self.report({'INFO'}, f"文本：{os.path.basename(props.text_weights) or '未找到'} ｜ 图像：{os.path.basename(props.image_weights) or '未找到'}")
        return {'FINISHED'}
class NV3D_PT_bridge(Panel):
    bl_label = "Nova3D · 桥接服务"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = "Nova3D"
    def draw(self, context):
        props = context.scene.nv3d_props
        layout = self.layout
        layout.prop(props, "port")
        layout.operator("nv3d.toggle_server", icon='PLAY' if not Nova3DServer.instance().running else 'PAUSE')
        layout.label(text=f"状态：{props.status}", icon='DOT' if Nova3DServer.instance().running else 'CIRCLE')
class NV3D_PT_generate(Panel):
    bl_label = "Nova3D · 生成"
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = "Nova3D"
    def draw(self, context):
        props = context.scene.nv3d_props
        layout = self.layout
        layout.prop(props, "mode", expand=True)
        if props.mode == 'TEXT':
            layout.prop(props, "prompt")
        else:
            layout.prop(props, "image_path")
        layout.prop(props, "presence", slider=True)
        layout.prop(props, "override_shape")
        layout.separator()
        box = layout.box()
        box.label(text="权重（自动发现，可覆盖）", icon='MATERIAL')
        box.operator("nv3d.autofill_weights", icon='VIEW_REFRESH')
        box.prop(props, "text_weights", text="文本权重")
        box.prop(props, "image_weights", text="图像权重")
        layout.separator()
        box = layout.box()
        box.prop(props, "ddpdm_enabled", text="DDPDM 粒子域细化", icon='PARTICLES')
        if props.ddpdm_enabled:
            box.prop(props, "ddpdm_steps", slider=True)
            box.prop(props, "ddpdm_max_parts", slider=True)
            box.prop(props, "ddpdm_split", slider=True)
            box.prop(props, "ddpdm_radius", slider=True)
        layout.separator()
        layout.operator("nv3d.generate", icon='SHADERFX')
        if props.last_report:
            layout.separator()
            layout.label(text=props.last_report[:60], icon='INFO')
classes = (
    Nova3DProperties,
    NV3D_OT_toggle_server, NV3D_OT_generate, NV3D_OT_autofill_weights,
    NV3D_PT_bridge, NV3D_PT_generate,
)
def _deferred_autofill_weights():
    """延迟到主上下文就绪后填充权重路径。

    插件安装/启用时 Blender 传入 _RestrictContext（无 scene 属性），
    因此不能在 register() 里直接访问 bpy.context.scene。用 timer 延后到下一帧，
    并再次用 getattr 兜底，保证任何上下文下都不会抛异常。
    """
    try:
        scene = getattr(bpy.context, 'scene', None)
        if scene is not None and hasattr(scene, 'nv3d_props'):
            props = scene.nv3d_props
            if not props.text_weights:
                props.text_weights = _auto_weights('text')
            if not props.image_weights:
                props.image_weights = _auto_weights('image')
    except Exception:                                
        pass
    return None               
def _autostart_bridge():
    """插件加载后自动启动桥接服务，让 Web 端「导出到 Blender」开箱即用。"""
    try:
        scene = getattr(bpy.context, 'scene', None)
        props = getattr(scene, 'nv3d_props', None) if scene is not None else None
        port = getattr(props, 'port', 9571) or 9571
        srv = Nova3DServer.instance()
        if not srv.running:
            srv.start(port, on_model=lambda payload: _run_in_main(handle_payload, payload))
        if props is not None:
            props.status = f"监听 :{port}（自动启动）"
    except Exception as e:                                  
        try:
            props = getattr(getattr(bpy.context, 'scene', None), 'nv3d_props', None)
            if props is not None:
                props.status = f"自动启动失败：{e}"
        except Exception:                
            pass
    return None
def register():
    for c in classes:
        bpy.utils.register_class(c)
    bpy.types.Scene.nv3d_props = bpy.props.PointerProperty(type=Nova3DProperties)
    try:
        bpy.app.timers.register(_deferred_autofill_weights, first_interval=0.5)
    except Exception:                
        pass
    try:
        bpy.app.timers.register(_autostart_bridge, first_interval=1.0)
    except Exception:                
        pass
def unregister():
    Nova3DServer.instance().stop()
    if hasattr(bpy.types.Scene, 'nv3d_props'):
        del bpy.types.Scene.nv3d_props
    for c in reversed(classes):
        bpy.utils.unregister_class(c)
