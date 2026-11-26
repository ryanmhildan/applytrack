"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { requestPasswordReset, resetPassword } from "@/actions/auth";
import { useI18n } from "@/i18n/client";

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="space-y-2 pb-2">
      <h1 className="text-3xl font-bold tracking-tight text-ink-strong">{title}</h1>
      <p className="text-sm text-ink-muted">{subtitle}</p>
    </div>
  );
}

function BackToLogin() {
  const { t } = useI18n();
  return (
    <p className="text-center text-sm text-ink-muted">
      <Link href="/login" className="font-medium text-accent-ink underline underline-offset-4 hover:no-underline">
        {t.auth.backToLogin}
      </Link>
    </p>
  );
}

/** "Forgot password": asks for the email and says the same thing whether or not it has an account. */
export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  const { t } = useI18n();
  const copy = t.auth.forgot;

  return (
    <div className="w-full max-w-sm space-y-4">
      <Heading title={copy.title} subtitle={copy.subtitle} />
      {state?.ok ? (
        <p role="status" className="rounded-xl bg-accent-soft px-3 py-3 text-sm text-accent-ink">
          {state.message}
        </p>
      ) : (
        <form action={action} className="space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="label">{t.auth.email}</label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              autoComplete="email"
              placeholder="you@example.com"
              defaultValue={state?.values?.email}
              aria-invalid={Boolean(state?.errors?.email) || undefined}
              aria-describedby={state?.errors?.email ? "email-error" : undefined}
              required
            />
            {state?.errors?.email && <p id="email-error" className="field-error">{state.errors.email[0]}</p>}
          </div>
          {state?.message && (
            <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
              {state.message}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn-primary w-full py-3">
            {pending ? t.auth.processing : copy.button}
          </button>
        </form>
      )}
      <BackToLogin />
    </div>
  );
}

/** New password from a reset link; on success the action signs in and goes to the dashboard. */
export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState(resetPassword, undefined);
  const [show, setShow] = useState(false);
  const { t } = useI18n();
  const copy = t.auth.reset;

  return (
    <div className="w-full max-w-sm space-y-4">
      <Heading title={copy.title} subtitle={copy.subtitle(email)} />
      <form action={action} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        {/* Lets password managers save the new password under the right account. */}
        <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
        <div>
          <label htmlFor="newPassword" className="label">{copy.newPassword}</label>
          <input
            id="newPassword"
            name="newPassword"
            type={show ? "text" : "password"}
            className="input"
            autoComplete="new-password"
            aria-describedby="newPassword-help"
            aria-invalid={Boolean(state?.errors?.newPassword) || undefined}
            required
          />
          <p id="newPassword-help" className="mt-1 text-xs text-ink-muted">{copy.hint}</p>
          {state?.errors?.newPassword?.map((e) => (
            <p key={e} className="field-error">{e}</p>
          ))}
        </div>
        <div>
          <label htmlFor="confirmPassword" className="label">{copy.confirmPassword}</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={show ? "text" : "password"}
            className="input"
            autoComplete="new-password"
            aria-invalid={Boolean(state?.errors?.confirmPassword) || undefined}
            required
          />
          {state?.errors?.confirmPassword && <p className="field-error">{state.errors.confirmPassword[0]}</p>}
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-secondary">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-4 accent-accent" />
          {t.auth.showPassword}
        </label>
        {state?.message && (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
            {state.message}{" "}
            <Link href="/forgot-password" className="font-medium underline underline-offset-4">{copy.requestNew}</Link>
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary w-full py-3">
          {pending ? t.auth.processing : copy.button}
        </button>
      </form>
      <BackToLogin />
    </div>
  );
}
