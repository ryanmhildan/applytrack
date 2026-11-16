import type { Metadata } from "next";
import { createApplication } from "@/actions/applications";
import { ApplicationForm } from "@/components/application-form";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.newApplication };
}

export default async function NewApplicationPage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="page-title">{t.application.newTitle}</h1>
        <p className="page-subtitle">{t.application.newSubtitle}</p>
      </div>
      <div className="card p-4 sm:p-6">
        <ApplicationForm action={createApplication} submitLabel={t.application.saveNew} />
      </div>
    </div>
  );
}
