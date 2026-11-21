import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { avatarUrl } from "@/lib/avatar-url";
import { NavLink } from "@/components/nav-link";
import { UserMenu } from "@/components/user-menu";
import { Preferences } from "@/components/preferences";
import { TimeZoneSync } from "@/components/time-zone";
import { isDemoAccount } from "@/lib/demo";
import { getI18n } from "@/i18n/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-surface/75 backdrop-blur-md">
        {/* Two rows (navigation below) until lg: one row only fits on a wide screen. */}
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6 lg:h-14 lg:flex-nowrap lg:py-0">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight text-ink-strong">
            <span aria-hidden className="size-2.5 rounded-full bg-accent" />
            ApplyTrack
          </Link>
          <nav aria-label={t.nav.main} className="order-last flex w-full gap-1 text-sm lg:order-none lg:w-auto">
            <NavLink href="/dashboard">{t.nav.dashboard}</NavLink>
            <NavLink href="/board">{t.nav.board}</NavLink>
            <NavLink href="/calendar">{t.nav.calendar}</NavLink>
            <NavLink href="/resumes">{t.nav.resumes}</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-2 text-sm sm:gap-3">
            {/* On phones these live inside the account menu to save room. */}
            <Preferences className="hidden sm:flex" />
            <Link href="/applications/new" className="btn-primary py-1.5">
              <span aria-hidden>+</span> {t.nav.newApplication}
            </Link>
            <UserMenu name={user.name} email={user.email} avatarSrc={avatarUrl(user)} plan={user.plan} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">{children}</main>
      {!user.timeZone && !isDemoAccount(user.email) && <TimeZoneSync />}
    </div>
  );
}
