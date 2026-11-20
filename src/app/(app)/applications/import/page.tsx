import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { PLAN_INFO } from "@/lib/plans";
import { duplicateKey, normalizeHeader } from "@/lib/application-csv";
import { getI18n } from "@/i18n/server";
import { ImportWizard } from "@/components/import-wizard";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.csv.page.title };
}

export default async function ImportPage() {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const copy = t.csv.page;
  const [apps, resumes] = await Promise.all([
    db.application.findMany({ where: { userId: user.id }, select: { company: true, role: true } }),
    db.resume.findMany({ where: { userId: user.id }, select: { name: true } }),
  ]);
  const max = PLAN_INFO[user.plan].maxApplications;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/board" className="inline-flex items-center gap-1 text-sm text-ink-muted transition hover:text-ink-strong">
        <span aria-hidden>←</span> {copy.back}
      </Link>
      <div>
        <h1 className="page-title">{copy.title}</h1>
        <p className="page-subtitle">{copy.subtitle}</p>
      </div>
      <ImportWizard
        existingKeys={apps.map((a) => duplicateKey(a.company, a.role))}
        resumeKeys={resumes.map((r) => normalizeHeader(r.name))}
        room={max === null ? null : Math.max(0, max - apps.length)}
        plan={{ label: PLAN_INFO[user.plan].label, max }}
      />
    </div>
  );
}
