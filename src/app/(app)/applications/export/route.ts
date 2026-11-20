// CSV download of every application the signed-in user keeps, for Excel or
// Google Sheets. It imports back unchanged (see /applications/import).
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { getI18n } from "@/i18n/server";
import { applicationsCsv } from "@/lib/application-csv";
import { dayKey, zoneOf } from "@/lib/time-zone";

export async function GET() {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const timeZone = zoneOf(user.timeZone);
  const apps = await db.application.findMany({
    where: { userId: user.id },
    orderBy: [{ status: "asc" }, { position: "asc" }],
    select: {
      company: true,
      role: true,
      status: true,
      location: true,
      source: true,
      jobUrl: true,
      salaryMin: true,
      salaryMax: true,
      appliedAt: true,
      createdAt: true,
      updatedAt: true,
      resume: { select: { name: true } },
      activities: { where: { type: "NOTE" }, orderBy: { createdAt: "asc" }, select: { message: true } },
    },
  });

  const csv = applicationsCsv(
    apps.map((a) => ({
      ...a,
      appliedOn: a.appliedAt && dayKey(a.appliedAt, timeZone),
      cv: a.resume?.name ?? null,
      notes: a.activities.map((n) => n.message),
      addedOn: dayKey(a.createdAt, timeZone),
      updatedOn: dayKey(a.updatedAt, timeZone),
    })),
    t.csv.columns,
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="applytrack-${dayKey(new Date(), timeZone)}.csv"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
