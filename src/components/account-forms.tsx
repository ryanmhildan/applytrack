"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  changePassword,
  changePlan,
  deleteAccount,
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

export function PhotoForm({ name, src, hasUpload }: { name: string; src: string | null; hasUpload: boolean }) {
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

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative self-start">
        <Avatar name={name} src={shown} className="size-20 text-2xl" />
        {pending && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-xs font-medium text-white">…</span>
        )}
      </div>
      <div className="space-y-2">
        <form ref={form} action={action}>
          <input
            ref={input}
            id="photo"
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif"
            className="sr-only"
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
          <div className="flex flex-wrap gap-2">
            <label htmlFor="photo" className={`btn-ghost cursor-pointer ${pending ? "pointer-events-none opacity-60" : ""}`}>
              {pending ? t.profile.uploading : src ? t.profile.change : t.profile.upload}
            </label>
            {hasUpload && (
              <button name="intent" value="remove" disabled={pending} className="btn-ghost text-danger">
                {t.profile.remove}
              </button>
            )}
          </div>
        </form>
        {error ? (
          <p role="alert" className="field-error">{error}</p>
        ) : state?.ok ? (
          <p role="status" className="text-sm text-success">{state.message}</p>
        ) : (
          <p className="text-xs text-ink-muted">{t.profile.photoHint}</p>
        )}
      </div>
    </div>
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
