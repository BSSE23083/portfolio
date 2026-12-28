// Captures Bon Appétit (running on localhost:3005) for the portfolio: frame-exact scroll videos and screenshots.
// usage: node capture.mjs <outDir> [only]
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { launch, dir, sleep } from "./cdp.mjs";

const OUT = dir(process.argv[2]);
const ONLY = process.argv[3];
const BASE = "http://localhost:3005";
const FPS = 30;

const { proc, page } = await launch();

// Hide the Next.js dev badge, and give every CSS animation / transition a frame-by-frame clock (window.__step).
await page.send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
    addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = 'nextjs-portal{display:none!important}';
      document.head.append(s);
    });
    window.__seen = new WeakSet();
    window.__step = (dt) => {
      for (const a of document.getAnimations()) {
        if (!__seen.has(a)) { __seen.add(a); a.pause(); }
        if (a.playState !== 'finished') a.currentTime = (a.currentTime || 0) + dt;
      }
    };`,
});

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Hides the dev badge (in case the style came late) */
const clean = () => page.eval(`document.querySelector('nextjs-portal')?.remove(); 1`);

/**
 * Records a scroll from `from` to `to` (px) as a video. `hold` = seconds still at the start and end.
 * Each frame: scroll, advance every animation by one frame, wait until painted, screenshot.
 */
async function record(name, { from, to, seconds, hold = [0.6, 0.8], width, height, crf = 27, scale }) {
  if (!Number.isFinite(from) || !Number.isFinite(to)) throw new Error(`${name}: bad scroll range ${from} -> ${to}`);
  const frames = dir(`${OUT}/frames-${name}`);
  const total = Math.round((hold[0] + seconds + hold[1]) * FPS);
  await page.eval(`window.scrollTo(0, ${from}); 1`);
  await sleep(600);
  for (let i = 0; i < total; i++) {
    const t = Math.min(1, Math.max(0, (i / FPS - hold[0]) / seconds));
    const y = from + (to - from) * ease(t);
    await page.eval(`window.scrollTo(0, ${y.toFixed(1)}); __step(${1000 / FPS}); 1`);
    await page.frames(2);
    await sleep(25); // the cake player draws its frame just after the scroll
    await page.frames(1);
    await page.shot(`${frames}/${String(i).padStart(4, "0")}.jpg`, { quality: 94 });
  }
  const vf = scale ? `scale=${scale}:flags=lanczos,format=yuv420p` : "format=yuv420p";
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${frames}/%04d.jpg`,
    "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-movflags", "+faststart", "-an",
    `${OUT}/${name}.mp4`,
  ]);
  // poster: the first frame
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${frames}/0000.jpg`, ...(scale ? ["-vf", `scale=${scale}`] : []), "-q:v", "3", `${OUT}/${name}-poster.jpg`]);
  rmSync(frames, { recursive: true, force: true });
  console.log("video", name, total, "frames");
}

/** y of the element whose text starts with `text`, minus `offset` */
const yOf = (text, offset = 0) =>
  page.eval(`(() => {
    const el = [...document.querySelectorAll('h1,h2,h3,p,span,a,button,label')].find(e => e.textContent.split(String.fromCharCode(160)).join(' ').trim().startsWith(${JSON.stringify(text)}));
    if (!el) return null;
    return Math.round(el.getBoundingClientRect().top + scrollY - ${offset});
  })()`);

async function shotAt(name, y) {
  if (!Number.isFinite(y)) throw new Error(`${name}: text not found`);
  await page.eval(`window.scrollTo(0, ${y}); 1`);
  await sleep(900);
  await page.eval(`__step(5000); 1`); // finish every reveal
  await page.frames(3);
  await page.shot(`${OUT}/${name}.png`, { format: "png" });
  console.log("shot", name);
}

async function stillPage(name, path, scrollTo = 0) {
  await page.goto(BASE + path, 3500);
  await clean();
  await shotAt(name, scrollTo);
}

const want = (k) => !ONLY || ONLY.split(",").includes(k);

try {
  /* ---------- desktop ---------- */
  await page.viewport(1440, 900, 1);
  if (want("desk-video") || want("desk-shots")) {
    await page.goto(BASE + "/", 6000);
    await clean();
  }
  if (want("desk-video")) {
    // The opening: the cake turns, blurs, and the first section rises over it
    const celebrate = await yOf("What are we celebrating", 140);
    await record("desk-intro", { from: 0, to: celebrate, seconds: 6, hold: [0.8, 1.2], scale: "1280:-2", crf: 26 });
    // On through the sections: cards come in, the ticker drifts, the flavours arrive
    await page.goto(BASE + "/", 6000);
    await clean();
    const fresh = await yOf("Fresh out of the oven", 420);
    const flavours = await yOf("Our flavours", 180);
    await record("desk-sections", { from: fresh, to: flavours, seconds: 5, hold: [0.6, 1.4], scale: "1280:-2", crf: 27 });
  }
  if (want("desk-shots")) {
    await page.goto(BASE + "/", 6000);
    await clean();
    await shotAt("desk-hero", 0);
    await shotAt("desk-celebrate", await yOf("What are we celebrating", 150));
    await shotAt("desk-fresh", await yOf("Fresh out of the oven", 200));
    await shotAt("desk-flavours", await yOf("Our flavours", 140));
    await shotAt("desk-custom-band", await yOf("Got a cake", 220) ?? (await yOf("Let", 300)));
    await stillPage("desk-cakes", "/cakes");
    await stillPage("desk-product", "/cakes/cherry-blossom-cake");
    await stillPage("desk-custom", "/custom");
    await stillPage("desk-brownies", "/brownies");
  }
  if (want("admin")) {
    // Local dev login from the project's README (dev only)
    await page.goto(BASE + "/admin/login", 3500);
    await page.eval(`(() => {
      const set = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', {bubbles:true})); };
      set(document.querySelector('input[type=email],input[name=email]'), 'admin@bonappetit.local');
      set(document.querySelector('input[type=password]'), 'bakery123');
      document.querySelector('form button[type=submit], form button').click();
      return 1;
    })()`);
    await sleep(5000);
    await clean();
    await shotAt("admin-home", 0);
    await stillPage("admin-products", "/admin/products");
    await stillPage("admin-product", "/admin/products/cherry-blossom-cake");
    await stillPage("admin-flavours", "/admin/flavours");
  }

  /* ---------- phone (iPhone 14 size) ---------- */
  if (want("phone-video") || want("phone-shots")) {
    await page.viewport(390, 844, 2, true);
  }
  if (want("phone-video")) {
    await page.goto(BASE + "/", 6000);
    await clean();
    const fresh = await yOf("Fresh out of the oven", 120);
    await record("phone-intro", { from: 0, to: fresh, seconds: 9, hold: [0.8, 1.2], scale: "780:-2", crf: 27 });
  }
  if (want("phone-shots")) {
    await page.goto(BASE + "/", 6000);
    await clean();
    await shotAt("phone-celebrate", await yOf("What are we celebrating", 110));
    await shotAt("phone-flavours", await yOf("Our flavours", 90));
    await stillPage("phone-cakes", "/cakes");
    await stillPage("phone-product", "/cakes/cherry-blossom-cake");
    await stillPage("phone-custom", "/custom");
  }
} finally {
  proc.kill();
}
