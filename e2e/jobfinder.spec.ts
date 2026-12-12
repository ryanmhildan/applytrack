// JobFinder and the CV analyzer, on a Plus account.
import { expect, test } from "@playwright/test";
import { JOBFINDER_READY } from "../src/lib/features";
import { setPlan } from "./db";
import { openTab, pdfBytes, signUp } from "./helpers";

test("JobFinder: says coming soon until real openings are in", async ({ page }) => {
  test.skip(JOBFINDER_READY, "JobFinder is switched on");
  const account = await signUp(page);
  await setPlan(account.email, "PLUS");
  await page.goto("/jobs");

  await expect(page.getByText("Coming soon", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add from a job link" })).toHaveAttribute("href", "/applications/new?from=/jobs");
  await expect(page.getByText("These are sample openings for trying JobFinder")).toHaveCount(0);

  // The new application form no longer offers the sample catalog.
  await page.goto("/applications/new");
  await expect(page.getByText("Or pick directly from the JobFinder catalog")).toHaveCount(0);
});

test("JobFinder: sample openings say so, link to real searches, and save to the board", async ({ page }) => {
  test.skip(!JOBFINDER_READY, "JobFinder shows coming soon for now");
  const account = await signUp(page);
  await setPlan(account.email, "PLUS");
  await page.goto("/jobs");

  await expect(page.getByText("These are sample openings for trying JobFinder")).toBeVisible();
  const card = page.locator("li", { has: page.getByRole("button", { name: "Senior Software Engineer", exact: true }) }).first();
  await expect(card.getByText("Pasar Raya Digital").first()).toBeVisible();
  await expect(card.getByText("Estimated pay")).toBeVisible();
  await expect(card.getByRole("link", { name: "Search Senior Software Engineer on JobStreet" })).toHaveAttribute(
    "href",
    "https://id.jobstreet.com/id/senior-software-engineer-jobs/in-jakarta",
  );

  await card.getByRole("button", { name: "+ Wishlist" }).click();
  await expect(card.getByText(/On board/)).toBeVisible();

  // On the board, without a made-up posting link.
  await page.goto("/board");
  await page.getByRole("link", { name: /Pasar Raya Digital/ }).first().click();
  await expect(page.locator("#company")).toHaveValue("Pasar Raya Digital");
  await openTab(page, "Details");
  await expect(page.locator("#jobUrl")).toHaveValue("");
});

test("CV analyzer: an upload is kept only when asked to", async ({ page }) => {
  const account = await signUp(page);
  await setPlan(account.email, "PLUS");
  await page.goto("/resumes");
  await page.waitForLoadState("networkidle");
  await page.getByRole("tab", { name: /AI CV Analyzer/ }).click();

  const analyze = async (keep: boolean, name: string) => {
    await page.locator("#ai-resume-file").setInputFiles({ name, mimeType: "application/pdf", buffer: pdfBytes("React TypeScript developer") });
    // Ticked the first time; afterwards it keeps the last choice.
    await page.getByLabel("Also save this file to my CVs").setChecked(keep);
    await page.getByLabel(/I explicitly consent|I agree that my CV text/).check();
    await page.getByRole("button", { name: "Analyze selected CV" }).click();
  };

  await page.locator("#ai-resume-file").setInputFiles({ name: "probe.pdf", mimeType: "application/pdf", buffer: pdfBytes() });
  await expect(page.getByLabel("Also save this file to my CVs")).toBeChecked();

  await analyze(false, "cv-check.pdf");
  await expect(page.getByText("Analyzed only: the file was not saved to your CVs.")).toBeVisible();
  await expect(page.getByText("React", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("0 of 10 CVs")).toBeVisible();

  await analyze(true, "cv-keep.pdf");
  await expect(page.getByText('Saved to your CVs as "cv keep".')).toBeVisible();
  await expect(page.getByText("1 of 10 CVs")).toBeVisible();
});
