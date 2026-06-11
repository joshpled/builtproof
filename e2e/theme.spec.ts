import { expect, test, type Page } from "@playwright/test";

/* The app shell carries .theme-dark when the dark theme is active (the
   default). The settings toggle posts a server action that sets the cookie
   and persists profiles.preferred_theme. The e2e account is shared, so the
   afterEach below always restores the dark baseline — even when an assertion
   fails mid-test — so later runs/specs never inherit a flipped theme. */

const darkShell = (page: Page) => page.locator("div.theme-dark");
// Accessible names come from the dictionaries; the account may be EN or ES.
const lightButton = (page: Page) => page.getByRole("button", { name: /^(light|claro)$/i });
const darkButton = (page: Page) => page.getByRole("button", { name: /^(dark|oscuro)$/i });

test.describe("theme preference", () => {
  test.afterEach(async ({ page }) => {
    await page.goto("/settings");
    await darkButton(page).click();
    await expect(darkShell(page).first()).toBeVisible();
  });

  test("toggles to light, persists across reload, toggles back", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.locator("h1").first()).toBeVisible();

    // Normalize to the dark baseline regardless of leftover state.
    await darkButton(page).click();
    await expect(darkShell(page).first()).toBeVisible();
    await expect(darkButton(page)).toHaveAttribute("aria-pressed", "true");

    // Flip to light: the shell loses the dark scope.
    await lightButton(page).click();
    await expect(darkShell(page)).toHaveCount(0);
    await expect(lightButton(page)).toHaveAttribute("aria-pressed", "true");

    // Survives a full reload (cookie + profile persistence).
    await page.reload();
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(darkShell(page)).toHaveCount(0);

    // And back to dark.
    await darkButton(page).click();
    await expect(darkShell(page).first()).toBeVisible();
  });
});
