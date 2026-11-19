import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { PLAN_INFO, canAddResume } from "@/lib/plans";
import { resumeStats, type ResumeStat } from "@/lib/resumes";
import { getI18n } from "@/i18n/server";
import { DeleteResumeButton, ResumeUploadForm } from "@/components/resume-forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.resumes };
}

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default async function ResumesPage() {
  const [user, { t, intl }] = await Promise.all([requireUser(), getI18n()]);
  const copy = t.resumes;
  const [resumes, apps] = await Promise.all([
    db.resume.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, fileName: true, size: true, createdAt: true, _count: { select: { applications: true } } },
    }),
    db.application.findMany({ where: { userId: user.id, resumeId: { not: null } }, select: { status: true, resumeId: true } }),
  ]);
  const full = user.plan !== "FREE";
  // Free accounts get no per-CV numbers at all, not just hidden ones.
  const stats = full ? resumeStats(apps) : new Map<string, ResumeStat>();
  const date = new Intl.DateTimeFormat(intl, { dateStyle: "medium" });
  const max = PLAN_INFO[user.plan].maxResumes;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{t.meta.resumes}</h1>
          <p className="page-subtitle">{copy.subtitle}</p>
        </div>
        <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-ink-secondary">{copy.usage(resumes.length, max)}</span>
      </div>

      <section className="card p-5 sm:p-6">
        <h2 className="section-title mb-4">{copy.upload}</h2>
        <ResumeUploadForm
          limitMessage={canAddResume(user.plan, resumes.length) ? null : copy.limitReached(PLAN_INFO[user.plan].label, max ?? 0)}
        />
      </section>

      {resumes.length === 0 ? (
        <p className="card p-6 text-sm text-ink-muted">{copy.empty}</p>
      ) : (
        <ul className="space-y-3">
          {resumes.map((r) => {
            const s = stats.get(r.id);
            return (
              <li key={r.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-xs font-bold text-error">
                  PDF
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink-strong">{r.name}</p>
                  <p className="truncate text-xs text-ink-muted">
                    {r.fileName} · {formatSize(r.size)} · {copy.uploadedOn(date.format(r.createdAt))}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">{copy.usedIn(r._count.applications)}</p>
                </div>
                <div className="sm:w-52">
                  {!full ? (
                    <p className="text-xs text-ink-muted">
                      {copy.lockedStats}{" "}
                      <Link href="/settings" className="font-medium text-accent-ink hover:underline">
                        {copy.upgrade}
                      </Link>
                    </p>
                  ) : s ? (
                    <div className="space-y-1">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-medium text-ink-strong">{copy.response(s.responseRate)}</span>
                        <span className="text-ink-muted">{copy.sent(s.sent)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                        <div className="h-full rounded-full bg-linear-to-r from-accent to-accent-2" style={{ width: `${s.responseRate}%` }} />
                      </div>
                      <p className="text-xs text-ink-muted">{copy.interview(s.interviewRate)}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-ink-muted">{copy.notSent}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  {/* A file download, not a page: a plain link, not next/link. */}
                  <a href={`/resumes/${r.id}/file`} className="btn-ghost px-3 py-1.5 text-sm">
                    {copy.download}
                  </a>
                  <DeleteResumeButton id={r.id} confirmText={copy.confirmDelete(r.name, r._count.applications)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
