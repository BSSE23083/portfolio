import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { lowFrame } from "./PaceFrames";

/**
 * A small speed readout, shown only with ?fps=1 in the address (for testing on a real phone).
 * While the room is drawing it shows frames per second, the slowest gap between two frames and the resolution;
 * when the room is resting (nothing drawn) it says so.
 */
export function FpsMeter() {
  const box = useRef<HTMLDivElement | null>(null);
  const times = useRef<number[]>([]);
  const lastDraw = useRef(0);

  useEffect(() => {
    const el = document.createElement("div");
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, {
      position: "fixed",
      left: "8px",
      top: "calc(8px + env(safe-area-inset-top))",
      zIndex: "100",
      padding: "4px 7px",
      borderRadius: "6px",
      background: "rgba(0,0,0,0.75)",
      color: "#9effa0",
      font: "11px/1.3 ui-monospace, monospace",
      pointerEvents: "none",
      whiteSpace: "pre",
    });
    el.textContent = "fps …";
    document.body.appendChild(el);
    box.current = el;
    // Once a second: show the last second's numbers, or "resting" if nothing was drawn.
    const timer = setInterval(() => {
      const now = performance.now();
      const recent = times.current.filter((t) => now - t < 1000);
      times.current = recent;
      if (now - lastDraw.current > 1000) {
        el.textContent = "resting (not drawing)";
        return;
      }
      let slowest = 0;
      for (let i = 1; i < recent.length; i++) slowest = Math.max(slowest, recent[i] - recent[i - 1]);
      el.dataset.fps = `${recent.length}`;
      el.textContent = `${recent.length} fps · slowest ${slowest.toFixed(0)} ms · ${el.dataset.dpr ?? "?"}x`;
    }, 1000);
    return () => {
      clearInterval(timer);
      el.remove();
    };
  }, []);

  useFrame(({ gl }) => {
    const now = performance.now();
    times.current.push(now);
    lastDraw.current = now;
    if (box.current) box.current.dataset.dpr = (gl.getPixelRatio() * lowFrame.scale).toFixed(2); // (phones draw moving frames smaller)
  });
  return null;
}
