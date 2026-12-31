/** Kinplay's room: a quick game, then all the others. */
import { BEAT, CUE } from "./timing.js";
import { at, box, disc, easeInOut, easeOut, lerp, part, seeded, shadow, spring } from "./tools.js";

export const VIOLET = "#cbbfff";
export const PLUM = "#292638";
const YOU = "#6d5ae6", US = "#ff9fb3";
/** Square by square, until three in a row wins it. */
const MOVES = [4, 1, 0, 8, 6, 3, 2];
const LINE = [2, 4, 6];
export const PLAYED = MOVES.map((_, i) => CUE.kinplay + 1.5 + i * 0.5);
export const WON = CUE.kinplay + 5;
export const TURN = CUE.kinplay + 6;
const CELL = 196, GAP = 16, PITCH = CELL + GAP;

let covers = [];
/** Kinplay's own covers. They are vectors, so they are drawn once at the size the film needs. */
export async function loadCovers() {
  const games = await (await fetch(new URL("kinplay-covers.json", import.meta.url))).json();
  covers = await Promise.all(
    games.map(async (g) => {
      const img = new Image();
      img.src = `data:image/svg+xml,${encodeURIComponent(g.svg.replace(/<text /g, '<text font-family="Figtree, Arial" '))}`;
      await img.decode();
      const k = new OffscreenCanvas(400, 400).getContext("2d");
      k.drawImage(img, -120, 0, 640, 400);
      return k.canvas;
    }),
  );
}
function piece(c, who, r, s) {
  if (s <= 0) return;
  disc(c, 0, 0, r * s, who ? US : YOU);
  if (who) disc(c, 0, 0, r * 0.34 * s, PLUM);
}
/** Which game goes where. A game is never closer than five squares to itself. */
const coverAt = (x, y) => ((((x + 5 * y) * 19 + 8) % 24) + 24) % 24;
const WALL = (() => {
  const rnd = seeded(9);
  const list = [];
  for (let ring = 0; ring < 7; ring++)
    for (let y = -ring; y <= ring; y++)
      for (let x = -ring; x <= ring; x++) if (Math.max(Math.abs(x), Math.abs(y)) === ring) list.push({ x, y, ring, d: Math.hypot(x, y), cover: coverAt(x, y), late: rnd() });
  return list;
})();

export function wall(c, b) {
  c.fillStyle = VIOLET;
  c.fillRect(-4000, -4000, 10000, 9000);
  const t = (b - CUE.kinplay) * 5;
  disc(c, 640 + t, 640, 800, "#beb0ff");
  disc(c, 1560 - t, 470, 720, "#d9cbf8");
}
export function kinplay(c, b) {
  const rel = b - CUE.kinplay;
  wall(c, b);
  const up = spring((rel - 0.3) * BEAT, 105, 15);
  if (up <= 0) return;
  const won = b >= WON;
  const open = easeInOut(part(b, TURN + 1.1, TURN + 3.6), 3);
  const drift = Math.max(0, b - TURN - 1.1);
  // The wall leans the way the words do, and slides along its own lean.
  at(c, lerp(1440, 1530, open), 505 + (1 - up) * 1150, lerp(1, 0.88, open), lerp(0.1, 0, up) + open * 0.14, () => {
    c.translate(0, -drift * 17 * open);
    for (const q of WALL) {
      const cell = (q.y + 1) * 3 + q.x + 1;
      const board = q.ring < 2;
      const since = (b - TURN - 1.25 - q.d * 0.27 - q.late * 0.18) * BEAT;
      const pop = board ? 1 : spring(since, 260, 20);
      if (pop <= 0) continue;
      const x = q.x * PITCH, y = q.y * PITCH;
      if (q.x < -2) continue; // The left of the room is for the words.
      const turn = board ? part(b, TURN + (q.x + q.y + 2) * 0.13, TURN + 0.62 + (q.x + q.y + 2) * 0.13) : 1;
      const face = turn >= 0.5;
      at(c, x, y, pop, 0, () => {
        c.scale(Math.max(0.02, Math.abs(Math.cos(turn * Math.PI))), 1);
        if (!face) {
          c.fillStyle = "#efeaff";
          box(c, -CELL / 2, -CELL / 2, CELL, CELL, 34);
          c.fill();
          const i = MOVES.indexOf(cell);
          if (i < 0) return;
          const s = spring((b - PLAYED[i]) * BEAT, 480, 20);
          const quiet = won && !LINE.includes(cell) ? 1 - 0.4 * easeOut((b - WON) / 0.4) : 1;
          const cheer = won && LINE.includes(cell) ? 1 + 0.16 * Math.sin(part(b, WON + LINE.indexOf(cell) * 0.14, WON + 0.6 + LINE.indexOf(cell) * 0.14) * Math.PI) : 1;
          piece(c, i % 2, CELL * 0.335, s * quiet * cheer);
          return;
        }
        shadow(c, "rgba(41,38,56,.24)", 26 * (board ? open : 1), 14 * (board ? open : 1), () => {
          c.fillStyle = "#fff";
          box(c, -CELL / 2, -CELL / 2, CELL, CELL, 34);
          c.fill();
        });
        c.save();
        box(c, -CELL / 2 + 7, -CELL / 2 + 7, CELL - 14, CELL - 14, 28);
        c.clip();
        c.drawImage(covers[q.cover], -CELL / 2 + 7, -CELL / 2 + 7, CELL - 14, CELL - 14);
        c.restore();
      });
    }
  });
}
export function kinplayMark(c, r) {
  disc(c, -r * 0.33, 0, r * 0.67, "#8b7cf6");
  disc(c, r * 0.33, 0, r * 0.67, "#ffb7c5");
  disc(c, 0, 0, r * 0.2, PLUM);
}
