/** The film is cut to its music. Every cue is in beats, and both the picture and the score read them from here. */
import { clamp, easeInOut, part, seeded, smooth, spring } from "./tools.js";

export const BPM = 125;
export const BEAT = 60 / BPM;
export const END = 108;
export const FPS = 60;

export const CUE = {
  strike: 4,
  three: 14.5,
  leave: 17,
  savvo: 20,
  revivaa: 36,
  kinplay: 52,
  lab: 68,
  morning: 88,
  crane: 94,
  logo: 96,
};

/** The three lights, one note each. They come back whenever the three apps are together. */
export const LIGHTS = [14.5, 15.25, 16];
/** At dawn they answer, and a fourth one comes on. That one is whoever joins next. */
export const DAWN_LIGHTS = [1, 1.75, 2.5, 3.25].map((b) => CUE.morning + b);

/**
 * The studio's windows go out in time with the music: [beat, column, row]. The higher the floor, the higher
 * the note. A few that are close together go out as pairs.
 */
export const LIT_CELLS = { savvo: [4, 1], revivaa: [1, 3], kinplay: [4, 4] };
export const DARK = (() => {
  const beats = [5, 5.5, 6, 6.5, 7, 7.25, 7.5, 7.75, 8, 8.25, 8.5, 8.75, 9, 9.25, 9.5, 9.75, 10, 10.25, 10.5, 10.75, 11, 11.25, 11.5, 11.75, 12, 12.25, 12.5, 13, 13.5];
  const rows = [6, 4, 2, 0, 7, 5, 3, 1, 6, 4, 2, 0, 5, 3, 1, 0, 7, 5, 4, 2, 6, 3, 1, 0, 5, 2, 7, 4, 6];
  const taken = new Set(Object.values(LIT_CELLS).map(String));
  const rnd = seeded(23);
  const list = [];
  const take = (b, r) => {
    const free = [0, 1, 2, 3, 4, 5].filter((c) => !taken.has(String([c, r])));
    if (!free.length) return;
    const c = free[Math.floor(rnd() * free.length)];
    taken.add(String([c, r]));
    list.push([b, c, r]);
  };
  beats.forEach((b, i) => {
    take(b, rows[i]);
    if (i > 8 && i % 4 === 1) take(b, (rows[i] + 4) % 8);
  });
  return list;
})();

/** Minutes since midnight on the first evening. It strikes six, races to half past nine, and is never late again. */
export function minutes(b) {
  if (b < CUE.strike + 0.9) return 1079 + clamp(spring((b - CUE.strike) * BEAT, 420, 24), 0, 1.06);
  if (b < 14) return 1080 + 210 * easeInOut(part(b, CUE.strike + 0.9, 13.8), 2.4);
  const marks = [[14, 1290], [17.5, 1290], [20, 1318], [33, 1388], [36, 1412], [51.5, 1512], [53, 1524], [67.5, 1602], [69, 1620], [85.4, 1764], [87.6, 1799], [88, 1799]];
  for (let i = 1; i < marks.length; i++) {
    const [[a, from], [z, to]] = [marks[i - 1], marks[i]];
    if (b < z) return from + (to - from) * part(b, a, z);
  }
  return 1799 + clamp(spring((b - CUE.morning) * BEAT, 420, 24), 0, 1.06);
}
export const hour = (b) => minutes(b) / 60;

/** How far the traffic has gone. It races while the evening does. */
export const traffic = (b) => b * 34 + 9200 * easeInOut(part(b, CUE.strike + 0.5, 14.2), 2.2) + 1500 * smooth(b, CUE.morning - 1, CUE.morning + 6);
