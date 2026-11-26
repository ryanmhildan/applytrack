import { requireUser } from "@/lib/dal";
import { avatarUrl } from "@/lib/avatar-url";
import {
  AppBottomTabBar,
  FloatingPillHeader,
  NavLink,
  NewApplicationNavButton,
} from "@/components/nav-link";
import { UserMenu } from "@/components/user-menu";
import { Preferences } from "@/components/preferences";
import { TimeZoneSync } from "@/components/time-zone";
import { VerifyEmailBanner } from "@/components/verify-email-banner";
import { isDemoAccount } from "@/lib/demo";
import { getI18n } from "@/i18n/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);

  return (
    <div className="flex flex-1 flex-col">
      <FloatingPillHeader logoHref="/dashboard" logoLabel="ApplyTrack">
        {/* Desktop links inside the floating pill; on mobile (< lg) these live in the bottom tab bar. */}
        <nav aria-label={t.nav.main} className="mx-auto hidden items-center gap-1 text-sm lg:flex">
          <NavLink href="/dashboard">{t.nav.dashboard}</NavLink>
          <NavLink href="/board">{t.nav.board}</NavLink>
          <NavLink href="/jobs">{t.nav.jobs}</NavLink>
          <NavLink href="/calendar">{t.nav.calendar}</NavLink>
          <NavLink href="/resumes">{t.nav.resumes}</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-2 text-sm sm:gap-2.5">
          {/* On phones these live inside the account menu to save room. */}
          <Preferences className="hidden sm:flex" />
          <NewApplicationNavButton className="btn-primary rounded-full px-3.5 py-1.5 text-xs sm:text-sm">
            <span aria-hidden>+</span> {t.nav.newApplication}
          </NewApplicationNavButton>
          <UserMenu name={user.name} email={user.email} avatarSrc={avatarUrl(user)} plan={user.plan} />
        </div>
      </FloatingPillHeader>
      {!user.emailVerifiedAt && !isDemoAccount(user.email) && <VerifyEmailBanner email={user.email} />}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pt-10 lg:pb-10">
        {children}
      </main>
      <AppBottomTabBar />
      {!user.timeZone && !isDemoAccount(user.email) && <TimeZoneSync />}
    </div>
  );
}
