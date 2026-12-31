# The three apps, each a stage of the machine. Times are film seconds, taken from the orchestra's bars.
from opening import *
from props import *
B = json.load(open(os.path.join(HERE, 'beats.json')))

def bar(n, beat=1):
    return B[(n - 1) * 4 + beat - 1]

# bars 41-56
M2 = lambda n, b=1: bar(n, b) - 76.87
# bars 69-73 and the first stops
M3 = lambda n, b=1: bar(n, b) - 92.61
IV = lambda : plain('ivory', (0.82, 0.755, 0.62), 0.25, coat=0.4, sss=0.12, bump=0.05, scale=700)
INKM = lambda : plain('ink', (0.012, 0.011, 0.02), 0.95, spec=0.02)

def tint(n, c):
    return plain(n, c, 0.3, coat=0.22, sss=0.1, bump=0.05, scale=700)

def light(at=(0, 0), key=18, rim=3.4, fill=1.5, front=0.9):
    (x, y) = at
    spot((x - 0.34, y + 0.44, 0.46), (x, y, 0.01), key, size=58, blend=0.85, radius=0.028)
    area((x + 0.8, y + 0.85, 0.55), (x, y, 0), rim, size=0.55)
    area((x - 0.15, y - 0.9, 0.75), (x, y, 0.02), fill, (1, 0.74, 0.52), 0.7)
    area((x + 0.45, y - 0.55, 0.28), (x, y, 0.02), front * 0.35, (1, 0.8, 0.62), 0.35)
    bokeh(90, y=(2.0, 3.4), x=(-3.2, 3.2), z=(-0.25, 0.75), k=26)

class Set:
    def __init__(s):
        room()
        s.build()
        s.cam = camera((0, 0, 1), (0, 0, 0))

    def frame(s, n, t):
        s.pose(t)
        (p, to, L, f, fo) = getattr(s, n)(t)
        aim(s.cam, p, to)
        s.cam.data.lens = L
        s.cam.data.dof.aperture_fstop = f
        s.cam.data.dof.focus_distance = (Vector(fo or to) - Vector(p)).length

def letters(row, P, word, mat, ink, flip=False, at=0):
    for (i, (x, y, h)) in enumerate(P):
        ch = word[i - at] if 0 <= i - at < len(word) else ''
        m = mat(i) if callable(mat) else mat
        row.add(x, y, h, domino(m, ch, ink, flip=flip))

class Savvo(Set):
    X0 = 0.0459

    def build(s):
        ink = INKM()
        iv = IV()
        mt = tint('mint', (0.3, 0.7, 0.52))
        light((-0.02, 0), key=17, fill=2.4)
        s.row = Row()
        e = M2(44)
        q = (M2(44) - M2(43)) / 8
        P = track(-0.038 - 10 * S, 0, 0, ('L', 10 * S + 0.0001))
        letters(s.row, P, 'SAVVO', lambda i: iv if i < 4 else mt, ink, at=4)
        n = len(P)
        s.row.times(
            [e - q * 7 - 0.105 * (4 - i) for i in range(4)] + [e - q * (7 - i) for i in range(8)],
            end=math.radians(80.5)
        )
        (s.ph, s.scr) = phone(TEX + '/phone/001.jpg')
        s.ph.location = (s.X0, 0, 0)
        s.tap = e
        strips(('AN EXPENSE TRACKER', 'THAT FILLS ITSELF IN'), 0.007, at=(-0.149, -0.05))
        s.ball = ball()
        m = mug()
        m.location = (-0.26, 0.26, 0)
        s.buzz = M2(46)
        for y in (0.0105, -0.0105):
            p = pencil((0.62, 0.3, 0.022) if y > 0 else (0.03, 0.032, 0.085))
            p.rotation_euler = (math.pi / 2, 0, math.pi / 2)
            p.location = (0.15, -0.02 + y + (0.0037 if y > 0 else -0.0037), 0.0033)

    def pose(s, t):
        s.row.pose(t)
        u = t - s.tap
        k = math.exp(-u * 22) * math.sin(u * 70) if u > 0 else 0
        b = t - s.buzz
        z = math.sin(b * 2 * math.pi * 31) * 0.00028 * (1 if 0 < b < 0.42 else 0)
        s.ph.location = (s.X0 + k * 0.0011 + z, 0, 0)
        s.ph.rotation_euler = (0, -k * 0.01, z * 6)
        r = max(0, b - 0.1)
        x = 0.0922 + z * 0.7 + 0.075 * r * r / (r + 0.16) * 2.4
        s.ball.location = (x, -0.02, 0.0075)
        s.ball.rotation_euler = (0, (x - 0.0922) / 0.0075, 0)

    def picture(s, t):
        return (s.scr.img, TEX + '/phone/%03d.jpg' % max(1, min(120, round((t - 18.0) * 24) + 1)))

    def savvo1(s, t):
        u = smooth((t - M2(43)) / 1.8)
        return (
            mix((-0.124, -0.205, 0.2), (-0.092, -0.212, 0.196), u),
            mix((-0.106, -0.03, 0.004), (-0.08, -0.028, 0.004), u), 44, 12, (-0.1, -0.02, 0.012)
        )

    def savvo2(s, t):
        u = smooth((t - M2(44)) / 1.3)
        return (
            mix((-0.02, -0.262, 0.212), (-0.008, -0.246, 0.204), u),
            mix((-0.036, -0.024, 0), (-0.028, -0.022, 0), u), 42, 15, (s.X0 - 0.03, -0.03, 0.008)
        )

    def savvo3(s, t):
        u = smooth((t - 18.25) / 2.3)
        return (
            mix((s.X0 + 0.02, -0.12, 0.176), (s.X0 + 0.013, -0.104, 0.164), u),
            mix((s.X0 + 0.001, 0.0195, 0.006), (s.X0 + 0.001, 0.0215, 0.006), u), 50, 14, (s.X0, 0.02, 0.008)
        )

    def buzzed(s, t):
        x = s.ball.location.x
        u = smooth((t - s.buzz) / 1.5)
        return (
            (x + 0.07 + 0.02 * u, -0.105, 0.034), (x + 0.01 + 0.012 * u, -0.018, 0.01), 46, 7, (x, -0.0265, 0.0085)
        )

class Revivaa(Set):
    (PX, PY) = (-0.0, 0.032)
    IN = (0.044, 0.0)

    def build(s):
        light((0.02, 0), key=17, fill=2.4)
        s.hit = M2(49)
        s.shove = M2(48) - 0.42
        (s.page, s.ink) = passport(TEX + '/passport.png', TEX + '/seal.png', at=s.IN, size=0.0496, turn=0.16)
        s.page.location = (s.PX, s.PY, 0)
        s.st = rubber_stamp(TEX + '/relief.png')
        s.st.rotation_mode = 'QUATERNION'
        am = tint('amber', (0.86, 0.37, 0.028))
        s.row = Row()
        P = track(0.139, -0.008, -90, ('L', 0.012), (0.034, -90), ('L', 0.17))
        k = next((i for (i, p) in enumerate(P) if p[0] < 0.0585 and abs(p[2] + math.pi) < 0.02))
        P = P[:k + 7]
        letters(s.row, P, 'REVIVAA'[::-1], am, INKM(), flip=True, at=k)
        s.k = k
        q = (M2(50) - s.hit) / 8
        t0 = s.hit + 1.08
        ts = [t0 - 0.045 * (k - i) for i in range(k)] + [t0 + q * i for i in range(8)]
        s.row.times(ts)
        s.bump = ts[0]
        strips(('A SOCIAL NETWORK', 'FOR SIDE QUESTS'), 0.008, at=(-0.066, -0.078))
        s.bk = empty((-0.42, 0.3, 0))
        for b in (
            book(0.21, 0.15, 0.027, (0.016, 0.05, 0.045), 'MEETINGS THAT COULD HAVE BEEN EMAILS'),
            book(
                0.2, 0.142, 0.021, (0.17, 0.022, 0.018), 'QUARTERLY REPORT, VOL. 9', at=(0.005, 0.0, 0.027), rot=0.0
            ),
            book(0.198, 0.14, 0.024, (0.03, 0.032, 0.075), 'REPLY ALL: A MEMOIR', at=(0.006, 0.0, 0.048))
        ):
            b.parent = s.bk
        s.top = 0.072
        s.edge = (-0.42 + 0.105, 0.3)
        s.ball = ball()
        s.sun = area((0.1, -0.05, 0.03), (0.044, 0.03, 0.16), 0, (1, 0.74, 0.48), 0.12)
        area((-0.56, -0.16, 0.34), (-0.42, 0.22, 0.05), 3.0, (1, 0.76, 0.54), 0.3)
        s.lamp = lathe(
            'bulb', [(0, 0.52), (0.036, 0.52)], emit('bulb', (1, 0.6, 0.26), 9.0), 48, at=(-0.12, 0.15, 0)
        )
        lathe(
            'shade', [(0.04, 0.555), (0.066, 0.5), (0.068, 0.501), (0.042, 0.557)],
            plain('shade', (0.03, 0.045, 0.04), 0.4), 64, at=(-0.12, 0.15, 0)
        )
        box('ceiling', (5, 5, 0.02), (0, 0, 1.75), plain('ceiling', (0.3, 0.27, 0.25), 0.9), 0)
        spot((-0.25, 0.55, 0.6), (-0.35, 0.75, 1.75), 26, (1, 0.7, 0.42), 110, 1.0, 0.05)

    def lands(s):
        return Vector((s.PX + s.IN[0], s.PY + s.IN[1], 0.0053))

    def pose(s, t):
        s.row.pose(t)
        h = s.hit
        s.ink.outputs[0].default_value = 1.0 if t >= h - 0.01 else 0.0
        L = s.lands()
        rz = Matrix.Rotation(0.16, 4, 'Z').to_quaternion()
        (ex, ey) = s.edge
        s.sun.data.energy = 0
        # on the books, then nudged over the edge
        if t < M2(48):
            u = max(0, t - s.shove)
            x = min(0.012 + 0.1 * u, 0.06)
            fall = max(0, u - 0.2)
            s.st.location = (ex - 0.03 + x, ey - 0.02, s.top - 1.6 * fall * fall)
            s.st.rotation_quaternion = Matrix.Rotation(min(0.9, 1.1 * fall * 3), 4, 'Y').to_quaternion()
            bx = min(ex - 0.03 + x - 0.0268 - 0.0075, ex - 0.24 + 0.135 * max(0, t - M2(47) + 0.1) * 1.32)
            s.ball.location = (bx, ey - 0.02, s.top + 0.0075)
            s.ball.rotation_euler = (0, bx / 0.0075, 0)
            # falling towards us
        elif t < h:
            u = (t - M2(48)) / (h - M2(48))
            s.sun.data.energy = 0.3
            z = 0.205 * (1 - (0.36 * u + 0.64 * u ** 3.2))
            s.st.location = L + Vector((0, 0, z))
            s.st.rotation_quaternion = rz @ Matrix.Rotation(
                0.34 * (1 - u) ** 1.2, 4, 'X'
            ).to_quaternion() @ Matrix.Rotation(-0.22 * (1 - u), 4, 'Y').to_quaternion()
        else:
            # a hard landing, a hop, then it keels over to the right
            u = t - h
            a = max(0, u - 0.16)
            hop = 0.021 * math.sin(min(1, a / 0.34) * math.pi) if a > 0 else 0
            v = clamp((u - 0.3) / (s.bump - h - 0.3))
            th = math.radians(96) * v ** 2.1
            w = u - (s.bump - h)
            if w > 0:
                th -= 0.1 * abs(math.sin(w * 17)) * math.exp(-w * 9)
            px = 0.0265
            s.st.rotation_quaternion = Matrix.Rotation(th, 4, 'Y').to_quaternion() @ rz
            c = Vector((px, 0, 0))
            q = Matrix.Rotation(th, 3, 'Y')
            s.st.location = L + Vector((0, 0, hop)) + c - q @ c + Vector((0.018 * v, -0.004 * v, -0.005 * v))

    def nudge(s, t):
        u = smooth((t - M2(47)) / 1.5)
        (ex, ey) = s.edge
        return (
            mix((ex - 0.112, ey - 0.4, 0.128), (ex - 0.08, ey - 0.37, 0.118), u),
            mix((ex - 0.094, ey - 0.05, 0.052), (ex - 0.072, ey - 0.05, 0.052), u), 50, 10,
            (ex - 0.03, ey - 0.055, s.top)
        )

    def falling(s, t):
        L = s.lands()
        return ((L.x + 0.001, L.y - 0.0015, L.z + 0.004), (L.x, L.y, 0.4), 24, 5, tuple(s.st.location))

    def stamped(s, t):
        w = t - s.hit
        u = smooth((w - 0.35) / 1.7)
        k = math.exp(-w * 13) * math.sin(w * 95) * 0.0026
        p = mix((0.066, -0.104, 0.15), (0.012, -0.196, 0.262), u)
        return (
            (p[0] + k * 0.6, p[1], p[2] + k), mix((0.04, 0.02, 0.004), (0.012, -0.03, 0), u),
            mix((42, 0), (40, 0), u)[0], 14, mix((0.044, 0.02, 0.01), (0.012, -0.02, 0.005), u)
        )

class Kinplay(Set):
    R = 0.119

    def build(s):
        ink = INKM()
        li = tint('lilac', (0.4, 0.3, 0.96))
        light((0.0, 0.02), key=21, fill=2.6)
        s.set = M2(52)
        s.die = die(col=(0.36, 0.29, 0.86))
        s.die.rotation_mode = 'QUATERNION'
        R = s.R
        s.row = Row()
        P = [(-0.0262 - S * (7 - i), -R, 0) for i in range(8)]
        letters(s.row, P, 'KINPLAY', li, ink)
        q = (M2(53) - M2(52) - 0.05) / 8
        s.row.times([s.set + 0.05 + q * i for i in range(9)])
        s.kx = P[0][0]
        strips(('24 GAMES', 'FOR LONG EVENINGS'), 0.0084, at=(-0.074, 0.006))
        (w, h, d) = (0.064, 0.04, 0.0026)
        ed = plain('board', (0.8, 0.76, 0.68), 0.55)
        s.ring = Row(h, d)
        step = 0.026 / R
        for i in range(24):
            a = -math.pi / 2 + step * i
            o = slab(
                'card', w, h, d, 0.003, ed, 0.0004,
                top=picture('cv%d' % i, TEX + '/covers/%02d.png' % i, 0.3, 0.5).m
            )
            o.data.transform(Matrix((
                (0, 0, -1, 0), (-1, 0, 0, 0), (0, 1, 0, h / 2), (0, 0, 0, 1)
            )) @ Matrix.Translation((0, 0, -d)))
            s.ring.add(R * math.cos(a), R * math.sin(a), a + math.pi / 2, o)
        ts = []
        for b in (53, 54, 55):
            L = M2(b + 1) - M2(b)
            ts += [M2(b) + L * i / 8 for i in range(8)]
        s.wave = ts[0]
        s.ring.times(ts + [M2(56) + 0.1], jit=0.006)

    def pose(s, t):
        s.row.pose(t)
        s.ring.pose(t)
        T = s.set
        hops = [
            (T - 1.62, T - 0.86, 0.078), (T - 0.86, T - 0.42, 0.036), (T - 0.42, T - 0.14, 0.01),
            (T - 0.14, T, 0.0015)
        ]
        x1 = s.kx - 0.0075 - 0.0094
        x0 = x1 - 0.15
        z = 0
        for (a0, b0, hh) in hops:
            if a0 <= t < b0:
                v = (t - a0) / (b0 - a0)
                z = hh * 4 * v * (1 - v)
        u = clamp((t - (T - 1.62)) / 1.62)
        x = x0 + (x1 - x0) * (1 - (1 - u) ** 1.55)
        left = 1 - u
        q = Matrix.Rotation(0.22, 4, 'Z').to_quaternion() @ Matrix.Rotation(
            -6.0 * math.pi / 2 * left ** 1.35 * 1.5, 4, 'Y'
        ).to_quaternion() @ Matrix.Rotation(5.2 * left ** 1.7, 4, 'X').to_quaternion() @ Matrix.Rotation(1.9 * left ** 1.4, 4, 'Z').to_quaternion()
        s.die.rotation_quaternion = q
        M = q.to_matrix()
        half = 0.0064
        low = min(((M @ Vector((
            i * half, j * half, k * half
        ))).z for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)))
        s.die.location = (x, -s.R + 0.03 * left, z - low + 0.0026)

    def rolling(s, t):
        d = s.die.location
        u = smooth((t - (s.set - 1.45)) / 1.45)
        return (
            mix((s.kx - 0.115, -s.R - 0.15, 0.056), (s.kx - 0.045, -s.R - 0.15, 0.07), u),
            (d.x * 0.8 + (s.kx - 0.01) * 0.2 + 0.012, -s.R + 0.004, 0.012 + d.z * 0.66), 50, 6, tuple(d)
        )

    def named(s, t):
        u = 0.5 * smooth((t - s.set) / 1.64) + 0.5 * clamp((t - s.set) / 1.64)
        return (
            mix((s.kx + 0.045, -s.R - 0.215, 0.15), (s.kx + 0.082, -s.R - 0.238, 0.182), u),
            mix((s.kx + 0.052, -s.R + 0.004, 0.01), (s.kx + 0.088, -s.R + 0.013, 0.004), u), 45, 11,
            (s.kx + 0.06, -s.R - 0.012, 0.02)
        )

    def ringed(s, t):
        u = smooth((t - 31.05) / 3.1)
        w = clamp((t - M2(53)) / 5.6)
        return (
            bez(u, (s.kx + 0.082, -s.R - 0.238, 0.182), (-0.02, -0.235, 0.4), (0.0, -0.075, 0.735 - 0.025 * w)),
            bez(u, (s.kx + 0.088, -s.R + 0.013, 0.004), (-0.01, -0.03, 0), (-0.004, -0.006, 0)),
            mix((45, 0), (46, 0), u)[0], mix((11, 0), (16, 0), u)[0], None
        )
