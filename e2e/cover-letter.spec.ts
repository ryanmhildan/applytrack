// Cover letters on the application page. Writing one needs Gemini, which the test
// server doesn't call: these cover the plan lock, the no-key notice and the editor.
import { expect, test } from "@playwright/test";
import { insertCoverLetter, setPlan } from "./db";
import { addApplication, signUp } from "./helpers";

test("cover letter: Free sees the upgrade, Plus without Gemini sees why it can't write", async ({ page }) => {
  const account = await signUp(page);
  const url = await addApplication(page, { company: "Letter Co", role: "Frontend Engineer" });
  const card = page.getByRole("region", { name: "Cover letter" });
  await expect(card.getByRole("link", { name: "Upgrade" })).toBeVisible();

  await setPlan(account.email, "PLUS");
  await page.goto(url);
  await expect(card.getByRole("link", { name: "Upgrade" })).toHaveCount(0);
  // Either the server has no Gemini key, or this account has no CV to write from.
  await expect(card.getByText(/AI writing isn't set up on this server yet|Upload a CV first/)).toBeVisible();
});

test("cover letter: a saved letter can be edited, saved and downloaded", async ({ page }) => {
  const account = await signUp(page);
  await setPlan(account.email, "PLUS");
  const url = await addApplication(page, { company: "Letter Co", role: "Frontend Engineer" });
  await insertCoverLetter(url.split("/").pop()!, "Dear Letter Co Hiring Team,\n\nI would like to apply.\n\nSincerely,\nE2E");
  await page.goto(url);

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
