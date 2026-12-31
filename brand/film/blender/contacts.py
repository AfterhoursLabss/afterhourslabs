# Lists every moment something touches something, with where it is in the picture: [time, kind, pan -1..1, distance m, strength]
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from film import *
out = []
for name in dict.fromkeys((s[0] for s in SHOTS)):
    reset(320, 180, 1)
    [d.clear() for d in (kit._F, kit._dom, kit._base, kit._tips)]
    o = globals()[name]()
    rows = []
    for (k, v) in o.__dict__.items():
        if isinstance(v, Row):
            rows.append((k, v))
        elif isinstance(v, list) and v and isinstance(v[0], Row):
            rows += [(k + str(i), r) for (i, r) in enumerate(v)]
    for (st, n, t0, t1) in SHOTS:
        if st != name:
            continue
        cam = o.cam
        for (k, r) in rows:
            if not hasattr(r, 'ts') and hasattr(o, 'pose'):
                o.pose(t0)
        o.frame(n, t0)
        for (k, r) in rows:
            for (i, t) in enumerate(r.ts):
                if not t0 - 1e-06 <= t < t1:
                    continue
                if name not in ('Mural',) or i % 6 == 0:
                    if name != 'Mural' or k == 'rows0':
                        o.frame(n, t)
                    bpy.context.view_layer.update()
                a = r.d[min(i, len(r.d) - 1)]
                v = cam.matrix_world.inverted() @ Vector((a['x'], a['y'], 0.03))
                pan = max(-1, min(1, v.x / max(0.02, -v.z) * cam.data.lens / 18)) if v.z < 0 else 0
                out.append([
                    round(t, 4),
                    ('land' if i == len(r.d) else 'card' if k == 'ring' else 'start' if i == 0 else 'dom') + ':' + name + '.' + k,
                    round(pan, 2), round(v.length, 3), 0
                ])
json.dump(sorted(out), open(os.path.join(WORK, 'contacts.json'), 'w'))
print('EVENTS', len(out), flush=True)
