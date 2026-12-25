"use client";

import { create } from "zustand";
import type { ObjectId } from "@/config/objects";
import type { ThemeName } from "@/config/scene.config";

type RoomState = {
  /** "dark" (night, lamp on) is the default. Shared by the 3D room and the 2D pages. */
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  toggleTheme: () => void;

  /** Object the camera is zoomed in on (null = overview). */
  focus: ObjectId | null;
  /** Whether the focus came from scrolling (the tour) or from a click / key press. */
  focusSource: "scroll" | "click";
  setFocus: (focus: ObjectId | null, source?: "scroll" | "click") => void;

  /** True while the focused object's screen is showing. */
  screenOpen: boolean;
  setScreenOpen: (open: boolean) => void;

  /** Object under the cursor or keyboard focus. */
  hovered: ObjectId | null;
  setHovered: (hovered: ObjectId | null) => void;

  /**
   * Phones: the room holds still (no typing, hops or sway) and is only drawn for a moment after something changes.
   * Clickable things get name tags instead of hops.
   */
  calm: boolean;
  setCalm: (calm: boolean) => void;
};

export const useRoom = create<RoomState>((set) => ({
  theme: "dark",
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),

  focus: null,
  focusSource: "click",
  setFocus: (focus, source = "click") => set({ focus, focusSource: source }),

  screenOpen: false,
  setScreenOpen: (screenOpen) => set({ screenOpen }),

  hovered: null,
  setHovered: (hovered) => set({ hovered }),

  calm: false,
  setCalm: (calm) => set({ calm }),
}));
