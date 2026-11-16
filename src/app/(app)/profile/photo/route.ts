// Serves the signed-in user's uploaded profile photo. Only ever the caller's
// own photo, so no user id appears in the URL. `?v=` changes on every upload,
// which lets the browser cache each version for a long time.
import { db } from "@/lib/db";
import { readSession } from "@/lib/session";

export async function GET() {
  const session = await readSession();
  if (!session) return new Response(null, { status: 401 });

  const avatar = await db.avatar.findUnique({ where: { userId: session.userId }, select: { data: true } });
  if (!avatar) return new Response(null, { status: 404 });

  return new Response(avatar.data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
