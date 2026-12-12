import { DEMO_EMAIL, demoOnLanding, demoPassword } from "@/lib/demo";
import type { Metadata } from "next";
import Link from "next/link";
import { FOLLOW_UP_AFTER_DAYS, STATUSES, STATUS_META } from "@/lib/domain";
import { Icon, type IconName } from "@/components/landing/icons";
import { ProductPreview } from "@/components/landing/product-preview";
import { CursorField } from "@/components/landing/cursor-field";
import { LogoWall } from "@/components/landing/logo-wall";
import { MotionFooter } from "@/components/landing/motion-footer";
import { PricingPlans } from "@/components/landing/pricing-plans";
import { JOB_PLATFORMS } from "@/lib/job-sources";
import { FloatingPillHeader } from "@/components/nav-link";
import { Preferences } from "@/components/preferences";
import { StatusIcon } from "@/components/status-icon";
import type { Dictionary } from "@/i18n/dictionaries";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: (await getI18n()).t.meta.landingTitle } };
}

type L = Dictionary["landing"];

// Section anchors stay the same in every language so shared links keep working.
const navItems = (l: L): { href: string; label: string; icon: IconName }[] => [
  { href: "#fitur", label: l.nav.features, icon: "sparkle" },
  { href: "#cara-kerja", label: l.nav.howItWorks, icon: "timeline" },
  { href: "#harga", label: l.nav.pricing, icon: "trend" },
  { href: "#faq", label: l.nav.faq, icon: "check" },
];

const features = (f: L["features"]): { icon: IconName; title: string; body: string; tone: string }[] => [
  { icon: "chart", title: f.dashboardTitle, body: f.dashboardBody, tone: "bg-status-applied-soft text-status-applied-ink" },
  { icon: "bell", title: f.followUpTitle, body: f.followUpBody(FOLLOW_UP_AFTER_DAYS), tone: "bg-accent-soft text-accent-ink" },
  { icon: "calendar", title: f.interviewsTitle, body: f.interviewsBody, tone: "bg-status-interview-soft text-status-interview-ink" },
  { icon: "timeline", title: f.timelineTitle, body: f.timelineBody, tone: "bg-status-offer-soft text-status-offer-ink" },
  { icon: "search", title: f.searchTitle, body: f.searchBody, tone: "bg-status-wishlist-soft text-status-wishlist-ink" },
];

const STEP_ICONS: IconName[] = ["plus", "move", "trend"];
const HERO_ICONS: IconName[] = ["check", "device", "shield"];

export default async function Home() {
  const { t } = await getI18n();
  const l = t.landing;
  return (
    <div className="flex flex-1 flex-col overflow-x-clip pb-16 lg:pb-0">
      <SiteHeader l={l} />
      <main className="flex-1">
        <Hero l={l} />
        <Sources l={l} />
        <Compare l={l} />
        <Features l={l} />
        <HowItWorks l={l} />
        <Pricing l={l} />
        <Faq l={l} />
      </main>
      <SiteFooter l={l} />
      <LandingBottomTabBar l={l} />
    </div>
  );
}

function SiteHeader({ l }: { l: L }) {
  return (
    <FloatingPillHeader logoHref="/" logoLabel="Atra">
      {/* Section links from lg up; below that they live in the bottom tab bar, so the pill never runs out of room. */}
      <nav aria-label={l.pageNav} className="mx-auto hidden items-center gap-1 text-sm lg:flex">
        {navItems(l).map((n) => (
          <a
            key={n.href}
            href={n.href}
            className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-ink-secondary transition hover:bg-surface-muted hover:text-ink-strong"
          >
            {n.label}
          </a>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <Preferences className="sm:mr-1" />
        {/* Phones have room for one button: "Sign in". The hero's "Start for free" sits right below. */}
        <Link href="/login" className="btn-ghost shrink-0 rounded-full px-3.5 py-1.5 text-xs sm:hidden">
          {l.login}
        </Link>
        <Link
          href="/login"
          className="hidden rounded-full px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition hover:bg-surface-muted hover:text-ink-strong sm:inline-flex"
        >
          {l.login}
        </Link>
        <Link href="/signup" className="btn-primary hidden rounded-full px-4 py-1.5 text-sm sm:inline-flex">
          {l.signupFree}
        </Link>
      </div>
    </FloatingPillHeader>
  );
}

function LandingBottomTabBar({ l }: { l: L }) {
  return (
    <nav
      aria-label={l.pageNav}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-surface/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-1.5">
        {navItems(l).map((n) => (
          <a
            key={n.href}
            href={n.href}
            className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-center text-ink-muted transition duration-200 hover:bg-surface-muted/70 hover:text-ink-strong active:bg-accent-soft active:text-accent-ink"
          >
            <Icon name={n.icon} className="size-5 shrink-0" />
            <span className="max-w-full truncate text-[11px] font-medium leading-tight">{n.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}

function Hero({ l }: { l: L }) {
  const demo = demoOnLanding();
  return (
    <section className="relative">
      <CursorField />
      <div className="mx-auto grid w-full max-w-6xl xl:max-w-7xl 2xl:max-w-[88rem] items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:px-8 lg:grid-cols-[1fr_1.1fr] lg:pb-28 lg:pt-20">
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-3 py-1 text-xs font-medium text-accent-ink">
            <Icon name="sparkle" className="size-3.5" />
            {l.hero.badge}
          </span>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-ink-strong sm:text-5xl lg:text-[3.5rem] 2xl:text-[4rem]">
            {l.hero.titleStart}{" "}
            <span className="relative whitespace-nowrap text-accent">
              {l.hero.titleHighlight}
              <svg aria-hidden viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-accent/35">
                <path d="M2 9c60-6 140-8 296-3" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-secondary 2xl:text-xl">
            {l.hero.body}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-primary px-5 py-3 text-base">
              {l.hero.ctaPrimary} <Icon name="arrowRight" className="size-4" />
            </Link>
            {demo && <Link href="/login" className="btn-ghost px-5 py-3 text-base">{l.hero.ctaDemo}</Link>}
          </div>
          {demo && (
            <p className="mt-4 text-xs text-ink-muted">
              {l.hero.demoAccount} <code className="rounded bg-surface-muted px-1 py-0.5">{DEMO_EMAIL}</code> /{" "}
              <code className="rounded bg-surface-muted px-1 py-0.5">{demoPassword()}</code>
            </p>
          )}
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-secondary">
            {l.hero.bullets.map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <Icon name={HERO_ICONS[i]} className="size-4 text-accent" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="animate-rise [animation-delay:150ms]">
          <ProductPreview copy={l.preview} />
        </div>
      </div>
    </section>
  );
}

function Sources({ l }: { l: L }) {
  const s = l.sources;
  return (
    <section className="border-y border-line/70 bg-surface/50 py-20">
      <div className="mx-auto w-full max-w-6xl xl:max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} body={s.body(JOB_PLATFORMS.length)} />
      </div>
      <div className="mt-12">
        <LogoWall label={s.listLabel} />
      </div>
      {/* Everything ends up on one board: a column on phones, one row from sm up. */}
      <div className="mx-auto mt-10 flex max-w-6xl xl:max-w-7xl 2xl:max-w-[88rem] flex-col items-center gap-3 px-4 text-sm sm:flex-row sm:justify-center sm:px-6 lg:px-8">
        <div className="flex flex-wrap justify-center gap-3">
          <span className="flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-ink-secondary shadow-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4 text-accent" aria-hidden>
              <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20" />
            </svg>
            {s.website}
          </span>
          <span className="flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-ink-secondary shadow-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4 text-accent" aria-hidden>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            {s.referral}
          </span>
        </div>
        {/* Points down to the board on phones, right on wider screens. */}
        <span aria-hidden className="flex rotate-90 items-center gap-1 py-3 text-ink-faint sm:rotate-0 sm:py-0">
          <span className="h-px w-8 bg-linear-to-r from-transparent to-line-strong" />
          <Icon name="arrowRight" className="size-4" />
        </span>
        <span className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 font-medium text-on-ink shadow-glow">
          <Icon name="kanban" className="size-4" />
          {s.board}
        </span>
      </div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-accent">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink-strong sm:text-4xl">{title}</h2>
      {body && <p className="mt-4 text-lg leading-relaxed text-ink-secondary">{body}</p>}
    </div>
  );
}

function Compare({ l }: { l: L }) {
  return (
    <section className="mx-auto w-full max-w-6xl xl:max-w-7xl 2xl:max-w-[88rem] px-4 py-24 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow={l.compare.eyebrow}
        title={l.compare.title}
        body={l.compare.body}
      />
      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface-muted/60 p-7">
          <p className="font-semibold text-ink-secondary">{l.compare.beforeTitle}</p>
          <ul className="mt-5 space-y-4">
            {l.compare.before.map((t) => (
              <li key={t} className="flex gap-3 text-ink-secondary">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-status-rejected-soft text-status-rejected-ink">
                  <Icon name="x" className="size-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="card relative overflow-hidden p-7 ring-1 ring-accent/20">
          <div aria-hidden className="absolute -right-16 -top-16 size-48 rounded-full bg-accent/10 blur-2xl" />
          <p className="font-semibold text-accent-ink">{l.compare.afterTitle}</p>
          <ul className="mt-5 space-y-4">
            {l.compare.after.map((t) => (
              <li key={t} className="flex gap-3 text-ink">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-on-ink">
                  <Icon name="check" className="size-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Features({ l }: { l: L }) {
  return (
    <section id="fitur" className="bg-surface/50 py-24">
      <div className="mx-auto w-full max-w-6xl xl:max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={l.features.eyebrow}
          title={l.features.title}
          body={l.features.body}
        />

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {/* Highlight: the board */}
          <div className="card group relative overflow-hidden p-7 md:col-span-2 md:row-span-2">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-on-ink shadow-soft">
              <Icon name="kanban" />
            </span>
            <h3 className="mt-5 text-xl font-semibold tracking-tight text-ink-strong">{l.features.boardTitle}</h3>
            <p className="mt-2 max-w-lg leading-relaxed text-ink-secondary">{l.features.boardBody}</p>
            <div aria-hidden className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {STATUSES.map((s, i) => (
                <div key={s} className={`rounded-xl bg-surface-muted p-2 ${i > 2 ? "hidden sm:block" : ""}`}>
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-ink-strong">
                    <StatusIcon status={s} className="size-4 rounded-md" />
                    <span className="truncate">{STATUS_META[s].label}</span>
                  </div>
                  {Array.from({ length: [2, 3, 2, 1, 1][i] }).map((_, j) => (
                    <div
                      key={j}
                      className={`mb-1.5 rounded-lg border border-line bg-surface p-2 shadow-soft transition duration-300 ${
                        i === 2 && j === 0 ? "group-hover:-translate-y-1 group-hover:shadow-lift" : ""
                      }`}
                    >
                      <div className="h-1.5 w-3/4 rounded-full bg-line-strong" />
                      <div className="mt-1.5 h-1.5 w-1/2 rounded-full bg-line" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {features(l.features).map((f) => (
            <div key={f.title} className="card p-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
              <span className={`flex size-10 items-center justify-center rounded-xl ${f.tone}`}>
                <Icon name={f.icon} />
              </span>
              <h3 className="mt-4 font-semibold tracking-tight text-ink-strong">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks({ l }: { l: L }) {
  return (
    <section id="cara-kerja" className="mx-auto w-full max-w-6xl xl:max-w-7xl 2xl:max-w-[88rem] px-4 py-24 sm:px-6 lg:px-8">
      <SectionHeading eyebrow={l.how.eyebrow} title={l.how.title} />
      <ol className="relative mt-14 grid gap-8 md:grid-cols-3">
        <div aria-hidden className="absolute left-[16%] right-[16%] top-7 hidden border-t-2 border-dashed border-line-strong md:block" />
        {l.how.steps.map((s, i) => (
          <li key={s.title} className="relative text-center">
            <span className="relative mx-auto flex size-14 items-center justify-center rounded-2xl border border-line bg-surface text-accent shadow-soft">
              <Icon name={STEP_ICONS[i]} className="size-6" />
              <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-accent text-xs font-semibold text-on-ink">
                {i + 1}
              </span>
            </span>
            <h3 className="mt-5 text-lg font-semibold tracking-tight text-ink-strong">{s.title}</h3>
            <p className="mx-auto mt-2 max-w-xs leading-relaxed text-ink-secondary">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Pricing({ l }: { l: L }) {
  return (
    <section id="harga" className="bg-surface/50 py-24">
      <div className="mx-auto w-full max-w-6xl xl:max-w-7xl 2xl:max-w-[88rem] px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={l.pricing.eyebrow} title={l.pricing.title} body={l.pricing.body} />
        <PricingPlans />
      </div>
    </section>
  );
}

function Faq({ l }: { l: L }) {
  return (
    <section id="faq" className="mx-auto w-full max-w-3xl px-4 py-24 sm:px-6 lg:px-8">
      <SectionHeading eyebrow={l.faq.eyebrow} title={l.faq.title} />
      <div className="mt-12 space-y-3">
        {(demoOnLanding() ? [...l.faq.items, l.faq.demoItem] : l.faq.items).map((f) => (
          <details key={f.q} className="card group p-0 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-6 py-5 font-medium text-ink-strong">
              {f.q}
              <Icon name="chevron" className="size-5 shrink-0 text-ink-muted transition duration-200 group-open:rotate-180" />
            </summary>
            <p className="px-6 pb-5 leading-relaxed text-ink-secondary">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function SiteFooter({ l }: { l: L }) {
  return (
    <MotionFooter
      text={{
        title: l.footer.title,
        body: l.finalCta.body,
        primary: l.finalCta.primary,
        secondary: l.finalCta.secondary,
        marquee: l.footer.marquee,
        backToTop: l.footer.backToTop,
        tagline: l.footerTagline,
        nav: navItems(l),
        navLabel: l.footerNav,
      }}
    />
  );
}
