"""
Nova3D GeneratedScene JSON -> Blender 5.3 .blend（可离线渲染出图）

用法（由 scripts/export-to-blender.mjs 调用，一般不要手动执行）：
  blender --background --factory-startup --python scene_to_blend.py -- \
    --spec <scene.json> --out <scene.blend> [--render <frame.png>] \
    [--width 1280] [--height 720] [--samples 64] [--fps 24] [--seconds 10]

设计目标：
1. 几何体尺寸对齐 Web 端 GeometryFactory 的单位原语，保证两侧比例一致。
2. 材质走 Principled BSDF：base color / metallic / roughness / emission。
3. 物体动画 float/spin/orbit 与镜头运镜 orbit/dolly/crane/sway 都做成真实关键帧，
   打开 .blend 直接按空格就能播放，不需要额外插件。
4. 只使用 Blender 内置模块（bpy / mathutils），零第三方依赖。
"""
import bpy
import json
import math
import os
import sys
from mathutils import Euler, Matrix, Vector
WEB_TO_BLENDER = Matrix(((1.0, 0.0, 0.0),
                         (0.0, 0.0, -1.0),
                         (0.0, 1.0, 0.0)))
def web_position(value):
    return WEB_TO_BLENDER @ Vector(value)
def web_scale(value):
    """Web 的 y 高度映射到 Blender 的 z，其余两轴对调。"""
    return Vector((abs(value[0]), abs(value[2]), abs(value[1])))
def web_rotation(value):
    """Web 欧拉角(度, XYZ) -> Blender 欧拉角，用基变换共轭保证手性正确。"""
    web_matrix = Euler(tuple(math.radians(axis) for axis in value), 'XYZ').to_matrix()
    return (WEB_TO_BLENDER @ web_matrix @ WEB_TO_BLENDER.transposed()).to_euler('XYZ')
FPS_DEFAULT = 24
FPS = FPS_DEFAULT
SECONDS_DEFAULT = 10
UNIT = {
    'box': 1.05,
    'sphere': 0.52,
    'icosphere': 0.52,
    'capsule_radius': 0.35,
    'capsule_depth': 0.30,
    'cylinder_radius': 0.50,
    'cylinder_height': 1.00,
    'cone_radius': 0.50,
    'cone_height': 1.05,
    'torus_major': 0.40,
    'torus_minor': 0.13,
    'wedge': 1.05,
}
GEOMETRIES = {
    'box', 'sphere', 'icosphere', 'capsule', 'cylinder',
    'cone', 'pyramid', 'wedge', 'torus', 'ribbon'
}
ANIMATIONS = {'static', 'float', 'spin', 'orbit'}
CAMERA_MOTIONS = {'static', 'orbit', 'dolly', 'crane', 'sway'}
def parse_args():
    if '--' not in sys.argv:
        raise RuntimeError('缺少 -- 参数分隔符')
    tail = sys.argv[sys.argv.index('--') + 1:]
    args = {}
    index = 0
    while index < len(tail):
        token = tail[index]
        if token.startswith('--') and '=' in token:
            key, value = token[2:].split('=', 1)
            args[key] = value
        elif token.startswith('--') and index + 1 < len(tail):
            args[token[2:]] = tail[index + 1]
            index += 1
        index += 1
    required = ('spec', 'out')
    for key in required:
        if key not in args:
            raise RuntimeError('缺少必填参数 --' + key)
    args['enrich'] = args.get('enrich', '1') not in ('0', 'false', 'no')
    return args
def srgb_to_linear(value):
    if value <= 0.04045:
        return value / 12.92
    return ((value + 0.055) / 1.055) ** 2.4
def hex_to_rgba(value, fallback='#000000'):
    text = str(value or fallback).strip().lstrip('#')
    if len(text) != 6:
        text = fallback.strip().lstrip('#')
    try:
        channels = [int(text[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    except ValueError:
        channels = [0.0, 0.0, 0.0]
    return tuple(srgb_to_linear(channel) for channel in channels) + (1.0,)
def clamp_number(value, low, high, fallback=0.0):
    try:
        result = float(value)
    except (TypeError, ValueError):
        return fallback
    return max(low, min(high, result))
def vec3(value, fallback=None):
    source = value if isinstance(value, (list, tuple)) and len(value) == 3 else (fallback or [0, 0, 0])
    return [clamp_number(source[i], -100, 100, 0) for i in range(3)]
def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for item in list(block):
            if item.users == 0:
                block.remove(item)
def new_mesh_object(kind, name):
    """按 Web 端单位原语尺寸创建网格对象，返回 bpy Object。"""
    if kind == 'box':
        bpy.ops.mesh.primitive_cube_add(size=UNIT['box'])
    elif kind == 'sphere':
        bpy.ops.mesh.primitive_uv_sphere_add(
            radius=UNIT['sphere'], segments=28, ring_count=18)
    elif kind == 'icosphere':
        bpy.ops.mesh.primitive_ico_sphere_add(
            radius=UNIT['icosphere'], subdivisions=2)
    elif kind == 'capsule':
        radius = UNIT['capsule_radius']
        depth = UNIT['capsule_depth']
        bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, vertices=24)
        body = bpy.context.object
        for sign in (-1, 1):
            bpy.ops.mesh.primitive_uv_sphere_add(
                radius=radius, segments=24, ring_count=12,
                location=(0, 0, sign * depth / 2))
            cap = bpy.context.object
            bpy.ops.object.select_all(action='DESELECT')
            body.select_set(True)
            cap.select_set(True)
            bpy.context.view_layer.objects.active = body
            bpy.ops.object.join()
    elif kind == 'cylinder':
        bpy.ops.mesh.primitive_cylinder_add(
            radius=UNIT['cylinder_radius'], depth=UNIT['cylinder_height'], vertices=28)
    elif kind == 'cone':
        bpy.ops.mesh.primitive_cone_add(
            radius1=UNIT['cone_radius'], radius2=0.0,
            depth=UNIT['cone_height'], vertices=28)
    elif kind == 'pyramid':
        bpy.ops.mesh.primitive_cone_add(
            radius1=UNIT['cone_radius'], radius2=0.0,
            depth=UNIT['cone_height'], vertices=4)
    elif kind == 'wedge':
        make_wedge(name)
    elif kind == 'torus':
        bpy.ops.mesh.primitive_torus_add(
            major_radius=UNIT['torus_major'], minor_radius=UNIT['torus_minor'],
            major_segments=40, minor_segments=10)
    elif kind == 'ribbon':
        make_ribbon(name)
    else:
        bpy.ops.mesh.primitive_cube_add(size=UNIT['box'])
    obj = bpy.context.object
    obj.name = name
    obj.data.name = name + '_mesh'
    return obj
def make_wedge(name):
    """直角楔形：底面 1.05 见方，沿 +Z 收成一条棱。"""
    s = UNIT['wedge']
    vertices = [
        (-s / 2, -s / 2, -s / 2), (s / 2, -s / 2, -s / 2),
        (s / 2, s / 2, -s / 2), (-s / 2, s / 2, -s / 2),
        (-s / 2, -s / 2, s / 2), (s / 2, -s / 2, s / 2)
    ]
    faces = [(0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 5), (2, 3, 5), (3, 0, 4, 5)]
    mesh = bpy.data.meshes.new(name + '_mesh')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
def make_ribbon(name):
    """细长带面：10 段细分，默认平铺在 XY 平面。"""
    s = UNIT['wedge'] * 2.4
    segments = 10
    vertices = []
    faces = []
    for index in range(segments + 1):
        x = -s / 2 + s * index / segments
        vertices.append((x, -0.08, 0.0))
        vertices.append((x, 0.08, 0.0))
    for index in range(segments):
        base = index * 2
        faces.append((base, base + 1, base + 3, base + 2))
    mesh = bpy.data.meshes.new(name + '_mesh')
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
def make_material(name, color, metallic, roughness, emissive):
    material = bpy.data.materials.new(name=name)
    material.diffuse_color = hex_to_rgba(color)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    principled = nodes.get('Principled BSDF')
    if principled is None:
        principled = next((node for node in nodes if node.type == 'BSDF_PRINCIPLED'), None)
    if principled is None:
        return material
    principled.inputs['Base Color'].default_value = hex_to_rgba(color)
    principled.inputs['Metallic'].default_value = clamp_number(metallic, 0, 1, 0)
    principled.inputs['Roughness'].default_value = clamp_number(roughness, 0.02, 1, 0.5)
    emission_color = principled.inputs.get('Emission Color')
    emission_strength = principled.inputs.get('Emission Strength')
    if emission_color is not None and emission_strength is not None:
        glow = str(emissive or '#000000').lower()
        if glow not in ('#000000', '#000', 'none', ''):
            emission_color.default_value = hex_to_rgba(emissive)
            emission_strength.default_value = 1.6
    return material
def set_linear_interpolation(obj):
    """把该对象所有动画曲线设为线性插值（5.3 使用分层 Action）。"""
    animation = obj.animation_data
    if animation is None or animation.action is None:
        return
    action = animation.action
    for layer in action.layers:
        for strip in layer.strips:
            channelbag = getattr(strip, 'channelbag', None)
            if channelbag is None:
                continue
            try:
                bag = channelbag(animation.action_slot)
            except (TypeError, RuntimeError):
                continue
            if bag is None:
                continue
            for curve in bag.fcurves:
                for key in curve.keyframe_points:
                    key.interpolation = 'LINEAR'
def animate_float(obj, base_z, amplitude, period, end_frame):
    step = 6
    for frame in range(1, end_frame + 1, step):
        phase = 2 * math.pi * (frame - 1) / (FPS * period)
        obj.location.z = base_z + amplitude * math.sin(phase)
        obj.keyframe_insert(data_path='location', index=2, frame=frame)
    set_linear_interpolation(obj)
def animate_spin(obj, base_z_rotation, period, end_frame):
    step = 4
    for frame in range(1, end_frame + 1, step):
        turns = (frame - 1) / (FPS * period)
        obj.rotation_euler.z = base_z_rotation + 2 * math.pi * turns
        obj.keyframe_insert(data_path='rotation_euler', index=2, frame=frame)
    set_linear_interpolation(obj)
def animate_orbit(obj, center, end_frame, period):
    """用父级空物体绕场景中心公转，物体自身位置不变。"""
    pivot = bpy.data.objects.new(obj.name + '_orbit_pivot', None)
    bpy.context.collection.objects.link(pivot)
    pivot.location = center
    obj.parent = pivot
    step = 6
    for frame in range(1, end_frame + 1, step):
        turns = (frame - 1) / (FPS * period)
        pivot.rotation_euler.z = 2 * math.pi * turns
        pivot.keyframe_insert(data_path='rotation_euler', index=2, frame=frame)
    set_linear_interpolation(pivot)
    return pivot
def build_lights(scene, ambient):
    world = bpy.data.worlds.new('Nova3D_World')
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get('Background')
    if background is not None:
        background.inputs['Color'].default_value = (0.22, 0.24, 0.28, 1.0)
        background.inputs['Strength'].default_value = clamp_number(ambient, 0.05, 1.0, 0.4) * 1.4
    def area_light(name, location, energy, color, size):
        data = bpy.data.lights.new(name, type='AREA')
        data.energy = energy
        data.color = color
        data.shape = 'DISK'
        data.size = size
        light = bpy.data.objects.new(name, data)
        scene.collection.objects.link(light)
        light.location = location
        direction = Vector((0.0, 0.0, 0.4)) - Vector(location)
        light.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        return light
    area_light('Nova3D_KeyLight', (4.9, 7.0, 3.4), 900.0, (1.0, 0.94, 0.84), 5.0)
    area_light('Nova3D_FillLight', (-6.0, 4.0, -2.5), 420.0, (0.78, 0.86, 1.0), 6.0)
    area_light('Nova3D_RimLight', (0.0, 6.0, -7.0), 520.0, (0.92, 0.95, 1.0), 4.0)
def scene_bounds(meshes):
    """按物体实际包围盒求中心与最大跨度，用于自动取景。"""
    points = []
    for obj in meshes:
        for corner in obj.bound_box:
            points.append(obj.matrix_world @ Vector(corner))
    if not points:
        return Vector((0.0, 0.0, 0.4)), 6.0
    minimum = Vector((min(point.x for point in points),
                      min(point.y for point in points),
                      min(point.z for point in points)))
    maximum = Vector((max(point.x for point in points),
                      max(point.y for point in points),
                      max(point.z for point in points)))
    center = (minimum + maximum) / 2
    extent = max(maximum - minimum)
    return center, max(extent, 0.5)
VIEW_PRESETS = {
    'hero': {'azimuth': -62, 'elevation': 18, 'scale': 1.05},
    'front': {'azimuth': -90, 'elevation': 12, 'scale': 1.0},
    'corner': {'azimuth': -38, 'elevation': 24, 'scale': 1.1},
    'interior': {'azimuth': -80, 'elevation': 8, 'scale': 0.72},
    'top': {'azimuth': -70, 'elevation': 62, 'scale': 1.15},
    'wide': {'azimuth': -55, 'elevation': 32, 'scale': 1.45},
    'diorama': {'azimuth': 35, 'elevation': 20, 'scale': 1.0},
}
def build_camera(scene, declared_distance, motion, speed, end_frame, meshes, view='hero'):
    data = bpy.data.cameras.new('Nova3D_Camera')
    camera = bpy.data.objects.new('Nova3D_Camera', data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    data.lens = 42.0
    data.clip_end = 1000.0
    center, extent = scene_bounds(meshes)
    preset = VIEW_PRESETS.get(view, VIEW_PRESETS['hero'])
    half_fov = math.atan(data.sensor_width / (2 * data.lens))
    required = (extent / 2) / max(math.sin(half_fov), 0.1) * 1.25
    distance = max(required, declared_distance * 0.45, 2.5) * preset['scale']
    target = bpy.data.objects.new('Nova3D_CameraTarget', None)
    scene.collection.objects.link(target)
    target.location = center
    track = camera.constraints.new(type='TRACK_TO')
    track.target = target
    track.track_axis = 'TRACK_NEGATIVE_Z'
    track.up_axis = 'UP_Y'
    speed = clamp_number(speed, 0.2, 2.0, 1.0)
    elevation = math.radians(preset['elevation'])
    base_azimuth = math.radians(preset['azimuth'])
    step = 6
    def position_at(progress):
        azimuth = base_azimuth + progress * 2 * math.pi * speed
        radius = distance
        height = distance * math.sin(elevation)
        horizontal = distance * math.cos(elevation)
        if motion == 'dolly':
            radius = distance * (1.0 + 0.13 * math.sin(progress * 2 * math.pi * speed))
        elif motion == 'crane':
            height = distance * math.sin(elevation) + distance * 0.32 * math.sin(progress * 2 * math.pi * speed)
        elif motion == 'sway':
            azimuth = base_azimuth + 0.22 * math.sin(progress * 2 * math.pi * speed)
        return (
            center.x + math.cos(azimuth) * horizontal,
            center.y + math.sin(azimuth) * horizontal,
            center.z + height
        )
    if motion == 'static':
        camera.location = position_at(0)
    else:
        for frame in range(1, end_frame + 1, step):
            progress = (frame - 1) / (FPS * SECONDS_DEFAULT)
            camera.location = position_at(progress)
            camera.keyframe_insert(data_path='location', frame=frame)
        set_linear_interpolation(camera)
    return camera
def configure_render(scene, args, background):
    engine = 'BLENDER_EEVEE'
    engines = {item.identifier for item in
               bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items}
    if 'BLENDER_EEVEE_NEXT' in engines:
        engine = 'BLENDER_EEVEE_NEXT'
    scene.render.engine = engine
    scene.render.resolution_x = int(clamp_number(args.get('width'), 64, 7680, 1280))
    scene.render.resolution_y = int(clamp_number(args.get('height'), 64, 7680, 720))
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False
    if hasattr(scene.eevee, 'taa_render_samples'):
        scene.eevee.taa_render_samples = int(clamp_number(args.get('samples'), 1, 512, 64))
    if hasattr(scene.view_settings, 'view_transform'):
        scene.view_settings.view_transform = 'AgX'
def main():
    args = parse_args()
    global FPS
    FPS = int(clamp_number(args.get('fps'), 1, 120, FPS_DEFAULT))
    seconds = int(clamp_number(args.get('seconds'), 1, 3600, SECONDS_DEFAULT))
    end_frame = FPS * seconds
    with open(args['spec'], 'r', encoding='utf-8') as handle:
        scene_data = json.load(handle)
    clear_scene()
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = end_frame
    scene.render.fps = FPS
    background = str(scene_data.get('background') or '#1A1D22')
    fog = str(scene_data.get('fog') or background)
    ambient = clamp_number(scene_data.get('ambient'), 0.15, 0.65, 0.4)
    camera_distance = clamp_number(scene_data.get('cameraDistance'), 6, 60, 11)
    motion = str(scene_data.get('cameraMotion') or 'static')
    if motion not in CAMERA_MOTIONS:
        motion = 'static'
    camera_speed = clamp_number(scene_data.get('cameraSpeed'), 0.2, 2.0, 1.0)
    meshes = []
    pivots = []
    enriched_count = 0
    for index, raw in enumerate(scene_data.get('objects') or []):
        if not isinstance(raw, dict):
            continue
        kind = str(raw.get('geometry') or 'box')
        if kind not in GEOMETRIES:
            kind = 'box'
        position = vec3(raw.get('position'))
        scale = vec3(raw.get('scale'), [1, 1, 1])
        rotation = vec3(raw.get('rotation'))
        name = 'Nova3D_%02d_%s' % (index + 1, kind)
        obj = new_mesh_object(kind, name)
        placed = web_position(position)
        obj.location = placed
        obj.scale = web_scale(scale)
        obj.rotation_euler = web_rotation(rotation)
        material = make_material(
            name + '_mat', raw.get('color'),
            raw.get('metallic', 0), raw.get('roughness', 0.5),
            raw.get('emissive', '#000000'))
        obj.data.materials.append(material)
        if kind == 'box' and hasattr(obj, 'modifiers'):
            sides = [abs(value) for value in scale]
            if min(sides) >= 0.2 and max(sides) / max(min(sides), 1e-4) <= 8:
                bevel = obj.modifiers.new('Nova3D_Bevel', 'BEVEL')
                bevel.width = 0.05
                bevel.segments = 3
        animation = str(raw.get('animation') or 'static')
        if animation not in ANIMATIONS:
            animation = 'static'
        enriched = False
        if animation == 'static' and args['enrich']:
            largest = max(abs(value) for value in scale)
            if largest < 0.35:
                animation = 'spin' if index % 2 else 'float'
                enriched = True
            elif largest < 1.2:
                animation = 'float' if index % 3 else 'spin'
                enriched = True
        if enriched:
            enriched_count += 1
        if animation == 'float':
            amplitude = 0.08 + 0.06 * ((index % 5) / 4)
            animate_float(obj, placed.z, amplitude, 2.2 + (index % 4) * 0.3, end_frame)
        elif animation == 'spin':
            animate_spin(obj, obj.rotation_euler.z, 4.0 + (index % 3), end_frame)
        elif animation == 'orbit':
            pivots.append(animate_orbit(obj, (0.0, 0.0, 0.0), end_frame, 7.0 + (index % 3)))
        meshes.append(obj)
    build_lights(scene, ambient)
    view = str(args.get('view') or 'hero')
    if view not in VIEW_PRESETS:
        view = 'hero'
    build_camera(scene, camera_distance, motion, camera_speed, end_frame, meshes, view)
    configure_render(scene, args, background)
    os.makedirs(os.path.dirname(os.path.abspath(args['out'])), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=args['out'])
    rendered = ''
    if args.get('render'):
        rendered = os.path.abspath(args['render'])
        os.makedirs(os.path.dirname(rendered), exist_ok=True)
        scene.render.filepath = rendered
        bpy.ops.render.render(write_still=True)
    summary = {
        'blend': os.path.abspath(args['out']),
        'render': rendered,
        'objects': len(meshes),
        'enrichedAnimations': enriched_count,
        'orbitPivots': len(pivots),
        'cameraMotion': motion,
        'view': view,
        'frameEnd': end_frame,
        'engine': scene.render.engine,
        'background': background,
        'fog': fog
    }
    print('NOVA_EXPORT_SUMMARY=' + json.dumps(summary, ensure_ascii=False))
if __name__ == '__main__':
    main()
