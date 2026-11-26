import { expect, test } from "@playwright/test";
import { issueLinkToken } from "./db";
import { signIn, signUp } from "./helpers";

test("email change: needs the password, waits for the link, then signs in with the new address", async ({ page }) => {
  const account = await signUp(page);
  const newEmail = account.email.replace("@", "-new@");
  await page.goto("/settings");
  const section = page.locator("#email");

  // A wrong password changes nothing.
  await section.getByLabel("New email").fill(newEmail);
  await section.getByLabel("Current password").fill("not-the-password-1");
  await section.getByRole("button", { name: "Send confirmation link" }).click();
  await expect(section.getByText("Your current password is incorrect.")).toBeVisible();

  await section.getByLabel("Current password").fill(account.password);
  await section.getByRole("button", { name: "Send confirmation link" }).click();
  await expect(section.getByText(`Link sent to ${newEmail}.`, { exact: false })).toBeVisible();
  await expect(section.getByText(`Waiting for confirmation from ${newEmail}.`)).toBeVisible();
  // Until the link is opened, the account still uses the old address.
  await expect(section.getByText(account.email, { exact: true })).toBeVisible();

  const token = await issueLinkToken(account.email, "CHANGE_EMAIL");
  await page.goto(`/confirm-email-change?token=${token}`);
  await expect(page.getByRole("heading", { name: "Email changed" })).toBeVisible();

  // A link works once.
  await page.goto(`/confirm-email-change?token=${token}`);
  await expect(page.getByRole("heading", { name: "This link no longer works" })).toBeVisible();

  await page.goto("/settings");
  await expect(section.getByText(newEmail, { exact: true })).toBeVisible();
  await expect(section.getByText(/Waiting for confirmation/)).toHaveCount(0);

  // Signed out, the old address no longer works and the new one does.
  await page.getByRole("button", { name: /account menu/i }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await signIn(page, account);
  await expect(page.getByText("Wrong email or password", { exact: false })).toBeVisible();
  await signIn(page, { ...account, email: newEmail });
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("email change: a pending change can be cancelled, and its link stops working", async ({ page }) => {
  const account = await signUp(page);
  const newEmail = account.email.replace("@", "-new@");
  await page.goto("/settings");
  const section = page.locator("#email");

  await section.getByLabel("New email").fill(newEmail);
  await section.getByLabel("Current password").fill(account.password);
  await section.getByRole("button", { name: "Send confirmation link" }).click();
  await expect(section.getByText(`Waiting for confirmation from ${newEmail}.`)).toBeVisible();
  const token = await issueLinkToken(account.email, "CHANGE_EMAIL");

  await section.getByRole("button", { name: "Cancel change" }).click();
  await expect(section.getByText("Email change cancelled.")).toBeVisible();
  await expect(section.getByText(/Waiting for confirmation/)).toHaveCount(0);

  await page.goto(`/confirm-email-change?token=${token}`);
  await expect(page.getByRole("heading", { name: "This link no longer works" })).toBeVisible();
  await page.goto("/settings");
  await expect(section.getByText(account.email, { exact: true })).toBeVisible();
});
