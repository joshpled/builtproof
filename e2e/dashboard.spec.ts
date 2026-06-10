import { expect, test } from "@playwright/test";

test.describe("dashboard (authenticated)", () => {
  test("loads with a heading and a declared locale", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.locator("h1").first()).toBeVisible();

    const lang = await page.locator("html").getAttribute("lang");
    expect(["en", "es"]).toContain(lang);
  });

  test("protected sections are reachable", async ({ page }) => {
    for (const path of ["/customers", "/jobs", "/settings"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator("h1").first()).toBeVisible();
    }
  });
});
