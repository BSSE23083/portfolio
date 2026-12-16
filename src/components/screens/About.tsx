"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ABOUT, CONTACT } from "@/content/about";
import { Window } from "./Window";

/* ---------- The pieces (shared by the desktop windows and the phone page) ---------- */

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
  { label: "design", items: ABOUT.tools.design },
  { label: "dev", items: ABOUT.tools.dev },
  { label: "skills", items: ABOUT.skills },
];

function Toolbox() {
  const [kit, setKit] = useState(0);
  return (
    <>
      <div className="segments" role="group" aria-label="Show">
        {KITS.map((k, i) => (
          <button key={k.label} type="button" aria-pressed={i === kit} onClick={() => setKit(i)} className={i === kit ? "is-active" : ""}>
            {k.label}
          </button>
        ))}
      </div>
      {/* All lists share one space, so the window keeps its size and the tabs never move */}
      <div className="kits">
        {KITS.map((k, n) => (
          <ul key={k.label} className={`kit ${n === kit ? "is-active" : ""}`} aria-hidden={n !== kit}>
            {k.items.map((item, i) => (
              <li key={item} style={{ "--i": i } as CSSProperties}>
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </>
  );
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

function ContactButtons() {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {CONTACT.map((c) => (
        <a key={c.label} href={c.href} className="float-button" aria-label={`${c.label}: ${c.value}`}>
          {c.label}
        </a>
      ))}
    </div>
  );
}

/* ---------- Desktop: windows around Abdul that can be dragged by their title bars ---------- */

let topLayer = 1;

function FloatingWindow({ file, open, order, onClose, className = "", children }: { file: string; open: boolean; order: number; onClose: () => void; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const moved = useRef({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  // Back to its own place once the screen has closed.
  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => {
      moved.current = { x: 0, y: 0 };
      if (box.current) box.current.style.translate = "";
    }, 320);
    return () => clearTimeout(timer);
  }, [open]);

  const onPointerDown = (e: React.PointerEvent) => {
    const el = box.current;
    if (!el) return;
    el.style.zIndex = String(++topLayer);
    const target = e.target as Element;
    if (e.button !== 0 || !target.closest(".window-bar") || target.closest("button")) return;
    drag.current = { x: e.clientX - moved.current.x, y: e.clientY - moved.current.y };
    el.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const el = box.current;
    if (!drag.current || !el) return;
    // Keep the title bar on the screen so a window can always be brought back.
    const rect = el.getBoundingClientRect();
    const homeX = rect.left - moved.current.x;
    const homeY = rect.top - moved.current.y;
    const x = Math.max(80 - rect.width - homeX, Math.min(window.innerWidth - 80 - homeX, e.clientX - drag.current.x));
    const y = Math.max(8 - homeY, Math.min(window.innerHeight - 48 - homeY, e.clientY - drag.current.y));
    moved.current = { x, y };
    el.style.translate = `${x}px ${y}px`;
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <div
      ref={box}
      className={`pop is-draggable ${open ? "is-open" : ""} ${className}`}
      style={{ "--order": order } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <Window file={file} onClose={onClose} className="h-full">
        {children}
      </Window>
    </div>
  );
}

export function AboutDesktop({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <div className="about-desktop pointer-events-none absolute inset-0 z-20 hidden lg:block" inert={!open}>
      <div className="about-column is-left">
        <FloatingWindow file="about me" open={open} order={1} onClose={onClose} className="min-h-0 shrink">
          <Profile />
        </FloatingWindow>
        <FloatingWindow file="toolbox" open={open} order={3} onClose={onClose} className="shrink-0">
          <Toolbox />
        </FloatingWindow>
      </div>
      <div className="about-column is-right">
        <FloatingWindow file="awards" open={open} order={2} onClose={onClose} className="shrink-0">
          <Awards />
        </FloatingWindow>
        <FloatingWindow file="experience" open={open} order={4} onClose={onClose} className="min-h-0 shrink">
          <Experience />
        </FloatingWindow>
      </div>
      <div className={`pop about-speech ${open ? "is-open" : ""}`} style={{ "--order": 0 } as CSSProperties}>
        <h2 className="font-heading">{ABOUT.heading}</h2>
      </div>
      <div className={`pop about-contact ${open ? "is-open" : ""}`} style={{ "--order": 5 } as CSSProperties}>
        <ContactButtons />
      </div>
    </div>
  );
}

/* ---------- Phones and small screens: the same pieces as one page ---------- */

export function AboutPage() {
  return (
    <div className="pad space-y-9">
      <div>
        <h2 className="h-screen-title mb-5">{ABOUT.heading}</h2>
        <Profile />
      </div>
      <Awards />
      <div>
        <h3 className="h-section">Toolbox</h3>
        <Toolbox />
      </div>
      <div>
        <h3 className="h-section">Experience</h3>
        <Experience />
      </div>
      <ContactButtons />
    </div>
  );
}
