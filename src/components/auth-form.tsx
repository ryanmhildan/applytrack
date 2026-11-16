"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup } from "@/actions/auth";
import { useI18n } from "@/i18n/client";

export function AuthForm({ mode, notice }: { mode: "login" | "signup"; notice?: string }) {
  const [state, action, pending] = useActionState(mode === "login" ? login : signup, undefined);
  const isSignup = mode === "signup";
  const { t } = useI18n();

  return (
    <form key={JSON.stringify(state?.values ?? null)} action={action} className="card w-full max-w-sm space-y-5 p-7">
      <div>
        <h1 className="text-xl font-semibold">{isSignup ? t.auth.signupTitle : t.auth.loginTitle}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {isSignup ? t.auth.signupSubtitle : t.auth.loginSubtitle}
        </p>
      </div>

      {notice && (
        <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
          {notice}
        </p>
      )}

      {/* A plain link, not <Link>: the route handler redirects off-site to Google. */}
      <a href="/auth/google" className="btn-ghost w-full">
        <GoogleLogo />
        {isSignup ? t.auth.googleSignup : t.auth.googleLogin}
      </a>

      <div className="flex items-center gap-3 text-xs text-ink-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        {t.auth.orEmail}
        <span className="h-px flex-1 bg-line" />
      </div>

      {isSignup && (
        <div>
          <label htmlFor="name" className="label">{t.auth.name}</label>
          <input id="name" name="name" className="input" autoComplete="name" defaultValue={state?.values?.name} required />
          {state?.errors?.name && <p className="field-error">{state.errors.name[0]}</p>}
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">{t.auth.email}</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={state?.values?.email} required />
        {state?.errors?.email && <p className="field-error">{state.errors.email[0]}</p>}
      </div>
      <div>
        <label htmlFor="password" className="label">{t.auth.password}</label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
        />
        {state?.errors?.password?.map((e) => (
          <p key={e} className="field-error">{e}</p>
        ))}
      </div>

      {state?.message && (
        <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.message}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? t.auth.processing : isSignup ? t.auth.signupButton : t.auth.loginButton}
      </button>

      <p className="text-center text-sm text-ink-muted">
        {isSignup ? t.auth.haveAccount : t.auth.noAccount}
        <Link href={isSignup ? "/login" : "/signup"} className="font-medium text-accent-ink underline underline-offset-4 hover:no-underline">
          {isSignup ? t.auth.switchToLogin : t.auth.switchToSignup}
        </Link>
      </p>
    </form>
  );
}

// Google's multicolor "G" mark, as required by Google's sign-in branding guidelines.
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-4.5 shrink-0" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
