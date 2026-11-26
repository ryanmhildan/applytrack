"use client";

import { useActionState } from "react";
import { resendVerification } from "@/actions/auth";
import { useI18n } from "@/i18n/client";

/** Shown in the app until the email is verified: reminders wait for it. */
export function VerifyEmailBanner({ email }: { email: string }) {
  const [state, action, pending] = useActionState(resendVerification, undefined);
  const { t } = useI18n();
  const copy = t.auth.verify;

  return (
    <div className="mx-auto mt-3 w-full max-w-7xl px-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0" aria-hidden>
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-10 6L2 7" />
        </svg>
        <p className="min-w-0 flex-1">
          {copy.banner(email)}
          {state?.message && (
            <span role="status" className="mt-0.5 block font-medium">
              {state.message}
            </span>
          )}
        </p>
        <form action={action}>
          <button
            type="submit"
            disabled={pending}
            className="rounded-full border border-amber-400/70 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-white disabled:opacity-60 dark:border-amber-300/40 dark:bg-amber-300/10 dark:text-amber-100 dark:hover:bg-amber-300/20"
          >
            {pending ? t.auth.processing : copy.resend}
          </button>
        </form>
      </div>
    </div>
  );
}
