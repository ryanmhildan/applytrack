// Spreadsheet in, spreadsheet out: CSV import with preview, and the export.
import { expect, test } from "@playwright/test";
import { addApplication, signUp } from "./helpers";

// Indonesian headers and statuses, Excel's semicolons, a quoted note with a line break.
const SPREADSHEET = [
  "Perusahaan;Posisi;Status;Tanggal Lamar;Gaji;Catatan;Kolom Saya",
  'Impor Satu;Backend Engineer;Dilamar;01/11/2026;15-22 jt;"Referral dari Budi\nfollow-up minggu depan";x',
  "Impor Dua;Frontend Engineer;wawancara;2026-11-05;;;",
  "Impor Satu;Backend Engineer;Dilamar;;;;",
  ";Tanpa Perusahaan;;;;;",
  "Sudah Ada;QA Engineer;ditolak;;;;",
].join("\r\n");

test("a spreadsheet imports with a preview, and everything exports back", async ({ page }) => {
  await signUp(page);
  await addApplication(page, { company: "Sudah Ada", role: "QA Engineer" });

  await page.goto("/board");
  await page.getByRole("link", { name: "Import CSV" }).click();
  await expect(page).toHaveURL(/\/applications\/import$/);

  // The template is a CSV with the columns the import reads.
  const template = await page.request.get("/applications/import/template");
  expect(template.headers()["content-type"]).toContain("text/csv");
  expect(await template.text()).toContain("Company,Role,Status");

  await page.locator("#import-file").setInputFiles({ name: "lamaran.csv", mimeType: "text/csv", buffer: Buffer.from(SPREADSHEET) });
  await expect(page.getByText("lamaran.csv · 5 rows")).toBeVisible();
  await expect(page.getByText("Kolom Saya → ignored")).toBeVisible();
  await expect(page.getByText("2 applications ready to import")).toBeVisible();
  await expect(page.getByText("2 already in ApplyTrack")).toBeVisible();
  await expect(page.getByText("1 row missing company or role")).toBeVisible();

  await page.getByRole("button", { name: "Import 2 applications" }).click();
  await expect(page.getByRole("heading", { name: "2 applications imported" })).toBeVisible();
  await expect(page.getByText("3 rows were skipped.")).toBeVisible();

  await page.getByRole("link", { name: "Open the board" }).click();
  await expect(page.getByRole("region", { name: "Applied" }).getByText("Impor Satu")).toBeVisible();
  await expect(page.getByRole("region", { name: "Interview" }).getByText("Impor Dua")).toBeVisible();

  // Notes, salary and date came along.
  await page.getByRole("region", { name: "Applied" }).getByText("Impor Satu").click();
  await expect(page.getByText("follow-up minggu depan")).toBeVisible();
  await expect(page.getByText(/15\.000\.000/)).toBeVisible();

  const exported = await page.request.get("/applications/export");
  expect(exported.headers()["content-type"]).toContain("text/csv");
  expect(exported.headers()["content-disposition"]).toMatch(/attachment; filename="applytrack-\d{4}-\d{2}-\d{2}\.csv"/);
  const csv = await exported.text();
  expect(csv).toContain("Company,Role,Status,Location,Source,Job link,Salary min,Salary max,Applied on,CV,Notes");
  expect(csv).toContain("Impor Satu,Backend Engineer,Applied,,,,15000000,22000000,2026-11-01");
  expect(csv).toContain('"Referral dari Budi\nfollow-up minggu depan"');
  expect(csv).toContain("Sudah Ada,QA Engineer,Wishlist");
});
