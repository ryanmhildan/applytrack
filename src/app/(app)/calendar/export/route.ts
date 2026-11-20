// .ics download of the signed-in user's interviews: one with ?id=…, otherwise every
// upcoming one. Opens in Google Calendar, Outlook, Apple Calendar and the rest.
import { requireUser } from "@/lib/dal";
import { buildIcs } from "@/lib/calendar";
import { interviewsBetween, ownedInterview } from "@/lib/interviews";

export async function GET(request: Request) {
  const user = await requireUser();
  const id = new URL(request.url).searchParams.get("id");
  const now = new Date();

  const interviews = id ? [await ownedInterview(user.id, id)].filter((i) => i !== null) : await interviewsBetween(user.id, now);
  if (id && !interviews.length) return new Response("Not found", { status: 404 });

  const fileName = id ? `interview-${interviews[0].company.replace(/[^\w-]+/g, "-").toLowerCase() || "applytrack"}.ics` : "applytrack-interviews.ics";
  return new Response(buildIcs(interviews, now), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
