"use client";

import { useState } from "react";
import type { JobSource } from "@/lib/job-sources";
import { useI18n } from "@/i18n/client";

const BOX = "inline-flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-md";

/** Small logo for where a job posting came from, with the source name as tooltip. */
export function SourceLogo({ source }: { source: JobSource }) {
  const [failed, setFailed] = useState(false);
  const { t } = useI18n();
  const label = t.board.source(source.name);

  if (source.kind === "platform" && !failed) {
    return (
      <span title={label} className={`${BOX} border border-line bg-white`}>
        {/* A 32px favicon: next/image optimization would add nothing here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://www.google.com/s2/favicons?domain=${source.domain}&sz=64`}
          alt={label}
          width={16}
          height={16}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-4"
        />
      </span>
    );
  }

  if (source.kind === "platform") {
    return (
      <span title={label} role="img" aria-label={label} className={`${BOX} text-[11px] font-bold text-white`} style={{ backgroundColor: source.color }}>
        {source.name[0]}
      </span>
    );
  }

  if (source.kind === "referral" || source.kind === "website") {
    return (
      <span title={label} role="img" aria-label={label} className={`${BOX} bg-accent-soft text-accent-ink`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-3.5" aria-hidden>
          {source.kind === "referral" ? (
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
          ) : (
            <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20" />
          )}
        </svg>
      </span>
    );
  }

  return (
    <span title={label} role="img" aria-label={label} className={`${BOX} bg-surface-muted text-[11px] font-semibold uppercase text-ink-secondary`}>
      {source.name[0]}
    </span>
  );
}
