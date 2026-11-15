import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateApplication } from "@/actions/applications";
import { getOwnedApplication } from "@/lib/dal";
import { STATUS_META, formatSalary } from "@/lib/domain";
import { ApplicationForm } from "@/components/application-form";
import { DeleteButton, InterviewForm, NoteForm } from "@/components/activity-forms";

export async function generateMetadata({ params }: PageProps<"/applications/[id]">): Promise<Metadata> {
  const app = await getOwnedApplication((await params).id);
  return { title: app ? `${app.company} — ${app.role}` : "Tidak ditemukan" };
}

const fmt = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });

const ACTIVITY_ICON = { CREATED: "＋", STATUS_CHANGED: "→", NOTE: "✎", INTERVIEW: "◷" } as const;

export default async function ApplicationPage({ params }: PageProps<"/applications/[id]">) {
  const { id } = await params;
  const app = await getOwnedApplication(id);
  if (!app) notFound();

  const salary = formatSalary(app.salaryMin, app.salaryMax);
  const meta = STATUS_META[app.status];

  return (
    <div className="space-y-6">
      <Link href="/board" className="text-sm text-stone-500 hover:text-stone-900">← Kembali ke board</Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{app.company}</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>{meta.label}</span>
          </div>
          <p className="text-stone-600">
            {app.role}
            {app.location && ` · ${app.location}`}
            {salary && ` · ${salary}`}
          </p>
          {app.jobUrl && (
            <a href={app.jobUrl} target="_blank" rel="noreferrer" className="text-sm text-sky-700 underline">
              Lihat lowongan ↗
            </a>
          )}
        </div>
        <DeleteButton id={app.id} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-6">
          <h2 className="mb-4 font-medium">Detail</h2>
          <ApplicationForm
            version={app.updatedAt.toISOString()}
            action={updateApplication.bind(null, app.id)}
            submitLabel="Simpan perubahan"
            defaults={{
              ...app,
              appliedAt: app.appliedAt?.toISOString().slice(0, 10) ?? null,
            }}
          />
        </section>

        <div className="space-y-6">
          <section className="card space-y-6 p-6">
            <InterviewForm id={app.id} />
            <hr className="border-stone-100" />
            <NoteForm id={app.id} />
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-medium">Timeline</h2>
            <ol className="space-y-4">
              {app.activities.map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs" aria-hidden>
                    {ACTIVITY_ICON[a.type]}
                  </span>
                  <div className="min-w-0">
                    <p className="whitespace-pre-wrap break-words">
                      {a.type === "INTERVIEW" ? <>Interview: <b>{a.message}</b></> : a.message}
                    </p>
                    <p className="text-xs text-stone-400">
                      {a.type === "INTERVIEW" && a.scheduledAt
                        ? `Dijadwalkan ${fmt.format(a.scheduledAt)}`
                        : fmt.format(a.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
