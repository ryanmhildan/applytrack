import { expect, test } from "@playwright/test";
import { signIn, signUp, usEnglish } from "./helpers";

test("sign up, sign out, and come back to the page that asked for sign-in", async ({ page }) => {
  const account = await signUp(page);
  await expect(page.getByText(`Hi, ${account.name}`)).toBeVisible();

  // Sign out through the account menu.
  await page.getByRole("button", { name: /account menu/i }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);

  // A protected page sends you to sign in, then back to it.
  await page.goto("/board?status=APPLIED");
  await expect(page).toHaveURL(/\/login\?next=%2Fboard%3Fstatus%3DAPPLIED$/);
  await signIn(page, account);
  await expect(page).toHaveURL(/\/board\?status=APPLIED$/);
});

test("rejects a wrong password and never redirects off-site after sign-in", async ({ page }) => {
  const account = await signUp(page);
  await page.context().clearCookies();
  await usEnglish(page);

  await page.goto("/login?next=//evil.example");
  await page.locator("#email").fill(account.email);
  await page.locator('input[name="password"]').fill("not-the-password");
  await page.locator('input[name="password"]').press("Enter");
  await expect(page.getByText("Wrong email or password")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);

  await signIn(page, account);
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("signed-out visitors can't reach app pages, cron or CV files", async ({ page, request }) => {
  await usEnglish(page);
  for (const path of ["/dashboard", "/calendar", "/resumes", "/settings"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?next=/);
  }
  expect((await request.get("/api/cron/reminders")).status()).toBe(401);
  expect((await request.get("/api/cron/reminders", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  expect((await request.post("/api/reminders/unsubscribe?token=forged")).status()).toBe(400);
});
