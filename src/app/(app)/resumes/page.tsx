import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { PLAN_INFO, canAddResume } from "@/lib/plans";
import { firstReplyAt, funnel, resumeHighlight, resumeStats, type ResumeApp } from "@/lib/resumes";
import { getI18n } from "@/i18n/server";
import { DeleteResumeButton, ResumeUploadForm } from "@/components/resume-forms";
import { ResumeInsights } from "@/components/resume-insights";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.resumes };
}

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default async function ResumesPage() {
  const [user, { t, intl }] = await Promise.all([requireUser(), getI18n()]);
  const copy = t.resumes;
  const full = user.plan !== "FREE";
  const [resumes, rawApps] = await Promise.all([
    db.resume.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, fileName: true, size: true, createdAt: true, _count: { select: { applications: true } } },
    }),
    // Every application: the comparison row is all sent applications, with or without a CV.
    db.application.findMany({
      where: { userId: user.id },
      select: {
        status: true,
        resumeId: true,
        appliedAt: true,
        createdAt: true,
        // Reply times are only shown on Plus and Pro.
        ...(full && {
          activities: {
            where: { type: { in: ["STATUS_CHANGED", "INTERVIEW"] } },
            select: { type: true, message: true, createdAt: true },
          },
        }),
      },
    }),
  ]);
  const apps: ResumeApp[] = rawApps.map((a) => {
    const sentAt = a.appliedAt ?? a.createdAt;
    return { status: a.status, resumeId: a.resumeId, sentAt, repliedAt: "activities" in a ? firstReplyAt(sentAt, a.activities) : null };
  });
  const stats = resumeStats(apps);
  const overall = funnel(apps);
  // Free accounts get the takeaway only: the per-CV numbers are never sent to them.
  // Best first: CVs with enough data by interview rate, then the ones still collecting data.
  const rows = full
    ? resumes
        .flatMap((r) => (stats.has(r.id) ? [{ id: r.id, name: r.name, stat: stats.get(r.id)! }] : []))
        .sort((a, b) => Number(b.stat.reliable) - Number(a.stat.reliable) || b.stat.interviewRate - a.stat.interviewRate || b.stat.sent - a.stat.sent)
    : [];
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

      {resumes.length > 0 && (
        <ResumeInsights
          rows={rows}
          names={Object.fromEntries(resumes.map((r) => [r.id, r.name]))}
          overall={overall}
          highlight={resumeHighlight(stats, overall)}
          full={full}
          copy={copy.compare}
        />
      )}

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
