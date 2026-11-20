// Seeds a demo account with realistic data: npm run db:seed
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { resetDemoAccount } from "./demo-data";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const count = await resetDemoAccount(db);
  console.log(`Seeded demo user with ${count} applications.`);
}

main().finally(() => db.$disconnect());
