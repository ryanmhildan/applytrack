"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const active = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex-1 rounded-lg px-3 py-1.5 text-center transition duration-200 sm:flex-none ${
        active
          ? "bg-accent-soft font-medium text-accent-ink"
          : "text-ink-muted hover:bg-surface-muted/60 hover:text-ink-strong"
      }`}
    >
      {children}
    </Link>
  );
}
