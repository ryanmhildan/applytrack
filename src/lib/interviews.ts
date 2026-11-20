// Loads a user's scheduled interviews for the calendar page and the .ics export.
import "server-only";
import { headers } from "next/headers";
import { db } from "./db";
import { appBaseUrl } from "./reminder-run";
import type { CalendarInterview } from "./calendar";
import type { Prisma } from "@/generated/prisma/client";

/** Origin the request came in on, "https://applytrack.example.com". */
export async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export type ScheduledInterview = CalendarInterview & { applicationId: string };

const SELECT = { id: true, message: true, scheduledAt: true, application: { select: { id: true, company: true, role: true } } } as const;

async function load(where: Prisma.ActivityWhereInput): Promise<ScheduledInterview[]> {
  const [rows, origin] = await Promise.all([
    db.activity.findMany({ where: { ...where, type: "INTERVIEW", scheduledAt: { not: null, ...(where.scheduledAt as object) } }, orderBy: { scheduledAt: "asc" }, select: SELECT }),
    requestOrigin(),
  ]);
  const base = appBaseUrl(origin);
  return rows.map((r) => ({
    id: r.id,
    applicationId: r.application.id,
    title: r.message,
    company: r.application.company,
    role: r.application.role,
    start: r.scheduledAt!,
    url: `${base}/applications/${r.application.id}`,
  }));
}

/** The user's interviews with `from <= start < until`, earliest first. */
export function interviewsBetween(userId: string, from: Date, until?: Date) {
  return load({ application: { userId }, scheduledAt: { gte: from, ...(until && { lt: until }) } });
}

/** One interview, only if it belongs to the user. */
export async function ownedInterview(userId: string, id: string) {
  const [interview] = await load({ id, application: { userId } });
  return interview ?? null;
}
