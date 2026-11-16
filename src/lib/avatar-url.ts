// Kept apart from avatar.ts so pages can build the URL without loading sharp.
/** URL of the signed-in user's photo: uploaded one first, then Google's, else none. */
export function avatarUrl(user: { avatar: { updatedAt: Date } | null; googlePicture: string | null }) {
  if (user.avatar) return `/profile/photo?v=${user.avatar.updatedAt.getTime()}`;
  return user.googlePicture ?? null;
}
