// The flat artwork that goes on the props: the game cards, the passport, the rubber stamp and the wordmark.
// Drawn in a browser with the real font. Run `python3 sound/fetch.py` first, it brings the font.
//
//   node art.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { open } from "./browser.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "work", "tex");
mkdirSync(join(OUT, "covers"), { recursive: true });

const covers = JSON.parse(readFileSync(join(HERE, "kinplay-covers.json"), "utf8"));
const lockup = readFileSync(
  join(HERE, "../../public/brand/logo/afterhours-labs-lockup-dark-transparent.svg"),
  "utf8",
).replace(/<metadata>[\s\S]*?<\/metadata>/, "");

const page = join(OUT, "page.html");
writeFileSync(
  page,
  `<!doctype html><meta charset="utf-8"><style>
    @font-face { font-family: Figtree; src: url(../fonts/Figtree.woff2); font-weight: 300 900 }
    body { margin: 0; background: #fff; font-family: Figtree }
    #covers { display: grid; grid-template-columns: repeat(4, 640px) }
    #covers svg { display: block }
  </style><div id="covers">${covers.map((c) => c.svg).join("")}</div>`,
);

const tab = await open(pathToFileURL(page).href, { width: 2560, height: 2400 });
await new Promise((r) => setTimeout(r, 1200));
await tab.js(`Promise.all(["500 20px Figtree", "700 20px Figtree", "800 20px Figtree"]
  .map((f) => document.fonts.load(f))).then(() => document.fonts.ready).then(() => 1)`);

for (let i = 0; i < covers.length; i++) {
  const clip = { x: (i % 4) * 640, y: Math.floor(i / 4) * 400, width: 640, height: 400, scale: 1 };
  const shot = await tab.cmd("Page.captureScreenshot", { format: "png", clip });
  writeFileSync(join(OUT, "covers", `${String(i).padStart(2, "0")}.png`), Buffer.from(shot.data, "base64"));
}

/** Runs drawing code in the page; whatever it leaves in `cv` becomes the PNG. */
async function draw(name, code) {
  const png = await tab.js(`(async () => { ${code}; return cv.toDataURL("image/png") })()`);
  writeFileSync(join(OUT, name), Buffer.from(png.split(",")[1], "base64"));
}

await tab.js(String.raw`
// the same "random" every time
window.rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);

window.mk = (w, h) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext("2d")];
};

// words set around a circle
window.arc = (x, t, cx, cy, r, mid, size, flip, track = 0) => {
  x.save();
  x.font = "800 " + size + "px Figtree";
  x.textAlign = "center";
  x.textBaseline = "middle";
  const ws = [...t].map((ch) => x.measureText(ch).width + track);
  const W = ws.reduce((a, b) => a + b, 0);
  let a = mid + ((flip ? 1 : -1) * W) / 2 / r;
  [...t].forEach((ch, i) => {
    const d = ws[i] / 2 / r;
    a += (flip ? -1 : 1) * d;
    x.save();
    x.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    x.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2));
    x.fillText(ch, 0, 0);
    x.restore();
    a += (flip ? -1 : 1) * d;
  });
  x.restore();
};

// real rubber never prints evenly
window.worn = (cv, k = 1) => {
  const x = cv.getContext("2d"), w = cv.width, h = cv.height;
  x.save();
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < (w * h) / 520 * k; i++) {
    const s = Math.pow(rnd(), 7) * w * 0.022 + 0.7;
    x.globalAlpha = 0.25 + rnd() * 0.7;
    x.beginPath();
    x.ellipse(rnd() * w, rnd() * h, s, s * (0.4 + rnd() * 0.7), rnd() * 3, 0, 7);
    x.fill();
  }
  for (let i = 0; i < 26 * k; i++) {
    const X = rnd() * w, Y = rnd() * h, R = w * (0.05 + rnd() * 0.13);
    const g = x.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, "rgba(0,0,0," + 0.28 * rnd() + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.globalAlpha = 1;
    x.fillStyle = g;
    x.fillRect(X - R, Y - R, 2 * R, 2 * R);
  }
  x.restore();
  return cv;
};

// Revivaa's sunrise, as a stamp that says SIDE QUEST DONE
window.seal = (col, n = 1300) => {
  const [cv, x] = mk(n, n);
  const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
  const line = (x0, y0, x1, y1) => { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
  x.translate(n / 2, n / 2);
  x.scale(n / 100, n / 100);
  x.strokeStyle = x.fillStyle = col;
  x.lineCap = x.lineJoin = "round";
  ring(47, 2.1);
  ring(43.6, 0.9);
  ring(29.5, 0.9);
  arc(x, "SIDE QUEST", 0, 0, 36.4, -Math.PI / 2, 11.2, false, 1.1);
  arc(x, "DONE", 0, 0, 36.4, Math.PI / 2, 11.2, true, 2.2);
  for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 36.4, 3, 1.5, 0, 7); x.fill(); }
  x.lineWidth = 3.4;
  line(-21, 9, 21, 9);
  x.beginPath();
  x.arc(0, 9, 11.5, Math.PI, 0);
  x.closePath();
  x.fill();
  x.lineWidth = 3;
  for (const deg of [-90, -138, -42]) {
    const a = (deg * Math.PI) / 180;
    line(Math.cos(a) * 16.5, 9 + Math.sin(a) * 16.5, Math.cos(a) * 22.5, 9 + Math.sin(a) * 22.5);
  }
  x.lineWidth = 1.7;
  for (const y of [14.5, 19])
    for (const s of [[-13, -3], [2, 14]]) line(s[0] * (y > 15 ? 0.72 : 1), y, s[1] * (y > 15 ? 0.72 : 1), y);
  return cv;
};
1`);

await draw("seal.png", `const cv = worn(seal("#d9720a"), .8)`);

// the raised rubber: mirrored, slightly soft
await draw(
  "relief.png",
  `const s = seal("#ffffff"), [cv, x] = mk(1300, 1300);
  x.fillStyle = "#000"; x.fillRect(0, 0, 1300, 1300);
  x.translate(1300, 0); x.scale(-1, 1); x.filter = "blur(2px)"; x.drawImage(s, 0, 0)`,
);

// Revivaa's Respect fist is from Phosphor Icons (MIT)
const FIST =
  "M200,80H184V64a32,32,0,0,0-56-21.13A32,32,0,0,0,72.21,60.42,32,32,0,0,0,24,88v40a104,104,0,0,0,208,0V112A32,32,0,0,0,200,80ZM152,48a16,16,0,0,1,16,16V80H136V64A16,16,0,0,1,152,48ZM88,64a16,16,0,0,1,32,0v40a16,16,0,0,1-32,0ZM40,88a16,16,0,0,1,32,0v16a16,16,0,0,1-32,0Zm176,40a88,88,0,0,1-175.92,3.75A31.93,31.93,0,0,0,80,125.13a31.93,31.93,0,0,0,44.58,3.35,32.21,32.21,0,0,0,11.8,11.44A47.88,47.88,0,0,0,120,176a8,8,0,0,0,16,0,32,32,0,0,1,32-32,8,8,0,0,0,0-16H152a16,16,0,0,1-16-16V96h64a16,16,0,0,1,16,16Z";

await draw(
  "passport.png",
  `const W = 2640, H = 1875, [cv, x] = mk(W, H);
  x.fillStyle = "#f1e6cd";
  x.fillRect(0, 0, W, H);

  // the fine lines real passports have
  for (let p = 0; p < 2; p++) {
    x.save();
    x.beginPath();
    x.rect(p * 1320, 0, 1320, H);
    x.clip();
    x.lineWidth = 1.5;
    for (let k = 0; k < 46; k++) {
      x.strokeStyle = k % 2 ? "rgba(214,150,60,.30)" : "rgba(96,140,140,.26)";
      x.beginPath();
      for (let a = 0; a <= 6.3; a += .02) {
        const r = 150 + k * 24 + 26 * Math.sin(a * 9 + k * .35) + 10 * Math.sin(a * 17 - k * .2);
        const X = p * 1320 + 660 + Math.cos(a) * r, Y = 1000 + Math.sin(a) * r * .92;
        a ? x.lineTo(X, Y) : x.moveTo(X, Y);
      }
      x.stroke();
    }
    x.restore();
  }

  // the fold
  const g = x.createLinearGradient(1190, 0, 1450, 0);
  g.addColorStop(0, "rgba(90,60,20,0)");
  g.addColorStop(.49, "rgba(70,45,15,.42)");
  g.addColorStop(.51, "rgba(70,45,15,.42)");
  g.addColorStop(1, "rgba(90,60,20,0)");
  x.fillStyle = g;
  x.fillRect(1190, 0, 260, H);

  x.fillStyle = "#7a5a2c";
  x.textBaseline = "middle";
  x.font = "700 40px Figtree";
  x.letterSpacing = "7px";
  x.textAlign = "left";
  x.fillText("SIDE QUESTS", 90, 96);
  x.textAlign = "right";
  x.fillText("SIDE QUESTS", W - 90, 96);
  x.font = "500 40px Figtree";
  x.letterSpacing = "2px";
  x.fillText("23", W - 90, H - 88);
  x.textAlign = "left";
  x.fillText("22", 90, H - 88);

  const put = (cx, cy, w, h, rot, col, fn) => {
    const [s, q] = mk(w, h);
    q.strokeStyle = q.fillStyle = col;
    q.lineJoin = q.lineCap = "round";
    q.textAlign = "center";
    q.textBaseline = "middle";
    fn(q, w, h);
    worn(s, 1.1);
    x.save();
    x.globalCompositeOperation = "multiply";
    x.globalAlpha = .86;
    x.translate(cx, cy);
    x.rotate(rot);
    x.drawImage(s, -w / 2, -h / 2);
    x.restore();
  };
  const L = (q, t, f, X, Y, ls = 2) => { q.font = f; q.letterSpacing = ls + "px"; q.fillText(t, X, Y); };

  put(400, 520, 560, 560, -.17, "#1f5f86", (q, w) => {
    q.lineWidth = 12; q.beginPath(); q.arc(w / 2, w / 2, 262, 0, 7); q.stroke();
    q.lineWidth = 5; q.beginPath(); q.arc(w / 2, w / 2, 238, 0, 7); q.stroke();
    arc(q, "SUNDAY SWIM", w / 2, w / 2, 196, -Math.PI / 2, 56, false, 5);
    arc(q, "14 NOV", w / 2, w / 2, 196, Math.PI / 2, 50, true, 6);
    q.lineWidth = 17;
    for (const y of [-42, 14, 70]) {
      q.beginPath();
      q.moveTo(w / 2 - 105, w / 2 + y);
      for (let i = 0; i < 3; i++) {
        const X = w / 2 - 105 + i * 70;
        q.quadraticCurveTo(X + 17, w / 2 + y - 32, X + 35, w / 2 + y);
        q.quadraticCurveTo(X + 52, w / 2 + y + 32, X + 70, w / 2 + y);
      }
      q.stroke();
    }
  });
  put(940, 470, 560, 330, .11, "#2e7a45", (q, w, h) => {
    q.lineWidth = 13; q.beginPath(); q.roundRect(12, 12, w - 24, h - 24, 30); q.stroke();
    q.lineWidth = 4; q.beginPath(); q.roundRect(32, 32, w - 64, h - 64, 16); q.stroke();
    L(q, "FIRST 5K", "900 104px Figtree", w / 2, h / 2 - 28);
    L(q, "DIDN'T STOP ONCE", "700 38px Figtree", w / 2, h / 2 + 62, 5);
  });
  put(860, 1040, 640, 420, -.07, "#6a4aa8", (q, w, h) => {
    q.lineWidth = 12; q.beginPath(); q.ellipse(w / 2, h / 2, w / 2 - 14, h / 2 - 14, 0, 0, 7); q.stroke();
    L(q, "NIGHT TRAIN", "900 78px Figtree", w / 2, h / 2 - 34);
    L(q, "TO THE HILLS", "700 46px Figtree", w / 2, h / 2 + 34, 6);
    q.lineWidth = 5; q.beginPath(); q.moveTo(170, h / 2 + 82); q.lineTo(w - 170, h / 2 + 82); q.stroke();
  });
  put(420, 1330, 560, 520, .14, "#b4492c", (q, w, h) => {
    q.lineWidth = 13;
    q.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      q[i ? "lineTo" : "moveTo"](w / 2 + Math.cos(a) * 246, h / 2 + Math.sin(a) * 246);
    }
    q.closePath();
    q.stroke();
    L(q, "POTTERY", "900 80px Figtree", w / 2, h / 2 - 26);
    L(q, "IT'S A BOWL, HONEST", "700 32px Figtree", w / 2, h / 2 + 42, 2);
  });
  put(1000, 1510, 420, 420, -.2, "#2a2724", (q, w) => {
    q.save();
    q.translate(w / 2, w / 2 - 36);
    q.scale(.96, .96);
    q.translate(-128, -128);
    q.fill(new Path2D("${FIST}"), "evenodd");
    q.restore();
    L(q, "RESPECT", "900 58px Figtree", w / 2, w - 58, 6);
  });
  put(2310, 420, 470, 250, .09, "#1f5f86", (q, w, h) => {
    q.lineWidth = 11; q.strokeRect(12, 12, w - 24, h - 24);
    L(q, "NEW FRIENDS", "900 54px Figtree", w / 2, h / 2 - 24);
    L(q, "MADE 3", "700 44px Figtree", w / 2, h / 2 + 42, 6);
  });
  put(2330, 1500, 430, 430, -.12, "#2e7a45", (q, w) => {
    q.lineWidth = 11; q.beginPath(); q.arc(w / 2, w / 2, 200, 0, 7); q.stroke();
    L(q, "PLANTED", "900 62px Figtree", w / 2, w / 2 - 28);
    L(q, "A TREE", "900 62px Figtree", w / 2, w / 2 + 36);
  });

  // paper is never perfectly even
  const src = x.getImageData(0, 0, W, H);
  for (let i = 0; i < src.data.length; i += 4) {
    const v = (rnd() - .5) * 9;
    src.data[i] += v; src.data[i + 1] += v; src.data[i + 2] += v;
  }
  x.putImageData(src, 0, 0)`,
);

// The wordmark's letters as outlines, for Blender to cut out of wood.
const letters = await tab.js(`(() => {
  const box = document.createElement("div");
  box.innerHTML = ${JSON.stringify(lockup)};
  document.body.append(box);
  const parts = [];
  for (const p of box.querySelectorAll("path")) {
    const d = p.getAttribute("d"), b = p.getBBox();
    if (d.length < 400 && !p.closest("g[aria-label]")) continue;
    const rings = d.split(/(?=M)/).filter((s) => s.trim()).map((s) => {
      const q = document.createElementNS("http://www.w3.org/2000/svg", "path");
      q.setAttribute("d", s);
      p.parentElement.append(q);
      const L = q.getTotalLength(), n = Math.max(12, Math.min(400, Math.round(L / (b.height / 90))));
      const pts = Array.from({ length: n }, (_, i) => q.getPointAtLength((L * i) / n)).map((z) => [+z.x.toFixed(3), +z.y.toFixed(3)]);
      q.remove();
      return pts;
    });
    parts.push({ fill: (p.getAttribute("fill") || "").toLowerCase(), bb: [b.x, b.y, b.width, b.height], rings });
  }
  return parts;
})()`);
writeFileSync(join(OUT, "wordmark.json"), JSON.stringify(letters));

tab.close();
console.log("artwork ready");
