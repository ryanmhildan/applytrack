"use client";

import { useState } from "react";
import { JOB_PLATFORMS } from "@/lib/job-sources";

type Platform = (typeof JOB_PLATFORMS)[number];

export function PlatformLogo({ platform }: { platform: Platform }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="flex size-full items-center justify-center text-sm font-bold text-white" style={{ backgroundColor: platform.color }}>
        {platform.name[0]}
      </span>
    );
  }
  return (
    // A 64px favicon: next/image optimization would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://www.google.com/s2/favicons?domain=${platform.domain}&sz=64`}
      alt=""
      width={20}
      height={20}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="size-5"
    />
  );
}

function Chip({ platform }: { platform: Platform }) {
  return (
    <li className="group/chip flex shrink-0 items-center gap-2.5 rounded-2xl border border-line bg-surface/90 py-2 pl-2 pr-4 shadow-soft backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-line-hover hover:shadow-lift">
      <span className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-line bg-white grayscale-[60%] transition duration-300 group-hover/chip:grayscale-0">
        <PlatformLogo platform={platform} />
      </span>
      <span className="whitespace-nowrap text-sm font-medium text-ink-secondary transition group-hover/chip:text-ink-strong">{platform.name}</span>
    </li>
  );
}

/**
 * Each half of a row repeats the logos this many times, so one half is wider than
 * the widest screens (about 3,000px for 8 logos): the row then spans edge to edge
 * on a 1920px or 2560px display with no gap while it loops.
 */
const REPEAT = 3;
/** Seconds for one pass of the logos, kept per pass so the speed doesn't change with REPEAT. */
const SECONDS_PER_PASS = 45;

/** One endless row, rendered twice so the loop is seamless. Decorative: the names are listed once for screen readers. */
function Row({ platforms, reverse = false }: { platforms: Platform[]; reverse?: boolean }) {
  return (
    <div
      aria-hidden
      className="group/row flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
    >
      {[0, 1].map((copy) => (
        <ul
          key={copy}
          className={`animate-marquee flex shrink-0 gap-3 py-2 pr-3 group-hover/row:[animation-play-state:paused] ${reverse ? "[animation-direction:reverse]" : ""}`}
          style={{ animationDuration: `${SECONDS_PER_PASS * REPEAT}s` }}
        >
          {Array.from({ length: REPEAT }, (_, n) => platforms.map((p) => <Chip key={`${n}-${p.name}`} platform={p} />))}
        </ul>
      ))}
    </div>
  );
}

/** Two rows of job-board logos drifting in opposite directions; hovering a row pauses it. */
export function LogoWall({ label }: { label: string }) {
  const half = Math.ceil(JOB_PLATFORMS.length / 2);
  return (
    <div className="space-y-1">
      <ul aria-label={label} className="sr-only">
        {JOB_PLATFORMS.map((p) => (
          <li key={p.name}>{p.name}</li>
        ))}
      </ul>
      <Row platforms={JOB_PLATFORMS.slice(0, half)} />
      <Row platforms={JOB_PLATFORMS.slice(half)} reverse />
    </div>
  );
}
