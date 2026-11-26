"use client";

import Link from "next/link";
import { useActionState, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { login, signup } from "@/actions/auth";
import { useI18n } from "@/i18n/client";

/** Fades up a few pixels into place; `i` staggers rows slightly. */
function Reveal({ i, children, className = "" }: { i: number; children: ReactNode; className?: string }) {
  return (
    <div className={`reveal ${className}`} style={{ "--i": i } as CSSProperties}>
      {children}
    </div>
  );
}

/** A 2px frame that lights up in the accent colour around the cursor. */
function Spotlight({ children }: { children: ReactNode }) {
  function onMove(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - rect.top}px`);
  }
  return (
    <div onPointerMove={onMove} className="spotlight relative rounded-[0.9rem] p-0.5">
      {children}
    </div>
  );
}

/** Thin accent line that fades in under a button on hover. */
function BottomGlow() {
  return (
    <>
      <span aria-hidden className="absolute inset-x-0 -bottom-px h-px bg-linear-to-r from-transparent via-accent-2 to-transparent opacity-0 transition duration-500 group-hover/btn:opacity-100" />
      <span aria-hidden className="absolute inset-x-10 -bottom-px mx-auto h-px w-1/2 bg-linear-to-r from-transparent via-accent to-transparent opacity-0 blur-sm transition duration-500 group-hover/btn:opacity-100" />
    </>
  );
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4.5" aria-hidden>
      {off ? (
        <path d="M10.7 5.1A10.7 10.7 0 0 1 12 5c7 0 10 7 10 7a13.2 13.2 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20" />
      ) : (
        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      )}
    </svg>
  );
}

export function AuthForm({ mode, notice, next }: { mode: "login" | "signup"; notice?: string; /** Same-site path to return to after signing in. */ next?: string }) {
  const [state, action, pending] = useActionState(mode === "login" ? login : signup, undefined);
  const [showPassword, setShowPassword] = useState(false);
  const isSignup = mode === "signup";
  const { t } = useI18n();
  // Stagger steps; the signup name field adds two rows before the email field.
  const o = isSignup ? 2 : 0;

  return (
    <form key={JSON.stringify(state?.values ?? null)} action={action} className="w-full max-w-sm space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div className="space-y-2 pb-2">
        <Reveal i={0} className="w-fit">
          <h1 className="text-3xl font-bold tracking-tight text-ink-strong">{isSignup ? t.auth.signupTitle : t.auth.loginTitle}</h1>
        </Reveal>
        <Reveal i={1} className="w-fit">
          <p className="text-sm text-ink-muted">{isSignup ? t.auth.signupSubtitle : t.auth.loginSubtitle}</p>
        </Reveal>
      </div>

      {notice && (
        <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
          {notice}
        </p>
      )}

      <Reveal i={2}>
        {/* A plain link, not <Link>: the route handler redirects off-site to Google. */}
        <a href={next ? `/auth/google?next=${encodeURIComponent(next)}` : "/auth/google"} className="btn-ghost group/btn relative w-full">
          <GoogleLogo />
          {isSignup ? t.auth.googleSignup : t.auth.googleLogin}
          <BottomGlow />
        </a>
      </Reveal>

      <Reveal i={3}>
        <div className="flex items-center gap-3 text-xs text-ink-muted" aria-hidden>
          <span className="flex-1 border-t border-dashed border-line-strong" />
          {t.auth.orEmail}
          <span className="flex-1 border-t border-dashed border-line-strong" />
        </div>
      </Reveal>

      {isSignup && (
        <div>
          <Reveal i={4} className="w-fit">
            <label htmlFor="name" className="label">{t.auth.name}</label>
          </Reveal>
          <Reveal i={5}>
            <Spotlight>
              <input id="name" name="name" className="input" autoComplete="name" defaultValue={state?.values?.name} required />
            </Spotlight>
          </Reveal>
          {state?.errors?.name && <p className="field-error">{state.errors.name[0]}</p>}
        </div>
      )}
      <div>
        <Reveal i={4 + o} className="w-fit">
          <label htmlFor="email" className="label">{t.auth.email}</label>
        </Reveal>
        <Reveal i={5 + o}>
          <Spotlight>
            <input id="email" name="email" type="email" className="input" autoComplete="email" placeholder="you@example.com" defaultValue={state?.values?.email} required />
          </Spotlight>
        </Reveal>
        {state?.errors?.email && <p className="field-error">{state.errors.email[0]}</p>}
      </div>
      <div>
        <Reveal i={6 + o} className="flex items-baseline justify-between gap-3">
          <label htmlFor="password" className="label">{t.auth.password}</label>
          {!isSignup && (
            <Link href="/forgot-password" className="text-xs font-medium text-accent-ink underline-offset-4 hover:underline">
              {t.auth.forgotLink}
            </Link>
          )}
        </Reveal>
        <Reveal i={7 + o}>
          <Spotlight>
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              className="input pr-11"
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
              aria-pressed={showPassword}
              className="absolute inset-y-0.5 right-0.5 flex w-11 items-center justify-center rounded-r-xl text-ink-muted transition hover:text-ink-strong"
            >
              <EyeIcon off={showPassword} />
            </button>
          </Spotlight>
        </Reveal>
        {state?.errors?.password?.map((e) => (
          <p key={e} className="field-error">{e}</p>
        ))}
      </div>

      {state?.message && (
        <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.message}
        </p>
      )}

      <Reveal i={8 + o} className="pt-2">
        <button type="submit" disabled={pending} className="btn-primary group/btn relative w-full py-3 shadow-glow">
          {pending ? t.auth.processing : isSignup ? t.auth.signupButton : t.auth.loginButton}
          {!pending && <span aria-hidden className="transition group-hover/btn:translate-x-0.5">→</span>}
          <BottomGlow />
        </button>
      </Reveal>

      <Reveal i={9 + o}>
        <p className="text-center text-sm text-ink-muted">
          {isSignup ? t.auth.haveAccount : t.auth.noAccount}
          <Link href={isSignup ? "/login" : "/signup"} className="font-medium text-accent-ink underline underline-offset-4 hover:no-underline">
            {isSignup ? t.auth.switchToLogin : t.auth.switchToSignup}
          </Link>
        </p>
      </Reveal>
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
