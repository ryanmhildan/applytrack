import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { Board } from "@/components/board";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.board };
}

export default async function BoardPage() {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const apps = await db.application.findMany({
    where: { userId: user.id },
    orderBy: { position: "asc" },
    select: {
      id: true,
      company: true,
      role: true,
      location: true,
      source: true,
      jobUrl: true,
      status: true,
      position: true,
      updatedAt: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{t.meta.board}</h1>
          <p className="page-subtitle">
            <span className="md:hidden">{t.board.subtitleMobile}</span>
            <span className="hidden md:inline">{t.board.subtitle}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/applications/import" className="btn-ghost px-3 py-1.5 text-sm">
            <CsvIcon d="M12 16V4M7 9l5-5 5 5M5 20h14" /> {t.csv.import}
          </Link>
          {apps.length > 0 && (
            // A file download, not a page: a plain link.
            <a href="/applications/export" download className="btn-ghost px-3 py-1.5 text-sm" title={t.csv.exportHint}>
              <CsvIcon d="M12 4v11M7 10l5 5 5-5M5 20h14" /> {t.csv.export}
            </a>
          )}
        </div>
      </div>
      <Board initial={apps.map((a) => ({ ...a, updatedAt: a.updatedAt.toISOString() }))} />
    </div>
  );
}

function CsvIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
      <path d={d} />
    </svg>
  );
}
