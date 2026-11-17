import type { Metadata } from "next";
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
      <div>
        <h1 className="page-title">{t.meta.board}</h1>
        <p className="page-subtitle">
          <span className="md:hidden">{t.board.subtitleMobile}</span>
          <span className="hidden md:inline">{t.board.subtitle}</span>
        </p>
      </div>
      <Board initial={apps.map((a) => ({ ...a, updatedAt: a.updatedAt.toISOString() }))} />
    </div>
  );
}
