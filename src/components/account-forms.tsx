"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  cancelEmailChange,
  changePassword,
  changePlan,
  deleteAccount,
  requestEmailChange,
  signOutEverywhere,
  updateAvatar,
  updatePreferences,
  updateProfile,
} from "@/actions/account";
import { FOLLOW_UP_DAYS_RANGE } from "@/lib/domain";
import { PLANS, PLAN_INFO, quotaUsage, rupiah, type PlanId } from "@/lib/plans";
import type { FormState } from "@/lib/validation";
import { useI18n } from "@/i18n/client";
import { Avatar, PlanBadge } from "./avatar";

function FieldError({ state, name }: { state: FormState; name: string }) {
  const message = state?.errors?.[name]?.[0];
  return message ? <p className="field-error">{message}</p> : null;
}

function Saved({ state }: { state: FormState }) {
  return state?.ok && state.message ? (
    <p role="status" className="text-sm text-success">{state.message}</p>
  ) : null;
}

/** Ring around the profile photo: none on Free, blue on Plus, gold on Pro. */
const PLAN_RING: Record<PlanId, string> = {
  FREE: "",
  PLUS: "bg-linear-to-tr from-sky-500 via-status-applied to-sky-300 p-[5px]",
  PRO: "bg-linear-to-tr from-amber-600 via-amber-300 to-yellow-200 p-[5px]",
};

/**
 * The profile card at the top of /profile: the photo itself is the "change photo"
 * button, with the account details (`children`) beside it.
 */
export function ProfileCard({
  name,
  src,
  hasUpload,
  plan,
  aside,
  children,
}: {
  name: string;
  src: string | null;
  hasUpload: boolean;
  plan: PlanId;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(updateAvatar, undefined);
  const { t } = useI18n();
  const [preview, setPreview] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const error = state?.errors?.photo?.[0];

  // Clear the file input once the server answers, so picking the same file again still uploads.
  useEffect(() => {
    if (state && input.current) input.current.value = "";
  }, [state]);

  const shown = pending && preview ? preview : src;
  const label = pending ? t.profile.uploading : src ? t.profile.change : t.profile.upload;

  return (
    <section className="card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
      <form ref={form} action={action} className="self-start sm:self-center">
        <input
          ref={input}
          id="photo"
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif"
          className="peer sr-only"
          disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            // The local preview shows only while uploading; free the previous one.
            setPreview((old) => {
              if (old) URL.revokeObjectURL(old);
              return URL.createObjectURL(file);
            });
            form.current?.requestSubmit();
          }}
        />
        <label
          htmlFor="photo"
          title={label}
          className={`group relative block cursor-pointer rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent ${PLAN_RING[plan]} ${pending ? "pointer-events-none" : ""}`}
        >
          <span className="sr-only">{label}</span>
          <Avatar name={name} src={shown} className={`size-20 text-2xl ${plan === "FREE" ? "" : "ring-2 ring-surface"}`} />
          {/* Darkens on hover, and while uploading. */}
          <span
            aria-hidden
            className={`absolute ${plan === "FREE" ? "inset-0" : "inset-[5px]"} grid place-items-center rounded-full bg-black/45 text-white transition-opacity ${pending ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
          >
            {pending ? <span className="text-xs font-medium">…</span> : <CameraIcon className="size-6" />}
          </span>
          {/* Always visible, so touch screens show the photo can be changed. */}
          <span aria-hidden className="absolute -bottom-0.5 -right-0.5 grid size-7 place-items-center rounded-full border-2 border-surface bg-accent text-on-ink shadow-soft">
            <CameraIcon className="size-3.5" />
          </span>
        </label>
      </form>

      <div className="min-w-0 flex-1">
        {children}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {error ? (
            <p role="alert" className="field-error mt-0">{error}</p>
          ) : state?.ok ? (
            <p role="status" className="text-success">{state.message}</p>
          ) : (
            <p className="text-ink-muted">{t.profile.photoTap}</p>
          )}
          {hasUpload && (
            <button type="submit" form="photo-remove" disabled={pending} className="font-medium text-danger hover:underline disabled:opacity-60">
              {t.profile.remove}
            </button>
          )}
        </div>
        {hasUpload && (
          <form id="photo-remove" action={action} className="hidden">
            <input type="hidden" name="intent" value="remove" />
          </form>
        )}
      </div>
      {aside}
    </section>
  );
}

function CameraIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M14.5 4h-5L7.5 6.5H5A2 2 0 0 0 3 8.5v9A2 2 0 0 0 5 19.5h14a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-2.5zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7" />
    </svg>
  );
}

export function PlanPicker({ current, used, canSwitch }: { current: PlanId; used: number; canSwitch: boolean }) {
  const [state, action, pending] = useActionState(changePlan, undefined);
  const { t } = useI18n();
  const max = PLAN_INFO[current].maxApplications;
  const usage = quotaUsage(current, used);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="text-ink-secondary">{t.plans.usage}</span>
          <span className="font-medium tabular-nums text-ink-strong">{max === null ? t.plans.unlimited(used) : `${used} / ${max}`}</span>
        </div>
        {max !== null && (
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={used} aria-label={t.plans.usage}>
            <div className={`h-full rounded-full ${usage >= 0.9 ? "bg-status-rejected" : "bg-accent"}`} style={{ width: `${Math.max(usage * 100, 2)}%` }} />
          </div>
        )}
      </div>

      <form action={action} className="grid gap-3 md:grid-cols-3">
        {PLANS.map((id) => {
          const info = PLAN_INFO[id];
          const copy = t.plans.info[id];
          const higher = PLANS.indexOf(id) > PLANS.indexOf(current);
          const active = id === current;
          return (
            <div
              key={id}
              className={`flex flex-col rounded-2xl border p-4 transition ${active ? "border-accent bg-accent-soft/50 ring-2 ring-accent/20" : "border-line bg-surface"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <PlanBadge plan={id} />
                {active && <span className="text-xs font-medium text-accent-ink">{t.plans.current}</span>}
              </div>
              <p className="mt-3 text-xl font-semibold text-ink-strong">
                {info.price === 0 ? t.plans.free : rupiah.format(info.price)}
                {info.price > 0 && <span className="text-sm font-normal text-ink-muted">{t.plans.perMonth}</span>}
              </p>
              <p className="mt-1 text-xs text-ink-muted">{copy.tagline}</p>
              <ul className="mt-3 flex-1 space-y-1.5 text-sm text-ink-secondary">
                {copy.perks.map((perk) => (
                  <li key={perk} className="flex gap-2">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden>
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    {perk}
                  </li>
                ))}
              </ul>
              {!active && (
                <button
                  name="plan"
                  value={id}
                  disabled={pending || !canSwitch}
                  className={`mt-4 w-full ${higher ? "btn-primary" : "btn-ghost"}`}
                >
                  {!canSwitch ? t.plans.comingSoon : higher ? t.plans.upgradeTo(info.label) : t.plans.switchTo(info.label)}
                </button>
              )}
            </div>
          );
        })}
      </form>

      {state?.message && (
        <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-success" : "text-error"}`}>{state.message}</p>
      )}
      {canSwitch && (
        <p className="text-xs text-ink-muted">
          {t.plans.devNote}
        </p>
      )}
    </div>
  );
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  const { t } = useI18n();
  const value = state?.ok ? undefined : state?.values?.name;

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="name" className="label">{t.profile.name}</label>
        <input key={value ?? name} id="name" name="name" className="input" autoComplete="name" defaultValue={value ?? name} required />
        <FieldError state={state} name="name" />
      </div>
      <div>
        <label htmlFor="email" className="label">{t.profile.email}</label>
        <input id="email" className="input cursor-not-allowed bg-surface-muted text-ink-secondary" value={email} readOnly aria-describedby="email-hint" />
        <p id="email-hint" className="mt-1 text-xs text-ink-muted">{t.profile.emailHint}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn-primary">{pending ? t.common.saving : t.profile.saveProfile}</button>
        <Saved state={state} />
      </div>
    </form>
  );
}

export function PreferencesForm({ followUpDays }: { followUpDays: number }) {
  const [state, action, pending] = useActionState(updatePreferences, undefined);
  const { t } = useI18n();
  const value = state?.ok ? undefined : state?.values?.followUpDays;

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="followUpDays" className="label">{t.settings.followUpLabel}</label>
        <div className="flex items-center gap-2">
          <input
            key={value ?? followUpDays}
            id="followUpDays"
            name="followUpDays"
            type="number"
            inputMode="numeric"
            min={FOLLOW_UP_DAYS_RANGE.min}
            max={FOLLOW_UP_DAYS_RANGE.max}
            defaultValue={value ?? followUpDays}
            className="input w-24"
            aria-describedby="followUpDays-hint"
          />
          <span className="text-sm text-ink-secondary">{t.settings.followUpUnit}</span>
        </div>
        <FieldError state={state} name="followUpDays" />
        <p id="followUpDays-hint" className="mt-1 text-xs text-ink-muted">
          {t.settings.followUpHelp}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn-primary">{pending ? t.common.saving : t.common.save}</button>
        <Saved state={state} />
      </div>
    </form>
  );
}

/** Settings → Email: asks for the new address, then waits for its confirmation link. */
export function EmailChangeForm({ email, pendingEmail, hasPassword }: { email: string; pendingEmail: string | null; hasPassword: boolean }) {
  const [state, action, pending] = useActionState(requestEmailChange, undefined);
  const [cancelState, cancelAction, cancelling] = useActionState(cancelEmailChange, undefined);
  const { t } = useI18n();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  // After a send or a cancel, the newer of the two messages is the one to show.
  const notice = pendingEmail ? (state?.ok ? state.message : null) : cancelState?.ok ? cancelState.message : null;

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-secondary">
        {t.settings.currentEmail}: <span className="font-medium text-ink-strong">{email}</span>
      </p>
      {pendingEmail && (
        <form action={cancelAction} className="flex flex-col gap-3 rounded-xl border border-line bg-surface-muted px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p role="status" className="text-sm text-ink-secondary">{t.settings.emailPending(pendingEmail)}</p>
          <button disabled={cancelling} className="btn-ghost shrink-0 px-3 py-1.5 text-sm">{t.settings.cancelEmailChange}</button>
        </form>
      )}
      <form ref={ref} action={action} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="newEmail" className="label">{t.settings.newEmail}</label>
            <input
              key={state?.values?.newEmail ?? ""}
              id="newEmail"
              name="newEmail"
              type="email"
              className="input"
              autoComplete="email"
              placeholder="you@example.com"
              defaultValue={state?.values?.newEmail}
              required
            />
            <FieldError state={state} name="newEmail" />
          </div>
          {hasPassword && (
            <div>
              <label htmlFor="emailCurrentPassword" className="label">{t.settings.currentPassword}</label>
              <input id="emailCurrentPassword" name="currentPassword" type="password" className="input" autoComplete="current-password" aria-describedby="emailPasswordHint" required />
              <p id="emailPasswordHint" className="mt-1 text-xs text-ink-muted">{t.settings.emailPasswordHint}</p>
              <FieldError state={state} name="currentPassword" />
            </div>
          )}
        </div>
        {state?.message && !state.ok && (
          <p role="alert" className="text-sm text-danger">{state.message}</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={pending} className="btn-primary">{pending ? t.common.saving : t.settings.sendEmailLink}</button>
          {notice && <p role="status" className="text-sm text-success">{notice}</p>}
        </div>
      </form>
    </div>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState(changePassword, undefined);
  const { t } = useI18n();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      {hasPassword && (
        <div>
          <label htmlFor="currentPassword" className="label">{t.settings.currentPassword}</label>
          <input id="currentPassword" name="currentPassword" type="password" className="input" autoComplete="current-password" required />
          <FieldError state={state} name="currentPassword" />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="newPassword" className="label">{t.settings.newPassword}</label>
          <input id="newPassword" name="newPassword" type="password" className="input" autoComplete="new-password" required />
          {state?.errors?.newPassword?.map((e) => <p key={e} className="field-error">{e}</p>)}
        </div>
        <div>
          <label htmlFor="confirmPassword" className="label">{t.settings.confirmPassword}</label>
          <input id="confirmPassword" name="confirmPassword" type="password" className="input" autoComplete="new-password" required />
          <FieldError state={state} name="confirmPassword" />
        </div>
      </div>
      <p className="text-xs text-ink-muted">{t.settings.passwordRules}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn-primary">
          {pending ? t.common.saving : hasPassword ? t.settings.changePassword : t.settings.createPassword}
        </button>
        <Saved state={state} />
      </div>
    </form>
  );
}

export function SignOutEverywhereForm() {
  const { t } = useI18n();
  return (
    <form
      action={signOutEverywhere}
      onSubmit={(e) => {
        if (!confirm(t.settings.confirmSignOutEverywhere)) e.preventDefault();
      }}
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-ink-secondary">{t.settings.signOutEverywhereBody}</p>
      <SubmitButton idle={t.settings.signOutEverywhere} busy={t.settings.signingOut} />
    </form>
  );
}

function SubmitButton({ idle, busy }: { idle: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="btn-ghost shrink-0">
      {pending ? busy : idle}
    </button>
  );
}

export function DeleteAccountForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(deleteAccount, undefined);
  const { t } = useI18n();

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(t.settings.confirmDelete)) e.preventDefault();
      }}
      className="space-y-3"
    >
      <div>
        <label htmlFor="confirmEmail" className="label">
          {t.settings.typeEmail} <span className="font-semibold text-ink-strong">{email}</span> {t.settings.toConfirm}
        </label>
        <input id="confirmEmail" name="confirmEmail" className="input" autoComplete="off" spellCheck={false} required />
        <FieldError state={state} name="confirmEmail" />
      </div>
      <button disabled={pending} className="btn-danger">{pending ? t.settings.deleting : t.settings.deleteAccount}</button>
    </form>
  );
}
