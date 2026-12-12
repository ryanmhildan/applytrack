import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { verifyUnsubscribeToken } from "@/lib/token";
import { getI18n } from "@/i18n/server";
import { AtraLogo } from "@/components/brand";
import { UnsubscribeButton } from "@/components/unsubscribe-button";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).t.reminders.unsubscribe.title, robots: { index: false } };
}

/** Opened from "Turn off reminders" in a reminder email. Asks first: link scanners open links too. */
export default async function UnsubscribePage({ searchParams }: PageProps<"/reminders/unsubscribe">) {
  const { t } = await getI18n();
  const copy = t.reminders.unsubscribe;
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : undefined;
  const userId = await verifyUnsubscribeToken(value);
  const user = userId ? await db.user.findUnique({ where: { id: userId }, select: { email: true } }) : null;

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <AtraLogo className="mb-6 text-ink-strong" markClassName="size-7 text-brand dark:text-ink-strong" wordClassName="text-base" />
        <h1 className="text-xl font-semibold text-ink-strong">{copy.title}</h1>
        {user && value ? (
          <>
            <p className="mt-2 text-sm text-ink-secondary">{copy.body(user.email)}</p>
            <UnsubscribeButton token={value} />
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-secondary">{copy.invalid}</p>
        )}
        <Link href="/settings" className="mt-6 block w-fit text-sm font-medium text-accent-ink hover:underline">
          {copy.settings}
        </Link>
      </div>
    </main>
  );
}
