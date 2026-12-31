# A few single frames, to look at. blender -b --factory-startup --python still.py -- <width> <samples> Set:shot@seconds,seconds/shot@seconds ...
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from night import *
a = sys.argv[sys.argv.index('--') + 1:]
(w, spp) = (int(a[0]), int(a[1]))
k = 0
PRE = os.environ.get('PRE', 's_')
for spec in a[2:]:
    (st, rest) = spec.split(':')
    reset(w, w * 9 // 16, spp)
    bpy.context.scene.render.use_motion_blur = False
    [d.clear() for d in (kit._F, kit._dom, kit._base, kit._tips)]
    o = globals()[st]()
    for one in rest.split('/'):
        (n, ts) = one.split('@')
        for t in ts.split(','):
            o.frame(n, float(t))
            if hasattr(o, 'picture'):
                (im, p) = o.picture(float(t))
                im.image.filepath = p
                im.image.reload()
            shoot(PRE + '%02d.png' % k)
            k += 1
print('SHEET', k)
