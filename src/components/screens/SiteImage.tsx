"use client";

import { useState, type ImgHTMLAttributes } from "react";

/**
 * An <img> that loads straight away (no lazy loading) and quietly retries if the download fails,
 * for example on a flaky connection. Used for every image inside the pop-up screens.
 *
 * Why not lazy loading: the screens scroll inside their own panel, and some browsers (Safari especially)
 * only start lazy images when the main page scrolls, so they could stay blank.
 */
export function SiteImage({ src = "", ...props }: ImgHTMLAttributes<HTMLImageElement> & { src?: string }) {
  const [attempt, setAttempt] = useState(0);
  const url = attempt === 0 ? src : `${src}${src.includes("?") ? "&" : "?"}retry=${attempt}`;

  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      {...props}
      src={url}
      decoding="async"
      onError={() => {
        // Try again up to 3 times, waiting a little longer each time.
        if (attempt < 3) setTimeout(() => setAttempt((a) => a + 1), 800 * (attempt + 1));
      }}
    />
  );
}
