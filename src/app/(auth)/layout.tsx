import Link from "next/link";
import { AuthShowcase } from "@/components/auth-showcase";
import { Preferences } from "@/components/preferences";
import { getI18n } from "@/i18n/server";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  const { t } = await getI18n();

  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-2">
      {/* Orbiting job-board logos; desktop only */}
      <aside className="relative hidden border-r border-line bg-surface-muted/50 lg:block">
        <div className="sticky top-0 h-dvh">
          <AuthShowcase tagline={t.auth.showcaseTagline} />
        </div>
      </aside>

      <div className="flex flex-col">
        <header className="flex w-full items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-ink-muted transition hover:bg-surface-muted hover:text-ink-strong"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4 transition group-hover:-translate-x-0.5" aria-hidden>
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            {t.common.backToHome}
          </Link>
          <Preferences />
        </header>
        <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 pb-16 pt-4">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-ink-strong lg:hidden">
            <span aria-hidden className="size-2.5 rounded-full bg-accent" />
            ApplyTrack
          </Link>
          {children}
        </main>
      </div>
    </div>
  );
}
