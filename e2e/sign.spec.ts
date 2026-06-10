import { expect, test } from "@playwright/test";

// The signing page is public — run unauthenticated to prove it.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("signing page /sign/[token]", () => {
  test("unknown token shows the bilingual not-found notice", async ({ page }) => {
    await page.goto("/sign/00000000-0000-4000-8000-000000000000");
    // Error states render before the document language is known, so both show.
    await expect(page.getByText("Document not found")).toBeVisible();
    await expect(page.getByText("Documento no encontrado")).toBeVisible();
  });

  test("malformed token shows the bilingual invalid-link notice", async ({ page }) => {
    await page.goto("/sign/not-a-uuid");
    await expect(page.getByText("Invalid signing link")).toBeVisible();
    await expect(page.getByText("Enlace de firma no válido")).toBeVisible();
  });
});
