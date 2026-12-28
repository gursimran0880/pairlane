import { defineConfig } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3002";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  workers: 2,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "chrome", use: { channel: "chrome" } },
    { name: "edge", use: { channel: "msedge" } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: process.env.CI ? "npm run start" : "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
