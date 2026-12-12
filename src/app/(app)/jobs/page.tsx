import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { JOBFINDER_READY } from "@/lib/features";
import { resumeProfiles } from "@/lib/resume-profile";
import { getI18n } from "@/i18n/server";
import type { Dictionary } from "@/i18n/dictionaries";
import { AtraMark } from "@/components/brand";
import { JobFinderExplorer } from "@/components/jobfinder-explorer";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.jobs };
}

export default async function JobsPage() {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  if (!JOBFINDER_READY) return <ComingSoon t={t} />;

  const full = user.plan !== "FREE";

  const [resumes, existingApps] = full
    ? await Promise.all([
        resumeProfiles(user.id),
        db.application.findMany({
          where: { userId: user.id },
          select: { id: true, company: true, role: true, status: true },
        }),
      ])
    : [[], []];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t.jobfinder.title}</h1>
        <p className="page-subtitle">{t.jobfinder.subtitle}</p>
      </div>
      <JobFinderExplorer plan={user.plan} resumes={resumes} existingApps={existingApps} mode="full" />
    </div>
  );
}

function ComingSoon({ t }: { t: Dictionary }) {
  const copy = t.jobfinder.soon;
  return (
    <section className="card mx-auto max-w-2xl px-6 py-12 text-center sm:px-10 sm:py-16">
      <AtraMark className="mx-auto size-16 text-accent" />
      <span className="mt-6 inline-flex rounded-full bg-star-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-deep">
        {copy.eyebrow}
      </span>
      <h1 className="page-title mt-4">{t.jobfinder.title}</h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-ink-secondary">{copy.body}</p>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-muted">{copy.meanwhile}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/applications/new?from=/jobs" className="btn-primary">{copy.addApplication}</Link>
        <Link href="/resumes" className="btn-ghost">{copy.analyzeCv}</Link>
      </div>
    </section>
  );
}
