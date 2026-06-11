import { expect, test } from "@playwright/test";
import { en } from "../lib/i18n/dictionaries/en";
import { es } from "../lib/i18n/dictionaries/es";
import { t } from "../lib/i18n/t";

const stepOf = (current: number) =>
  t(en.marketing.tour.stepOf, { current, total: 5 });

test.describe("landing page (public)", () => {
  test("renders every section with the English copy", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText(en.marketing.hero.title1);
    await expect(page.locator("h1")).toContainText(en.marketing.hero.title2);
    for (const id of ["#features", "#tour", "#pricing", "#faq"]) {
      await expect(page.locator(id)).toBeAttached();
    }
    await expect(
      page.getByRole("heading", { name: en.marketing.features.title })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: en.marketing.pricing.title })
    ).toBeVisible();
  });

  test("guided tour steps forward, back, and jumps by step list", async ({
    page,
  }) => {
    await page.goto("/");
    const tour = page.locator("#tour");
    await tour.scrollIntoViewIfNeeded();
    await expect(tour.getByText(stepOf(1))).toBeVisible();

    await tour
      .getByRole("button", { name: en.marketing.tour.next, exact: true })
      .click();
    await expect(tour.getByText(stepOf(2))).toBeVisible();
    await expect(
      tour.getByText(en.saveStatus.saved).first()
    ).toBeVisible();

    await tour
      .getByRole("button", { name: en.marketing.tour.prev, exact: true })
      .click();
    await expect(tour.getByText(stepOf(1))).toBeVisible();

    // Jump straight to the Spanish-document step; the mini doc renders in ES.
    await tour
      .getByRole("button", { name: en.marketing.tour.step5Title })
      .click();
    await expect(tour.getByText(stepOf(5))).toBeVisible();
    await expect(
      tour.getByText(es.marketing.mockup.line1).first()
    ).toBeVisible();
  });

  test("FAQ accordion expands", async ({ page }) => {
    await page.goto("/");
    const answer = page.getByText(en.marketing.faq.a1);
    await expect(answer).not.toBeVisible();
    await page.getByText(en.marketing.faq.q1).click();
    await expect(answer).toBeVisible();
  });

  test("language toggle swaps the hero copy to Spanish", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "es", exact: true }).click();
    await expect(page.locator("h1")).toContainText(es.marketing.hero.title1, {
      timeout: 10_000,
    });
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("primary CTAs route to signup", async ({ page }) => {
    await page.goto("/");
    await page
      .locator("main")
      .getByRole("link", { name: en.marketing.hero.ctaPrimary })
      .first()
      .click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.locator("h1")).toContainText(en.auth.startFree);
  });

  test("opengraph image responds with a PNG", async ({ request }) => {
    const res = await request.get("/opengraph-image");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  });
});
