/**
 * Atra brand: the Bintang Orbit mark (a four-point star inside one orbit with
 * three stops) and the ATRA wordmark. DESIGN.md is the reference for when and
 * how to use them; keep the geometry here in step with public/brand/*.svg.
 */

const STAR =
  "M24 7.5C25.16 19.63 28.37 22.84 40.5 24C28.37 25.16 25.16 28.37 24 40.5C22.84 28.37 19.63 25.16 7.5 24C19.63 22.84 22.84 19.63 24 7.5Z";
const STOPS: [number, number][] = [
  [42.15, 16.81],
  [15.64, 37.81],
  [14.2, 17.39],
];

/**
 * The mark alone. The orbit and its three stops take `currentColor`, so set
 * the text color on the mark or a parent (text-accent, text-white). The star
 * is always kunyit yellow (--color-star). `orbit` is the orbit line width in
 * the 48-unit viewBox: 1.3 for the mark on a page, 1.2 inside an app tile.
 */
export function AtraMark({ className = "size-8", orbit = 1.3, title }: { className?: string; orbit?: number; title?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <ellipse cx="24" cy="24" rx="20" ry="11" transform="rotate(-30 24 24)" fill="none" stroke="currentColor" strokeWidth={orbit} />
      {STOPS.map(([cx, cy]) => (
        <circle key={cx} cx={cx} cy={cy} r="2.2" fill="currentColor" />
      ))}
      <path d={STAR} fill="var(--color-star)" />
    </svg>
  );
}

/** The app icon: the mark in white on a rounded kobalt tile. */
export function AtraTile({ className = "size-8" }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-[23%] bg-brand text-white ${className}`} aria-hidden>
      <AtraMark className="size-[80%]" orbit={1.2} />
    </span>
  );
}

/**
 * The ATRA wordmark: Outfit 500, capitals, wide tracking. The text stays
 * "Atra" for screen readers; the capitals come from CSS.
 */
export function AtraWordmark({ className = "" }: { className?: string }) {
  return <span className={`font-brand font-medium uppercase tracking-[0.18em] [margin-right:-0.18em] ${className}`}>Atra</span>;
}

/** Mark and wordmark side by side, the standard lockup. Color comes from the parent. */
export function AtraLogo({ className = "", markClassName = "size-8", wordClassName = "text-lg" }: { className?: string; markClassName?: string; wordClassName?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <AtraMark className={markClassName} />
      <AtraWordmark className={wordClassName} />
    </span>
  );
}
