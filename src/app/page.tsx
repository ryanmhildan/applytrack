import type { Metadata } from "next";
import Link from "next/link";
import { FOLLOW_UP_AFTER_DAYS, STATUSES, STATUS_META } from "@/lib/domain";
import { Icon, type IconName } from "@/components/landing/icons";
import { ProductPreview } from "@/components/landing/product-preview";

export const metadata: Metadata = {
  title: { absolute: "ApplyTrack — Lacak lamaran kerja tanpa spreadsheet" },
};

const NAV = [
  { href: "#fitur", label: "Fitur" },
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#harga", label: "Harga" },
  { href: "#faq", label: "FAQ" },
];

const SOURCES = ["LinkedIn", "Glints", "JobStreet", "Kalibrr", "Website perusahaan", "Referral teman"];

const FEATURES: { icon: IconName; title: string; body: string; tone: string }[] = [
  {
    icon: "chart",
    title: "Dashboard yang jujur",
    body: "Response rate, interview rate, dan offer rate dihitung otomatis. Kamu tahu apa yang berhasil, bukan menebak.",
    tone: "bg-status-applied-soft text-status-applied-ink",
  },
  {
    icon: "bell",
    title: "Tahu kapan harus follow-up",
    body: `Lamaran berstatus Applied tanpa kabar lebih dari ${FOLLOW_UP_AFTER_DAYS} hari langsung muncul di dashboard.`,
    tone: "bg-accent-soft text-accent-ink",
  },
  {
    icon: "calendar",
    title: "Jadwal interview terkumpul",
    body: "Catat HR screening sampai user interview. Yang paling dekat selalu tampil paling atas.",
    tone: "bg-status-interview-soft text-status-interview-ink",
  },
  {
    icon: "timeline",
    title: "Timeline tiap lamaran",
    body: "Setiap perubahan status dan catatan tersimpan berurutan, jadi kamu siap sebelum dipanggil lagi.",
    tone: "bg-status-offer-soft text-status-offer-ink",
  },
  {
    icon: "search",
    title: "Cari dalam sekejap",
    body: "Ketik nama perusahaan, posisi, atau lokasi, dan board langsung menyaring kartunya.",
    tone: "bg-status-wishlist-soft text-status-wishlist-ink",
  },
];

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: "plus", title: "Simpan lowongan", body: "Tempel nama perusahaan, posisi, link, dan kisaran gaji. Cukup 30 detik." },
  { icon: "move", title: "Geser saat ada kabar", body: "Dipanggil interview? Seret kartunya ke kolom berikutnya. Timeline tercatat otomatis." },
  { icon: "trend", title: "Lihat polanya", body: "Dashboard menunjukkan sumber dan tahap mana yang paling sering membuahkan hasil." },
];

const COMPARE = {
  before: [
    "Kolom status diketik manual dan sering lupa diubah",
    "Jadwal interview tercecer di chat dan email",
    "Tidak sadar sudah 3 minggu belum ada kabar",
    "Tidak tahu berapa persen lamaran yang dibalas",
  ],
  after: [
    "Status berubah cukup dengan menggeser kartu",
    "Semua jadwal interview di satu daftar",
    "Pengingat follow-up muncul sendiri",
    "Response & interview rate dihitung otomatis",
  ],
};

const PLAN_FEATURES = [
  "Lamaran tanpa batas",
  "Board kanban drag & drop",
  "Dashboard & statistik lengkap",
  "Jadwal interview & catatan",
  "Pengingat follow-up di dashboard",
  "Nyaman di HP maupun laptop",
];

const FAQ = [
  {
    q: "Apakah ApplyTrack benar-benar gratis?",
    a: "Ya. Selama masa beta semua fitur bisa dipakai tanpa biaya dan tanpa kartu kredit.",
  },
  {
    q: "Apa bedanya dengan spreadsheet biasa?",
    a: "Spreadsheet hanya menyimpan data. ApplyTrack menggerakkan datanya: status berubah dengan sekali geser, jadwal interview terkumpul, dan lamaran yang perlu di-follow-up muncul sendiri di dashboard.",
  },
  {
    q: "Apakah data lamaran saya aman?",
    a: "Setiap akun hanya bisa melihat datanya sendiri, dan password disimpan dalam bentuk hash, bukan teks asli.",
  },
  {
    q: "Bisa dipakai di HP?",
    a: "Bisa. Tampilan menyesuaikan layar, jadi kamu bisa mencatat kabar terbaru langsung setelah keluar dari ruang interview.",
  },
  {
    q: "Boleh coba dulu sebelum daftar?",
    a: "Tentu. Masuk dengan akun demo untuk melihat board dan dashboard yang sudah berisi contoh data.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Sources />
        <Compare />
        <Features />
        <HowItWorks />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-ink-strong">
      <span className="flex size-7 items-center justify-center rounded-lg bg-accent text-on-ink shadow-soft">
        <Icon name="kanban" className="size-4" />
      </span>
      ApplyTrack
    </Link>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-page/75 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-8 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Navigasi halaman" className="hidden gap-1 text-sm md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="rounded-lg px-3 py-1.5 text-ink-secondary transition hover:bg-surface-muted hover:text-ink-strong">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition hover:bg-surface-muted hover:text-ink-strong">
            Masuk
          </Link>
          <Link href="/signup" className="btn-primary">Daftar gratis</Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative">
      {/* Faint grid that fades out toward the edges */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-line)_1px,transparent_1px)] bg-[size:44px_44px] opacity-60 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,black,transparent)]"
      />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:pb-28 lg:pt-20">
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent-soft px-3 py-1 text-xs font-medium text-accent-ink">
            <Icon name="sparkle" className="size-3.5" />
            Gratis selama masa beta
          </span>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-ink-strong sm:text-5xl lg:text-[3.5rem]">
            Semua lamaran kerjamu,{" "}
            <span className="relative whitespace-nowrap text-accent">
              rapi di satu tempat.
              <svg aria-hidden viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-accent/35">
                <path d="M2 9c60-6 140-8 296-3" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-secondary">
            Tinggalkan spreadsheet yang berantakan. Geser kartu saat ada kemajuan, catat jadwal interview,
            dan tahu persis lamaran mana yang perlu di-follow-up.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-primary px-5 py-3 text-base">
              Mulai gratis <Icon name="arrowRight" className="size-4" />
            </Link>
            <Link href="/login" className="btn-ghost px-5 py-3 text-base">Coba akun demo</Link>
          </div>
          <p className="mt-4 text-xs text-ink-muted">
            Akun demo: <code className="rounded bg-surface-muted px-1 py-0.5">demo@applytrack.dev</code> /{" "}
            <code className="rounded bg-surface-muted px-1 py-0.5">demo1234</code>
          </p>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-secondary">
            {[
              ["check", "Tanpa kartu kredit"],
              ["device", "Nyaman di HP & laptop"],
              ["shield", "Data hanya milikmu"],
            ].map(([icon, label]) => (
              <li key={label} className="flex items-center gap-2">
                <Icon name={icon as IconName} className="size-4 text-accent" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="animate-rise [animation-delay:150ms]">
          <ProductPreview />
        </div>
      </div>
    </section>
  );
}

function Sources() {
  return (
    <section className="border-y border-line/70 bg-surface/60">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-4 px-4 py-8 sm:px-6 md:flex-row md:gap-8">
        <p className="shrink-0 text-sm font-medium text-ink-muted">Lacak lowongan dari mana pun:</p>
        <ul className="flex flex-wrap justify-center gap-2 md:justify-start">
          {SOURCES.map((s) => (
            <li key={s} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink-secondary">
              {s}
            </li>
          ))}
        </ul>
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

function Compare() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
      <SectionHeading
        eyebrow="Kenapa ApplyTrack"
        title="Cari kerja sudah cukup melelahkan."
        body="Jangan ditambah dengan mengurus spreadsheet. Bedanya terasa sejak minggu pertama."
      />
      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface-muted/60 p-7">
          <p className="font-semibold text-ink-secondary">Dengan spreadsheet</p>
          <ul className="mt-5 space-y-4">
            {COMPARE.before.map((t) => (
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
          <p className="font-semibold text-accent-ink">Dengan ApplyTrack</p>
          <ul className="mt-5 space-y-4">
            {COMPARE.after.map((t) => (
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

function Features() {
  return (
    <section id="fitur" className="bg-surface/50 py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Fitur"
          title="Semua yang kamu butuhkan, tanpa yang tidak perlu."
          body="Dibuat khusus untuk satu pekerjaan: membantumu mendapat offer."
        />

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {/* Highlight: the board */}
          <div className="card group relative overflow-hidden p-7 md:col-span-2 md:row-span-2">
            <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-on-ink shadow-soft">
              <Icon name="kanban" />
            </span>
            <h3 className="mt-5 text-xl font-semibold tracking-tight text-ink-strong">Board kanban, dari Wishlist sampai Offer</h3>
            <p className="mt-2 max-w-lg leading-relaxed text-ink-secondary">
              Lihat seluruh perjalanan cari kerjamu dalam satu layar. Seret kartu ke kolom berikutnya
              begitu ada kabar, dan urutkan sesuai prioritasmu.
            </p>
            <div aria-hidden className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {STATUSES.map((s, i) => (
                <div key={s} className={`rounded-xl bg-surface-muted p-2 ${i > 2 ? "hidden sm:block" : ""}`}>
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-ink-strong">
                    <span className={`size-2 rounded-full ${STATUS_META[s].dot}`} />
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

          {FEATURES.map((f) => (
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

function HowItWorks() {
  return (
    <section id="cara-kerja" className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
      <SectionHeading eyebrow="Cara kerja" title="Mulai dalam tiga langkah." />
      <ol className="relative mt-14 grid gap-8 md:grid-cols-3">
        <div aria-hidden className="absolute left-[16%] right-[16%] top-7 hidden border-t-2 border-dashed border-line-strong md:block" />
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative text-center">
            <span className="relative mx-auto flex size-14 items-center justify-center rounded-2xl border border-line bg-surface text-accent shadow-soft">
              <Icon name={s.icon} className="size-6" />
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

function Pricing() {
  return (
    <section id="harga" className="bg-surface/50 py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <SectionHeading eyebrow="Harga" title="Gratis selama masa beta." body="Semua fitur terbuka. Tanpa kartu kredit, tanpa batas jumlah lamaran." />
        <div className="relative mx-auto mt-14 max-w-md">
          <div aria-hidden className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/20 to-status-applied/10 blur-2xl" />
          <div className="card p-8">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-ink-strong">Beta</p>
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-ink">Semua fitur</span>
            </div>
            <p className="mt-4 flex items-baseline gap-1">
              <span className="text-5xl font-semibold tracking-tight text-ink-strong">Rp0</span>
              <span className="text-ink-muted">/ bulan</span>
            </p>
            <ul className="mt-7 space-y-3">
              {PLAN_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-3 text-ink">
                  <Icon name="check" className="size-4 shrink-0 text-accent" />
                  {f}
                </li>
              ))}
            </ul>
            <Link href="/signup" className="btn-primary mt-8 w-full py-3 text-base">
              Buat akun gratis <Icon name="arrowRight" className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="mx-auto w-full max-w-3xl px-4 py-24 sm:px-6">
      <SectionHeading eyebrow="FAQ" title="Pertanyaan yang sering muncul." />
      <div className="mt-12 space-y-3">
        {FAQ.map((f) => (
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

function FinalCta() {
  return (
    <section className="px-4 pb-24 sm:px-6">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-ink-strong px-6 py-16 text-center shadow-lift sm:px-12 sm:py-20">
        <div aria-hidden className="absolute -left-20 -top-24 size-72 rounded-full bg-accent/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 -right-16 size-72 rounded-full bg-status-applied/25 blur-3xl" />
        <div className="relative">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight text-on-ink sm:text-4xl">
            Offer berikutnya dimulai dari lamaran yang tercatat rapi.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-on-ink/75">
            Buat akun dalam satu menit, lalu pindahkan lamaran pertamamu ke board.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="btn bg-on-ink px-5 py-3 text-base text-ink-strong hover:bg-accent-soft">
              Mulai gratis <Icon name="arrowRight" className="size-4" />
            </Link>
            <Link href="/login" className="btn border border-on-ink/25 px-5 py-3 text-base text-on-ink hover:bg-on-ink/10">
              Masuk
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-line/70">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-ink-muted sm:flex-row sm:px-6">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="hidden sm:inline">· Lacak lamaran, raih offer.</span>
        </div>
        <nav aria-label="Tautan footer" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="transition hover:text-ink-strong">{n.label}</a>
          ))}
          <Link href="/login" className="transition hover:text-ink-strong">Masuk</Link>
        </nav>
        <p>© {new Date().getFullYear()} ApplyTrack</p>
      </div>
    </footer>
  );
}
