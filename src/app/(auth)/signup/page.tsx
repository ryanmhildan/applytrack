import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.signup };
}

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const [{ error }, { t }] = await Promise.all([searchParams, getI18n()]);
  return <AuthForm mode="signup" notice={typeof error === "string" ? t.auth.googleErrors[error] : undefined} />;
}
