"use client";

import { useEffect, useRef } from "react";

/**
 * Number that counts up from 0 once it mounts. The server renders the final
 * value, so it is correct without JavaScript and for reduced-motion users; the
 * animation only rewrites the text while the card's own entrance is playing.
 */
export function CountUp({ value, suffix = "", delay = 0, duration = 900 }: { value: number; suffix?: string; delay?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || value === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now() + delay;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
      el.textContent = `${Math.round(value * eased)}${suffix}`;
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = `${value}${suffix}`;
    };
  }, [value, suffix, delay, duration]);

  return <span ref={ref}>{`${value}${suffix}`}</span>;
}
