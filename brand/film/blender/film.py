# Renders the film. blender -b --factory-startup --python film.py -- <outdir> <width> <samples> <step> <set> [<set> ...]
# Frames that already exist are skipped, so it can be stopped and started again.
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from night import *
FPS = 24
SHOTS = [
    ('Opening', 'clock', 0, 4.2), ('Opening', 'toward', 4.2, 5.65), ('Opening', 'over', 5.65, 7.75),
    ('Opening', 'bend', 7.75, 9.45), ('Opening', 'above', 9.45, 12.81), ('Opening', 'race', 12.81, 13.87),
    ('Opening', 'build', 13.87, 15.77), ('Savvo', 'savvo1', 15.77, 17.43), ('Savvo', 'savvo2', 17.43, 18.25),
    ('Savvo', 'savvo3', 18.25, 20.58), ('Savvo', 'buzzed', 20.58, 22.09), ('Revivaa', 'nudge', 22.09, 23.6),
    ('Revivaa', 'falling', 23.6, 25.11), ('Revivaa', 'stamped', 25.11, 28.06), ('Kinplay', 'rolling', 28.06, 29.51),
    ('Kinplay', 'named', 29.51, 31.15), ('Kinplay', 'ringed', 31.15, 35.12), ('Race', 'canyon', 35.12, 36.52),
    ('Race2', 'beside', 36.52, 37.94), ('Mural', 'mural', 37.94, 40.55), ('Watch', 'peek', 40.55, 41.39),
    ('Stop1', 'teeter', 41.39, 42.53), ('Stop2', 'edge', 42.53, 43.5), ('Stop3', 'coin', 43.5, 44.47),
    ('End', 'run1', 44.47, 47.3), ('End', 'gap', 47.3, 51.7), ('End', 'tap', 51.7, 53.1),
    ('End', 'flip', 53.1, 53.67), ('End', 'lamp', 53.67, 55.9), ('End', 'invite', 55.9, 61.55)
]
if __name__ == '__main__':
    (out, w, spp, step) = ((a := sys.argv[sys.argv.index('--') + 1:])[0], int(a[1]), int(a[2]), int(a[3]))
    os.makedirs(out, exist_ok=True)
    for name in a[4:]:
        todo = [(n, f) for (st, n, t0, t1) in SHOTS if st == name for f in range(
            round(t0 * FPS), round(t1 * FPS)
        ) if f % step == 0 and (not os.path.exists(os.path.join(out, 'f%05d.png' % f)))]
        if not todo:
            continue
        # the small print on Savvo's screen needs more samples than anything else in the film
        reset(w, w * 9 // 16, spp * 2 if name == 'Savvo' else spp)
        [d.clear() for d in (kit._F, kit._dom, kit._base, kit._tips)]
        o = globals()[name]()
        s = bpy.context.scene
        s.render.motion_blur_shutter = 0.17 if name in ('Race', 'Race2') else 0.42
        now = [None]
        hid = {}
        t0 = time.time()
        if w < 1000:
            s.render.image_settings.color_depth = '8'

        def go(sc, dg=None):
            try:
                # what can be seen is decided once a frame: Cycles crashes if it changes while the shutter is open
                o.frame(now[0], sc.frame_current_final / FPS)
                if sc.frame_subframe == 0:
                    hid.clear()
                    hid.update(((b.name, b.hide_render) for b in bpy.data.objects))
                else:
                    for b in bpy.data.objects:
                        if b.name in hid and b.hide_render != hid[b.name]:
                            b.hide_render = hid[b.name]
            except Exception:
                import traceback
                traceback.print_exc()
                sys.stdout.flush()
                sys.stderr.flush()
                os._exit(3)

        bpy.app.handlers.frame_change_pre.clear()
        bpy.app.handlers.frame_change_pre.append(go)
        for (n, f) in todo:
            now[0] = n
            if hasattr(o, 'picture'):
                (im, p) = o.picture(f / FPS)
                im.image.filepath = p
                im.image.reload()
            s.frame_set(f)
            tmp = os.path.join(out, '.%s.png' % name)
            s.render.filepath = tmp
            try:
                bpy.ops.render.render(write_still=True)
            except RuntimeError as e:
                # out of graphics memory: render.sh starts it again
                print('Error: render stopped at', f, str(e)[:90], flush=True)
                os._exit(4)
            with open(tmp, 'rb') as h:
                h.seek(-12, 2)
                whole = b'IEND' in h.read()
            if not whole:
                print('Error: half a file at', f, flush=True)
                os._exit(5)
            os.replace(tmp, os.path.join(out, 'f%05d.png' % f))
        bpy.app.handlers.frame_change_pre.clear()
        print('DONE', name, len(todo), 'frames', round((time.time() - t0) / len(todo), 2), 's each', flush=True)
