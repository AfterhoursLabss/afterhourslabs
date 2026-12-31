/** Revivaa's room: pick a quest, go and do it, show it, get Respect, earn the stamp. */
import { BEAT, CUE } from "./timing.js";
import { DISPLAY, TEXT, at, box, disc, easeIn, easeInOut, lerp, part, seeded, shadow, smooth, spring, type } from "./tools.js";

export const AMBER = "#ffb51f";
export const DARK_INK = "#141217";
const PAPER = "#fff6e2";
const STAMP = new Path2D("M13 12L14.75 12A3 3 0 0 0 20.75 12L24.25 12A3 3 0 0 0 30.25 12L33.75 12A3 3 0 0 0 39.75 12L43.25 12A3 3 0 0 0 49.25 12L51 12L51 14A3 3 0 0 0 51 20L51 24A3 3 0 0 0 51 30L51 34A3 3 0 0 0 51 40L51 44A3 3 0 0 0 51 50L51 52L49.25 52A3 3 0 0 0 43.25 52L39.75 52A3 3 0 0 0 33.75 52L30.25 52A3 3 0 0 0 24.25 52L20.75 52A3 3 0 0 0 14.75 52L13 52L13 50A3 3 0 0 0 13 44L13 40A3 3 0 0 0 13 34L13 30A3 3 0 0 0 13 24L13 20A3 3 0 0 0 13 14Z");
const QUESTS = [
  { name: ["Learn", "to swim"], bg: "#bfe3f5", art: "M20 28q4-4 8 0t8 0 8 0M20 36q4-4 8 0t8 0 8 0" },
  { name: ["Run your", "first 5K"], bg: "#cfeec0", art: "M25 43V21h16l-4 5.500 4 5.500H25" },
  { name: ["Sketch every day", "for a week"], bg: "#d9cbff", art: "M22 41l2-7.500 13-13 5.500 5.500-13 13zM34 23.500l5.500 5.500" },
  { name: ["Finally", "try pottery"], bg: "#ffc9b3", art: "M27 21h10M28 21q1 4-3 8-4 8 3 13h8q7-5 3-13-4-4-3-8" },
  { name: ["Catch a", "sunrise ride"], bg: "#ffe58f", art: "M23 37a9 9 0 0 1 18 0M19 42h26M32 20v4M21.500 24l2.500 3M42.500 24l-2.500 3" },
].map((q) => ({ ...q, art: new Path2D(q.art) }));
/** Revivaa's Respect: the "hand fist" from Phosphor Icons (MIT), as the app uses it. */
const FIST = "M200,80H184V64a32,32,0,0,0-56-21.13A32,32,0,0,0,72.21,60.42,32,32,0,0,0,24,88v40a104,104,0,0,0,208,0V112A32,32,0,0,0,200,80Z";
const FINGERS = "M152,48a16,16,0,0,1,16,16V80H136V64A16,16,0,0,1,152,48ZM88,64a16,16,0,0,1,32,0v40a16,16,0,0,1-32,0ZM40,88a16,16,0,0,1,32,0v16a16,16,0,0,1-32,0Zm176,40a88,88,0,0,1-175.92,3.75A31.93,31.93,0,0,0,80,125.13a31.93,31.93,0,0,0,44.58,3.35,32.21,32.21,0,0,0,11.8,11.44A47.88,47.88,0,0,0,120,176a8,8,0,0,0,16,0,32,32,0,0,1,32-32,8,8,0,0,0,0-16H152a16,16,0,0,1-16-16V96h64a16,16,0,0,1,16,16Z";
const FILL = new Path2D(FIST);
const LINE = new Path2D(FIST + FINGERS);
const fist = (c, size) => {
  c.save();
  c.scale(size / 256, size / 256);
  c.translate(-128, -128);
  c.fillStyle = AMBER;
  c.fill(FILL);
  c.fillStyle = DARK_INK;
  c.fill(LINE);
  c.restore();
};
const HAIR = new Path2D("M0 20a20 20 0 0 1 40 0q-9-1-14-9-8 9-26 9z");
const SMILE = new Path2D("M14 23v2M26 23v2M15 30q5 4 10 0");
const face = (c, size, skin, hair) => {
  c.save();
  c.scale(size / 40, size / 40);
  c.translate(-20, -20);
  disc(c, 20, 20, 20, skin);
  c.fillStyle = hair;
  c.fill(HAIR);
  c.strokeStyle = DARK_INK;
  c.lineWidth = 2.2;
  c.lineCap = "round";
  c.stroke(SMILE);
  c.restore();
};
const FACES = [["#e3ad80", "#5a2f22"], ["#c98f62", "#141217"], ["#f0c7a0", "#8a4b2a"], ["#a86f48", "#141217"], ["#e9b98d", "#3a2417"], ["#8d5a3a", "#141217"]];

export const FLICKS = [1.5, 2, 2.5, 3].map((b) => CUE.revivaa + b);
export const DID = CUE.revivaa + 4.25;
export const SNAP = CUE.revivaa + 5;
export const RESPECT = [6.5, 7, 7.25, 7.5, 7.75, 8, 8.25].map((b) => CUE.revivaa + b);
export const SLAMS = [9.5, 11, 11.5, 12, 12.5].map((b) => CUE.revivaa + b);

function stamp(c, quest, size) {
  c.save();
  c.scale(size / 40, size / 40);
  c.translate(-32, -32);
  shadow(c, "rgba(80,45,0,.34)", 3, 1.6, () => {
    c.fillStyle = "#fff";
    c.fill(STAMP);
  });
  c.fillStyle = QUESTS[quest].bg;
  box(c, 17, 16, 30, 32, 1);
  c.fill();
  c.strokeStyle = DARK_INK;
  c.lineWidth = 2.6;
  c.lineCap = c.lineJoin = "round";
  c.stroke(QUESTS[quest].art);
  c.restore();
}
const W = 560, H = 716;
function card(c, fn) {
  shadow(c, "rgba(80,45,0,.42)", 60, 34, () => {
    box(c, -W / 2, -H / 2, W, H, 38);
    c.fillStyle = PAPER;
    c.fill();
  });
  c.save();
  box(c, -W / 2, -H / 2, W, H, 38);
  c.clip();
  c.translate(-W / 2, -H / 2);
  fn();
  c.restore();
}
function quest(c, i, press) {
  const q = QUESTS[i];
  card(c, () => {
    c.fillStyle = DARK_INK;
    type(c, 27, TEXT, 500);
    c.fillText("Side quest", 40, 62);
    type(c, 58, DISPLAY);
    q.name.forEach((l, row) => c.fillText(l, 38, 124 + row * 60));
    c.fillStyle = q.bg;
    box(c, 38, 216, W - 76, 356, 24);
    c.fill();
    at(c, W / 2, 394, 9.4, 0, () => {
      c.translate(-32, -32);
      c.strokeStyle = DARK_INK;
      c.lineWidth = 2.6;
      c.lineCap = c.lineJoin = "round";
      c.stroke(q.art);
    });
    at(c, W / 2, 640, 1 - press * 0.07, 0, () => {
      c.fillStyle = DARK_INK;
      box(c, -(W - 76) / 2, -40, W - 76, 80, 20);
      c.fill();
      c.fillStyle = PAPER;
      type(c, 32, TEXT, 600);
      c.textAlign = "center";
      c.fillText("I did it", 0, 11);
      c.textAlign = "left";
    });
  });
}
/** A ride by the sea at sunrise. */
function photo(c, b) {
  const f = (x, y, w, h, colour) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  f(-10, -10, 420, 270, "#ffcf9e");
  f(-10, 88, 420, 80, "#ffb98f");
  disc(c, 262, 150, 58, "#fff0c2");
  f(-10, 150, 420, 110, "#5b8fb0");
  c.strokeStyle = "#fff0c2";
  c.lineWidth = 5;
  c.lineCap = c.lineJoin = "round";
  const slip = Math.sin(b * 1.2) * 4;
  c.stroke(new Path2D(`M${226 + slip} 164h74M${238 - slip} 178h48M${248 + slip} 192h28`));
  f(-10, 206, 420, 60, "#2f3047");
  c.strokeStyle = DARK_INK;
  c.lineWidth = 6;
  c.stroke(new Path2D("M121 190a29 29 0 1 1-58 0a29 29 0 1 1 58 0M209 190a29 29 0 1 1-58 0a29 29 0 1 1 58 0M92 190l24-44h48l-32 44zM132 190l-20-52M102 138h20M180 190l-20-60h16"));
}
function post(c, b) {
  const given = RESPECT.filter((t) => b >= t).length;
  card(c, () => {
    at(c, 76, 76, 1, 0, () => face(c, 76, "#d79a6c", "#141217"));
    c.fillStyle = DARK_INK;
    type(c, 31, TEXT, 700);
    c.fillText("Meera", 130, 68);
    const wide = c.measureText("Meera ").width;
    type(c, 31, TEXT, 500);
    c.fillText("did it", 130 + wide, 68);
    type(c, 27, TEXT, 500);
    c.fillStyle = "#6b5a3c";
    c.fillText("Catch a sunrise ride", 130, 104);
    c.save();
    box(c, 0, 146, W, 446);
    c.clip();
    c.translate(-90, 146);
    c.scale(1.84, 1.84);
    photo(c, b);
    c.restore();
    const beat = given ? spring((b - RESPECT[given - 1]) * BEAT, 620, 16) : 1;
    at(c, 74, 654, 0.7 + 0.3 * beat, 0, () => fist(c, 76));
    c.fillStyle = DARK_INK;
    type(c, 40, TEXT, 700);
    c.fillText(String(11 + given), 126, 669);
    type(c, 30, TEXT, 500);
    c.fillText("Respect", 196, 667);
  });
}
const PEOPLE = seeded(5);
const FLOATS = RESPECT.slice(1).map((t, i) => ({ t, x: [-330, 318, -300, 345, -352, 300][i], y: [120, 60, -40, 200, 230, -90][i], face: FACES[i], turn: (PEOPLE() - 0.5) * 0.5 }));

function deck(c, b) {
  const rel = b - CUE.revivaa;
  const up = spring((rel - 0.35) * BEAT, 95, 14);
  if (up <= 0) return;
  const flip = part(b, SNAP - 0.45, SNAP + 0.35);
  const away = easeIn(part(b, SLAMS[0] + 0.7, SLAMS[0] + 1.5), 2);
  const hit = b > SLAMS[0] ? Math.exp((SLAMS[0] - b) * 4.5) : 0;
  at(c, 0, (1 - up) * 1150 + away * 1300, 1 - hit * 0.045, lerp(-0.12, 0.022, up) + away * 0.25, () => {
    if (flip < 0.5) {
      const top = FLICKS.filter((t) => b >= t).length;
      const press = Math.sin(part(b, DID, DID + 0.5) * Math.PI);
      for (let i = Math.min(QUESTS.length - 1, top + 1); i >= Math.max(0, top - 1); i--) {
        const gone = i < top ? easeIn(part(b, FLICKS[i] - 0.02, FLICKS[i] + 0.62), 1.6) : 0;
        if (gone >= 1) continue;
        const wait = i > top ? 1 : 0;
        at(c, gone * 1050, wait * 20 - gone * 380, 1 - wait * 0.05, gone * 0.75 + wait * 0.035, () => quest(c, i, press));
      }
      return;
    }
    post(c, b);
  });
}

export function wall(c, b) {
  c.fillStyle = AMBER;
  c.fillRect(-4000, -4000, 10000, 9000);
  const y = 1180 - (b - CUE.revivaa) * 9;
  disc(c, 1440, y, 1010, "#ffbc33");
  disc(c, 1440, y, 640, "#ffc54d");
}
export function revivaa(c, b) {
  wall(c, b);
  const X = 1440, Y = 505;
  const page = spring((b - SLAMS[0] - 0.75) * BEAT, 110, 15);

  // The passport slides in under the first stamp.
  if (page > 0)
    at(c, X, Y + (1 - page) * 1100, 1, lerp(0.1, -0.018, page), () => {
      shadow(c, "rgba(80,45,0,.42)", 60, 34, () => {
        c.fillStyle = DARK_INK;
        box(c, -332, -396, 40, 792, 10);
        c.fill();
        c.fillStyle = PAPER;
        c.beginPath();
        c.roundRect(-314, -396, 640, 792, [8, 34, 34, 8]);
        c.fill();
      });
      at(c, -236, -322, 1, 0, () => face(c, 78, "#d79a6c", "#141217"));
      c.fillStyle = DARK_INK;
      type(c, 40, TEXT, 700);
      c.fillText("Meera", -180, -308);
      const has = SLAMS.filter((t) => b >= t).length;
      const tick = spring((b - SLAMS[has - 1]) * BEAT, 620, 17);
      at(c, 282, -308, 1, 0, () => {
        type(c, 40, TEXT, 500);
        c.textAlign = "right";
        const word = has > 1 ? "stamps" : "stamp";
        c.fillText(word, 0, 0);
        const wide = c.measureText(`${word} `).width;
        at(c, -wide - 12, -14, 0.6 + 0.4 * tick, 0, () => {
          type(c, 40, TEXT, 700);
          c.textAlign = "center";
          c.fillText(String(has), 0, 14);
        });
        c.textAlign = "left";
      });
    });
  const flip = part(b, SNAP - 0.45, SNAP + 0.35);
  at(c, X, Y, 1, 0, () => {
    c.scale(Math.max(0.02, Math.abs(Math.cos(flip * Math.PI))), 1 + Math.sin(flip * Math.PI) * 0.05);
    deck(c, b);
  });
  // The camera going off.
  const flash = b > SNAP ? Math.exp((SNAP - b) * 3.2) : 0;
  if (flash > 0.02) {
    c.fillStyle = `rgba(255,250,235,${0.62 * flash})`;
    c.fillRect(-100, -100, 2200, 1400);
  }

  // Respect: one big fist, then everyone else's.
  const first = (b - RESPECT[0]) * BEAT;
  if (first > 0 && b < SLAMS[0] - 0.2) {
    const s = spring(first, 420, 17);
    const go = easeIn(part(first, 0.55, 0.8), 2);
    c.globalAlpha = 1 - go;
    at(c, X + 4, Y + 10 - go * 60, s * (1 + go * 0.2), (1 - s) * -0.4, () => fist(c, 236));
    c.globalAlpha = 1;
  }
  for (const f of FLOATS) {
    const t = (b - f.t) * BEAT;
    if (t <= 0 || b > SLAMS[0] + 1.2) continue;
    const s = spring(t, 460, 19) * (1 - easeIn(part(b, SLAMS[0] - 0.1, SLAMS[0] + 0.3), 2));
    at(c, X + f.x, Y + f.y - t * 46, s, f.turn * (2 - s), () => {
      disc(c, 0, 0, 62, PAPER);
      face(c, 104, ...f.face);
      at(c, 44, 38, 1, 0.1, () => {
        disc(c, 0, 0, 34, PAPER);
        fist(c, 50);
      });
    });
  }

  // Stamps. The first is huge, then it takes its place on the page.
  SLAMS.forEach((t, i) => {
    const since = b - t;
    if (since < -0.32) return;
    const fall = easeIn(part(since, -0.32, 0), 2);
    const settle = i ? 1 : easeInOut(part(since, 0.62, 1.4), 3);
    const [x, y, r] = [[-150, -148, -0.14], [152, -140, 0.11], [-142, 92, 0.09], [150, 112, -0.08], [8, 276, -0.12]][i];
    const size = i ? 216 : lerp(430, 224, settle);
    const drop = 1 + (1 - fall) * (i ? 1.7 : 2.4);
    const squash = since > 0 ? 1 - 0.09 * Math.exp(-since * 7) * Math.cos(since * 16) : 1;
    c.globalAlpha = smooth(fall, 0, 0.5);
    at(c, X + (i ? x : lerp(6, x, settle)), Y + (i ? y : lerp(-6, y, settle)) + (i ? (1 - page) * 1100 : 0), drop * squash, r + (1 - fall) * 0.35, () => stamp(c, [4, 0, 3, 1, 2][i], size));
    c.globalAlpha = 1;
  });
}
/** How hard the room shakes when something lands on it. */
export const thump = (b) => SLAMS.reduce((n, t, i) => n + (b >= t ? (i ? 0.45 : 1) * Math.exp((t - b) * 5) * Math.cos((b - t) * 26) : 0), 0);
