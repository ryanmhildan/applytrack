import Link from "next/link";
import { STATUSES, STATUS_META } from "@/lib/domain";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-10">
      <header className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-semibold tracking-tight text-ink-strong">
          <span aria-hidden className="size-2.5 rounded-full bg-accent" />
          ApplyTrack
        </span>
        <nav className="flex gap-2">
          <Link href="/login" className="btn-ghost">Masuk</Link>
          <Link href="/signup" className="btn-primary">Daftar</Link>
        </nav>
      </header>

      <section className="grid flex-1 items-center gap-12 py-16 md:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
            Lamaran kerja yang rapi,
            <br />
            bukan spreadsheet yang berantakan.
          </h1>
          <p className="mt-5 max-w-md text-ink-secondary">
            Simpan setiap lowongan, geser kartunya saat ada kemajuan, catat jadwal interview,
            dan lihat lamaran mana yang perlu di-follow-up.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/signup" className="btn-primary">Mulai gratis</Link>
            <Link href="/login" className="btn-ghost">Coba akun demo</Link>
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Akun demo: <code>demo@applytrack.dev</code> / <code>demo1234</code>
          </p>
        </div>

        <div className="card grid grid-cols-5 gap-2 p-3 text-xs shadow-lift" aria-hidden>
          {STATUSES.map((s, i) => (
            <div key={s} className="rounded-xl bg-surface-muted p-2">
              <div className="mb-2 flex items-center gap-1.5 font-medium">
                <span className={`size-2 shrink-0 rounded-full ${STATUS_META[s].dot}`} />
                {STATUS_META[s].label}
              </div>
              {Array.from({ length: 3 - (i % 3) }).map((_, j) => (
                <div key={j} className="mb-2 rounded-lg border border-line bg-surface p-2 shadow-soft">
                  <div className="h-2 w-3/4 rounded bg-line" />
                  <div className="mt-1.5 h-2 w-1/2 rounded bg-surface-muted" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
