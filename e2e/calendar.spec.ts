// Interview calendar and time zones: times are read and shown in the user's own
// zone (detected from the browser), whatever zone the server runs in.
import { expect, test } from "@playwright/test";
import { addApplication, signUp } from "./helpers";

// A browser in Makassar (WITA, UTC+8): not the server's zone, not the Jakarta default.
test.use({ timezoneId: "Asia/Makassar" });

test("interview times follow the user's time zone, on the calendar and in exports", async ({ page }) => {
  await signUp(page);

  // The browser's zone is saved on its own after sign-up.
  await page.goto("/settings");
  await expect(page.locator("#timeZone")).toHaveValue("Asia/Makassar");

  const appUrl = await addApplication(page, { company: "Kalender Co", role: "Frontend Engineer", status: "APPLIED" });

  // Three days from now, 09:30 in Makassar = 01:30 UTC.
  const day = new Date(Date.now() + 8 * 3_600_000 + 3 * 86_400_000).toISOString().slice(0, 10);
  const stamp = `${day.replaceAll("-", "")}T013000Z`;
  await page.goto(appUrl);
  await page.getByRole("textbox", { name: "Interview type" }).fill("Technical interview");
  await page.locator('input[name="scheduledAt"]').fill(`${day}T09:30`);
  await page.getByRole("button", { name: "Add to schedule" }).click();
  await expect(page.getByText("Technical interview").first()).toBeVisible();

  await page.goto(`/calendar?month=${day.slice(0, 7)}`);
  await expect(page.getByText("Times are in WITA.")).toBeVisible();
  const agenda = page.getByRole("region", { name: "This month" });
  await expect(agenda.getByText("Kalender Co")).toBeVisible();
  await expect(agenda.getByText(/09:30/)).toBeVisible();
  const google = agenda.getByRole("link", { name: "Add the Kalender Co interview to Google Calendar" });
  await expect(google).toHaveAttribute("href", new RegExp(`dates=${stamp}`));
  await expect(google).toHaveAttribute("href", /ctz=Asia%2FMakassar/);

  const ics = await page.request.get("/calendar/export");
  expect(ics.headers()["content-type"]).toContain("text/calendar");
  const body = await ics.text();
  expect(body).toContain(`DTSTART:${stamp}`);
  expect(body).toContain("SUMMARY:Technical interview · Kalender Co");

  // Moving to Jayapura (WIT, UTC+9) shows the same interview an hour later.
  await page.goto("/settings");
  await page.locator("#timeZone").selectOption("Asia/Jayapura");
  const zone = page.locator("#time-zone");
  await zone.getByRole("button", { name: "Save" }).click();
  await expect(zone.getByText("Settings saved.")).toBeVisible();
  await page.goto(`/calendar?month=${day.slice(0, 7)}`);
  await expect(page.getByText("Times are in WIT.")).toBeVisible();
  await expect(agenda.getByText(/10:30/)).toBeVisible();
});
