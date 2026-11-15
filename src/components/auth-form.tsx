"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup } from "@/actions/auth";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action, pending] = useActionState(mode === "login" ? login : signup, undefined);
  const isSignup = mode === "signup";

  return (
    <form key={JSON.stringify(state?.values ?? null)} action={action} className="card w-full max-w-sm space-y-5 p-7">
      <div>
        <h1 className="text-xl font-semibold">{isSignup ? "Buat akun" : "Masuk"}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {isSignup ? "Mulai lacak lamaran kerjamu." : "Selamat datang kembali."}
        </p>
      </div>

      {isSignup && (
        <div>
          <label htmlFor="name" className="label">Nama</label>
          <input id="name" name="name" className="input" autoComplete="name" defaultValue={state?.values?.name} required />
          {state?.errors?.name && <p className="field-error">{state.errors.name[0]}</p>}
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={state?.values?.email} required />
        {state?.errors?.email && <p className="field-error">{state.errors.email[0]}</p>}
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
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
        {pending ? "Memproses…" : isSignup ? "Daftar" : "Masuk"}
      </button>

      <p className="text-center text-sm text-ink-muted">
        {isSignup ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link href={isSignup ? "/login" : "/signup"} className="font-medium text-accent-ink underline underline-offset-4 hover:no-underline">
          {isSignup ? "Masuk" : "Daftar"}
        </Link>
      </p>
    </form>
  );
}
