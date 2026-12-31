/** The lab: a light clicks on, the three apps drop into the flask, and then somebody's idea does. */
import { BEAT, CUE } from "./timing.js";
import { CREAM, INK, MOON, css, hex, mix, at, box, clamp, disc, lerp, smooth, spring } from "./tools.js";
import { savvoMark } from "./savvo.js";
import { kinplayMark } from "./kinplay.js";

export const CLICK = CUE.lab + 1;
/** The three lights' rhythm again, and then the idea. */
export const PLOPS = [3.5, 4.25, 5, 7].map((b) => CUE.lab + b);
export const BULB = CUE.lab + 7.5;
export const SWIRLS = [[9.5, 0.045], [10.5, -0.07], [11.5, 0.08], [12.5, -0.085], [13.5, 0.09], [14.5, -0.095], [15.5, 0.1], [16.5, -0.09], [17.5, 0.07]].map(([b, f]) => [CUE.lab + b, f]);

const N = 56, LEVEL = -0.2, RATE = 60;
const STAMP = new Path2D("M13 12L14.75 12A3 3 0 0 0 20.75 12L24.25 12A3 3 0 0 0 30.25 12L33.75 12A3 3 0 0 0 39.75 12L43.25 12A3 3 0 0 0 49.25 12L51 12L51 14A3 3 0 0 0 51 20L51 24A3 3 0 0 0 51 30L51 34A3 3 0 0 0 51 40L51 44A3 3 0 0 0 51 50L51 52L49.25 52A3 3 0 0 0 43.25 52L39.75 52A3 3 0 0 0 33.75 52L30.25 52A3 3 0 0 0 24.25 52L20.75 52A3 3 0 0 0 14.75 52L13 52L13 50A3 3 0 0 0 13 44L13 40A3 3 0 0 0 13 34L13 30A3 3 0 0 0 13 24L13 20A3 3 0 0 0 13 14Z");
export function revivaaMark(c, r) {
  c.save();
  c.scale(r / 25, r / 25);
  c.translate(-32, -32);
  c.fillStyle = "#fbfaf7";
  c.fill(STAMP);
  c.fillStyle = "#ffb51f";
  c.beginPath();
  c.arc(32, 40, 11, Math.PI, 0);
  c.fill();
  for (const turn of [-50, 0, 50]) at(c, 32, 40, 1, (turn * Math.PI) / 180, () => (box(c, -1.8, -18.5, 3.6, 5, 1.8), c.fill()));
  c.fillStyle = "#141217";
  box(c, 17, 40, 30, 5, 1);
  c.fill();
  c.restore();
}
/** An idea, which is still only a light bulb. `on` is how bright. */
export function bulb(c, r, on) {
  c.fillStyle = css(mix(hex("#8f88cf"), hex("#fff3d2"), on));
  c.beginPath();
  c.arc(0, -r * 0.24, r * 0.74, Math.PI * 0.78, Math.PI * 0.22);
  c.lineTo(r * 0.3, r * 0.56);
  c.lineTo(-r * 0.3, r * 0.56);
  c.closePath();
  c.fill();
  c.strokeStyle = css(mix(hex("#4a4492"), hex("#ffae1a"), on));
  c.lineWidth = r * 0.1;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  [[-0.17, 0.5], [-0.26, -0.2], [-0.09, 0], [0, -0.22], [0.09, 0], [0.26, -0.2], [0.17, 0.5]].forEach(([x, y]) => c.lineTo(x * r, y * r));
  c.stroke();
  c.fillStyle = CREAM;
  box(c, -r * 0.33, r * 0.58, r * 0.66, r * 0.17, r * 0.08);
  c.fill();
  box(c, -r * 0.27, r * 0.8, r * 0.54, r * 0.16, r * 0.08);
  c.fill();
}
/** It blinks once, then stays on. */
const idea = (b) => {
  const t = b - BULB;
  return t < 0 ? 0 : t < 0.08 ? 0.9 : t < 0.18 ? 0.15 : 1;
};
const MARKS = [(c, r) => savvoMark(c, r, "#a8e6cf", "#1f9a73"), revivaaMark, kinplayMark, (c, r, b) => bulb(c, r * 1.12, idea(b))];

/** The liquid from the site, worked out once from the first drop so any frame can look up its moment. */
const LIFE = (() => {
  const from = (CUE.lab - 1) * BEAT;
  const steps = Math.ceil((CUE.morning + 4) * BEAT * RATE - from * RATE);
  const h = new Float32Array(N), v = new Float32Array(N);
  const bobs = PLOPS.map((b, i) => ({ hit: b * BEAT, x: [-0.03, 0.03, 0, 0.02][i], y: LEVEL - 0.1, vx: [-0.011, 0.012, 0.004, -0.004][i], vy: 0, a: 0, r: i < 3 ? 0.255 : 0.27, in: false }));
  const life = [];
  let tilt = 0, spin = 0;
  const push = (x, reach, force) => {
    const at = Math.round(((x + 1) / 2) * (N - 1));
    for (let j = -reach; j <= reach; j++) if (at + j >= 0 && at + j < N) v[at + j] += force * (1 - Math.abs(j) / (reach + 1));
  };
  for (let n = 0; n < steps; n++) {
    const t = from + n / RATE;
    for (const [b, f] of SWIRLS) if (Math.abs(t - b * BEAT) < 0.5 / RATE) spin += f;
    spin = (spin - tilt * 0.022) * 0.955;
    tilt = clamp(tilt + spin, -0.5, 0.5);
    for (let i = 0; i < N; i++) v[i] = (v[i] - h[i] * 0.018 + (h[Math.max(0, i - 1)] + h[Math.min(N - 1, i + 1)] - 2 * h[i]) * 0.24) * 0.976;
    for (let i = 0; i < N; i++) h[i] = clamp(h[i] + v[i], -0.3, 0.3);
    bobs.forEach((o, i) => {
      if (!o.in) {
        if (t < o.hit) return;
        o.in = true;
        o.vy = 0.085;
        push(o.x, 5, 0.075);
        push(o.x - 0.3, 3, -0.03);
        push(o.x + 0.3, 3, -0.03);
      }
      const rest = LEVEL + tilt * o.x + [0.12, 0.24, 0.36, 0.08][i];
      o.vy = (o.vy + (rest - o.y) * 0.0046) * 0.955;
      o.vx = (o.vx - o.x * 0.0007 + spin * 0.06) * 0.978;
      o.x += o.vx;
      o.y += o.vy;
      o.a += o.vx * 0.9 + spin * 0.3;
      const d = Math.hypot(o.x, o.y), most = 0.86 - o.r;
      if (d > most) {
        const [nx, ny] = [o.x / d, o.y / d];
        const out = o.vx * nx + o.vy * ny;
        o.x = nx * most;
        o.y = ny * most;
        if (out > 0) {
          o.vx -= 1.4 * out * nx;
          o.vy -= 1.4 * out * ny;
        }
      }
      for (const q of bobs) {
        if (q === o || !q.in) continue;
        const [ex, ey] = [q.x - o.x, q.y - o.y];
        const gap = Math.hypot(ex, ey) || 1;
        const over = o.r + q.r - gap;
        if (over <= 0) continue;
        const [ux, uy] = [ex / gap, ey / gap];
        o.x -= (ux * over) / 2;
        o.y -= (uy * over) / 2;
        q.x += (ux * over) / 2;
        q.y += (uy * over) / 2;
        const closing = (q.vx - o.vx) * ux + (q.vy - o.vy) * uy;
        if (closing < 0) {
          o.vx += closing * ux * 0.9;
          o.vy += closing * uy * 0.9;
          q.vx -= closing * ux * 0.9;
          q.vy -= closing * uy * 0.9;
        }
      }
    });
    life.push({ h: Float32Array.from(h), tilt, bobs: bobs.map(({ x, y, a, in: wet }) => ({ x, y, a, wet })) });
  }
  return {
    at(t) {
      const n = clamp((t - from) * RATE, 0, life.length - 1.001);
      const i = Math.floor(n), f = n - i;
      const [p, q] = [life[i], life[i + 1]];
      return { h: (j) => lerp(p.h[j], q.h[j], f), tilt: lerp(p.tilt, q.tilt, f), bobs: p.bobs.map((o, j) => (q.bobs[j].wet ? { x: lerp(o.x, q.bobs[j].x, f), y: lerp(o.y, q.bobs[j].y, f), a: lerp(o.a, q.bobs[j].a, f), wet: true } : { ...o, wet: false })) };
    },
  };
})();
const FIZZ = Array.from({ length: 34 }, (_, i) => ({ x: ((i * 0.37) % 1.4) - 0.7, y: (i * 0.29) % 1, r: 0.008 + (i % 5) * 0.0046, v: 0.1 + (i % 4) * 0.05 }));
const DROPS = Array.from({ length: 32 }, (_, i) => ({ of: i % 4, vx: (((i * 0.618) % 1) - 0.5) * 1.5, vy: -1.5 - ((i * 0.37) % 1) * 1.7, r: 0.012 + ((i * 0.23) % 1) * 0.02 }));

/** The logo's flask. `R` is the radius of its belly. */
function flask(c, x, y, R, b) {
  const t = b * BEAT;
  const { h, tilt, bobs } = LIFE.at(t);
  const glass = (k) => {
    const r = R * k, neck = R * (k < 1 ? 0.21 : 0.3), a = Math.asin(neck / r);
    c.beginPath();
    c.moveTo(-neck, -R * 1.72);
    c.lineTo(-neck, -Math.cos(a) * r);
    c.arc(0, 0, r, -Math.PI / 2 - a, -Math.PI / 2 + a, true);
    c.lineTo(neck, -R * 1.72);
    c.closePath();
  };
  // Whatever is still on its way down falls in front of the sky and into the neck.
  const falling = (o, i) => {
    const left = PLOPS[i] * BEAT - t;
    if (left > 0.62) return null;
    const drop = 0.5 * 26 * ((0.62 - left) ** 2) - 0.5 * 26 * 0.62 ** 2;
    return { x: o.x, y: LEVEL - 0.12 + drop, a: left * (i - 1) * 2 };
  };
  const loose = () =>
    bobs.forEach((o, i) => {
      const p = o.wet ? o : falling(o, i);
      if (!p) return;
      const small = o.wet ? spring(t - PLOPS[i] * BEAT, 300, 18) : 0;
      at(c, p.x * R, p.y * R, 1, p.a, () => MARKS[i](c, R * lerp(0.18, 0.255, small), b));
    });
  at(c, x, y, 1, tilt * 0.22, () => {
    c.fillStyle = CREAM;
    glass(1);
    c.fill();
    c.fillStyle = INK;
    glass(0.87);
    c.fill();
    c.save();
    c.clip();
    c.save();
    c.rotate(-tilt * 0.22);
    const g = c.createLinearGradient(0, -R * 0.4, 0, R);
    g.addColorStop(0, "#6a5fd8");
    g.addColorStop(1, "#2a2662");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-R * 1.1, R * 1.1);
    for (let i = 0; i < N; i++) {
      const u = (i / (N - 1)) * 2 - 1;
      c.lineTo(u * R * 1.02, (LEVEL + h(i) + tilt * u * 0.8) * R);
    }
    c.lineTo(R * 1.1, R * 1.1);
    c.fill();
    c.strokeStyle = "#ffd27a";
    c.lineWidth = R * 0.0085;
    for (const f of FIZZ) {
      const y = 0.8 - ((f.y + t * f.v) % 1);
      if (y < LEVEL + 0.03) continue;
      c.globalAlpha = smooth(y, LEVEL + 0.02, LEVEL + 0.12);
      c.beginPath();
      c.arc((f.x + Math.sin(t * 2 + f.y * 9) * 0.012) * R, y * R, f.r * R, 0, 7);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (const d of DROPS) {
      const s = t - PLOPS[d.of] * BEAT;
      if (s <= 0 || s > 0.9) continue;
      const y = LEVEL + d.vy * s + 3.4 * s * s;
      if (y < LEVEL + 0.02) disc(c, d.vx * s * R * 0.5, y * R, d.r * R, "#8b82e6");
    }
    const lit = idea(b);
    if (lit > 0) {
      // Its light carries through the liquid.
      const o = bobs[3];
      const g = c.createRadialGradient(o.x * R, (o.y - 0.05) * R, 0, o.x * R, (o.y - 0.05) * R, R * 0.95);
      const glow = lit * (0.94 + 0.06 * Math.sin(t * 7));
      g.addColorStop(0, css(hex(MOON), 0.62 * glow));
      g.addColorStop(0.35, css(hex(MOON), 0.24 * glow));
      g.addColorStop(1, css(hex(MOON), 0));
      c.fillStyle = g;
      c.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
    }
    loose();
    c.restore();
    c.restore();
    // The lip hides the seam between the sky above and the neck.
    c.fillStyle = CREAM;
    box(c, -R * 0.42, -R * 1.84, R * 0.84, R * 0.2, R * 0.1);
    c.fill();
    c.strokeStyle = "rgba(246,241,231,.5)";
    c.lineWidth = R * 0.05;
    c.lineCap = "round";
    c.beginPath();
    c.arc(0, 0, R * 0.74, Math.PI * 1.08, Math.PI * 1.27);
    c.stroke();
  });
  // Above the lip, before they go in.
  c.save();
  c.beginPath();
  c.rect(x - R, -3000, R * 2, y - R * 1.84 + 3000);
  c.clip();
  c.translate(x, y);
  bobs.forEach((o, i) => {
    const p = o.wet ? null : falling(o, i);
    if (p) at(c, p.x * R, p.y * R, 1, p.a, () => MARKS[i](c, R * 0.18, b));
  });
  c.restore();
}

/** Old tubes take a moment to come on. */
export const lamp = (b) => {
  const t = b - CLICK;
  if (t < 0) return 0;
  if (t < 0.09) return 0.9;
  if (t < 0.2) return 0.08;
  if (t < 0.28) return 0.75;
  if (t < 0.34) return 0.3;
  return 1;
};
export function lab(c, b) {
  c.fillStyle = INK;
  c.fillRect(-4000, -4000, 10000, 9000);
  const on = lamp(b);
  const warm = idea(b);
  disc(c, 1440, 600, 640, css(mix(hex("#211f47"), hex("#2a2650"), warm)));
  disc(c, 1440, 600, 452, css(mix(hex("#28255a"), hex("#3a3263"), warm)));
  flask(c, 1440, 628, 296, b);
  if (on < 1) {
    c.fillStyle = `rgba(9,8,20,${0.955 * (1 - on)})`;
    c.fillRect(-4000, -4000, 10000, 9000);
  }
}
