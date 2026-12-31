# The prop box: materials and objects, all in real-world metres.
import bpy, math, os, glob, random
import numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'out')
WORK = os.path.join(HERE, '..', 'work')
TEX = os.path.join(WORK, 'tex')
FONTS = os.path.join(WORK, 'fonts')
# a real domino: 24 x 48 x 7.5 mm
(W, H, D) = (0.024, 0.048, 0.0075)
# distance between two of them
S = 0.0192
hexc = lambda h: tuple((((int(
    h[i:i + 2], 16
) / 255 + 0.055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) / 255 > 0.04045 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5)))
(INK, CREAM, MOON, MINT, AMBER, LILAC) = map(
    hexc, ('#15142b', '#f6f1e7', '#ffd27a', '#a8e6cf', '#ffb51f', '#cbbfff')
)

def reset(w=1920, h=1080, spp=64, fps=24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'
    p.get_devices()
    for d in p.devices:
        d.use = d.type == 'METAL'
    c = s.cycles
    c.device = 'GPU'
    c.samples = spp
    c.use_auto_tile = False
    c.use_adaptive_sampling = False  # stopping early on clean pixels leaves squiggles in dark, blurred wood
    c.use_denoising = True
    c.denoiser = 'OPENIMAGEDENOISE'
    c.denoising_prefilter = 'FAST'
    try:
        c.denoising_use_gpu = True
    except Exception:
        pass
    c.max_bounces = 6
    c.diffuse_bounces = 2
    c.glossy_bounces = 4
    c.transmission_bounces = 6
    c.transparent_max_bounces = 6
    c.sample_clamp_indirect = 4
    c.sample_clamp_direct = 0
    c.caustics_reflective = False
    c.caustics_refractive = False
    c.blur_glossy = 0.6
    r = s.render
    r.resolution_x = w
    r.resolution_y = h
    r.resolution_percentage = 100
    r.fps = fps
    r.use_motion_blur = True
    r.motion_blur_shutter = 0.5
    r.use_persistent_data = True
    r.film_transparent = False
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGB'
    r.image_settings.color_depth = '8'
    r.image_settings.compression = 15
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = 0.28
    w_ = bpy.data.worlds.new('w')
    s.world = w_
    w_.use_nodes = True
    w_.node_tree.nodes['Background'].inputs[0].default_value = (0.01, 0.014, 0.03, 1)
    w_.node_tree.nodes['Background'].inputs[1].default_value = 1
    return s

def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent:
        o.parent = parent
    return o

# a tiny helper to write shader nodes in one line each
class N:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.b = s.t.nodes['Principled BSDF']

    def add(s, kind, ins=None, **a):
        n = s.t.nodes.new('ShaderNode' + kind)
        for (k, v) in a.items():
            setattr(n, k, v)
        for (k, v) in (ins or {}).items():
            s.put(n.inputs[k], v)
        return n

    def put(s, sock, v):
        if hasattr(v, 'is_output'):
            s.t.links.new(v, sock)
        else:
            sock.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and (sock.type == 'RGBA') else v

    def set(s, **k):
        for (a, v) in k.items():
            s.put(s.b.inputs[a.replace('_', ' ')], v)
        return s

    def ramp(s, fac, stops):
        r = s.add('ValToRGB', {'Fac': fac})
        e = r.color_ramp.elements
        while len(e) > len(stops):
            e.remove(e[-1])
        while len(e) < len(stops):
            e.new(1)
        for (x, (p, c)) in zip(e, stops):
            x.position = p
            x.color = (*c, 1) if len(c) == 3 else c
        return r.outputs[0]

def plain(name, col, rough=0.4, metal=0, coat=0, sss=0, bump=0, scale=900, spec=0.5):
    n = N(name).set(Base_Color=col, Roughness=rough, Metallic=metal, Coat_Weight=coat, Coat_Roughness=0.12)
    n.b.inputs['Specular IOR Level'].default_value = spec
    if bump:
        c = n.add('TexCoord')
        t = n.add('TexNoise', {'Vector': c.outputs['Object'], 'Scale': scale, 'Detail': 4.0})
        b = n.add('Bump', {'Height': t.outputs[0], 'Strength': bump, 'Distance': 0.0002})
        n.set(Normal=b.outputs[0])
        r = n.add(
            'MapRange',
            {
                'Value': t.outputs[0], 'From Min': 0.3, 'From Max': 0.7, 'To Min': rough * 0.8,
                'To Max': min(1, rough * 1.25)
            }
        )
        n.set(Roughness=r.outputs[0])
    return n.m

def walnut():
    # Flat-sawn boards: growth rings around a wandering heart, plus fibres and pores.
    n = N('walnut')
    M = lambda op, x, y=0.0: n.add('Math', {0: x, 1: y}, operation=op).outputs[0]
    p = n.add('SeparateXYZ', {'Vector': n.add('TexCoord').outputs['Object']})
    (X, Y) = (p.outputs[0], p.outputs[1])
    bd = M('FLOOR', M('DIVIDE', Y, 0.142))
    rnd = n.add('TexWhiteNoise', {'W': bd}, noise_dimensions='1D').outputs[0]
    u = M('ADD', X, M('MULTIPLY', rnd, 9.0))
    v = M('SUBTRACT', Y, M('MULTIPLY', M('ADD', bd, M('ADD', M('MULTIPLY', rnd, 0.5), 0.25)), 0.142))

    def nz(ku, kv, det=2.0, seed=0.0, ro=0.5):
        return n.add(
            'TexNoise',
            {
                'Vector': n.add(
                    'CombineXYZ', {0: M('MULTIPLY', u, ku), 1: M('MULTIPLY', v, kv), 2: seed}
                ).outputs[0],
                'Scale': 1.0, 'Detail': det, 'Roughness': ro
            }
        ).outputs[0]

    v2 = M(
        'ADD', v,
        M(
            'ADD', M('MULTIPLY', M('SUBTRACT', nz(1.5, 6, 2.0, 3.0), 0.5), 0.026),
            M('MULTIPLY', M('SUBTRACT', nz(11, 60, 2.0, 8.0), 0.5), 0.0045)
        )
    )
    w = M('ADD', 0.004, M('MULTIPLY', nz(1.1, 0.1, 1.0, 5.0), 0.085))
    r = M('SQRT', M('ADD', M('MULTIPLY', v2, v2), M('MULTIPLY', w, w)))
    ring = M('FRACT', M('DIVIDE', r, 0.0047))
    ring = n.ramp(
        ring,
        [(0, (0, 0, 0)), (0.55, (0.22, 0.22, 0.22)), (0.86, (1, 1, 1)), (0.97, (0.75, 0.75, 0.75)), (1, (0, 0, 0))]
    )
    fib = nz(26, 1500, 4.0, 1.0, 0.6)
    por = nz(95, 2600, 2.0, 2.0, 0.6)
    tint = nz(1.6, 7, 3.0, 12.0)
    f = M('ADD', M('MULTIPLY', ring, 0.25), M('ADD', M('MULTIPLY', tint, 0.6), M('MULTIPLY', fib, 0.38)))
    col = n.ramp(
        f,
        [
            (0.3, (0.15, 0.07, 0.031)), (0.5, (0.092, 0.04, 0.0175)), (0.68, (0.047, 0.0195, 0.0085)),
            (0.9, (0.021, 0.0085, 0.0045))
        ]
    )
    col = n.add(
        'MixRGB', {0: 0.62, 1: col, 2: n.ramp(por, [(0.3, (0.12, 0.1, 0.09)), (0.4, (1, 1, 1))])},
        blend_type='MULTIPLY'
    ).outputs[0]
    seam = n.ramp(
        M('ABSOLUTE', M('SUBTRACT', M('FRACT', M('DIVIDE', Y, 0.142)), 0.5)),
        [(0.4935, (1, 1, 1)), (0.4972, (0.1, 0.1, 0.1))]
    )
    col = n.add('MixRGB', {0: 1.0, 1: col, 2: seam}, blend_type='MULTIPLY').outputs[0]
    n.set(
        Base_Color=col,
        Roughness=n.add(
            'MapRange', {'Value': fib, 'From Min': 0.3, 'From Max': 0.7, 'To Min': 0.46, 'To Max': 0.33}
        ).outputs[0],
        Coat_Weight=0.18, Coat_Roughness=0.25
    )
    h = M('ADD', M('MULTIPLY', fib, 0.5), M('MULTIPLY', n.ramp(por, [(0.3, (0, 0, 0)), (0.4, (1, 1, 1))]), 0.5))
    n.set(Normal=n.add('Bump', {'Height': h, 'Strength': 0.35, 'Distance': 0.00025}).outputs[0])
    return n.m

def emit(name, col, k):
    n = N(name).set(Base_Color=(0, 0, 0), Emission_Color=col, Emission_Strength=k)
    return n.m

def bevel(o, w, seg=3):
    b = o.modifiers.new('b', 'BEVEL')
    b.width = w
    b.segments = seg
    b.limit_method = 'ANGLE'
    b.harden_normals = False
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def box(name, size, at=(0, 0, 0), mat=None, bev=0.0008, origin=(0, 0, -0.5), seg=3):
    (x, y, z) = size
    (ox, oy, oz) = origin
    v = [(
        (i - 0.5 - ox) * x, (j - 0.5 - oy) * y, (k - 0.5 - oz) * z
    ) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.update()
    o = link(bpy.data.objects.new(name, me))
    o.location = at
    if mat:
        me.materials.append(mat)
    if bev:
        bevel(o, bev, seg)
    return o

_F = {}

def font(kind):
    if kind not in _F:
        _F[kind] = bpy.data.fonts.load(os.path.join(FONTS, {'fig': 'Figtree.woff2'}[kind]))
    return _F[kind]

def text(body, size, mat, kind='fig', bold=0, depth=6e-05, align='CENTER', space=1):
    c = bpy.data.curves.new('t', 'FONT')
    c.body = body
    c.font = font(kind)
    c.size = size
    c.offset = bold
    c.extrude = depth
    c.align_x = align
    c.align_y = 'CENTER'
    c.space_character = space
    c.resolution_u = 6
    o = link(bpy.data.objects.new('t', c))
    c.materials.append(mat)
    return o

_dom = {}

def domino(mat, letter='', ink=None, kind='fig', size=0.0208, bold=0.00062, flip=False):
    if mat.name not in _dom:
        o = box('dom-' + mat.name, (D, W, H), mat=mat, bev=0.0009, origin=(0.5, 0, -0.5), seg=4)
        _dom[mat.name] = o.data
        m = o.modifiers[0]
    else:
        o = link(bpy.data.objects.new('dom', _dom[mat.name]))
        bevel(o, 0.0009, 4)
    if letter.strip():
        t = text(letter, size, ink, kind, bold)
        t.parent = o
        t.rotation_mode = 'QUATERNION'
        t.matrix_local = Matrix(((0, 0, -1, -D), (0, 1, 0, 0), (1, 0, 0, H - 0.0108), (0, 0, 0, 1)))
        bpy.context.view_layer.update()
        bb = [Vector(c) for c in t.bound_box]
        cy = (min((b.y for b in bb)) + max((b.y for b in bb))) / 2
        cx = (min((b.x for b in bb)) + max((b.x for b in bb))) / 2
        t.matrix_local = t.matrix_local @ Matrix.Rotation(
            math.pi if flip else 0, 4, 'Z'
        ) @ Matrix.Translation((-cx, -cy, 0))
    return o

_base = {}

# one finished mesh shared by all of them, so a couple of thousand cost nothing
def fast(mat):
    if mat.name not in _base:
        o = box('b', (D, W, H), mat=mat, bev=0.0009, origin=(0.5, 0, -0.5), seg=3)
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(o)
        for p in me.polygons:
            p.use_smooth = True
        _base[mat.name] = me
    return link(bpy.data.objects.new('d', _base[mat.name]))

# ---- how dominoes really fall -------------------------------------------------
CON = lambda s=S, h=H, d=D: math.asin(min(0.95, (s - d) / h))

# the angle of a domino resting on the next one
def lean(nxt, s=S, h=H, d=D):
    return nxt + math.asin(max(-1, min(1, (s * math.cos(nxt) - d) / h)))

# one domino tipping by itself, from upright to `end`, in a chosen time
class Tip:
    def __init__(s, T, end, K=130.0, h=H, d=D):
        s.B = math.atan(d / h)
        (lo, hi) = (math.sqrt(2 * K * (1 - math.cos(s.B))) * 1.0000001, 900.0)
        for _ in range(60):
            mid = math.sqrt(lo * hi)
            if s.run(mid, end, K)[0][-1] > T:
                lo = mid
            else:
                hi = mid
        (s.t, s.a) = s.run(hi, end, K)
        k = T / max(1e-06, s.t[-1])
        s.t = [x * k for x in s.t]

    def run(s, w, end, K):
        t = [0.0]
        a = [0.0]
        dt = 0.0008
        while a[-1] < end and t[-1] < 4:
            w += K * math.sin(a[-1] - s.B) * dt
            a.append(a[-1] + w * dt)
            t.append(t[-1] + dt)
        return (t, a)

    def __call__(s, x):
        return float(np.interp(x, s.t, s.a))

_tips = {}

def tip(T, end, K, h, d):
    k = (round(T, 4), round(end, 3), K, h, d)
    if k not in _tips:
        _tips[k] = Tip(T, end, K, h, d)
    return _tips[k]

def camera(at, to, lens=85, f=4, focus=None, roll=0):
    c = bpy.data.cameras.new('cam')
    o = link(bpy.data.objects.new('cam', c))
    c.lens = lens
    c.clip_start = 0.004
    c.clip_end = 60
    c.dof.use_dof = True
    c.dof.aperture_fstop = f
    c.dof.aperture_blades = 0
    aim(o, at, to, roll)
    c.dof.focus_distance = (Vector(focus or to) - Vector(at)).length
    bpy.context.scene.camera = o
    return o

def aim(o, at, to, roll=0):
    d = Vector(to) - Vector(at)
    q = d.to_track_quat('-Z', 'Y')
    o.rotation_mode = 'QUATERNION'
    o.location = at
    o.rotation_quaternion = q @ Matrix.Rotation(roll, 4, 'Z').to_quaternion()

def spot(at, to, power, col=(1, 0.72, 0.42), size=60, blend=0.6, radius=0.03):
    l = bpy.data.lights.new('s', 'SPOT')
    l.energy = power
    l.color = col
    l.spot_size = math.radians(size)
    l.spot_blend = blend
    l.shadow_soft_size = radius
    o = link(bpy.data.objects.new('s', l))
    aim(o, at, to)
    return o

def area(at, to, power, col=(0.55, 0.7, 1), size=0.3, y=None):
    l = bpy.data.lights.new('a', 'AREA')
    l.energy = power
    l.color = col
    l.size = size
    if y:
        l.shape = 'RECTANGLE'
        l.size_y = y
    o = link(bpy.data.objects.new('a', l))
    aim(o, at, to)
    return o

def bokeh(n=60, seed=4, y=(2.2, 4.5), x=(-3, 3), z=(-0.2, 1.6), k=9, skip=()):
    rnd = random.Random(seed)
    me = None
    for i in range(n):
        bpy.ops.mesh.primitive_ico_sphere_add(
            subdivisions=1, radius=rnd.uniform(0.006, 0.016),
            location=(rnd.uniform(*x), rnd.uniform(*y), rnd.uniform(*z) ** 1 if True else 0)
        )
        o = bpy.context.object
        c = rnd.choice([(1, 0.62, 0.25), (1, 0.74, 0.42), (1, 0.5, 0.16), (0.7, 0.85, 1), (1, 0.85, 0.62)])
        m = emit('l%d' % i, c, k * rnd.uniform(0.4, 1.6))
        m.cycles.emission_sampling = 'NONE'
        o.data.materials.append(m)
        if i in skip:
            bpy.data.objects.remove(o)

def shoot(name, frame=None):
    s = bpy.context.scene
    if frame is not None:
        s.frame_set(int(frame), subframe=frame - int(frame))
    s.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)

# spin a profile of (radius,height) points
def lathe(name, prof, mat, seg=96, at=(0, 0, 0)):
    v = []
    f = []
    k = len(prof)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        v += [(r * math.cos(a), r * math.sin(a), z) for (r, z) in prof]
    for i in range(seg):
        for j in range(k - 1):
            (a, b) = (i * k + j, (i + 1) % seg * k + j)
            f.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.update()
    me.materials.append(mat)
    o = link(bpy.data.objects.new(name, me))
    o.location = at
    for p in me.polygons:
        p.use_smooth = True
    m = o.modifiers.new('e', 'EDGE_SPLIT')
    m.split_angle = math.radians(38)
    return o

def rod(name, a, b, r, mat, seg=20, r2=None):
    (a, b) = (Vector(a), Vector(b))
    L = (b - a).length
    o = lathe(name, [(0, 0), (r, 0), (r if r2 is None else r2, L), (0, L)], mat, seg)
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y')
    o.location = a
    return o

def empty(at=(0, 0, 0), parent=None):
    o = link(bpy.data.objects.new('e', None), parent)
    o.location = at
    return o

# a line of dominoes along a path, and when each one is struck
class Row:
    def __init__(s, h=H, d=D):
        s.d = []
        s.h = h
        s.t = d

    def add(s, x, y, phi, o, z=0):
        o.location = (x, y, z)
        o.rotation_mode = 'XYZ'
        s.d.append(dict(o=o, x=x, y=y, phi=phi))
        return s

    # ts[i]: domino i is struck; ts[-1]: the last one lands
    def times(s, ts, end=math.pi / 2, jit=0.012, seed=1, K=130.0):
        rnd = random.Random(seed)
        n = len(s.d)
        s.ts = ts
        s.end = end
        assert len(ts) == n + 1, (len(ts), n)
        for (i, a) in enumerate(s.d):
            a['phi'] += rnd.uniform(-jit, jit)
            if i + 1 < n:
                b = s.d[i + 1]
                a['s'] = min(s.h * 0.9, math.hypot(b['x'] - a['x'], b['y'] - a['y']))
        for (i, a) in enumerate(s.d):
            a['tip'] = tip(max(0.012, ts[i + 1] - ts[i]), CON(a['s'], s.h, s.t) if i + 1 < n else end, K, s.h, s.t)
        return s

    def angles(s, t):
        n = len(s.d)
        A = [0.0] * n
        k = -1
        for i in range(n):
            if t >= s.ts[i]:
                k = i
        if k < 0:
            return A
        A[k] = s.d[k]['tip'](t - s.ts[k])
        # it bounces once or twice
        if k == n - 1 and t > s.ts[n]:
            u = t - s.ts[n]
            A[k] = s.end - abs(math.sin(u * 30)) * math.exp(-u * 19) * 0.1
        for i in range(k - 1, -1, -1):
            A[i] = lean(A[i + 1], s.d[i]['s'], s.h, s.t)
        return A

    def pose(s, t):
        for (a, th) in zip(s.d, s.angles(t)):
            a['o'].rotation_euler = (0, th, a['phi'])

    def front(s, t):
        ts = s.ts
        i = max(0, min(len(ts) - 2, sum((1 for x in ts if x <= t)) - 1))
        return i + max(0, min(1, (t - ts[i]) / (ts[i + 1] - ts[i])))

# points every `step` along straights ('L',length) and bends (radius,degrees)
def track(x, y, h, *seg, step=S):
    P = []
    left = 0.0
    h = math.radians(h)
    for q in seg:
        L = q[1] if q[0] == 'L' else abs(math.radians(q[1])) * q[0]
        u = left
        while u <= L + 1e-09:
            if q[0] == 'L':
                P.append((x + math.cos(h) * u, y + math.sin(h) * u, h))
            else:
                r = q[0] * (1 if q[1] > 0 else -1)
                a = u / q[0] * (1 if q[1] > 0 else -1)
                P.append((x + r * (math.sin(h + a) - math.sin(h)), y - r * (math.cos(h + a) - math.cos(h)), h + a))
            u += step
        left = u - L
        if q[0] == 'L':
            x += math.cos(h) * L
            y += math.sin(h) * L
        else:
            r = q[0] * (1 if q[1] > 0 else -1)
            a = math.radians(q[1])
            (x, y, h) = (x + r * (math.sin(h + a) - math.sin(h)), y - r * (math.cos(h + a) - math.cos(h)), h + a)
    return P

smooth = lambda u: (lambda v: v * v * (3 - 2 * v))(max(0, min(1, u)))
clamp = lambda u: max(0.0, min(1.0, u))
mix = lambda a, b, u: tuple((p + (q - p) * u for (p, q) in zip(a, b)))

# one smooth curve through b
def bez(u, a, b, c):
    return tuple(((1 - u) ** 2 * p + 2 * u * (1 - u) * (2 * q - (p + r) / 2) + u * u * r for (
        p, q, r
    ) in zip(a, b, c)))

# a path through several points
def mixes(u, *k):
    n = len(k) - 1
    i = min(n - 1, int(clamp(u) * n))
    return mix(k[i], k[i + 1], smooth(clamp(u) * n - i))
