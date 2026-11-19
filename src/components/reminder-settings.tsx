"use client";

import { useActionState, useState, useTransition } from "react";
import { sendReminderTest, updateReminders } from "@/actions/reminders";
import type { FormState } from "@/lib/validation";
import { useI18n } from "@/i18n/client";

/** Settings → Email reminders: the on/off switch, a test send, and WhatsApp as "coming soon". */
export function ReminderSettings({ email, enabled, logOnly }: { email: string; enabled: boolean; logOnly: boolean }) {
  const { t } = useI18n();
  const copy = t.reminders;
  const [state, action, saving] = useActionState(updateReminders, undefined);
  const [test, setTest] = useState<FormState>(undefined);
  const [testing, startTest] = useTransition();

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="emailReminders"
            defaultChecked={enabled}
            className="mt-0.5 size-4 shrink-0 accent-[var(--color-accent)]"
            aria-describedby="reminders-help"
          />
          <span>
            <span className="block text-sm font-medium text-ink-strong">{copy.emailLabel(email)}</span>
            <span id="reminders-help" className="block text-xs text-ink-muted">
              {copy.emailHelp}
            </span>
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={saving} className="btn-primary">
            {saving ? t.common.saving : t.common.save}
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={() => startTest(async () => setTest(await sendReminderTest()))}
            className="btn-ghost"
          >
            {testing ? copy.sendingTest : copy.sendTest}
          </button>
          {state?.ok && state.message && (
            <p role="status" className="text-sm text-success">
              {state.message}
            </p>
          )}
        </div>
        {test?.message && (
          <p role="status" className={`text-sm ${test.ok ? "text-success" : "text-error"}`}>
            {test.message}
          </p>
        )}
        {logOnly && <p className="text-xs text-ink-muted">{copy.devLogOnly}</p>}
      </form>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm">
        <span className="font-medium text-ink-secondary">{copy.whatsapp}</span>
        <span className="shrink-0 rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-ink-muted">{copy.whatsappSoon}</span>
      </div>
    </div>
  );
}
