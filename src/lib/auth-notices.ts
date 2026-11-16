// Messages for the `?error=` codes the Google sign-in routes redirect with.
const GOOGLE_ERRORS: Record<string, string> = {
  google_cancelled: "Login dengan Google dibatalkan.",
  google_failed: "Login dengan Google gagal. Coba lagi.",
  google_unconfigured: "Login dengan Google belum diaktifkan di server ini.",
};

export function authNotice(error: string | string[] | undefined) {
  return typeof error === "string" ? GOOGLE_ERRORS[error] : undefined;
}
