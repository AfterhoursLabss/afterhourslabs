# The first sixteen seconds: a clock, three lines of dominoes, one light going out.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
# film second 0 is this second of the recording
REC = 1.05
A = lambda *r: [x - REC for x in r]
# the clock lies on its back, its 12 pointing right
C = (-0.6, 0.335)
R = 0.115
RX = C[0] + 0.1285
(Y1, G) = (0.15, 0.058)
TEXT = ('THE DAY JOB', 'ENDS AT SIX', 'THEN WE BUILD')

def lines(mat, ink):
    """Down from the clock, right along line 1, back along line 2, right again along line 3."""
    P = []
    r = G / 2
    ya = C[1]
    while ya > Y1 + 0.03:
        P.append((RX, ya, -math.pi / 2, '', 0))
        ya -= S
    for a in (22, 45, 68):
        b = math.radians(a)
        P.append((RX + 0.03 * (1 - math.cos(b)), Y1 + 0.03 - 0.03 * math.sin(b) + 0.0, -math.pi / 2 + b, '', 0))
    x = RX + 0.03 + S * 0.55
    one = len(P)
    for ch in TEXT[0]:
        P.append((x, Y1, 0, ch, 0))
        x += S

    def turn(x, y, way):
        for a in (24, 57, 90, 123, 156):
            b = math.radians(a)
            P.append((
                x + way * (S * 0.55 + r * math.sin(b)), y - r + r * math.cos(b), -b if way > 0 else math.pi + b, '',
                0
            ))

    xr = x - S
    turn(xr, Y1, 1)
    two = len(P)
    x = xr + S * 0.1
    for ch in TEXT[1][::-1]:
        P.append((x, Y1 - G, math.pi, ch, 1))
        x -= S
    xl = x + S
    turn(xl, Y1 - G, -1)
    three = len(P)
    x = xl - S * 0.1
    for ch in TEXT[2]:
        P.append((x, Y1 - 2 * G, 0, ch, 0))
        x += S
    for _ in range(5):
        P.append((x, Y1 - 2 * G, 0, '', 0))
        x += S
    row = Row()
    for (x, y, phi, ch, fl) in P:
        row.add(x, y, phi, domino(mat, ch, ink, flip=bool(fl)))
    k = 0.2115
    t1 = A(
        5.27, 5.52, 5.81, 6.16, 6.7, 6.99, 7.29, 7.82, 8.11, 8.42, 9.0, 9.29, 9.55, 9.86, 10.1, 10.42, 10.68, 10.96,
        11.21, 11.37, 11.53, 11.66, 11.79, 11.93, 12.07, 12.2, 12.34
    )
    lead = A(4.35, 4.64, 4.95)
    lead += [lead[-1] + (t1[0] - lead[-1]) * (i + 1) / (one - 2) for i in range(one - 3)]
    t3 = [12.39 + k * 0.2 * i for i in range(5)]
    t3 += [12.39 + k + k * i for i in range(13)]
    t3 += [t3[-1] + k * 0.5 * (i + 1) for i in range(6)]
    row.times(lead + t1 + t3)
    row.marks = (one, two, three)
    return row

def clock():
    blk = plain('black', (0.012, 0.012, 0.014), 0.32, coat=0.3)
    face = plain('face', (0.8, 0.79, 0.75), 0.5, bump=0.03)
    prt = plain('print', (0.015, 0.015, 0.018), 0.5)
    red = plain('red', (0.5, 0.014, 0.01), 0.3, coat=0.4)
    o = empty((*C, 0))
    o.rotation_euler = (0, 0, -math.pi / 2)

    def on(x):
        x.parent = o
        return x

    on(lathe(
        'rim',
        [
            (0, 0), (R - 0.004, 0), (R, 0.004), (R, 0.026), (R - 0.002, 0.028), (R - 0.007, 0.028),
            (R - 0.009, 0.026), (R - 0.01, 0.0225), (0, 0.0225)
        ],
        blk, 160
    ))
    on(lathe('dial', [(0, 0.0229), (R - 0.0102, 0.0229)], face, 160))
    for i in range(60):
        big = i % 5 == 0
        L = 0.0085 if big else 0.0045
        t = on(box('tick', (0.0017 if big else 0.0007, L, 0.00015), (0, 0, 0), prt, 0))
        a = -i * math.pi / 30
        rr = R - 0.0125 - L / 2
        t.location = (-math.sin(a) * rr, math.cos(a) * rr, 0.0229)
        t.rotation_euler = (0, 0, a)
    for i in range(1, 13):
        t = on(text(str(i), 0.0235, prt, 'fig', 0.0005, 3e-05))
        a = -i * math.pi / 6
        t.location = (-math.sin(a) * 0.0775, math.cos(a) * 0.0775, 0.023)
    t = on(text('DAY JOB', 0.008, prt, 'fig', 0.00012, 3e-05, space=1.12))
    t.location = (0, 0.04, 0.023)
    t = on(text('QUARTZ', 0.004, prt, 'fig', 3e-05, 3e-05, space=1.35))
    t.location = (0, 0.0325, 0.023)

    def hand(w0, w1, a, b, z, mat):
        me = bpy.data.meshes.new('h')
        me.from_pydata(
            [
                (-w0, a, z), (w0, a, z), (w1, b, z), (-w1, b, z), (-w0, a, z + 0.0006), (w0, a, z + 0.0006),
                (w1, b, z + 0.0006), (-w1, b, z + 0.0006)
            ],
            [], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        )
        me.materials.append(mat)
        h = on(link(bpy.data.objects.new('hand', me)))
        return h

    hr = hand(0.0036, 0.0024, -0.016, 0.052, 0.0265, blk)
    hr.rotation_euler[2] = math.pi + 0.0012
    mn = hand(0.0028, 0.0016, -0.018, 0.086, 0.0282, blk)
    mn.rotation_euler[2] = 0.004
    sec = on(empty())
    for q in (
        hand(0.0011, 0.0006, -0.028, 0.098, 0.0305, red),
        lathe('cap', [(0.0052, 0.0232), (0.0052, 0.0318), (0.0042, 0.0326), (0, 0.0326)], red, 40)
    ):
        q.parent = sec
    wd = plain('match', (0.62, 0.42, 0.22), 0.6, bump=0.12, scale=1500)
    hd = plain('tip', (0.4, 0.022, 0.014), 0.75, bump=0.5, scale=2600)
    m = box('match', (0.0022, 0.062, 0.0022), (0, 0.103, 0.0312), wd, 0.0002)
    m.parent = sec
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=0.0021, location=(0, 0.1345, 0.0323))
    h = bpy.context.object
    h.scale = (1, 1.55, 1)
    h.data.materials.append(hd)
    h.parent = sec
    for p in h.data.polygons:
        p.use_smooth = True
    tp = plain('tape', (0.74, 0.63, 0.42), 0.55, bump=0.25, scale=1200)
    for y in (0.0785, 0.0935):
        b = box('tape', (0.0046, 0.0075, 0.0034), (0, y, 0.0304), tp, 0.0007)
        b.parent = sec
        b.rotation_euler[2] = 0.12 if y < 0.09 else -0.09
    return sec

# three ticks, then six o'clock: a quartz step with a little shiver
def second(t):
    a = 57.0
    for (k, tk) in enumerate((0.3, 1.3, 2.3, 3.3)):
        u = t - tk + 0.035
        if u > 0:
            a += 1 - math.exp(-u * 95) * math.cos(u * 150) if u < 0.4 else 1
    # 56 -> 60
    return a - 1.0 + 0.0

def room():
    box('desk', (2.6, 1.5, 0.03), (0.15, 0.1, -0.03), walnut(), bev=0)

def night(k=1):
    spot((-0.66, 0.56, 0.46), (-0.36, 0.09, 0), 30 * k, size=56, blend=0.85, radius=0.028)
    area((0.55, 0.95, 0.55), (-0.3, 0.1, 0), 4.4, size=0.55)
    area((-0.2, -1.0, 0.7), (-0.3, 0.1, 0), 1.7, (1, 0.74, 0.52), 0.6)
    bokeh(90, y=(2.0, 3.4), x=(-3.2, 3.2), z=(-0.25, 0.75), k=26)
    bokeh(26, seed=9, y=(-3, -2.2), x=(-3, 2), z=(-0.2, 0.7), k=16)

def office():
    l = area((-0.25, -0.15, 1.25), (-0.4, 0.2, 0), 62, (0.86, 0.95, 1), 1.25, 0.5)
    return l

class Opening:
    def __init__(s):
        s.ivory = plain('ivory', (0.82, 0.755, 0.62), 0.25, coat=0.4, sss=0.12, bump=0.05, scale=700)
        s.ink = plain('ink', (0.012, 0.011, 0.02), 0.95, spec=0.02)
        room()
        s.row = lines(s.ivory, s.ink)
        (s.one, s.two, s.three) = s.row.marks
        s.sec = clock()
        night()
        s.of = office()
        s.d = s.row.d
        s.cam = camera((0, 0, 1), (0, 0, 0))

    def pose(s, t):
        s.row.pose(t)
        s.sec.rotation_euler[2] = -math.radians(6 * second(t))
        k = 1 if t < 3.31 else 0.3 if t < 3.345 else 0
        s.of.data.energy = 62 * k

    # where the falling edge is, as a smooth number
    def front(s, t):
        return s.row.front(t)

    def shot(s, n, t):
        """camera place, target, lens, f-stop, focus point and which dominoes are on set"""
        d = s.d
        X = lambda i: d[int(max(0, min(len(d) - 1, i)))]
        hide = lambda i: False
        if n == 'clock':
            u = smooth(t / 3.5)
            p = mix((C[0] - 0.15, C[1] + 0.034, 0.33), (C[0] - 0.046, C[1] + 0.008, 0.146), u)
            to = mix((C[0] + 0.018, C[1] + 0.004, 0.004), (C[0] + 0.09, C[1] - 0.018, 0.018), u)
            (L, f, fo) = (36, 14, mix((C[0] + 0.03, C[1], 0.026), (RX - 0.004, C[1] + 0.002, 0.036), u))
        elif n == 'toward':
            u = (t - 4.2) / 2.8
            x = d[s.one]['x'] - 0.012 + 0.062 * u
            p = (x + 0.15 - 0.05 * u, Y1 - 0.165, 0.078 + 0.012 * u)
            to = (x + 0.026, Y1 - 0.004, 0.02)
            (L, f, fo) = (58, 8, (d[s.one]['x'] + S * (s.front(t) - s.one) + 0.004, Y1 - 0.012, 0.036))
            hide = lambda i: i >= s.one + 15
        elif n == 'over':
            u = (t - 5.65) / 2.1
            x = d[s.one]['x'] + 0.048 + 0.12 * u
            p = (x - 0.105, Y1 - 0.12, 0.118 - 0.012 * u)
            to = (x + 0.018, Y1 - 0.006, 0.012)
            (L, f, fo) = (50, 9, (x + 0.0, Y1 - 0.01, 0.02))
        elif n == 'bend':
            u = (t - 7.75) / 1.7
            q = d[s.one + 13]
            p = mix((q['x'] + 0.115, q['y'] - 0.15, 0.044), (q['x'] + 0.165, q['y'] - 0.07, 0.066), u)
            to = (q['x'] - 0.03, q['y'] + 0.004, 0.02)
            (L, f, fo) = (58, 9, (q['x'], q['y'], 0.034))
            hide = lambda i: i >= s.two + 4
        elif n == 'above':
            u = smooth((t - 9.45) / 3.4)
            m = ((d[s.one]['x'] + d[s.one + 10]['x']) / 2 + 0.002, Y1 - G * 0.5)
            p = (m[0] + 0.004, m[1] - 0.02 - 0.012 * u, 0.395 + 0.03 * u)
            to = (m[0] + 0.004, m[1] - 0.002 - 0.004 * u, 0)
            (L, f, fo) = (50, 16, (m[0], m[1], 0.018))
        elif n == 'race':
            x = d[s.three]['x'] + S * (s.front(t) - s.three)
            p = (x + 0.075, Y1 - 2 * G - 0.15, 0.034)
            to = (x + 0.018, Y1 - 2 * G, 0.024)
            (L, f, fo) = (52, 8, (x + 0.01, Y1 - 2 * G - 0.012, 0.036))
        elif n == 'build':
            u = smooth((t - 13.87) / 1.7)
            m = ((d[s.one]['x'] + d[s.one + 12]['x']) / 2 + 0.004, Y1 - G)
            p = (m[0] + 0.004, m[1] - 0.035, 0.485 + 0.035 * u)
            to = (m[0] + 0.004, m[1] - 0.004, 0)
            (L, f, fo) = (50, 18, (m[0], m[1], 0.018))
        for (i, a) in enumerate(d):
            h = hide(i)
            for o in (a['o'], *a['o'].children):
                o.hide_render = h
        return (p, to, L, f, fo)

    def frame(s, n, t):
        s.pose(t)
        (p, to, L, f, fo) = s.shot(n, t)
        aim(s.cam, p, to)
        s.cam.data.lens = L
        s.cam.data.dof.aperture_fstop = f
        s.cam.data.dof.focus_distance = (Vector(fo) - Vector(p)).length

CUTS = [
    ('clock', 0, 4.2), ('toward', 4.2, 5.65), ('over', 5.65, 7.75), ('bend', 7.75, 9.45), ('above', 9.45, 12.81),
    ('race', 12.81, 13.87), ('build', 13.87, 15.77)
]
