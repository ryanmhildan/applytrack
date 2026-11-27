import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateApplication } from "@/actions/applications";
import { getOwnedApplication, requireUser } from "@/lib/dal";
import { STATUSES, STATUS_META, formatSalary } from "@/lib/domain";
import { ApplicationForm } from "@/components/application-form";
import { DeleteButton, InterviewForm, NoteForm } from "@/components/activity-forms";
import { getI18n } from "@/i18n/server";
import { db } from "@/lib/db";
import { zoneOf } from "@/lib/time-zone";
import { geminiConfigured } from "@/lib/gemini";
import { isLetterLanguage } from "@/lib/cover-letter";
import { PLAN_INFO, canAddResume, coverLettersLeft, quotaMonth, quotaResetsOn } from "@/lib/plans";
import { CoverLetterCard } from "@/components/cover-letter";
import { sourceFor } from "@/lib/job-import";
import { ApplicationTabs } from "@/components/application-tabs";

export async function generateMetadata({ params }: PageProps<"/applications/[id]">): Promise<Metadata> {
  const [app, { t }] = await Promise.all([params.then((p) => getOwnedApplication(p.id)), getI18n()]);
  return { title: app ? `${app.company} — ${app.role}` : t.meta.notFound };
}

const ACTIVITY_ICON = { CREATED: "＋", STATUS_CHANGED: "→", NOTE: "✎", INTERVIEW: "◷" } as const;

/** "Added to Wishlist" in the reader's language, also for entries stored by older versions in Indonesian. */
function createdStatusLabel(message: string) {
  return STATUSES.map((s) => STATUS_META[s].label).find((label) => message.includes(label)) ?? message;
}

export default async function ApplicationPage({ params, searchParams }: PageProps<"/applications/[id]">) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const [app, user, { t, intl }] = await Promise.all([getOwnedApplication(id), requireUser(), getI18n()]);
  if (!app) notFound();
  const [resumes, letter, usage] = await Promise.all([
    db.resume.findMany({ where: { userId: app.userId }, orderBy: { createdAt: "desc" }, select: { id: true, name: true } }),
    db.coverLetter.findUnique({ where: { applicationId: app.id }, select: { body: true, language: true, jobDescription: true, generatedAt: true } }),
    db.user.findUniqueOrThrow({ where: { id: user.id }, select: { coverLetterMonth: true, coverLettersUsed: true } }),
  ]);
  const month = quotaMonth();
  const left = coverLettersLeft(user.plan, { month: usage.coverLetterMonth, used: usage.coverLettersUsed });
  const letterQuota =
    left === null ? null : { left, limit: PLAN_INFO[user.plan].coverLettersPerMonth ?? 0, resetsOn: quotaResetsOn(month).toISOString() };
  const fmt = new Intl.DateTimeFormat(intl, { dateStyle: "medium", timeStyle: "short", timeZone: zoneOf(user.timeZone) });

  const salary = formatSalary(app.salaryMin, app.salaryMax);
  const meta = STATUS_META[app.status];

  const timeline = (
    <section className="card p-5 sm:p-6" aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="section-title mb-4">{t.application.timeline}</h2>
      <ol className="space-y-4">
        {app.activities.map((a) => (
          <li key={a.id} className="flex gap-3 text-sm">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs text-accent-ink" aria-hidden>
              {ACTIVITY_ICON[a.type]}
            </span>
            <div className="min-w-0">
              <p className="whitespace-pre-wrap break-words">
                {a.type === "INTERVIEW" ? (
                  <>
                    {t.application.interviewPrefix} <b>{a.message}</b>
                  </>
                ) : a.type === "CREATED" ? (
                  t.application.created(createdStatusLabel(a.message))
                ) : (
                  a.message
                )}
              </p>
              <p className="text-xs text-ink-muted">
                {a.type === "INTERVIEW" && a.scheduledAt ? t.application.scheduledFor(fmt.format(a.scheduledAt)) : fmt.format(a.createdAt)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/board" className="inline-flex items-center gap-1 text-sm text-ink-muted transition hover:text-ink-strong">
        <span aria-hidden>←</span> {t.application.back}
      </Link>

      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="page-title">{app.company}</h1>
          <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>{meta.label}</span>
        </div>
        <p className="text-ink-secondary">
          {app.role}
          {app.location && ` · ${app.location}`}
          {salary && ` · ${salary}`}
        </p>
        {(app.jobUrl || app.resume) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-sm">
            {app.jobUrl && (
              <a href={app.jobUrl} target="_blank" rel="noreferrer" className="text-link underline underline-offset-4 hover:no-underline">
                {t.application.viewPosting}
              </a>
            )}
            {app.resume && (
              // A file download, not a page: a plain link, not next/link.
              <a href={`/resumes/${app.resume.id}/file`} className="text-link underline underline-offset-4 hover:no-underline">
                {t.application.resumeSent(app.resume.name)} <span aria-hidden>↓</span>
              </a>
            )}
          </div>
        )}
      </header>

      <ApplicationTabs
        label={t.application.tabs.label}
        initial={typeof tab === "string" ? tab : "activity"}
        tabs={[
          {
            id: "activity",
            label: t.application.tabs.activity,
            panel: (
              <div className="grid items-start gap-6 md:grid-cols-2">
                <section className="card space-y-6 p-5 sm:p-6">
                  <InterviewForm id={app.id} />
                  <hr className="border-line/80" />
                  <NoteForm id={app.id} />
                </section>
                {timeline}
              </div>
            ),
          },
          {
            id: "details",
            label: t.application.tabs.details,
            panel: (
              <section className="card p-5 sm:p-6">
                <ApplicationForm
                  version={app.updatedAt.toISOString()}
                  action={updateApplication.bind(null, app.id)}
                  resumes={resumes}
                  submitLabel={t.application.saveChanges}
                  defaults={{
                    ...app,
                    appliedAt: app.appliedAt?.toISOString().slice(0, 10) ?? null, jobDescription: undefined,
                  }}
                />
                <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-ink-muted">{t.application.deleteHint}</p>
                  <DeleteButton id={app.id} />
                </div>
              </section>
            ),
          },
          {
            id: "letter",
            label: t.application.tabs.letter,
            panel: (
              <div>
                <CoverLetterCard
                  applicationId={app.id}
                  company={app.company}
                  quota={letterQuota}
                  aiEnabled={geminiConfigured()}
                  resumes={resumes}
                  resumeId={app.resumeId}
                  uploadLimit={canAddResume(user.plan, resumes.length) ? null : t.coverLetter.resumesFull}
                  jobDescription={app.jobDescription}
                  postingSource={app.jobUrl ? (sourceFor(app.jobUrl) ?? null) : null}
                  initial={
                    letter && {
                      body: letter.body,
                      language: isLetterLanguage(letter.language) ? letter.language : "id",
                      jobDescription: letter.jobDescription,
                      generatedAt: letter.generatedAt.toISOString(),
                    }
                  }
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
