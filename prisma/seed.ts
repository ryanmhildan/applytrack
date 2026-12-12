// Resets the demo account with realistic data: npm run db:seed. Its password comes
// from demoPassword() (src/lib/demo.ts): demo1234 locally, DEMO_PASSWORD on the
// deployed site. A deployment without DEMO_PASSWORD gets no demo account.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEMO_EMAIL, demoPassword } from "../src/lib/demo";
import { resetDemoAccount } from "./demo-data";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const password = demoPassword();
  if (!password) {
    const { count } = await db.user.deleteMany({ where: { email: DEMO_EMAIL } });
    console.log(count ? "No DEMO_PASSWORD set: deleted the demo account." : "No DEMO_PASSWORD set: no demo account.");
    return;
  }
  const count = await resetDemoAccount(db, password);
  console.log(`Seeded demo user with ${count} applications.`);
}

main().finally(() => db.$disconnect());
