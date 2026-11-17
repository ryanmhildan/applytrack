"use client";

import { useEffect, useRef } from "react";

const GAP = 30; // px between dots
const RADIUS = 140; // px reach of the cursor
const PUSH = 26; // how hard dots are pushed away from the cursor
const SPRING = 0.06; // pull back to the home position
const DAMPING = 0.82;
const LINK = 95; // dots closer than this to the cursor get a line to it

type Ripple = { x: number; y: number; born: number };

/**
 * Interactive dot grid behind the landing hero. Fills its positioned parent
 * (reaching up behind the sticky header) and fades out at the bottom. Dots drift gently,
 * get pushed aside by the cursor (springing back afterwards), light up in the
 * accent colour and link to the cursor with thin lines. A click or tap sends
 * a ripple through the grid. Colours follow the light/dark theme tokens.
 * Draws one still frame for reduced motion and pauses while off screen or in background tabs.
 */
export function CursorField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let cols = 0;
    // Per-dot offset and velocity, flattened for speed.
    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, strength: 0, inside: false };
    const ripples: Ripple[] = [];
    let colors = { dot: "#94a3b8", accent: "#2563eb" };
    let frame = 0;
    let visible = true;
    let rect = canvas.getBoundingClientRect();

    function readColors() {
      const css = getComputedStyle(document.documentElement);
      colors = {
        dot: css.getPropertyValue("--color-ink-faint").trim() || colors.dot,
        accent: css.getPropertyValue("--color-accent").trim() || colors.accent,
      };
      if (still) draw(0);
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas!.clientWidth;
      height = canvas!.clientHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / GAP) + 1;
      const count = cols * (Math.ceil(height / GAP) + 1);
      ox = new Float32Array(count);
      oy = new Float32Array(count);
      vx = new Float32Array(count);
      vy = new Float32Array(count);
      if (still) draw(0);
    }

    function draw(time: number) {
      const t = time / 1000;
      ctx!.clearRect(0, 0, width, height);
      const count = ox.length;
      const near: number[] = [];
      const r2 = RADIUS * RADIUS;

      for (let i = 0; i < count; i++) {
        const hx = (i % cols) * GAP + GAP / 2;
        const hy = Math.floor(i / cols) * GAP + GAP / 2;

        if (!still) {
          let fx = -ox[i] * SPRING;
          let fy = -oy[i] * SPRING;
          // Cursor pushes dots away, strongest at the centre.
          if (pointer.strength > 0.01) {
            const dx = hx + ox[i] - pointer.x;
            const dy = hy + oy[i] - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < r2 && d2 > 0.01) {
              const d = Math.sqrt(d2);
              const f = (1 - d / RADIUS) ** 2 * PUSH * 0.05 * pointer.strength;
              fx += (dx / d) * f;
              fy += (dy / d) * f;
            }
          }
          // Ripples push dots outward as a ring passes over them.
          for (const r of ripples) {
            const age = (time - r.born) / 1000;
            const ring = age * 520;
            const dx = hx - r.x;
            const dy = hy - r.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            const band = 1 - Math.abs(d - ring) / 50;
            if (band > 0) {
              const f = band * 2.4 * (1 - age / 1.6);
              fx += (dx / d) * f;
              fy += (dy / d) * f;
            }
          }
          vx[i] = (vx[i] + fx) * DAMPING;
          vy[i] = (vy[i] + fy) * DAMPING;
          ox[i] += vx[i];
          oy[i] += vy[i];
        }

        const x = hx + ox[i];
        const y = hy + oy[i];
        const pdx = x - pointer.x;
        const pdy = y - pointer.y;
        const heat = Math.max(0, 1 - Math.sqrt(pdx * pdx + pdy * pdy) / RADIUS) * pointer.strength;
        // A slow diagonal "breathing" wave keeps the field alive without a cursor.
        const wave = still ? 0.5 : 0.5 + 0.5 * Math.sin(hx * 0.012 + hy * 0.008 - t * 1.1);

        if (heat > 0.02) {
          ctx!.globalAlpha = 0.35 + heat * 0.65;
          ctx!.fillStyle = colors.accent;
          ctx!.beginPath();
          ctx!.arc(x, y, 1.2 + heat * 1.8, 0, Math.PI * 2);
          ctx!.fill();
          if (heat > 1 - LINK / RADIUS) near.push(x, y, heat);
        } else {
          ctx!.globalAlpha = 0.28 + wave * 0.32;
          ctx!.fillStyle = colors.dot;
          ctx!.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
        }
      }

      // Constellation: thin lines from the cursor to the closest dots.
      if (near.length) {
        ctx!.strokeStyle = colors.accent;
        ctx!.lineWidth = 0.8;
        for (let n = 0; n < near.length; n += 3) {
          ctx!.globalAlpha = near[n + 2] * 0.5;
          ctx!.beginPath();
          ctx!.moveTo(pointer.x, pointer.y);
          ctx!.lineTo(near[n], near[n + 1]);
          ctx!.stroke();
        }
      }
      ctx!.globalAlpha = 1;
    }

    function loop(time: number) {
      pointer.x += (pointer.tx - pointer.x) * 0.2;
      pointer.y += (pointer.ty - pointer.y) * 0.2;
      pointer.strength += ((pointer.inside ? 1 : 0) - pointer.strength) * 0.08;
      while (ripples.length && time - ripples[0].born > 1600) ripples.shift();
      draw(time);
      frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    }

    function start() {
      if (!still && !frame && visible && !document.hidden) frame = requestAnimationFrame(loop);
    }

    /** Pointer position relative to the canvas, or null when it is outside it. */
    function local(e: PointerEvent) {
      rect = canvas!.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      return x >= 0 && y >= 0 && x <= rect.width && y <= rect.height ? { x, y } : null;
    }
    function onMove(e: PointerEvent) {
      if (e.pointerType === "touch") return; // Touch scrolls the page; it only makes ripples.
      const p = local(e);
      if (!p) {
        pointer.inside = false;
        return;
      }
      if (!pointer.inside) {
        pointer.x = p.x;
        pointer.y = p.y;
      }
      pointer.tx = p.x;
      pointer.ty = p.y;
      pointer.inside = true;
    }
    function onLeave() {
      pointer.inside = false;
    }
    function onDown(e: PointerEvent) {
      const p = local(e);
      if (!p) return;
      ripples.push({ x: p.x, y: p.y, born: performance.now() });
      if (ripples.length > 4) ripples.shift();
    }
    // Scrolling moves the canvas under a still cursor: let the next move re-measure.
    function onScroll() {
      pointer.inside = false;
    }

    // Recolour when the theme toggle flips <html data-theme>.
    const themeObserver = new MutationObserver(readColors);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    intersection.observe(canvas);
    document.addEventListener("visibilitychange", start);
    if (!still) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    resize();
    readColors();
    start();

    return () => {
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-x-0 -top-16 bottom-0 -z-10 h-[calc(100%+4rem)] w-full [mask-image:linear-gradient(to_bottom,black_70%,transparent)]"
    />
  );
}
