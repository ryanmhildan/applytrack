import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { authNotice } from "@/lib/auth-notices";

export const metadata: Metadata = { title: "Daftar" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { error } = await searchParams;
  return <AuthForm mode="signup" notice={authNotice(error)} />;
}
