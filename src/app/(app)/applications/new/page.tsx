import type { Metadata } from "next";
import Link from "next/link";
import { NewApplication } from "@/components/new-application";
import type { AnalyzedResumeItem } from "@/components/jobfinder-explorer";
import { getI18n } from "@/i18n/server";
import { foundAnything, jobFromBookmarklet } from "@/lib/job-import";
import { analyzeCvBytes } from "@/lib/jobfinder";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { safeNextPath } from "@/lib/return-to";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.newApplication };
}

export default async function NewApplicationPage({ searchParams }: PageProps<"/applications/new">) {
  const [{ t }, params, user] = await Promise.all([getI18n(), searchParams, requireUser()]);
  const full = user.plan !== "FREE";

  const [rawResumes, existingApps] = await Promise.all([
    db.resume.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        ...(full && { file: { select: { data: true } } }),
      },
    }),
    full
      ? db.application.findMany({
          where: { userId: user.id },
          select: { id: true, company: true, role: true, status: true },
        })
      : Promise.resolve([]),
  ]);

  const resumes = rawResumes.map(({ id, name }) => ({ id, name }));
  const analyzedResumes: AnalyzedResumeItem[] = full
    ? rawResumes.map((r) => ({
        id: r.id,
        name: r.name,
        profile: analyzeCvBytes(
          "file" in r && r.file ? new Uint8Array(r.file.data) : new Uint8Array(),
          r.name,
        ),
      }))
    : [];

  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);

  const rawFrom = safeNextPath(one("from"));
  const backTarget = (() => {
    const path = rawFrom?.split("?")[0] ?? "";
    if (path === "/dashboard") return { href: "/dashboard", label: t.application.backTo(t.nav.dashboard) };
    if (path === "/jobs") return { href: "/jobs", label: t.application.backTo(t.nav.jobs) };
    if (path === "/calendar") return { href: "/calendar", label: t.application.backTo(t.nav.calendar) };
    if (path === "/resumes") return { href: "/resumes", label: t.application.backTo(t.nav.resumes) };
    if (path === "/profile") return { href: "/profile", label: t.application.backTo(t.nav.profile) };
    if (path === "/settings") return { href: "/settings", label: t.application.backTo(t.nav.settings) };
    if (path === "/plans") return { href: "/plans", label: t.application.backTo(t.nav.plans) };
    if (path.startsWith("/applications/") && path !== "/applications/new") {
      return { href: path, label: t.application.backTo(t.application.details) };
    }
    return { href: "/board", label: t.application.back };
  })();

  // The bookmarklet sends what it read on the job page; a bare ?url= is imported on the server.
  const fromPage = one("url") && (one("title") || one("ld") || one("role") || one("company"))
    ? jobFromBookmarklet({
        url: one("url"),
        title: one("title"),
        ld: one("ld"),
        role: one("role"),
        company: one("company"),
        location: one("location"),
        salary: one("salary"),
      })
    : null;
  const prefilled = fromPage && foundAnything(fromPage) ? fromPage : undefined;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={backTarget.href} className="inline-flex items-center gap-1 text-sm text-ink-muted transition hover:text-ink-strong">
        <span aria-hidden>←</span> {backTarget.label}
      </Link>

      <div>
        <h1 className="page-title">{t.application.newTitle}</h1>
        <p className="page-subtitle">{t.application.newSubtitle}</p>
      </div>
      <NewApplication
        initialUrl={one("url") ?? ""}
        prefilled={prefilled}
        resumes={resumes}
        plan={user.plan}
        analyzedResumes={analyzedResumes}
        existingApps={existingApps}
      />
    </div>
  );
}
