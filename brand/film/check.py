# Looks for missing, broken, black or frozen frames. python check.py <frames dir> [first last]
import sys, subprocess, os, numpy as np
d = sys.argv[1]
(a, b) = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1477)
(W, H) = (160, 90)
have = [f for f in range(a, b) if os.path.exists(f'{d}/f{f:05d}.png')]
miss = [f for f in range(a, b) if f not in set(have)]
lst = f'{d}/list.txt'
open(lst, 'w').write(''.join((f"file 'f{f:05d}.png'\nduration 0.04\n" for f in have)))
r = subprocess.run(
    [
        'ffmpeg', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', f'scale={W}:{H}:flags=area',
        '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'
    ],
    capture_output=True
)
x = np.frombuffer(r.stdout, np.uint8).reshape(-1, H, W).astype(float)
n = min(len(x), len(have))
if r.stderr:
    print('ffmpeg:', r.stderr.decode()[:300])
g = lambda i, j: np.abs(x[i] - x[j]).mean()
bad = []
froz = []
for i in range(1, n - 1):
    (p, q, s) = (g(i, i - 1), g(i, i + 1), g(i - 1, i + 1))
    if min(p, q) > 2.5 and min(p, q) > 2.2 * max(s, 0.4):
        bad.append((have[i], round(p, 1), round(q, 1), round(s, 1)))
    if p < 0.004:
        froz.append(have[i])
dark = [have[i] for i in range(n) if x[i].mean() < 4]
runs = lambda L: [] if not L else [f'{r[0]}-{r[-1]}' if len(r) > 1 else str(r[0]) for r in np.split(
    np.array(L), np.where(np.diff(L) != 1)[0] + 1
)]
print(
    'frames', n, 'read of', b - a, '| missing', runs(miss) or 'none', '| odd one out', bad or 'none',
    '| identical to the one before', runs(froz) or 'none', '| nearly black', runs(dark) or 'none'
)
