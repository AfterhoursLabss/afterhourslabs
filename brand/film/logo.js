/** The real logo files, taken apart just enough to come on one letter at a time. Nothing is redrawn. */
import { BEAT } from "./timing.js";
import { at, box, clamp, easeOut, part, spring } from "./tools.js";

const file = (name) => new URL(`../../public/brand/logo/afterhours-labs-${name}.svg`, import.meta.url);
let logo;

/** The left and right edge of one closed outline. */
function edges(d) {
  const xs = [];
  let cmd = "", n = 0;
  for (const t of d.match(/[A-Z]|-?\d+(?:\.\d+)?/g)) {
    if (/[A-Z]/.test(t)) {
      cmd = t;
      n = 0;
    } else if (cmd === "H" || (cmd !== "V" && n++ % 2 === 0)) xs.push(+t);
  }
  return [Math.min(...xs), Math.max(...xs)];
}
export async function loadLogo() {
  const [lockup, mark] = await Promise.all(["lockup-dark-transparent", "mark"].map(async (n) => (await fetch(file(n))).text()));
  const doc = new DOMParser().parseFromString(lockup, "image/svg+xml").documentElement;
  const letters = [];
  for (const p of [...doc.children].filter((n) => n.tagName === "path")) {
    const outlines = p.getAttribute("d").split("Z").filter((s) => s.trim()).map((s) => `${s}Z`);
    const list = outlines.map((d) => [...edges(d), d]).sort((a, b) => a[0] - b[0]);
    let right = -1;
    for (const [a, z, d] of list) {
      if (a < right - 6) letters.at(-1).d += d;
      else letters.push({ d, fill: p.getAttribute("fill") });
      right = Math.max(right, z);
    }
  }
  const flask = new Image();
  flask.src = `data:image/svg+xml,${encodeURIComponent(mark)}`;
  await flask.decode();
  logo = { letters: letters.map((l) => ({ ...l, path: new Path2D(l.d) })), flask, tile: doc.querySelector("rect[rx]").getAttribute("fill") };
}
/** Its size, and the empty space the file keeps around it. */
export const LOCKUP = { w: 1627, h: 480, left: 120, right: 1507 };

/** `b` counts beats from the moment it appears. (x, y) is the middle. */
export function lockup(c, b, x, y, scale) {
  if (b < 0) return;
  const t = b * BEAT;
  at(c, x, y, scale, 0, () => {
    c.translate(-(LOCKUP.left + LOCKUP.right) / 2, -240);
    // The icon, with the flask still rocking from the landing, as in the animated version.
    at(c, 260, 240, spring(t, 210, 15), 0, () => {
      box(c, -140, -140, 280, 280, 65.6);
      c.fillStyle = logo.tile;
      c.fill();
      c.save();
      c.clip();
      at(c, 0, 56, 4.375, 0.24 * Math.exp(-t * 2.1) * Math.sin(t * 13), () => c.drawImage(logo.flask, -18, -38.8, 36, 54));
      // Bubbles, once it settles.
      c.strokeStyle = "#ffd27a";
      for (let i = 0; i < 9; i++) {
        const s = t - 1.1 - i * 0.37;
        if (s <= 0 || s > 1.25) continue;
        const up = s / 1.25;
        c.globalAlpha = Math.min(1, s * 8) * (1 - up) ** 0.7;
        c.lineWidth = 3.4;
        c.beginPath();
        c.arc(Math.sin(i * 2.4) * 46 * up ** 0.8, -106 - up * 62, 5 + (i % 3) * 1.6, 0, 7);
        c.stroke();
      }
      c.restore();
    });
    // Letters come on like windows.
    logo.letters.forEach((l, i) => {
      const s = b - 0.5 - i * 0.125;
      if (s <= 0) return;
      const blink = s < 0.05 ? 0.75 : s < 0.1 ? 0.25 : 1;
      c.globalAlpha = blink * clamp(0.55 + easeOut(part(s, 0.1, 0.5)) * 0.45);
      c.fillStyle = l.fill;
      c.fill(l.path);
    });
    c.globalAlpha = 1;
  });
}
