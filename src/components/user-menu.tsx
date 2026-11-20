"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { logout } from "@/actions/auth";
import type { PlanId } from "@/lib/plans";
import { useI18n } from "@/i18n/client";
import { Avatar, PlanBadge } from "./avatar";
import { LanguageSwitch, ThemeSwitch } from "./preferences";

const ITEMS = [
  { href: "/profile", key: "profile", icon: "M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10" },
  { href: "/plans", key: "plans", icon: "M2 9a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 11h20M6 16h4" },
  {
    href: "/settings",
    key: "settings",
    icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1",
  },
] as const;

function MenuIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function UserMenu({
  name,
  email,
  avatarSrc,
  plan,
}: {
  name: string;
  email: string;
  avatarSrc: string | null;
  plan: PlanId;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const pathname = usePathname();

  // Close after navigating to another page.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t.nav.accountMenu(name)}
        className="flex items-center gap-2 rounded-full p-0.5 pr-1.5 text-ink-muted transition hover:bg-surface-muted hover:text-ink-strong md:pr-2.5"
      >
        <Avatar name={name} src={avatarSrc} />
        <span className="hidden max-w-36 truncate text-sm md:inline">{name}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={`size-3.5 transition ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t.nav.accountMenuLabel}
          className="absolute right-0 z-30 mt-2 w-64 origin-top-right animate-rise rounded-2xl border border-line bg-surface p-1.5 shadow-lift"
          style={{ animationDuration: "0.18s" }}
        >
          <div className="flex items-center gap-3 px-2.5 py-2.5">
            <Avatar name={name} src={avatarSrc} className="size-9 text-sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink-strong">{name}</p>
              <p className="truncate text-xs text-ink-muted">{email}</p>
              <PlanBadge plan={plan} className="mt-1.5" />
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          {ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              role="menuitem"
              aria-current={pathname === item.href ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition hover:bg-surface-muted hover:text-ink-strong ${
                pathname === item.href ? "bg-accent-soft text-accent-ink" : "text-ink"
              }`}
            >
              <MenuIcon d={item.icon} />
              {t.nav[item.key]}
            </Link>
          ))}
          {/* Phones: language and theme are not in the header, so they get labelled rows here. */}
          <div className="sm:hidden">
            <div className="my-1 h-px bg-line" />
            <div className="flex items-center justify-between gap-3 py-1 pl-2.5 pr-1">
              <span className="flex items-center gap-2.5 text-sm text-ink">
                <MenuIcon d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20" />
                {t.prefs.language}
              </span>
              <LanguageSwitch />
            </div>
            <div className="flex items-center justify-between gap-3 py-2 pl-2.5 pr-1.5">
              <span className="flex items-center gap-2.5 text-sm text-ink">
                <MenuIcon d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                {t.prefs.darkMode}
              </span>
              <ThemeSwitch label={t.prefs.theme} />
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          <form action={logout}>
            <button role="menuitem" className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink transition hover:bg-danger-soft hover:text-danger">
              <MenuIcon d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
              {t.nav.logout}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
