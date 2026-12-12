# Atra design system

The reference for anyone, person or AI agent, who changes the look of Atra. Read it before touching UI, colors, the logo or emails. The tokens themselves live in `src/app/globals.css`; the logo lives in `src/components/brand.tsx`. When this file and the code disagree, fix one of them in the same change.

## Brand

- **Name:** Atra. Written "Atra" in sentences, "ATRA" only in the wordmark. The repository, package name, cookies (`applytrack_*`), the demo account (`demo@applytrack.dev`) and calendar UIDs (`@applytrack`) keep the old name on purpose: renaming them would sign users out or duplicate calendar events.
- **Idea:** the star is the job offer you aim for; the orbit is the application process that keeps moving; the three stops on the orbit are its stages.
- **Voice:** plain, warm, direct. Indonesian UI uses "kamu". No exclamation marks in UI copy.

## Logo: Bintang Orbit

A four-point star inside one tilted orbit with three stops.

| Piece | Geometry (48 × 48 viewBox) | Color |
|---|---|---|
| Orbit | ellipse cx 24, cy 24, rx 20, ry 11, rotated −30° | `currentColor` (brand cobalt, or white on dark) |
| Stops | three circles r 2.2 at (42.15, 16.81), (15.64, 37.81), (14.2, 17.39) | same as the orbit |
| Star | four-point star, center (24, 24), radius 16.5 | always kunyit `--color-star` #FFC21A |

Rules:

- The stops sit in the gaps between the star's points and never touch the star. Do not move them onto an axis.
- Orbit line width: 1.3 units for the mark on a page, 1.2 inside the app tile, about 1.8 at 16 px (favicon). Never thicker: the orbit should match the stroke weight of the ATRA letters.
- The star is always kunyit, on light and dark backgrounds alike. Never recolor it, outline it or add a gradient.
- Do not stretch, rotate, add shadows, or put the mark on busy photos.

Components (`src/components/brand.tsx`):

| Component | Use |
|---|---|
| `<AtraMark />` | the mark alone; set the orbit color with a text color class (`text-brand dark:text-ink-strong`) |
| `<AtraTile />` | app icon: white mark on a rounded `bg-brand` tile (header, small badges) |
| `<AtraWordmark />` | the ATRA wordmark |
| `<AtraLogo />` | mark + wordmark, the standard lockup |

Static files: `public/brand/atra-mark.svg` (cobalt), `atra-mark-white.svg`, `atra-icon.svg` (tile), `atra-icon-512.png`. Browser icons: `src/app/icon.svg`, `src/app/favicon.ico` (16/32/48), `src/app/apple-icon.png` (180). If you change the geometry, regenerate all of them.

## Wordmark

ATRA in **Outfit 500**, capitals, letter-spacing 0.18em (`font-brand font-medium uppercase tracking-[0.18em]`). Outfit is loaded only for the wordmark (`--font-brand`); do not use it for UI text. The wordmark is cobalt on light backgrounds (`text-ink-strong` in the header) and white on dark. Mark-to-wordmark gap is about a quarter of the mark size (`gap-2.5` at 32 px).

## Color: Kobalt Tua Kunyit

### Brand colors (same in light and dark)

| Token | Value | Use |
|---|---|---|
| `brand` | #1A3399 | logo orbit, app tile |
| `brand-deep` | #0A1440 | darkest cobalt: dark logo backgrounds |
| `star` | #FFC21A | the star in the logo, small highlights (✦ in the landing marquee), the top level of the activity heatmap on the cobalt hero |
| `star-soft` | #FFF3CC | kunyit tint behind a highlight |

Kunyit is a highlight color. Never use it for text on light backgrounds, for body copy, or for large fills. One kunyit element per view is usually enough.

### UI tokens

Use tokens through Tailwind classes (`bg-page`, `text-ink-muted`, `bg-accent`, `border-line`), never raw hex in components. Every token has a dark value under `:root[data-theme="dark"]`.

| Group | Tokens | Notes |
|---|---|---|
| Surfaces | `page` #F5F6FA, `surface`, `surface-muted`, `surface-drop` | cobalt-tinted neutrals |
| Lines | `line`, `line-strong`, `line-hover` | borders, inputs, hover |
| Ink | `ink-strong`, `ink`, `ink-secondary`, `ink-muted`, `ink-faint`, `on-ink` | `ink-faint` is decorative only; `on-ink` is text on `accent` |
| Accent | `accent` #1A3399, `accent-hover` #142A80, `accent-soft` #E3E7F4, `accent-ink` | primary buttons, active nav, focus rings. Dark theme: light cobalt #93A7FF with dark `on-ink` |
| Gradient partners | `accent-2` #4766E0, `accent-3` #6F8BEA | lighter cobalts for gradients with `accent` (icon tiles, chart bars); white icons stay readable on them |
| Panels | `panel` #0A1440, `on-panel`, `hero-ink` | always-dark blocks with white text |
| Feedback | `danger`, `danger-soft`, `danger-line`, `error`, `success`, `link` | |
| Status | `status-{wishlist,applied,interview,offer,rejected}` + `-soft` + `-ink` | always shown with a label or icon, never color alone |

### Contrast (checked)

| Pair | Ratio |
|---|---|
| white on `accent` #1A3399 | 10.6:1 |
| `accent-ink` on `accent-soft` | 8.6:1 |
| dark `on-ink` #0A1440 on dark `accent` #93A7FF | 7.8:1 |
| white on `panel` #0A1440 | 16:1+ |

Body text must stay at least 4.5:1; check new pairs before adding them.

## Typography

- UI: Geist (`font-sans`), Geist Mono for code and numbers that align (`font-mono`).
- Brand: Outfit 500, wordmark only.
- Scale in use: `page-title` (24–28 px, semibold), `section-title` (16 px, semibold), body 14–16 px, hints 12–13 px. Headings use `tracking-tight`.

## Components and shape

Shared utilities in `globals.css`: `card`, `input`, `label`, `btn`, `btn-primary`, `btn-ghost`, `btn-danger`, `page-title`, `page-subtitle`, `section-title`, `field-error`, `page-backdrop`. Reuse them before writing new class lists.

- Radius: cards `rounded-2xl`, inputs and buttons `rounded-xl`, pills `rounded-full`, app tile 23% of its size.
- Elevation: `shadow-soft` at rest, `shadow-lift` for floating or hovered items, `shadow-glow` for the primary call to action.
- One primary (`btn-primary`) action per area; the rest are `btn-ghost`.
- Focus: 2 px `accent` outline, visible in both themes. Touch targets at least 44 px on mobile.

## Motion

Entrances use transform and opacity only (`animate-rise`, `animate-reveal`). Orbits (`animate-orbit`) belong to the brand and suit decorative panels such as the sign-in showcase. Everything collapses under `prefers-reduced-motion`.

## Emails

Emails cannot load the web font or CSS tokens, so they inline: page background #F5F6FA, white card, "ATRA" header in cobalt #1A3399 with 0.18em letter-spacing, buttons #1A3399 with white text. Keep `src/lib/auth-emails.ts` and `src/lib/reminders.ts` in step.

## Before you ship a UI change

1. Colors come from tokens, and the change works in light and dark (`data-theme="dark"`).
2. Text contrast is at least 4.5:1; status is never shown by color alone.
3. The logo uses the components above, unchanged.
4. Kunyit appears only as a highlight.
5. Strings are in both dictionaries (`src/i18n/dictionaries/en.ts`, `id.ts`).
