/**
 * Renders the launch film: node brand/film/render.mjs
 *
 *   --size wide        which cut (see SIZES in film.js)
 *   --from 0 --to 108  only these beats, for a quick look
 *   --lanes 4          how many copies of Chrome draw at once
 *   --still 96.5       one frame as a PNG, at that beat
 *
 * Needs Chrome and ffmpeg. The picture is drawn by film.js, the music by score.js, and the result lands in out/.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { BEAT, END, FPS } from "./timing.js";

const { values: o } = parseArgs({ options: { size: { type: "string", default: "wide" }, from: { type: "string", default: "0" }, to: { type: "string", default: String(END) }, lanes: { type: "string", default: "4" }, still: { type: "string" } } });
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const here = fileURLToPath(new URL(".", import.meta.url));
const root = join(here, "../..");
const out = join(here, "out");
const work = mkdtempSync(join(tmpdir(), "ahl-film-"));
mkdirSync(out, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml" };
const jobs = new Map();
const server = createServer(async (q, r) => {
  const url = new URL(q.url, "http://film");
  const job = jobs.get(url.searchParams.get("job"));
  if (q.method === "POST" && job) {
    try {
      await job.take(q, url);
      r.end();
    } catch (e) {
      r.writeHead(500).end();
      job.fail(e);
    }
    return;
  }
  const path = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!path.startsWith(normalize(root) + sep) || !existsSync(path) || !statSync(path).isFile()) return void r.writeHead(404).end();
  r.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream", "cache-control": "no-store" });
  createReadStream(path).pipe(r);
}).listen(0, "127.0.0.1");
await once(server, "listening");

/** Opens the film in its own Chrome with a job to do, and waits for it to finish. */
async function chrome(id, query, take) {
  const done = Promise.withResolvers?.() ?? (() => { let resolve, reject; const promise = new Promise((a, b) => ((resolve = a), (reject = b))); return { promise, resolve, reject }; })();
  jobs.set(id, { fail: done.reject, take: async (q, url) => (url.searchParams.has("error") ? done.reject(new Error(url.searchParams.get("error"))) : url.searchParams.has("done") ? done.resolve() : take(q)) });
  const page = `http://127.0.0.1:${server.address().port}/brand/film/index.html?${new URLSearchParams({ size: o.size, job: id, ...query })}`;
  const child = spawn(CHROME, ["--headless=new", "--use-angle=metal", "--hide-scrollbars", "--mute-audio", "--no-first-run", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--remote-debugging-port=0", `--user-data-dir=${join(work, id)}`, page], { stdio: "ignore" });
  child.on("exit", () => done.reject(new Error(`Chrome closed before ${id} was finished`)));
  try {
    await done.promise;
  } finally {
    child.removeAllListeners("exit");
    child.kill();
  }
}
const body = async (q) => {
  const all = [];
  for await (const part of q) all.push(part);
  return Buffer.concat(all);
};
async function ffmpeg(args, feed) {
  const p = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: [feed ? "pipe" : "ignore", "inherit", "inherit"] });
  const end = once(p, "exit").then(([code]) => {
    if (code) throw new Error(`ffmpeg stopped with ${code}`);
  });
  if (!feed) return end;
  return { write: async (chunk) => p.stdin.write(chunk) || once(p.stdin, "drain"), end: () => (p.stdin.end(), end) };
}

try {
  if (o.still) {
    const file = join(out, `still-${o.still}.png`);
    await chrome("still", { still: o.still }, async (q) => writeFileSync(file, await body(q)));
    console.log(file);
  } else {
    const [W, H, crop] = { wide: [1920, 1080] }[o.size];
    const [first, last] = [o.from, o.to].map((b) => Math.round(b * BEAT * FPS));
    const lanes = Math.min(+o.lanes, last - first);
    const edges = Array.from({ length: lanes + 1 }, (_, i) => first + Math.round(((last - first) * i) / lanes));
    const colour = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"];
    const started = Date.now();
    const sound = join(work, "score.wav");
    const reels = edges.slice(1).map((_, i) => join(work, `reel-${i}.mp4`));
    await Promise.all([
      chrome("score", { sound: 1 }, async (q) => writeFileSync(sound, await body(q))),
      ...reels.map(async (file, i) => {
        const film = await ffmpeg(["-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", `${W}x${H}`, "-r", String(FPS), ...colour, "-i", "-", ...(crop ? ["-vf", crop] : []), "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-pix_fmt", "yuv420p", "-profile:v", "high", "-g", String(FPS), "-bf", "2", "-x264-params", "aq-mode=3:deblock=-1,-1", ...colour, file], true);
        await chrome(`reel-${i}`, { from: edges[i], to: edges[i + 1] }, async (q) => {
          for await (const part of q) await film.write(part);
        });
        await film.end();
      }),
    ]);
    const list = join(work, "reels.txt");
    writeFileSync(list, reels.map((f) => `file '${f}'`).join("\n"));
    const whole = first === 0 && last === Math.round(END * BEAT * FPS);
    const file = join(out, `afterhours-labs-launch-${o.size}${whole ? "" : `-${o.from}-${o.to}`}.mp4`);
    await ffmpeg(["-f", "concat", "-safe", "0", "-i", list, "-ss", String(first / FPS), "-i", sound, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-t", String((last - first) / FPS), "-movflags", "+faststart", file]);
    console.log(`${file}\n${((last - first) / FPS).toFixed(1)} s of film in ${Math.round((Date.now() - started) / 1000)} s`);
  }
} finally {
  server.close();
  server.closeAllConnections();
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
