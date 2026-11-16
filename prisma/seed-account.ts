// Adds the sample applications to an existing account, e.g. one created with
// Google sign-in:  npm run db:seed-account -- you@gmail.com
// Refuses if the account already has applications, unless --force is passed.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { insertDemoApplications } from "./demo-data";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const args = process.argv.slice(2);
  const email = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run db:seed-account -- <email> [--force]");

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, name: true, _count: { select: { applications: true } } },
  });
  if (!user) throw new Error(`No account with email ${email}. Sign up first.`);
  if (user._count.applications > 0 && !args.includes("--force")) {
    throw new Error(`${user.name} already has ${user._count.applications} applications. Pass --force to add more anyway.`);
  }

  const count = await insertDemoApplications(db, user.id);
  console.log(`Added ${count} sample applications to ${user.name}.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
