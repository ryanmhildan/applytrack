"use client";

import { useState } from "react";
import { PLAN_INFO, type PlanId } from "@/lib/plans";

/** Profile photo, falling back to initials when there is none or it fails to load. */
export function Avatar({
  name,
  src,
  className = "size-8 text-sm",
}: {
  name: string;
  src?: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

  if (src && failed !== src) {
    return (
      // Tiny, already-sized images (our 256px WebP or Google's photo): nothing for next/image to optimize.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(src)}
        className={`shrink-0 rounded-full bg-surface-muted object-cover ${className}`}
      />
    );
  }
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-on-ink ${className}`}>
      {initials || "?"}
    </span>
  );
}

const PLAN_STYLE: Record<PlanId, string> = {
  FREE: "bg-surface-muted text-ink-secondary ring-line-strong",
  PLUS: "bg-status-applied-soft text-status-applied-ink ring-status-applied/40",
  PRO: "bg-status-interview-soft text-status-interview-ink ring-status-interview/50",
};

export function PlanBadge({ plan, className = "" }: { plan: PlanId; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${PLAN_STYLE[plan]} ${className}`}>
      {plan === "PRO" && (
        <svg viewBox="0 0 24 24" fill="currentColor" className="size-3" aria-hidden>
          <path d="M12 2.5l2.6 5.8 6.3.6-4.8 4.2 1.4 6.2L12 16.1l-5.5 3.2 1.4-6.2L3.1 8.9l6.3-.6z" />
        </svg>
      )}
      {PLAN_INFO[plan].label}
    </span>
  );
}
