// Download of a CV the signed-in user uploaded. Always sent as an attachment
// with its own content type, so the file is never rendered on this origin.
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { contentDisposition } from "@/lib/resumes";

export async function GET(_: Request, { params }: RouteContext<"/resumes/[id]/file">) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const resume = await db.resume.findFirst({
    where: { id, userId: user.id },
    select: { fileName: true, file: { select: { data: true } } },
  });
  if (!resume?.file) return new Response("Not found", { status: 404 });

  return new Response(Buffer.from(resume.file.data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": contentDisposition(resume.fileName),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
      "Cache-Control": "private, no-store",
    },
  });
}
