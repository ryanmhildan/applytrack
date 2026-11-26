import type { Metadata } from "next";
import Link from "next/link";
import { readSession } from "@/lib/session";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.emailVerified };
}

/** Where verification and email-change links land, after their route has checked the token. */
export default async function EmailVerifiedPage({ searchParams }: PageProps<"/email-verified">) {
  const [{ status }, { t }, session] = await Promise.all([searchParams, getI18n(), readSession()]);
  const changed = status === "changed";
  const ok = status === "ok" || changed;
  const copy = t.auth.verify;

  return (
    <div className="w-full max-w-sm space-y-4 text-center">
      <span
        aria-hidden
        className={`mx-auto flex size-12 items-center justify-center rounded-full ${ok ? "bg-status-offer-soft text-status-offer-ink" : "bg-danger-soft text-danger"}`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="size-6">
          {ok ? <path d="M20 6 9 17l-5-5" /> : <path d="M12 8v5M12 16h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />}
        </svg>
      </span>
      <h1 className="text-3xl font-bold tracking-tight text-ink-strong">{changed ? copy.changedTitle : ok ? copy.doneTitle : copy.invalidTitle}</h1>
      <p className="text-sm text-ink-muted">{changed ? copy.changedBody : ok ? copy.doneBody : status === "change-invalid" ? copy.changeInvalidBody : copy.invalidBody}</p>
      <Link href={session ? "/dashboard" : "/login"} className="btn-primary w-full py-3">
        {session ? copy.toDashboard : copy.toLogin}
      </Link>
    </div>
  );
}
