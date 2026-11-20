"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALES, LOCALE_COOKIE, PREFERENCE_COOKIE_MAX_AGE, THEME_COOKIE, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/client";

function savePreference(name: string, value: string) {
  document.cookie = `${name}=${value}; Path=/; Max-Age=${PREFERENCE_COOKIE_MAX_AGE}; SameSite=Lax`;
}

/** Sun/moon button. The icon follows <html data-theme> through the `dark:` variant, so it never mismatches on hydration. */
function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  savePreference(THEME_COOKIE, next);
}

/** On/off switch for a labelled "Dark mode" row; like the button, it is drawn from <html data-theme>. */
export function ThemeSwitch({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      className="relative inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-line-strong transition-colors dark:bg-accent"
    >
      <span aria-hidden className="ml-0.5 size-5 rounded-full bg-surface shadow-soft transition-transform dark:translate-x-4" />
    </button>
  );
}

export function ThemeToggle() {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={t.prefs.theme}
      title={t.prefs.theme}
      className="inline-flex size-9 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-muted hover:text-ink-strong"
    >
      {/* Moon in light mode, sun in dark mode */}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-[18px] dark:hidden" aria-hidden>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="hidden size-[18px] dark:block" aria-hidden>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}

/** EN / ID segmented switch. Saves the cookie, then re-renders the server components in the new language. */
export function LanguageSwitch() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale) return;
    savePreference(LOCALE_COOKIE, next);
    startTransition(() => router.refresh());
  }

  return (
    <div
      role="group"
      aria-label={t.prefs.language}
      className={`inline-flex items-center rounded-lg border border-line bg-surface-muted/60 p-0.5 text-xs font-semibold transition ${pending ? "opacity-60" : ""}`}
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          aria-pressed={l === locale}
          title={t.prefs.languageNames[l]}
          className={`rounded-md px-2 py-1 uppercase transition ${
            l === locale ? "bg-surface text-ink-strong shadow-soft" : "text-ink-muted hover:text-ink-strong"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function Preferences({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <LanguageSwitch />
      <ThemeToggle />
    </div>
  );
}
