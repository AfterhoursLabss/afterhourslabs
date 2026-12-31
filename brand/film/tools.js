/** Small things every scene uses. */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (v, a = 0, b = 1) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Where `v` is between `a` and `b`, from 0 to 1. */
export const part = (v, a, b) => clamp((v - a) / (b - a));
export const easeOut = (t, p = 3) => 1 - (1 - clamp(t)) ** p;
export const easeIn = (t, p = 3) => clamp(t) ** p;
export const easeInOut = (t, p = 3) => ((t = clamp(t)) < 0.5 ? 2 ** (p - 1) * t ** p : 1 - (-2 * t + 2) ** p / 2);
/** 0 to 1 the way a spring gets there. `t` is seconds since it was let go. */
export const spring = (t, stiffness = 260, damping = 22) => {
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t));
};
export const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export const INK = "#15142b";
export const NEAR = "#100f24";
export const CREAM = "#f6f1e7";
export const MOON = "#ffd27a";
export const DISPLAY = '"Tenor Sans"';
export const TEXT = "Figtree";

/** Sets a typeface. `track` is letter spacing in ems. */
export function type(c, size, font = DISPLAY, weight = 400, track = font === DISPLAY ? -0.035 : 0) {
  c.font = `${weight} ${size}px ${font}`;
  c.letterSpacing = `${size * track}px`;
  c.textRendering = "geometricPrecision";
  c.fontKerning = "normal";
}
/** Where each letter of a line starts, kerning included. */
export function letters(c, line) {
  const all = [...line];
  return all.map((ch, i) => ({ ch, x: c.measureText(line.slice(0, all.slice(0, i + 1).join("").length)).width - c.measureText(ch).width }));
}
/**
 * A line that rises into place letter by letter from behind its own baseline, and leaves the same way.
 * `t` is seconds since it started, `gone` seconds since it began to leave.
 */
export function rise(c, line, x, y, size, t, gone = -1, { each = 0.022, time = 0.75, drop = 0.28 } = {}) {
  if (t <= 0) return;
  const all = letters(c, line);
  c.save();
  c.beginPath();
  c.rect(x - size, y - size * 0.98, size * 40, size * (0.98 + drop));
  c.clip();
  all.forEach(({ ch, x: dx }, i) => {
    const come = easeOut((t - i * each) / time, 4);
    const go = gone > 0 ? easeIn((gone - i * each * 0.3) / 0.3, 2.4) : 0;
    if (come <= 0 || go >= 1) return;
    c.fillText(ch, x + dx, y + (1 - come) * size * 1.25 - go * size * 1.2);
  });
  c.restore();
}
/** Lines of plain text that fade up together. */
export function lines(c, text, x, y, gap, t, gone = -1) {
  text.forEach((l, i) => {
    const come = easeOut((t - i * 0.07) / 0.6, 3);
    const go = gone > 0 ? easeOut(gone / 0.25, 2) : 0;
    if (come <= 0 || go >= 1) return;
    c.save();
    c.globalAlpha *= come * (1 - go);
    c.fillText(l, x, y + i * gap + (1 - come) * 26 - go * 14);
    c.restore();
  });
}
export function box(c, x, y, w, h, r = 0) {
  c.beginPath();
  if (r) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}
export function disc(c, x, y, r, fill) {
  if (r <= 0) return;
  if (fill) c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
/** Draws `fn` at (x, y), turned and scaled. */
export function at(c, x, y, scale, turn, fn) {
  if (scale <= 0) return;
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  if (scale !== 1) c.scale(scale, scale);
  fn(c);
  c.restore();
}
/** A soft shadow for the next shape only. */
export function shadow(c, colour, blur, y, fn) {
  const k = c.getTransform().a;
  c.save();
  c.shadowColor = colour;
  c.shadowBlur = blur * k;
  c.shadowOffsetY = y * k;
  fn();
  c.restore();
}
