/** The site's sunrise flock, flown the same way every time so the film can be cut around it. */
import { clamp, seeded } from "./tools.js";

const rnd = seeded(77);
const FLOCK = Array.from({ length: 13 }, (_, i) => {
  const row = Math.ceil(i / 2);
  return { behind: row * (34 + rnd() * 16), aside: (i % 2 ? 1 : -1) * row * (11 + rnd() * 12), size: 13 + rnd() * 7, beat: rnd() * 6, pace: 11 + rnd() * 4, rest: rnd() * 6 };
});
/** Where the front of the flock is, `t` seconds after it set off. */
const SPEED = 330;
export const lead = (t) => ({ x: -40 + t * SPEED, y: 330 - t * 52 + Math.sin(t * 1.1) * 26 });

export function flock(c, t, colour) {
  if (t < 0) return;
  c.fillStyle = colour;
  for (const b of FLOCK) {
    const p = lead(t - b.behind / SPEED);
    const drift = Math.sin(t * 0.8 + b.rest) * b.size * 0.8;
    const effort = clamp(Math.sin(t * 1.1 + b.rest) * 1.8 + 1.1);
    const s = b.size;
    const tip = -(0.16 + Math.sin(b.beat + t * b.pace) * 0.66 * effort) * s;
    const over = tip * 0.4 - s * 0.4;
    const under = tip * 0.4 - s * 0.03;
    c.save();
    c.translate(p.x + drift, p.y + b.aside + drift * 0.6);
    c.rotate(-0.14);
    c.beginPath();
    c.moveTo(-s, tip);
    c.quadraticCurveTo(-s * 0.44, over, 0, -s * 0.06);
    c.quadraticCurveTo(s * 0.44, over, s, tip);
    c.quadraticCurveTo(s * 0.4, under, 0, s * 0.24);
    c.quadraticCurveTo(-s * 0.4, under, -s, tip);
    c.fill();
    c.restore();
  }
}
