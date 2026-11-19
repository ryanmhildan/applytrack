import type { Metadata } from "next";
import Link from "next/link";
import { NewApplication } from "@/components/new-application";
import { getI18n } from "@/i18n/server";
import { foundAnything, jobFromBookmarklet } from "@/lib/job-import";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.newApplication };
}

export default async function NewApplicationPage({ searchParams }: PageProps<"/applications/new">) {
  const [{ t }, params, user] = await Promise.all([getI18n(), searchParams, requireUser()]);
  const resumes = await db.resume.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, name: true } });
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);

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
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/board" className="inline-flex items-center gap-1 text-sm text-ink-muted transition hover:text-ink-strong">
        <span aria-hidden>←</span> {t.application.back}
      </Link>

      <div>
        <h1 className="page-title">{t.application.newTitle}</h1>
        <p className="page-subtitle">{t.application.newSubtitle}</p>
      </div>
      <NewApplication initialUrl={one("url") ?? ""} prefilled={prefilled} resumes={resumes} />
    </div>
  );
}
