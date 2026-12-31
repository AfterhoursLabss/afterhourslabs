/**
 * The city from the site, with depth. Every layer keeps the site's coordinates; `r` says how far away it is
 * (the studio is 1), so from the front it looks the same, and any move of the camera gives real parallax.
 */
import { CREAM, DISPLAY, MOON, NEAR, box, clamp, css, disc, hex, mix, part, seeded, smooth, type } from "./tools.js";
import { BEAT, CUE, DARK, LIT_CELLS, hour, minutes, traffic } from "./timing.js";
import { flock } from "./birds.js";

const GROUND = 900;
export const WINDOW = { w: 46, h: 58 };
export const windowAt = (c, r) => ({ x: 900 + c * 76, y: 350 + r * 80, w: 46, h: 58 });
export const LIT = {
  savvo: { ...windowAt(...LIT_CELLS.savvo), color: hex("#a8e6cf") },
  revivaa: { ...windowAt(...LIT_CELLS.revivaa), color: hex("#ffb51f") },
  kinplay: { ...windowAt(...LIT_CELLS.kinplay), color: hex("#cbbfff") },
  lab: { x: 1010, y: 262, w: 78, h: 40, color: hex("#6a5fd8") },
  /** The next one. It is dark, like any other, until the morning. */
  next: { ...windowAt(1, 1), color: hex("#fff1d0") },
};
const WARM = ["#ffcf87", "#f4b860", "#ffe0ae", "#e8a24f"].map(hex);
const near = hex(NEAR);
const dim = hex("#211f45");
const cream = hex(CREAM);

/* ---- what stands where ---- */
const rnd = seeded(11);
function block(x, y, w, look, lit) {
  const { cw, ch, gx, gy } = look;
  const wins = [];
  const cols = Math.floor((w - gx) / (cw + gx));
  const pad = (w - cols * (cw + gx) + gx) / 2;
  for (let wy = y + gy * 1.8; wy + ch < GROUND + 60; wy += ch + gy)
    for (let i = 0; i < cols; i++) wins.push({ x: x + pad + i * (cw + gx), y: wy, warm: WARM[(rnd() * 4) | 0], off: rnd() < lit ? 18.4 + rnd() ** 0.8 * 2.7 : 0, on: rnd() < 0.3 ? 29.75 + rnd() * 0.9 : 0 });
  return { x, y, w, wins, look, top: rnd() };
}
function row(from, to, top, spread, look, lit, gap) {
  const all = [];
  for (let x = from; x < to; ) {
    const w = look.min + rnd() * look.more;
    all.push(block(x, top + rnd() * spread, w, look, lit));
    x += w + rnd() * gap;
  }
  return all;
}
const SMALL = { cw: 9, ch: 13, gx: 11, gy: 15, min: 90, more: 130 };
const TINY = { cw: 5, ch: 7, gx: 9, gy: 12, min: 60, more: 90 };
const LARGE = { cw: 20, ch: 28, gx: 18, gy: 24 };
const LAYERS = [
  { r: 3, shade: 1.12, blocks: row(-1500, 3400, 600, 130, TINY, 0.3, 4) },
  { r: 2, shade: 0.86, blocks: row(-900, 2600, 520, 190, SMALL, 0.42, 14) },
  { r: 1.35, shade: 0.5, blocks: [block(640, 560, 180, LARGE, 0.55), block(1440, 480, 230, LARGE, 0.55), block(1700, 600, 260, LARGE, 0.5)] },
];
const STARS = Array.from({ length: 260 }, () => ({ x: rnd() * 1.2 - 0.1, y: rnd() * 1.1 - 0.25, r: 0.5 + rnd() ** 3 * 1.7, t: rnd() * 6 }));
const CLOUDS = Array.from({ length: 11 }, (_, i) => ({ x: rnd() * 2600 - 500, y: 120 + (i / 11) * 420 + rnd() * 30, w: 170 + rnd() * 330, h: 7 + rnd() * 9, v: 0.5 + rnd() * 0.7 }));
const CARS = Array.from({ length: 34 }, (_, i) => ({ x: rnd() * 1500, away: i % 2 === 0, v: 0.75 + rnd() * 0.5 }));

/** The studio's own windows. What's inside them only shows up close. */
const STUDIO = { x: 864, y: 310, w: 512 };
const cells = [];
for (let r = 0; r < 14; r++)
  for (let c = 0; c < 6; c++) {
    if (Object.values(LIT_CELLS).some(([a, b]) => a === c && b === r)) continue;
    const cue = DARK.find(([, a, b]) => a === c && b === r);
    cells.push({ ...windowAt(c, r), c, r, warm: WARM[(rnd() * 4) | 0], off: cue ? cue[0] : r > 7 && rnd() < 0.6 ? 6 + rnd() * 7 : -1, kind: (rnd() * 6) | 0, turn: rnd() });
  }

/* ---- the light ---- */
const SKY = [
  [18, "#3f3a86", "#8c5e9b", "#ee957c", "#ffc18e"],
  [19.3, "#28265f", "#5c4688", "#a9628f", "#d88a88"],
  [21, "#12112d", "#22204f", "#383277", "#4c4189"],
  [27, "#0d0c22", "#1b1943", "#2c2866", "#393375"],
  [28.7, "#262862", "#5c5797", "#a86f9d", "#e59a96"],
  [30, "#4457ae", "#8a8ac3", "#ffc29a", "#ffe2b4"],
].map(([h, ...c]) => [h, ...c.map(hex)]);
const HAZE = [[18, "#6a5592"], [19.3, "#463c74"], [21, "#2a2659"], [27, "#201e47"], [28.7, "#403a69"], [30, "#7a6ca6"]].map(([h, c]) => [h, hex(c)]);
function key(table, h) {
  let i = table.findIndex((k) => k[0] >= h);
  if (i <= 0) i = i === 0 ? 1 : table.length - 1;
  const t = clamp((h - table[i - 1][0]) / (table[i][0] - table[i - 1][0]));
  return table[i].slice(1).map((c, j) => mix(table[i - 1][j + 1], c, t));
}

/* ---- the camera ---- */
/** `view` is [x, y, width] on the studio's wall, as on the site. */
export function camera(S, view, turn = 0) {
  const [hx, hy, hw] = S.home;
  const near = view[2] / hw;
  return {
    view,
    turn,
    /** Where a layer's point lands on the screen, and how big the layer is there. */
    layer(r) {
      const d = r - 1 + near;
      const s = S.W / hw / d;
      return { d, k: r * s, x: S.W / 2 + (hx * (1 - r) - view[0]) * s, y: S.H / 2 + (hy * (1 - r) - view[1]) * s };
    },
  };
}
function stand(c, S, cam, r, fn) {
  const l = cam.layer(r);
  if (l.d < 0.012) return;
  c.save();
  if (cam.turn) {
    c.translate(S.W / 2, S.H / 2);
    c.rotate(cam.turn);
    c.translate(-S.W / 2, -S.H / 2);
  }
  c.transform(l.k, 0, 0, l.k, l.x, l.y);
  const pad = cam.turn ? 0.12 : 0;
  fn({ k: l.k, left: (-l.x - S.W * pad) / l.k, right: (S.W * (1 + pad) - l.x) / l.k, top: (-l.y - S.H * pad) / l.k, bottom: (S.H * (1 + pad) - l.y) / l.k });
  c.restore();
}

/** The sky when the camera looks up at dawn: still night at the top. */
const HIGH = [[0, "#161a46"], [0.34, "#2f3682"], [0.6, "#645da6"], [0.8, "#d68f94"], [1, "#ffcf9f"]].map(([p, h]) => [p, hex(h)]);
function ramp(stops, p) {
  const i = clamp(stops.findIndex(([at]) => at >= p), 1, stops.length - 1);
  const [[a, from], [z, to]] = [stops[i - 1], stops[i]];
  return mix(from, to, part(p, a, z));
}

/**
 * The whole city. `o.words(c)` paints on the front wall, `o.inside(id, c)` fills a lit window, `o.grow(r)` is how far
 * a layer still has to rise, and `o.up` turns the camera to the sky.
 */
export function city(c, S, b, cam, o = {}) {
  const { W, H } = S;
  const h = o.hour ?? hour(b);
  const t = b * BEAT;
  const night = smooth(h, 19, 21) * (1 - smooth(h, 28, 29.5));
  const sky = key(SKY, h);
  const [haze] = key(HAZE, h);
  const zoom = cam.view[2] / S.home[2];
  const shift = ((S.home[1] - cam.view[1]) * W) / S.home[2] / (8 + zoom);

  // When the studio's wall fills the picture there is nothing behind it to draw.
  const wall = cam.layer(1);
  const covered = !cam.turn && STUDIO.x * wall.k + wall.x < 0 && (STUDIO.x + STUDIO.w) * wall.k + wall.x > W && STUDIO.y * wall.k + wall.y < 0;

  if (!covered) {
    const g = c.createLinearGradient(0, 0, 0, H);
    const low = [0, 0.42, 0.8, 1].map((at, i) => [(at * H * 0.93 + shift) / H, sky[i]]);
    for (let p = 0; p <= 1; p += 0.05) g.addColorStop(p, css(mix(ramp(low, p), ramp(HIGH, p), o.up ?? 0)));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    if (night > 0)
      for (const s of STARS) {
        c.globalAlpha = night * (0.5 + 0.35 * Math.sin(t * 1.4 + s.t * 9));
        disc(c, s.x * W, s.y * H + shift * 0.6, (s.r * W) / 1920, CREAM);
      }
    c.globalAlpha = 1;
    // Looking up, everything far away sinks together.
    const tilt = (o.up ?? 0) * 172;
    stand(c, S, cam, 7, () => {
      c.translate(0, tilt);
      const light = ((1 - night) * 0.34 + night * 0.05) * (1 - 0.6 * (o.up ?? 0));
      const drift = (h - 18) * 210;
      c.fillStyle = css(mix(sky[3], cream, 0.25), light);
      for (const q of CLOUDS) {
        const x = ((((q.x + drift * q.v + 700) % 3000) + 3000) % 3000) - 700;
        box(c, x, q.y, q.w, q.h, q.h / 2);
        c.fill();
        box(c, x + q.w * 0.22, q.y - q.h * 0.75, q.w * 0.45, q.h, q.h / 2);
        c.fill();
      }
    });
    sun(c, S, cam, h, tilt);
    if (o.digits !== 0) digits(c, S, cam, o.minutes ?? minutes(b), o.digits ?? 1, o.lift ?? 0);
    if (o.moon !== false && night > 0) drawMoon(c, moonAt(S, cam, h), night * (1 - smooth(h, 24.6, 25.1)));
    if (o.birds) stand(c, S, cam, 2.6, () => flock(c, t - o.birds * BEAT, css(hex("#211d45"), 0.95)));

    for (const l of LAYERS)
      stand(c, S, cam, l.r, (v) => {
        const wait = o.grow?.(l.r) ?? 0;
        c.translate(0, wait);
        l.blocks.forEach((q) => building(c, q, l, { ...v, top: v.top - wait, bottom: v.bottom - wait }, h, haze, sky));
      });
  }
  const front = mix(near, haze, 0.1);
  stand(c, S, cam, 1, (v) => {
    const wait = o.grow?.(1) ?? 0;
    c.translate(0, wait);
    studio(c, S, b, h, { ...v, top: v.top - wait, bottom: v.bottom - wait }, front, sky, o);
  });
  if (!covered) {
    road(c, S, cam, b, h, haze, o.grow?.(0.86) ?? 0);
    ground(c, S, zoom);
  }
  stand(c, S, cam, 0.62, () => {
    c.translate(0, o.grow?.(0.62) ?? 0);
    ledge(c, b, h, haze, o);
  });
}

function building(c, q, layer, v, h, haze, sky) {
  if (q.x > v.right || q.x + q.w < v.left) return;
  const { cw, ch } = q.look;
  const wall = mix(near, haze, layer.shade);
  const foot = Math.min(v.bottom, GROUND + 260);
  // Distance fills the streets with light, so buildings fade towards the ground.
  const g = c.createLinearGradient(0, q.y, 0, GROUND);
  g.addColorStop(0, css(wall));
  g.addColorStop(1, css(mix(wall, sky[3], 0.05 + 0.1 * layer.shade)));
  c.fillStyle = g;
  c.fillRect(q.x, q.y, q.w, foot - q.y + 400);
  if (layer.r < 3) rooftop(c, q, wall);
  const off = css(mix(wall, dim, 0.55));
  for (const w of q.wins) {
    if (w.x > v.right || w.x + cw < v.left || w.y > v.bottom || w.y + ch < v.top) continue;
    const on = Math.max(w.off ? 1 - smooth(h, w.off, w.off + 0.07) : 0, w.on ? smooth(h, w.on, w.on + 0.05) : 0);
    c.fillStyle = on > 0.01 ? css(mix(mix(wall, dim, 0.55), w.warm, on * (layer.r > 1.5 ? 0.86 : 1))) : off;
    c.fillRect(w.x, w.y, cw, ch);
  }
}
/** Water tanks, dishes and aerials, so no two roofs match. */
function rooftop(c, q, wall) {
  const s = q.look.cw / 9;
  c.fillStyle = css(wall);
  const x = q.x + q.w * (0.18 + q.top * 0.45);
  if (q.top < 0.34) {
    box(c, x, q.y - 15 * s, 17 * s, 12 * s, 2.5 * s);
    c.fill();
    c.fillRect(x + 5.5 * s, q.y - 17 * s, 6 * s, 3 * s);
    c.fillRect(x + 1.5 * s, q.y - 4 * s, 1.6 * s, 4 * s);
    c.fillRect(x + 14 * s, q.y - 4 * s, 1.6 * s, 4 * s);
  } else if (q.top < 0.64) {
    c.fillRect(x, q.y - 24 * s, 1.1 * s, 24 * s);
    c.fillRect(x - 5 * s, q.y - 20 * s, 11 * s, 0.9 * s);
    c.fillRect(x - 3.5 * s, q.y - 16.5 * s, 8 * s, 0.9 * s);
  } else if (q.top < 0.84) c.fillRect(x, q.y - 9 * s, 24 * s, 9 * s);
}

function sun(c, S, cam, h, tilt) {
  const set = 1 - smooth(h, 18, 19.2);
  const up = smooth(h, 29.3, 30.02);
  if (set <= 0 && up <= 0) return;
  stand(c, S, cam, 6, () => {
    const y = set > 0 ? 560 + (1 - set) * 190 : 706 - up * 172 + tilt;
    const face = set > 0 ? mix(hex("#ff8f6b"), hex("#ffc08a"), set) : mix(hex("#ffb98a"), hex("#fff1cf"), up);
    const g = c.createRadialGradient(S.sun, y, 60, S.sun, y, 420);
    g.addColorStop(0, css(face, 0.42));
    g.addColorStop(1, css(face, 0));
    c.fillStyle = g;
    c.fillRect(S.sun - 420, y - 420, 840, 840);
    disc(c, S.sun, y, 92, css(face));
  });
}
/** Where the moon is on the screen. It crosses the sky in the first half of the night. */
export function moonAt(S, cam, h) {
  const t = clamp((h - 18.6) / 6.6);
  const l = cam.layer(6);
  const [x, y] = [S.home[0] + (t - 0.5) * S.home[2] * 0.92, S.sky - Math.sin(t * Math.PI) * S.arc];
  return { x: l.x + x * l.k, y: l.y + y * l.k, r: 46 * l.k };
}
export function drawMoon(c, { x, y, r }, alpha = 1) {
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  const g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 4.2);
  g.addColorStop(0, css(hex(MOON), 0.2));
  g.addColorStop(1, css(hex(MOON), 0));
  c.fillStyle = g;
  c.fillRect(-r * 4.2, -r * 4.2, r * 8.4, r * 8.4);
  crescent(c, r, MOON);
  c.restore();
}
export function crescent(c, r, fill) {
  c.save();
  c.rotate(-0.5);
  c.fillStyle = fill;
  c.beginPath();
  c.arc(0, 0, r, Math.PI * 0.5, Math.PI * 1.5);
  c.bezierCurveTo(-r * 0.62, -r * 0.62, -r * 0.62, r * 0.62, 0, r);
  c.fill();
  c.restore();
}

/* ---- the clock behind the skyline ---- */
let glass;
function digits(c, S, cam, m, alpha, lift) {
  const size = S.digits;
  const slot = size * 0.545;
  const colon = size * 0.27;
  const roll = size * 1.04;
  const ones = m % 10;
  const past = (v, last) => Math.max(0, v - last);
  const step = past(ones, 9);
  const mins = m % 60;
  const next = past(mins, 59);
  const hrs = Math.floor(m / 60) % 24;
  const wheels = [
    [Math.floor(hrs / 10), hrs % 10 === 9 || hrs === 23 ? next : 0, hrs === 23 ? 0 : null],
    [hrs % 10, next, hrs === 23 ? 0 : null],
    [Math.floor(mins / 10), step, mins >= 50 ? 0 : null],
    [Math.floor(ones), ones % 1, null],
  ];
  const draw = (k) => {
    type(k, size, DISPLAY, 400, 0);
    k.textAlign = "center";
    k.fillStyle = CREAM;
    let x = -(slot * 4 + colon) / 2;
    wheels.forEach(([d, f, wrap], i) => {
      if (i === 2) {
        k.fillText(":", x + colon / 2, -size * 0.06);
        x += colon;
      }
      // At walking pace it clicks from one number to the next. At speed you never see it.
      const g = smooth(f, 0.12, 0.88);
      const after = wrap ?? (d + 1) % 10;
      k.fillText(d, x + slot / 2, -g * roll);
      if (f > 0) k.fillText(after, x + slot / 2, (1 - g) * roll);
      x += slot;
    });
  };
  const turning = wheels.some(([, f]) => f > 0) || lift;
  stand(c, S, cam, 4, (v) => {
    c.globalAlpha *= alpha;
    c.translate(S.home[0], S.clock);
    if (!turning) return draw(c);
    // Numbers turn behind a soft edge, so they need a layer of their own.
    const q = (glass ??= new OffscreenCanvas(S.W, S.H).getContext("2d"));
    const k = Math.min(1.25, v.k);
    const [w, h] = [Math.ceil((slot * 4 + colon) * k), Math.ceil(size * 1.25 * k)];
    if (q.canvas.width !== w || q.canvas.height !== h) [q.canvas.width, q.canvas.height] = [w, h];
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = "source-over";
    q.clearRect(0, 0, w, h);
    q.setTransform(k, 0, 0, k, w / 2, size * 0.98 * k);
    q.save();
    q.translate(0, -lift * roll);
    draw(q);
    q.restore();
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = "destination-in";
    const g = q.createLinearGradient(0, 0, 0, h);
    [[0, 0], [0.2, 1], [0.8, 1], [0.97, 0], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(0,0,0,${a})`));
    q.fillStyle = g;
    q.fillRect(0, 0, w, h);
    c.drawImage(q.canvas, -w / 2 / k, -size * 0.98, w / k, h / k);
  });
}

/* ---- the studio ---- */
function studio(c, S, b, h, v, wall, sky, o) {
  const { x, y, w } = STUDIO;
  const light = css(mix(wall, hex("#39356b"), 0.45));
  // The lab, its aerial, and a tank.
  c.fillStyle = css(wall);
  c.beginPath();
  [[988, 312], [988, 254], [1049, 232], [1110, 254], [1110, 312]].forEach(([a, z]) => c.lineTo(a, z));
  c.fill();
  c.fillRect(1290, 190, 3, 122);
  c.fillRect(1278, 214, 27, 2.5);
  c.fillRect(1282, 226, 19, 2.5);
  box(c, 1182, 262, 46, 32, 6);
  c.fill();
  c.fillRect(1196, 257, 18, 8);
  c.fillRect(1187, 290, 4, 22);
  c.fillRect(1219, 290, 4, 22);
  const blink = Math.sin(b * Math.PI) > 0.2 ? 1 : 0.25;
  disc(c, 1291.5, 188, 3.4, `rgba(255,120,110,${blink})`);
  c.fillStyle = css(wall);
  c.fillRect(x, y, w, 1300);
  c.fillStyle = light;
  c.fillRect(x - 12, y - 12, w + 24, 14);

  const dark = mix(mix(wall, dim, 0.75), sky[0], 0.12);
  for (const q of cells) {
    if (q.x > v.right || q.x + q.w < v.left || q.y > v.bottom || q.y + q.h < v.top) continue;
    const morning = CUE.morning + 3.9 + Math.max(0, 8 - q.r) * 0.2 + q.turn * 0.5;
    const on = Math.max(q.off > 0 ? 1 - part(b, q.off, q.off + 0.1) : 0, q.turn < 0.72 && b > CUE.lab ? part(b, morning, morning + 0.12) : 0);
    pane(c, q, mix(dark, q.warm, on), on, v.k, wall);
    frame(c, q, wall, light, v.k);
  }
  for (const id of ["savvo", "revivaa", "kinplay", "lab", "next"]) {
    const q = LIT[id];
    if (id === "next" && !(o.power?.(id) > 0)) continue;
    if (q.x > v.right || q.x + q.w < v.left || q.y > v.bottom || q.y + q.h < v.top) continue;
    const on = o.power ? o.power(id) : id === "lab" ? 0 : 1;
    const colour = mix(dark, q.color, Math.min(1, on));
    if (on > 0) {
      const g = c.createRadialGradient(q.x + q.w / 2, q.y + q.h / 2, 12, q.x + q.w / 2, q.y + q.h / 2, 96 + 60 * Math.max(0, on - 1));
      g.addColorStop(0, css(q.color, 0.3 * on));
      g.addColorStop(1, css(q.color, 0));
      c.fillStyle = g;
      c.fillRect(q.x - 150, q.y - 150, q.w + 300, q.h + 300);
    }
    c.fillStyle = css(on > 1 ? mix(colour, [255, 255, 255], Math.min(0.75, on - 1)) : colour);
    c.fillRect(q.x, q.y, q.w, q.h);
    c.save();
    box(c, q.x, q.y, q.w, q.h);
    c.clip();
    o.inside?.(id, c);
    c.restore();
    sashes(c, q, wall, light, o.open?.(id) ?? 0);
  }
}
function pane(c, q, colour, on, k, wall) {
  c.fillStyle = css(colour);
  c.fillRect(q.x, q.y, q.w, q.h);
  if (k < 0.9) return;
  const a = 0.2 + 0.3 * on;
  c.fillStyle = css(mix(wall, colour, 0.35), a);
  const { x, y, w, h } = q;
  if (q.kind === 0) for (let i = 0; i < 5 + q.turn * 5; i++) c.fillRect(x, y + i * 4.2, w, 2.4);
  else if (q.kind === 1) {
    c.fillRect(x, y, w * 0.2, h);
    c.fillRect(x + w * 0.8, y, w * 0.2, h);
  } else if (q.kind === 2) {
    c.beginPath();
    c.ellipse(x + w * 0.24, y + h - 13, 7, 10, 0, 0, 7);
    c.fill();
    c.fillRect(x + w * 0.24 - 4, y + h - 8, 8, 8);
  } else if (q.kind === 3) {
    c.fillRect(x + w * 0.7 - 0.6, y, 1.2, 13);
    c.beginPath();
    c.moveTo(x + w * 0.7 - 7, y + 20);
    c.lineTo(x + w * 0.7 - 3, y + 12);
    c.lineTo(x + w * 0.7 + 3, y + 12);
    c.lineTo(x + w * 0.7 + 7, y + 20);
    c.fill();
  } else if (q.kind === 4) {
    c.fillRect(x + 3, y + h - 24, 18, 13);
    c.fillRect(x + 11, y + h - 12, 2, 5);
    c.fillRect(x, y + h - 7, w * 0.62, 7);
  }
}
function frame(c, q, wall, light, k) {
  c.fillStyle = css(wall);
  c.fillRect(q.x + q.w / 2 - 0.9, q.y, 1.8, q.h);
  if (k > 2) c.fillRect(q.x, q.y + q.h * 0.3, q.w, 1.2);
  c.fillStyle = light;
  c.fillRect(q.x - 4, q.y + q.h, q.w + 8, 3.6);
}
/** The two halves of a window, `open` from 0 to 1. They swing out of the way as the camera arrives. */
function sashes(c, q, wall, light, open) {
  const half = q.w / 2;
  const swing = Math.cos(open * Math.PI * 0.5);
  c.strokeStyle = css(wall);
  c.lineWidth = 1.8;
  for (const side of [0, 1]) {
    const w = half * swing;
    const x = side ? q.x + q.w - w : q.x;
    if (open > 0) {
      c.fillStyle = "rgba(255,255,255,.12)";
      c.fillRect(x, q.y, w, q.h);
    }
    c.strokeRect(x + 0.1, q.y + 0.1, Math.max(0.5, w - 0.2), q.h - 0.2);
  }
  c.fillStyle = light;
  c.fillRect(q.x - 4, q.y + q.h, q.w + 8, 3.6);
}

/** Everyone else, on their way home. */
function road(c, S, cam, b, h, haze, wait) {
  stand(c, S, cam, 0.86, (v) => {
    const y = S.road + wait;
    const deck = mix(near, haze, 0.05);
    c.fillStyle = css(deck);
    c.fillRect(v.left, y, v.right - v.left, 13);
    for (let x = Math.floor(v.left / 210) * 210; x < v.right; x += 210) c.fillRect(x + 60, y, 20, 400);
    const lit = 0.35 + 0.65 * smooth(h, 17.9, 19);
    for (const q of CARS) {
      const dir = q.away ? 1 : -1;
      const spot = (at) => dir * traffic(at) * q.v + q.x;
      const [now, then] = [spot(b), spot(b - 0.11)];
      const span = 1500;
      const x = 500 + ((((now % span) + span) % span) / span) * 1700;
      const tail = Math.min(330, Math.abs(now - then) * 0.9) + 7;
      const g = c.createLinearGradient(x, 0, x - dir * tail, 0);
      const colour = q.away ? "255,92,82" : "255,226,176";
      g.addColorStop(0, `rgba(${colour},${lit})`);
      g.addColorStop(1, `rgba(${colour},0)`);
      c.fillStyle = g;
      box(c, Math.min(x, x - dir * tail), y - (q.away ? 11 : 5.5), tail, 3.4, 1.7);
      c.fill();
    }
  });
}
/** Street-level dark. */
function ground(c, S, zoom) {
  const a = smooth(zoom, 0.3, 0.8);
  if (a <= 0) return;
  const { W, H } = S;
  const g = c.createLinearGradient(0, H * 0.8, 0, H);
  g.addColorStop(0, css(near, 0));
  g.addColorStop(1, css(near, 0.82 * a));
  c.fillStyle = g;
  c.fillRect(0, H * 0.8, W, H * 0.2);
}

/** The rooftop in front, with the words and the cat. */
function ledge(c, b, h, haze, o) {
  const wall = mix(near, haze, 0.035);
  c.fillStyle = css(wall);
  c.fillRect(-3000, 568, 3600, 3000);
  c.fillStyle = css(mix(wall, hex("#39356b"), 0.16));
  c.fillRect(-3000, 556, 3612, 13);
  o.words?.(c);
  cat(c, 556, 557, css(mix(near, haze, 0.02)), b, o.gaze ?? 0);
}
export function cat(c, x, y, fur, b, gaze) {
  c.save();
  c.translate(x, y);
  c.scale(1.7, 1.7);
  c.fillStyle = fur;
  c.beginPath();
  c.ellipse(0, -13, 11, 15, 0, 0, 7);
  c.fill();
  c.save();
  c.translate(-5 + gaze * 5, -31 - Math.abs(gaze) * 1.5);
  c.rotate(gaze * 0.18);
  c.beginPath();
  c.ellipse(0, 0, 8.5, 7.5, 0, 0, 7);
  c.fill();
  c.beginPath();
  [[-8, -2], [-7, -12], [-1, -6], [2, -6.5], [6.5, -12], [8, -1]].forEach(([a, z]) => c.lineTo(a, z));
  c.fill();
  c.restore();
  c.strokeStyle = fur;
  c.lineWidth = 4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(8, -3);
  const sway = Math.sin((b * Math.PI) / 4) * 7;
  c.bezierCurveTo(24, -2, 26 + sway, -12, 22 + sway, -24);
  c.stroke();
  c.restore();
}
