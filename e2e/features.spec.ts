// The four selling features: import, reminders, job board insights, CV versions.
import { expect, test, type Page } from "@playwright/test";
import { jobDescriptionOf, markEmailVerified } from "./db";
import { addApplication, openTab, pdfBytes, signUp } from "./helpers";

const JOBSTREET_PAGE = [
  "Skip to content",
  "Jobstreet",
  "Employer site",
  "ADMIN KEUANGAN (SITE)",
  "PT NUSABARA ABAD SINERGI ",
  "View all jobs",
  "Kutai Kartanegara, East Kalimantan",
  "Financial Accounting & Reporting (Accounting)",
  "Contract/Temp",
  "Rp 5.000.000 – Rp 5.500.000 per month",
  "Posted 3h ago",
  "Quick apply",
  "Job description",
  "Prepare monthly financial reports for the site office and reconcile petty cash every week.",
  "- At least 2 years in accounting",
  "Report this job advert",
].join("\n");

/** Fires the same paste event a real Ctrl+V does. */
async function paste(page: Page, text: string) {
  await page.locator("#import-url").evaluate((box, value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
}

test("a pasted JobStreet page fills in the form, and junk text is refused", async ({ page }) => {
  await signUp(page);
  await page.goto("/applications/new");

  await paste(page, "just some notes\nnot a job page");
  await expect(page.getByText("doesn't look like a job page")).toBeVisible();

  await paste(page, JOBSTREET_PAGE);
  await expect(page.getByText("Filled in from the JobStreet page you pasted")).toBeVisible();
  await expect(page.locator("#company")).toHaveValue("PT NUSABARA ABAD SINERGI");
  await expect(page.locator("#role")).toHaveValue("ADMIN KEUANGAN (SITE)");
  await expect(page.locator("#location")).toHaveValue("Kutai Kartanegara, East Kalimantan");
  await expect(page.locator("#salaryMin")).toHaveValue("5000000");
  await expect(page.locator("#salaryMax")).toHaveValue("5500000");

  // The ad under the header is kept too, for the cover letter.
  await expect(page.getByText("The job description from this page is saved too")).toBeVisible();

  await page.getByRole("button", { name: "Save application" }).click();
  await expect(page.getByRole("heading", { name: "PT NUSABARA ABAD SINERGI" })).toBeVisible();
  expect(await jobDescriptionOf(page.url().split("/").pop()!)).toBe(
    "Job description\nPrepare monthly financial reports for the site office and reconcile petty cash every week.\n- At least 2 years in accounting",
  );
});

test("internal addresses are never fetched by the link import", async ({ page }) => {
  await signUp(page);
  await page.goto("/applications/new");
  for (const url of ["http://localhost:3100/dashboard", "http://169.254.169.254/latest/meta-data/"]) {
    await page.locator("#import-url").fill(url);
    await page.getByRole("button", { name: "Fill in" }).click();
    await expect(page.getByText("That address can't be imported.")).toBeVisible();
  }
});

test("reminder settings: switch off and on, and send a test email", async ({ page }) => {
  const account = await signUp(page);
  // Reminders only go to a verified address.
  await markEmailVerified(account.email);
  await page.goto("/settings");
  const toggle = page.locator('input[name="emailReminders"]');
  await expect(toggle).toBeChecked();

  await toggle.uncheck();
  await page.locator("form", { has: toggle }).getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Reminder settings saved.")).toBeVisible();
  await page.reload();
  await expect(toggle).not.toBeChecked();

  await page.getByRole("button", { name: "Send a test email" }).click();
  await expect(page.getByText(/Test email sent to/)).toBeVisible();
  // The cooldown stops a second test straight away.
  await page.getByRole("button", { name: "Send a test email" }).click();
  await expect(page.getByText("Wait a minute before sending another test email.")).toBeVisible();
});

test("an invalid unsubscribe link changes nothing", async ({ page }) => {
  await signUp(page);
  await page.goto("/reminders/unsubscribe?token=forged");
  await expect(page.getByText("This link is invalid")).toBeVisible();
  await expect(page.getByRole("button", { name: "Turn off reminders" })).toHaveCount(0);
});

test("job board insights: Free sees the takeaway and a locked table", async ({ page }) => {
  await signUp(page);
  for (let i = 0; i < 5; i++) await addApplication(page, { company: `Glints Co ${i}`, role: "Dev", source: "Glints", status: i < 3 ? "INTERVIEW" : "APPLIED" });
  await page.goto("/dashboard");
  await expect(page.getByText("Glints answers you most: 60%")).toBeVisible();
  await expect(page.getByRole("link", { name: "Upgrade to Plus" })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("CV versions: upload, attach, download, Free limit, locked comparison, delete", async ({ page }) => {
  await signUp(page);
  await page.goto("/resumes");

  // The file check runs in the browser, so wait for the page to be interactive.
  await page.waitForLoadState("networkidle");
  // A file that only claims to be a PDF is refused in the browser, before it is sent (the server checks again).
  await page.locator("#resume-file").setInputFiles({ name: "fake.pdf", mimeType: "application/pdf", buffer: Buffer.from("<html><script>alert(1)</script>") });
  await expect(page.getByText("This file's content isn't a valid PDF.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Upload" })).toBeDisabled();

  await page.locator("#resume-name").fill("CV Frontend v3");
  await page.locator("#resume-file").setInputFiles({ name: "cv-frontend.pdf", mimeType: "application/pdf", buffer: pdfBytes() });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("CV Frontend v3 uploaded.")).toBeVisible();

  await page.locator("#resume-file").setInputFiles({ name: "cv-general.pdf", mimeType: "application/pdf", buffer: pdfBytes("General") });
  await page.getByRole("button", { name: "Upload" }).click();
  // Free keeps 2 CVs: the form gives way to the limit message.
  await expect(page.getByText("The Free plan keeps up to 2 CVs")).toBeVisible();
  await expect(page.getByText("2 of 2 CVs")).toBeVisible();

  // Attach to an application and download it from there.
  await addApplication(page, { company: "CV Co", role: "Engineer", status: "APPLIED" });
  await openTab(page, "Details");
  await page.locator("#resumeId").selectOption({ label: "CV Frontend v3" });
  await page.getByRole("button", { name: "Save changes" }).click();
  const link = page.getByRole("link", { name: /CV sent: CV Frontend v3/ });
  await expect(link).toBeVisible();
  const download = await page.request.get((await link.getAttribute("href"))!);
  expect(download.status()).toBe(200);
  expect(download.headers()["content-type"]).toBe("application/pdf");
  expect(download.headers()["content-disposition"]).toContain('attachment; filename="cv-frontend.pdf"');
  expect(download.headers()["content-security-policy"]).toBe("sandbox");
  expect((await download.body()).subarray(0, 5).toString()).toBe("%PDF-");

  // Free sees the takeaway and a locked comparison, never the numbers per CV.
  await page.goto("/resumes");
  const compare = page.getByRole("region", { name: "Which CV gets interviews" });
  await expect(compare.getByText("Send 4 more applications with one CV")).toBeVisible();
  await expect(compare.getByText(/with Plus or Pro/)).toBeVisible();
  await expect(compare.getByRole("img")).toHaveCount(0);

  // Deleting the CV keeps the application.
  page.once("dialog", (d) => d.accept());
  await page.getByRole("listitem").filter({ hasText: "CV Frontend v3" }).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("CV Frontend v3")).toHaveCount(0);
  await page.goto("/board");
  await expect(page.getByRole("region", { name: "Applied" }).getByText("CV Co")).toBeVisible();
});
