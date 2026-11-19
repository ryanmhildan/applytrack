// Seeds a demo account with realistic data: npm run db:seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { insertDemoApplications } from "./demo-data";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  await db.user.deleteMany({ where: { email: "demo@applytrack.dev" } });
  const user = await db.user.create({
    data: {
      name: "Demo",
      email: "demo@applytrack.dev",
      passwordHash: await bcrypt.hash("demo1234", 10),
      // Plus, so the demo shows every feature (full job board insights, CV stats).
      plan: "PLUS",
    },
  });

  const count = await insertDemoApplications(db, user.id);
  console.log(`Seeded demo user with ${count} applications.`);
}

main().finally(() => db.$disconnect());
