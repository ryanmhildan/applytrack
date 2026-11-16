import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { STATUSES, STATUS_META } from "@/lib/domain";
import { avatarUrl } from "@/lib/avatar-url";
import { PhotoForm, ProfileForm } from "@/components/account-forms";
import { Avatar, PlanBadge } from "@/components/avatar";

export const metadata: Metadata = { title: "Profil" };

const dateFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" });

export default async function ProfilePage() {
  const user = await requireUser();
  const [account, counts] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { createdAt: true, googleId: true, passwordHash: true },
    }),
    db.application.groupBy({ by: ["status"], where: { userId: user.id }, _count: { _all: true } }),
  ]);
  const byStatus = Object.fromEntries(counts.map((c) => [c.status, c._count._all]));
  const total = counts.reduce((sum, c) => sum + c._count._all, 0);

  const methods = [
    account.passwordHash && "Email & password",
    account.googleId && "Google",
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="page-title">Profil</h1>
        <p className="page-subtitle">Informasi akun dan ringkasan aktivitasmu.</p>
      </div>

      <section className="card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <Avatar name={user.name} src={avatarUrl(user)} className="size-16 text-2xl" />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <p className="truncate text-lg font-semibold text-ink-strong">{user.name}</p>
            <PlanBadge plan={user.plan} />
          </div>
          <p className="truncate text-sm text-ink-secondary">{user.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {methods.map((m) => (
              <span key={m} className="rounded-full bg-accent-soft px-2.5 py-0.5 font-medium text-accent-ink">{m}</span>
            ))}
            <span className="text-ink-muted">Bergabung {dateFmt.format(account.createdAt)}</span>
          </div>
        </div>
        <Link href="/settings" className="btn-ghost self-start sm:self-center">Pengaturan</Link>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="section-title">Ringkasan lamaran</h2>
          <span className="text-sm text-ink-muted">{total} total</span>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {STATUSES.map((s) => (
            <div key={s} className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
                <span className={`size-2 rounded-full ${STATUS_META[s].dot}`} />
                {STATUS_META[s].label}
              </dt>
              <dd className="mt-0.5 text-xl font-semibold tabular-nums text-ink-strong">{byStatus[s] ?? 0}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="section-title mb-4">Foto profil</h2>
        <PhotoForm name={user.name} src={avatarUrl(user)} hasUpload={Boolean(user.avatar)} />
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="section-title mb-4">Informasi pribadi</h2>
        <ProfileForm name={user.name} email={user.email} />
      </section>
    </div>
  );
}
