// End-to-end tests: real browser, real server, real database.
// Run with `npm run test:e2e` (starts `next dev` on port 3100 unless one is already running).
// Every test signs up its own fresh account, so the demo account is never touched.
import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  // Deletes the e2e-*@example.test accounts afterwards.
  globalTeardown: "./e2e/global-teardown.ts",
  // One database for every test: run them one after another.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    // The installed Chrome, so no browser download is needed.
    channel: process.env.E2E_CHANNEL ?? "chrome",
    locale: "en-US",
    trace: "retain-on-failure",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run dev -- --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
