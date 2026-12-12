<div align="center">

**English** · [Bahasa Indonesia](README.id.md)

<img src="public/brand/atra-icon.svg" alt="" width="72" />

# Atra

**Track every job application, from the first opening to the offer.**

A Kanban board, an activity timeline, an insights dashboard and AI cover letters written from your CV, in one tidy web app.

[![CI](https://github.com/ryanmhildan/applytrack/actions/workflows/ci.yml/badge.svg)](https://github.com/ryanmhildan/applytrack/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7-4169E1?logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

[Screenshots](#screenshots) · [Features](#features) · [Tech stack](#tech-stack) · [Getting started](#getting-started) · [Architecture](#architecture) · [Testing](#testing) · [Design system](DESIGN.md)

<br />

<img src="docs/screenshots/dashboard.png" alt="Atra dashboard: activity calendar, application KPIs, weekly chart, pipeline, upcoming interviews and follow-up reminders" width="900" />

</div>

---

## About

Atra replaces the messy job-hunt spreadsheet. Every application becomes a card on a Kanban board, every change is logged to a timeline automatically, and the dashboard shows how well your search is going: how many companies reply, how many applications reach an interview, and which ones need a follow-up. When you are ready to apply, Atra reads the job description from its link and drafts a cover letter with Google Gemini from the CV you pick, while CV analysis and JobFinder help you find roles that match your skills.

> **Try it now.** After `npm run setup`, sign in with the demo account `demo@applytrack.dev` / `demo1234`. The demo account is on the Plus plan and already holds 23 applications and 2 CV versions, so every feature is visible right away.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/board.png" alt="Kanban board with five status columns" /></td>
    <td width="50%"><img src="docs/screenshots/application.png" alt="Application detail: the Activity tab with the interview form and a note next to the timeline" /></td>
  </tr>
  <tr>
    <td align="center"><b>Kanban board</b>: drag cards between statuses, with the logo of each job source.</td>
    <td align="center"><b>Application detail</b>: Activity, Details and Cover letter tabs.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/cover-letter.png" alt="Cover letter tab with a letter written by Gemini" /></td>
    <td><img src="docs/screenshots/import.png" alt="New application form filled in from a pasted JobStreet page" /></td>
  </tr>
  <tr>
    <td align="center"><b>AI cover letter</b>: Gemini drafts a letter from your CV and the job ad, which you can edit, copy or download.</td>
    <td align="center"><b>Job import</b>: paste a link, or copy and paste a JobStreet page, and the form fills itself in.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/insights.png" alt="Response rate, interview rate and offers per job board" /></td>
    <td><img src="docs/screenshots/resumes.png" alt="CV page with the response rate of each CV version" /></td>
  </tr>
  <tr>
    <td align="center"><b>Job board insights</b>: which sources reply most often.</td>
    <td align="center"><b>CV versions</b>: keep a PDF of each version, pick one per application and compare their response rates.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/reminder-email.png" alt="Example of the daily reminder email" /></td>
    <td><img src="docs/screenshots/settings.png" alt="Settings page: follow-up reminder, time zone, email reminders and email address" /></td>
  </tr>
  <tr>
    <td align="center"><b>Daily reminder email</b>: today's and tomorrow's interviews, plus follow-ups that are due.</td>
    <td align="center"><b>Settings</b>: follow-up reminder, time zone and email reminders; below them, change your email or password and sign out everywhere.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/jobs.png" alt="JobFinder: job list with filters and CV skill match scores" /></td>
    <td><img src="docs/screenshots/resume-analyzer.png" alt="CV analysis: skills found and matching roles" /></td>
  </tr>
  <tr>
    <td align="center"><b>JobFinder</b>: filter sample openings by location, salary and level, with a CV match score.</td>
    <td align="center"><b>CV analysis</b>: reads skills from the PDF, with email addresses and phone numbers redacted.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/board-palette.png" alt="Board search palette opened with the slash key" /></td>
    <td><img src="docs/screenshots/dashboard-dark.png" alt="Dashboard in dark mode" /></td>
  </tr>
  <tr>
    <td align="center"><b>Board command palette</b>: press <kbd>/</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd>, then pick a company, role, source or location.</td>
    <td align="center"><b>Dark mode</b> on every page.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/landing.png" alt="Atra landing page" /></td>
    <td><img src="docs/screenshots/login.png" alt="Sign-in page with orbiting job board logos" /></td>
  </tr>
  <tr>
    <td align="center"><b>Landing page</b> with an interactive product preview.</td>
    <td align="center"><b>Sign-in page</b>: email and password, or Google.</td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/dashboard-mobile.png" alt="Dashboard on a phone" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/board-mobile.png" alt="Board on a phone with status tabs" width="260" />
</p>
<p align="center"><b>On phones</b>, the menu moves to a tab bar at the bottom of the screen, and the board turns into status tabs so there is no sideways scrolling.</p>

## Features

### Managing applications

- **Kanban board** with five columns: Wishlist → Applied → Interview → Offer / Rejected. Cards can be dragged between columns and reordered, with optimistic updates that roll back automatically if the server fails.
- **Phone-friendly board.** On small screens the columns become status tabs with their counts. Cards move with a *Move to …* button for the next stage or a bottom sheet listing every status, because drag and drop does not work on touch screens.
- **Import from a job link.** Paste a LinkedIn, Glints, Kalibrr or other job board link, and the company, role, location and salary are filled in from the page's structured data (schema.org `JobPosting`), with the page title as a fallback. The job description is read too (HTML turned into text, list items into "- …") and stored with the application for writing cover letters; from a pasted JobStreet page, the ad text between the apply button and the end of the page is taken. Requests to user-supplied URLs are protected against SSRF: only public addresses are allowed, including after redirects and when the connection is made.
- **Copy and paste a JobStreet page.** JobStreet cannot be read from a link, so the user presses Ctrl+A then Ctrl+C on the job page and pastes it into the import box. The role, company, location, salary and ad text are read from that text right in the browser.
- **"Save to Atra" bookmarklet** (optional) for sites that block server-side imports, such as JobStreet. It reads the job page open in the user's browser and opens a pre-filled new application form. Users who are not signed in come back to that form after signing in (`?next=`, limited to paths on the same site).
- **A CV version per application.** Upload CVs as PDF (max. 2 MB) on the *CVs* page, then pick the CV you sent for each application. It can be downloaded again from the application page. Only files that start with the `%PDF-` signature are accepted, and downloads are sent as attachments with a `sandbox` CSP so a file is never rendered on the app's domain. Free keeps 2 CVs, Plus 10, Pro unlimited.
- **Which CV gets you interviews.** The CV page compares every CV version across all sent applications: stages per CV (offer, interview, rejected, no reply yet), interview rate, response rate, number of offers, and the median number of days until a company replied, worked out from the activity timeline. CVs with fewer than 5 sent applications are marked "few data" and left out of the comparison. Every plan sees a one-line insight about the best CV; the details are for Plus and Pro.
- **CSV import and export.** Move an existing application spreadsheet into Atra: upload a CSV from Excel or Google Sheets and preview it before saving. Columns are recognised in Indonesian or English (Perusahaan/Company, Posisi/Role, Date applied, Salary, Notes, …), as are statuses ("dilamar", "interview", "rejected"), dates (20/11/2026, 2026-11-20, Excel serials) and salaries ("15-22 jt", "Rp 15.000.000"). Comma, semicolon and tab separators all work, and values that cannot be read are dropped with a warning. Applications that already exist are skipped, and plan limits still apply. Export produces a UTF-8 CSV that can be imported again unchanged, with cells starting with `=`, `+`, `-` or `@` neutralised so they never run as formulas (*CSV injection*).
- **Job source logos.** Links from LinkedIn, JobStreet, Glints, Indeed and 11 other job boards are recognised, and their logo is shown on the card.
- **Application detail** in three tabs: *Activity* (log interviews and notes next to the timeline, opened first because it is used most), *Details* (salary in rupiah, job link, status, CV sent, and deleting the application) and *Cover letter*. The chosen tab is kept in the address (`?tab=details`), can be switched with the arrow keys, and unsaved input is not lost when switching tabs. The status moves to *Interview* automatically when an interview is scheduled.
- **Interview calendar.** A monthly view of every interview with that month's agenda. Each interview can be added to Google Calendar in one click or downloaded as an `.ics` file (Outlook, Apple Calendar). All upcoming interviews can also be exported at once.
- **Per-user time zone.** The time zone is detected from the browser (WIB, WITA, WIT or any zone in the world) and can be changed in Settings. Interview times in forms, the dashboard, the calendar and reminder emails, including what "today" and "tomorrow" mean, follow that zone, while the database keeps UTC. The shared demo account is locked to WIB.
- **Activity timeline.** Application created, status changed, note added, interview scheduled: everything is logged.
- **Board search and command palette.** Press `/` or `Ctrl`+`K` to open a search box with suggested companies, roles, sources and locations from your cards.
- **A back button that follows where you came from.** The new application form returns to the page the user came from (`?from=/dashboard`, `/jobs`, `/calendar`, …), with the path limited to the same site.

### JobFinder, CV analysis and cover letters

- **JobFinder** (`/jobs`, Plus and Pro; shows *Coming soon* until real openings are in, switched by `JOBFINDER_READY` in [`src/lib/features.ts`](src/lib/features.ts)): a catalogue of sample openings filtered by keyword, 38 provinces, job type, salary range, experience level and platform (JobStreet, Glints, LinkedIn, Indeed). Each opening gets a skill match score against the chosen CV, and can be saved to the board as *Wishlist* or *Applied* in one click without duplicating an existing application. The same catalogue is available (collapsed) under the new application form to fill the form in. The catalogue is **sample data** written in [`src/lib/jobfinder.ts`](src/lib/jobfinder.ts), and the page says so: the company names are made up, salaries are estimates, and there are no posting dates. Every card links to a search for the same role on JobStreet, Glints, LinkedIn or Indeed, so users can find real openings and add them with a link import.
- **CV analysis** on the *CVs* page (Plus and Pro): pick a stored CV or drag in a new PDF, and the skills, summary and matching roles are read from it. PDF text is read with [PDF.js](https://mozilla.github.io/pdf.js/) (through `unpdf`), so compressed PDFs from Word, Google Docs and Canva work too. Scanned CVs that contain only images are reported as such, with no guessed skills. The result is saved to the database when a CV is uploaded or analysed, so the CV page and JobFinder never have to load the PDF again. Files are checked in the browser first (`%PDF-` signature and the 2 MB limit) before upload. Analysis runs only after the user consents to processing, and email addresses and phone numbers are redacted before the text is processed. When Gemini is enabled, the consent text says that the CV text is sent to Google. A PDF uploaded here is only added to the CV list if the user ticks that option (and the plan has room); otherwise it is only analysed. When `GEMINI_API_KEY` is set, the redacted text is sent to Google Gemini; without it, skills are matched locally.
- **AI cover letters** on the application page (Free gets 3 letters a month, Plus and Pro have no monthly limit): pick the CV for that application, the letter's language (Indonesian or English), and optionally paste the job description. Gemini reads the CV text (with email addresses and phone numbers redacted first) and writes a 250–350 word letter that uses only facts from the CV, without inventing experience or numbers. The letter is saved per application and can be edited, copied or downloaded as `.txt`. The chosen CV is also attached to that application. A new CV can be uploaded straight from that tab ("Upload a new CV" next to the CV picker) and is selected right away, without going to the CVs page; when the plan's CV list is full, the link is replaced by a note and a link to the CVs page. A letter is only written after the user consents to sending the CV to Google, and each account is limited to 15 letters an hour so one account cannot use up the Gemini quota. The Free allowance is counted per calendar month in WIB, taken atomically (two simultaneous requests cannot go over the limit), and given back if Gemini fails to write. The card shows what is left; when it runs out, the card says the date it refills. The job description box is filled in from the description stored at import; for applications that have a link but no description, a "Get it from the posting link" button reads it through the same import path (SSRF protection and import limits apply), and JobStreet, which blocks server-side reads, gets a hint to paste the ad instead. This feature needs `GEMINI_API_KEY`; without it, the card explains that AI writing is not enabled yet.

### Insights

- **Dashboard:** an activity calendar of the last few months (one square per day, brighter means busier) next to this week's applications and interviews, followed by total applications, *response rate*, *interview rate*, number of offers, a weekly applications chart and the pipeline breakdown.
- **Which job boards answer you:** response rate, interview rate and offers per job source (LinkedIn, Glints, JobStreet, referrals, company websites and more), recognised from the source field or the job link. Sources with fewer than 5 sent applications are marked "few so far" and not compared. Every plan sees a one-line insight about the best source; the full table is for Plus and Pro.
- **Upcoming interviews** and **follow-up reminders** for *Applied* applications with no news (14 days by default, adjustable per account).
- **Daily reminder email** around 07:00 WIB: today's and tomorrow's interviews, plus applications that have just become due for a follow-up (then repeated once a week, not every day). The email is only sent when there is something to remind about, in the user's language, with a one-click unsubscribe link. It can be turned off or tested from Settings. Reminders are only sent to verified addresses. WhatsApp reminders for Plus and Pro are coming.

### Accounts and security

- **Authentication** with email and password (bcrypt) or **Google** (OAuth + PKCE), using a JWT session in an `httpOnly` cookie.
- **Login throttling.** After 5 failed attempts, an email is locked for 15 minutes. There is also a limit of 20 failures per IP address. Wrong passwords when changing the password or email in Settings count too, so guessing a password through Settings is no easier than on the sign-in page. The counters live in the database, so they hold across many server instances.
- **Breached password check** with [Have I Been Pwned](https://haveibeenpwned.com/Passwords) on sign-up and password change. Only the first 5 characters of the SHA-1 hash are sent (*k-anonymity*). If the service cannot be reached, sign-up still goes ahead.
- **Forgot password.** A reset link is sent by email, valid for 30 minutes and usable once. The form gives the same answer for registered and unregistered emails, so it cannot be used to check who has an account. Requests are limited to 3 per email and 10 per IP address in 15 minutes. Once the new password is saved, the user is signed in and every other session ends.
- **Email verification.** After sign-up, a verification link (valid for 24 hours) is emailed. The account works right away; a banner at the top of the app reminds the user until the email is verified, and the link can be resent once a minute. The database only stores a SHA-256 hash of each token. Links in emails use `APP_URL` (or the Vercel production domain), not request headers, so they cannot be pointed at another site.
- **Google accounts merged safely.** Signing in with Google to an email that already has a password account merges the two. If that password account's email was never verified, its password is removed and all its sessions end, because it could have been created by someone else who signed up with that email.
- **Change email from Settings.** The new email is only used after the confirmation link sent to it is opened (valid for 60 minutes, usable once). Accounts with a password must enter their current password, and wrong guesses count toward the login throttle. The change can be cancelled while it is pending. Afterwards, the old address gets a notice, and reset or verification links sent there stop working.
- **Sign out of all devices.** Every session token carries the user's session version. Bumping that version, with the button in Settings or when the password changes, invalidates every old session at once.
- **Profile and settings:** profile photo (cropped to 256×256 and re-encoded to WebP with `sharp`, or the Google photo), change name, change email, set or change password, and delete the account.
- **Free / Plus / Pro plans** with limits of 30 / 200 / unlimited applications and 3 / unlimited / unlimited AI cover letters a month, shown on the landing page with monthly or yearly billing (save 20%). Prices and limits are set in [`src/lib/plans.ts`](src/lib/plans.ts). Each plan has its own page (`/plans`) listing what it includes. Payments are not available yet, so plans are changed in development mode or with `npm run db:set-plan`.

### User experience

- **English and Indonesian**, plus **light and dark mode**. The choice is kept in a cookie so the server renders the right language and theme straight away, with no flash. Without a choice, the theme follows the system setting.
- **Measured motion:** KPI count-ups, growing charts, job board logos orbiting on the sign-in page, an interactive background that follows the cursor, and a *curtain reveal* footer. All of it stops when the user turns on *reduce motion*.
- **Floating navigation.** On desktop, the menu sits in a pill-shaped header that stays visible and gets slightly more solid as the page scrolls. On phones, it moves to a tab bar at the bottom of the screen so it is easy to reach with one hand.
- **Responsive** from phone to desktop, with no horizontal scrolling on phones.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions) |
| UI | React 19, [Tailwind CSS 4](https://tailwindcss.com), [GSAP](https://gsap.com) |
| Language | TypeScript (strict) |
| Database | PostgreSQL through [Prisma 7](https://www.prisma.io) (`@prisma/adapter-pg`) |
| Validation | [Zod 4](https://zod.dev), run on the server |
| Authentication | `bcryptjs`, JWT with [`jose`](https://github.com/panva/jose), Google OAuth 2.0 + PKCE |
| Images | [`sharp`](https://sharp.pixelplumbing.com) |
| PDF | [`unpdf`](https://github.com/unjs/unpdf) (PDF.js) to read CV text |
| AI (optional) | [Google Gemini API](https://ai.google.dev) for CV analysis and cover letters |
| Testing | [Vitest](https://vitest.dev) for unit tests, [Playwright](https://playwright.dev) for end-to-end tests |
| CI | GitHub Actions: lint, typecheck, unit tests, migrations, build and end-to-end tests |

## Getting started

### Prerequisites

- Node.js 22 or newer
- PostgreSQL. You can use `prisma dev` (nothing to install), Docker, Neon, Supabase or any other provider.

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Start a local Postgres (skip if you already have a database)
npx prisma dev --name applytrack --detach

# 3. Set up the environment
cp .env.example .env    # fill in DATABASE_URL and SESSION_SECRET

# 4. Migrate the database and load the demo data
npm run setup

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Required | Description |
| --- | :---: | --- |
| `DATABASE_URL` | ✓ | PostgreSQL connection string. |
| `SESSION_SECRET` | ✓ | Key that signs session JWTs, at least 32 random characters. |
| `SHADOW_DATABASE_URL` | | Only for `prisma migrate dev` with `prisma dev`. |
| `GOOGLE_CLIENT_ID` | | Client ID for Google sign-in. |
| `GOOGLE_CLIENT_SECRET` | | Client secret for Google sign-in. |
| `APP_URL` | | Public URL of the app, for example `https://applytrack.example.com`. Used for links in emails (reminders, password reset, verification, email change). On Vercel, the production domain is used when this is empty; on other servers it is required in production. |
| `RESEND_API_KEY` | | [Resend](https://resend.com) API key for every email: daily reminders, forgot password, email verification and email change. Without it, emails are printed to the server log in development; in production those emails fail to send, so set it before other people use the app. |
| `EMAIL_FROM` | | Sender address on a domain verified in Resend. |
| `CRON_SECRET` | | Secret for calling `/api/cron/reminders`. |
| `GEMINI_API_KEY` | | [Google AI Studio](https://aistudio.google.com/apikey) API key for CV analysis and cover letters. Without it, skills are matched locally and cover letters are not available. |
| `DEMO_MODE` | | Who can use the demo account `demo@applytrack.dev`. `public` (default): the landing page offers it with the password `demo1234`. `private`: only `DEMO_PASSWORD` opens it and the landing page hides it. `off`: no demo account. Each deploy and the daily `/api/cron/demo` rebuild the account to match. |
| `DEMO_PASSWORD` | | Only read when `DEMO_MODE=private`: a long secret, so only you can sign in to the demo to test. Without it a private demo has no account. A public demo never uses it. |
| `GEMINI_MODEL` | | The Gemini model to use. Defaults to `gemini-3.5-flash-lite`. When Gemini fails (key rejected, model missing, quota used up), the reason shows in the analysis result or on the cover letter card, and is logged on the server with the `[gemini]` prefix. |

Generate a random `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Email (Resend)

1. Create a [Resend](https://resend.com) account, verify your sending domain, then set `RESEND_API_KEY`, `EMAIL_FROM` and `APP_URL`. This is needed for account emails (forgot password, verification, email change) as well as reminders.
2. For daily reminders, also set `CRON_SECRET` to a random string, then call this route once a day at 00:00 UTC (07:00 WIB). On Vercel, `vercel.json` already schedules it; on other servers, use cron:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://applytrack.example.com/api/cron/reminders
```

Each user is marked for that day's date before the email is sent, so a double call never sends twice.

### Sign in with Google (optional)

1. In the [Google Cloud Console](https://console.cloud.google.com), create a project. Then in **Google Auth Platform**, complete *Branding* and choose the **External** audience. While in testing, add your Gmail account as a *test user*.
2. Under **Clients**, create a **Web application** client with the *Authorized redirect URI* `http://localhost:3000/auth/google/callback`. Adjust the port, and add your production URL when you deploy.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`, then restart `npm run dev`.

A Google account is merged automatically with a password account that uses the same email, as long as Google has verified that email.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Builds for production |
| `npm start` | Runs the production build |
| `npm test` | Runs the unit tests |
| `npm run test:watch` | Unit tests in watch mode |
| `npm run test:e2e` | End-to-end tests with Playwright (see [Testing](#testing)) |
| `npm run typecheck` | TypeScript type check |
| `npm run lint` | ESLint |
| `npm run setup` | Migrates the database and loads the demo data |
| `npm run db:migrate` | Creates or runs Prisma migrations |
| `npm run db:seed` | Resets the demo account and its data |
| `npm run db:seed-account -- <email>` | Fills an existing account with sample applications |
| `npm run vercel-build` | Used by Vercel on deploy: runs migrations, resets the demo account to its sample data, then builds. Other accounts are not touched. |
| `npm run db:set-plan -- <email> <FREE|PLUS|PRO>` | Changes an account's plan while payments do not exist yet. Uses `DATABASE_URL`, so point it at the production database to change an account on the live site. |

## Architecture

```
src/
├── app/
│   ├── (auth)/              # /login, /signup, /forgot-password, /reset-password, /email-verified
│   ├── (app)/               # signed-in pages: dashboard, board, jobs, calendar, resumes, applications, plans, profile, settings
│   ├── auth/google/         # Google sign-in route handlers (redirect + callback)
│   ├── verify-email/        # email verification link route handler
│   ├── confirm-email-change/ # new email confirmation link route handler
│   └── page.tsx             # landing page
├── actions/                 # Server Actions, the only path for changing data
├── components/              # UI components (board, forms, avatar, ...)
│   └── landing/             # landing page components
├── i18n/                    # EN/ID dictionaries and language helpers
├── lib/
│   ├── domain.ts            # pure business logic: stats, follow-ups, card order
│   ├── validation.ts        # Zod schemas for every input
│   ├── plans.ts             # account plans and their limits
│   ├── source-insights.ts   # per job board stats (pure, easy to test)
│   ├── resumes.ts           # PDF checks, download names, per-CV stats
│   ├── jobfinder.ts         # sample job catalogue, filters, skills from CV text, personal data redaction
│   ├── pdf-text.ts          # reads PDF text (PDF.js through unpdf)
│   ├── base64-polyfill.ts   # spec-compliant base64 for Uint8Array, installed before PDF.js (see Design decisions)
│   ├── gemini.ts            # a single Google Gemini call, used by CV analysis and cover letters
│   ├── cover-letter.ts      # cover letter prompt and output cleanup (pure, easy to test)
│   ├── resume-profile.ts    # stores and reads the analysis result per CV
│   ├── activity-heatmap.ts  # dashboard activity calendar (pure, easy to test)
│   ├── calendar.ts          # interview calendar, .ics files and Google Calendar links (pure, easy to test)
│   ├── interviews.ts        # loads interviews for the calendar and .ics export
│   ├── time-zone.ts         # times and dates in the user's time zone (pure, easy to test)
│   ├── csv.ts               # reads and writes CSV (RFC 4180)
│   ├── application-csv.ts   # CSV import and export of applications: column matching, value cleanup
│   ├── job-sources.ts       # recognises job boards from job URLs
│   ├── job-import.ts        # reads job details and descriptions from HTML (JSON-LD, og:title) or pasted text
│   ├── job-fetch.ts         # fetches job pages safely (anti-SSRF, retries)
│   ├── net.ts               # private/local address checks
│   ├── bookmarklet.ts       # Save to Atra bookmarklet code
│   ├── return-to.ts         # safe destination after sign-in (?next=)
│   ├── token.ts             # session JWTs and unsubscribe links
│   ├── auth-token.ts        # one-time link rules: random token, hash, expiry (pure, easy to test)
│   ├── auth-token-store.ts  # stores, checks and uses link tokens in the database
│   ├── auth-emails.ts       # content of the password reset, verification and email change emails
│   ├── auth-mail.ts         # sends the password reset, verification and email change emails
│   ├── reminders.ts         # reminder email content and schedule (pure, easy to test)
│   ├── reminder-run.ts      # sends the daily reminders and test emails
│   ├── mailer.ts            # sends email through Resend
│   ├── session.ts           # reads/writes the session cookie
│   ├── rate-limit.ts        # login throttling rules (pure, easy to test)
│   ├── login-throttle.ts    # failed login counters in the database
│   ├── pwned.ts             # breached password check (Have I Been Pwned, k-anonymity)
│   ├── google-oauth.ts      # Google OAuth + PKCE, ID token verification
│   ├── avatar.ts            # profile photo processing with sharp (256×256 WebP)
│   ├── avatar-url.ts        # profile photo URL: upload, Google photo, or none
│   ├── cron-auth.ts         # CRON_SECRET check for /api/cron routes
│   ├── demo.ts              # shared demo account and the actions locked for it
│   ├── dal.ts               # Data Access Layer: session → user, ownership checks
│   └── db.ts                # Prisma client
└── proxy.ts                 # fast cookie-based redirects (Next.js 16 Proxy)
prisma/
├── schema.prisma            # User, Avatar, Application, Activity, CoverLetter, Resume, ResumeFile, AuthToken, LoginThrottle
├── migrations/
├── seed.ts                  # resets the demo account (npm run db:seed)
├── demo-data.ts             # sample applications and CVs for the demo account
├── seed-account.ts          # fills an existing account with sample data
└── set-plan.ts              # changes an account's plan (npm run db:set-plan)
```

### Design decisions

- **Business logic kept apart from the framework.** `lib/domain.ts` imports neither Next.js nor Prisma, so it can be unit-tested directly. `moveCard` runs in the browser for optimistic updates and on the server inside a database transaction, so the card order on screen always matches what is stored.
- **Layered authorisation.** `proxy.ts` only does fast cookie-based redirects. The real checks live in the Data Access Layer (`requireUser`, `assertOwned`). Every query is filtered by `userId`, so another user's data returns a 404.
- **Validation on the server.** Every input is parsed with Zod in a Server Action. Job links are limited to `http(s)` to block `javascript:` links. When validation fails, what the user typed is sent back to the form.
- **No account leaks.** An unknown email and a wrong password give the same message.
- **Revocable sessions without a sessions table.** JWTs stay *stateless*, but the DAL already loads the user on every request. Comparing the `sessionVersion` in the token with the one in the database adds no query, and is enough to revoke every session at once.
- **Our own base64 polyfill before PDF.js.** PDF.js installs its own `Uint8Array.fromBase64`/`toBase64` that ignore the `base64url` option, yet `jose` uses those functions to verify Google tokens and sign sessions. `base64-polyfill.ts` loads first with a spec-compliant version, and a unit test checks that sessions stay valid after a PDF is read.
- **Dynamic rendering per request.** Almost every page depends on the user's session, so Cache Components are turned off for simplicity without giving up speed.

## Testing

```bash
npm test
```

The unit tests cover:

- Dashboard stats and weekly grouping
- Follow-up rules
- Moving and ordering board cards (between columns, within a column, out-of-range indexes)
- Form validation (empty fields, number/date conversion, salary ranges, `javascript:` links)
- Session tokens (round trip, wrong secret, expired or tampered tokens, weak secrets, old tokens without a version)
- Reset, verification and email change links (random tokens, only hashes stored, expiry, resend cooldown) and their emails (links in HTML and text, escaped names, a notice to the old address without links)
- Login throttling (failure limit, lock duration, new time window) and the breached password check (only the hash prefix is sent, fail-open)
- Google sign-in (authorisation URL with state/nonce/PKCE, transaction cookie, redirect URI)
- Job import (JSON-LD, page titles, salary conversion, job descriptions from HTML and from pasted JobStreet pages) and blocking of private addresses
- Job source recognition, account plans (including the monthly cover letter allowance in WIB) and EN/ID dictionary completeness
- Pasted JobStreet pages, reminder schedule (WIB days, weekly follow-ups), email content and unsubscribe links
- Job board insights, CV file checks, safe download names and per-account import limits
- Activity calendar (weeks start on Monday, user time zone, longest streak)
- JobFinder: job filters, skill match scores, search links per job board, and email and phone redaction
- Cover letters: prompt content (job data, language, no invented facts, instructions inside the CV ignored), markdown and placeholder cleanup, and safe download file names
- Reading compressed PDF text, no guessed skills for CVs without text, and broken stored profiles treated as not analysed

End-to-end tests (Playwright, using the installed Chrome):

```bash
npm run test:e2e
```

This starts `next dev` on port 3100 if no server is running, then tests real flows in the browser:

- sign up, sign out, and return to the original page after signing in;
- forgot password: the same answer for any email, a one-time link, and the old password stops working;
- email verification: the banner until the link is opened, the resend cooldown, and the link works once;
- email change: a wrong password is rejected, the old email stays in use until the link is opened, the link works once, the change can be cancelled, then sign in with the new email;
- JobFinder: the sample openings label, search links to job boards, and saving to the board without a fake job link;
- CV analysis: an uploaded file is only saved when the box is ticked;
- cover letters: the Free allowance left and the view when it runs out (when Gemini is enabled), the notice when Gemini is not enabled, then editing, saving and downloading a letter;
- uploading a CV from the cover letter tab: the new CV is selected right away, and the Free plan's CV limit still applies;
- wrong passwords and `?next=` pointing to another site;
- protected pages, the cron route and fake unsubscribe links;
- adding, editing and validating applications;
- moving cards on the phone board;
- pasted JobStreet pages (including the job description being saved) and blocking internal addresses;
- settings and the reminder test email;
- the Free version of the job board insights;
- uploading, attaching, downloading, limiting and deleting CVs.

Each test uses a new `e2e-…@example.test` account, which is deleted after the test finishes.

Every push to `main` and every pull request runs lint, typecheck, unit tests, migrations, the build and the end-to-end tests on GitHub Actions with PostgreSQL 17.

## Roadmap

- [x] Forgot password and email verification
- [x] Email change with confirmation to the new address
- [x] AI cover letters from the chosen CV
- [ ] Download all account data (applications, notes, CVs)
- [ ] WhatsApp reminders (Plus and Pro)
- [ ] Payments for the Plus and Pro plans
