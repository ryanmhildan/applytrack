"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/landing/icons";
import { useI18n } from "@/i18n/client";
import { PLANS, PLAN_INFO, YEARLY_DISCOUNT, rupiah, yearlyMonthlyPrice, type PlanId } from "@/lib/plans";

type Billing = "monthly" | "yearly";

const FEATURED: PlanId = "PLUS";

/** Pricing cards with a monthly / yearly switch. Prices come from lib/plans, copy from the dictionary. */
export function PricingPlans() {
  const { t } = useI18n();
  const p = t.landing.pricing;
  const [billing, setBilling] = useState<Billing>("yearly");
  const switchLabel = useId();
  const yearly = billing === "yearly";

  return (
    <>
      <div className="mx-auto mt-8 flex w-fit items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 shadow-soft">
        <button
          type="button"
          onClick={() => setBilling("monthly")}
          className={`text-sm transition-colors ${yearly ? "text-ink-muted hover:text-ink" : "font-medium text-ink-strong"}`}
        >
          {p.monthly}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={yearly}
          aria-labelledby={switchLabel}
          onClick={() => setBilling(yearly ? "monthly" : "yearly")}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            yearly ? "bg-accent" : "bg-line-strong"
          }`}
        >
          <span
            aria-hidden
            className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${yearly ? "translate-x-5" : ""}`}
          />
        </button>
        <button
          type="button"
          id={switchLabel}
          onClick={() => setBilling("yearly")}
          className={`text-sm transition-colors ${yearly ? "font-medium text-ink-strong" : "text-ink-muted hover:text-ink"}`}
        >
          {p.yearly}
        </button>
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-ink">
          {p.save(YEARLY_DISCOUNT * 100)}
        </span>
      </div>

      <div className="mt-14 grid items-stretch gap-6 md:grid-cols-3 md:gap-4">
        {PLANS.map((id) => {
          const info = PLAN_INFO[id];
          const featured = id === FEATURED;
          const free = info.price === 0;
          const price = yearly ? yearlyMonthlyPrice(id) : info.price;
          return (
            <div key={id} className={`relative ${featured ? "z-10 lg:scale-105" : ""}`}>
              {featured && (
                <div aria-hidden className="absolute -inset-3 -z-10 rounded-[1.75rem] bg-gradient-to-br from-accent/20 to-status-applied/10 blur-2xl" />
              )}
              <div
                className={`card flex h-full flex-col p-6 text-left transition-shadow lg:p-8 ${
                  featured ? "border-accent/50 ring-1 ring-accent/30" : "hover:shadow-lg"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-ink-strong">{info.label}</h3>
                  {featured && (
                    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-ink">{p.popular}</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-ink-secondary">{t.plans.info[id].tagline}</p>

                <p className="mt-8 flex flex-wrap items-baseline gap-x-1">
                  <span className="text-4xl font-semibold tracking-tight tabular-nums text-ink-strong sm:text-5xl md:text-3xl lg:text-5xl">
                    <AnimatedPrice value={price} />
                  </span>
                  <span className="text-sm text-ink-muted">{p.perMonth}</span>
                </p>
                <p className="mt-2 min-h-5 text-sm text-ink-muted">
                  {free ? p.freeForever : yearly ? p.billedYearly(rupiah.format(price * 12)) : p.billedMonthly}
                </p>

                <Link href="/signup" className={`${featured ? "btn-primary" : "btn-ghost"} mt-8 w-full py-3 text-base`}>
                  {free ? p.ctaFree : p.ctaPaid(info.label)}
                  <Icon name="arrowRight" className="size-4" />
                </Link>

                <ul className="mt-8 space-y-3.5 border-t border-line pt-8">
                  {p.features[id].map((feature) => (
                    <li key={feature} className="flex items-center gap-3 text-sm text-ink">
                      <Icon name="check" className="size-4 shrink-0 text-accent" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-10 text-center text-sm text-ink-muted">{t.plans.paymentsSoon}</p>
    </>
  );
}

/** Rupiah amount that rolls to its new value when the billing period changes. */
function AnimatedPrice({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  // Layout effect: React has already written the new value, so put the old one back before the browser paints.
  useLayoutEffect(() => {
    const el = ref.current;
    const from = shown.current;
    if (!el || from === value) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = value;
      el.textContent = rupiah.format(value);
      return;
    }
    el.textContent = rupiah.format(from);
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 450);
      const eased = 1 - Math.pow(1 - progress, 3);
      // Step in whole hundreds so the digits roll without flickering through every rupiah.
      shown.current = Math.round((from + (value - from) * eased) / 100) * 100;
      el.textContent = rupiah.format(shown.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span ref={ref}>{rupiah.format(value)}</span>;
}
