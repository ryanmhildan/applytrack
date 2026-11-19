"use client";

import { useState, useTransition } from "react";
import { unsubscribeReminders } from "@/actions/reminders";
import { useI18n } from "@/i18n/client";

export function UnsubscribeButton({ token }: { token: string }) {
  const { t } = useI18n();
  const copy = t.reminders.unsubscribe;
  const [state, setState] = useState<"idle" | "done" | "invalid">("idle");
  const [pending, startTransition] = useTransition();

  if (state !== "idle") {
    return (
      <p role="status" className={`mt-4 rounded-lg px-3 py-2 text-sm ${state === "done" ? "bg-accent-soft text-accent-ink" : "bg-danger-soft text-error"}`}>
        {state === "done" ? copy.done : copy.invalid}
      </p>
    );
  }
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await unsubscribeReminders(token);
          setState(result.ok ? "done" : "invalid");
        })
      }
      className="btn-primary mt-5"
    >
      {copy.button}
    </button>
  );
}
