# From three apps to one missing piece, and the light at the end.
from apps import *
from animals import *
M4 = lambda x: x - 99.45

class Race(Set):
    """Three rows, three colours, side by side at full speed."""
    N = 74
    STEP = 0.029
    GAP = 0.062

    def build(s):
        s.rows = []
        s.t0 = M2(56) - 0.1
        s.x0 = -0.66
        for (j, (n, c)) in enumerate((
            ('mint', (0.3, 0.7, 0.52)), ('amber', (0.86, 0.37, 0.028)), ('lilac', (0.4, 0.3, 0.96))
        )):
            r = Row()
            m = tint(n, c)
            [r.add(s.x0 + S * i, (j - 1) * s.GAP, 0, fast(m)) for i in range(s.N)]
            r.times([s.t0 + (0.045, 0, 0.075)[j] + s.STEP * i for i in range(s.N + 1)], jit=0.014, seed=j)
            s.rows.append(r)
        for x in (-0.45, 0.05, 0.55):
            spot((x - 0.25, 0.5, 0.5), (x, 0.02, 0), 17, size=62, blend=0.9, radius=0.03)
        area((0, 1.0, 0.55), (0, 0, 0), 9, size=2.2, y=0.5)
        area((0, -0.9, 0.7), (0, 0, 0.02), 3.2, (1, 0.74, 0.52), 2.0, 0.5)
        bokeh(110, y=(1.8, 3.2), x=(-3.6, 3.2), z=(-0.25, 0.9), k=26)
        bokeh(70, seed=11, y=(-1.4, 1.7), x=(-3.6, -2.6), z=(-0.2, 0.8), k=22)

    def pose(s, t):
        [r.pose(t) for r in s.rows]
        s.xf = s.x0 + S * s.rows[1].front(t)

    def canyon(s, t):
        x = s.x0 + (t - s.t0) / s.STEP * S
        u = clamp((t - 35.12) / 1.4)
        c = s.x0 + 0.24 + 0.815 * u
        return ((c, 0.004, 0.092 - 0.012 * u), (c - 0.15 + 0.03 * u, 0, 0.004), 25, 9, (x + 0.02, 0, 0.04))

class Race2(Race):
    def build(s):
        super().build()
        s.t0 = 36.1
        [r.times(
            [s.t0 + (0.045, 0, 0.075)[j] + s.STEP * i for i in range(s.N + 1)], jit=0
        ) for (j, r) in enumerate(s.rows)]

    def beside(s, t):
        u = clamp((t - 36.52) / 1.42)
        c = s.x0 + (t - s.t0) / s.STEP * S + 0.095 - 0.185 * u
        return ((c + 0.05, -0.268, 0.06 + 0.022 * u), (c, -0.03, 0.02), 36, 8, (c, -s.GAP, 0.035))

def city(nx=78, ny=29, seed=5):
    """The mural, one letter per domino: s sky, b building, w c window lights, m moon, t star, 1 2 3 the three lights that stay on."""
    # g[0] is the top row
    rnd = random.Random(seed)
    g = [['s'] * nx for _ in range(ny)]
    for _ in range(26):
        (x, y) = (rnd.randrange(nx), rnd.randrange(0, 13))
        g[y][x] = 't'
    (ax, ay) = (0.0192, 0.0255)
    (cx, cy) = (17.5, 7.2)
    R = 0.118
    for y in range(ny):
        for x in range(nx):
            (dx, dy) = ((x - cx) * ax, (cy - y) * ay)
            if math.hypot(dx, dy) < R:
                g[y][x] = 'm' if math.hypot(dx - R * 0.42, dy - R * 0.4) > R * 0.86 else 's'
    B = [
        (0, 7, 11), (6, 6, 15), (12, 8, 9), (20, 5, 13), (25, 9, 18), (34, 6, 11), (39, 11, 22), (50, 6, 14),
        (55, 8, 17), (63, 5, 11), (67, 11, 20)
    ]
    for (x0, w, h) in B:
        for y in range(ny - h, ny):
            for x in range(x0, min(nx, x0 + w)):
                g[y][x] = 'b'
                if (x - x0) % 2 == 1 and x - x0 < w - 1 and ((y - (ny - h)) % 2 == 1) and (y < ny - 1):
                    g[y][x] = rnd.choice('wcbbbbb')
    for (k, (x, y)) in (('1', (27, 14)), ('2', (42, 9)), ('3', (70, 11))):
        for i in range(-1, 5):
            for j in range(-1, 4):
                g[y + j][min(nx - 1, x + i)] = k if 0 <= i < 4 and 0 <= j < 3 else 'b'
    return g

class Mural(Set):
    """Two thousand of them, and what they were hiding."""
    PY = 0.0255
    STEP = 0.025

    def build(s):
        g = city()
        (s.nx, s.ny) = (len(g[0]), len(g))
        C = dict(
            b=(0.0065, 0.0065, 0.013), w=(0.95, 0.5, 0.085), c=(0.92, 0.8, 0.55), m=(1, 0.66, 0.16),
            t=(0.9, 0.86, 0.76)
        )
        C.update({'1': (0.3, 0.78, 0.56), '2': (1, 0.42, 0.02), '3': (0.42, 0.32, 1.0)})
        mats = {k: tint('px' + k, v) for (k, v) in C.items()}
        sky = [tint('sky%d' % i, mix((0.014, 0.016, 0.085), (0.115, 0.062, 0.3), i / 9)) for i in range(10)]
        s.rows = []
        s.t0 = 37.8
        x0 = -(s.nx - 1) / 2 * S - 0.012
        ent = (5, 14, 23)
        lead = [tint('mint', (0.3, 0.7, 0.52)), tint('amber', (0.86, 0.37, 0.028)), tint('lilac', (0.4, 0.3, 0.96))]
        for y in range(s.ny):
            e = min(range(3), key=lambda k: abs(ent[k] - y))
            n = 9 if y in ent else 0
            r = Row()
            Y = ((s.ny - 1) / 2 - y) * s.PY
            for i in range(n):
                r.add(x0 - S * (n - i), Y, 0, fast(lead[e]))
            for x in range(s.nx):
                ch = g[y][x]
                r.add(x0 + S * x, Y, 0, fast(sky[min(9, int(y / 20 * 10))] if ch == 's' else mats[ch]))
            st = s.t0 + abs(ent[e] - y) * 0.04 + (0, 0.06, 0.03)[e] - n * s.STEP
            r.times([st + s.STEP * i for i in range(len(r.d) + 1)], jit=0.01, seed=y)
            s.rows.append(r)
        area((-0.9, 1.75, 1.0), (0, 0, 0), 92, (1, 0.82, 0.62), 0.6)
        area((1.7, 1.1, 0.8), (0, 0, 0), 30, size=0.9)
        area((-0.3, -2.0, 1.1), (0, 0, 0), 30, (1, 0.86, 0.72), 1.0)

    def pose(s, t):
        [r.pose(t) for r in s.rows]

    def mural(s, t):
        u = smooth((t - 37.94) / 2.25)
        w = clamp((t - 37.94) / 2.7)
        return (
            mix((-0.42, -0.3, 0.62), (0, -0.13, 1.6 - 0.05 * w), u), mix((-0.4, 0.0, 0), (0, -0.004, 0), u),
            mix((34, 0), (38, 0), u)[0], 22, None
        )

class Stop1(Set):
    """It leans. It thinks about it."""

    def build(s):
        light((0, 0), key=20, fill=2.4)
        iv = IV()
        s.a = domino(iv)
        s.a.location = (-0.0565, 0, 0)
        s.b = domino(iv)
        s.b.location = (0, 0, 0)
        s.c = domino(iv)
        s.c.location = (0.034, 0, 0)
        s.r = Row()
        [s.r.add(-0.0565 - S * (i + 1), 0.0, 0, domino(iv)) for i in range(4)][0]
        s.r.d.reverse()
        s.t0 = M3(73)

    def pose(s, t):
        s.r.times(
            [s.t0 - 0.3 + 0.055 * i for i in range(4)] + [s.t0 - 0.06], end=CON()
        ) if not hasattr(s.r, 'ts') else None
        s.r.pose(t)
        u = t - (s.t0 - 0.075)
        s.a.rotation_euler[1] = min(
            math.pi / 2, max(0, u / 0.075) ** 1.7 * math.pi / 2
        ) if u < 0.075 else math.pi / 2 - abs(math.sin((u - 0.075) * 30)) * math.exp(-(u - 0.075) * 19) * 0.08
        w = t - s.t0
        B = math.atan(D / H)
        s.b.rotation_euler[1] = 0 if w < 0 else B * (1 - math.exp(-w * 7.5)) * (1 + 0.0) + 0.03 * math.sin(w * 15) * math.exp(-w * 1.1) * (1 - math.exp(-w * 9)) - 0.004

    def teeter(s, t):
        u = (t - s.t0) / 1.14
        return ((0.03 - 0.008 * u, -0.205, 0.05), (0.006, 0, 0.0285), 62, 5.6, (0, -0.012, 0.03))

class Stop2(Set):
    """The ball runs out of ruler."""

    def build(s):
        light((0, 0), key=20, fill=2.8)
        b = book(
            0.17, 0.13, 0.03, (0.016, 0.05, 0.045), 'MEETINGS THAT COULD HAVE BEEN EMAILS', at=(-0.11, 0.02, 0)
        )
        wd = plain('ruler', (0.6, 0.39, 0.17), 0.35, coat=0.5, bump=0.12, scale=500)
        s.e = empty((-0.026, 0.0, 0.03))
        r = box('ruler', (0.15, 0.026, 0.0028), (-0.035, 0, 0), wd, 0.0004)
        r.parent = s.e
        ik = plain('marks', (0.03, 0.02, 0.015), 0.5)
        for i in range(74):
            k = box(
                'm', (0.00025, 0.0085 if i % 10 == 0 else 0.0062 if i % 5 == 0 else 0.0042, 4e-05),
                (0.038 - 0.002 * i, 0, 0.0028), ik, 0
            )
            k.location.y = -0.013 + (0.0085 if i % 10 == 0 else 0.0062 if i % 5 == 0 else 0.0042) / 2
            k.parent = s.e
        s.ball = ball()
        s.t0 = M3(73, 1) + 1.14

    def pose(s, t):
        w = t - s.t0
        x = 0.0345 - 0.085 * (1 - clamp((w + 0.1) / 0.36)) ** 2 + 0.0009 * math.sin(max(
            0, w - 0.26
        ) * 13) * math.exp(-max(0, w - 0.26) * 2.2)
        tilt = 0.03 * smooth((w + 0.05) / 0.3) + 0.01 * math.sin(max(
            0, w - 0.2
        ) * 17) * math.exp(-max(0, w - 0.2) * 3) * (1 if w > 0.2 else 0)
        s.e.rotation_euler[1] = tilt
        q = Matrix.Rotation(tilt, 3, 'Y')
        c = q @ Vector((x + 0.0, -0.0005, 0.0028 + 0.0075))
        s.ball.location = Vector(s.e.location) + c
        s.ball.rotation_euler = (0, x / 0.0075, 0)

    def edge(s, t):
        u = (t - s.t0) / 0.97
        return ((0.05 - 0.008 * u, -0.155, 0.062), (-0.004, 0, 0.033), 58, 5.6, tuple(s.ball.location))

class Stop3(Set):
    """A coin that will not make up its mind."""

    def build(s):
        light((0, 0), key=20, fill=2.4)
        g = plain('coin', (0.8, 0.52, 0.2), 0.2, metal=1, bump=0.1, scale=2200)
        s.e = empty()
        s.e.rotation_mode = 'QUATERNION'
        R = 0.0125
        prof = [
            (0, -0.0007), (R - 0.0022, -0.0007), (R - 0.0018, -0.0011), (R - 0.0003, -0.0011), (R, -0.0008),
            (R, 0.0008), (R - 0.0003, 0.0011), (R - 0.0018, 0.0011), (R - 0.0022, 0.0007), (0, 0.0007)
        ]
        c = lathe('coin', prof, g, 120)
        c.parent = s.e
        for sg in (1, -1):
            t = rupee(0.0118, g)
            t.rotation_euler = (0 if sg > 0 else math.pi, 0, 0)
            t.location = (0.0, 0.0, 0.00062 * sg)
            t.parent = s.e
        for i in range(72):
            a = 2 * math.pi * i / 72
            k = box('mill', (0.0003, 0.0004, 0.0017), (0, 0, -0.00085), g, 0)
            k.location = (R * math.cos(a), R * math.sin(a), -0.00085)
            k.rotation_euler[2] = a
            k.parent = s.e
        area((0.46, -0.13, 0.13), (0, -0.01, 0.012), 5.5, (1, 0.8, 0.55), 0.34)
        s.t0 = M3(73, 1) + 2.11
        iv = IV()
        [setattr(domino(iv), 'location', (0.04 + 0.0192 * i, 0.012, 0)) for i in range(4)]

    def pose(s, t):
        w = t - s.t0
        R = 0.0125
        d = 0.115 * (1 - clamp((w + 0.12) / 0.5)) ** 1.9
        x = 0.004 - d
        ln = 0.1 * math.sin(max(0, w) * 10.5) * math.exp(-w * 1.2 if w > 0 else 0) + 0.02
        yaw = 0.55 + 0.35 * clamp(w / 0.97)
        s.e.rotation_quaternion = Matrix.Rotation(yaw, 4, 'Z').to_quaternion() @ Matrix.Rotation(math.pi / 2 + ln, 4, 'X').to_quaternion() @ Matrix.Rotation(
            -(x - 0.004) / R * 1.0, 4, 'Z'
        ).to_quaternion()
        s.e.location = (x, -0.012 - d * 0.35, R * math.cos(ln) + 0.0007 * abs(math.sin(ln)))

    def coin(s, t):
        u = (t - s.t0) / 0.97
        return ((-0.008 + 0.01 * u, -0.128, 0.03), (0.008, 0, 0.0145), 62, 4.5, tuple(s.e.location))

class End(Set):
    """The last run, the hole in the line, a visitor, and the light."""
    XG = -0.0
    (LX, LY) = (0.33, 0.15)

    def build(s):
        bpy.data.objects['desk'].scale.y = 0.8
        bpy.data.objects['desk'].location = (0.15, -0.33, -0.03)
        (s.cat, s.eyes) = face()
        s.cut = 55.9
        iv = IV()
        ink = INKM()
        s.last = 47.28
        n = 16
        s.run = Row()
        [s.run.add(-0.0625 - S * (n - 1 - i), 0, 0, domino(iv)) for i in range(n)]
        (a, b) = (44.62, s.last - 0.145)
        s.run.times([a + (b - a) * (i / (n - 1)) ** 0.9 for i in range(n)] + [s.last], jit=0.016)
        s.idea = domino(iv, '', None)
        s.idea.rotation_mode = 'XYZ'
        tx = [text(x, 0.0082, ink, 'fig', 0.00022) for x in ('YOUR', 'IDEA')]
        for (i, t) in enumerate(tx):
            t.parent = s.idea
            t.rotation_mode = 'QUATERNION'
            t.matrix_local = Matrix((
                (0, -0.0, -1, -D), (-1, 0, 0, 0), (0, 1, 0, H - 0.0125 - 0.0095 * i), (0, 0, 0, 1)
            ))
        s.push = 53.0
        s.on = 53.67
        m = 8
        s.rest = Row()
        s.rest.add(s.XG + D / 2, 0, 0, s.idea)
        [s.rest.add(s.XG + 0.0245 + S * i, 0, 0, domino(iv)) for i in range(m)]
        k = (s.on - 0.05 - s.push - 0.1) / m
        s.rest.times(
            [s.push, s.push + 0.12] + [s.push + 0.12 + k * (i + 1) for i in range(m)], end=math.radians(63), jit=0.0
        )
        s.ix = s.XG + D / 2
        (s.sw, s.lv) = switch()
        s.sw.location = (s.XG + 0.0245 + S * (m - 1) + 0.051, 0, 0)
        s.sw.rotation_euler[2] = 0
        ck = plain('chalk', (0.86, 0.84, 0.78), 0.9, bump=0.8, scale=3500)
        rnd = random.Random(3)
        (w, h) = (0.0105, 0.0275)
        for (x0, y0, x1, y1) in (
            (-w / 2, -h / 2, w / 2, -h / 2), (w / 2, -h / 2, w / 2, h / 2), (w / 2, h / 2, -w / 2, h / 2),
            (-w / 2, h / 2, -w / 2, -h / 2)
        ):
            L = math.hypot(x1 - x0, y1 - y0)
            k = max(2, round(L / 0.0046))
            for i in range(k):
                c = (i + 0.5) / k
                q = box(
                    'ch', (L / k * 0.58, 0.0009, 5e-05),
                    (s.XG + x0 + (x1 - x0) * c + rnd.uniform(-0.0001, 0.0001), y0 + (y1 - y0) * c, 0), ck, 0
                )
                q.rotation_euler[2] = math.atan2(y1 - y0, x1 - x0) + rnd.uniform(-0.06, 0.06)
        sg = empty((-0.058, 0.043, 0))
        sg.rotation_euler[2] = 0.1
        box(
            'sign', (0.092, 0.013, 0.056), (0, 0, 0),
            plain('signwood', (0.3, 0.155, 0.065), 0.42, coat=0.15, bump=0.25, scale=420), 0.0016, seg=4
        ).parent = sg
        for (i, x) in enumerate(('YOUR IDEA', 'GOES HERE')):
            l = label(x, 0.0078)
            l.parent = sg
            l.rotation_euler = (math.pi / 2, (0.008, -0.01)[i], 0)
            l.location = (0, -0.0066, 0.044 - 0.0182 * i)
        (s.fl, s.glow) = flask()
        s.fl.location = (s.LX, s.LY, 0.0473)
        s.word = wordmark(0.33)
        s.word.location = (s.LX + 0.07 + 0.165, s.LY, 0.0004)
        cd = bpy.data.curves.new('cord', 'CURVE')
        cd.dimensions = '3D'
        sp = cd.splines.new('NURBS')
        pts = [
            (0.195, 0.022, 0.006), (0.2, 0.05, 0.0022), (0.225, 0.085, 0.0022), (0.262, 0.082, 0.0022),
            (0.285, 0.11, 0.0022), (0.3, 0.14, 0.006)
        ]
        sp.points.add(len(pts) - 1)
        sp.use_endpoint_u = True
        sp.order_u = 4
        for (q, p) in zip(sp.points, pts):
            q.co = (*p, 1)
        cd.bevel_depth = 0.0019
        cd.bevel_resolution = 4
        cd.materials.append(plain('cord', (0.3, 0.045, 0.03), 0.7, bump=0.6, scale=2400))
        link(bpy.data.objects.new('cord', cd))
        s.ask = strips(
            ('GOT AN APP IDEA?', 'BUILD IT WITH US,', 'ALL THE WAY TO', 'THE PLAY STORE.', 'AFTERHOURSLABS.SPACE'),
            0.0106, at=(s.LX + 0.064, 0.082), col=[(0.01, 0.01, 0.012)] * 4 + [(0.9, 0.42, 0.02)],
            ink=[(0.93, 0.92, 0.88)] * 4 + [(0.02, 0.016, 0.012)]
        )
        s.off = 60.95
        s.paw = paw()
        s.key = spot((-0.4, 0.44, 0.48), (-0.06, 0, 0.01), 16, size=62, blend=0.9, radius=0.028)
        s.key2 = spot((0.2, 0.62, 0.62), (s.LX + 0.1, 0.02, 0), 0, size=70, blend=0.9, radius=0.04)
        s.rim = area((0.6, 0.85, 0.55), (0.05, 0, 0), 5.0, size=0.55)
        s.front = area((s.LX - 0.02, -0.5, 0.3), (s.LX + 0.2, s.LY, 0.03), 0, (1, 0.8, 0.62), 0.35)
        s.sw0 = tuple(s.sw.location)
        s.pool = spot((-0.05, -0.3, 0.44), (-0.02, 0.012, 0.012), 6.0, (1, 0.8, 0.55), 25, 1.0, 0.02)
        s.fill = area((-0.1, -0.9, 0.75), (0.05, 0, 0.02), 2.0, (0.92, 0.84, 0.86), 0.7)
        # number 36 would sit right on the corner of the frame and flicker
        bokeh(120, y=(2.0, 3.4), x=(-3.2, 3.6), z=(-0.25, 0.95), k=26, skip=(36,))

    def pose(s, t):
        end = t >= s.cut
        s.run.pose(t)
        P = s.push
        s.rest.pose(t)
        u = smooth((t - 49.45) / 1.45)
        s.idea.location = (s.ix, 0.252 * (1 - u) if t < 50.95 else 0, -0.056 * (1 - smooth((t - 48.95) / 0.38)))
        s.idea.hide_render = t < 48.9
        for c in s.idea.children:
            c.hide_render = s.idea.hide_render
        if t < 50.95:
            s.idea.rotation_euler = (0, 0, 0.05 * math.sin(t * 9) * (1 - u))
        k = t - (s.on - 0.055)
        s.lv.rotation_euler[1] = (0.42 if t < s.off - 0.05 else 0.42 - 0.84 * min(
            1, (t - s.off + 0.05) / 0.05
        )) if t >= s.cut else -0.42 if k < 0 else -0.42 + 0.84 * min(1, k / 0.05) ** 1.5 if k < 0.05 else 0.42 - 0.05 * math.exp(-(k - 0.05) * 30) * math.sin((k - 0.05) * 90)
        g = t - s.on
        dark = t >= s.off
        s.key.data.color = (1, 0.72, 0.42)
        s.glow(0 if g < 0 or dark else 1.0 + 0.45 * math.exp(-g * 9) * math.cos(g * 42))
        up = 0 if g < 0 else smooth(g / 0.12 + 0.4)
        s.key2.data.energy = 0 if dark else 6 * up
        s.key.data.energy = 0 if dark else 16 + 1 * up
        s.front.data.energy = 0 if dark else (0.7 if end else 1.6) * up
        s.pool.data.energy = 6.0 if t < 53.2 else 0
        s.fill.data.energy = 0 if dark else 1.2 if end else 2.0
        s.rim.data.energy = 0.35 if dark else 1.3 if end else 1.1 if g >= 0 else 5.0
        for e in s.ask:
            for c in (e, *e.children):
                c.hide_render = t < s.cut
        s.fl.location = (s.LX - 0.002, 0.036, 0.0473) if end else (s.LX, s.LY, 0.0473)
        for c in s.word.children:
            c.hide_render = end
        bpy.data.objects['cord'].hide_render = end
        s.sw.location = (s.LX + 0.2, -0.084, 0) if end else s.sw0
        s.sw.rotation_euler[2] = 0.07 if end else 0
        # eyes behind the desk: first in the silence, then in the light of the lamp
        up = smooth((t - 48.3) / 0.42) * (1 - smooth((t - 52.2) / 0.3)) if t < 53.3125 else 1
        (hx, ha) = (0.03, 0.05) if t < 53.3125 else (s.LX + 0.3, -0.5)
        s.cat.location = (
            hx, 0.338,
            (-0.066 if t < 53.3125 else -0.036) + 0.07 * up + 0.0035 * math.sin(clamp((t - 48.72) / 0.5) * math.pi)
        )
        s.cat.rotation_euler = (
            -0.16 if t < 53.3125 else -0.05,
            0.1 * smooth((t - 49.0) / 0.4) * (1 - smooth((t - 50.9) / 0.4)) if t < 53.3125 else 0.04, ha
        )
        hid = end or t < 48.0
        for g in s.cat.children_recursive:
            g.hide_render = hid
        for q in s.eyes:
            q.rotation_euler = (0.22, 0, -0.1) if t < 53.3125 else (0.1, 0, -0.3)
        # the visitor: slides the piece in, goes away, comes back, and does what cats do
        b = s.ix - D / 2
        K = [
            (48.95, (b, 0.3, -0.04), 0), (49.35, (b, 0.287, 0.02), 0), (49.45, (b, 0.2855, 0.02), 0),
            (50.9, (b, 0.0335, 0.02), 0), (51.15, (b, 0.045, 0.034), 0.1), (51.7, (b, 0.23, 0.09), 0.2),
            (52.35, (b - 0.03, 0.2, 0.085), 0), (52.7, (b - 0.046, 0.03, 0.056), -0.1),
            (52.86, (b - 0.052, 0.022, 0.052), -0.2), (53.0, (b - 0.0265, 0.018, 0.043), 0.0),
            (53.12, (b + 0.004, 0.018, 0.036), 0.35), (53.35, (b + 0.004, 0.06, 0.06), 0.2),
            (53.9, (b - 0.01, 0.3, 0.12), 0), (54.0, (b, 0.9, 0.5), 0), (60.0, (s.LX + 0.6, 0.9, 0.5), 0),
            (60.02, (s.LX + 0.42, 0.03, 0.115), 0), (60.5, (s.LX + 0.247, -0.076, 0.062), 0),
            (60.7, (s.LX + 0.252, -0.075, 0.064), 0), (60.9, (s.LX + 0.232, -0.08, 0.05), 0),
            (60.97, (s.LX + 0.21, -0.082, 0.048), 0), (61.6, (s.LX + 0.21, -0.082, 0.048), 0)
        ]
        i = max(0, min(len(K) - 2, sum((1 for q in K if q[0] <= t)) - 1))
        (a, c) = (K[i], K[i + 1])
        v = clamp((t - a[0]) / (c[0] - a[0]))
        v = smooth(v) if K[i + 1][0] not in (53.0, 53.12, 60.97) else v
        s.paw.location = mix(a[1], c[1], v)
        s.paw.rotation_euler = (0, a[2] + (c[2] - a[2]) * v, -1.02 if end else 0)
        hidp = t < 48.93 or 53.66 < t < 60.01
        for g in s.paw.children_recursive:
            g.hide_render = hidp

    def run1(s, t):
        x = -0.0625 - S * 15 + S * sum((s.run.front(t + q / 40) for q in range(-10, 11))) / 21
        u = smooth((t - 45.2) / 2.0)
        return (
            mix((x + 0.045, -0.18, 0.06), (0.016, -0.232, 0.074), u),
            mix((x + 0.022, 0, 0.018), (-0.004, 0, 0.027), u), 44, 7,
            mix((x + 0.01, -0.012, 0.03), (-0.01, -0.004, 0.02), u)
        )

    def gap(s, t):
        u = smooth((t - 47.2) / 4.6)
        return (
            mix((0.016, -0.232, 0.074), (0.006, -0.206, 0.068), u), mix((-0.004, 0, 0.027), (-0.01, 0, 0.03), u),
            44, 8, (-0.01, -0.004, 0.02)
        )

    def tap(s, t):
        u = (t - 51.7) / 1.4
        return ((-0.082 + 0.006 * u, -0.128, 0.064), (0.006, 0.004, 0.027), 54, 6, (s.ix - D, -0.004, 0.034))

    def flip(s, t):
        u = clamp((t - 53.1) / 0.57)
        u = u * (2 - u) * 0.5 + smooth(u) * 0.5
        x = mix((0.03, 0), (0.15, 0), u)[0]
        return ((x + 0.01, -0.19, 0.07), (x + 0.035, 0.0, 0.022), 44, 8, (x + 0.03, -0.01, 0.03))

    def lamp(s, t):
        u = smooth((t - s.on) / 3.2)
        return (
            mix((s.LX + 0.14, -0.375, 0.088), (s.LX + 0.165, -0.43, 0.108), u),
            mix((s.LX + 0.158, s.LY, 0.064), (s.LX + 0.168, s.LY, 0.062), u), 37, 9,
            (s.LX + 0.05, s.LY - 0.02, 0.04)
        )

    def invite(s, t):
        u = smooth((t - s.cut) / 5.2)
        return (
            mix((s.LX + 0.11, -0.33, 0.3), (s.LX + 0.11, -0.314, 0.288), u),
            mix((s.LX + 0.119, 0.01, 0.01), (s.LX + 0.119, 0.009, 0.01), u), 43.5, 16, (s.LX + 0.13, 0.02, 0)
        )

class Watch(Set):
    """Somebody has been watching this whole time."""

    def build(s):
        bpy.data.objects['desk'].scale.y = 0.5
        bpy.data.objects['desk'].location = (0.15, -0.36, -0.03)
        (s.cat, s.eyes) = face()
        s.t0 = 40.55
        s.row = Row()
        m = tint('lilac', (0.4, 0.3, 0.96))
        [s.row.add(-0.26 + S * i, -0.085, 0, fast(m)) for i in range(28)]
        s.row.times([s.t0 - 0.1 + 0.034 * i for i in range(29)])
        area((0.45, 0.8, 0.42), (0, 0.06, 0.04), 9, size=0.45)
        area((-0.55, 0.65, 0.3), (0, 0.06, 0.04), 5, (1, 0.7, 0.42), 0.3)
        area((0.05, -0.75, 0.55), (0, 0.05, 0.03), 1.9, (1, 0.74, 0.52), 0.45)
        bokeh(90, y=(2.0, 3.4), x=(-3.2, 3.2), z=(-0.25, 0.95), k=26)

    def pose(s, t):
        s.row.pose(t)
        u = clamp((t - s.t0) / 0.84)
        up = smooth((t - s.t0 + 0.1) / 0.3)
        s.cat.location = (0.0, 0.07, -0.03 + 0.044 * up)
        a = -0.42 + 0.84 * u
        s.cat.rotation_euler = (-0.1, 0, a * 0.28)
        for e in s.eyes:
            e.rotation_euler = (0.1, 0, a * 0.62)

    def peek(s, t):
        u = (t - s.t0) / 0.84
        return ((0.0, -0.33 + 0.02 * u, 0.052), (0.0, 0.03, 0.031), 58, 5, (0, 0.036, 0.03))
