// Drives the Chrome that's already on this computer, over its DevTools socket. No packages needed.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export async function open(url, { width = 1280, height = 720 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), "film-"));
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      "--hide-scrollbars",
      "--no-first-run",
      "--allow-file-access-from-files",
      `--window-size=${width},${height}`,
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const address = await new Promise((resolve, reject) => {
    let said = "";
    chrome.stderr.on("data", (d) => {
      said += d;
      const found = /ws:\/\/\S+/.exec(said);
      if (found) resolve(found[0]);
    });
    chrome.on("exit", () => reject(new Error("Chrome quit: " + said.slice(0, 300))));
  });

  const socket = new WebSocket(address);
  await new Promise((resolve) => (socket.onopen = resolve));
  const waiting = new Map();
  let id = 0;
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (!waiting.has(m.id)) return;
    const [resolve, reject] = waiting.get(m.id);
    waiting.delete(m.id);
    if (m.error) reject(new Error(m.error.message));
    else resolve(m.result);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      waiting.set(++id, [resolve, reject]);
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const cmd = (method, params) => send(method, params, sessionId);
  await cmd("Page.enable");
  await cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await cmd("Page.navigate", { url });

  return {
    cmd,
    async js(expression) {
      const r = await cmd("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    },
    async close() {
      const gone = new Promise((resolve) => chrome.once("exit", resolve));
      send("Browser.close").catch(() => {}); // a clean goodbye, so nothing is still writing to the profile
      await gone;
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    },
  };
}
