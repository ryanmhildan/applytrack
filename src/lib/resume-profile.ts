import "server-only";
import { db } from "@/lib/db";
import { analyzeCvText, parseCvProfile, type CVProfile } from "@/lib/jobfinder";
import { readPdfText } from "@/lib/pdf-text";

/** Reads a CV PDF and builds its profile with the local skill matcher. */
export async function profileFromPdf(bytes: Uint8Array): Promise<CVProfile> {
  return analyzeCvText(await readPdfText(bytes));
}

/**
 * Every CV of a user with its profile. Profiles are saved on the Resume row, so
 * pages read a small JSON column instead of every PDF; only CVs saved before
 * profiles existed are read once here and filled in.
 */
export async function resumeProfiles(userId: string): Promise<{ id: string; name: string; profile: CVProfile }[]> {
  const resumes = await db.resume.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, profile: true },
  });

  return Promise.all(
    resumes.map(async (r) => {
      const stored = parseCvProfile(r.profile);
      if (stored) return { id: r.id, name: r.name, profile: stored };

      const file = await db.resumeFile.findUnique({ where: { resumeId: r.id }, select: { data: true } });
      const profile = await profileFromPdf(file ? new Uint8Array(file.data) : new Uint8Array());
      // updateMany: the CV may have been deleted meanwhile, which is not an error here.
      await db.resume.updateMany({ where: { id: r.id, userId }, data: { profile } });
      return { id: r.id, name: r.name, profile };
    }),
  );
}
