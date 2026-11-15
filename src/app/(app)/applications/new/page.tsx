import type { Metadata } from "next";
import { createApplication } from "@/actions/applications";
import { ApplicationForm } from "@/components/application-form";

export const metadata: Metadata = { title: "Lamaran baru" };

export default function NewApplicationPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Lamaran baru</h1>
      <div className="card p-6">
        <ApplicationForm action={createApplication} submitLabel="Simpan lamaran" />
      </div>
    </div>
  );
}
