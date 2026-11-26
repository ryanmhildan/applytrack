import { expect, test } from "@playwright/test";
import { issueLinkToken } from "./db";
import { signIn, signUp, usEnglish } from "./helpers";

test("sign up, sign out, and come back to the page that asked for sign-in", async ({ page }) => {
  const account = await signUp(page);
  await expect(page.getByRole("heading", { name: `Hi, ${account.name}` })).toBeVisible();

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

test("forgot password: the same answer for any email, and a one-time link that sets a new password", async ({ page }) => {
  const account = await signUp(page);
  await page.context().clearCookies();
  await usEnglish(page);

  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);

  // An address with no account gets the same answer as a real one.
  await page.locator("#email").fill("nobody-here@example.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If nobody-here@example.test has an ApplyTrack account")).toBeVisible();

  await page.goto("/forgot-password");
  await page.locator("#email").fill(account.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(`If ${account.email} has an ApplyTrack account`)).toBeVisible();

  const token = await issueLinkToken(account.email, "RESET_PASSWORD");
  await page.goto(`/reset-password?token=${token}`);
  await expect(page.getByText(`For ${account.email}.`)).toBeVisible();

  // Mismatched repeat is caught, then a good password signs in.
  const newPassword = `${account.password}-new9`;
  await page.locator("#newPassword").fill(newPassword);
  await page.locator("#confirmPassword").fill("something-else1");
  await page.getByRole("button", { name: "Save and sign in" }).click();
  await expect(page.locator(".field-error").first()).toBeVisible();
  await page.locator("#newPassword").fill(newPassword);
  await page.locator("#confirmPassword").fill(newPassword);
  await page.getByRole("button", { name: "Save and sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  // The link works once.
  await page.goto(`/reset-password?token=${token}`);
  await expect(page.getByRole("heading", { name: "This link no longer works" })).toBeVisible();

  // Only the new password signs in now.
  await page.context().clearCookies();
  await usEnglish(page);
  await page.goto("/login");
  await signIn(page, account);
  await expect(page.getByText("Wrong email or password")).toBeVisible();
  await signIn(page, { ...account, password: newPassword });
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("email verification: a banner until the link is opened, and the link works once", async ({ page }) => {
  const account = await signUp(page);
  const banner = page.getByText(`we sent a link to ${account.email}`);
  await expect(banner).toBeVisible();

  // The signup email just went out, so an immediate resend has to wait.
  await page.getByRole("button", { name: "Send the link again" }).click();
  await expect(page.getByText(/Wait \d+ seconds before sending another link/)).toBeVisible();

  const token = await issueLinkToken(account.email, "VERIFY_EMAIL");
  await page.goto(`/verify-email?token=${token}`);
  await expect(page.getByRole("heading", { name: "Email verified" })).toBeVisible();
  await page.getByRole("link", { name: "Go to dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(banner).toHaveCount(0);

  await page.goto(`/verify-email?token=${token}`);
  await expect(page.getByRole("heading", { name: "This link no longer works" })).toBeVisible();
});
