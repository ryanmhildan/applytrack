// Seeds a demo account with realistic data: npm run db:seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient, type Status } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }),
});

const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
const daysFromNow = (n: number, hour = 10) => {
  const d = new Date(Date.now() + n * DAY);
  d.setHours(hour, 0, 0, 0);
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
};

const seeds: Seed[] = [
  { company: "Nusantara Commerce", role: "Backend Engineer", location: "Jakarta", source: "LinkedIn", status: "INTERVIEW", applied: 20, salary: [15_000_000, 22_000_000], interview: { label: "Technical interview", inDays: 2 } },
  { company: "Ojekin", role: "Software Engineer, Payments", location: "Jakarta · Hybrid", source: "Referral", status: "OFFER", applied: 35, salary: [18_000_000, 25_000_000] },
  { company: "Jelajah Travel", role: "Frontend Engineer", location: "Tangerang", source: "Website", status: "APPLIED", applied: 25, stale: true },
  { company: "Bayarin", role: "Full-stack Engineer", location: "Remote", source: "Glints", status: "APPLIED", applied: 6 },
  { company: "Lapak Kita", role: "Software Engineer", location: "Jakarta", source: "LinkedIn", status: "REJECTED", applied: 40 },
  { company: "Belajar.id", role: "Mobile Engineer (Flutter)", location: "Jakarta", source: "JobStreet", status: "APPLIED", applied: 17, stale: true },
  { company: "Kantorku", role: "Backend Engineer (Go)", location: "Yogyakarta · Hybrid", source: "LinkedIn", status: "INTERVIEW", applied: 12, interview: { label: "HR screening", inDays: 5 } },
  { company: "Gotong Royong", role: "Software Engineer", location: "Remote", source: "Website", status: "WISHLIST" },
  { company: "Tambak Pintar", role: "Platform Engineer", location: "Bandung", source: "Kalibrr", status: "WISHLIST" },
  { company: "Transferin", role: "Backend Engineer", location: "Jakarta", source: "Referral", status: "APPLIED", applied: 3 },
  { company: "Belanja Hemat", role: "Software Development Engineer", location: "Jakarta", source: "LinkedIn", status: "REJECTED", applied: 28 },
];

async function main() {
  await db.user.deleteMany({ where: { email: "demo@applytrack.dev" } });
  const user = await db.user.create({
    data: {
      name: "Demo",
      email: "demo@applytrack.dev",
      passwordHash: await bcrypt.hash("demo1234", 10),
    },
  });

  const positions: Partial<Record<Status, number>> = {};
  for (const s of seeds) {
    const appliedAt = s.applied != null ? daysAgo(s.applied) : null;
    const position = (positions[s.status] = (positions[s.status] ?? -1) + 1);
    const activities: { type: "CREATED" | "STATUS_CHANGED"; message: string; createdAt: Date }[] = [{ type: "CREATED", message: "Ditambahkan ke Wishlist", createdAt: appliedAt ?? daysAgo(2) }];
    if (s.status !== "WISHLIST" && appliedAt) {
      activities.push({ type: "STATUS_CHANGED", message: "Wishlist → Applied", createdAt: appliedAt });
    }
    if (s.status === "REJECTED") {
      activities.push({ type: "STATUS_CHANGED", message: "Applied → Rejected", createdAt: daysAgo(s.applied! - 10) });
    }

    const app = await db.application.create({
      data: {
        userId: user.id,
        company: s.company,
        role: s.role,
        location: s.location,
        source: s.source,
        status: s.status,
        position,
        appliedAt,
        salaryMin: s.salary?.[0],
        salaryMax: s.salary?.[1],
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

  console.log(`Seeded demo user with ${seeds.length} applications.`);
}

main().finally(() => db.$disconnect());
