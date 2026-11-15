import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { STATUSES, STATUS_META, computeStats, needsFollowUp, FOLLOW_UP_AFTER_DAYS } from "@/lib/domain";

export const metadata: Metadata = { title: "Dashboard" };

const dateFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });
const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function DashboardPage() {
  const user = await requireUser();
  const now = new Date();

  const [apps, interviews] = await Promise.all([
    db.application.findMany({
      where: { userId: user.id },
      select: { id: true, company: true, role: true, status: true, appliedAt: true, updatedAt: true },
    }),
    db.activity.findMany({
      where: { type: "INTERVIEW", scheduledAt: { gte: now }, application: { userId: user.id } },
      orderBy: { scheduledAt: "asc" },
      take: 5,
      include: { application: { select: { id: true, company: true, role: true } } },
    }),
  ]);

  const stats = computeStats(apps, now);
  const followUps = apps.filter((a) => needsFollowUp(a, now));
  const maxWeek = Math.max(1, ...stats.weekly.map((w) => w.count));

  if (apps.length === 0) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">
        <h1 className="text-xl font-semibold">Halo, {user.name}</h1>
        <p className="mt-2 text-stone-600">Belum ada lamaran. Tambahkan lowongan pertamamu.</p>
        <Link href="/applications/new" className="btn-primary mt-6">+ Tambah lamaran</Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">Halo, {user.name}</h1>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Total lamaran" value={stats.total} hint={`${stats.submitted} sudah dikirim`} />
        <Kpi label="Response rate" value={`${stats.responseRate}%`} hint="dapat balasan dari perusahaan" />
        <Kpi label="Interview rate" value={`${stats.interviewRate}%`} hint="lanjut ke tahap interview" />
        <Kpi label="Offer" value={stats.byStatus.OFFER} hint={`${stats.offerRate}% dari yang dikirim`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5">
          <h2 className="font-medium">Lamaran dikirim per minggu</h2>
          <div className="mt-6 flex gap-3">
            {stats.weekly.map((w) => (
              <div key={w.weekStart.toISOString()} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-36 w-full flex-col justify-end gap-1">
                  <span className="text-center text-xs tabular-nums text-stone-500">{w.count || ""}</span>
                  <div
                    className={`w-full rounded-t-md ${w.count ? "bg-stone-800" : "bg-stone-200"}`}
                    style={{ height: w.count ? `${(w.count / maxWeek) * 85}%` : 2 }}
                  />
                </div>
                <span className="text-[11px] text-stone-400">{dateFmt.format(w.weekStart)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-medium">Pipeline</h2>
          <ul className="mt-4 space-y-3">
            {STATUSES.map((s) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className={`size-2.5 shrink-0 rounded-full ${STATUS_META[s].dot}`} />
                <span className="w-20">{STATUS_META[s].label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full ${STATUS_META[s].dot}`}
                    style={{ width: `${(stats.byStatus[s] / stats.total) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right tabular-nums">{stats.byStatus[s]}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-medium">Interview mendatang</h2>
          {interviews.length === 0 ? (
            <p className="mt-3 text-sm text-stone-500">Belum ada jadwal interview.</p>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100">
              {interviews.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <Link href={`/applications/${i.application.id}`} className="hover:underline">
                    <span className="font-medium">{i.application.company}</span>
                    <span className="text-stone-500"> · {i.message}</span>
                  </Link>
                  <span className="shrink-0 text-stone-500">{dateTimeFmt.format(i.scheduledAt!)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="font-medium">Perlu follow-up</h2>
          <p className="text-xs text-stone-500">
            Status Applied tanpa kabar lebih dari {FOLLOW_UP_AFTER_DAYS} hari
          </p>
          {followUps.length === 0 ? (
            <p className="mt-3 text-sm text-stone-500">Semua lamaran masih segar.</p>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100">
              {followUps.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <Link href={`/applications/${a.id}`} className="hover:underline">
                    <span className="font-medium">{a.company}</span>
                    <span className="text-stone-500"> · {a.role}</span>
                  </Link>
                  <span className="shrink-0 text-stone-500">
                    {Math.floor((now.getTime() - a.updatedAt.getTime()) / 86_400_000)} hari
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: React.ReactNode; hint: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-stone-400">{hint}</p>
    </div>
  );
}
