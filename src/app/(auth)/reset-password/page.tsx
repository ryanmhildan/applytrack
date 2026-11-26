import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/password-reset-forms";
import { peekAuthToken } from "@/lib/auth-token-store";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.resetPassword };
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const [{ token }, { t }] = await Promise.all([searchParams, getI18n()]);
  // Only looks the link up: it is used up when the new password is saved.
  const found = await peekAuthToken(token, "RESET_PASSWORD");

  if (!found || typeof token !== "string") {
    return (
      <div className="w-full max-w-sm space-y-4 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-ink-strong">{t.auth.reset.invalidTitle}</h1>
        <p className="text-sm text-ink-muted">{t.auth.reset.invalid}</p>
        <Link href="/forgot-password" className="btn-primary w-full py-3">{t.auth.reset.requestNew}</Link>
      </div>
    );
  }
  return <ResetPasswordForm token={token} email={found.user.email} />;
}
