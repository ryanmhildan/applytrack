"use client";

import { useEffect, useRef } from "react";

const SPACING = 16; // px between lines
const STEP = 10; // px between points along a line
const RADIUS = 150; // px reach of the cursor
const PULL = 0.55; // how far lines bend toward the cursor (0..1)
const BASE_ALPHA = 0.12; // line opacity away from the cursor

/**
 * Decorative field of slowly flowing contour lines that bend toward the cursor
 * and brighten around it. Fills its positioned parent and listens to pointer
 * moves on that parent, so it never blocks clicks on the hero content.
 * Draws a single still frame when the visitor prefers reduced motion, and
 * pauses while off screen or in a background tab.
 */
export function HeroLines({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    // Smoothed pointer: `strength` eases to 1 while the pointer is inside, back to 0 when it leaves.
    const target = { x: 0, y: 0, inside: false };
    const pointer = { x: 0, y: 0, strength: 0 };
    let frame = 0;
    let visible = true;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = host!.clientWidth;
      height = host!.clientHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (still) draw(0);
    }

    function draw(time: number) {
      const t = time / 1000;
      ctx!.clearRect(0, 0, width, height);
      ctx!.lineWidth = 1;
      const rows = Math.ceil(height / SPACING) + 2;

      // Lines are faint everywhere and light up only around the cursor.
      const glow = ctx!.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, RADIUS * 1.4);
      glow.addColorStop(0, `rgba(165, 225, 250, ${BASE_ALPHA + 0.55 * pointer.strength})`);
      glow.addColorStop(1, `rgba(165, 225, 250, ${BASE_ALPHA})`);
      ctx!.strokeStyle = glow;

      for (let row = -1; row < rows; row++) {
        const base = row * SPACING;
        ctx!.beginPath();
        for (let x = -STEP; x <= width + STEP; x += STEP) {
          // Gentle drifting wave, a little different per row.
          let y = base + Math.sin(x * 0.012 + t * 0.6 + row * 0.45) * 4 + Math.sin(x * 0.004 - t * 0.3 + row * 0.2) * 6;
          if (pointer.strength > 0.001) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const falloff = Math.exp(-(dx * dx + dy * dy) / (2 * RADIUS * RADIUS)) * pointer.strength;
            y += (pointer.y - y) * PULL * falloff;
          }
          if (x === -STEP) ctx!.moveTo(x, y);
          else ctx!.lineTo(x, y);
        }
        ctx!.stroke();
      }
    }

    function loop(time: number) {
      const ease = 0.12;
      pointer.x += (target.x - pointer.x) * ease;
      pointer.y += (target.y - pointer.y) * ease;
      pointer.strength += ((target.inside ? 1 : 0) - pointer.strength) * 0.06;
      draw(time);
      frame = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    }

    function start() {
      if (!still && !frame && visible && !document.hidden) frame = requestAnimationFrame(loop);
    }

    function onMove(e: PointerEvent) {
      const rect = host!.getBoundingClientRect();
      target.x = e.clientX - rect.left;
      target.y = e.clientY - rect.top;
      if (!target.inside) {
        // Start the bend where the pointer enters instead of sliding in from the last spot.
        pointer.x = target.x;
        pointer.y = target.y;
      }
      target.inside = e.pointerType === "mouse" || e.pointerType === "pen";
    }
    function onLeave() {
      target.inside = false;
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    intersection.observe(host);
    document.addEventListener("visibilitychange", start);
    if (!still) {
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);
    }
    resize();
    start();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", start);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 size-full ${className}`} />;
}
