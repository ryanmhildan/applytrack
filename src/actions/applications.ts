"use server";

import { descriptionText } from "@/lib/job-import";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { STATUS_META, isStatus, moveCard, type Status } from "@/lib/domain";
import { PLAN_INFO, canAddApplication } from "@/lib/plans";
import { fieldErrors, formValues, type FormState } from "@/lib/validation";
import { getSchemas } from "@/i18n/server";
import { parseLocalDateTime, zoneOf } from "@/lib/time-zone";

function refresh(id?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/board");
  if (id) revalidatePath(`/applications/${id}`);
}

/** The CV id if it is one of this user's CVs, else null (a forged id is dropped, not trusted). */
async function ownResumeId(userId: string, resumeId: string | undefined) {
  if (!resumeId) return null;
  const resume = await db.resume.findFirst({ where: { id: resumeId, userId }, select: { id: true } });
  return resume?.id ?? null;
}

/** Throws unless the application exists and belongs to the current user. */
async function assertOwned(id: string) {
  const user = await requireUser();
  const app = await db.application.findFirst({
    where: { id, userId: user.id },
    select: { id: true, status: true, appliedAt: true },
  });
  if (!app) throw new Error("Application not found");
  return app;
}

export async function createApplication(_: FormState, formData: FormData): Promise<FormState> {
  const [user, { t, ApplicationSchema }] = await Promise.all([requireUser(), getSchemas()]);
  const parsed = ApplicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  const count = await db.application.count({ where: { userId: user.id } });
  if (!canAddApplication(user.plan, count)) {
    return {
      message: t.application.limitReached(PLAN_INFO[user.plan].label, PLAN_INFO[user.plan].maxApplications ?? 0),
      values: formValues(formData),
    };
  }

  const data = parsed.data;
  const appliedAt = data.appliedAt ?? (data.status !== "WISHLIST" ? new Date() : undefined);
  const last = await db.application.findFirst({
    where: { userId: user.id, status: data.status },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  const app = await db.application.create({
    data: {
      ...data,
      resumeId: await ownResumeId(user.id, data.resumeId),
      appliedAt,
      // Read by the import, outside the schema: editing the application later never touches it.
      jobDescription: descriptionText(formData.get("jobDescription"), { html: false }) ?? null,
      userId: user.id,
      position: (last?.position ?? -1) + 1,
      activities: {
        // Only the status label is stored; the timeline words it in the reader's language.
        create: { type: "CREATED", message: STATUS_META[data.status].label },
      },
    },
    select: { id: true },
  });

  refresh();
  redirect(`/applications/${app.id}`);
}

export async function updateApplication(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const [current, user, { t, ApplicationSchema }] = await Promise.all([assertOwned(id), requireUser(), getSchemas()]);
  const parsed = ApplicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  const data = parsed.data;
  const statusChanged = data.status !== current.status;
  if (statusChanged) {
    // Reuse the board logic so the card lands at the bottom of its new column.
    await moveApplication(id, data.status, Number.MAX_SAFE_INTEGER);
  }
  await db.application.update({
    where: { id },
    data: {
      ...data,
      // Optional fields cleared in the form must be cleared in the DB too.
      location: data.location ?? null,
      source: data.source ?? null,
      jobUrl: data.jobUrl ?? null,
      salaryMin: data.salaryMin ?? null,
      salaryMax: data.salaryMax ?? null,
      resumeId: await ownResumeId(user.id, data.resumeId),
      appliedAt:
        data.appliedAt ?? current.appliedAt ?? (data.status !== "WISHLIST" ? new Date() : null),
    },
  });

  refresh(id);
  return { ok: true, message: t.application.changesSaved };
}

function statusActivity(from: Status, to: Status) {
  return {
    type: "STATUS_CHANGED" as const,
    message: `${STATUS_META[from].label} → ${STATUS_META[to].label}`,
  };
}

/** Drag-and-drop on the board: move a card to another column/position. */
export async function moveApplication(id: string, toStatus: string, toIndex: number) {
  if (!isStatus(toStatus) || !Number.isInteger(toIndex)) throw new Error("Invalid move");
  const user = await requireUser();
  const current = await assertOwned(id);

  await db.$transaction(async (tx) => {
    const cards = await tx.application.findMany({
      where: { userId: user.id, status: { in: [current.status, toStatus] } },
      select: { id: true, status: true, position: true },
    });
    const changes = moveCard(cards, id, toStatus, toIndex);
    for (const c of changes) {
      await tx.application.update({
        where: { id: c.id },
        data: { status: c.status, position: c.position },
      });
    }
    if (current.status !== toStatus) {
      await tx.application.update({
        where: { id },
        data: {
          appliedAt: current.appliedAt ?? (toStatus !== "WISHLIST" ? new Date() : null),
          activities: { create: statusActivity(current.status, toStatus) },
        },
      });
    }
  });

  refresh(id);
}

export async function deleteApplication(id: string) {
  await assertOwned(id);
  await db.application.delete({ where: { id } });
  refresh();
  redirect("/board");
}

export async function addNote(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const [, { NoteSchema }] = await Promise.all([assertOwned(id), getSchemas()]);
  const parsed = NoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  await db.activity.create({
    data: { applicationId: id, type: "NOTE", message: parsed.data.message },
  });
  await db.application.update({ where: { id }, data: { updatedAt: new Date() } });
  refresh(id);
  return { ok: true };
}

export async function scheduleInterview(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const [app, user, { InterviewSchema }] = await Promise.all([assertOwned(id), requireUser(), getSchemas()]);
  // The server runs in UTC: read the typed time as the user's wall clock.
  const typed = formData.get("scheduledAt");
  const parsed = InterviewSchema.safeParse({ ...Object.fromEntries(formData), scheduledAt: parseLocalDateTime(typed, zoneOf(user.timeZone)) ?? typed });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: formValues(formData) };

  await db.activity.create({
    data: {
      applicationId: id,
      type: "INTERVIEW",
      message: parsed.data.message,
      scheduledAt: parsed.data.scheduledAt,
    },
  });
  // Scheduling an interview implies the application reached that stage.
  if (app.status === "WISHLIST" || app.status === "APPLIED") {
    await moveApplication(id, "INTERVIEW", Number.MAX_SAFE_INTEGER);
  }
  refresh(id);
  return { ok: true };
}
