"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import imageSizes from "@/content/image-sizes.json";
import { PICTURE_COLORS } from "@/content/picture-colors";
import { useQuests } from "../game/quests";
import { useRoom } from "../store";
import { SiteImage } from "./SiteImage";

const SIZES = imageSizes as unknown as Record<string, [number, number]>;

/**
 * Pictures keep their own shape (never cropped) and all cover the same area: a square is 1 x 1.
 * Distances are in that unit, which is --unit in globals.css.
 */
const RING = {
  gap: 0.16, // space between pictures
  radius: 1.9, // of the invisible cylinder they turn around
  radiusTall: 1.15, // tighter on phones held upright
  follow: 7, // how quickly it catches up with the hand (higher = tighter)
  fling: 0.28, // how far a flick carries on, in seconds of its speed
  wheel: 1 / 240, // distance per pixel of scrolling
  intro: 5, // pictures that spin past when the screen opens
};

/** The pictures as one long strip that is wound around the cylinder. Distances run along the strip. */
function makeStrip(images: string[]) {
  const widths = images.map((name) => Math.sqrt(SIZES[name][0] / SIZES[name][1]));
  let end = 0;
  const centers = widths.map((w) => {
    const center = end + w / 2;
    end += w + RING.gap;
    return center;
  });
  const length = end;
  const count = images.length;
  /** Center of picture `k`; k may run past the ends (the strip repeats). */
  const centerOf = (k: number) => Math.floor(k / count) * length + centers[((k % count) + count) % count];
  const nearest = (at: number) => {
    let best = Math.floor(at / length) * count - 1;
    for (let k = best; k <= best + count + 2; k++) if (Math.abs(centerOf(k) - at) < Math.abs(centerOf(best) - at)) best = k;
    return best;
  };
  return { widths, centers, length, count, centerOf, nearest };
}

/**
 * The background: two soft lights whose colors blend from picture to picture exactly as far as the ring has turned.
 * Painted on a tiny canvas that the browser stretches, so it costs almost nothing.
 */
function paintGradient(canvas: HTMLCanvasElement | null, from: number[][], to: number[][], blend: number) {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return;
  const { width: w, height: h } = canvas;
  const t = blend * blend * (3 - 2 * blend);
  const mix = (i: number) => from[i].map((c, k) => Math.round(c + (to[i][k] - c) * t)).join(" ");
  ctx.fillStyle = "#0c0b0b";
  ctx.fillRect(0, 0, w, h);
  [
    [0.28, 0.3, mix(0)],
    [0.74, 0.72, mix(1)],
  ].forEach(([x, y, color]) => {
    const light = ctx.createRadialGradient(+x * w, +y * h, 0, +x * w, +y * h, w * 0.62);
    light.addColorStop(0, `rgb(${color} / 1)`);
    light.addColorStop(0.5, `rgb(${color} / 0.42)`);
    light.addColorStop(1, `rgb(${color} / 0)`);
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
  });
}

const wrapHalf = (value: number, length: number) => value - Math.round(value / length) * length;

/* ---------- The screen ---------- */

/**
 * Pictures going round an invisible cylinder, seen from outside. The front one is flat and straight;
 * the others turn away as they go round the curve. Spins by scrolling, dragging, clicking or the arrow keys.
 */
export function PictureRing({ images, alt }: { images: string[]; alt: string }) {
  const strip = useMemo(() => makeStrip(images), [images]);
  const stage = useRef<HTMLDivElement>(null);
  const start = strip.centerOf(-RING.intro);
  const glow = useRef<HTMLCanvasElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const motion = useRef({ at: start, target: start, travelled: 0, frame: 0, last: 0 });
  const drag = useRef<{ x: number; from: number; moved: boolean; lastX: number; lastT: number; speed: number } | null>(null);
  const snapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [front, setFront] = useState(0);
  const [large, setLarge] = useState(false);
  const open = useRoom((s) => s.screenOpen);
  const find = useQuests((s) => s.find);

  /** Puts every picture in its place on the cylinder. */
  const draw = useCallback(() => {
    const { at } = motion.current;
    const radius = window.innerWidth / window.innerHeight < 0.9 ? RING.radiusTall : RING.radius;
    cards.current.forEach((card, i) => {
      if (!card) return;
      const angle = wrapHalf(strip.centers[i] - at, strip.length) / radius;
      const facing = Math.cos(angle); // 1 = straight at us, 0 = edge-on
      const visible = Math.abs(angle) < Math.PI / 2 && facing > 0.02;
      card.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;
      // Round the middle of the cylinder, which lies one radius behind the front picture.
      card.style.transform = `translateZ(calc(var(--unit) * ${-radius})) rotateY(${angle}rad) translateZ(calc(var(--unit) * ${radius}))`;
      card.style.zIndex = String(Math.round(facing * 100));
      card.style.opacity = String(Math.min(1, facing * 5));
      card.style.setProperty("--shade", String((1 - facing) * 0.6));
    });
    const near = strip.nearest(at);
    const left = strip.centerOf(near) > at ? near - 1 : near; // the pictures just left and right of the front
    const colorsOf = (k: number) => PICTURE_COLORS[images[((k % strip.count) + strip.count) % strip.count]];
    paintGradient(glow.current, colorsOf(left), colorsOf(left + 1), (at - strip.centerOf(left)) / (strip.centerOf(left + 1) - strip.centerOf(left)));
    setFront(((near % strip.count) + strip.count) % strip.count);
  }, [images, strip]);

  /** Runs only while something is moving. */
  const wake = useCallback(() => {
    const m = motion.current;
    if (m.frame) return;
    m.last = performance.now();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now: number) => {
      const dt = Math.min(0.5, (now - m.last) / 1000);
      m.last = now;
      const before = m.at;
      m.at += (m.target - m.at) * (still ? 1 : 1 - Math.exp(-RING.follow * dt));
      const settled = Math.abs(m.target - m.at) < 0.0005;
      if (settled) m.at = m.target; // lands exactly straight
      m.travelled += Math.abs(m.at - before);
      if (m.travelled >= strip.length - start) find("spin"); // all the way round by hand, after the opening spin
      draw();
      m.frame = settled ? 0 : requestAnimationFrame(tick);
    };
    m.frame = requestAnimationFrame(tick);
  }, [draw, find, start, strip]);

  /** Turns on to a picture: 0 = the nearest one, 1 = the next, -1 = the one before. */
  const spinBy = useCallback(
    (steps: number) => {
      motion.current.target = strip.centerOf(strip.nearest(motion.current.target) + steps);
      wake();
    },
    [strip, wake],
  );

  // It spins in as the screen opens.
  useEffect(() => {
    draw();
    if (!open) return;
    if (motion.current.target < 0) motion.current.target = strip.centerOf(0);
    wake();
  }, [open, strip, draw, wake]);

  useEffect(() => {
    const m = motion.current;
    window.addEventListener("resize", draw);
    return () => {
      window.removeEventListener("resize", draw);
      cancelAnimationFrame(m.frame);
      m.frame = 0;
      clearTimeout(snapTimer.current);
    };
  }, [draw]);

  // Scrolling spins it; it settles on the nearest picture when the scrolling stops.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault(); // also stops a sideways swipe from going back a page
      if (large) return;
      const amount = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const pixels = e.deltaMode === 1 ? amount * 32 : amount;
      motion.current.target += Math.max(-1.2, Math.min(1.2, pixels * RING.wheel));
      wake();
      clearTimeout(snapTimer.current);
      snapTimer.current = setTimeout(() => spinBy(0), 180);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [large, spinBy, wake]);

  // Arrow keys spin it. Escape closes the large picture first, then (in RoomExperience) the screen.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") spinBy(1);
      if (e.key === "ArrowLeft") spinBy(-1);
      if (e.key === "Escape" && large) {
        e.stopImmediatePropagation();
        setLarge(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, large, spinBy]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || large) return;
    clearTimeout(snapTimer.current);
    drag.current = { x: e.clientX, from: motion.current.target, moved: false, lastX: e.clientX, lastT: e.timeStamp, speed: 0 };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = stage.current;
    if (!d || !el) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.moved = true; // from here on it is a drag, not a click on a picture
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging");
    }
    // The front picture moves exactly with the hand.
    const unit = (cards.current[0]?.offsetWidth ?? 300) / strip.widths[0];
    const dt = Math.max(1, e.timeStamp - d.lastT) / 1000;
    d.speed = 0.6 * d.speed + 0.4 * ((d.lastX - e.clientX) / unit / dt);
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    motion.current.target = d.from + (d.x - e.clientX) / unit;
    wake();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    stage.current?.classList.remove("is-dragging");
    if (!d?.moved) return;
    motion.current.target += e.timeStamp - d.lastT < 80 ? d.speed * RING.fling : 0;
    spinBy(0);
  };

  const onPicture = (i: number) => {
    if (i === front) {
      setLarge(true);
      return;
    }
    motion.current.target += wrapHalf(strip.centers[i] - motion.current.target, strip.length);
    wake();
  };

  return (
    <div ref={stage} className="ring" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <canvas ref={glow} aria-hidden className="ring-glow" width={96} height={60} />

      <div className="ring-space">
        {images.map((name, i) => (
          <button
            key={name}
            ref={(el) => {
              cards.current[i] = el;
            }}
            type="button"
            className="ring-card"
            style={{ "--w": strip.widths[i], aspectRatio: `${SIZES[name][0]} / ${SIZES[name][1]}` } as CSSProperties}
            tabIndex={i === front ? 0 : -1}
            aria-label={i === front ? `Picture ${i + 1} of ${images.length}: view large` : `Show picture ${i + 1}`}
            onClick={() => onPicture(i)}
          >
            <SiteImage src={`/images/${name}.webp`} alt={alt} width={SIZES[name][0]} height={SIZES[name][1]} draggable={false} />
          </button>
        ))}
      </div>

      <h2 className="ring-title">generative ai</h2>

      <div className="ring-bar">
        <button type="button" className="float-button" aria-label="Previous picture" onClick={() => spinBy(-1)}>
          ←
        </button>
        <p className="ring-count" aria-live="polite">
          {String(front + 1).padStart(2, "0")} / {images.length}
        </p>
        <button type="button" className="float-button" aria-label="Next picture" onClick={() => spinBy(1)}>
          →
        </button>
      </div>

      {large && (
        <button type="button" className="ring-large" aria-label="Close the large picture" onClick={() => setLarge(false)}>
          <SiteImage src={`/images/${images[front]}.webp`} alt={alt} width={SIZES[images[front]][0]} height={SIZES[images[front]][1]} />
        </button>
      )}
    </div>
  );
}
