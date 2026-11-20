"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { PLAN_INFO } from "@/lib/plans";
import { isDemoAccount } from "@/lib/demo";
import { STATUS_META, type Status } from "@/lib/domain";
import { IMPORT_MAX_BYTES, decideImport, duplicateKey, normalizeHeader, readImport, type ImportPlan } from "@/lib/application-csv";

export type ImportResult =
  | { ok: true; imported: number; duplicates: number; invalid: number; overLimit: number }
  | { ok: false; error: Extract<ImportPlan, { ok: false }>["error"] | "tooBig" | "failed" | "demo" };

/** An id shaped like Prisma's cuid() default, so imported rows look like any other. */
const newId = () => `c${randomBytes(16).toString("hex").slice(0, 24)}`;

/**
 * Creates applications from a CSV file's text. The browser shows a preview with
 * the same rules first; here everything is read and checked again, so nothing
 * the client sends is trusted.
 */
export async function importApplications(text: string, skipDuplicates: boolean): Promise<ImportResult> {
  const user = await requireUser();
  // The shared demo account: one visitor must not fill it with hundreds of rows for everyone else.
  if (isDemoAccount(user.email)) return { ok: false, error: "demo" };
  if (typeof text !== "string" || new TextEncoder().encode(text).length > IMPORT_MAX_BYTES) return { ok: false, error: "tooBig" };
  const plan = readImport(text);
  if (!plan.ok) return { ok: false, error: plan.error };

  const [existing, resumes, lastPositions] = await Promise.all([
    db.application.findMany({ where: { userId: user.id }, select: { company: true, role: true } }),
    db.resume.findMany({ where: { userId: user.id }, select: { id: true, name: true } }),
    db.application.groupBy({ by: ["status"], where: { userId: user.id }, _max: { position: true } }),
  ]);
  const max = PLAN_INFO[user.plan].maxApplications;
  const room = max === null ? null : Math.max(0, max - existing.length);
  const decision = decideImport(plan.rows, new Set(existing.map((a) => duplicateKey(a.company, a.role))), room, skipDuplicates !== false);

  // CVs are matched by name, ignoring case and spacing.
  const resumeByName = new Map(resumes.map((r) => [normalizeHeader(r.name), r.id]));
  const position: Partial<Record<Status, number>> = Object.fromEntries(lastPositions.map((p) => [p.status, p._max.position ?? -1]));
  const now = new Date();

  const apps = decision.create.map(({ data }) => {
    const status = data.status;
    position[status] = (position[status] ?? -1) + 1;
    return {
      id: newId(),
      userId: user.id,
      company: data.company,
      role: data.role,
      status,
      position: position[status],
      location: data.location ?? null,
      source: data.source ?? null,
      jobUrl: data.jobUrl ?? null,
      salaryMin: data.salaryMin ?? null,
      salaryMax: data.salaryMax ?? null,
      appliedAt: data.appliedAt ?? null,
      resumeId: (data.cv && resumeByName.get(normalizeHeader(data.cv))) || null,
      // "Last news" is when it was applied, so follow-up reminders reflect the spreadsheet's dates.
      updatedAt: data.appliedAt && data.appliedAt < now ? data.appliedAt : now,
    };
  });
  const activities = decision.create.flatMap(({ data }, i) => [
    // Only the status label is stored; the timeline words it in the reader's language.
    { applicationId: apps[i].id, type: "CREATED" as const, message: STATUS_META[data.status].label, createdAt: apps[i].updatedAt },
    ...(data.notes ? [{ applicationId: apps[i].id, type: "NOTE" as const, message: data.notes, createdAt: now }] : []),
  ]);

  try {
    await db.$transaction([db.application.createMany({ data: apps }), db.activity.createMany({ data: activities })]);
  } catch (error) {
    console.error("[import]", error);
    return { ok: false, error: "failed" };
  }

  revalidatePath("/dashboard");
  revalidatePath("/board");
  return { ok: true, imported: apps.length, duplicates: decision.duplicates, invalid: decision.invalid, overLimit: decision.overLimit };
}
