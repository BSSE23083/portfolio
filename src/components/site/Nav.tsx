"use client";

import { useEffect, useState } from "react";
import { OBJECTS, TOUR, type ObjectId } from "@/config/objects";
import { useRoom } from "../store";

/** Each button moves the camera to an object in the room. The bar shows only on the home (desk) view. */
const BUTTONS: { label: string; target: ObjectId }[] = [
  { label: "about", target: "character" },
  { label: "work", target: "monitor" },
  { label: "contact", target: "phone" },
];

export function Nav() {
  const focus = useRoom((s) => s.focus);
  const setFocus = useRoom((s) => s.setFocus);
  const theme = useRoom((s) => s.theme);
  const toggleTheme = useRoom((s) => s.toggleTheme);
  const [menuOpen, setMenuOpen] = useState(false);
  const hidden = focus !== null;

  // Close the phone menu with Escape, and whenever the camera leaves the desk.
  useEffect(() => {
    if (hidden) setMenuOpen(false);
  }, [hidden]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const go = (target: ObjectId) => {
    setMenuOpen(false);
    setFocus(target);
  };

  return (
    <>
      <header
        aria-hidden={hidden}
        className={`pointer-events-none fixed inset-x-0 top-3 z-40 px-3 transition-[transform,opacity] duration-500 md:top-4 md:px-6 ${
          hidden ? "-translate-y-[160%] opacity-0" : ""
        }`}
      >
        {/* Desktop and tablet: the full navbar */}
        <div className={`navbar mx-auto hidden h-16 max-w-5xl items-center gap-2 px-7 md:flex ${hidden ? "pointer-events-none" : "pointer-events-auto"}`}>
          <button onClick={() => setFocus(null)} aria-label="Back to the desk (home)" className="shrink-0 cursor-pointer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-navy.png" alt="Abdul Samad Sohail logo" className="h-10 w-auto" />
          </button>

          <nav aria-label="Main" className="mx-auto flex items-center gap-3">
            {BUTTONS.map((button) => (
              <button
                key={button.label}
                onClick={() => setFocus(button.target)}
                aria-current={focus === button.target ? "true" : undefined}
                className={`nav-button ${focus === button.target ? "is-active" : ""}`}
              >
                {button.label}
              </button>
            ))}
          </nav>

          {/* "Portfolio" in Birds of Paradise (rasterized: see scripts/prepare-assets.py) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/wordmark-portfolio.png" alt="Portfolio" className="h-11 w-auto shrink-0" />
        </div>

        {/* Phones: logo left, "Portfolio" title centered, menu button right */}
        <div className={`grid grid-cols-[2.75rem_1fr_2.75rem] items-center md:hidden ${hidden ? "pointer-events-none" : "pointer-events-auto"}`}>
          <button onClick={() => setFocus(null)} aria-label="Back to the desk (home)" className="grid h-11 w-11 place-items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-cream.png" alt="Abdul Samad Sohail logo" className="h-8 w-auto opacity-90" />
          </button>
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/wordmark-portfolio-cream.png" alt="Portfolio" className="h-11 w-auto" />
          </div>
          <button
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
            className={`menu-button ${menuOpen ? "is-open" : ""}`}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      {/* Phone menu: every section in the room, plus day / night */}
      <div className={`phone-menu-backdrop md:hidden ${menuOpen ? "is-open" : ""}`} onClick={() => setMenuOpen(false)} aria-hidden />
      <nav id="phone-menu" aria-label="Sections" className={`phone-menu md:hidden ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
        <ul>
          {TOUR.map((id, i) => (
            <li key={id}>
              <button onClick={() => go(id)} tabIndex={menuOpen ? 0 : -1}>
                <span className="phone-menu-index">0{i + 1}</span>
                <span className="phone-menu-label">{OBJECTS[id].section}</span>
                <span aria-hidden className="phone-menu-arrow">→</span>
              </button>
            </li>
          ))}
        </ul>
        <button
          onClick={() => {
            toggleTheme();
            setMenuOpen(false);
          }}
          tabIndex={menuOpen ? 0 : -1}
          className="phone-menu-theme"
        >
          {theme === "dark" ? "☀ Day mode" : "☾ Night mode"}
        </button>
      </nav>
    </>
  );
}
