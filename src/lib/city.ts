/** The city: a small world drawn on one canvas, so it stays sharp at any zoom. */
import type { RoomId } from "@/content/studio";
import { Birds } from "./birds";
import { clamp, clock, smooth, type View } from "./night";

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

const GROUND = 900;
const CREAM = hex("#f6f1e7");
const MOON = hex("#ffd27a");

export type Rect = { x: number; y: number; w: number; h: number };

export const LIT: Record<RoomId, Rect & { color: string }> = {
  savvo: { x: 1204, y: 430, w: 46, h: 58, color: "#a8e6cf" },
  revivaa: { x: 976, y: 590, w: 46, h: 58, color: "#ffb51f" },
  kinplay: { x: 1204, y: 670, w: 46, h: 58, color: "#cbbfff" },
  lab: { x: 1010, y: 262, w: 78, h: 40, color: "#5a4fc4" },
};

type Win = Rect & { warm: RGB; off: number; glow: number; dim: RGB };
type Block = Rect & { shade: number; wins: Win[] };

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const WARM = ["#ffcf87", "#f4b860", "#ffe0ae", "#e8a24f"].map(hex);

function build(): { blocks: Block[]; stars: { x: number; y: number; r: number; t: number }[] } {
  const rnd = seeded(11);
  const special = Object.values(LIT);
  const block = (x: number, top: number, w: number, shade: number, cw: number, ch: number, gx: number, gy: number, lit = 0.6): Block => {
    const wins: Win[] = [];
    const cols = Math.floor((w - gx) / (cw + gx));
    const pad = (w - cols * (cw + gx) + gx) / 2;
    for (let y = top + gy * 1.8; y + ch < GROUND + 40; y += ch + gy)
      for (let c = 0; c < cols; c++) {
        const wx = x + pad + c * (cw + gx);
        if (special.some((s) => Math.abs(s.x - wx) < 8 && Math.abs(s.y - y) < 8)) continue;
        const on = rnd() < lit;
        wins.push({ x: wx, y, w: cw, h: ch, warm: WARM[(rnd() * 4) | 0], off: on ? 18.5 + rnd() ** 0.8 * 2.7 : 0, glow: 0, dim: hex("#23214a") });
      }
    return { x, y: top, w, h: GROUND + 700 - top, shade, wins };
  };
  const far: Block[] = [];
  for (let x = -900; x < 2600; ) {
    const w = 90 + rnd() * 130;
    far.push(block(x, 520 + rnd() * 190, w, 1, 9, 13, 11, 15, 0.42));
    x += w + rnd() * 14;
  }
  const mid = [
    block(640, 560, 180, 0.55, 20, 28, 18, 24, 0.55),
    block(1440, 480, 230, 0.55, 20, 28, 18, 24, 0.55),
    block(1700, 600, 260, 0.45, 22, 30, 20, 26, 0.5),
  ];
  const main: Block = { x: 864, y: 310, w: 512, h: 1300, shade: 0.12, wins: [] };
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 6; c++) {
      const x = 900 + c * 76;
      const y = 350 + r * 80;
      if (special.some((s) => s.x === x && s.y === y)) continue;
      const on = rnd() < 0.72;
      main.wins.push({ x, y, w: 46, h: 58, warm: WARM[(rnd() * 4) | 0], off: on ? 18.7 + rnd() * 2.5 : 0, glow: 0, dim: hex("#211f45") });
    }
  const stars = Array.from({ length: 150 }, () => ({ x: rnd(), y: rnd() * 0.75, r: 0.4 + rnd() * 1.1, t: rnd() * 6 }));
  return { blocks: [...far, ...mid, main], stars };
}

const SKY: [number, RGB, RGB, RGB][] = [
  [18, hex("#473d86"), hex("#f09a7d"), hex("#5a4a86")],
  [19.3, hex("#2c2860"), hex("#a9628f"), hex("#3d3568")],
  [21, hex("#141330"), hex("#383277"), hex("#24214d")],
  [27, hex("#0e0d22"), hex("#2a2662"), hex("#1d1b40")],
  [28.7, hex("#2a2a66"), hex("#a86f9d"), hex("#38335f")],
  [30, hex("#4e5fb2"), hex("#ffc79c"), hex("#6a5f9a")],
];

function skyAt(hour: number) {
  let i = SKY.findIndex((k) => k[0] >= hour);
  if (i <= 0) i = i === 0 ? 1 : SKY.length - 1;
  const [a, b] = [SKY[i - 1], SKY[i]];
  const t = clamp((hour - a[0]) / (b[0] - a[0]));
  return { top: mix(a[1], b[1], t), low: mix(a[2], b[2], t), haze: mix(a[3], b[3], t) };
}

/** The colour at the very top of the sky. */
export const skyTop = (hour: number) => css(skyAt(hour).top);

export class City {
  private world = build();
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private birds = new Birds();
  private gaze = 0;
  pointer: { x: number; y: number } | null = null;
  /** 0 to 1 while the page opens. */
  intro = 1;

  constructor(private canvas: HTMLCanvasElement, private font: string) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
  }

  resize(w: number, h: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  }

  private get tall() {
    return this.w / this.h < 0.85;
  }

  get places(): Record<"home" | RoomId, View> {
    const { w, h } = this;
    const width = Math.min(1600, (900 * w) / h);
    // On tall screens the studio fills the middle, with the words underneath.
    const tall = Math.max(590, (w * 513) / (h * 0.4));
    const home: View = this.tall ? [1120, 745 - (0.1 * h * tall) / w, tall] : [800, GROUND - (width * h) / w / 2, width];
    const into = (r: Rect): View => [r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, (r.h * w) / h) * 0.94];
    return {
      home,
      savvo: into(LIT.savvo),
      revivaa: into(LIT.revivaa),
      kinplay: into(LIT.kinplay),
      lab: into(LIT.lab),
    };
  }

  /** Where a piece of the world is on screen. */
  project(r: Rect, [x, y, width]: View): Rect {
    const k = this.w / width;
    return { x: (r.x - x) * k + this.w / 2, y: (r.y - y) * k + this.h / 2, w: r.w * k, h: r.h * k };
  }

  draw(view: View, hour: number, time: number) {
    const { ctx, w, h, dpr } = this;
    const k = w / view[2];
    const zoom = Math.log2(this.places.home[2] / view[2]);
    const night = smooth(hour, 19, 21) * (1 - smooth(hour, 28, 29.6));
    const sky = skyAt(hour);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.9);
    g.addColorStop(0, css(sky.top));
    g.addColorStop(1, css(sky.low));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (night > 0)
      for (const s of this.world.stars) {
        ctx.fillStyle = css(CREAM, night * (0.45 + 0.3 * Math.sin(time * 0.0012 + s.t)));
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, 7);
        ctx.fill();
      }

    this.sun(hour);
    this.digits(hour, zoom);
    this.moon(hour, night);
    this.morning(hour, zoom, time);

    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (w / 2 - view[0] * k), dpr * (h / 2 - view[1] * k));
    const left = view[0] - view[2] / 2;
    const right = view[0] + view[2] / 2;
    const top = view[1] - (h / k) / 2;
    const bottom = view[1] + (h / k) / 2;
    const near = hex("#100f24");
    const px = this.pointer ? { x: (this.pointer.x - w / 2) / k + view[0], y: (this.pointer.y - h / 2) / k + view[1] } : null;

    for (const b of this.world.blocks) {
      if (b.x > right || b.x + b.w < left) continue;
      const wall = mix(near, sky.haze, b.shade);
      ctx.fillStyle = css(wall);
      ctx.fillRect(b.x, b.y, b.w, b.h);
      if (b.shade < 0.2) {
        this.roof(b, wall, hour, time);
        // On tall screens the front rooftop is out of view, so the cat sits up here.
        if (this.tall) this.cat(1204, 299, wall, view, time);
      }
      for (const q of b.wins) {
        if (q.x > right || q.x + q.w < left || q.y > bottom || q.y + q.h < top) continue;
        if (px && q.w > 15) {
          const d = Math.hypot(q.x + q.w / 2 - px.x, q.y + q.h / 2 - px.y);
          if (d < q.w * 1.1) q.glow = 1;
        }
        const on = Math.max(q.off ? 1 - smooth(hour, q.off, q.off + 0.08) : 0, q.glow);
        q.glow = Math.max(0, q.glow - 0.012);
        ctx.fillStyle = css(mix(mix(wall, q.dim, 0.75), q.warm, on));
        ctx.fillRect(q.x, q.y, q.w, q.h);
        if (q.w > 15) this.frame(q, wall);
      }
    }
    for (const id of Object.keys(LIT) as RoomId[]) {
      const r = LIT[id];
      const on = id === "lab" ? smooth(hour, 25.6, 26.2) : 1;
      const wall = mix(near, sky.haze, 0.12);
      ctx.fillStyle = css(mix(mix(wall, hex("#211f45"), 0.75), hex(r.color), on));
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (r.w * k < 260) this.frame(r, wall);
    }
    this.parapet(near, sky.haze);
    if (!this.tall) this.cat(556, 556, mix(near, sky.haze, 0.03), view, time);
    this.ground(near, zoom);
  }

  /** Street-level dark, so the dial (and on phones, the words) stay readable. */
  private ground(near: RGB, zoom: number) {
    const { ctx, w, h, dpr, tall } = this;
    const a = 1 - smooth(zoom, 0.3, 1.6);
    if (a <= 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const from = h * (tall ? 0.6 : 0.8);
    const g = ctx.createLinearGradient(0, from, 0, h);
    g.addColorStop(0, css(near, 0));
    g.addColorStop(tall ? 0.16 : 0.62, css(near, (tall ? 1 : 0.93) * a));
    g.addColorStop(1, css(near, a));
    ctx.fillStyle = g;
    ctx.fillRect(0, from, w, h - from);
  }

  private frame(r: Rect, wall: RGB) {
    const { ctx } = this;
    ctx.fillStyle = css(wall);
    ctx.fillRect(r.x + r.w / 2 - r.w * 0.02, r.y, r.w * 0.04, r.h);
    ctx.fillStyle = css(mix(wall, hex("#39356b"), 0.5));
    ctx.fillRect(r.x - r.w * 0.08, r.y + r.h, r.w * 1.16, r.w * 0.08);
  }

  /** The studio's roof: a ledge, the lab, and an antenna with a blinking light. */
  private roof(b: Block, wall: RGB, hour: number, time: number) {
    const { ctx } = this;
    ctx.fillStyle = css(mix(wall, hex("#39356b"), 0.4));
    ctx.fillRect(b.x - 12, b.y - 12, b.w + 24, 14);
    ctx.fillStyle = css(wall);
    ctx.beginPath();
    ctx.moveTo(988, 300);
    ctx.lineTo(988, 254);
    ctx.lineTo(1049, 232);
    ctx.lineTo(1110, 254);
    ctx.lineTo(1110, 300);
    ctx.fill();
    ctx.fillRect(1290, 190, 3, 112);
    ctx.fillRect(1278, 214, 27, 2.5);
    ctx.fillRect(1282, 226, 19, 2.5);
    ctx.fillStyle = `rgba(255,120,110,${Math.sin(time * 0.003) > 0.4 ? 1 : 0.2})`;
    ctx.beginPath();
    ctx.arc(1291.5, 188, 3.4, 0, 7);
    ctx.fill();
  }

  /** The dark rooftop in front, where the words sit. */
  private parapet(near: RGB, haze: RGB) {
    const { ctx } = this;
    ctx.fillStyle = css(mix(near, haze, 0.03));
    ctx.fillRect(-900, 568, 1500, 1000);
    ctx.fillRect(-900, 556, 1512, 14);
  }

  /** Birds, once the sun is on its way. They fly in front of the clock and behind the buildings. */
  private morning(hour: number, zoom: number, time: number) {
    const light = smooth(hour, 28.9, 29.6) * (1 - smooth(zoom, 0.2, 0.9));
    if (light <= 0) return this.birds.leave();
    const { ctx, w, h, tall } = this;
    ctx.fillStyle = css(hex("#211d45"), 0.92 * light);
    this.birds.draw(ctx, w, h, h * (tall ? 0.1 : 0.12), h * (tall ? 0.19 : 0.42), time, this.pointer);
  }

  /** It keeps the studio company, and watches the birds go by. */
  private cat(x: number, y: number, fur: RGB, view: View, time: number) {
    const { ctx, w } = this;
    const { at } = this.birds;
    const seen = at ? clamp((at.x - ((x - view[0]) * w) / view[2] - w / 2) / (w * 0.3), -1, 1) : 0;
    this.gaze += (seen - this.gaze) * 0.06;
    ctx.fillStyle = css(fur);
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.ellipse(0, -13, 11, 15, 0, 0, 7);
    ctx.fill();
    ctx.save();
    ctx.translate(-5 + this.gaze * 5, -31 - Math.abs(this.gaze) * 1.5);
    ctx.rotate(this.gaze * 0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.5, 7.5, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(-7, -12);
    ctx.lineTo(-1, -6);
    ctx.lineTo(2, -6.5);
    ctx.lineTo(6.5, -12);
    ctx.lineTo(8, -1);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(8, -3);
    const sway = Math.sin(time * 0.0014) * 7;
    ctx.bezierCurveTo(24, -2, 26 + sway, -12, 22 + sway, -24);
    ctx.stroke();
    ctx.restore();
  }

  private sun(hour: number) {
    const { ctx, w, h } = this;
    const set = 1 - smooth(hour, 18, 19.1);
    const rise = smooth(hour, 28.9, 30);
    const up = Math.max(set, rise);
    if (up <= 0) return;
    const r = Math.min(w, h) * 0.09;
    ctx.fillStyle = css(set > 0 ? hex("#ffb98a") : hex("#fff0cf"));
    ctx.beginPath();
    ctx.arc(w * (this.tall ? 0.1 : 0.455), h * ((this.tall ? 0.56 : 0.8) - up * 0.2), r, 0, 7);
    ctx.fill();
  }

  private moon(hour: number, night: number) {
    if (night <= 0) return;
    const { ctx, w, h } = this;
    const t = clamp((hour - 19) / 10);
    const r = Math.min(w, h) * 0.055;
    ctx.save();
    ctx.globalAlpha = night;
    ctx.translate(w * (0.06 + t * 0.88), h * (0.42 - Math.sin(t * Math.PI) * 0.29));
    ctx.rotate(-0.5);
    ctx.fillStyle = css(MOON);
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.bezierCurveTo(-r * 0.62, -r * 0.62, -r * 0.62, r * 0.62, 0, r);
    ctx.fill();
    ctx.restore();
  }

  /** The clock, standing behind the skyline. */
  private digits(hour: number, zoom: number) {
    const fade = 1 - smooth(zoom, 0.5, 2.4);
    if (fade <= 0) return;
    const { ctx, w, h } = this;
    const size = Math.min(w * 0.385, h * 0.62);
    const slot = size * 0.545;
    const colon = size * 0.27;
    const total = slot * 4 + colon;
    const rise = (1 - this.intro) * size * 0.9;
    ctx.save();
    ctx.globalAlpha = fade * this.intro;
    ctx.fillStyle = css(CREAM);
    ctx.font = `${size}px ${this.font}`;
    ctx.textAlign = "center";
    ctx.translate(w / 2, h * (this.tall ? 0.265 : 0.52) + rise);
    ctx.scale(1 + zoom * 0.06, 1 + zoom * 0.06);
    let x = -total / 2;
    for (const c of clock(hour)) {
      const s = c === ":" ? colon : slot;
      ctx.fillText(c, x + s / 2, c === ":" ? -size * 0.06 : 0);
      x += s;
    }
    ctx.restore();
  }
}
