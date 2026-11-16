"use client";

import { useActionState, useEffect, useRef } from "react";
import { addNote, deleteApplication, scheduleInterview } from "@/actions/applications";
import { useI18n } from "@/i18n/client";

export function NoteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(addNote.bind(null, id), undefined);
  const { t } = useI18n();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-2">
      <label htmlFor="note" className="section-title mb-3 block">{t.activity.addNote}</label>
      <textarea id="note" name="message" rows={3} className="input" placeholder={t.activity.notePlaceholder} />
      {state?.errors?.message && <p className="field-error">{state.errors.message[0]}</p>}
      <button disabled={pending} className="btn-ghost">{pending ? t.common.saving : t.activity.saveNote}</button>
    </form>
  );
}

export function InterviewForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(scheduleInterview.bind(null, id), undefined);
  const { t } = useI18n();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-2">
      <h2 className="section-title mb-3">{t.activity.scheduleTitle}</h2>
      <input name="message" className="input" placeholder={t.activity.interviewPlaceholder} aria-label={t.activity.interviewType} />
      {state?.errors?.message && <p className="field-error">{state.errors.message[0]}</p>}
      <input name="scheduledAt" type="datetime-local" className="input" aria-label={t.activity.interviewTime} />
      {state?.errors?.scheduledAt && <p className="field-error">{state.errors.scheduledAt[0]}</p>}
      <button disabled={pending} className="btn-ghost">{pending ? t.common.saving : t.activity.addSchedule}</button>
    </form>
  );
}

export function DeleteButton({ id }: { id: string }) {
  const { t } = useI18n();
  return (
    <form
      action={deleteApplication.bind(null, id)}
      onSubmit={(e) => {
        if (!confirm(t.activity.confirmDelete)) e.preventDefault();
      }}
    >
      <button className="btn-danger">{t.activity.delete}</button>
    </form>
  );
}
