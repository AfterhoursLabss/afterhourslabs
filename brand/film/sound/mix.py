# The film's sound: a real orchestra and real objects, nothing synthesised. python mix.py <out.wav>
import subprocess, numpy as np, json, sys, os
WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work', '')
SR = 48000
LEN = 61.55
N = int(LEN * SR)
rng = np.random.default_rng(12)
FF = 'ffmpeg'

def load(f, ch=1):
    return np.frombuffer(
        subprocess.run(
            [FF, '-loglevel', 'error', '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'],
            capture_output=True
        ).stdout,
        np.float32
    ).reshape(-1, ch).astype(np.float64)

db = lambda v: 10 ** (v / 20)
_c = {}

def take(name, t, ms, pre=2, fade=None):
    """A piece of a recording: from just before a hit, for so many milliseconds, faded out, peak at 1."""
    k = (name, t, ms)
    if k not in _c:
        if name not in _c:
            _c[name] = load(WORK + 'sfx/' + name + '.wav')[:, 0]
        a = max(0, int((t - pre / 1000) * SR))
        x = _c[name][a:a + int(ms / 1000 * SR)].copy()
        f = int((fade or ms * 0.45) / 1000 * SR)
        f = min(f, len(x))
        x[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
        h = int(0.0008 * SR)
        x[:h] *= np.linspace(0, 1, h)
        _c[k] = x / max(1e-06, np.abs(x).max())
    return _c[k]

def pitch(x, r):
    return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x) if abs(r - 1) > 0.0001 else x

def band(x, lo=None, hi=None):
    X = np.fft.rfft(x, len(x) + 4096)
    f = np.fft.rfftfreq(len(x) + 4096, 1 / SR)
    g = np.ones_like(f)
    if lo:
        g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4)
    if hi:
        g *= 1 / np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(X * g)[:len(x)]

# wet: what the room hears
dry = np.zeros((N + SR * 3, 2))
wet = np.zeros((N + SR * 3, 2))

def put(x, t, gain, pan=0.0, send=0.35):
    i = int(round(t * SR))
    if i < 0:
        x = x[-i:]
        i = 0
    n = min(len(x), len(dry) - i)
    if n <= 0:
        return
    a = (max(-1, min(1, pan)) * 0.75 + 1) * np.pi / 4
    s = x[:n] * db(gain)
    dry[i:i + n, 0] += s * np.cos(a) * 1.414
    dry[i:i + n, 1] += s * np.sin(a) * 1.414
    wet[i:i + n, 0] += s * send
    wet[i:i + n, 1] += s * send

# ---- the box of sounds
CLICK = [('R22-29', t, ms) for (t, ms) in (
    (0.943, 70), (12.026, 60), (17.103, 70), (21.458, 60), (30.912, 70), (46.553, 70), (29.337, 90), (39.47, 90),
    (33.78, 80), (3.663, 100)
)]
BODY = [('R22-35', t, ms) for (t, ms) in (
    (48.763, 110), (56.027, 120), (51.091, 120), (60.047, 130), (62.76, 110), (4.209, 130), (59.644, 140),
    (57.476, 140), (56.652, 140), (72.299, 140)
)]
CARD = [('R17-43', t, ms) for (t, ms) in (
    (16.553, 70), (54.694, 80), (58.084, 110), (55.546, 110), (11.942, 110), (60.058, 40)
)]
FLAT = [('R22-35', t, ms) for (t, ms) in ((2.384, 260), (22.115, 280), (24.416, 240), (37.846, 260))]
pick = lambda L: take(*L[rng.integers(len(L))])

def domino_(t, g, pan=0, bright=1.0, body=1.0, send=0.35):
    r = rng.uniform(0.93, 1.1)
    put(pitch(pick(CLICK), r * 1.02), t, g + rng.uniform(-1.6, 1.0) - (1 - bright) * 8, pan, send)
    put(
        pitch(pick(BODY), rng.uniform(1.05, 1.28)), t + 0.0006, g - 9 + rng.uniform(-1.5, 1.5) + (body - 1) * 6,
        pan, send
    )

# ---- everything the dominoes do, from the animation itself
EV = json.load(open(WORK + 'contacts.json'))
G = dict(
    Opening=-14.5, Savvo=-13.5, Revivaa=-15, Kinplay=-14, Race=-23, Race2=-23, Mural=-30, Watch=-22, Stop1=-14,
    Stop2=-20, Stop3=-20, End=-12
)
for (t, k, pan, dist, _) in EV:
    (kind, src) = k.split(':')
    st = src.split('.')[0]
    g = G[st]
    if t < 4.6 and st == 'Opening':
        g += 0
    if st == 'End':
        g += 0 if t < 47 else 2
    if kind == 'start':
        if st in ('Race', 'Race2', 'Mural', 'Watch'):
            continue
        g -= 4
    if kind == 'card':
        put(pitch(pick(CARD), rng.uniform(0.95, 1.2)), t, g - 1, pan)
        put(pitch(pick(CLICK), rng.uniform(0.8, 0.95)), t, g - 9, pan)
        continue
    if kind == 'land':
        if st == 'End' and 47 < t < 48:
            continue
        put(pitch(pick(FLAT), rng.uniform(1.0, 1.15)), t, g - 1, pan)
        continue
    domino_(t, g, pan, bright=1.0 if st not in ('Mural', 'Watch') else 0.8)
# ---- 0  the office, the clock, the switch
room = load(WORK + 'sfx/AMBOffc-Movement.wav')[:, 0]
a = room[int(2 * SR):int(5.5 * SR)].copy()
a[:4800] *= np.linspace(0, 1, 4800)
a = a[:int(3.31 * SR)]
a[-240:] *= np.linspace(1, 0, 240)
put(a / np.abs(a).max(), 0, -27, 0, 0)
for (i, t) in enumerate((0.285, 1.285, 2.285, 3.285)):
    put(band(pitch(take('MECHLock', 22.732 if i % 2 else 16.45, 60), 0.86), 500, 5200), t, -15, -0.12, 0.5)
for (t, s, g) in ((3.305, 4.447, -7), (3.335, 2.281, -11)):
    put(pitch(take('MECHSwtch', s, 260), 0.8), t, g, 0.2, 0.7)
# ---- 1  Savvo: tap, a counter, a buzz, a ball
put(take('R28-32', 12.92, 240), 17.43, -10, 0.25)
put(pitch(take('R19-09', 7.703, 220), 1.1), 17.43, -10, 0.25)
w = load(WORK + 'sfx/GAMECas-Wheel.wav')[:, 0]
w = band(w[int(1.0 * SR):int(1.62 * SR)].copy(), 700, 9000)
w[-7000:] *= np.linspace(1, 0, 7000)
w[:700] *= np.linspace(0, 1, 700)
put(pitch(w / np.abs(w).max(), 1.25), 18.84, -17, 0, 0.2)
bz = load(WORK + 'sfx/G32-17.wav')[:, 0][int(9.0 * SR):int(9.6 * SR)]
bz = band(bz / np.abs(bz).max(), 110, 1500)
for (t, d) in ((20.58, 0.17), (20.83, 0.17)):
    s = pitch(bz, 1.32)[:int(d * SR)].copy()
    e = np.minimum(1, np.minimum(np.arange(len(s)) / 300, (len(s) - np.arange(len(s))) / 900))
    s = s * e * (1 + 0.35 * np.sin(2 * np.pi * 31 * np.arange(len(s)) / SR))
    put(s / np.abs(s).max(), t, -10, -0.1, 0.4)
dr = load(WORK + 'sfx/R22-37.wav')[:, 0]
roll = band(dr[int(8.0 * SR):int(9.9 * SR)].copy(), 260, 3200)
roll /= np.abs(roll).max()
e = np.interp(np.arange(len(roll)), [0, 0.25 * SR, 1.3 * SR, 1.5 * SR, len(roll)], [0, 0.7, 1, 0, 0])
put(pitch(roll * e, 1.35), 20.72, -20, 0, 0.3)
put(pitch(roll * e, 1.5), 22.1, -22, -0.2, 0.3)
# ---- 2  Revivaa: the ball meets the stamp, the stamp meets the page
put(take('R17-44', 2.177, 240), 23.18, -13, 0.1)
put(pitch(take('R19-09', 18.622, 140), 0.9), 23.2, -15, 0.1)
HIT = 25.11
for (s, g, r) in (
    (('R22-37', 0.095, 700), -9, 0.92), (('R19-09', 3.999, 420), -8.5, 0.86), (('R22-29', 71.998, 600), -12, 0.9),
    (('R22-35', 8.425, 300), -11, 1.0)
):
    put(pitch(take(*s), r), HIT, g, 0, 0.6)
put(take('R19-10', 12.0, 160), HIT + 0.004, -13)
put(pitch(take('R19-09', 15.05, 150), 0.8), HIT + 0.5, -15, 0.1)
put(pitch(take('R12-47', 0.552, 160), 0.9), HIT + 0.74, -13, 0.3)
# ---- 3  Kinplay: a die on wood
for (t, g) in ((28.65, -9), (29.09, -12), (29.37, -16), (29.505, -13)):
    put(pitch(take('R19-09', 18.622, 130), rng.uniform(1.25, 1.5)), t, g, -0.2)
    put(pitch(take('R17-44', 2.177, 90), rng.uniform(1.05, 1.2)), t, g - 8, -0.2)
# ---- 4  three near misses
put(pitch(take(*FLAT[1]), 0.95), 41.39, -9, -0.2, 0.6)
put(pitch(take(*CLICK[2]), 0.9), 41.395, -10, 0, 0.6)
roll2 = pitch(roll[:int(0.5 * SR)], 1.4) * np.interp(
    np.arange(len(pitch(roll[:int(0.5 * SR)], 1.4))), [0, 3000, 14000, 17000], [0, 1, 0.6, 0]
)
put(roll2, 42.44, -17, -0.1, 0.4)
put(pitch(take('R19-09', 18.622, 140), 1.1), 42.8, -14, 0.1, 0.6)
put(take('R15-81', 2.82, 600), 43.46, -12, -0.1, 0.5)
put(pitch(take('R28-32', 16.339, 160), 1.1), 43.77, -19, 0, 0.5)
# ---- 5  the last one, the hole, the visitor
for (s, g, r) in (
    (('R22-35', 2.384, 500), -6.5, 0.88), (('R19-09', 26.364, 500), -10, 0.92), (('R22-29', 38.957, 300), -13, 0.9)
):
    put(pitch(take(*s), r), 47.28, g, -0.1, 0.9)
for t in (48.285, 49.285, 50.285, 51.285, 52.285):
    put(band(pitch(take('MECHLock', 22.732, 60), 0.86), 500, 4200), t, -27, 0.3, 1.2)
cr = load(WORK + 'sfx/R01-49.wav')[:, 0]
cr = band(cr[int(1 * SR):int(8.4 * SR)].copy(), 900, None)
cr /= np.abs(cr).max()
e = np.interp(np.arange(len(cr)), [0, 0.5 * SR, 5.0 * SR, 5.7 * SR, len(cr)], [0, 1, 1, 0, 0])
put(cr * e, 47.75, -24, -0.35, 0.25)
put(pitch(take('R19-09', 18.622, 140), 1.0), 49.33, -21, 0, 0.6)
sl = dr[int(5.0 * SR):int(5.9 * SR)].copy()
sl2 = dr[int(8.0 * SR):int(9.2 * SR)]
sc = band(sl2 / np.abs(sl2).max(), 500, 3600)
e = np.interp(np.arange(len(sc)), [0, 0.15 * SR, 1.0 * SR, len(sc)], [0, 1, 0.7, 0])
put(pitch(sc * e, 0.83), 49.47, -21, 0, 0.5)
put(pitch(take(*CLICK[0]), 0.9), 50.9, -22, 0, 0.6)
put(pitch(take('R22-35', 56.652, 140), 0.8), 52.995, -14, 0, 0.4)
put(pitch(take(*CLICK[2]), 0.95), 53.0, -15, 0, 0.5)
put(pitch(take('MECHSwtch', 4.447, 260), 0.78), 53.645, -4.5, 0.25, 0.8)
put(pitch(take('R28-32', 2.731, 700), 1.0), 53.675, -12, -0.3, 0.6)
# ---- 6  click
put(pitch(take('MECHSwtch', 3.831, 300), 0.84), 60.945, -5, 0.35, 1.0)
cr2 = cr[int(0.4 * SR):int(1.0 * SR)].copy()
cr2[:900] *= np.linspace(0, 1, 900)
cr2[-5000:] *= np.linspace(1, 0, 5000)
put(cr2, 60.98, -30, -0.3, 0.2)
# ---- a small wooden room around the objects (decaying noise, used only as an echo)
L = int(0.42 * SR)
ir = np.stack([band(rng.normal(size=L) * np.exp(-np.arange(L) / SR * 17), 220, 5200) for _ in (0, 1)], 1)
ir[:int(0.006 * SR)] = 0
ir /= np.sqrt((ir ** 2).sum(0))
M = len(wet) + L
R = np.stack([np.fft.irfft(np.fft.rfft(wet[:, c], M) * np.fft.rfft(ir[:, c], M), M)[:len(wet)] for c in (0, 1)], 1)
fx = (dry + R * 0.55)[:N]
# ---- the orchestra, cut on its own bar lines
mu = load(WORK + 'music/mountain-king.flac', 2)
music = np.zeros((N, 2))
XF = 0.022

def part(t0, t1, off, fi=XF, fo=XF):
    (a, b) = (int((t0 - fi / 2) * SR), int((t1 + fo / 2) * SR))
    a = max(0, a)
    b = min(N, b)
    x = mu[a + int(round(off * SR)):b + int(round(off * SR))].copy()
    n = int(fi * SR)
    m = int(fo * SR)
    x[:n] *= np.sin(np.linspace(0, np.pi / 2, n))[:, None]
    x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m))[:, None]
    music[a:a + len(x)] += x

part(0.011, 12.39, 1.05, 0.02)
part(12.39, 36.52, 76.87)
part(36.52, 41.39, 92.61)
part(41.39, 44.36, 92.61, XF, 0.06)
part(44.44, 47.62, 99.45, 0.03, 0.25)
part(53.0, 56.6, 95.05, 0.03, 1.0)
# Morning Mood, until somebody flips the switch
fl = load(WORK + 'music/morning.flac', 2)
a = int(55.8 * SR)
fl = fl[:int((60.947 - 55.8) * SR)].copy()
fl[:960] *= np.linspace(0, 1, 960)[:, None]
fl[-120:] *= np.linspace(1, 0, 120)[:, None]
gk = [
    (0, 20), (3.2, 19.5), (4, 17.5), (7, 14.5), (12.3, 13.5), (12.45, 7.5), (16, 7.0), (21, 5.5), (24.6, 4.5),
    (25.0, 1.5), (25.2, 0), (36, 0.5), (41.4, 1.0), (47.6, 1.0), (52.9, 0), (55.4, 0), (61.6, 0)
]
g = np.interp(np.arange(N) / SR, [a for (a, _) in gk], [b for (_, b) in gk])
music *= db(g)[:, None]
music[a:a + len(fl)] += fl * db(12.5)
music *= db(-7.5)

# duck the orchestra a touch under the two hits that carry the story
def duck(t, d, r):
    i = np.arange(N) / SR - t
    return 1 - (1 - db(-d)) * np.where(i < 0, 0, np.exp(-i / r)) * np.where(i < 0, 0, 1)

music *= (duck(HIT, 3, 0.16) * duck(47.28, 3, 0.2))[:, None]
mix = music + fx * db(float(os.environ.get('FX', '0')))
wav = sys.argv[1]
for (nm, x) in (('mix', mix), ('music', music), ('fx', fx)):
    p = subprocess.run(
        [
            FF, '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a',
            'pcm_f32le', wav.replace('.wav', f'-{nm}.wav')
        ],
        input=x.astype(np.float32).tobytes()
    )
f = lambda x, a, b: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-09)
print('second: music / objects RMS dB, objects peak')
print('  '.join((f'{t}:{f(music, t, t + 1):.0f}/{f(fx, t, t + 1):.0f}/{20 * np.log10(np.abs(fx[int(t * SR):int((t + 1) * SR)]).max() + 1e-09):.0f}' for t in range(
    0, 61
))))
