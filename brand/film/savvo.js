/** Savvo's room: bank messages fly into the phone, the total climbs, and today's building grows a window for each. */
import { BEAT, CUE, minutes } from "./timing.js";
import { crescent } from "./world.js";
import { DISPLAY, TEXT, at, box, clamp, css, disc, easeIn, easeOut, hex, lerp, part, shadow, smooth, spring, type, MOON } from "./tools.js";

export const MINT = "#a8e6cf";
const TOP = new Path2D("M6.165 34.928L24.598 43.343 53.578 17.496A26 26 0 0 0 6.165 34.928Z");
const LOW = new Path2D("M7.409 40.443L25.402 48.657 55.804 21.542A26 26 0 1 1 7.409 40.443Z");
export function savvoMark(c, r, top, low) {
  c.save();
  c.scale(r / 26, r / 26);
  c.translate(-32, -32);
  c.fillStyle = top;
  c.fill(TOP);
  c.fillStyle = low;
  c.fill(LOW);
  c.restore();
}

/** Made up, in the style of real bank messages, as on the site. `*` marks what Savvo reads. */
const MESSAGES = [
  { come: 1.6, land: 3.5, amount: 180, text: ["*Rs.180.00* debited by UPI", "to *Corner Tea Stall*"], from: [860, 190] },
  { come: 3.75, land: 5, amount: 42, text: ["*Rs.42.00* paid from a/c", "XX1234 to *Auto*"], from: [850, 270] },
  { come: 5, land: 6, amount: 649, text: ["*Rs.649.00* spent on card", "XX5678 at *City Cinema*"], from: [885, 120] },
  { come: 6, land: 7, amount: 299, text: ["*Rs.299.00* debited for", "*mobile recharge*"], from: [850, 285] },
  { come: 6.75, land: 7.75, amount: 240, text: ["*Rs.240.00* debited by UPI", "to *Lakshmi Stores*"], from: [875, 160] },
  { come: 7.5, land: 8.5, amount: 85, text: ["*Rs.85.00* debited by UPI", "to *City Metro*"], from: [850, 280] },
  { come: 8.25, land: 9.25, amount: 410, text: ["*Rs.410.00* spent on card", "XX5678 at *Book House*"], from: [880, 140] },
];
export const LANDED = MESSAGES.map((m) => CUE.savvo + m.land);
export const ARRIVED = MESSAGES.map((m) => CUE.savvo + m.come);

const BEFORE = 27947;
const HEIGHTS = [211, 280, 161, 0, 243, 355, 306, 196, 0, 270, 227, 179, 384, 254, 168, 0, 162, 0, 232, 387, 329, 301, 458, 483, 315];
const PAID = [2, 4, 1, 0, 3, 5, 4, 2, 0, 3, 2, 1, 5, 3, 1, 0, 1, 0, 2, 6, 4, 3, 4, 6, 4];
const money = (n) => Math.round(n).toLocaleString("en-IN");

/** The app's home screen at night, redrawn from the real one: 1080 wide, 2400 tall. `sink` drops the skyline out of sight. */
function screen(c, b, dive, sink) {
  const rel = b - CUE.savvo;
  const landed = MESSAGES.filter((m) => rel >= m.land).length;
  const last = MESSAGES[landed - 1];
  const counting = last ? easeOut(((rel - last.land) * BEAT) / 0.38, 3) : 1;
  const today = MESSAGES.slice(0, landed).reduce((n, m) => n + m.amount, 0) - (last ? last.amount * (1 - counting) : 0);
  const total = BEFORE + today;
  const say = (text, x, y, size, colour, weight = 400, font = TEXT, align = "left") => {
    type(c, size, font, weight, font === DISPLAY ? -0.02 : 0);
    c.textAlign = align;
    c.fillStyle = colour;
    c.fillText(text, x, y);
    c.textAlign = "left";
  };
  c.fillStyle = "#0f3d2e";
  c.fillRect(-10, -10, 1100, 1210);

  // Today is the pale one. The rest of the month stands next to it.
  const slot = 1080 / 31;
  const tower = (i, h, paid, wall, window) => {
    const x = i * slot;
    const y = 1194 - h + easeIn(part(sink, i * 0.012, 0.62 + i * 0.012), 2) * 640;
    c.fillStyle = wall;
    c.fillRect(x, y, slot - 3.2, h);
    c.fillStyle = window;
    for (let n = 0; n < paid; n++) c.fillRect(x + 6 + (n % 2) * 12, y + 20 + Math.floor(n / 2) * 25, 8, 14);
  };
  HEIGHTS.forEach((h, i) => tower(i, h || 13, PAID[i], "#1f614a", "#0f3d2e"));
  c.fillStyle = "#18513d";
  if (!sink) c.fillRect(26 * slot, 1181, 5 * slot + 10, 13);
  const grown = MESSAGES.slice(0, landed).reduce((n, m) => n + 24 + m.amount * 0.07, 0) - (last ? (24 + last.amount * 0.07) * (1 - spring((rel - last.land) * BEAT, 300, 16)) : 0);
  tower(25, 40 + grown, landed, MINT, "#0f3d2e");
  c.globalAlpha = 1 - dive;
  at(c, 967, 733, 1, 0, () => crescent(c, 57.5, MOON));
  c.globalAlpha = 1;
  c.fillStyle = "#0b1a14";
  c.fillRect(-10, 1194, 1100, 1300);

  const pale = "#e6f8f0";
  const m = minutes(b);
  say(`${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`, 48, 62, 37, "#fff", 500);
  box(c, 974, 32, 21, 34, 5);
  c.fillStyle = "#fff";
  c.fill();
  say("December", 54, 155, 39, pale, 600);
  say("390 XP", 912, 155, 39, pale, 600, TEXT, "right");
  at(c, 985, 142, 1, 0, () => savvoMark(c, 35, "#2f8e6d", MINT));
  say("Spent so far", 54, 294, 44, "#94cdb7");
  say("₹", 52, 407, 112, pale, 500);
  say(money(total), 132, 479, 213, pale, 400, DISPLAY);
  say(landed ? `₹${money(today)} today, in ${landed} payment${landed > 1 ? "s" : ""}` : "Nothing spent today", 54, 576, 43, pale, 500);

  const quiet = "#9dafa6";
  [["Left in your budget", 40000 - total, 53, 40000], ["Left from your income", 60000 - total, 568, 60000]].forEach(([label, left, x, of]) => {
    say(label, x, 1278, 35, quiet);
    say("₹", x, 1337, 46, "#f2f2f7", 500);
    say(money(left), x + 34, 1368, 92, "#f2f2f7", 400, DISPLAY);
    c.fillStyle = "#1d3128";
    c.fillRect(x - 1, 1434, 460, 5);
    c.fillStyle = MINT;
    c.fillRect(x - 1, 1431, 460 * (1 - left / of), 8);
  });
  c.fillStyle = "#1d3128";
  c.fillRect(512, 1194, 3, 244);
  [1568, 1697].forEach((y) => c.fillRect(52, y, 975, 2.5));
  say("Money in", 53, 1520, 45, "#f2f2f7");
  say("+₹500", 1027, 1520, 45, MINT, 500, TEXT, "right");
  say("Your 2026 recap is ready", 53, 1649, 45, MINT, 600);
}

const PHONE = { x: 1452, y: 118, w: 590 };
const SCALE = PHONE.w / 1080;
/** The stretch of screen with the skyline and the moon. It is the same shape as the film. */
const PANEL = { x: 540, y: 917, h: 554 };
export const divePoint = (S) => [PHONE.x + (PANEL.x - 540) * SCALE, PHONE.y + PANEL.y * SCALE, (S.W * SCALE * PANEL.h) / S.H];
/** Where the app's moon is on the stage, and how big. On the way in the film draws it, because it is also our moon. */
export const appMoon = { x: PHONE.x + (967 - 540) * SCALE, y: PHONE.y + 733 * SCALE, r: 57.5 * SCALE };

function phone(c, b, dive, sink) {
  const rel = b - CUE.savvo;
  const up = spring((rel - 0.5) * BEAT, 90, 14);
  if (up <= 0) return;
  const hit = MESSAGES.reduce((n, m) => n + (rel > m.land ? Math.exp((m.land - rel) * 5) * Math.sin(Math.min(1, (rel - m.land) * 3) * Math.PI) : 0), 0);
  const turn = lerp(0.16, -0.035, up) * (1 - dive) + Math.sin(b * 0.4) * 0.006 * (1 - dive);
  at(c, PHONE.x, PHONE.y + (1 - up) * 1250 + hit * 7, SCALE, 0, () => {
    c.translate(0, 900);
    c.rotate(turn);
    c.translate(-540, -900);
    shadow(c, "rgba(11,53,39,.42)", 90, 60, () => {
      box(c, -30, -30, 1140, 2460, 128);
      c.fillStyle = "#07130e";
      c.fill();
    });
    c.save();
    box(c, 0, 0, 1080, 2400, 100);
    c.clip();
    screen(c, b, dive, sink);
    c.restore();
    disc(c, 540, 50, 17, "#07130e");
  });
}

function bubble(c, m, i, rel) {
  if (rel < m.come || rel > m.land + 0.1) return;
  const pop = spring((rel - m.come) * BEAT, 380, 24);
  const fly = easeIn(part(rel, m.land - 0.62, m.land), 2.4);
  const read = part(rel, m.come + 0.32, m.come + 0.8);
  const [x0, y0] = m.from;
  const x = lerp(x0 + 20 * (1 - pop), 1300, fly);
  const y = lerp(y0 + 60 * (1 - pop), PHONE.y + 232, fly) - Math.sin(fly * Math.PI) * 60;
  const w = 512, h = 142;
  c.save();
  c.globalAlpha = clamp(pop * 2) * (1 - smooth(fly, 0.86, 1));
  at(c, x + w / 2 - 60 * fly, y + h / 2, lerp(0.7 + 0.3 * pop, 0.16, fly), (i % 2 ? 0.022 : -0.028) * (1 - fly), () => {
    shadow(c, "rgba(11,53,39,.3)", 40, 20, () => {
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, [30, 30, 30, 7]);
      c.fillStyle = "#fff";
      c.fill();
    });
    m.text.forEach((line, row) => {
      let tx = -w / 2 + 34;
      const ty = -h / 2 + 60 + row * 44;
      line.split("*").forEach((bit, j) => {
        if (!bit) return;
        const key = j % 2 === 1;
        type(c, 33, TEXT, key ? 700 : 500);
        const wide = c.measureText(bit).width;
        if (key && read > 0) {
          c.fillStyle = MINT;
          box(c, tx - 6, ty - 31, (wide + 12) * easeOut(read * 1.6 - row * 0.4, 3), 42, 8);
          c.fill();
        }
        c.fillStyle = key ? "#0b3527" : "#46685c";
        c.fillText(bit, tx, ty);
        tx += wide;
      });
    });
  });
  c.restore();
}

export function wall(c, b) {
  c.fillStyle = MINT;
  c.fillRect(-4000, -4000, 10000, 9000);
  at(c, 930, 560, 1, (b - CUE.savvo) * 0.006 - 0.05, () => savvoMark(c, 830, "#9ce0c6", "#96dcc1"));
}
/** `dive` straightens the phone as the camera goes in. */
export function savvo(c, b, dive = 0, sink = 0) {
  const rel = b - CUE.savvo;
  wall(c, b);
  phone(c, b, dive, sink);
  MESSAGES.forEach((m, i) => bubble(c, m, i, rel));
  // A ring where each one lands.
  for (const m of MESSAGES) {
    const t = ((rel - m.land) * BEAT) / 0.5;
    if (t <= 0 || t >= 1) continue;
    c.strokeStyle = css(hex(MINT), 0.8 * (1 - t) ** 2);
    c.lineWidth = 7 * (1 - t);
    c.beginPath();
    c.arc(PHONE.x - 95, PHONE.y + 232, 40 + 210 * easeOut(t, 3), 0, 7);
    c.stroke();
  }
}
