"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Icon } from "@/components/landing/icons";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Pulls its child toward a mouse cursor and springs back on leave.
 * Wraps the child in an inline span so it works with links and buttons alike.
 */
function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;

    function onMove(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      const rect = el!.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      gsap.to(el, { x: x * 0.35, y: y * 0.35, rotationX: -y * 0.15, rotationY: x * 0.15, scale: 1.05, ease: "power2.out", duration: 0.4 });
    }
    function onLeave() {
      gsap.to(el, { x: 0, y: 0, rotationX: 0, rotationY: 0, scale: 1, ease: "elastic.out(1, 0.3)", duration: 1.2 });
    }

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(el);
    };
  }, []);

  return (
    <span ref={ref} className={`inline-flex will-change-transform ${className}`}>
      {children}
    </span>
  );
}

export type MotionFooterText = {
  title: string;
  body: string;
  primary: string;
  secondary: string;
  marquee: readonly string[];
  backToTop: string;
  tagline: string;
  nav: { href: string; label: string }[];
  navLabel: string;
};

/**
 * Landing footer with a "curtain reveal": the footer is fixed to the viewport
 * but clipped to a full-height box at the end of the page, so scrolling the
 * page away uncovers it. Scroll-linked GSAP reveals the giant wordmark and the
 * call to action; the pills are magnetic. Reduced motion skips all of it.
 */
export function MotionFooter({ text }: { text: MotionFooterText }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const giantRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrapperRef.current || reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        giantRef.current,
        { y: "10vh", scale: 0.8, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          ease: "power1.out",
          scrollTrigger: { trigger: wrapperRef.current, start: "top 80%", end: "bottom bottom", scrub: 1 },
        },
      );
      gsap.fromTo(
        [headingRef.current, linksRef.current],
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: { trigger: wrapperRef.current, start: "top 40%", end: "bottom bottom", scrub: 1 },
        },
      );
    }, wrapperRef);
    return () => ctx.revert();
  }, []);

  const marquee = (copy: number) => (
    <div key={copy} aria-hidden={copy > 0} className="flex items-center gap-12 px-6">
      {text.marquee.map((item, i) => (
        <span key={item} className="flex items-center gap-12">
          <span>{item}</span>
          <span aria-hidden className={i % 2 ? "text-accent-2" : "text-accent"}>✦</span>
        </span>
      ))}
    </div>
  );

  return (
    <div ref={wrapperRef} className="relative h-svh min-h-[640px] w-full" style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" }}>
      <footer className="fixed bottom-0 left-0 flex h-svh min-h-[640px] w-full flex-col justify-between overflow-hidden bg-page text-ink">
        {/* Ambient glow and grid */}
        <div aria-hidden className="footer-aurora pointer-events-none absolute left-1/2 top-1/2 h-[60vh] w-[80vw] -translate-x-1/2 -translate-y-1/2 animate-footer-breathe rounded-[50%] blur-[80px]" />
        <div aria-hidden className="footer-bg-grid pointer-events-none absolute inset-0" />

        {/* Giant wordmark */}
        <div ref={giantRef} aria-hidden className="footer-giant-text pointer-events-none absolute -bottom-[3vh] left-1/2 -translate-x-1/2 select-none whitespace-nowrap">
          ApplyTrack
        </div>

        {/* Diagonal marquee */}
        <div className="absolute left-0 top-24 z-10 w-full -rotate-2 scale-110 overflow-hidden border-y border-line bg-surface/70 py-4 shadow-lift backdrop-blur-md">
          <div className="flex w-max animate-footer-marquee text-xs font-bold uppercase tracking-[0.3em] text-ink-muted md:text-sm">
            {marquee(0)}
            {marquee(1)}
          </div>
        </div>

        {/* Call to action */}
        <div className="relative z-10 mx-auto mt-32 flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6">
          <div ref={headingRef} className="text-center">
            <h2 className="footer-text-glow text-4xl font-black tracking-tighter sm:text-6xl md:text-7xl">{text.title}</h2>
            <p className="mx-auto mt-5 max-w-xl text-base text-ink-secondary sm:text-lg">{text.body}</p>
          </div>

          <div ref={linksRef} className="mt-10 flex w-full flex-col items-center gap-6">
            <div className="flex flex-wrap justify-center gap-4">
              <Magnetic>
                <Link href="/signup" className="flex items-center gap-2 rounded-full bg-accent px-8 py-4 text-sm font-bold text-on-ink shadow-glow transition hover:bg-accent-hover md:text-base">
                  {text.primary} <Icon name="arrowRight" className="size-4" />
                </Link>
              </Magnetic>
              <Magnetic>
                <Link href="/login" className="footer-glass-pill flex items-center rounded-full px-8 py-4 text-sm font-bold text-ink-strong md:text-base">
                  {text.secondary}
                </Link>
              </Magnetic>
            </div>
            <nav aria-label={text.navLabel} className="flex flex-wrap justify-center gap-3 md:gap-4">
              {text.nav.map((n) => (
                <Magnetic key={n.href}>
                  <a href={n.href} className="footer-glass-pill rounded-full px-5 py-2.5 text-xs font-medium text-ink-secondary hover:text-ink-strong md:text-sm">
                    {n.label}
                  </a>
                </Magnetic>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="relative z-20 flex w-full flex-col items-center justify-between gap-5 px-6 pb-8 md:flex-row md:px-12">
          <p className="order-2 text-[11px] font-semibold uppercase tracking-widest text-ink-muted md:order-1 md:text-xs">
            © {new Date().getFullYear()} ApplyTrack
          </p>
          <p className="footer-glass-pill order-1 flex items-center gap-2 rounded-full px-5 py-2.5 text-[11px] font-bold uppercase tracking-widest text-ink-muted md:order-2 md:text-xs">
            <span className="flex size-5 items-center justify-center rounded-md bg-accent text-on-ink">
              <Icon name="kanban" className="size-3" />
            </span>
            {text.tagline}
          </p>
          <Magnetic className="order-3">
            <button
              type="button"
              aria-label={text.backToTop}
              onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" })}
              className="footer-glass-pill group flex size-12 items-center justify-center rounded-full text-ink-muted hover:text-ink-strong"
            >
              <svg aria-hidden className="size-5 transition-transform duration-300 group-hover:-translate-y-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
            </button>
          </Magnetic>
        </div>
      </footer>
    </div>
  );
}
