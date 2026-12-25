"""Nova3D 纯 Python 推理核心（Blender 内置，零外部依赖，仅需 numpy）。

与 TypeScript 版（packages/neural3d/src）逐位对齐：
  - weights.ts: NBW1 容器（f32 / IEEE754 f16 载荷），f16BitsToFloat32 逐位还原
  - data/text.ts: VOCAB 分词（最长匹配）+ encodeText（PAD=0 截断到 12）
                  + keywordColor / keywordScale / keywordShapeType 确定性校正
  - models/textModel.ts: Embedding → fc1+ReLU → fc2+ReLU → fcxN+ReLU → fc3
  - data/image.ts: PNG → IMG_SIZE×IMG_SIZE 双线性 RGB + 前景掩码/前景色
  - models/imageModel.ts: conv1→pool→conv2→pool→conv3→fc1→fc2（自研 CNN）
  - models/shapeSpec.ts: decodeShapeCode（argmax type + tanh/sigmoid 反解 + presence 阈值）
  - geometry/ddpdmField.ts: refineShapeSpec（部件域 DDPDM 演化 + 融合/分裂）
  - inference.ts: 文/图 → ShapeSpec → 关键词校正 → DDPDM 细化

Blender 5.x 自带 numpy，无需任何外部依赖。
"""
import json
import math
import os
import re
import struct
import numpy as np
VOCAB = [
    '<pad>', '<unk>',
    'sphere', 'ball', '球', '球体', '圆球',
    'box', 'cube', '立方体', '方块', '盒子',
    'icosphere', '二十面体',
    'capsule', '胶囊',
    'cylinder', '圆柱', '圆柱体',
    'cone', '圆锥',
    'pyramid', '金字塔',
    'wedge', '楔形',
    'torus', 'ring', '圆环', '环',
    'ribbon', '带', '飘带',
    'red', '红', '红色', '赤',
    'blue', '蓝', '蓝色',
    'green', '绿', '绿色',
    'yellow', '黄', '黄色',
    'black', '黑', '黑色',
    'white', '白', '白色',
    'purple', '紫', '紫色',
    'orange', '橙', '橙色',
    'big', 'large', '大', '巨大',
    'small', 'tiny', '小', '迷你',
    'tall', '高', '修长',
    'wide', '宽',
    'a', 'an', 'the', 'one', '一个', '一只', '的', 'model', 'object', '3d', 'shape', '模型', '物体',
]
TOKEN_TO_ID = {t: i for i, t in enumerate(VOCAB)}
MAX_TOKENS = 12
MAX_PARTS = 3
TYPE_DIM = 10
PART_DIM = 20
CODE_DIM = MAX_PARTS * PART_DIM
SHAPE_TYPES = ['box', 'sphere', 'icosphere', 'capsule', 'cylinder',
               'cone', 'pyramid', 'wedge', 'torus', 'ribbon']
_STRIP_RE = re.compile(r'[\s,，。.!！?？_\-—"\'\u201c\u201d\u2018\u2019]')
def _sigmoid(x):
    return 1.0 / (1.0 + math.exp(-x))
def _clamp01(v):
    return min(1.0, max(0.0, float(v)))
def tokenize(text):
    """去标点 → 小写 → 最长匹配词表 → unk=1。"""
    lower = _STRIP_RE.sub('', text.lower())
    chars = list(lower)
    ids = []
    i = 0
    by_len = sorted([(w, TOKEN_TO_ID[w]) for w in VOCAB if len(w) > 1],
                    key=lambda x: -len(x[0]))
    while i < len(chars):
        matched = False
        for w, tid in by_len:
            wl = len(w)
            if i + wl <= len(chars) and ''.join(chars[i:i + wl]) == w:
                ids.append(tid)
                i += wl
                matched = True
                break
        if not matched:
            ids.append(TOKEN_TO_ID.get(chars[i], 1))
            i += 1
    return ids if ids else [1]
def encode_text(text):
    ids = tokenize(text)[:MAX_TOKENS]
    out = [0] * MAX_TOKENS
    for i, t in enumerate(ids):
        out[i] = t
    return out
_SHAPE_RULES = [
    (r'icosphere|二十面体', 'icosphere'),
    (r'球|sphere|ball|圆球', 'sphere'),
    (r'立方|方块|盒子|box|cube', 'box'),
    (r'胶囊|capsule', 'capsule'),
    (r'圆柱|cylinder', 'cylinder'),
    (r'圆锥|cone', 'cone'),
    (r'金字塔|pyramid', 'pyramid'),
    (r'楔形|wedge', 'wedge'),
    (r'圆环|torus|ring|环', 'torus'),
    (r'飘带|ribbon|带', 'ribbon'),
]
_COLOR_RULES = [
    (r'红|red|赤', [0.9, 0.15, 0.12]),
    (r'蓝|blue', [0.12, 0.4, 0.92]),
    (r'绿|green', [0.15, 0.78, 0.3]),
    (r'黄|yellow', [0.95, 0.85, 0.12]),
    (r'黑|black', [0.08, 0.08, 0.1]),
    (r'白|white', [0.95, 0.95, 0.95]),
    (r'紫|purple', [0.6, 0.25, 0.85]),
    (r'橙|orange', [0.98, 0.55, 0.1]),
]
def keyword_shape_type(text):
    lower = text.lower()
    for pattern, shape in _SHAPE_RULES:
        if re.search(pattern, lower):
            return shape
    return None
def keyword_color(text):
    lower = text.lower()
    for pattern, color in _COLOR_RULES:
        if re.search(pattern, lower):
            return list(color)
    return None
def keyword_scale(text):
    lower = text.lower()
    if re.search(r'巨大|big|large|大', lower):
        return [2.2, 2.2, 2.2]
    if re.search(r'迷你|小|small|tiny', lower):
        return [0.6, 0.6, 0.6]
    if re.search(r'修长|高|tall', lower):
        return [0.8, 2.4, 0.8]
    if re.search(r'宽|wide', lower):
        return [2.4, 0.8, 1.2]
    return [1.2, 1.2, 1.2]
NBW_MAGIC = 0x3157424E             
def _f16_bits_to_float32(h):
    """weights.ts f16BitsToFloat32 逐位对齐。"""
    sign = (h >> 15) & 1
    exp = (h >> 10) & 0x1f
    frac = h & 0x3ff
    if exp == 0:
        f32 = frac * 2 ** -24
    elif exp == 0x1f:
        f32 = float('nan') if frac else float('inf')
    else:
        f32 = (1 + frac / 1024) * 2 ** (exp - 15)
    return -f32 if sign else f32
_F16_LUT = None
def _f16_array(raw_u16):
    """用 64K 查找表把 uint16 半精度位模式还原为 float32（比逐元素快）。"""
    global _F16_LUT
    if _F16_LUT is None:
        _F16_LUT = np.fromiter(
            (_f16_bits_to_float32(i) for i in range(65536)), dtype=np.float32, count=65536
        )
    return _F16_LUT[raw_u16]
def decode_nbw(data):
    """返回 (architecture, {name: np.float32 array})；f16 载荷按 IEEE754 正确还原。"""
    if len(data) < 8:
        raise ValueError('NBW 文件过短')
    magic, header_len = struct.unpack_from('<II', data, 0)
    if magic != NBW_MAGIC:
        raise ValueError('不是 NBW 文件（magic 不符）')
    header = json.loads(data[8:8 + header_len].decode('utf-8'))
    encoding = header.get('encoding', 'f32')
    base = 8 + header_len
    params = {}
    for name, entry in header['params'].items():
        off, n = entry['offset'], entry['length']
        if encoding == 'f16':
            raw = np.frombuffer(data, dtype='<u2', count=n, offset=base + off * 2)
            arr = _f16_array(raw)
        else:
            arr = np.frombuffer(data, dtype='<f4', count=n, offset=base + off * 4).astype(np.float32)
        params[name] = arr.reshape(entry['shape'])
    return header.get('architecture'), params
def load_weights(path):
    """加载 .nbw 或旧 JSON 权重，返回 (architecture, params)。"""
    with open(path, 'rb') as f:
        data = f.read()
    if len(data) >= 8 and struct.unpack_from('<I', data, 0)[0] == NBW_MAGIC:
        return decode_nbw(data)
    payload = json.loads(data.decode('utf-8'))
    if payload.get('format') not in ('nova3d-neural3d-weights', 'nova3d-neural3d-weights-bin'):
        raise ValueError(f'不是 neural3d 权重文件：{path}')
    params = {}
    for name, entry in payload['params'].items():
        vals = entry['data'] if 'data' in entry else None
        if vals is None:
            raise ValueError(f'JSON 权重缺少 data 字段：{name}')
        params[name] = np.asarray(vals, dtype=np.float32).reshape(entry['shape'])
    return payload.get('architecture'), params
def forward_text_model(params, token_ids):
    ids = np.array(token_ids, dtype=np.int64)
    h = params['embed.weight'][ids].reshape(-1).astype(np.float32)
    def linear(name, vec):
        W = params[name + '.W']
        b = params[name + '.b']
        return (W @ vec + b).astype(np.float32)
    h = np.maximum(0, linear('fc1', h))
    h = np.maximum(0, linear('fc2', h))
    i = 0
    while ('fcx%d.W' % i) in params:
        h = np.maximum(0, linear('fcx%d' % i, h))
        i += 1
    return linear('fc3', h)
IMG_SIZE = 32
def _resize_rgba_topdown(img, size=IMG_SIZE):
    """把 BLender bpy Image（RGBA float，bottom-up）双线性缩放为 size×size RGB（top-down）。"""
    w, h = img.size
    if w == 0 or h == 0:
        raise ValueError('图片尺寸为 0')
    px = np.asarray(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    px = px[::-1]                                           
    ys = (np.arange(size, dtype=np.float32) + 0.5) / size * h - 0.5
    y0 = np.clip(np.floor(ys).astype(int), 0, h - 1)
    y1 = np.clip(y0 + 1, 0, h - 1)
    fy = np.clip(ys - y0, 0, 1)
    xs = (np.arange(size, dtype=np.float32) + 0.5) / size * w - 0.5
    x0 = np.clip(np.floor(xs).astype(int), 0, w - 1)
    x1 = np.clip(x0 + 1, 0, w - 1)
    fx = np.clip(xs - x0, 0, 1)
    top = px[np.ix_(y0, x0)][:, :, :3] * (1 - fx)[None, :, None] + px[np.ix_(y0, x1)][:, :, :3] * fx[None, :, None]
    bot = px[np.ix_(y1, x0)][:, :, :3] * (1 - fx)[None, :, None] + px[np.ix_(y1, x1)][:, :, :3] * fx[None, :, None]
    return top * (1 - fy)[:, None, None] + bot * fy[:, None, None]
def _conv2d_pad1(x, W, b):
    """x: [C,H,W] → [OC,H,W]，3x3 stride1 pad1，与自研 Conv2D 对齐。"""
    x_pad = np.pad(x, ((0, 0), (1, 1), (1, 1)), mode='constant')
    c, h, w = x.shape
    oc = W.shape[0]
    cols = np.lib.stride_tricks.sliding_window_view(x_pad, (3, 3), axis=(1, 2))
    out = np.tensordot(cols, W, axes=([0, 3, 4], [1, 2, 3]))
    out = np.transpose(out, (2, 0, 1)) + b[:, None, None]
    return out.astype(np.float32)
def _maxpool2(x):
    """2x2 stride2 最大池化。"""
    c, h, w = x.shape
    x = x[:, :h // 2 * 2, :w // 2 * 2]
    return x.reshape(c, h // 2, 2, w // 2, 2).max(axis=(2, 4))
def image_to_tensor(img):
    """bpy Image → {input: [1,3,32,32], rgb: [32,32,3]}，透明区域置黑。"""
    rgb = _resize_rgba_topdown(img, IMG_SIZE)             
    w, h = img.size
    px = np.asarray(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1]
    has_alpha = bool(np.any(px[:, :, 3] < 0.98))
    if has_alpha:
        ys = np.clip(np.rint((np.arange(IMG_SIZE) + 0.5) / IMG_SIZE * h - 0.5).astype(int), 0, h - 1)
        xs = np.clip(np.rint((np.arange(IMG_SIZE) + 0.5) / IMG_SIZE * w - 0.5).astype(int), 0, w - 1)
        alpha = px[np.ix_(ys, xs)][:, :, 3]
        rgb = np.where(alpha[..., None] < 0.5, 0.0, rgb)
    data = np.transpose(rgb, (2, 0, 1))[None, :, :, :].astype(np.float32)             
    return data, rgb
def foreground_color(rgb):
    lum = 0.3 * rgb[:, :, 0] + 0.59 * rgb[:, :, 1] + 0.11 * rgb[:, :, 2]
    mask = lum > 0.12
    if not np.any(mask):
        return [0.6, 0.6, 0.6]
    return [float(v) for v in rgb[mask].mean(axis=0)]
def forward_image_model(params, x):
    """x: [1,3,32,32] → [60] 形状码 logits。"""
    h = _maxpool2(np.maximum(0, _conv2d_pad1(x[0], params['conv1.W'], params['conv1.b'])))
    h = _maxpool2(np.maximum(0, _conv2d_pad1(h, params['conv2.W'], params['conv2.b'])))
    h = np.maximum(0, _conv2d_pad1(h, params['conv3.W'], params['conv3.b']))
    flat = h.reshape(-1)
    h = np.maximum(0, params['fc1.W'] @ flat + params['fc1.b']).astype(np.float32)
    return (params['fc2.W'] @ h + params['fc2.b']).astype(np.float32)
def decode_shape_code(code, presence_threshold=0.42):
    code = np.asarray(code, dtype=np.float32)
    parts = []
    for p in range(MAX_PARTS):
        base = p * PART_DIM
        logits = code[base:base + TYPE_DIM]
        best = int(np.argmax(logits))
        presence = _sigmoid(float(code[base + 19]))
        if presence >= presence_threshold:
            parts.append({
                'type': SHAPE_TYPES[best],
                'position': [math.tanh(float(code[base + 10])) * 2,
                             math.tanh(float(code[base + 11])) * 1.5,
                             math.tanh(float(code[base + 12])) * 2],
                'scale': [max(0.12, _sigmoid(float(code[base + 13])) * 3),
                          max(0.12, _sigmoid(float(code[base + 14])) * 3),
                          max(0.12, _sigmoid(float(code[base + 15])) * 3)],
                'color': [_sigmoid(float(code[base + 16])),
                          _sigmoid(float(code[base + 17])),
                          _sigmoid(float(code[base + 18]))],
                'presence': presence,
            })
    if not parts:
        best = int(np.argmax(code[0:TYPE_DIM]))
        parts.append({
            'type': SHAPE_TYPES[best],
            'position': [math.tanh(float(code[10])) * 2,
                         math.tanh(float(code[11])) * 1.5,
                         math.tanh(float(code[12])) * 2],
            'scale': [max(0.12, _sigmoid(float(code[13])) * 3),
                      max(0.12, _sigmoid(float(code[14])) * 3),
                      max(0.12, _sigmoid(float(code[15])) * 3)],
            'color': [_sigmoid(float(code[16])),
                      _sigmoid(float(code[17])),
                      _sigmoid(float(code[18]))],
            'presence': 1.0,
        })
    return parts
def apply_text_priors(parts, text, override_shape=False):
    """inference.ts textToSpec：颜色/尺寸确定性校正 + 可选形状词强制覆盖。"""
    color = keyword_color(text)
    scale = keyword_scale(text)
    shape = keyword_shape_type(text) if override_shape else None
    for part in parts:
        if color:
            part['color'] = list(color)
        part['scale'] = list(scale)
        if shape:
            part['type'] = shape
    return parts
def text_to_parts(weights_path, prompt, presence_threshold=0.42, override_shape=True):
    """一行调用：读 NBW 权重 → 分词 → 前向 → 解码 → 关键词校正。"""
    _, params = load_weights(weights_path)
    ids = encode_text(prompt)
    code = forward_text_model(params, ids)
    parts = decode_shape_code(code, presence_threshold)
    return apply_text_priors(parts, prompt, override_shape=override_shape)
def image_to_parts(weights_path, image, presence_threshold=0.42, override_color=True):
    """bpy Image 对象 → ShapeSpec parts（前景色优先）。"""
    _, params = load_weights(weights_path)
    x, rgb = image_to_tensor(image)
    code = forward_image_model(params, x)
    parts = decode_shape_code(code, presence_threshold)
    if override_color:
        fg = foreground_color(rgb)
        for part in parts:
            part['color'] = fg
    return parts
DDPDM_C0 = 0.03241826826
DDPDM_K_DENOM = 0.012759210
DEFAULT_PART_DOMAIN_PARAMS = {
    'sx': 0.018, 'sy': 0.012, 'P': 1.2, 'Pc': 0.5, 'k': 0.6, 'eta': 0.02,
    'rho': 0.35, 'alpha': 1, 'beta': 1, 'S0': 1, 'P0': 1, 'theta': 0,
    'fuseRadius': 0.55, 'seed': 20261205,
}
_DDPDM_MOD = 4294967296
def _next_random(state):
    state['seed'] = (state['seed'] * 1664525 + 1013904223) % _DDPDM_MOD
    return state['seed'] / 4294967296.0
def _logical_bits(particles):
    or_bit = 0
    and_bit = 1
    for p in particles:
        or_bit |= p['b']
        and_bit &= p['b']
    return or_bit, and_bit
def _fuse_particles(a, b):
    return {
        'id': max(a['id'], b['id']) + 1,
        'x': (a['x'] + b['x']) / 2,
        'y': (a['y'] + b['y']) / 2,
        'w': _clamp01((a['w'] + b['w']) / 2),
        'b': a['b'] | b['b'],
    }
def _split_domain(particles, theta, sx, sy):
    n = len(particles)
    if n == 0:
        return [], [], []
    mx = sum(p['x'] for p in particles) / n
    my = sum(p['y'] for p in particles) / n
    v1, v2, ds = [], [], []
    for i, p in enumerate(particles):
        d = (p['x'] - mx) * sx + (p['y'] - my) * sy
        ds.append(d)
        (v1 if d < theta else v2).append(i)
    return v1, v2, ds
def _sample_radius(particles, i):
    mx = sum(p['x'] for p in particles) / len(particles)
    my = sum(p['y'] for p in particles) / len(particles)
    pi = particles[i]
    dist = math.hypot(pi['x'] - mx, pi['y'] - my)
    return max(1e-6, dist * 0.5 + pi['w'])
def _closest_pair(particles, seed_ref, candidates=24):
    n = len(particles)
    if n < 2:
        return None
    best_i, best_j, best_d = -1, -1, float('inf')
    tries = min(candidates, n * 8)
    for _ in range(tries):
        i = int(_next_random(seed_ref) * n) % n
        j = int(_next_random(seed_ref) * n) % n
        if i == j:
            continue
        d = math.hypot(particles[i]['x'] - particles[j]['x'], particles[i]['y'] - particles[j]['y'])
        if d < best_d:
            best_d, best_i, best_j = d, i, j
    return None if best_i < 0 else (best_i, best_j, best_d)
def _part_bit(shape_type):
    return 0 if shape_type in ('sphere', 'icosphere', 'capsule') else 1
def _fuse_shape_parts(a, b, wa, wb):
    total = wa + wb or 1
    t = wa / total
    return {
        'type': a['type'] if wa >= wb else b['type'],
        'position': [a['position'][k] * t + b['position'][k] * (1 - t) for k in range(3)],
        'scale': [max(a['scale'][k], b['scale'][k]) for k in range(3)],
        'color': [_clamp01(a['color'][k] * t + b['color'][k] * (1 - t)) for k in range(3)],
        'presence': _clamp01((wa + wb) / 2),
    }
def refine_parts(parts, enabled=True, steps=8, params=None,
                 max_parts=6, split_threshold=0.6, split_offset=0.42):
    """部件域 DDPDM 细化：返回 (parts, diagnostics)。对齐 refineShapeSpec()。"""
    diag = {
        'steps': 0, 'N0': len(parts), 'N1': len(parts), 'fused': 0, 'split': 0,
        'Vo': DDPDM_C0, 'K': 0.0, 'gamma': 0.0, 'GP': 0, 'B_OR': 0, 'B_AND': 1,
    }
    if not enabled or not parts:
        return [dict(p) for p in parts], diag
    p = dict(DEFAULT_PART_DOMAIN_PARAMS)
    if params:
        p.update(params)
    steps = max(0, min(256, int(steps)))
    particles = [{
        'id': i, 'x': part['position'][0], 'y': part['position'][2],
        'w': _clamp01(part.get('presence', 1)), 'b': _part_bit(part['type']),
    } for i, part in enumerate(parts)]
    state = {'seed': int(p['seed']) & 0xffffffff, 'Vo': DDPDM_C0}
    for _ in range(steps):
        if not particles:
            break
        n0 = len(particles)
        Ds = math.hypot(p['sx'], p['sy']) / p['S0']
        Dp = max(p['P'] - p['Pc'], 0) / p['P0']
        VoStar = p['C0'] if 'C0' in p else DDPDM_C0
        VoStar = VoStar + p['alpha'] * Ds + p['beta'] * Dp
        gp = 1 if p['P'] > p['Pc'] else 0
        Vo = (1 - p['rho']) * state['Vo'] + p['rho'] * VoStar if gp else state['Vo']
        i = int(_next_random(state) % n0)
        wi = _clamp01(particles[i]['w'])
        ri = _sample_radius(particles, i)
        K = max(0.0, (p['k'] * Vo * wi) / (DDPDM_K_DENOM * ri))
        gamma = min(max(1 - math.exp(-p['eta'] * K), 0.0), 1 - 1e-12)
        diag.update({'Vo': Vo, 'K': K, 'gamma': gamma, 'GP': gp})
        new_particles = [{
            'id': q['id'], 'x': q['x'], 'y': q['y'],
            'w': _clamp01((1 - gamma) * q['w'] + gamma * wi), 'b': q['b'],
        } for q in particles]
        if gp:
            for q in new_particles:
                q['x'] += p['sx']
                q['y'] += p['sy']
            v1, v2, _ = _split_domain(new_particles, p['theta'], p['sx'], p['sy'])
            for idx in v1:
                new_particles[idx]['b'] = 0
            for idx in v2:
                new_particles[idx]['b'] = 1
        particles = new_particles
        state['Vo'] = min(Vo, 9e15)
    work_parts = [dict(part, position=list(part['position']),
                       scale=list(part['scale']), color=list(part['color']))
                  for part in parts]
    for i in range(min(len(work_parts), len(particles))):
        work_parts[i]['position'][0] = particles[i]['x']
        work_parts[i]['position'][2] = particles[i]['y']
    fused = 0
    max_fuse = max(0, len(work_parts) - 1)
    for _ in range(max_fuse):
        if len(work_parts) <= 1:
            break
        best_d = float('inf')
        best_i = best_j = -1
        for a in range(len(particles)):
            for b in range(a + 1, len(particles)):
                d = math.hypot(particles[a]['x'] - particles[b]['x'],
                               particles[a]['y'] - particles[b]['y'])
                if d < best_d:
                    best_d, best_i, best_j = d, a, b
        if best_i < 0 or best_d > p['fuseRadius']:
            break
        merged_p = _fuse_particles(particles[best_i], particles[best_j])
        merged_part = _fuse_shape_parts(work_parts[best_i], work_parts[best_j],
                                        particles[best_i]['w'], particles[best_j]['w'])
        for idx in sorted((best_i, best_j), reverse=True):
            particles.pop(idx)
            work_parts.pop(idx)
        particles.append(merged_p)
        work_parts.append(merged_part)
        fused += 1
    split = 0
    v1, v2, ds = _split_domain(particles, p['theta'], p['sx'], p['sy'])
    additions = []
    for idx in v2:
        if len(work_parts) + len(additions) >= max_parts:
            break
        if particles[idx]['w'] < split_threshold:
            continue
        src = work_parts[idx]
        d = 1 if ds[idx] >= 0 else -1
        additions.append({
            'part': {
                'type': 'icosphere' if src['type'] == 'sphere' else src['type'],
                'position': [src['position'][0] + d * split_offset,
                             src['position'][1] + (split_offset * 0.5 if d > 0 else -split_offset * 0.5),
                             src['position'][2]],
                'scale': [s * 0.55 for s in src['scale']],
                'color': [_clamp01(src['color'][k] * 0.85 + c)
                          for k, c in enumerate([0.12, 0.06, 0.02])],
                'presence': _clamp01(particles[idx]['w'] * 0.8),
            },
            'particle': {
                'id': max([q['id'] for q in particles] + [0]) + len(additions) + 1,
                'x': particles[idx]['x'] + d * split_offset, 'y': particles[idx]['y'],
                'w': _clamp01(particles[idx]['w'] * 0.8), 'b': 0,
            },
        })
        split += 1
    for add in additions:
        work_parts.append(add['part'])
        particles.append(add['particle'])
    work_parts.sort(key=lambda q: q.get('presence', 0), reverse=True)
    final = [dict(part, presence=_clamp01(part.get('presence', 1)))
             for part in work_parts[:max_parts]]
    or_bit, and_bit = _logical_bits(particles)
    diag.update({
        'steps': steps, 'N1': len(final), 'fused': fused, 'split': split,
        'B_OR': or_bit, 'B_AND': and_bit,
    })
    return final, diag
def find_weights(kind='text', root=None):
    """自动发现权重路径：环境变量 → 仓库 packages/neural3d/weights → 插件相对路径。"""
    env_keys = ['NOVA3D_WEIGHTS_TEXT' if kind == 'text' else 'NOVA3D_WEIGHTS_IMAGE', 'NOVA3D_WEIGHTS']
    for key in env_keys:
        value = os.environ.get(key)
        if value and os.path.isfile(value):
            return value
    candidates = []
    if root:
        candidates.append(os.path.join(root, 'packages', 'neural3d', 'weights'))
    here = os.path.dirname(os.path.abspath(__file__))
    candidates.append(os.path.abspath(os.path.join(here, '..', '..', '..', 'weights')))
    candidates.append(os.path.abspath(os.path.join(here, '..', 'weights')))
    filenames = {
        'text': ['text.f16.nbw', 'text.nbw', 'text.json'],
        'image': ['image.nbw', 'image.json'],
    }[kind]
    for directory in candidates:
        for filename in filenames:
            path = os.path.join(directory, filename)
            if os.path.isfile(path):
                return path
    return ''
