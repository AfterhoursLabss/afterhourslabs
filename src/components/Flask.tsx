"use client";

import { useEffect, useRef } from "react";
import { STAMP } from "@/lib/stamp";

const N = 56;
const LEVEL = -0.26;

type Ctx = CanvasRenderingContext2D;
type Bob = { x: number; y: number; vx: number; vy: number; a: number; r: number; draw: (c: Ctx, s: number) => void };

function dot(c: Ctx, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

/** The three apps' own logos, as things that float. */
function makeBobs(): Bob[] {
  const top = new Path2D("M6.165 34.928L24.598 43.343 53.578 17.496A26 26 0 0 0 6.165 34.928Z");
  const low = new Path2D("M7.409 40.443L25.402 48.657 55.804 21.542A26 26 0 1 1 7.409 40.443Z");
  const stamp = new Path2D(STAMP);
  const at = (x: number, y: number, r: number, draw: Bob["draw"]): Bob => ({ x, y, r, draw, vx: 0, vy: 0, a: 0 });
  return [
    at(-0.42, 0.1, 0.27, (c, s) => {
      c.scale(s / 26, s / 26);
      c.translate(-31, -32);
      c.fillStyle = "#a8e6cf";
      c.fill(top);
      c.fillStyle = "#1f9a73";
      c.fill(low);
    }),
    at(0.36, 0.05, 0.26, (c, s) => {
      c.scale(s / 25, s / 25);
      c.translate(-32, -32);
      c.fillStyle = "#fbfaf7";
      c.fill(stamp);
      c.fillStyle = "#ffb51f";
      c.beginPath();
      c.arc(32, 40, 11, Math.PI, 0);
      c.fill();
      for (const turn of [-50, 0, 50]) {
        c.save();
        c.translate(32, 40);
        c.rotate((turn * Math.PI) / 180);
        c.beginPath();
        c.roundRect(-1.8, -18.5, 3.6, 5, 1.8);
        c.fill();
        c.restore();
      }
      c.fillStyle = "#141217";
      c.beginPath();
      c.roundRect(17, 40, 30, 5, 1);
      c.fill();
    }),
    at(0, 0.45, 0.26, (c, s) => {
      dot(c, -s * 0.33, 0, s * 0.67, "#8b7cf6");
      dot(c, s * 0.33, 0, s * 0.67, "#ffb7c5");
      dot(c, 0, 0, s * 0.2, "#292638");
    }),
  ];
}

/** The logo's flask, filled with something that behaves like a liquid. */
export default function Flask({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const on = useRef(active);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    on.current = active;
    if (active) wake.current();
  }, [active]);

  useEffect(() => {
    const cv = ref.current!;
    const c = cv.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const h = new Float32Array(N);
    const v = new Float32Array(N);
    const bobs = makeBobs();
    const fizz = Array.from({ length: 22 }, (_, i) => ({
      x: ((i * 0.37) % 1.3) - 0.65,
      y: ((i * 0.29) % 1) - 0.1,
      r: 0.008 + (i % 5) * 0.004,
      v: 0.0012 + (i % 4) * 0.0006,
    }));
    const m = { x: 0, y: 0, dx: 0, dy: 0 };
    let W = 0;
    let H = 0;
    let R = 0;
    let cx = 0;
    let cy = 0;
    let tilt = 0;
    let spin = 0;
    let raf = 0;
    let last = 0;
    let held: Bob | null = null;

    function push(at: number, reach: number, force: number) {
      for (let j = -reach; j <= reach; j++)
        if (at + j >= 0 && at + j < N) v[at + j] += force * (1 - Math.abs(j) / (reach + 1));
    }
    const column = (x: number) => Math.round(((x + 1) / 2) * (N - 1));

    function liquid() {
      const lx = (m.x - cx) / R;
      const ly = (m.y - cy) / R;
      spin = (spin - tilt * 0.022 + m.dx * 0.0011) * 0.945;
      tilt = Math.max(-0.55, Math.min(0.55, tilt + spin));
      if (Math.abs(lx) < 1 && Math.abs(ly - LEVEL) < 0.4) push(column(lx), 4, m.dy * 0.0009);
      m.dx *= 0.5;
      m.dy *= 0.5;
      for (let i = 0; i < N; i++) {
        const left = h[Math.max(0, i - 1)];
        const right = h[Math.min(N - 1, i + 1)];
        v[i] = (v[i] - h[i] * 0.018 + (left + right - 2 * h[i]) * 0.24) * 0.978;
      }
      for (let i = 0; i < N; i++) h[i] = Math.max(-0.3, Math.min(0.3, h[i] + v[i]));
      for (const f of fizz) {
        f.y -= f.v;
        if (f.y < LEVEL) f.y = 0.82 - Math.abs(f.x) * 0.4;
      }
      return { lx, ly };
    }

    function collide(a: Bob, b: Bob) {
      const ex = b.x - a.x;
      const ey = b.y - a.y;
      const d = Math.hypot(ex, ey) || 1;
      const overlap = a.r + b.r - d;
      if (overlap <= 0) return;
      const ux = ex / d;
      const uy = ey / d;
      a.x -= (ux * overlap) / 2;
      a.y -= (uy * overlap) / 2;
      b.x += (ux * overlap) / 2;
      b.y += (uy * overlap) / 2;
      const closing = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (closing < 0) {
        a.vx += closing * ux;
        a.vy += closing * uy;
        b.vx -= closing * ux;
        b.vy -= closing * uy;
      }
    }

    function step() {
      const { lx, ly } = liquid();
      bobs.forEach((o, i) => {
        if (held === o) {
          o.vx = (lx - o.x) * 0.3;
          o.vy = (ly - o.y) * 0.3;
        } else {
          const rest = LEVEL + tilt * o.x + 0.1 + 0.13 * i;
          o.vy = (o.vy + (rest - o.y) * 0.0036) * 0.965;
          o.vx = (o.vx - o.x * 0.0007 + spin * 0.06) * 0.978;
        }
        const under = o.y > LEVEL;
        o.x += o.vx;
        o.y += o.vy;
        o.a += o.vx * 0.9;
        const d = Math.hypot(o.x, o.y);
        const most = 0.87 - o.r;
        if (d > most) {
          const nx = o.x / d;
          const ny = o.y / d;
          const out = o.vx * nx + o.vy * ny;
          o.x = nx * most;
          o.y = ny * most;
          if (out > 0) {
            o.vx -= 1.5 * out * nx;
            o.vy -= 1.5 * out * ny;
          }
        }
        for (const other of bobs.slice(i + 1)) collide(o, other);
        if (under !== o.y > LEVEL) push(column(o.x), 5, o.vy * 0.5);
      });
    }

    function glass(k: number) {
      const r = R * k;
      const neck = R * (k < 1 ? 0.21 : 0.3);
      const a = Math.asin(neck / r);
      c.beginPath();
      c.moveTo(-neck, -R * 1.72);
      c.lineTo(-neck, -Math.cos(a) * r);
      c.arc(0, 0, r, -Math.PI / 2 - a, -Math.PI / 2 + a, true);
      c.lineTo(neck, -R * 1.72);
      c.closePath();
    }

    function draw() {
      c.clearRect(0, 0, W, H);
      c.save();
      c.translate(cx, cy);
      c.rotate(tilt * 0.22);
      c.fillStyle = "#f6f1e7";
      glass(1);
      c.fill();
      c.beginPath();
      c.roundRect(-R * 0.42, -R * 1.84, R * 0.84, R * 0.2, R * 0.1);
      c.fill();
      c.fillStyle = "#15142b";
      glass(0.87);
      c.fill();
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
        c.lineTo(u * R * 1.02, (LEVEL + h[i] + tilt * u * 0.8) * R);
      }
      c.lineTo(R * 1.1, R * 1.1);
      c.fill();
      c.strokeStyle = "#ffd27a";
      c.lineWidth = Math.max(1, R * 0.007);
      for (const f of fizz) {
        c.beginPath();
        c.arc(f.x * R, f.y * R, f.r * R, 0, 7);
        c.stroke();
      }
      for (const o of bobs) {
        c.save();
        c.translate(o.x * R, o.y * R);
        c.rotate(o.a);
        o.draw(c, o.r * R);
        c.restore();
      }
      c.restore();

      c.strokeStyle = "rgba(246,241,231,.5)";
      c.lineWidth = R * 0.05;
      c.lineCap = "round";
      c.beginPath();
      c.arc(0, 0, R * 0.74, Math.PI * 1.08, Math.PI * 1.27);
      c.stroke();
      c.restore();
    }

    function size() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = W * d;
      cv.height = H * d;
      R = Math.min(H * 0.33, W * 0.46);
      cx = W / 2;
      cy = H / 2 + R * 0.42;
      c.setTransform(d, 0, 0, d, 0, 0);
      draw();
    }

    function frame(t: number) {
      raf = 0;
      if (!on.current) return;
      // Whole steps of a 60th of a second, so it moves the same on every screen.
      let owed = Math.min(50, t - last);
      if (owed >= 16) {
        while (owed >= 16) {
          step();
          owed -= 16.7;
        }
        last = t - Math.max(0, owed);
        draw();
      }
      raf = requestAnimationFrame(frame);
    }
    wake.current = () => {
      if (raf || calm) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const spot = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const move = (e: PointerEvent) => {
      const q = spot(e);
      m.dx += Math.max(-60, Math.min(60, q.x - m.x));
      m.dy += Math.max(-60, Math.min(60, q.y - m.y));
      m.x = q.x;
      m.y = q.y;
    };
    const down = (e: PointerEvent) => {
      const q = spot(e);
      m.x = q.x;
      m.y = q.y;
      held = bobs.find((o) => Math.hypot((q.x - cx) / R - o.x, (q.y - cy) / R - o.y) < o.r * 1.15) ?? null;
      if (held) cv.setPointerCapture(e.pointerId);
      cv.style.cursor = held ? "grabbing" : "";
    };
    const up = () => {
      held = null;
      cv.style.cursor = "";
    };
    // Lets a finger throw something without the page scrolling under it.
    const touch = (e: TouchEvent) => {
      if (held) e.preventDefault();
    };

    const ro = new ResizeObserver(size);
    ro.observe(cv);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("touchmove", touch, { passive: false });
    if (on.current) wake.current();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("touchmove", touch);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="flask"
      role="img"
      aria-label="A flask of purple liquid with the Savvo, Revivaa and Kinplay logos floating in it"
    />
  );
}
