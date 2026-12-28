"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Width (CSS px) the monitor's and laptop's pages are laid out at. Like a real monitor, the page always has this
 * desktop layout and is scaled to fit the screen, so it looks the same on a phone as on a laptop.
 */
export const SCREEN_DESIGN_WIDTH = 1280;

export function VirtualScreen({ ratio, children }: { ratio: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / SCREEN_DESIGN_WIDTH);
    update();
    const watch = new ResizeObserver(update);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className="virtual-box">
      <div className="virtual-screen" style={{ width: SCREEN_DESIGN_WIDTH, height: SCREEN_DESIGN_WIDTH / ratio, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
