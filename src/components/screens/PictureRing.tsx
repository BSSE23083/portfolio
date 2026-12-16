"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import imageSizes from "@/content/image-sizes.json";
import { useQuests } from "../game/quests";
import { useRoom } from "../store";
import { SiteImage } from "./SiteImage";

const SIZES = imageSizes as unknown as Record<string, [number, number]>;

/** Feel of the ring. Distances are in pictures (1 = one picture further round). */
const RING = {
  follow: 7, // how quickly the ring catches up with the hand (higher = tighter)
  fling: 0.28, // how far a flick carries on, in seconds of its speed
  wheel: 1 / 260, // pictures per pixel of scrolling
  intro: 5, // pictures that spin past when the screen opens
};

/**
 * Where a picture sits, from its distance `d` to the front.
 * As in Abdul's sketch, the ring curves towards the viewer: the front picture is flat and wide,
 * the ones beside it turn almost edge-on and come closer, so they look narrow and slightly taller.
 * x and z are in card widths.
 */
function place(d: number) {
  const side = Math.sign(d);
  const far = Math.abs(d);
  return {
    x: side * 1.6 * (1 - Math.exp(-0.73 * far)),
    z: 0.3 * (1 - Math.exp(-0.6 * far)),
    turn: -side * 90 * (1 - Math.exp(-1.3 * far)),
    opacity: Math.max(0, Math.min(1, 4.2 - far)),
    shade: Math.min(0.55, far * 0.28),
  };
}

const wrap = (value: number, count: number) => ((value % count) + count) % count;

/** A ring of pictures that spins by scrolling, dragging, clicking a side picture, or with the arrow keys. */
export function PictureRing({ images, alt }: { images: string[]; alt: string }) {
  const count = images.length;
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const motion = useRef({ at: -RING.intro, target: -RING.intro, frame: 0, last: 0, travelled: 0 });
  const drag = useRef<{ x: number; from: number; moved: boolean; lastX: number; lastT: number; speed: number } | null>(null);
  const snapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [front, setFront] = useState(0);
  const [large, setLarge] = useState(false);
  const open = useRoom((s) => s.screenOpen);
  const find = useQuests((s) => s.find);

  /** Puts every picture in its place for the ring's current rotation. */
  const draw = useCallback(() => {
    const { at } = motion.current;
    const width = cards.current[0]?.offsetWidth ?? 300;
    cards.current.forEach((card, i) => {
      if (!card) return;
      const d = wrap(i - at + count / 2, count) - count / 2;
      const p = place(d);
      card.style.transform = `translate3d(${p.x * width}px, 0, ${p.z * width}px) rotateY(${p.turn}deg)`;
      card.style.opacity = String(p.opacity);
      card.style.visibility = p.opacity > 0 ? "visible" : "hidden";
      card.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
      card.style.setProperty("--shade", String(p.shade));
    });
    setFront(wrap(Math.round(at), count));
  }, [count]);

  /** Runs only while the ring is moving. */
  const run = useCallback(() => {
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
      if (settled) m.at = m.target;
      m.travelled += Math.abs(m.at - before);
      if (m.travelled >= count + RING.intro) find("spin"); // a full turn by hand
      draw();
      m.frame = settled && !drag.current ? 0 : requestAnimationFrame(tick);
    };
    m.frame = requestAnimationFrame(tick);
  }, [count, draw, find]);

  const spinBy = useCallback(
    (steps: number) => {
      motion.current.target = Math.round(motion.current.target) + steps;
      run();
    },
    [run],
  );

  // The ring spins in as its screen opens.
  useEffect(() => {
    draw();
    if (!open) return;
    motion.current.target = Math.max(0, Math.round(motion.current.target));
    run();
  }, [open, draw, run]);

  useEffect(() => {
    const m = motion.current;
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(m.frame);
      m.frame = 0;
      clearTimeout(snapTimer.current);
    };
  }, [draw]);

  // Scrolling spins the ring; it clicks onto the nearest picture when the scrolling stops.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault(); // also stops a sideways swipe from going back a page
      if (large) return;
      const amount = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const pixels = e.deltaMode === 1 ? amount * 32 : amount;
      motion.current.target += Math.max(-1, Math.min(1, pixels * RING.wheel));
      run();
      clearTimeout(snapTimer.current);
      snapTimer.current = setTimeout(() => spinBy(0), 160);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [large, run, spinBy]);

  // Arrow keys spin the ring. Escape closes the large picture first, then (in RoomExperience) the screen.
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
    if (!d) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.moved = true; // from here on it is a drag, not a click on a picture
      stage.current?.setPointerCapture(e.pointerId);
      stage.current?.classList.add("is-dragging");
    }
    const width = (cards.current[0]?.offsetWidth ?? 300) * 0.7;
    const dt = Math.max(1, e.timeStamp - d.lastT) / 1000;
    d.speed = 0.6 * d.speed + 0.4 * ((d.lastX - e.clientX) / width / dt);
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    motion.current.target = d.from + (d.x - e.clientX) / width;
    run();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    stage.current?.classList.remove("is-dragging");
    if (!d?.moved) return;
    const flick = e.timeStamp - d.lastT < 80 ? d.speed * RING.fling : 0;
    motion.current.target += flick;
    spinBy(0);
  };

  const onCard = (i: number) => {
    const offset = Math.round(wrap(i - motion.current.target + count / 2, count) - count / 2);
    if (offset === 0) setLarge(true);
    else spinBy(offset);
  };

  return (
    <div
      ref={stage}
      className="ring"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* Soft glow in the colors of the front picture */}
      <div aria-hidden className="ring-glow" style={{ backgroundImage: `url(/images/${images[front]}.webp)` }} />

      <h2 className="ring-title">generative ai</h2>

      <div className="ring-space" role="group" aria-label="Pictures. Use the left and right arrow keys to spin.">
        {images.map((name, i) => (
          <button
            key={name}
            ref={(el) => {
              cards.current[i] = el;
            }}
            type="button"
            className="ring-card"
            tabIndex={i === front ? 0 : -1}
            aria-label={i === front ? `Picture ${i + 1} of ${count}: view large` : `Show picture ${i + 1}`}
            onClick={() => onCard(i)}
          >
            <SiteImage src={`/images/${name}.webp`} alt={alt} width={SIZES[name][0]} height={SIZES[name][1]} draggable={false} />
          </button>
        ))}
      </div>

      <div className="ring-bar">
        <button type="button" className="float-button" aria-label="Previous picture" onClick={() => spinBy(-1)}>
          ←
        </button>
        <p className="font-heading text-small" aria-live="polite">
          {String(front + 1).padStart(2, "0")} / {count}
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
