"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";

export type NavIconName = "dashboard" | "board" | "jobs" | "calendar" | "resumes";

const NAV_ICON_PATHS: Record<NavIconName, React.ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  board: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M9 3v18M15 3v18M5.5 7.5h1.5M11 7.5h2M11 11.5h2M17 7.5h1.5" />
    </>
  ),
  jobs: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="3" />
      <path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01" />
    </>
  ),
  resumes: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h5" />
    </>
  ),
};

export function NavIcon({ name, className = "size-5" }: { name: NavIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {NAV_ICON_PATHS[name]}
    </svg>
  );
}

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const active = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-full px-3.5 py-1.5 text-center transition duration-200 ${
        active
          ? "bg-accent-soft font-medium text-accent-ink"
          : "text-ink-muted hover:bg-surface-muted/60 hover:text-ink-strong"
      }`}
    >
      {children}
    </Link>
  );
}

/**
 * Header "+ Application" button that remembers the current page (`?from=<pathname>`)
 * so the back link on `/applications/new` returns to wherever the user clicked it from.
 */
export function NewApplicationNavButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const href =
    pathname && pathname !== "/applications/new"
      ? `/applications/new?from=${encodeURIComponent(pathname)}`
      : "/applications/new";
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/**
 * Centered Floating Pill Navbar with backdrop blur (`bg-surface/80 backdrop-blur-md`).
 * When scrolled past 32px, it shrinks in the center to display only the app logo/icon,
 * and smoothly expands again when hovered or focused.
 */
export function FloatingPillHeader({
  logoHref = "/dashboard",
  logoLabel = "ApplyTrack",
  children,
}: {
  logoHref?: string;
  logoLabel?: string;
  children: React.ReactNode;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);
  const leaveTimerRef = useRef<number | null>(null);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setFocused(false);
    setHovered(false);
  }

  const collapsed = scrolled && !hovered && !focused;

  useEffect(() => {
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        // Release linger focus on a clicked nav link when the user scrolls
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl && pillRef.current?.contains(activeEl)) {
          activeEl.blur();
          setFocused(false);
        }
        // Hysteresis dead-zone (24px..48px) prevents jitter when scrolling near the threshold
        setScrolled((prev) => (prev ? y > 24 : y > 48));
        ticking = false;
      });
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (leaveTimerRef.current) window.clearTimeout(leaveTimerRef.current);
    };
  }, []);

  function handleMouseEnter() {
    if (leaveTimerRef.current) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setHovered(true);
  }

  function handleMouseLeave() {
    leaveTimerRef.current = window.setTimeout(() => {
      setHovered(false);
    }, 110);
  }

  return (
    <header className="pointer-events-none sticky top-3 z-30 flex justify-center px-3 sm:px-6">
      <div
        ref={pillRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocusCapture={(e) => {
          // Only lock expansion on keyboard focus (:focus-visible), not pointer clicks
          const target = e.target as HTMLElement | null;
          if (target?.matches?.(":focus-visible")) {
            setFocused(true);
          }
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setFocused(false);
          }
        }}
        className={`pointer-events-auto relative flex h-13 w-full items-center rounded-full border border-line/80 bg-surface/80 shadow-lift backdrop-blur-md transition-[max-width,padding,transform,box-shadow,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[max-width,transform] ${
          collapsed
            ? "max-w-13 scale-95 px-2.5"
            : "max-w-5xl scale-100 px-3 sm:px-4"
        }`}
      >
        <Link
          href={logoHref}
          aria-label={logoLabel}
          className="flex shrink-0 items-center font-semibold tracking-tight text-ink-strong"
        >
          <span
            className={`flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-on-ink shadow-soft transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              collapsed ? "scale-105" : "scale-100"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
              aria-hidden
            >
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path d="M9 3v18M15 3v18M5.5 7.5h1.5M11 7.5h2M11 11.5h2M17 7.5h1.5" />
            </svg>
          </span>
          <span
            className={`grid transition-[grid-template-columns,opacity,margin] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              collapsed
                ? "ml-0 grid-cols-[0fr] opacity-0"
                : "ml-2.5 grid-cols-[1fr] opacity-100"
            }`}
          >
            <span className="overflow-hidden whitespace-nowrap">{logoLabel}</span>
          </span>
        </Link>

        <div
          aria-hidden={collapsed || undefined}
          className={`grid flex-1 transition-[grid-template-columns,opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            collapsed
              ? "pointer-events-none grid-cols-[0fr] scale-95 overflow-hidden opacity-0"
              : "grid-cols-[1fr] scale-100 overflow-visible opacity-100 delay-75"
          }`}
        >
          <div
            className={`flex min-w-0 items-center justify-between gap-2 pl-2 sm:pl-4 ${
              collapsed ? "overflow-hidden" : "overflow-visible"
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </header>
  );
}

/**
 * Native-like Mobile Bottom Tab Bar (`lg:hidden`) with icon + label,
 * >= 44px touch targets, backdrop blur, and iOS safe-area-inset-bottom support.
 */
export function AppBottomTabBar() {
  const { t } = useI18n();
  const pathname = usePathname();

  const items: { href: string; label: string; icon: NavIconName }[] = [
    { href: "/dashboard", label: t.nav.dashboard, icon: "dashboard" },
    { href: "/board", label: t.nav.board, icon: "board" },
    { href: "/jobs", label: t.nav.jobs, icon: "jobs" },
    { href: "/calendar", label: t.nav.calendar, icon: "calendar" },
    { href: "/resumes", label: t.nav.resumes, icon: "resumes" },
  ];

  return (
    <nav
      aria-label={t.nav.main}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-surface/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2 py-1.5">
        {items.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-center transition duration-200 ${
                active
                  ? "bg-accent-soft font-semibold text-accent-ink"
                  : "text-ink-muted hover:bg-surface-muted/70 hover:text-ink-strong"
              }`}
            >
              <NavIcon name={item.icon} className="size-5 shrink-0" />
              <span className="max-w-full truncate text-[11px] leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

