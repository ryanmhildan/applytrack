// Profile photo processing. Every upload is decoded and re-encoded by sharp,
// so only a clean 256×256 WebP is ever stored or served (no SVG/HTML payloads,
// no EXIF/GPS metadata from phone photos).
import "server-only";
import sharp from "sharp";

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_SIZE = 256;
const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic", "image/heif"]);

export type AvatarError = "missing" | "tooBig" | "format" | "unreadable";
export type AvatarResult = { ok: true; data: Uint8Array<ArrayBuffer> } | { ok: false; error: AvatarError };

export async function processAvatar(file: File): Promise<AvatarResult> {
  if (file.size === 0) return { ok: false, error: "missing" };
  if (file.size > AVATAR_MAX_BYTES) return { ok: false, error: "tooBig" };
  if (file.type && !ACCEPTED.has(file.type)) return { ok: false, error: "format" };

  try {
    const output = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000, animated: false })
      .rotate() // honour the EXIF orientation of phone photos before it is stripped
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: "cover", position: "attention" })
      .webp({ quality: 82 })
      .toBuffer();
    return { ok: true, data: new Uint8Array(output) };
  } catch {
    return { ok: false, error: "unreadable" };
  }
}
