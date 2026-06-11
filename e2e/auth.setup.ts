import { expect, test as setup } from "@playwright/test";

const authFile = "e2e/.auth/user.json";

// Logs in fresh every run: the unlock cookie lives 15 minutes, so a cached
// storageState from an earlier session would land on /lock instead of the app.
setup("authenticate", async ({ page }) => {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  if (!email || !password) {
    throw new Error("E2E_EMAIL and E2E_PASSWORD must be set in .env.local");
  }

  await page.goto("/login");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page
    .locator('form:has(input[name="password"]) button[type="submit"]')
    .click();

  await page.waitForURL("**/dashboard", { timeout: 15_000 });
  await expect(page.locator("h1").first()).toBeVisible();

  await page.context().storageState({ path: authFile });
});
