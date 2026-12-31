/**
 * The edit. Any moment of the film is drawn from its beat alone and nothing remembers the last frame, so it can
 * be rendered in any order and in several pieces at once.
 */
import { Lens } from "./lens.js";
import { BEAT, CUE, DAWN_LIGHTS, END, FPS, LIGHTS, hour, minutes } from "./timing.js";
import { CREAM, DISPLAY, NEAR, TEXT, box, clamp, css, disc, easeIn, easeInOut, hex, lerp, lines, mix, part, rise, seeded, smooth, spring, type } from "./tools.js";
import { LIT, camera, city, drawMoon, moonAt } from "./world.js";
import { appMoon, divePoint, savvo } from "./savvo.js";
import { revivaa, thump } from "./revivaa.js";
import { kinplay, loadCovers } from "./kinplay.js";
import { lab } from "./lab.js";
import { loadLogo, lockup } from "./logo.js";
import { loudness, score, wav } from "./score.js";

const SIZES = {
  wide: { W: 1920, H: 1080, home: [800, 450, 1600], digits: 558, clock: 468, sun: 600, sky: 400, arc: 270, road: 806 },
};
const query = new URLSearchParams(location.search);
const S = SIZES[query.get("size") ?? "wide"];
const { W, H } = S;

/* ---- how the camera moves ---- */
/** Smooth zoom between two views (van Wijk and Nuij), as on the site. */
function glide([x0, y0, w0], [x1, y1, w1], t) {
  const d2 = (x1 - x0) ** 2 + (y1 - y0) ** 2;
  const d = Math.sqrt(d2);
  if (d < 1e-6) return [x0, y0, w0 * (w1 / w0) ** t];
  const b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (4 * w0 * d);
  const b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (4 * w1 * d);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const s = t * (r1 - r0) + r0;
  const u = (w0 / (2 * d)) * (Math.cosh(r0) * Math.tanh(s) - Math.sinh(r0));
  return [x0 + u * (x1 - x0), y0 + u * (y1 - y0), (w0 * Math.cosh(r0)) / Math.cosh(s)];
}
/** The view that ends up just past a window, inside the room. */
const into = (q) => [q.x + q.w / 2, q.y + q.h / 2, Math.min(q.w, (q.h * W) / H) * 0.8];
const START = [770, 430, 1655];
const REST = [780, 452, 1560];
const HOME = S.home;
const DAWN = [792, 446, 1590];
const SKY = [884, 8, 2600];

let base = [1, 0, 0, 1, 0, 0];
/** Draws in the picture's own pixels, whatever is going on around it. */
function flat(c, fn) {
  c.save();
  c.setTransform(...base);
  fn(c);
  c.restore();
}
/** Looks at part of a room: [x, y, width] on its 1920-wide stage. */
function look(c, [x, y, w], fn) {
  c.save();
  c.scale(W / w, W / w);
  c.translate((w / 2) - x, (w * H) / W / 2 - y);
  fn(c);
  c.restore();
}

/* ---- the rooms ---- */
const COPY = {
  savvo: {
    ink: "#0b3527",
    name: "Savvo",
    note: ["Android, coming soon", "to Google Play"],
    says: [[0.7, 6.3, ["The expense tracker", "that fills itself in."]], [6.95, 99, ["Your bank texts you.", "Savvo writes it down."]]],
  },
  revivaa: {
    ink: "#141217",
    name: "Revivaa",
    note: ["Android or your browser,", "in closed beta"],
    says: [[0.4, 3.75, ["The social network", "for side quests."]], [4.35, 8.8, ["Go do it,", "then show it."]], [9.4, 99, ["Earn the stamp."]]],
  },
  kinplay: {
    ink: "#292638",
    name: "Kinplay",
    note: ["Free, in your browser"],
    says: [[0.4, 5.5, ["Games for cousins,", "friends and long", "evenings."]], [6.15, 99, ["Nothing to install.", "Just play."]]],
  },
};
const LEFT = 140;
function words(c, b, id) {
  const q = COPY[id];
  const since = (at) => (b - CUE[id] - at) * BEAT;
  c.fillStyle = q.ink;
  type(c, 262);
  rise(c, q.name, LEFT - 14, 396, 262, since(-0.35), -1, { each: 0.034, time: 0.9, drop: 0.26 });
  type(c, 92);
  for (const [from, to, text] of q.says)
    text.forEach((line, i) => b < CUE[id] + to + 1.3 && rise(c, line, LEFT, 548 + i * 104, 92, since(from) - i * 0.1, since(to) - i * 0.03, { each: 0.013, time: 0.62 }));
  type(c, 46, TEXT, 500);
  lines(c, q.note, LEFT + 2, q.note.length > 1 ? 834 : 866, 58, since(2));
}
const LAB_SAYS = [[1.9, 5.3, ["Three apps", "so far."]], [5.95, 9.4, ["The next one", "could be yours."]], [10.05, 99, ["Got an idea?", "Build it with us."]]];
const ROOM = {
  savvo: (c, b, o = {}) => (savvo(c, b, o.dive, o.sink), words(c, b, "savvo")),
  revivaa: (c, b) => {
    const k = thump(b);
    c.save();
    c.translate(k * 5, k * 9);
    revivaa(c, b);
    words(c, b, "revivaa");
    c.restore();
  },
  kinplay: (c, b) => (kinplay(c, b), words(c, b, "kinplay")),
  lab: (c, b) => {
    lab(c, b);
    c.fillStyle = CREAM;
    type(c, 128);
    for (const [from, to, text] of LAB_SAYS)
      text.forEach((line, i) => b < CUE.lab + to + 1.3 && rise(c, line, LEFT, 520 + i * 142, 128, (b - CUE.lab - from) * BEAT - i * 0.1, (b - CUE.lab - to) * BEAT, { each: 0.016 }));
    type(c, 56, TEXT, 500);
    lines(c, ["From the first sketch", "to Google Play."], LEFT + 4, 772, 70, (b - CUE.lab - 11.4) * BEAT);
  },
};
/** How far behind its window a room stands. */
const BACK = 1.02;
/** What you can see of a room from outside. */
const seen = (id, cam, b) => (which, c) => {
  if (which !== id) return;
  const end = camera(S, into(LIT[id])).layer(BACK);
  const now = cam.layer(BACK);
  const k = now.k / end.k;
  if (k < 0.12) return;
  flat(c, () => {
    c.translate(now.x - end.x * k, now.y - end.y * k);
    c.scale(k, k);
    c.globalAlpha = smooth(k, 0.12, 0.2);
    ROOM[id](c, b);
  });
};

/* ---- outside ---- */
const POWER = { savvo: 0, revivaa: 1, kinplay: 2 };
const power = (b) => (id) => {
  const pulse = (at) => (b > at ? 1.5 * Math.exp((at - b) * BEAT * 3.4) : 0);
  if (id === "next") return b < DAWN_LIGHTS[3] ? 0 : 1.1 + pulse(DAWN_LIGHTS[3]) + pulse(CUE.logo + 8) * 0.6;
  if (id === "lab") return smooth(b, CUE.lab, CUE.lab + 1) * 0.9;
  const i = POWER[id];
  return 0.94 + pulse(LIGHTS[i]) + pulse(DAWN_LIGHTS[i]) * 0.8;
};
const WALL_SAYS = [
  [0.7, 5.2, ["The day job", "ends at six."]],
  [6, 13.6, ["Everyone", "goes home."]],
  [CUE.three - 0.3, 40, ["Three lights", "stay on."]],
  [CUE.morning + 1.4, CUE.crane + 0.4, ["See you", "after six."]],
];
const onTheWall = (b) => (c) => {
  type(c, 90);
  c.fillStyle = CREAM;
  for (const [from, to, text] of WALL_SAYS) if (b < to + 1.4) text.forEach((line, i) => rise(c, line, 77, 700 + i * 94, 90, (b - from) * BEAT - i * 0.12, (b - to) * BEAT));
};

function evening(c, b) {
  const drift = glide(START, REST, easeInOut(part(b, 0, 17), 1.4));
  const fly = easeInOut(part(b, 16.8, 20.6), 3);
  const view = fly > 0 ? glide(REST, into(LIT.savvo), fly) : drift;
  const cam = camera(S, view);
  city(c, S, b, cam, { words: onTheWall(b), power: power(b), open: (id) => (id === "savvo" ? smooth(b, 18.3, 19.4) : 0), inside: seen("savvo", cam, b) });
}
/** The camera is never quite still in Savvo's room. */
const lean = (b) => [960 + (b - 20.6) * 1.2, 540, 1920 - (b - 20.6) * 2.2];
/** One long move: into the phone, through its skyline into ours, and in at the next window. */
const PUSH = { from: 31.2, to: 36.5 };
const RISEN = 33.3;
function through(b, put) {
  const phone = divePoint(S);
  const begin = lean(PUSH.from);
  const one = Math.log(begin[2] / phone[2]);
  const two = Math.log(HOME[2] / into(LIT.revivaa)[2]);
  const gone = one * easeInOut(part(b, PUSH.from, 33.5), 2.4) + two * easeInOut(part(b, 32.9, PUSH.to), 3);
  const past = gone - one;
  const swap = smooth(b, 32.6, 33.35);
  const inside = (k) => {
    const view = past < 0 ? glide(begin, phone, gone / one) : [phone[0], phone[1], phone[2] * Math.exp(-past)];
    look(k, view, () => ROOM.savvo(k, b, { dive: smooth(b, PUSH.from, 32.3), sink: part(b, 32.45, 33.6) }));
    return view;
  };
  const view = past < 0 ? [HOME[0], HOME[1], HOME[2] * Math.exp(-past)] : glide(HOME, into(LIT.revivaa), past / two);
  const cam = camera(S, view);
  const grow = (r) => (1 - spring((b - 32.35 - r * 0.13) * BEAT, 120, 19)) * (420 + r * 60);
  const outside = (k) =>
    city(k, S, b, cam, { moon: b >= RISEN, grow, digits: smooth(b, 32.9, 33.6), power: power(b), open: (id) => (id === "revivaa" ? smooth(b, 34.7, 35.6) : 0), inside: seen("revivaa", cam, b) });
  // The app's moon is on its way to being ours, so it belongs to both.
  const moon = (k, from, ours) => {
    if (ours && b >= RISEN) return; // From here on it sets behind the roofs like any other night.
    const s = W / from[2];
    const [x, y] = [W / 2 + (appMoon.x - from[0]) * s, H / 2 + (appMoon.y - from[1]) * s];
    const to = moonAt(S, cam, hour(b));
    const go = smooth(b, 32.4, RISEN);
    drawMoon(k, { x: lerp(x, to.x, go), y: lerp(y, to.y, go), r: lerp(appMoon.r * s, to.r, go) }, smooth(b, PUSH.from, 32.3));
  };
  let from = begin;
  if (swap < 1) put(1 - swap, (k) => ((from = inside(k)), moon(k, from)));
  if (swap > 0) put(swap, (k) => (outside(k), moon(k, past < 0 ? from : [phone[0], phone[1], phone[2] * Math.exp(-past)], true)));
}

/** The studio with its front taken off: rooms next to each other, most of them asleep. */
const GAP = 130;
const asleep = seeded(41);
const SLEEPING = Array.from({ length: 24 }, () => ({ tone: asleep(), window: 380 + asleep() * 900, wide: 300 + asleep() * 260, lamp: 260 + asleep() * 1400, sofa: 200 + asleep() * 1100 }));
function empty(c, i) {
  const q = SLEEPING[i % SLEEPING.length];
  c.fillStyle = css(mix(hex("#1b1937"), hex("#242148"), q.tone));
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#332f63";
  box(c, q.window, 230, q.wide, 430, 8);
  c.fill();
  c.fillStyle = css(mix(hex("#1b1937"), hex("#242148"), q.tone));
  c.fillRect(q.window + q.wide / 2 - 7, 230, 14, 430);
  c.fillStyle = "#100f24";
  c.fillRect(q.lamp, 0, 7, 210);
  box(c, q.lamp - 66, 200, 140, 74, 30);
  c.fill();
  box(c, q.sofa, 800, 640, 210, 48);
  c.fill();
  box(c, q.sofa + 40, 690, 560, 200, 48);
  c.fill();
  c.fillRect(0, 1000, W, 90);
}
function house(c, b, plan, x, y) {
  c.fillStyle = NEAR;
  c.fillRect(0, 0, W, H);
  for (let gy = Math.floor(y); gy <= Math.ceil(y); gy++)
    for (let gx = Math.floor(x); gx <= Math.ceil(x); gx++) {
      c.save();
      c.translate((gx - x) * (W + GAP), (gy - y) * (H + GAP));
      box(c, 0, 0, W, H);
      c.clip();
      const id = plan[`${gx},${gy}`];
      if (id) ROOM[id](c, b);
      else empty(c, gx * 5 + gy * 3 + 20);
      c.restore();
    }
}

function morning(c, b) {
  const rel = b - CUE.morning;
  const crane = easeInOut(part(b, CUE.crane - 0.4, CUE.crane + 3.4), 2.4);
  let view = glide(into(LIT.lab), DAWN, easeInOut(part(rel, -2.5, 0.7), 3));
  if (rel > 0.7) view = glide(DAWN, HOME, easeInOut(part(rel, 0.7, 6), 1.6));
  if (crane > 0) view = HOME.map((v, i) => lerp(v, SKY[i], crane));
  const cam = camera(S, view);
  city(c, S, b, cam, {
    words: onTheWall(b),
    power: power(b),
    up: crane,
    lift: easeIn(part(b, CUE.crane - 0.2, CUE.crane + 1.6), 2) * 1.1,
    digits: 1 - smooth(b, CUE.crane + 0.4, CUE.crane + 1.6),
    birds: CUE.morning + 0.4,
    gaze: smooth(rel, 1.6, 2.4) * (1 - smooth(rel, 5, 6)) * 0.9,
    // The roof with the cat stays in the picture a little longer than it should.
    grow: (r) => (r < 0.7 ? -crane * 116 : 0),
    open: (id) => (id === "lab" ? 1 - smooth(rel, -1.4, -0.2) : 0),
    inside: seen("lab", cam, b),
  });
  const t = b - CUE.logo;
  if (t < -0.2) return;
  lockup(c, t, W / 2, 292, 0.86);
  c.textAlign = "center";
  c.fillStyle = CREAM;
  type(c, 67, TEXT, 500);
  lines(c, ["Useful apps, made after the day job."], W / 2, 530, 76, (t - 2.5) * BEAT, (t - 6.7) * BEAT);
  lines(c, ["Got an idea? Build it with us."], W / 2, 530, 76, (t - 7.2) * BEAT);
  type(c, 67, TEXT, 700);
  lines(c, ["afterhourslabs.space"], W / 2, 622, 76, (t - 3.5) * BEAT);
  c.textAlign = "left";
}

/* ---- the time, kept at the bottom of every room ---- */
const INKS = [[0, COPY.savvo.ink], [35, COPY.revivaa.ink], [51.4, COPY.revivaa.ink], [51.5, CREAM], [51.95, CREAM], [52.06, COPY.kinplay.ink], [67.42, COPY.kinplay.ink], [67.5, CREAM], [99, CREAM]].map(([b, h]) => [b, hex(h)]);
function dial(c, b) {
  const show = smooth(b, 20.8, 21.6) * (1 - smooth(b, 30.7, 31.3)) + smooth(b, 36.9, 37.7) * (1 - smooth(b, 84.9, 85.5));
  if (show <= 0) return;
  const i = INKS.findIndex(([at]) => at > b);
  const ink = mix(INKS[i - 1][1], INKS[i][1], part(b, INKS[i - 1][0], INKS[i][0]));
  const m = minutes(b);
  c.save();
  c.globalAlpha = show;
  c.fillStyle = css(ink);
  type(c, 52, DISPLAY, 400, 0);
  const text = `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
  [...text].forEach((ch, n) => {
    c.textAlign = "center";
    c.fillText(ch, LEFT + [14, 43, 66, 89, 118][n], 1006);
  });
  c.textAlign = "left";
  const [x, w] = [LEFT + 164, 470];
  c.globalAlpha = show * 0.4;
  c.fillRect(x, 987, w, 2.5);
  c.globalAlpha = show;
  disc(c, x + w * part(m, 1080, 1800), 988, 11);
  c.restore();
}

/** Draws one moment. `put(weight, draw)` is called for each picture in it: two of them make a dissolve. */
function scene(b, put) {
  const whip = easeInOut(part(b, 50.9, 52.4), 3.4);
  const lift = easeInOut(part(b, 66.85, 68.4), 3.2);
  const pic = (fn) => put(1, (c) => (fn(c), dial(c, b)));
  if (b < 20.6) pic((c) => evening(c, b));
  else if (b < PUSH.from) pic((c) => look(c, lean(b), () => ROOM.savvo(c, b)));
  else if (b < PUSH.to) through(b, (weight, fn) => put(weight, (c) => (fn(c), dial(c, b))));
  else if (b < 50.9) pic((c) => ROOM.revivaa(c, b));
  else if (b < 52.4) pic((c) => house(c, b, { "0,0": "revivaa", "3,1": "kinplay" }, whip * 3, whip));
  else if (b < 66.85) pic((c) => ROOM.kinplay(c, b));
  else if (b < 68.4) pic((c) => house(c, b, { "0,0": "kinplay", "0,-4": "lab" }, 0, lift * -4));
  else if (b < CUE.morning - 2.5) pic((c) => ROOM.lab(c, b));
  else pic((c) => morning(c, b));
}

/* ---- the camera's shutter ---- */
const canvas = new OffscreenCanvas(W, H);
const c = canvas.getContext("2d", { alpha: false });
const screen = document.getElementById("screen");
const lens = new Lens(screen, W, H);
const SHUTTER = 0.55;
/** Fast moves need more moments to blur into one another. */
const FAST = [[3.9, 4.8, 28], [4.8, 6, 20], [6, 13, 40], [13, 14.2, 28], [16.6, 20.6, 28], [PUSH.from, PUSH.to, 28], [50.9, 52.4, 44], [66.85, 68.4, 44], [CUE.morning - 2.5, CUE.morning + 0.7, 40], [CUE.crane - 0.4, CUE.crane + 3.4, 14]];
const moments = (b) => FAST.find(([a, z]) => b >= a && b < z)?.[2] ?? 12;
/** A tiny shift per moment, which smooths every edge. */
const wobble = (i, n) => {
  let f = 1, r = 0;
  for (let k = i + 1; k > 0; k = Math.floor(k / n)) r += (k % n) * (f /= n);
  return r - 0.5;
};
function expose(frame, count) {
  const b = (frame / FPS / BEAT);
  lens.open();
  for (let i = 0; i < count; i++) {
    const t = (frame + ((i + 0.5) / count - 0.5) * SHUTTER) / FPS;
    base = [1, 0, 0, 1, wobble(i, 2), wobble(i, 3)];
    scene(clamp(t / BEAT, 0, END - 1e-6), (weight, draw) => {
      if (weight <= 0) return;
      c.setTransform(...base);
      draw(c);
      lens.expose(canvas, weight / count);
    });
  }
  const outside = 1 - smooth(b, 19, 20) + smooth(b, 32.6, 33.35) * (1 - smooth(b, 35.2, 36)) + smooth(b, CUE.morning - 1.5, CUE.morning);
  lens.close({ glow: 0.05 + 0.05 * outside, vignette: 0.12 * outside });
}

window.film = {
  size: [W, H],
  frames: Math.round(END * BEAT * FPS),
  async ready() {
    await Promise.all([
      loadCovers(),
      loadLogo(),
      ...['400 40px "Tenor Sans"', "400 40px Figtree", "500 40px Figtree", "600 40px Figtree", "700 40px Figtree"].map((f) => document.fonts.load(f, "Aa0₹")),
    ]);
  },
  /** One frame as a PNG. */
  async still(b, count) {
    const t0 = performance.now();
    const frame = Math.round(b * BEAT * FPS);
    expose(frame, count ?? moments(b));
    lens.show(frame);
    const blob = await new Promise((ok) => screen.toBlob(ok, "image/png"));
    window.took = performance.now() - t0;
    return blob;
  },
  /** The soundtrack as a WAV file. */
  async sound() {
    const tracks = await score();
    window.loud = loudness(tracks);
    return wav(tracks);
  },
  /** Frames `from` to `to`, sent in small batches as raw video. */
  async roll(from, to, url) {
    const size = W * H * 1.5;
    const BATCH = 8;
    let sending = Promise.resolve();
    for (let f = from; f < to; f += BATCH) {
      const n = Math.min(BATCH, to - f);
      const reel = new Uint8Array(size * n);
      for (let i = 0; i < n; i++) {
        expose(f + i, moments((f + i) / FPS / BEAT));
        lens.read(reel.subarray(size * i, size * (i + 1)), f + i);
      }
      await sending;
      sending = fetch(url, { method: "POST", body: reel }).then((r) => {
        if (!r.ok) throw new Error(`the renderer said ${r.status}`);
      });
    }
    await sending;
  },
};

/** When render.mjs opens the page it says what it wants in the address. */
const job = query.get("job");
if (job) {
  const send = (extra, body) => fetch(`/?job=${job}${extra}`, { method: "POST", body });
  try {
    await window.film.ready();
    if (query.has("sound")) await send("", await window.film.sound());
    else if (query.has("still")) await send("", await window.film.still(+query.get("still"), 32));
    else await window.film.roll(+query.get("from"), +query.get("to"), `/?job=${job}`);
    await send("&done=1");
  } catch (e) {
    await send(`&error=${encodeURIComponent(e.stack ?? e)}`);
  }
}
