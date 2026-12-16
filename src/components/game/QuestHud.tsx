"use client";

import { useEffect, useState } from "react";
import type { ObjectId } from "@/config/objects";
import { Window } from "../screens/Window";
import { useRoom } from "../store";
import { QUESTS, useQuests } from "./quests";

const CONFETTI = ["var(--red)", "var(--cream)", "#6f8fc4", "#febc2e"];

/** The desk quest on the home screen: a progress button, its checklist, and a note when something is found. */
export function QuestHud({ visible }: { visible: boolean }) {
  const { found, fresh, mac, load, seen, setMac, restart } = useQuests();
  const setFocus = useRoom((s) => s.setFocus);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [party, setParty] = useState(false);
  const done = found.length === QUESTS.length;

  useEffect(load, [load]);

  // Back at the desk with something new: say what was found. The last one opens the checklist with the prize.
  useEffect(() => {
    if (!visible || fresh.length === 0) return;
    const names = QUESTS.filter((q) => fresh.includes(q.id)).map((q) => q.label);
    const timer = setTimeout(() => {
      if (useQuests.getState().found.length === QUESTS.length) {
        setOpen(true);
        setParty(true);
      } else {
        setNote(names.join(" + "));
      }
      seen();
    }, 700); // once the camera is on its way back
    return () => clearTimeout(timer);
  }, [visible, fresh, seen]);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), 3200);
    return () => clearTimeout(timer);
  }, [note]);

  useEffect(() => {
    if (!party) return;
    const timer = setTimeout(() => setParty(false), 3000);
    return () => clearTimeout(timer);
  }, [party]);

  useEffect(() => {
    if (!visible) {
      setOpen(false);
      setNote(null);
    }
  }, [visible]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div className={`quest ${visible ? "" : "is-hidden"}`} inert={!visible}>
        <div className={`quest-note ${note ? "is-open" : ""}`} role="status">
          {note && (
            <>
              <span className="quest-tick">✓</span> Found: {note}
            </>
          )}
        </div>
        <button
          type="button"
          className="quest-button"
          aria-expanded={open}
          aria-label={`Desk quest: ${found.length} of ${QUESTS.length} found`}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="quest-cells" aria-hidden>
            {QUESTS.map((q) => (
              <i key={q.id} className={found.includes(q.id) ? "is-on" : ""} />
            ))}
          </span>
          <span className="font-heading">
            {found.length}/{QUESTS.length}
          </span>
        </button>
      </div>

      {open && visible && <div aria-hidden className="absolute inset-0 z-[24]" onClick={() => setOpen(false)} />}
      <div className={`quest-panel ${open && visible ? "is-open" : ""}`} inert={!(open && visible)}>
        <Window file="desk-quest" onClose={() => setOpen(false)} closeLabel="Close the desk quest">
          {done ? (
            <>
              <h2 className="h-section">You found everything!</h2>
              <p className="text-body">Your prize: see my room the way a 1984 Macintosh would have drawn it.</p>
              <div className="mt-4 flex flex-wrap gap-3 pb-1">
                <button type="button" className="float-button is-prize" aria-pressed={mac} onClick={() => setMac(!mac)}>
                  {mac ? "back to color" : "1984 mode"}
                </button>
                <button type="button" className="float-button" onClick={restart}>
                  play again
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="h-section">Desk quest</h2>
              <p className="text-small mb-3">Find all {QUESTS.length} to unlock a surprise.</p>
              <ul>
                {QUESTS.map((q) => {
                  const has = found.includes(q.id);
                  return (
                    <li key={q.id}>
                      <button
                        type="button"
                        className={`quest-row ${has ? "is-on" : ""}`}
                        onClick={() => {
                          setOpen(false);
                          if (q.id === "lamp") useRoom.getState().toggleTheme();
                          else setFocus(q.id === "spin" ? "camera" : (q.id as ObjectId));
                        }}
                      >
                        <i aria-hidden>{has ? "✓" : ""}</i>
                        {has ? q.label : q.hint}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Window>
      </div>

      {party && (
        <div aria-hidden className="confetti">
          {Array.from({ length: 44 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 37) % 100}%`,
                background: CONFETTI[i % CONFETTI.length],
                animationDelay: `${((i * 13) % 20) * 0.045}s`,
                animationDuration: `${1.5 + ((i * 7) % 10) * 0.09}s`,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
