import { expect, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";

/** English UI, light theme: keeps text selectors stable whatever the machine's settings. */
export async function usEnglish(page: Page) {
  // Same base URL as playwright.config.ts.
  const url = process.env.E2E_BASE_URL ?? `http://localhost:${process.env.E2E_PORT ?? 3100}`;
  await page.context().addCookies([
    { name: "applytrack_locale", value: "en", url },
    { name: "applytrack_theme", value: "light", url },
  ]);
}

export type Account = { name: string; email: string; password: string };

/** A brand-new account for one test, signed in and on the dashboard. */
export async function signUp(page: Page): Promise<Account> {
  await usEnglish(page);
  const id = randomBytes(5).toString("hex");
  const account = { name: `E2E ${id}`, email: `e2e-${id}@example.test`, password: `Rb-7${randomBytes(12).toString("base64url")}` };
  await page.goto("/signup");
  await page.locator("#name").fill(account.name);
  await page.locator("#email").fill(account.email);
  await page.locator('input[name="password"]').fill(account.password);
  await page.locator('input[name="password"]').press("Enter");
  await expect(page).toHaveURL(/\/dashboard$/);
  return account;
}

export async function signIn(page: Page, account: Account) {
  await page.locator("#email").fill(account.email);
  await page.locator('input[name="password"]').fill(account.password);
  await page.locator('input[name="password"]').press("Enter");
}

/** Adds an application through the New application form and returns its detail page URL. */
export async function addApplication(
  page: Page,
  fields: { company: string; role: string; source?: string; status?: "WISHLIST" | "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED" },
) {
  await page.goto("/applications/new");
  await page.locator("#company").fill(fields.company);
  await page.locator("#role").fill(fields.role);
  if (fields.source) await page.locator("#source").fill(fields.source);
  if (fields.status) await page.locator("#status").selectOption(fields.status);
  await page.getByRole("button", { name: "Save application" }).click();
  await expect(page).toHaveURL(/\/applications\/c[a-z0-9]+$/);
  return page.url();
}

/** A tiny valid one-page PDF; a smaller font fits a longer line on the page. */
export function pdfBytes(text = "E2E CV", fontSize = 24) {
  const content = `BT /F1 ${fontSize} Tf 72 760 Td (${text}) Tj ET`;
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
  return Buffer.from(pdf);
}

/** Opens one of the application page's tabs: Activity, Details or Cover letter. */
export async function openTab(page: Page, name: "Activity" | "Details" | "Cover letter") {
  await page.getByRole("tab", { name }).click();
  await expect(page.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true");
}
