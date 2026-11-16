import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { Board } from "@/components/board";

export const metadata: Metadata = { title: "Board" };

export default async function BoardPage() {
  const user = await requireUser();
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
        <h1 className="page-title">Board</h1>
        <p className="page-subtitle">Geser kartu ke kolom lain saat ada kemajuan.</p>
      </div>
      <Board initial={apps.map((a) => ({ ...a, updatedAt: a.updatedAt.toISOString() }))} />
    </div>
  );
}
