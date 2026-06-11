import { expect, test } from "@playwright/test";
import { en } from "../lib/i18n/dictionaries/en";

/* Runs in the `public` project (fresh context, no storageState). Needs the
   demo account to be enabled + seeded (NEXT_PUBLIC_DEMO_ENABLED=true and
   DEMO_EMAIL/DEMO_PASSWORD in .env.local; scripts/seed-demo.sql applied). */
const demoConfigured =
  process.env.NEXT_PUBLIC_DEMO_ENABLED === "true" &&
  !!process.env.DEMO_EMAIL &&
  !!process.env.DEMO_PASSWORD;

test.describe("live demo account (public)", () => {
  test.skip(!demoConfigured, "demo account not configured in this environment");

  test("one click from login lands in the seeded read-only demo", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: en.demo.tryDemo }).click();
    await page.waitForURL("**/dashboard", { timeout: 15_000 });

    // Read-only banner + seeded company are visible.
    await expect(page.getByText(en.demo.banner)).toBeVisible();
    await expect(page.getByText("Rivera Home Services").first()).toBeVisible();

    // Seeded data renders.
    await page.goto("/customers");
    await expect(page.getByText("Maria Gonzalez")).toBeVisible();
    await page.goto("/jobs");
    await expect(page.getByText("Bathroom remodel")).toBeVisible();

    // Writes bounce: creating a job redirects back to /jobs without a new row.
    await page.goto("/jobs/new");
    await page.locator("select[name=customer_id]").selectOption({ index: 1 });
    await page.locator("input[name=title]").fill("Should not persist");
    await page.getByRole("button", { name: en.jobs.saveJob }).click();
    await page.waitForURL("**/jobs", { timeout: 10_000 });
    await expect(page.getByText("Should not persist")).not.toBeVisible();

    // The seeded paid invoice (Spanish-language document) is on the vanity job.
    await page.getByText("Install new vanity").first().click();
    await expect(
      page.getByText(en.pdf.invoice, { exact: false }).first()
    ).toBeVisible({ timeout: 10_000 });

    await page.getByRole("button", { name: en.common.signOut }).first().click();
    await page.waitForURL("**/login", { timeout: 10_000 });
  });
});
