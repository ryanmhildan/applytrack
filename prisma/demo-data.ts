// Realistic sample applications, shared by the demo seed (seed.ts) and by
// seed-account.ts, which fills an existing account with the same data.
import bcrypt from "bcryptjs";
import type { PrismaClient, Status } from "../src/generated/prisma/client";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../src/lib/demo";

const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
// `hour` is Jakarta time (UTC+7), whatever time zone the seed runs in.
const daysFromNow = (n: number, hour = 10) => {
  const d = new Date(Date.now() + 7 * 3_600_000 + n * DAY);
  d.setUTCHours(hour - 7, 0, 0, 0);
  return d;
};

type Seed = {
  company: string;
  role: string;
  location: string;
  source: string;
  status: Status;
  applied?: number; // days ago
  stale?: boolean; // last touched long ago -> shows up as "needs follow-up"
  salary?: [number, number];
  interview?: { label: string; inDays: number };
  note?: string;
  cv?: CvKey; // CV version sent with it
};

type CvKey = "backend" | "fullstack";

/** Two CV versions for the demo, as tiny one-page PDFs. */
const DEMO_RESUMES: Record<CvKey, { name: string; fileName: string; lines: string[] }> = {
  backend: {
    name: "CV Backend (Go)",
    fileName: "CV_Demo_Backend.pdf",
    lines: [
      "Demo - Backend Engineer",
      "3 years building payment and logistics APIs.",
      "Skills: Go, PostgreSQL, Redis, Docker, Kubernetes, REST API, Microservices.",
      "S1 Teknik Informatika.",
    ],
  },
  fullstack: {
    name: "CV Full-stack",
    fileName: "CV_Demo_Fullstack.pdf",
    lines: [
      "Demo - Full-stack Engineer",
      "2 years shipping web products for startups.",
      "Skills: React, TypeScript, Next.js, Tailwind CSS, Node.js, PostgreSQL.",
      "S1 Sistem Informasi.",
    ],
  },
};

/** A minimal valid one-page PDF with a few lines of text (correct xref offsets, opens in any viewer). */
function tinyPdf(lines: string[]) {
  const [title, ...rest] = lines;
  const content = `BT /F1 24 Tf 72 760 Td (${title}) Tj /F1 12 Tf 0 -36 Td 18 TL ${rest.map((l) => `(${l}) Tj T*`).join(" ")} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

export const DEMO_APPLICATIONS: Seed[] = [
  { company: "Nusantara Commerce", role: "Backend Engineer", location: "Jakarta", source: "LinkedIn", status: "INTERVIEW", cv: "backend", applied: 20, salary: [15_000_000, 22_000_000], interview: { label: "Technical interview", inDays: 2 }, note: "Recruiter bilang tech stack-nya Go + PostgreSQL. Siapkan studi kasus desain API." },
  { company: "Ojekin", role: "Software Engineer, Payments", location: "Jakarta · Hybrid", source: "Referral", status: "OFFER", cv: "backend", applied: 35, salary: [18_000_000, 25_000_000], note: "Offer diterima lewat email, batas jawab Jumat depan." },
  { company: "Jelajah Travel", role: "Frontend Engineer", location: "Tangerang", source: "Website", status: "APPLIED", applied: 25, stale: true },
  { company: "Bayarin", role: "Full-stack Engineer", location: "Remote", source: "Glints", status: "APPLIED", cv: "fullstack", applied: 6 },
  { company: "Lapak Kita", role: "Software Engineer", location: "Jakarta", source: "LinkedIn", status: "REJECTED", cv: "fullstack", applied: 40 },
  { company: "Belajar.id", role: "Mobile Engineer (Flutter)", location: "Jakarta", source: "JobStreet", status: "APPLIED", applied: 17, stale: true },
  { company: "Kantorku", role: "Backend Engineer (Go)", location: "Yogyakarta · Hybrid", source: "LinkedIn", status: "INTERVIEW", cv: "backend", applied: 12, interview: { label: "HR screening", inDays: 5 } },
  { company: "Gotong Royong", role: "Software Engineer", location: "Remote", source: "Website", status: "WISHLIST" },
  { company: "Tambak Pintar", role: "Platform Engineer", location: "Bandung", source: "Kalibrr", status: "WISHLIST" },
  { company: "Transferin", role: "Backend Engineer", location: "Jakarta", source: "Referral", status: "APPLIED", applied: 3 },
  { company: "Belanja Hemat", role: "Software Development Engineer", location: "Jakarta", source: "LinkedIn", status: "REJECTED", cv: "fullstack", applied: 28 },
  { company: "Sehatku", role: "Data Engineer", location: "Surabaya", source: "Indeed", status: "APPLIED", applied: 9, salary: [12_000_000, 17_000_000] },
  { company: "Kopi Kenangan Rasa", role: "DevOps Engineer", location: "Jakarta", source: "Dealls", status: "INTERVIEW", applied: 15, interview: { label: "User interview", inDays: 8 } },
  { company: "Panen Raya", role: "Junior Web Developer", location: "Malang · Remote", source: "KitaLulus", status: "WISHLIST" },
  { company: "Kasir Kilat", role: "Backend Engineer", location: "Jakarta", source: "Glints", status: "INTERVIEW", cv: "backend", applied: 14, interview: { label: "Technical test", inDays: 3 } },
  { company: "Antar Cepat", role: "Software Engineer", location: "Bekasi", source: "Glints", status: "INTERVIEW", cv: "backend", applied: 19 },
  { company: "Sawit Digital", role: "Full-stack Developer", location: "Medan · Remote", source: "Glints", status: "REJECTED", cv: "fullstack", applied: 26 },
  { company: "Teman Belajar", role: "Backend Developer", location: "Jakarta", source: "Glints", status: "APPLIED", cv: "backend", applied: 4 },
  { company: "Cuan Finansial", role: "Software Engineer", location: "Jakarta", source: "LinkedIn", status: "APPLIED", cv: "fullstack", applied: 8 },
  { company: "Logistik Nusantara", role: "Backend Engineer", location: "Surabaya", source: "LinkedIn", status: "APPLIED", cv: "backend", applied: 11 },
  { company: "Klinik Online", role: "Full-stack Engineer", location: "Remote", source: "LinkedIn", status: "APPLIED", cv: "fullstack", applied: 16 },
  { company: "Properti Kita", role: "Web Developer", location: "Tangerang", source: "LinkedIn", status: "APPLIED", cv: "fullstack", applied: 22 },
  { company: "Rumah Pintar", role: "QA Automation Engineer", location: "Bandung", source: "Tech in Asia", status: "REJECTED", applied: 33 },
];

/** Inserts DEMO_APPLICATIONS (with activities) for `userId`, after any cards already in each column. */
export async function insertDemoApplications(db: PrismaClient, userId: string) {
  const existing = await db.application.groupBy({ by: ["status"], where: { userId }, _max: { position: true } });
  const positions: Partial<Record<Status, number>> = Object.fromEntries(
    existing.map((e) => [e.status, e._max.position ?? -1]),
  );

  // CV versions, unless the account already keeps its own.
  const resumeIds: Partial<Record<CvKey, string>> = {};
  if ((await db.resume.count({ where: { userId } })) === 0) {
    for (const [key, cv] of Object.entries(DEMO_RESUMES) as [CvKey, (typeof DEMO_RESUMES)[CvKey]][]) {
      const data = tinyPdf(cv.lines);
      const resume = await db.resume.create({
        data: { userId, name: cv.name, fileName: cv.fileName, size: data.length, file: { create: { data } } },
        select: { id: true },
      });
      resumeIds[key] = resume.id;
    }
  }

  for (const s of DEMO_APPLICATIONS) {
    const appliedAt = s.applied != null ? daysAgo(s.applied) : null;
    const position = (positions[s.status] = (positions[s.status] ?? -1) + 1);
    const activities: { type: "CREATED" | "STATUS_CHANGED" | "NOTE"; message: string; createdAt: Date }[] = [
      { type: "CREATED", message: "Wishlist", createdAt: appliedAt ?? daysAgo(2) },
    ];
    if (s.status !== "WISHLIST" && appliedAt) {
      activities.push({ type: "STATUS_CHANGED", message: "Wishlist → Applied", createdAt: appliedAt });
    }
    // Companies answer after a few days to two weeks, so CV stats have reply times to show.
    if (s.status === "REJECTED") {
      activities.push({ type: "STATUS_CHANGED", message: "Applied → Rejected", createdAt: daysAgo(s.applied! - 10) });
    }
    if ((s.status === "INTERVIEW" || s.status === "OFFER") && appliedAt) {
      activities.push({ type: "STATUS_CHANGED", message: "Applied → Interview", createdAt: daysAgo(s.applied! - Math.min(s.applied! - 1, 3 + (s.applied! % 5))) });
    }
    if (s.status === "OFFER") {
      activities.push({ type: "STATUS_CHANGED", message: "Interview → Offer", createdAt: daysAgo(4) });
    }
    if (s.note) activities.push({ type: "NOTE", message: s.note, createdAt: daysAgo(1) });

    const app = await db.application.create({
      data: {
        userId,
        company: s.company,
        role: s.role,
        location: s.location,
        source: s.source,
        status: s.status,
        position,
        appliedAt,
        salaryMin: s.salary?.[0],
        salaryMax: s.salary?.[1],
        resumeId: s.cv ? resumeIds[s.cv] : undefined,
        activities: { create: activities },
      },
    });

    if (s.interview) {
      await db.activity.create({
        data: {
          applicationId: app.id,
          type: "INTERVIEW",
          message: s.interview.label,
          scheduledAt: daysFromNow(s.interview.inDays),
        },
      });
    }
    // Explicit values override @updatedAt, so stale items look untouched.
    if (s.stale && appliedAt) {
      await db.application.update({ where: { id: app.id }, data: { updatedAt: appliedAt } });
    }
  }
  return DEMO_APPLICATIONS.length;
}

/**
 * Deletes and recreates the shared demo account with fresh sample data (dates
 * relative to today). Used by `npm run db:seed` and the daily cron on Vercel.
 */
export async function resetDemoAccount(db: PrismaClient) {
  await db.user.deleteMany({ where: { email: DEMO_EMAIL } });
  const user = await db.user.create({
    data: {
      name: "Demo",
      email: DEMO_EMAIL,
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
      // Plus, so the demo shows every feature (full job board insights, CV stats).
      plan: "PLUS",
      // Not a real inbox.
      emailReminders: false,
    },
  });
  return insertDemoApplications(db, user.id);
}
