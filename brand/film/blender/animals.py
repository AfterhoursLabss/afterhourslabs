# A black cat, in the pieces the film needs.
from kit import *

def blob(parts, voxel, smooth=14):
    """Melt a few balls and tubes into one skin. parts: (x,y,z,rx,ry,rz)"""
    vs = []
    fs = []
    for (x, y, z, a, b, c) in parts:
        k = len(vs)
        (n, m) = (24, 14)
        for i in range(m + 1):
            p = math.pi * i / m
            for j in range(n):
                q = 2 * math.pi * j / n
                vs.append((
                    x + a * math.sin(p) * math.cos(q), y + b * math.sin(p) * math.sin(q), z + c * math.cos(p)
                ))
        for i in range(m):
            for j in range(n):
                fs.append((
                    k + i * n + j, k + (i + 1) * n + j, k + (i + 1) * n + (j + 1) % n, k + i * n + (j + 1) % n
                ))
    me = bpy.data.meshes.new('b')
    me.from_pydata(vs, [], fs)
    o = link(bpy.data.objects.new('b', me))
    r = o.modifiers.new('r', 'REMESH')
    r.mode = 'VOXEL'
    r.voxel_size = voxel
    s = o.modifiers.new('s', 'SMOOTH')
    s.factor = 0.6
    s.iterations = smooth
    bpy.context.view_layer.update()
    out = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    for p in out.polygons:
        p.use_smooth = True
    return out

BLACK = (0.97, 0.35)

def hair(name, white=False):
    mt = bpy.data.materials.new(name)
    mt.use_nodes = True
    t = mt.node_tree
    h = t.nodes.new('ShaderNodeBsdfHairPrincipled')
    h.parametrization = 'COLOR' if white else 'MELANIN'
    if white:
        h.inputs['Color'].default_value = (0.82, 0.76, 0.68, 1)
    else:
        h.inputs['Melanin'].default_value = 0.97
        h.inputs['Melanin Redness'].default_value = 0.35
    h.inputs['Roughness'].default_value = 0.28
    h.inputs['Radial Roughness'].default_value = 0.45
    h.inputs['Random Roughness'].default_value = 0.3
    t.links.new(h.outputs[0], t.nodes['Material Output'].inputs[0])
    return mt

def furry(me, n, length, flow, width=8.5e-05, seed=1, lift=0.55, white=None, skip=None):
    """Comb thousands of hairs over a skin. length(p)->m, flow(p)->direction the coat lies in, white(p)->chance of a white hair, skip(p)->no hair here."""
    rng = np.random.default_rng(seed)
    me.calc_loop_triangles()
    V = np.array([v.co for v in me.vertices])
    Nn = np.array([v.normal for v in me.vertices])
    T = np.array([t.vertices for t in me.loop_triangles])
    A = V[T]
    ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1)
    k = rng.choice(len(T), n, p=ar / ar.sum())
    (u, v) = rng.random((2, n))
    f = u + v > 1
    (u[f], v[f]) = (1 - u[f], 1 - v[f])
    w = 1 - u - v
    P = A[k, 0] * w[:, None] + A[k, 1] * u[:, None] + A[k, 2] * v[:, None]
    N_ = Nn[T[k, 0]] * w[:, None] + Nn[T[k, 1]] * u[:, None] + Nn[T[k, 2]] * v[:, None]
    if skip is not None:
        q = ~skip(P)
        (P, N_) = (P[q], N_[q])
    n = len(P)
    N_ /= np.linalg.norm(N_, axis=1)[:, None]
    F = flow(P)
    F = F - N_ * (F * N_).sum(1)[:, None]
    F /= np.maximum(1e-06, np.linalg.norm(F, axis=1))[:, None]
    j = rng.normal(0, 0.16, (n, 3))
    d0 = N_ * lift + F * (1 - lift) + j * 0.6
    d0 /= np.linalg.norm(d0, axis=1)[:, None]
    d1 = N_ * lift * 0.25 + F + j
    d1 /= np.linalg.norm(d1, axis=1)[:, None]
    L = (length(P) * rng.uniform(0.65, 1.2, n))[:, None]
    m = 5
    q = np.linspace(0, 1, m)
    pts = np.stack([P + d0 * L * (x - 0.5 * x * x) + d1 * L * (0.5 * x * x) for x in q], 1)
    e = empty()
    pick = rng.random(n) < white(P) if white is not None else np.zeros(n, bool)
    for (nm, sel) in (('black', ~pick), ('white', pick)):
        z = int(sel.sum())
        if not z:
            continue
        c = bpy.data.hair_curves.new('fur')
        c.add_curves([m] * z)
        c.points.foreach_set('position', pts[sel].astype(np.float32).ravel())
        c.points.foreach_set('radius', np.tile(np.array([1, 0.95, 0.8, 0.5, 0.08], np.float32) * width, z))
        c.update_tag()
        c.materials.append(hair('fur' + nm, nm == 'white'))
        link(bpy.data.objects.new('fur', c), e)
    return e

def paw():
    """Front leg and white-mittened paw. The origin is the toes; the leg goes up and back (+y, +z)."""
    (dy, dz) = (0.8, 0.6)
    P = [(0, 0.004, 0.0035, 0.015, 0.015, 0.0108), (0, 0.018, 0.01, 0.0128, 0.014, 0.0118)]
    P += [(
        x, -0.014 + abs(x) * 0.36, -0.001, 0.0053, 0.009, 0.0076
    ) for x in (-0.0127, -0.0043, 0.0043, 0.0127)] + [(0, -0.004, 0.003, 0.0135, 0.0095, 0.0085)]
    for i in range(20):
        d = 0.022 + 0.0125 * i
        P.append((
            0, d * dy + 0.004, d * dz + 0.002, 0.0112 + 0.00036 * i, 0.0122 + 0.0004 * i, 0.0122 + 0.0004 * i
        ))
    me = blob(P, 0.0009, 5)
    sk = N('skin')
    c = sk.add('SeparateXYZ', {'Vector': sk.add('TexCoord').outputs['Object']})
    sk.set(
        Base_Color=sk.ramp(
            sk.add('MapRange', {'Value': c.outputs[1], 'From Min': 0.03, 'From Max': 0.04}).outputs[0],
            [(0, (0.5, 0.36, 0.31)), (1, (0.006, 0.006, 0.007))]
        ),
        Roughness=0.7
    )
    me.materials.clear()
    me.materials.append(sk.m)
    e = empty()
    link(bpy.data.objects.new('paw', me), e)

    def length(p):
        a = np.clip(p[:, 1] / 0.034, 0, 1)
        return 0.0018 + 0.0079 * a ** 1.3

    gaps = lambda p: np.zeros(len(p), bool)
    # the dark lines between the toes
    fl = lambda p: np.tile(np.array([0, -dy, -dz * 0.75]), (len(p), 1))
    cut = lambda p: sum((np.exp(-((p[:, 0] - g) / 0.0007) ** 2) for g in (
        -0.0085, 0, 0.0085
    ))) * (1 / (1 + np.exp((p[:, 1] + 0.001) / 0.0012)))
    wh = lambda p: 1 / (1 + np.exp((p[:, 1] - 0.04 + 0.006 * np.sin(p[:, 0] * 420)) / 0.0016)) * (1 - 0.72 * np.clip(
        cut(p), 0, 1
    ))
    furry(me, 60000, length, fl, white=wh).parent = e
    return e

def face(iris=(0.62, 0.44, 0.05)):
    """The top half of a cat, to peek over a desk with. Looks along -y. Returns (root, [eyes])."""
    P = [
        (0, 0, 0, 0.047, 0.043, 0.04), (0, 0.04, -0.03, 0.052, 0.05, 0.05),
        (0, -0.034, -0.015, 0.0185, 0.019, 0.0135)
    ] + [(s * 0.024, -0.017, -0.012, 0.023, 0.023, 0.0195) for s in (-1, 1)] + [(s * 0.019, -0.026, 0.0215, 0.015, 0.012, 0.0085) for s in (-1, 1)]
    for s in (-1, 1):
        for i in range(11):
            u = i / 10
            P.append((
                s * (0.029 + 0.0075 * u), 0.004 + 0.003 * u, 0.0245 + 0.039 * u, 0.0168 * (1 - u) ** 0.8 + 0.0016,
                0.0066 * (1 - u) + 0.0014, 0.0062
            ))
    me = blob(P, 0.0016, 6)
    sk = plain('catskin', (0.006, 0.006, 0.007), 0.7)
    me.materials.clear()
    me.materials.append(sk)
    e = empty()
    link(bpy.data.objects.new('head', me), e)
    E = [(s * 0.0195, -0.0352, 0.0035) for s in (-1, 1)]
    R = 0.0118

    def skip(p):
        z = np.zeros(len(p), bool)
        for (x, y, q) in E:
            z |= ((p[:, 0] - x) ** 2 + (p[:, 2] - q) ** 2 < (R * 0.93) ** 2) & (p[:, 1] < -0.012)
        z |= (np.abs(p[:, 0]) > 0.021) & (np.abs(np.abs(p[:, 0]) - 0.033) < 0.0085 * (1 - np.clip(
            (p[:, 2] - 0.026) / 0.036, 0, 1
        ))) & (p[:, 2] > 0.029) & (p[:, 1] < -0.0008)
        return z

    def fl(p):
        d = np.stack([p[:, 0] * 0.8, np.full(len(p), 0.03), (p[:, 2] - 0.0) * 0.55 + 0.004], 1)
        d[p[:, 2] > 0.03] = np.array([0, 0.2, 1.0])
        return d

    furry(
        me, 90000, lambda p: 0.0024 + 0.0062 * np.clip((p[:, 1] + 0.036) / 0.05, 0, 1), fl, width=7.5e-05, skip=skip
    ).parent = e
    ir = N('iris')
    c = ir.add('SeparateXYZ', {'Vector': ir.add('TexCoord').outputs['Object']})
    M = lambda op, x, y=0.0: ir.add('Math', {0: x, 1: y}, operation=op).outputs[0]
    r = M(
        'DIVIDE',
        M('SQRT', M('ADD', M('MULTIPLY', c.outputs[0], c.outputs[0]), M('MULTIPLY', c.outputs[2], c.outputs[2]))), R
    )
    ang = M('ARCTAN2', c.outputs[2], c.outputs[0])
    nz = ir.add(
        'TexNoise',
        {
            'Vector': ir.add('CombineXYZ', {0: M('MULTIPLY', ang, 7.0), 1: M('MULTIPLY', r, 1.4)}).outputs[0],
            'Scale': 3.0
        }
    ).outputs[0]
    rr = M('ADD', r, M('MULTIPLY', M('SUBTRACT', nz, 0.5), 0.1))
    col = ir.ramp(
        rr,
        [
            (0.5, (0.002, 0.002, 0.002)), (0.545, tuple((x * 0.55 for x in iris))), (0.7, iris),
            (0.86, (iris[0] * 0.55, iris[1] * 0.75, iris[2])), (0.93, (0.004, 0.004, 0.003))
        ]
    )
    ir.set(
        Base_Color=col, Roughness=0.12, Coat_Weight=1.0, Coat_Roughness=0.0, Emission_Color=col,
        Emission_Strength=0.4
    )
    eyes = []
    for (x, y, z) in E:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=R, location=(x, y, z))
        o = bpy.context.object
        o.data.materials.append(ir.m)
        o.parent = e
        eyes.append(o)
        [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    nm = plain('nose', (0.055, 0.02, 0.018), 0.45)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=0.0042, location=(0, -0.0525, -0.0095))
    n = bpy.context.object
    n.scale = (1.1, 0.7, 0.75)
    n.data.materials.append(nm)
    n.parent = e
    return (e, eyes)
