// A small example CSV with every column the import understands, in the user's language.
import { getI18n } from "@/i18n/server";
import { toCsv } from "@/lib/csv";

export async function GET() {
  const { t } = await getI18n();
  const c = t.csv.columns;
  const csv = toCsv([[c.company, c.role, c.status, c.location, c.source, c.jobUrl, c.salaryMin, c.salaryMax, c.appliedAt, c.cv, c.notes], ...t.csv.template]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="applytrack-template.csv"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
