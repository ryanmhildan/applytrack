// Cover letters on the application page. Writing one needs Gemini, which the test
// server doesn't call: these cover the monthly Free limit, the no-key notice and the editor.
import { expect, test } from "@playwright/test";
import { insertCoverLetter, setCoverLettersUsed, setPlan } from "./db";
import { addApplication, openTab, pdfBytes, signUp } from "./helpers";

test("cover letter: Free gets a few letters a month, then is told when more come", async ({ page }) => {
  const account = await signUp(page);
  const url = await addApplication(page, { company: "Letter Co", role: "Frontend Engineer" });
  await openTab(page, "Cover letter");
  const card = page.getByRole("region", { name: "Cover letter" });
  // Without a CV there is nothing to write from.
  await expect(card.getByText(/Upload a CV first|AI writing isn't set up on this server yet/)).toBeVisible();

  await page.goto("/resumes");
  await page.waitForLoadState("networkidle");
  await page.locator("#resume-name").fill("CV Letter");
  await page.locator("#resume-file").setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: pdfBytes() });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("CV Letter uploaded.")).toBeVisible();

  await page.goto(`${url}?tab=letter`);
  // A server without a Gemini key says so instead; the quota only shows where letters can be written.
  if (await card.getByText("AI writing isn't set up on this server yet").isVisible()) return;
  await expect(card.getByText("3 of 3 free letters left this month.")).toBeVisible();
  await expect(card.getByRole("button", { name: "Write with AI" })).toBeVisible();

  await setCoverLettersUsed(account.email, 3);
  await page.reload();
  await expect(card.getByText("You've written your 3 free letters this month.")).toBeVisible();
  await expect(card.getByRole("button", { name: "Write with AI" })).toHaveCount(0);
  await expect(card.getByRole("link", { name: "Upgrade" })).toBeVisible();
});

test("cover letter: a saved letter can be edited, saved and downloaded", async ({ page }) => {
  const account = await signUp(page);
  await setPlan(account.email, "PLUS");
  const url = await addApplication(page, { company: "Letter Co", role: "Frontend Engineer" });
  await insertCoverLetter(url.split("/").pop()!, "Dear Letter Co Hiring Team,\n\nI would like to apply.\n\nSincerely,\nE2E");
  await page.goto(`${url}?tab=letter`);

  const card = page.getByRole("region", { name: "Cover letter" });
  const letter = card.getByLabel("Your letter");
  await expect(letter).toHaveValue(/I would like to apply\./);
  await expect(card.getByRole("button", { name: "Save changes" })).toBeDisabled();

  await letter.fill("Dear Letter Co Hiring Team,\n\nI build fast, accessible web apps.\n\nSincerely,\nE2E");
  await expect(card.getByText("Unsaved changes")).toBeVisible();
  await card.getByRole("button", { name: "Save changes" }).click();
  await expect(card.getByText("Letter saved.")).toBeVisible();

  await page.reload();
  await expect(card.getByLabel("Your letter")).toHaveValue(/I build fast, accessible web apps\./);

  const download = page.waitForEvent("download");
  await card.getByRole("button", { name: "Download .txt" }).click();
  expect((await download).suggestedFilename()).toBe("Cover Letter - Letter Co.txt");
});
