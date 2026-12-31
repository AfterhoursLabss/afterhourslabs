// The parts of the picture that Android draws, not Savvo: the status bar and the bank's text message.
// Laid out on a 1080 x 2400 screen and saved at twice that, like the recording.
//
//   node phone/overlay.mjs <folder>
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { open } from "../browser.mjs";

const OUT = resolve(process.argv[2]);
const page = join(OUT, "page.html");
writeFileSync(
  page,
  `<!doctype html><meta charset="utf-8"><style>
    @font-face { font-family: Figtree; src: url(savvo.app/assets/fonts/Figtree-Variable.ttf); font-weight: 300 900 }
  </style><p style="font-family: Figtree">8:41 ₹`,
);

const tab = await open(pathToFileURL(page).href, { width: 1100, height: 400 });
await tab.js(`(async () => {
  await Promise.all([500, 600, 700].map((w) => document.fonts.load(w + " 40px Figtree", "8:41 ₹")));
  window.draw = (width, height, paint) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: width * 2, height: height * 2 });
    const x = canvas.getContext("2d");
    x.scale(2, 2);
    paint(x);
    return canvas.toDataURL("image/png");
  };
})()`);

const save = async (name, width, height, paint) => {
  const url = await tab.js(`draw(${width}, ${height}, (x) => {${paint}})`);
  writeFileSync(join(OUT, name), Buffer.from(url.split(",")[1], "base64"));
};

await save(
  "bar.png",
  1080,
  2400,
  `
  const shape = (draw) => { x.beginPath(); draw(); x.closePath(); x.fill(); };
  x.fillStyle = x.strokeStyle = "#fff";
  x.lineWidth = 3;
  x.lineJoin = "round";
  x.textBaseline = "middle";
  x.font = "600 41px Figtree";
  x.fillText("8:41", 74, 66);
  shape(() => x.roundRect(980, 50, 22, 36, 5)); // battery
  shape(() => x.roundRect(986, 45, 10, 7, 2));
  shape(() => { x.moveTo(960, 49); x.lineTo(960, 86); x.lineTo(923, 86); }); // signal
  x.stroke();
  shape(() => { x.moveTo(880, 87); x.arc(880, 87, 39, -Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8); }); // wi-fi
  x.stroke();
  x.globalAlpha = 0.9;
  shape(() => x.roundRect(378, 2366, 324, 12, 6)); // gesture bar
`,
);
await save(
  "text.png",
  1000,
  236,
  `
  const box = (colour, ...at) => { x.fillStyle = colour; x.beginPath(); x.roundRect(...at); x.fill(); };
  const say = (words, y, font, colour) => { x.font = font + " Figtree"; x.fillStyle = colour; x.fillText(words, 182, y); };
  box("#474c55", 0, 0, 1000, 236, 56);
  box("#8ab4f8", 48, 68, 100, 100, 50);
  box("#17233a", 70, 92, 56, 42, 10);
  x.beginPath(); x.moveTo(80, 130); x.lineTo(80, 150); x.lineTo(100, 130); x.fill();
  say("Messages  ·  now", 64, "500 30px", "#d5d8dd");
  say("Your bank", 118, "700 40px", "#fff");
  say("₹420.00 debited. Paid to Corner Cafe by UPI.", 176, "500 36px", "#e4e6ea");
`,
);
await tab.close();
