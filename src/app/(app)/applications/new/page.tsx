import type { Metadata } from "next";
import { createApplication } from "@/actions/applications";
import { ApplicationForm } from "@/components/application-form";

export const metadata: Metadata = { title: "Lamaran baru" };

export default function NewApplicationPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="page-title">Lamaran baru</h1>
        <p className="page-subtitle">Simpan lowongan yang kamu incar atau sudah kamu lamar.</p>
      </div>
      <div className="card p-4 sm:p-6">
        <ApplicationForm action={createApplication} submitLabel="Simpan lamaran" />
      </div>
    </div>
  );
}
