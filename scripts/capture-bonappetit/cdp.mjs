// Tiny Chrome DevTools Protocol driver (no dependencies): headless Chrome, exact frames.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

export async function launch(port = 9333) {
  const dir = `${process.env.TEMP}/ba-capture-profile`;
  const proc = spawn(CHROME, [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${dir}`,
    "--no-first-run",
    "--hide-scrollbars",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--autoplay-policy=no-user-gesture-required",
    "about:blank",
  ]);
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" });
      const t = await r.json();
      return { proc, page: await connect(t.webSocketDebuggerUrl) };
    } catch {
      await sleep(200);
    }
  }
  throw new Error("chrome did not start");
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const waiting = new Map();
  const listeners = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) {
      const { res, rej } = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
    } else if (msg.method) for (const l of listeners) l(msg);
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const i = ++id;
      waiting.set(i, { res, rej });
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  await send("Page.enable");
  await send("Runtime.enable");
  const page = {
    send,
    async viewport(width, height, dpr = 1, mobile = false) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dpr, mobile });
      await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
      if (mobile)
        await send("Emulation.setUserAgentOverride", {
          userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        });
    },
    async goto(url, settle = 2500) {
      const loaded = new Promise((r) => {
        const l = (m) => m.method === "Page.loadEventFired" && (listeners.splice(listeners.indexOf(l), 1), r());
        listeners.push(l);
      });
      await send("Page.navigate", { url });
      await loaded;
      await sleep(settle);
    },
    async eval(expr) {
      const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
      return r.result.value;
    },
    /** waits for two painted frames */
    frames: (n = 2) => page.eval(`new Promise(r=>{let k=${n};const f=()=>--k?requestAnimationFrame(f):r(1);requestAnimationFrame(f)})`),
    async shot(path, { format = "jpeg", quality = 92, full = false } = {}) {
      const r = await send("Page.captureScreenshot", { format, quality: format === "jpeg" ? quality : undefined, captureBeyondViewport: full });
      writeFileSync(path, Buffer.from(r.data, "base64"));
    },
  };
  return page;
}

export function dir(p) {
  mkdirSync(p, { recursive: true });
  return p;
}
