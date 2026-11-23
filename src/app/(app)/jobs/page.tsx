import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { resumeProfiles } from "@/lib/resume-profile";
import { getI18n } from "@/i18n/server";
import { JobFinderExplorer } from "@/components/jobfinder-explorer";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.jobs };
}

export default async function JobsPage() {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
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
