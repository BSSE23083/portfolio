"use client";

import { create } from "zustand";
import { OBJECTS, TOUR, type ObjectId } from "@/config/objects";

/**
 * The desk quest: things to find around the room. Finding all of them unlocks 1984 mode
 * (the room drawn in black and white dots, like an early Macintosh screen).
 */
export type QuestId = ObjectId | "spin";

export const QUESTS: { id: QuestId; label: string; hint: string }[] = [
  ...TOUR.map((id) => ({ id: id as QuestId, label: OBJECTS[id].section, hint: id === "character" ? "Say hi to Abdul" : `Open the ${id === "vr" ? "VR headset" : OBJECTS[id].label.toLowerCase()}` })),
  { id: "lamp", label: "Lights", hint: "Pull the lamp cord" },
  { id: "spin", label: "Full spin", hint: "Turn the picture ring all the way round" },
];

const KEY = "desk-quest";

type QuestState = {
  found: QuestId[];
  /** Found since the visitor was last at the desk; announced when they come back. */
  fresh: QuestId[];
  mac: boolean; // 1984 mode
  load: () => void;
  find: (id: QuestId) => void;
  seen: () => void;
  setMac: (on: boolean) => void;
  restart: () => void;
};

function save(found: QuestId[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    // Private browsing: the quest simply starts again next time.
  }
}

export const useQuests = create<QuestState>((set, get) => ({
  found: [],
  fresh: [],
  mac: false,
  load: () => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(saved)) set({ found: QUESTS.map((q) => q.id).filter((id) => saved.includes(id)) });
    } catch {
      // Unreadable: start fresh.
    }
  },
  find: (id) => {
    const { found, fresh } = get();
    if (found.includes(id)) return;
    set({ found: [...found, id], fresh: [...fresh, id] });
    save([...found, id]);
  },
  seen: () => set({ fresh: [] }),
  setMac: (mac) => set({ mac }),
  restart: () => {
    set({ found: [], fresh: [], mac: false });
    save([]);
  },
}));
