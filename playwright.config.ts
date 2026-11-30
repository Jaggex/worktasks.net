import { defineConfig, devices } from "@playwright/test";

import { E2E_BASE_URL } from "./e2e/test-env.mjs";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "html",
  use: {
    baseURL: E2E_BASE_URL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "e2e/.auth.json",
      },
      dependencies: ["setup"],
    },
  ],
  // Runs `next dev` against a throwaway in-memory MongoDB (never the dev DB).
  // Never reuse an already-running server: it could be connected to a real DB.
  webServer: {
    command: "node e2e/test-server.mjs",
    url: E2E_BASE_URL,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
