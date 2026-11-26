import { expect, test } from "@playwright/test";
import { addApplication, openTab, signUp } from "./helpers";

test("add an application, edit it, and see it on the board", async ({ page }) => {
  await signUp(page);
  await addApplication(page, { company: "Acme Labs", role: "Frontend Engineer", source: "LinkedIn" });
  await expect(page.getByRole("heading", { name: "Acme Labs" })).toBeVisible();
  await expect(page.getByText("Added to Wishlist")).toBeVisible();

  // Edit: move to Applied from the form on the Details tab.
  await openTab(page, "Details");
  await page.locator("#status").selectOption("APPLIED");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  // The tab is in the address, so a reload opens it again.
  await expect(page).toHaveURL(/\?tab=details$/);
  await page.reload();
  await expect(page.getByRole("tab", { name: "Details" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#status")).toHaveValue("APPLIED");
  // Arrow keys move between tabs.
  await page.getByRole("tab", { name: "Details" }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Cover letter" })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Cover letter" })).toHaveAttribute("aria-selected", "true");

  // The move shows on the timeline, under Activity.
  await openTab(page, "Activity");
  await expect(page.getByText("Wishlist → Applied")).toBeVisible();

  // Desktop board: the card sits in the Applied column.
  await page.goto("/board");
  await expect(page.getByRole("region", { name: "Applied" }).getByText("Acme Labs")).toBeVisible();
});

test("form validation keeps what was typed", async ({ page }) => {
  await signUp(page);
  await page.goto("/applications/new");
  await page.locator("#company").fill("Validasi Co");
  await page.locator("#role").fill("QA");
  await page.locator("#salaryMin").fill("9000000");
  await page.locator("#salaryMax").fill("5000000");
  await page.getByRole("button", { name: "Save application" }).click();
  await expect(page.locator(".field-error")).toBeVisible();
  await expect(page.locator("#company")).toHaveValue("Validasi Co");
  await expect(page).toHaveURL(/\/applications\/new$/);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("moves a card to the next stage with one tap", async ({ page }) => {
    await signUp(page);
    await addApplication(page, { company: "Mobile Co", role: "Android Dev", status: "APPLIED" });

    await page.goto("/board?status=APPLIED");
    const panel = page.getByRole("tabpanel");
    await expect(panel.getByText("Mobile Co")).toBeVisible();
    const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/board"));
    await panel.getByRole("button", { name: "Move to Interview" }).click();
    await saved;
    await expect(panel.getByText("Mobile Co")).toBeHidden();

    await page.getByRole("tab", { name: /Interview/ }).click();
    await expect(page.getByRole("tabpanel").getByText("Mobile Co")).toBeVisible();
    // Survives a reload: the move was saved, not only shown.
    await page.reload();
    await expect(page.getByRole("tabpanel").getByText("Mobile Co")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
