import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { PLAN_SWITCH_ENABLED } from "@/lib/plans";
import { DeleteAccountForm, PasswordForm, PlanPicker, PreferencesForm } from "@/components/account-forms";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [{ passwordHash, googleId }, used] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { passwordHash: true, googleId: true },
    }),
    db.application.count({ where: { userId: user.id } }),
  ]);
  const hasPassword = Boolean(passwordHash);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="page-title">Pengaturan</h1>
        <p className="page-subtitle">Atur paket, pengingat, keamanan, dan akunmu.</p>
      </div>

      <Section title="Paket akun" description="Paket menentukan berapa banyak lamaran yang bisa kamu simpan.">
        <PlanPicker current={user.plan} used={used} canSwitch={PLAN_SWITCH_ENABLED} />
      </Section>

      <Section title="Pengingat follow-up" description="Kapan lamaran yang belum ada kabar perlu kamu tanyakan lagi.">
        <PreferencesForm followUpDays={user.followUpDays} />
      </Section>

      <Section
        title={hasPassword ? "Ganti password" : "Buat password"}
        description={
          hasPassword
            ? "Gunakan password yang tidak kamu pakai di situs lain."
            : "Akunmu dibuat lewat Google. Buat password agar bisa masuk juga dengan email."
        }
      >
        <PasswordForm hasPassword={hasPassword} />
      </Section>

      <Section title="Metode masuk" description="Cara yang bisa kamu pakai untuk masuk ke ApplyTrack.">
        <ul className="divide-y divide-line rounded-xl border border-line">
          <Method label="Email & password" active={hasPassword} />
          <Method label="Google" active={Boolean(googleId)} hint={googleId ? undefined : "Masuk sekali dengan Google memakai email yang sama untuk menghubungkan."} />
        </ul>
      </Section>

      <section className="card border-danger-line p-5 sm:p-6">
        <h2 className="section-title text-danger">Zona berbahaya</h2>
        <p className="mt-1 mb-4 text-sm text-ink-secondary">
          Menghapus akun akan menghapus semua lamaran, catatan, dan jadwal interview secara permanen.
        </p>
        <DeleteAccountForm email={user.email} />
      </section>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="section-title">{title}</h2>
      <p className="mt-1 mb-4 text-sm text-ink-muted">{description}</p>
      {children}
    </section>
  );
}

function Method({ label, active, hint }: { label: string; active: boolean; hint?: string }) {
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
        {active ? "Aktif" : "Belum aktif"}
      </span>
    </li>
  );
}
