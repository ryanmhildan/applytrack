"use client";

import { useActionState, useEffect, useRef } from "react";
import { addNote, deleteApplication, scheduleInterview } from "@/actions/applications";

export function NoteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(addNote.bind(null, id), undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-2">
      <label htmlFor="note" className="section-title mb-3 block">Tambah catatan</label>
      <textarea id="note" name="message" rows={3} className="input" placeholder="Hasil call dengan recruiter, pertanyaan teknis, dll." />
      {state?.errors?.message && <p className="field-error">{state.errors.message[0]}</p>}
      <button disabled={pending} className="btn-ghost">{pending ? "Menyimpan…" : "Simpan catatan"}</button>
    </form>
  );
}

export function InterviewForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(scheduleInterview.bind(null, id), undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-2">
      <h2 className="section-title mb-3">Jadwalkan interview</h2>
      <input name="message" className="input" placeholder="HR screening, technical test, user interview…" aria-label="Jenis interview" />
      {state?.errors?.message && <p className="field-error">{state.errors.message[0]}</p>}
      <input name="scheduledAt" type="datetime-local" className="input" aria-label="Waktu interview" />
      {state?.errors?.scheduledAt && <p className="field-error">{state.errors.scheduledAt[0]}</p>}
      <button disabled={pending} className="btn-ghost">{pending ? "Menyimpan…" : "Tambah jadwal"}</button>
    </form>
  );
}

export function DeleteButton({ id }: { id: string }) {
  return (
    <form
      action={deleteApplication.bind(null, id)}
      onSubmit={(e) => {
        if (!confirm("Hapus lamaran ini beserta semua catatannya?")) e.preventDefault();
      }}
    >
      <button className="btn-danger">Hapus</button>
    </form>
  );
}
