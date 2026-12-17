"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ABOUT, CONTACT } from "@/content/about";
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

/* Experience: current roles as cards, earlier ones as a list. A role is current when its dates end in "Present". */
function Experience() {
  const current = ABOUT.experience.filter((job) => job.dates.endsWith("Present"));
  const earlier = ABOUT.experience.filter((job) => !job.dates.endsWith("Present"));
  return (
    <>
      <h3 className="h-section">Right now</h3>
      <ul className="jobs-now">
        {current.map((job) => (
          <li key={job.role}>
            <strong>{job.role}</strong>
            <p>{job.place}</p>
            {job.detail && <p>{job.detail}</p>}
            <p className="jobs-dates">Since {job.dates.split(" - ")[0]}</p>
          </li>
        ))}
      </ul>
      <h3 className="h-section">Before that</h3>
      <ul className="jobs-past">
        {earlier.map((job) => (
          <li key={job.role}>
            <strong>{job.role}</strong>
            <span>{job.place}</span>
            <span className="jobs-dates">{job.dates}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Contact() {
  return (
    <>
      <h3 className="h-screen-title mb-6">Let&apos;s talk</h3>
      <ul className="contact-list">
        {CONTACT.map((c) => (
          <li key={c.label}>
            <a href={c.href}>
              <span>{c.label}</span>
              <strong>{c.value}</strong>
            </a>
          </li>
        ))}
      </ul>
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

/** The text of the front window, if the pointer is over the windows. */
function frontText(target: EventTarget | null) {
  return target instanceof Element ? (target.closest(".deck")?.querySelector(".deck-card.is-now .window-body") ?? null) : null;
}

/** Whether the front window still has text to scroll to in this direction. */
function canScroll(target: EventTarget | null, direction: number) {
  const body = frontText(target);
  if (!body) return false;
  return direction > 0 ? body.scrollTop + body.clientHeight < body.scrollHeight - 2 : body.scrollTop > 2;
}

export function About({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setStep(0); // always starts with the first window
  }

  // Scroll, swipe or the up / down keys bring the next window.
  useEffect(() => {
    if (!open) return;
    const go = (direction: number) => setStep((s) => Math.max(0, Math.min(CARDS.length - 1, s + direction)));
    // At the end of a window's text, scrolling on brings the next window.
    const wheel = createWheelSteps({ settle: 250 });
    const seen = new Map<Element, number>(); // how far each text was scrolled at the last event
    const onWheel = (e: WheelEvent) => {
      // The browser keeps sending one long scroll to the window it started on: pass it on to the one now in front.
      const body = frontText(e.target);
      // The browser may already have moved the text for this event: that scroll counts as reading too.
      const reading = canScroll(e.target, Math.sign(e.deltaY)) || (body !== null && Math.abs(body.scrollTop - (seen.get(body) ?? 0)) > 1);
      if (reading && body && !body.contains(e.target as Node)) body.scrollTop += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      if (body) seen.set(body, body.scrollTop);
      const direction = wheel.step(e, reading);
      if (direction) go(direction);
    };
    let touch: { y: number; up: boolean; down: boolean } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      touch = { y: e.touches[0].clientY, up: canScroll(e.target, -1), down: canScroll(e.target, 1) };
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!touch) return;
      const distance = touch.y - e.changedTouches[0].clientY;
      if (distance > 45 && !touch.down) go(1);
      if (distance < -45 && !touch.up) go(-1);
      touch = null;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") go(1);
      if (e.key === "ArrowUp" || e.key === "PageUp") go(-1);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="pointer-events-none absolute inset-0 z-20" inert={!open} role="dialog" aria-label="About me">
      <div className={`pop about-speech ${open ? "is-open" : ""}`}>
        <h2 className="font-heading">{ABOUT.heading}</h2>
      </div>

      <div className="deck">
        {CARDS.map((card, i) => {
          const back = step - i;
          const state = !open || back < 0 ? "is-next" : back === 0 ? "is-now" : `is-past ${back > 2 ? "is-far" : ""}`;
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
