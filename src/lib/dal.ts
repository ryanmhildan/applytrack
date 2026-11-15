// Data Access Layer: the only place that turns a session cookie into a user.
// Every page and server action that touches user data goes through here.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readSession } from "./session";

export const requireUser = cache(async () => {
  const session = await readSession();
  if (!session) redirect("/login");

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true },
  });
  if (!user) redirect("/login");
  return user;
});

/** Loads an application only if it belongs to the signed-in user. */
export async function getOwnedApplication(id: string) {
  const user = await requireUser();
  const app = await db.application.findFirst({
    where: { id, userId: user.id },
    include: { activities: { orderBy: { createdAt: "desc" } } },
  });
  return app;
}
