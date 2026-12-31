# Everything that stands on the desk, besides the dominoes.
from kit import *
import json

def outline(w, h, r, n=9):
    p = []
    for (cx, cy, a0) in (
        (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180),
        (w / 2 - r, -h / 2 + r, 270)
    ):
        for i in range(n):
            a = math.radians(a0 + 90 * i / (n - 1))
            p.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return p

def slab(name, w, h, t, r, mat, bev=0.0006, z=0, seg=3, top=None):
    """A rounded plate lying flat; top: another material for the upper face, with a picture filling it."""
    p = outline(w, h, r)
    n = len(p)
    me = bpy.data.meshes.new(name)
    me.from_pydata(
        [(x, y, z) for (x, y) in p] + [(x, y, z + t) for (x, y) in p], [],
        [
            tuple(range(n))[::-1], tuple(range(n, 2 * n))
        ] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    )
    me.update()
    me.materials.append(mat)
    o = link(bpy.data.objects.new(name, me))
    uv = me.uv_layers.new()
    for f in me.polygons:
        for li in f.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (v.x / w + 0.5, v.y / h + 0.5)
    if top:
        me.materials.append(top)
        me.polygons[1].material_index = 1
    return bevel(o, bev, seg) if bev else o

def picture(name, path, rough=0.35, coat=0, glow=0, alpha=False):
    n = N(name)
    im = n.add('TexImage', {}, image=bpy.data.images.load(path, check_existing=True))
    im.extension = 'EXTEND'
    if glow:
        n.set(
            Base_Color=(0.004, 0.004, 0.005), Emission_Color=im.outputs[0], Emission_Strength=glow, Roughness=rough
        )
    else:
        n.set(Base_Color=im.outputs[0], Roughness=rough, Coat_Weight=coat, Coat_Roughness=0.1)
    n.img = im
    return n

def phone(ui):
    met = plain('phone', (0.03, 0.031, 0.036), 0.3, metal=0.9)
    scr = picture('ui', ui, 0.05, glow=1.0)
    scr.b.inputs['Specular IOR Level'].default_value = 0.6
    scr.img.image.colorspace_settings.name = 'AgX Base sRGB'
    scr.set(
        Emission_Color=scr.add(
            'HueSaturation',
            {'Color': scr.add('Gamma', {0: scr.img.outputs[0], 1: 0.8}).outputs[0], 'Saturation': 0.96}
        ).outputs[0],
        Emission_Strength=0.18 ** 0.2 / 2 ** 0.28
    )
    blk = plain('bezel', (0.002, 0.002, 0.003), 0.05)
    o = slab('phone', 0.0768, 0.1655, 0.0082, 0.0118, met, 0.0024, seg=5)
    g = slab('glass', 0.0742, 0.1629, 0.0003, 0.0102, blk, 0, z=0.0082)
    g.parent = o
    s = slab('screen', 0.0718, 0.1596, 5e-05, 0.0088, blk, 0, z=0.00852, top=scr.m)
    s.parent = o
    c = lathe('cam', [(0, 0.0086), (0.0018, 0.0086)], blk, 24)
    c.location = (0, 0.0752, 0)
    c.parent = o
    return (o, scr)

def ball(r=0.0075, col=(0.62, 0.62, 0.64), rough=0.07):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r)
    o = bpy.context.object
    o.name = 'ball'
    n = N('steel').set(Base_Color=col, Metallic=1.0, Roughness=rough)
    t = n.add('TexNoise', {'Vector': n.add('TexCoord').outputs['Object'], 'Scale': 900.0, 'Detail': 3.0})
    n.set(Roughness=n.add(
        'MapRange',
        {'Value': t.outputs[0], 'From Min': 0.45, 'From Max': 0.75, 'To Min': rough * 0.6, 'To Max': rough * 3}
    ).outputs[0])
    o.data.materials.append(n.m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def pencil(col=(0.62, 0.3, 0.022), L=0.165):
    e = empty()
    pt = plain('paint', col, 0.28, coat=0.6)
    wd = plain('cedar', (0.55, 0.34, 0.19), 0.6, bump=0.2, scale=1500)
    gr = plain('lead', (0.02, 0.02, 0.022), 0.35)
    br = plain('ferrule', (0.62, 0.5, 0.27), 0.25, metal=1)
    er = plain('eraser', (0.62, 0.24, 0.24), 0.8)

    def part(prof, m, seg):
        o = lathe('p', prof, m, seg)
        o.parent = e
        return o

    a = part([(0, 0.022), (0.0037, 0.022), (0.0037, L), (0, L)], pt, 6)
    part([(0.0011, 0.0045), (0.0036, 0.0225)], wd, 24)
    part([(0.0001, 0), (0.0011, 0.0045)], gr, 16)
    part(
        [
            (0.0037, L - 0.0005), (0.0038, L), (0.0036, L + 0.003), (0.0038, L + 0.004), (0.0036, L + 0.009),
            (0.0038, L + 0.0105)
        ],
        br, 24
    )
    part([(0.0034, L + 0.01), (0.0034, L + 0.0165), (0.0028, L + 0.018), (0, L + 0.0182)], er, 24)
    return e

def book(w, h, t, col, title='', ink=CREAM, at=(0, 0, 0), rot=0):
    e = empty(at)
    e.rotation_euler[2] = rot
    cv = plain('cover' + title[:8], col, 0.55, bump=0.25, scale=2200)
    pg = N('pages')
    c = pg.add('TexCoord')
    m = pg.add('Mapping', {'Vector': c.outputs['Object']})
    m.inputs['Scale'].default_value = (2, 2, 5200)
    nz = pg.add('TexNoise', {'Vector': m.outputs[0], 'Scale': 1.0})
    pg.set(Base_Color=pg.ramp(nz.outputs[0], [(0.3, (0.42, 0.36, 0.26)), (0.6, (0.8, 0.73, 0.58))]), Roughness=0.8)
    for o in (
        box('b', (w, h, 0.0024), (0, 0, 0), cv, 0.0007), box('b', (w, h, 0.0024), (0, 0, t - 0.0024), cv, 0.0007),
        box('sp', (w, 0.003, t), (0, -h / 2 + 0.0015, 0), cv, 0.001),
        box('pg', (w - 0.007, h - 0.007, t - 0.0046), (0, 0.0012, 0.0023), pg.m, 0)
    ):
        o.parent = e
    if title:
        x = text(
            title, min(t * 0.46, 0.0085), plain('foil' + title[:6], ink, 0.4), 'fig', 0.0002, 5e-05, space=1.08
        )
        x.rotation_euler[0] = math.pi / 2
        x.location = (0, -h / 2 - 2e-05, t / 2)
        x.parent = e
    return e

def rubber_stamp(relief):
    e = empty()
    wd = plain('beech', (0.3, 0.135, 0.055), 0.3, coat=0.6, bump=0.1, scale=500)
    br = plain('brass', (0.72, 0.52, 0.22), 0.18, metal=1)
    rb = plain('rubber', (0.045, 0.018, 0.016), 0.6)
    for (prof, m) in (
        (
            [
                (0, 0.004), (0.0258, 0.004), (0.0268, 0.0052), (0.0268, 0.0165), (0.0256, 0.018), (0.011, 0.019),
                (0.0092, 0.0215)
            ],
            wd
        ),
        ([(0.0098, 0.0212), (0.0104, 0.0216), (0.0104, 0.0252), (0.0098, 0.0256)], br),
        (
            [
                (0.009, 0.0254), (0.0078, 0.03), (0.0076, 0.038), (0.0102, 0.048), (0.0142, 0.057),
                (0.0163, 0.0665), (0.0152, 0.076), (0.0108, 0.0826), (0.0045, 0.0852), (0, 0.0856)
            ],
            wd
        ),
        ([(0, 0.0012), (0.025, 0.0012), (0.0252, 0.0042), (0, 0.0042)], rb)
    ):
        lathe('st', prof, m, 96).parent = e
    n = N('relief')
    im = n.add('TexImage', {}, image=bpy.data.images.load(relief))
    f = n.ramp(im.outputs[0], [(0.35, (0, 0, 0)), (0.65, (1, 1, 1))])
    n.set(
        Base_Color=n.add('MixRGB', {0: f, 1: (0.05, 0.016, 0.014), 2: (0.8, 0.28, 0.012)}).outputs[0],
        Roughness=n.add('MapRange', {'Value': f, 'To Min': 0.6, 'To Max': 0.12}).outputs[0],
        Normal=n.add('Bump', {'Height': im.outputs[0], 'Strength': 1.0, 'Distance': 0.0016}).outputs[0]
    )
    me = bpy.data.meshes.new('face')
    k = 96
    me.from_pydata(
        [(
            0.0248 * math.cos(2 * math.pi * i / k), 0.0248 * math.sin(2 * math.pi * i / k), 0.0011
        ) for i in range(k)],
        [], [tuple(range(k))[::-1]]
    )
    uv = me.uv_layers.new()
    for li in me.polygons[0].loop_indices:
        v = me.vertices[me.loops[li].vertex_index].co
        uv.data[li].uv = (0.5 + v.x / 0.0496 * 0.985, 0.5 + v.y / 0.0496 * 0.985)
    me.materials.append(n.m)
    f = link(bpy.data.objects.new('face', me))
    f.parent = e
    return e

def passport(page, seal, at=(0.044, -0.004), size=0.047, turn=0.16):
    """An open booklet; ink is a node whose value (0..1) brings up the new stamp."""
    (W2, H2) = (0.176, 0.125)
    e = empty()
    lea = plain('leather', (0.4, 0.15, 0.012), 0.5, bump=0.5, scale=1600)
    b = slab('cover', W2 + 0.007, H2 + 0.007, 0.0022, 0.004, lea, 0.0007)
    b.parent = e
    (nx, ny) = (90, 8)
    prof = lambda x: 0.003 + 0.005 * (1 - math.exp(-abs(x) / 0.01)) * math.exp(-abs(x) / 0.055) + 0.0012
    v = [((x := ((i / nx - 0.5) * W2)), (j / ny - 0.5) * H2, prof(x)) for i in range(nx + 1) for j in range(ny + 1)]
    f = [(
        i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1
    ) for i in range(nx) for j in range(ny)]
    k = len(v)
    me = bpy.data.meshes.new('page')
    me.from_pydata(v, [], f)
    uv = me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth = True
        for li in p.loop_indices:
            q = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (q.x / W2 + 0.5, q.y / H2 + 0.5)
    n = N('page')
    im = n.add('TexImage', {}, image=bpy.data.images.load(page))
    c = n.add('TexCoord').outputs['Object']
    mp = n.add('Mapping', {'Vector': c}, vector_type='TEXTURE')
    mp.inputs['Location'].default_value = (at[0], at[1], 0)
    mp.inputs['Rotation'].default_value = (0, 0, turn)
    mp.inputs['Scale'].default_value = (size, size, 1)
    ad = n.add('VectorMath', {0: mp.outputs[0], 1: (0.5, 0.5, 0.0)}, operation='ADD')
    sl = n.add('TexImage', {'Vector': ad.outputs[0]}, image=bpy.data.images.load(seal))
    sl.extension = 'CLIP'
    ink = n.add('Value')
    ink.outputs[0].default_value = 1
    fac = n.add('Math', {0: sl.outputs[1], 1: ink.outputs[0]}, operation='MULTIPLY').outputs[0]
    col = n.add('MixRGB', {0: fac, 1: im.outputs[0], 2: (0.62, 0.165, 0.004)}).outputs[0]
    wet = n.add('MapRange', {'Value': fac, 'To Min': 0.72, 'To Max': 0.33}).outputs[0]
    n.set(Base_Color=col, Roughness=wet, Subsurface_Weight=0.05)
    t = n.add('TexNoise', {'Vector': c, 'Scale': 2600.0, 'Detail': 4.0})
    n.set(Normal=n.add('Bump', {'Height': t.outputs[0], 'Strength': 0.16, 'Distance': 0.0002}).outputs[0])
    me.materials.append(n.m)
    o = link(bpy.data.objects.new('page', me))
    o.parent = e
    pg = plain('edges', (0.74, 0.67, 0.52), 0.8)
    bl = box('block', (W2, H2, 0.0026), (0, 0, 0.002), pg, 0.0004)
    bl.parent = e
    return (e, ink)

def die(a=0.018, col=(0.42, 0.36, 0.8), pip=CREAM):
    o = box('die', (a, a, a), mat=plain('die', col, 0.16, coat=0.7, sss=0.15), bev=0.0026, origin=(0, 0, 0), seg=6)
    m = plain('pip', pip, 0.35)
    u = a * 0.262
    P = {
        1: [(0, 0)], 2: [(-u, -u), (u, u)], 3: [(-u, -u), (0, 0), (u, u)], 4: [(-u, -u), (u, u), (-u, u), (u, -u)],
        5: [(-u, -u), (u, u), (-u, u), (u, -u), (0, 0)], 6: [(-u, -u), (-u, 0), (-u, u), (u, -u), (u, 0), (u, u)]
    }
    F = {6: (0, 0, 1), 1: (0, 0, -1), 2: (0, -1, 0), 5: (0, 1, 0), 3: (1, 0, 0), 4: (-1, 0, 0)}
    for (k, nm) in F.items():
        q = Vector(nm).to_track_quat('Z', 'Y')
        for (x, y) in P[k]:
            d = lathe('pip', [(0, 0.00018), (a * 0.082, 0.00018), (a * 0.092, 0)], m, 28)
            d.parent = o
            d.rotation_mode = 'QUATERNION'
            d.rotation_quaternion = q
            d.location = q @ Vector((x, y, a / 2 - 4e-05))
    return o

def label(
    s, size=0.0062, col=(0.01, 0.01, 0.012), ink=(0.93, 0.92, 0.88), pitch=0.92, at=(0, 0, 0), rot=0, pad=2.0
):
    """Embossed label tape, the kind every lab sticks on everything."""
    e = empty(at)
    e.rotation_euler[2] = rot
    pw = size * pitch
    L = len(s) * pw + pad * size
    h = size * 1.95
    nx = 60
    v = []
    f = []
    for i in range(nx + 1):
        x = (i / nx - 0.5) * L
        d = max(0, abs(x) - L / 2 + size * 1.4) / (size * 1.4)
        z = 0.00022 + 0.0011 * d * d * (1 if x > 0 else 0.45)
        v += [(x, -h / 2, z), (x, -h / 2 + 0.0004, z + 0.00022), (x, h / 2 - 0.0004, z + 0.00022), (x, h / 2, z)]
    for i in range(nx):
        for j in range(3):
            f.append((i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j + 1, i * 4 + j + 1))
    me = bpy.data.meshes.new('tape')
    me.from_pydata(v, [], f)
    me.materials.append(plain('tape%d%.2f' % (len(s), col[0]), col, 0.42, bump=0.05, scale=600, spec=0.28))
    o = link(bpy.data.objects.new('tape', me))
    o.parent = e
    for p in me.polygons:
        p.use_smooth = True
    sd = o.modifiers.new('s', 'SOLIDIFY')
    sd.thickness = 0.00025
    m = plain('emboss%d%.2f' % (len(s), ink[0]), ink, 0.75, spec=0.12)
    rnd = random.Random(len(s))
    for (i, ch) in enumerate(s):
        if ch == ' ':
            continue
        t = text(ch, size * 1.36, m, 'fig', 0.00026 * size / 0.0062, 0.00022)
        t.data.bevel_depth = 0.00012
        t.data.bevel_resolution = 2
        t.location = ((i - (len(s) - 1) / 2) * pw, rnd.uniform(-0.00012, 0.00012) - 0.0001, 0.00046)
        t.rotation_euler[2] = rnd.uniform(-0.012, 0.012)
        t.parent = e
    return e

def strips(lines, size=0.0078, at=(0, 0), left=True, col=(0.01, 0.01, 0.012), ink=(0.93, 0.92, 0.88)):
    """Two or three short tapes, one under the other, stuck down by hand."""
    out = []
    for (i, s) in enumerate(lines):
        L = (len(s) * 0.92 + 2.0) * size
        out.append(label(
            s, size, col if not isinstance(col, list) else col[i], ink if not isinstance(ink, list) else ink[i],
            at=(at[0] + (L / 2 if left else 0) + (0, 0.0016, -0.0008, 0.001)[i % 4], at[1] - i * size * 2.3, 0),
            rot=(0.01, -0.008, 0.006, -0.01)[i % 4]
        ))
    return out

def switch():
    """A big old light switch on a wooden block. lever: angle -.42 (off) .. .42 (on)."""
    e = empty()
    wd = plain('oak', (0.22, 0.115, 0.05), 0.42, coat=0.2, bump=0.25, scale=420)
    br = plain('plate', (0.7, 0.51, 0.23), 0.24, metal=1, bump=0.08, scale=1800)
    bk = plain('bakelite', (0.018, 0.014, 0.012), 0.22, coat=0.5)
    box('blk', (0.062, 0.046, 0.018), (0, 0, 0), wd, 0.0022, seg=4).parent = e
    pl = slab('plate', 0.046, 0.034, 0.0014, 0.004, br, 0.0005, z=0.018)
    pl.parent = e
    lathe('collar', [(0.0085, 0.0194), (0.0085, 0.0222), (0.007, 0.0236), (0.0052, 0.0236)], bk, 48).parent = e
    for x in (-0.0185, 0.0185):
        s = lathe('screw', [(0, 0.0202), (0.002, 0.0202), (0.0024, 0.0194)], br, 24)
        s.location = (x, 0, 0)
        s.parent = e
    lv = empty((0, 0, 0.0215), e)
    lathe(
        'lever',
        [
            (0.0024, -0.002), (0.0026, 0.01), (0.004, 0.0225), (0.0046, 0.0258), (0.004, 0.0286), (0.0022, 0.03),
            (0, 0.0303)
        ],
        bk, 40
    ).parent = lv
    return (e, lv)

def flask(R=0.043):
    """The logo, as a lamp: round flask, violet liquid, a moon that lights up. glow(k) sets it, 0..1."""
    e = empty()
    hw = R * 0.323
    top = R * 1.89
    a0 = math.acos(hw / R)
    g = N('glass')
    g.set(Base_Color=(0.97, 0.98, 1.0), Roughness=0.0, Transmission_Weight=1.0, IOR=1.46)
    th = 0.0016

    def body(r, w, t0, close):
        s = [(
            r * math.cos(a), r * math.sin(a)
        ) for a in [-math.pi / 2 + (a0 * 1.0 + math.pi / 2) * i / 70 for i in range(71)]]
        return s + [(w + (s[-1][0] - w) * (1 - k / 6) ** 2, s[-1][1] + k * 0.0011) for k in range(1, 7)] + [(w, t0)]

    out = body(R, hw, top - 0.004, 0)
    inn = body(R - th, hw - th, top - 0.004, 0)
    lip = [
        (hw + 0.0006, top - 0.0035), (R * 0.55, top - 0.0028), (R * 0.58, top + 0.0002), (R * 0.58, top + 0.004),
        (R * 0.55, top + 0.0066), (hw - th + 0.001, top + 0.0066), (hw - th, top + 0.005)
    ]
    o = lathe('flask', out + lip + inn[::-1], g.m, 160)
    o.parent = e
    o.modifiers.clear()
    o.visible_shadow = False
    lv = R * 0.5
    ri = R - th - 0.00025
    ang = math.asin(lv / ri)
    prof = [(ri * math.cos(a), ri * math.sin(a)) for a in [-math.pi / 2 + (ang + math.pi / 2) * i / 60 for i in range(61)]] + [
        (ri * math.cos(ang) * 0.97, lv - 0.0004), (0, lv - 0.0006)
    ]
    lq = N('liquid').set(
        Base_Color=(0.3, 0.26, 0.86), Roughness=0.0, Transmission_Weight=1.0, IOR=1.33,
        Emission_Color=(0.13, 0.1, 0.55), Emission_Strength=0.0
    )
    l = lathe('liquid', prof, lq.m, 160)
    l.parent = e
    l.modifiers.clear()
    l.visible_shadow = False
    mn = N('moon').set(
        Base_Color=(0.75, 0.5, 0.18), Roughness=0.35, Emission_Color=(1, 0.46, 0.065), Emission_Strength=0.0
    )
    r1 = R * 0.46
    d = (R * 0.195, R * 0.21)
    r2 = R * 0.415
    pts = []
    for i in range(120):
        a = 2 * math.pi * i / 120
        p = (r1 * math.cos(a), r1 * math.sin(a))
        if math.hypot(p[0] - d[0], p[1] - d[1]) > r2:
            pts.append((a, p))
    a = [q[0] for q in pts]
    gap = max(range(len(a)), key=lambda i: (a[(i + 1) % len(a)] - a[i]) % (2 * math.pi))
    P = [q[1] for q in pts[gap + 1:] + pts[:gap + 1]]
    (s, t) = (P[-1], P[0])
    A = math.atan2(s[1] - d[1], s[0] - d[0])
    B = math.atan2(t[1] - d[1], t[0] - d[0])
    while B > A:
        B -= 2 * math.pi
    P += [(
        d[0] + r2 * math.cos(A + (B - A) * i / 50), d[1] + r2 * math.sin(A + (B - A) * i / 50)
    ) for i in range(1, 50)]
    c = bpy.data.curves.new('moon', 'CURVE')
    c.dimensions = '2D'
    sp = c.splines.new('POLY')
    sp.points.add(len(P) - 1)
    sp.use_cyclic_u = True
    for (q, w) in zip(sp.points, P):
        q.co = (w[0], w[1], 0, 1)
    c.extrude = 0.0032
    c.bevel_depth = 0.0014
    c.bevel_resolution = 4
    c.fill_mode = 'BOTH'
    c.materials.append(mn.m)
    m = link(bpy.data.objects.new('moon', c))
    m.rotation_euler = (math.pi / 2, 0, 0)
    m.location = (-R * 0.19, 0, -R * 0.11)
    m.parent = e
    st = N('spark').set(Base_Color=(0.9, 0.86, 0.78), Emission_Color=(1, 0.92, 0.75), Emission_Strength=0.0)
    for (x, z, r) in ((0.42, 0.15, 0.045), (0.19, -0.5, 0.036), (0.58, -0.27, 0.03)):
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=16, ring_count=8, radius=R * r, location=(R * x, R * -0.12, R * z)
        )
        q = bpy.context.object
        q.data.materials.append(st.m)
        q.parent = e
    bb = N('bubble').set(
        Base_Color=(1, 0.75, 0.35), Roughness=0.1, Emission_Color=(1, 0.6, 0.19), Emission_Strength=0.0
    )
    for (x, z, r) in ((-0.06, 0.8, 0.085), (0.09, 1.15, 0.062), (-0.03, 1.47, 0.04)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=R * r, location=(R * x, 0, R * z))
        q = bpy.context.object
        q.data.materials.append(bb.m)
        q.parent = e
    pl = bpy.data.lights.new('moonlight', 'POINT')
    pl.color = (1, 0.62, 0.25)
    pl.shadow_soft_size = 0.018
    pl.energy = 0
    po = link(bpy.data.objects.new('moonlight', pl), e)
    po.visible_camera = False
    po.visible_transmission = False
    po.visible_glossy = False
    po.location = (0, -0.002, R * 0.05)
    ck = plain('cork', (0.36, 0.21, 0.105), 0.85, bump=0.7, scale=900)
    lathe(
        'ring',
        [
            (R * 0.5, -R * 1.1), (R * 0.98, -R * 1.1), (R * 1.02, -R * 1.06), (R * 0.98, -R * 0.66),
            (R * 0.86, -R * 0.6), (R * 0.7, -R * 0.735), (R * 0.52, -R * 0.86)
        ],
        ck, 120
    ).parent = e

    def glow(k):
        mn.b.inputs['Emission Strength'].default_value = 1.15 * k
        lq.b.inputs['Emission Strength'].default_value = 0.34 * k
        st.b.inputs['Emission Strength'].default_value = 6 * k
        bb.b.inputs['Emission Strength'].default_value = 2.4 * k
        pl.energy = 1.15 * k

    glow(0)
    e.location = (0, 0, R * 1.1)
    return (e, glow)

def wordmark(width=0.3, deep=0.0042):
    P = json.load(open(os.path.join(TEX, 'wordmark.json')))
    x0 = min((p['bb'][0] for p in P))
    x1 = max((p['bb'][0] + p['bb'][2] for p in P))
    y1 = max((p['bb'][1] + p['bb'][3] for p in P))
    k = width / (x1 - x0)
    e = empty()
    for (i, p) in enumerate(P):
        c = bpy.data.curves.new('word', 'CURVE')
        c.dimensions = '2D'
        c.fill_mode = 'BOTH'
        c.extrude = deep / 2
        c.bevel_depth = 0.00035
        c.bevel_resolution = 2
        for r in p['rings']:
            s = c.splines.new('POLY')
            s.points.add(len(r) - 1)
            s.use_cyclic_u = True
            for (q, (x, y)) in zip(s.points, r):
                q.co = ((x - x0) * k - width / 2, (y1 - y) * k, 0, 1)
        c.materials.append(plain('word%d' % i, (0.86, 0.8, 0.68) if i == 0 else (1, 0.58, 0.17), 0.3, coat=0.4))
        o = link(bpy.data.objects.new('word', c))
        o.rotation_euler[0] = math.pi / 2
        o.parent = e
    return e

def rupee(h, mat, r=0.00055):
    """The rupee sign, drawn with a round pen (the font has no such letter)."""
    e = empty()
    bowl = [(0, 1), (0.26, 1)] + [(
        0.26 + 0.235 * math.sin(a), 0.775 + 0.225 * math.cos(a)
    ) for a in [math.pi * i / 12 for i in range(1, 12)]] + [(0.26, 0.55), (0, 0.55)]
    for P in ([(0, 1), (0.68, 1)], [(0, 0.76), (0.68, 0.76)], bowl, [(0.06, 0.55), (0.5, 0)]):
        c = bpy.data.curves.new('r', 'CURVE')
        c.dimensions = '3D'
        s = c.splines.new('POLY')
        s.points.add(len(P) - 1)
        for (q, (x, y)) in zip(s.points, P):
            q.co = ((x - 0.33) * h, (y - 0.5) * h, 0, 1)
        c.bevel_depth = r
        c.bevel_resolution = 4
        c.use_fill_caps = True
        c.materials.append(mat)
        link(bpy.data.objects.new('r', c), e)
    return e

def mug(col=(0.022, 0.022, 0.05)):
    m = plain('glaze', col, 0.18, coat=0.8, bump=0.04, scale=200)
    e = empty()
    lathe(
        'mug',
        [
            (0, 0.0), (0.034, 0), (0.038, 0.003), (0.04, 0.012), (0.04, 0.092), (0.039, 0.0945), (0.0372, 0.092),
            (0.0368, 0.01), (0, 0.008)
        ],
        m, 120
    ).parent = e
    c = bpy.data.curves.new('h', 'CURVE')
    c.dimensions = '3D'
    s = c.splines.new('NURBS')
    pts = [(0.038, 0.078), (0.058, 0.08), (0.07, 0.066), (0.07, 0.04), (0.06, 0.024), (0.038, 0.022)]
    s.points.add(len(pts) - 1)
    s.use_endpoint_u = True
    s.order_u = 4
    for (q, (x, z)) in zip(s.points, pts):
        q.co = (x, 0, z, 1)
    c.bevel_depth = 0.0052
    c.bevel_resolution = 6
    c.materials.append(m)
    link(bpy.data.objects.new('h', c), e)
    cf = plain('coffee', (0.018, 0.007, 0.003), 0.06)
    lathe('cf', [(0, 0.078), (0.0368, 0.078)], cf, 80).parent = e
    return e
