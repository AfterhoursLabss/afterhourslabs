/**
 * The site is one night. `p` is how far through it you are, from 0 to NIGHT.
 * Everything on screen (clock, sky, camera, rooms) is a pure function of `p`.
 */
import type { RoomId } from "@/content/studio";

export type View = [x: number, y: number, width: number];
type Place = "home" | RoomId;
type Leg = { to: number; from: Place; at: Place; hour: number };

const LEGS: Leg[] = [
  { to: 2.1, from: "home", at: "home", hour: 21.5 },
  { to: 3.4, from: "home", at: "savvo", hour: 22 },
  { to: 4.3, from: "savvo", at: "savvo", hour: 22.6 },
  { to: 5.7, from: "savvo", at: "reviva", hour: 23.6 },
  { to: 6.6, from: "reviva", at: "reviva", hour: 24.2 },
  { to: 8.0, from: "reviva", at: "kinplay", hour: 25.2 },
  { to: 8.9, from: "kinplay", at: "kinplay", hour: 25.8 },
  { to: 10.3, from: "kinplay", at: "lab", hour: 27 },
  { to: 11.3, from: "lab", at: "lab", hour: 27.6 },
  { to: 12.9, from: "lab", at: "home", hour: 30 },
  { to: 13.4, from: "home", at: "home", hour: 30 },
];

export const NIGHT = LEGS[LEGS.length - 1].to;

/** Where in the night each room is fully open. */
export const STOPS: Record<RoomId, number> = { savvo: 3.75, reviva: 6.05, kinplay: 8.4, lab: 10.75 };

const START_HOUR = 18;

function legAt(p: number) {
  const i = LEGS.findIndex((l) => p <= l.to);
  const n = i === -1 ? LEGS.length - 1 : i;
  const start = n === 0 ? 0 : LEGS[n - 1].to;
  return { n, leg: LEGS[n], t: Math.min(1, Math.max(0, (p - start) / (LEGS[n].to - start))) };
}

export function hourAt(p: number) {
  const { n, leg, t } = legAt(p);
  const from = n === 0 ? START_HOUR : LEGS[n - 1].hour;
  return from + (leg.hour - from) * t;
}

export function clock(hour: number) {
  const m = Math.round(hour * 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function viewAt(p: number, places: Record<Place, View>): View {
  const { leg, t } = legAt(p);
  if (leg.from === leg.at) return places[leg.at];
  return glide(places[leg.from], places[leg.at], ease(t));
}

/** Smooth zoom between two views (van Wijk and Nuij): pulls back, travels, then moves in. */
function glide([x0, y0, w0]: View, [x1, y1, w1]: View, t: number): View {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const d2 = dx * dx + dy * dy;
  const d = Math.sqrt(d2);
  const b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (4 * w0 * d);
  const b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (4 * w1 * d);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const s = t * (r1 - r0) + r0;
  const u = (w0 / (2 * d)) * (Math.cosh(r0) * Math.tanh(s) - Math.sinh(r0));
  return [x0 + u * dx, y0 + u * dy, (w0 * Math.cosh(r0)) / Math.cosh(s)];
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
