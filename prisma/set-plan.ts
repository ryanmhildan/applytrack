// Changes an account's plan while payments don't exist yet:
//   npm run db:set-plan -- you@gmail.com PRO
// Plans: FREE, PLUS, PRO. Uses DATABASE_URL, so point it at production to change a live account.
// Lowering a plan keeps everything the account has; only new additions follow the new limits.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const PLANS = ["FREE", "PLUS", "PRO"] as const;
type PlanId = (typeof PLANS)[number];

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const [rawEmail, rawPlan] = process.argv.slice(2);
  const email = rawEmail?.trim().toLowerCase();
  const plan = rawPlan?.trim().toUpperCase();
  if (!email || !PLANS.includes(plan as PlanId)) {
    throw new Error(`Usage: npm run db:set-plan -- <email> <${PLANS.join("|")}>`);
  }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, plan: true } });
  if (!user) throw new Error(`No account with email ${email}.`);
  if (user.plan === plan) {
    console.log(`${user.name} (${email}) is already on ${plan}.`);
    return;
  }

  await db.user.update({ where: { id: user.id }, data: { plan: plan as PlanId } });
  console.log(`${user.name} (${email}): ${user.plan} -> ${plan}.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
