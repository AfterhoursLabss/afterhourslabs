/** A loose flock that crosses the sky at sunrise. No two are the same, and they scatter if you get close. */
import { clamp } from "./night";

type Point = { x: number; y: number };
type Bird = Point & {
  vx: number;
  vy: number;
  /** Its place in the flock. */
  behind: number;
  aside: number;
  size: number;
  /** Where its wings are, how fast it beats them, and when it rests. */
  beat: number;
  pace: number;
  rest: number;
  effort: number;
  fright: number;
};

const between = (a: number, b: number) => a + Math.random() * (b - a);
const SHY = 120;

export class Birds {
  /** The middle of the flock while it's in view, for anyone watching. */
  at: Point | null = null;
  private flock: Bird[] = [];
  private wait = 0.3;
  private age = 0;
  private last = 0;
  private dir = 1;
  private path = { y: 0, climb: 0, wave: 0, bend: 0, speed: 0, edge: 0 };

  /** Clears the sky, ready for the next morning. */
  leave() {
    this.flock = [];
    this.at = null;
    this.wait = 0.3;
  }

  private gather(w: number, h: number, top: number, bottom: number) {
    const size = clamp(Math.min(w, h) * 0.019, 7.5, 16);
    const count = Math.round(between(6, 12));
    this.age = 0;
    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.path = {
      y: between(top + (bottom - top) * 0.3, bottom),
      climb: -between(0.1, 0.5) * (bottom - top),
      wave: between(0.04, 0.12) * (bottom - top),
      bend: between(0, 6),
      speed: 62 + w * between(0.075, 0.1),
      edge: size * 5,
    };
    this.flock = Array.from({ length: count }, (_, i) => {
      // One in front, the rest falling back on either side, none of them quite in line.
      const row = Math.ceil(i / 2);
      const behind = row * size * between(2, 3.3);
      const aside = (i % 2 ? 1 : -1) * row * size * between(0.5, 1.5);
      return {
        x: this.dir > 0 ? -this.path.edge - behind : w + this.path.edge + behind,
        y: this.path.y + aside,
        vx: this.dir * this.path.speed,
        vy: 0,
        behind,
        aside,
        size: size * between(0.72, 1.2),
        beat: between(0, 6),
        pace: between(15, 20),
        rest: between(0, 6),
        effort: 1,
        fright: 0,
      };
    });
  }

  /** `top` and `bottom` are the stretch of sky they fly in. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, top: number, bottom: number, time: number, pointer: Point | null) {
    const dt = clamp((time - this.last) / 1000, 0, 0.05);
    this.last = time;
    if (!this.flock.length) {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.gather(w, h, top, bottom);
    }
    this.age += dt;

    const { dir, path } = this;
    const gone = path.speed * this.age - path.edge;
    const t = gone / w;
    const lead = { x: dir > 0 ? gone : w - gone, y: path.y + path.climb * t + Math.sin(t * 5 + path.bend) * path.wave };
    const middle = { x: 0, y: 0, n: 0 };
    let left = 0;

    for (const b of this.flock) {
      const drift = Math.sin(this.age * 0.8 + b.rest) * b.size;
      let ax = (lead.x - dir * b.behind + drift - b.x) * 5 - (b.vx - dir * path.speed) * 3.4;
      let ay = (lead.y + b.aside + drift * 0.6 - b.y) * 5 - b.vy * 3.4;
      b.fright = Math.max(0, b.fright - dt * 0.9);
      if (pointer) {
        const dx = b.x - pointer.x;
        const dy = b.y - pointer.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < SHY) {
          const push = (1 - d / SHY) * 3600;
          ax += (dx / d) * push;
          ay += (dy / d) * push;
          b.fright = 1;
        }
      }
      b.vx += ax * dt;
      b.vy += ay * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // A few wingbeats, then a glide.
      const effort = Math.max(b.fright, clamp(Math.sin(this.age * 1.1 + b.rest) * 1.8 + 0.9));
      b.effort += (effort - b.effort) * Math.min(1, dt * 5);
      b.beat += dt * b.pace * (0.4 + 0.6 * b.effort + 0.5 * b.fright);
      this.bird(ctx, b);

      if (dir > 0 ? b.x > w + path.edge : b.x < -path.edge) left++;
      if (b.x > 0 && b.x < w) {
        middle.x += b.x;
        middle.y += b.y;
        middle.n++;
      }
    }
    this.at = middle.n ? { x: middle.x / middle.n, y: middle.y / middle.n } : null;
    if (left === this.flock.length) {
      this.leave();
      this.wait = between(1.5, 5);
    }
  }

  /** Two curved wings that meet at a small body. */
  private bird(ctx: CanvasRenderingContext2D, b: Bird) {
    const s = b.size;
    const tip = -(0.16 + Math.sin(b.beat) * 0.66 * b.effort) * s;
    const over = tip * 0.4 - s * 0.4;
    const under = tip * 0.4 - s * 0.03;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(clamp(Math.atan2(b.vy, Math.abs(b.vx)) * 0.7, -0.6, 0.6) * Math.sign(b.vx || 1));
    ctx.beginPath();
    ctx.moveTo(-s, tip);
    ctx.quadraticCurveTo(-s * 0.44, over, 0, -s * 0.06);
    ctx.quadraticCurveTo(s * 0.44, over, s, tip);
    ctx.quadraticCurveTo(s * 0.4, under, 0, s * 0.24);
    ctx.quadraticCurveTo(-s * 0.4, under, -s, tip);
    ctx.fill();
    ctx.restore();
  }
}
