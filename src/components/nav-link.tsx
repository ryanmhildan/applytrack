"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
 * Centered floating pill header with a backdrop blur. It keeps its size and its
 * links at all times; once the page scrolls, it turns a little more solid and
 * casts a stronger shadow so it reads as floating above the content.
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

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header className="pointer-events-none sticky top-3 z-30 flex justify-center px-3 sm:px-6">
      <div
        className={`pointer-events-auto relative flex h-13 w-full max-w-5xl items-center rounded-full border px-3 backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-300 sm:px-4 ${
          scrolled ? "border-line bg-surface/92 shadow-lift" : "border-line/70 bg-surface/75 shadow-soft"
        }`}
      >
        <Link
          href={logoHref}
          className="flex shrink-0 items-center gap-2.5 font-semibold tracking-tight text-ink-strong"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-on-ink shadow-soft">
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
          <span className="whitespace-nowrap max-[359px]:sr-only">{logoLabel}</span>
        </Link>

        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 pl-2 sm:pl-4">{children}</div>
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

