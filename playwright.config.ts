import { defineConfig } from "@playwright/test";

/**
 * Default: a production-like local run against tests/fake-supabase.ts on its own port.
 * E2E_REAL=1: use whatever .env.local points at, through the app on port 3002.
 * E2E_BASE_URL: test a deployed site.
 */
const FAKE = "http://127.0.0.1:54329";
const real = Boolean(process.env.E2E_REAL || process.env.E2E_BASE_URL);
const baseURL = process.env.E2E_BASE_URL ?? (real ? "http://localhost:3002" : "http://localhost:3012");
const media = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
  // Chrome's search for video hardware can stall a call for seconds, depending on
  // the graphics driver. "slow devices still connect" covers slowness on purpose.
  "--disable-accelerated-video-encode", "--disable-accelerated-video-decode",
];

export default defineConfig({
  testDir: "tests/e2e",
  // Each call test runs two browsers with video, which overloads GitHub's small
  // machines three at a time. The limits inside the tests stay the same everywhere.
  timeout: process.env.CI ? 120_000 : 60_000,
  expect: { timeout: 10_000 },
  workers: process.env.CI ? 2 : 3,
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure", launchOptions: { args: media } },
  metadata: { real },
  projects: [
    { name: "chrome", use: { channel: "chrome" } },
    { name: "edge", use: { channel: "msedge" }, testMatch: ["**/runner.spec.ts", "**/languages.spec.ts"] },
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : real
    ? { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 }
    : [
        { command: "node --experimental-transform-types --no-warnings tests/fake-supabase.ts", url: `${FAKE}/health`, reuseExistingServer: true, timeout: 60_000 },
        {
          command: "npm run e2e:serve", url: baseURL, reuseExistingServer: true, timeout: 180_000,
          env: { NEXT_PUBLIC_SUPABASE_URL: FAKE, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fake", NEXT_DIST_DIR: ".next-e2e" },
        },
      ],
});
