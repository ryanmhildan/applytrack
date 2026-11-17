import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { avatarUrl } from "@/lib/avatar-url";
import { PhotoForm, ProfileForm } from "@/components/account-forms";
import { Avatar, PlanBadge } from "@/components/avatar";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.profile };
}

export default async function ProfilePage() {
  const [user, { t, intl }] = await Promise.all([requireUser(), getI18n()]);
  const dateFmt = new Intl.DateTimeFormat(intl, { day: "numeric", month: "long", year: "numeric" });
  const account = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { createdAt: true, googleId: true, passwordHash: true },
  });

  const methods = [
    account.passwordHash && t.profile.methodPassword,
    account.googleId && t.profile.methodGoogle,
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="page-title">{t.meta.profile}</h1>
        <p className="page-subtitle">{t.profile.subtitle}</p>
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
            <span className="text-ink-muted">{t.profile.joined(dateFmt.format(account.createdAt))}</span>
          </div>
        </div>
        <Link href="/settings" className="btn-ghost self-start sm:self-center">{t.meta.settings}</Link>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="section-title mb-4">{t.profile.photo}</h2>
        <PhotoForm name={user.name} src={avatarUrl(user)} hasUpload={Boolean(user.avatar)} />
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="section-title mb-4">{t.profile.personal}</h2>
        <ProfileForm name={user.name} email={user.email} />
      </section>
    </div>
  );
}
