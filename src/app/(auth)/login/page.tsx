import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { getI18n } from "@/i18n/server";
import { safeNextPath } from "@/lib/return-to";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.login };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [{ error, next }, { t }] = await Promise.all([searchParams, getI18n()]);
  return (
    <AuthForm
      mode="login"
      notice={typeof error === "string" ? t.auth.googleErrors[error] : undefined}
      next={safeNextPath(next) ?? undefined}
    />
  );
}
