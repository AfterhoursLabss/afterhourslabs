// Draws every banner and poster from art.html with Chrome, then packs the brand kit.
// Usage: node brand/render.mjs [piece ...]
import { execFile, execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const here = fileURLToPath(new URL(".", import.meta.url));
const out = join(here, "../public/brand");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const A3 = [1191, 1684, 2];
const PIECES = {
  og: [1200, 630, 1, "banners/link-preview-1200x630"],
  github: [1280, 640, 1, "banners/github-1280x640"],
  x: [1500, 500, 2, "banners/x-3000x1000"],
  linkedin: [1128, 191, 2, "banners/linkedin-2256x382"],
  youtube: [2560, 1440, 1, "banners/youtube-2560x1440"],
  "poster-six": [...A3, "posters/ends-at-six"],
  "poster-flask": [...A3, "posters/after-dark"],
  "poster-windows": [...A3, "posters/three-lights"],
};

async function render(piece) {
  const [w, h, scale, name] = PIECES[piece];
  const url = `${pathToFileURL(join(here, "art.html"))}?piece=${piece}`;
  const chrome = async (...args) => {
    const profile = mkdtempSync(join(tmpdir(), "ahl-art-"));
    const base = ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--virtual-time-budget=6000", `--user-data-dir=${profile}`];
    await run(CHROME, [...base, ...args, url]);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  await chrome(`--window-size=${w},${h}`, `--force-device-scale-factor=${scale}`, `--screenshot=${join(out, name)}.png`);
  if (piece.startsWith("poster")) await chrome("--no-pdf-header-footer", `--print-to-pdf=${join(out, name)}.pdf`);
  console.log(name);
}

const wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(PIECES);
for (let i = 0; i < wanted.length; i += 3) await Promise.all(wanted.slice(i, i + 3).map(render));

if (wanted.includes("og")) copyFileSync(join(out, "banners/link-preview-1200x630.png"), join(here, "../src/app/opengraph-image.png"));
rmSync(join(out, "afterhours-labs-brand.zip"), { force: true });
execFileSync("zip", ["-qrX", "afterhours-labs-brand.zip", "logo", "banners", "posters", "-x", "*.DS_Store"], { cwd: out });
