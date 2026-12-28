"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ABOUT } from "@/content/about";
import { ContactCard } from "./Contact";
import { createWheelSteps } from "../wheelSteps";
import { Window } from "./Window";

/* ---------- What is in each window ---------- */

function Profile() {
  return (
    <>
      <p className="about-line">{ABOUT.line}</p>
      <p className="text-body mt-4">{ABOUT.bio}</p>
      <dl className="about-facts">
        <div>
          <dt>Studying</dt>
          <dd>
            {ABOUT.education.degree}
            <br />
            {ABOUT.education.school}
          </dd>
        </div>
        <div>
          <dt>Speaks</dt>
          <dd>{ABOUT.languages.join(", ")}</dd>
        </div>
      </dl>
    </>
  );
}

const KITS = [
  { label: "Design", items: ABOUT.tools.design },
  { label: "Dev", items: ABOUT.tools.dev },
  { label: "Skills", items: ABOUT.skills },
];

function Toolbox() {
  return KITS.map((kit) => (
    <div key={kit.label} className="mb-6 last:mb-0">
      <h3 className="h-section">{kit.label}</h3>
      <ul className="kit">
        {kit.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  ));
}

/* The two shields from the side table in the room, on a podium. */
const METALS = [
  { light: "#f6cf63", main: "#e2b23c", dark: "#a87a1c" },
  { light: "#eef1f6", main: "#c3c8d2", dark: "#858c9b" },
];

function Shield({ metal }: { metal: (typeof METALS)[number] }) {
  return (
    <svg viewBox="0 0 120 190" aria-hidden className="podium-shield">
      <path d="M50 150h20v22H50z" fill="#4a3426" />
      <path d="M22 170h76v18H22z" fill="#5d4230" />
      <path d="M22 182h76v6H22z" fill="#3a2a1f" />
      <path d="M5 5h110v66q-5 54-55 84Q10 125 5 71Z" fill={metal.main} />
      <path d="M60 5h55v66q-5 54-55 84Z" fill={metal.dark} />
      <path d="M5 5h110l-18 17H23Z" fill={metal.light} />
      <path d="M23 22h74v48q-4 37-37 58-33-21-37-58Z" fill="#2b2118" />
      <path d="m60 42 24 26-24 26-24-26Z" fill={metal.main} />
      <path d="m60 42 24 26-24 26Z" fill={metal.dark} />
      <path d="m60 42 24 26H36Z" fill={metal.light} />
    </svg>
  );
}

function Awards() {
  return (
    <div className="podium">
      <div aria-hidden className="podium-light" />
      {[8, 21, 47, 62, 80, 93].map((x, i) => (
        <i key={x} aria-hidden className="podium-spark" style={{ left: `${x}%`, top: `${[22, 46, 12, 38, 30, 54][i]}%`, "--i": i } as CSSProperties} />
      ))}
      <h3 className="podium-title">On the podium</h3>
      <div className="podium-row">
        {ABOUT.awards.map((award, i) => (
          <div key={award.event} className="podium-place" style={{ "--i": i } as CSSProperties}>
            <div className="podium-trophy">
              <Shield metal={METALS[i]} />
            </div>
            <div className="podium-block">
              <strong>{award.place}</strong>
              <p>{award.event}</p>
              <p className="text-small">{award.year}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Experience: every role in one stack, newest first. Current roles (dates ending in "Present") get a red "present" chip. */
function Experience() {
  return (
    <>
      <h3 className="h-section">Experience</h3>
      <ol className="jobs">
        {ABOUT.experience.map((job) => {
          const current = job.dates.endsWith("Present");
          return (
            <li key={job.role} className={current ? "is-current" : ""}>
              <div className="jobs-head">
                <strong>{job.role}</strong>
                {current && <span className="jobs-chip">present</span>}
              </div>
              <p className="jobs-place">{job.place}</p>
              {job.detail && <p className="jobs-detail">{job.detail}</p>}
              <p className="jobs-dates">{current ? `${job.dates.split(" - ")[0]} - now` : job.dates}</p>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function Contact() {
  return (
    <>
      <h3 className="h-screen-title mb-6">Let&apos;s talk</h3>
      <ContactCard />
    </>
  );
}

/* ---------- The screen: one window per scroll ---------- */

const CARDS: { file: string; flush?: boolean; render: () => ReactNode }[] = [
  { file: "about.exe", render: () => <Profile /> },
  { file: "toolbox.exe", render: () => <Toolbox /> },
  { file: "awards.exe", flush: true, render: () => <Awards /> },
  { file: "experience.exe", render: () => <Experience /> },
  { file: "contact.exe", render: () => <Contact /> },
];

/** How long a window that just came in ignores swipes (it slides in for about this long). */
const ARRIVING_MS = 650;

/** The text of the front window. Scrolling or swiping anywhere reads it to its end before the next window comes. */
function frontText() {
  return document.querySelector<HTMLElement>(".deck .deck-card.is-now .window-body");
}

/** Whether the front window still has text to scroll to in this direction. */
function canScroll(direction: number) {
  const body = frontText();
  if (!body) return false;
  return direction > 0 ? body.scrollTop + body.clientHeight < body.scrollHeight - 2 : body.scrollTop > 2;
}

export function About({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  // The last move was a left / right swipe (or key): the next window then waits at the right instead of below.
  const [sideways, setSideways] = useState(false);
  const [turning, setTurning] = useState(false); // the waiting windows jump to their new place, without animating
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setStep(0); // always starts with the first window
  }

  // A window that comes in starts at the top of its text, and for a moment (while it slides in) a swipe or scroll is
  // ignored: a quick second swipe, or the phone's scroll still going on, would otherwise scroll it before it is seen.
  const lastStep = useRef(step);
  const arrivedAt = useRef(0);
  useEffect(() => {
    const forward = step > lastStep.current;
    lastStep.current = step;
    const body = frontText();
    if (!body) return;
    if (forward) body.scrollTop = 0;
    arrivedAt.current = performance.now();
    body.classList.add("is-arriving");
    const done = setTimeout(() => body.classList.remove("is-arriving"), ARRIVING_MS);
    return () => {
      clearTimeout(done);
      body.classList.remove("is-arriving");
    };
  }, [step]);

  // Scroll, swipe or the up / down keys bring the next window.
  useEffect(() => {
    if (!open) return;
    let side = false;
    const go = (direction: number, sideways = false) => {
      const move = () => setStep((s) => Math.max(0, Math.min(CARDS.length - 1, s + direction)));
      if (sideways === side) return move();
      // Changing between sideways and up / down: the waiting window first moves to its new place (hidden), and
      // only then comes in, so it arrives from the side that was swiped.
      side = sideways;
      setSideways(sideways);
      setTurning(true);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setTurning(false);
          move();
        }),
      );
    };
    // At the end of a window's text, scrolling on brings the next window.
    const wheel = createWheelSteps({ settle: 250 });
    const seen = new Map<Element, number>(); // how far each text was scrolled at the last event
    const onWheel = (e: WheelEvent) => {
      // The browser keeps sending one long scroll to the window it started on: pass it on to the one now in front.
      const body = frontText();
      // The browser may already have moved the text for this event: that scroll counts as reading too.
      const reading = canScroll(Math.sign(e.deltaY)) || (body !== null && Math.abs(body.scrollTop - (seen.get(body) ?? 0)) > 1);
      if (reading && body && !body.contains(e.target as Node)) body.scrollTop += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      if (body) seen.set(body, body.scrollTop);
      const direction = wheel.step(e, reading);
      if (direction) go(direction);
    };
    let touch: { x: number; y: number; up: boolean; down: boolean; inside: boolean } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (performance.now() - arrivedAt.current < ARRIVING_MS) {
        touch = null;
        return;
      }
      const body = frontText();
      const t = e.touches[0];
      touch = { x: t.clientX, y: t.clientY, up: canScroll(-1), down: canScroll(1), inside: !!body && body.contains(e.target as Node) };
    };
    // Left / right swipe: next / previous window, wherever its text is (Abdul, 2026-12-28). Decided while the finger
    // moves, as soon as it has gone 45 px sideways: iPhones often cancel a sideways touch (no touchend) once they take
    // it as a gesture of their own.
    const sideways = (t: Touch) => {
      if (!touch) return false;
      const across = touch.x - t.clientX;
      if (Math.abs(across) <= 45 || Math.abs(across) <= Math.abs(touch.y - t.clientY) * 1.2) return false;
      go(across > 0 ? 1 : -1, true);
      touch = null;
      return true;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) touch = null; // a pinch is not a swipe
      else sideways(e.touches[0]);
    };
    const onTouchCancel = (e: TouchEvent) => {
      if (touch && e.changedTouches[0]) sideways(e.changedTouches[0]);
      touch = null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!touch || sideways(e.changedTouches[0])) return;
      const distance = touch.y - e.changedTouches[0].clientY;
      const direction = distance > 45 ? 1 : distance < -45 ? -1 : 0;
      const more = direction > 0 ? touch.down : touch.up;
      if (direction && !more) go(direction);
      // A swipe outside the text (on the room) still reads on: it scrolls the text instead of skipping it.
      else if (direction && !touch.inside) frontText()?.scrollBy({ top: distance * 1.5, behavior: "smooth" });
      touch = null;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") go(1);
      if (e.key === "ArrowUp" || e.key === "PageUp") go(-1);
      if (e.key === "ArrowRight") go(1, true);
      if (e.key === "ArrowLeft") go(-1, true);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchCancel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchCancel);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="pointer-events-none absolute inset-0 z-20" inert={!open} role="dialog" aria-label="About me">
      <div className={`pop about-speech ${open ? "is-open" : ""}`}>
        <h2 className="font-heading">{ABOUT.heading}</h2>
      </div>

      <div className={`deck ${sideways ? "is-sideways" : ""} ${turning ? "is-turning" : ""}`}>
        {CARDS.map((card, i) => {
          const back = step - i;
          // The first window simply appears with the screen (no opening animation); the others wait below it.
          const state = !open && i === 0 ? "is-off" : !open || back < 0 ? "is-next" : back === 0 ? "is-now" : `is-past ${back > 2 ? "is-far" : ""}`;
          return (
            <div
              key={card.file}
              className={`deck-card ${state}`}
              style={{ "--back": back, zIndex: i } as CSSProperties}
              onClick={back > 0 ? () => setStep(i) : undefined}
            >
              <div className="h-full" inert={back !== 0}>
                <Window file={card.file} onClose={onClose} flush={card.flush}>
                  <div className="deck-content">{card.render()}</div>
                </Window>
              </div>
            </div>
          );
        })}
      </div>

      <div className={`pop deck-dots ${open ? "is-open" : ""}`}>
        {CARDS.map((card, i) => (
          <button key={card.file} type="button" aria-label={`Show ${card.file}`} aria-current={i === step} className={i === step ? "is-active" : ""} onClick={() => setStep(i)}>
            <i />
          </button>
        ))}
      </div>

      <p className={`room-chip deck-hint ${open && step === 0 ? "" : "opacity-0"}`}>scroll for more ↓</p>
    </div>
  );
}
