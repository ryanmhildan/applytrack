import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { PLAN_SWITCH_ENABLED } from "@/lib/plans";
import { getI18n } from "@/i18n/server";
import { PlanPicker } from "@/components/account-forms";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.meta.plans };
}

export default async function PlansPage() {
  const [user, { t }] = await Promise.all([requireUser(), getI18n()]);
  const used = await db.application.count({ where: { userId: user.id } });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="page-title">{t.meta.plans}</h1>
        <p className="page-subtitle">{t.settings.planHint}</p>
      </div>
      <section className="card p-5 sm:p-6">
        <PlanPicker current={user.plan} used={used} canSwitch={PLAN_SWITCH_ENABLED} />
      </section>
    </div>
  );
}
