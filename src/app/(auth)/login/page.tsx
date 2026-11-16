import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { authNotice } from "@/lib/auth-notices";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return <AuthForm mode="login" notice={authNotice(error)} />;
}
