import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { PLAN_SWITCH_ENABLED } from "@/lib/plans";
import { emailConfigured } from "@/lib/mailer";
import { getI18n } from "@/i18n/server";
import { ReminderSettings } from "@/components/reminder-settings";
import { TimeZoneForm } from "@/components/time-zone";
import { isDemoAccount } from "@/lib/demo";
import { zoneOf, zoneOptions } from "@/lib/time-zone";
import { DeleteAccountForm, PasswordForm, PlanPicker, PreferencesForm, SignOutEverywhereForm } from "@/components/account-forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.settings };
}

export default async function SettingsPage() {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const s = t.settings;
  const [{ passwordHash, googleId, emailReminders }, used] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { passwordHash: true, googleId: true, emailReminders: true },
    }),
    db.application.count({ where: { userId: user.id } }),
  ]);
  const hasPassword = Boolean(passwordHash);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="page-title">{t.meta.settings}</h1>
        <p className="page-subtitle">{s.subtitle}</p>
      </div>

      <Section title={s.plan} description={s.planHint}>
        <PlanPicker current={user.plan} used={used} canSwitch={PLAN_SWITCH_ENABLED} />
      </Section>

      <Section title={s.followUp} description={s.followUpHint}>
        <PreferencesForm followUpDays={user.followUpDays} />
      </Section>

      <Section id="time-zone" title={s.timeZone} description={s.timeZoneHint}>
        <TimeZoneForm key={user.timeZone ? "saved" : "auto"} current={zoneOf(user.timeZone)} auto={!user.timeZone && !isDemoAccount(user.email)} {...zoneOptions(zoneOf(user.timeZone))} />
      </Section>

      <Section title={t.reminders.title} description={t.reminders.hint}>
        <ReminderSettings
          email={user.email}
          enabled={emailReminders}
          logOnly={!emailConfigured() && process.env.NODE_ENV !== "production"}
        />
      </Section>

      <Section
        title={hasPassword ? s.changePassword : s.createPassword}
        description={hasPassword ? s.changePasswordHint : s.createPasswordHint}
      >
        <PasswordForm hasPassword={hasPassword} />
      </Section>

      <Section title={s.methods} description={s.methodsHint}>
        <ul className="divide-y divide-line rounded-xl border border-line">
          <Method label={t.profile.methodPassword} active={hasPassword} status={hasPassword ? s.active : s.inactive} />
          <Method
            label={t.profile.methodGoogle}
            active={Boolean(googleId)}
            status={googleId ? s.active : s.inactive}
            hint={googleId ? undefined : s.linkGoogleHint}
          />
        </ul>
      </Section>

      <Section title={s.sessions} description={s.sessionsHint}>
        <SignOutEverywhereForm />
      </Section>

      <section className="card border-danger-line p-5 sm:p-6">
        <h2 className="section-title text-danger">{s.danger}</h2>
        <p className="mt-1 mb-4 text-sm text-ink-secondary">{s.dangerHint}</p>
        <DeleteAccountForm email={user.email} />
      </section>
    </div>
  );
}

function Section({ id, title, description, children }: { id?: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-20 p-5 sm:p-6">
      <h2 className="section-title">{title}</h2>
      <p className="mt-1 mb-4 text-sm text-ink-muted">{description}</p>
      {children}
    </section>
  );
}

function Method({ label, active, status, hint }: { label: string; active: boolean; status: string; hint?: string }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
      <div>
        <p className="font-medium text-ink-strong">{label}</p>
        {hint && <p className="text-xs text-ink-muted">{hint}</p>}
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
          active ? "bg-accent-soft text-accent-ink" : "bg-surface-muted text-ink-muted"
        }`}
      >
        {status}
      </span>
    </li>
  );
}
