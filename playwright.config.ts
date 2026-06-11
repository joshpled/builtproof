import { defineConfig, devices } from "@playwright/test";
import { loadEnvConfig } from "@next/env";

// Reads .env.local (E2E_EMAIL / E2E_PASSWORD, Supabase keys) — @next/env ships with next.
loadEnvConfig(process.cwd());

// Logged-out specs: run in `public` (fresh context) and NOWHERE else — the
// same regex feeds testMatch and testIgnore so the projects stay complements.
const PUBLIC_SPECS = /(landing|demo)\.spec\.ts/;

export default defineConfig({
  testDir: "./e2e",
  // Shared Supabase instance: serial execution avoids cross-test data races.
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "public",
      testMatch: PUBLIC_SPECS,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "chromium",
      testIgnore: PUBLIC_SPECS,
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/user.json" },
      dependencies: ["setup"],
    },
  ],
  webServer: {
    // Dev-server semantics differ under Turbopack; CI exercises the production build.
    command: process.env.CI ? "npm run build && npm run start" : "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
