/**
 * The site is one night. `p` is how far through it you are, from 0 to NIGHT.
 * Everything on screen (clock, sky, camera, rooms) is a pure function of `p`.
 */
import { apps, lab, type RoomId } from "@/content/studio";

export type View = [x: number, y: number, width: number];
type Place = "home" | RoomId;
type Leg = { to: number; from: Place; at: Place; hour: number };

/** How much of the night one chapter of a room lasts, and one flight between windows. */
const STEP = 0.8;
const FLIGHT = 0.9;
export const CHAPTERS: Record<RoomId, number> = {
  savvo: apps.savvo.chapters.length,
  revivaa: apps.revivaa.chapters.length,
  kinplay: apps.kinplay.chapters.length,
  lab: lab.length,
};

const LEGS: Leg[] = [];
const arrive = {} as Record<RoomId, number>;
let end = 0;
const leg = (length: number, from: Place, at: Place, hour: number) => LEGS.push({ to: (end += length), from, at, hour });
const stay = (at: RoomId, hour: number) => {
  arrive[at] = end;
  leg(CHAPTERS[at] * STEP, at, at, hour);
};
leg(1.5, "home", "home", 21.5);
leg(FLIGHT, "home", "savvo", 22);
stay("savvo", 22.8);
leg(FLIGHT, "savvo", "revivaa", 23.3);
stay("revivaa", 24.8);
leg(FLIGHT, "revivaa", "kinplay", 25.3);
stay("kinplay", 26);
leg(FLIGHT, "kinplay", "lab", 27);
stay("lab", 28);
leg(1, "lab", "home", 30);
leg(0.4, "home", "home", 30);

export const NIGHT = end;

/** Where in the night a room's chapter is fully open. */
export const stopAt = (id: RoomId, chapter = 0) => arrive[id] + (chapter + 0.5) * STEP;
/** The same, for a chapter of the lab with a link of its own, like /#brand. */
export const stopFor = (id: string) => stopAt("lab", lab.findIndex((c) => c.id === id));
export const chapterAt = (id: RoomId, p: number) => clamp(Math.floor((p - arrive[id]) / STEP), 0, CHAPTERS[id] - 1);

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
