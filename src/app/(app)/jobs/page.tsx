import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { analyzeCvBytes } from "@/lib/jobfinder";
import { getI18n } from "@/i18n/server";
import { JobFinderExplorer, type AnalyzedResumeItem } from "@/components/jobfinder-explorer";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.jobs };
}

export default async function JobsPage() {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const full = user.plan !== "FREE";

  const [rawResumes, existingApps] = full
    ? await Promise.all([
        db.resume.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, file: { select: { data: true } } },
        }),
        db.application.findMany({
          where: { userId: user.id },
          select: { id: true, company: true, role: true, status: true },
        }),
      ])
    : [[], []];

  const resumes: AnalyzedResumeItem[] = rawResumes.map((r) => ({
    id: r.id,
    name: r.name,
    profile: analyzeCvBytes(r.file ? new Uint8Array(r.file.data) : new Uint8Array(), r.name),
  }));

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
