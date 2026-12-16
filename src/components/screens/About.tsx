"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ABOUT, CONTACT } from "@/content/about";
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

function Awards() {
  return (
    <div className="awards">
      {ABOUT.awards.map((award) => (
        <div key={award.event} className="award">
          <strong>{award.place}</strong>
          <span>
            {award.event}
            <br />
            {award.year}
          </span>
        </div>
      ))}
    </div>
  );
}

/* Experience drawn on a time line: every job is a bar from its first to its last month. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "June", "July", "Aug", "Sept", "Oct", "Nov", "Dec"];
const FROM = 2023.5;
const TO = 2027;

function toYear(text: string, end: boolean) {
  if (text === "Present") return TO;
  const [month, year] = text.split(" ");
  return Number(year) + (MONTHS.indexOf(month) + (end ? 1 : 0)) / 12;
}
const percent = (year: number) => ((year - FROM) / (TO - FROM)) * 100;

function Experience() {
  return (
    <div className="jobs">
      <div className="jobs-years" aria-hidden>
        {[2024, 2025, 2026].map((year) => (
          <span key={year} style={{ left: `${percent(year)}%` }}>
            {year}
          </span>
        ))}
      </div>
      <ul>
        {ABOUT.experience.map((job, i) => {
          const [start, end] = job.dates.split(" - ");
          const left = percent(toYear(start, false));
          const now = end === "Present";
          return (
            <li key={job.role} style={{ "--i": i } as CSSProperties}>
              <div className="jobs-bar" aria-hidden>
                <i className={now ? "is-now" : ""} style={{ left: `${left}%`, width: `${percent(toYear(end, true)) - left}%` }} />
              </div>
              <p>
                <strong>{job.role}</strong>, {job.place}
              </p>
              {job.detail && <p>{job.detail}</p>}
              <p className="text-small text-dim">{job.dates}</p>
            </li>
          );
        })}
      </ul>
    </div>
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

const CARDS: { file: string; render: () => ReactNode }[] = [
  { file: "about.exe", render: () => <Profile /> },
  { file: "toolbox.exe", render: () => <Toolbox /> },
  { file: "awards.exe", render: () => <Awards /> },
  { file: "experience.exe", render: () => <Experience /> },
  { file: "contact.exe", render: () => <Contact /> },
];

/** Whether the window under the pointer still has text to scroll to in this direction. */
function canScroll(target: EventTarget | null, direction: number) {
  const body = target instanceof Element ? target.closest(".deck-card.is-now .window-body") : null;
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
    let waitUntil = 0;
    const onWheel = (e: WheelEvent) => {
      const direction = Math.sign(e.deltaY);
      const now = performance.now();
      if (canScroll(e.target, direction)) {
        waitUntil = now + 350; // reaching the end of the text does not skip straight to the next window
        return;
      }
      if (Math.abs(e.deltaY) < 10 || now < waitUntil) return;
      waitUntil = now + 800;
      go(direction);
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
                <Window file={card.file} onClose={onClose}>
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
