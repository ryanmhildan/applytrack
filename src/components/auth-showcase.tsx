import type { CSSProperties } from "react";
import { JOB_PLATFORMS } from "@/lib/job-sources";
import { PlatformLogo } from "@/components/landing/logo-wall";
import { AtraMark, AtraWordmark } from "@/components/brand";

type Orbit = { radius: number; duration: number; size: number; reverse?: boolean; platforms: typeof JOB_PLATFORMS };

const ORBITS: Orbit[] = [
  { radius: 120, duration: 26, size: 44, platforms: JOB_PLATFORMS.slice(0, 5) },
  { radius: 220, duration: 40, size: 52, reverse: true, platforms: JOB_PLATFORMS.slice(5, 12) },
];

const RINGS = 8;

/**
 * Decorative side panel for the sign-in pages: job-board logos orbiting the
 * Atra logo over softly pulsing rings. Pure CSS animation, so it
 * renders on the server and stands still for reduced motion.
 */
export function AuthShowcase({ tagline }: { tagline: string }) {
  return (
    <div aria-hidden className="relative flex size-full items-center justify-center overflow-hidden">
      {/* Pulsing rings */}
      <div className="absolute inset-0 [mask-image:radial-gradient(circle_at_center,black_25%,transparent_70%)]">
        {Array.from({ length: RINGS }, (_, i) => (
          <span
            key={i}
            className="animate-ripple absolute left-1/2 top-1/2 rounded-full border border-accent/25 bg-accent/[0.04]"
            style={{
              width: 180 + i * 90,
              height: 180 + i * 90,
              opacity: 0.9 - i * 0.1,
              borderStyle: i === RINGS - 1 ? "dashed" : "solid",
              animationDelay: `${i * 0.06}s`,
            }}
          />
        ))}
      </div>

      {/* Orbit paths */}
      <svg className="pointer-events-none absolute inset-0 size-full">
        {ORBITS.map((o) => (
          <circle key={o.radius} cx="50%" cy="50%" r={o.radius} fill="none" className="stroke-line-strong" strokeWidth={1} />
        ))}
      </svg>

      {/* Logos on their orbits, spread evenly by a negative delay */}
      {ORBITS.map((o) =>
        o.platforms.map((p, i) => (
          <span
            key={p.name}
            className={`animate-orbit absolute left-1/2 top-1/2 flex items-center justify-center rounded-2xl border border-line bg-white shadow-lift ${o.reverse ? "[animation-direction:reverse]" : ""}`}
            style={
              {
                width: o.size,
                height: o.size,
                marginLeft: -o.size / 2,
                marginTop: -o.size / 2,
                "--radius": o.radius,
                // Set here, not via a CSS variable: the theme's animation value resolves variables at :root.
                animationDuration: `${o.duration}s`,
                animationDelay: `${(-o.duration * i) / o.platforms.length}s`,
                // Resting spot on the orbit, used once animation stops (prefers-reduced-motion collapses it).
                transform: `rotate(${(360 * i) / o.platforms.length}deg) translateY(${o.radius}px) rotate(${(-360 * i) / o.platforms.length}deg)`,
              } as CSSProperties
            }
          >
            <span className="flex size-1/2 items-center justify-center overflow-hidden rounded-md">
              <PlatformLogo platform={p} />
            </span>
          </span>
        )),
      )}

      {/* Wordmark */}
      <div className="relative z-10 text-center">
        <AtraMark className="mx-auto mb-5 size-20 text-brand dark:text-ink-strong xl:size-24" orbit={1.1} />
        <AtraWordmark className="text-5xl leading-none text-ink-strong xl:text-6xl" />
        <p className="mt-4 text-sm font-medium uppercase tracking-[0.25em] text-ink-muted">{tagline}</p>
      </div>
    </div>
  );
}
