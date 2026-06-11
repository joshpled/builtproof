import { expect, test, type Page } from "@playwright/test";

/* Walks the guided flow end-to-end on the shared e2e account: the next-step
   card on the job page must hand the user the right action at every stage
   (build proposal → add line items → send for signature → get it signed).
   Creates its own customer/job/document and tears them down in finally so
   reruns stay clean even when an assertion fails mid-flow. */

// Accessible names come from the dictionaries; the account may be EN or ES.
const nextCta = {
  buildProposal: /build proposal|crear propuesta/i,
  addLineItems: /add line items|agregar partidas/i,
  sendForSignature: /send for signature|enviar para firma/i,
  getItSigned: /get it signed|consigue la firma/i,
};

const idFrom = (page: Page, prefix: string) => {
  const m = page.url().match(new RegExp(`${prefix}/([0-9a-f-]{36})`));
  if (!m) throw new Error(`No ${prefix} id in ${page.url()}`);
  return m[1];
};

test("next-step card guides job → proposal → send", async ({ page }) => {
  test.setTimeout(120_000);
  let customerId: string | null = null;
  let jobId: string | null = null;
  let docId: string | null = null;

  try {
    // Customer (the job form requires one).
    await page.goto("/customers/new");
    await page.fill('input[name="name"]', "E2E Flow Customer");
    await page.getByRole("button", { name: /save|guardar/i }).click();
    await page.waitForURL(/\/customers\/[0-9a-f-]{36}$/);
    customerId = idFrom(page, "customers");

    // Job for that customer.
    await page.goto("/jobs/new");
    await page.selectOption('select[name="customer_id"]', { label: "E2E Flow Customer" });
    await page.fill('input[name="title"]', "E2E flow job");
    await page.getByRole("button", { name: /save|guardar/i }).click();
    await page.waitForURL(/\/jobs\/[0-9a-f-]{36}$/);
    jobId = idFrom(page, "jobs");

    // Stage 0: no documents → build proposal.
    await expect(page.getByRole("button", { name: nextCta.buildProposal })).toBeVisible();
    await page.getByRole("button", { name: nextCta.buildProposal }).click();
    await page.waitForURL(/\/documents\/[0-9a-f-]{36}$/);
    docId = idFrom(page, "documents");

    // Stage 1 (empty draft): job page says add line items.
    await page.goto(`/jobs/${jobId}`);
    await expect(page.getByRole("button", { name: nextCta.addLineItems })).toBeVisible();
    await page.getByRole("button", { name: nextCta.addLineItems }).click();
    await page.waitForURL(`**/documents/${docId}`);

    // Add one line item; autosave fires on blur and the badge confirms.
    const row = page.locator("div.grid-cols-12").filter({ has: page.locator("input") }).first();
    await row.locator("input").nth(0).fill("Demo & prep work");
    await row.locator("input").nth(1).fill("1");
    await row.locator("input").nth(2).fill("450");
    await page.keyboard.press("Tab");
    await expect(page.getByText(/^(saved|guardado)$/i)).toBeVisible({ timeout: 10_000 });

    // Stage 1 (items present): job page says send for signature.
    await page.goto(`/jobs/${jobId}`);
    await expect(page.getByRole("button", { name: nextCta.sendForSignature })).toBeVisible();
    await page.getByRole("button", { name: nextCta.sendForSignature }).click();
    await page.waitForURL(`**/documents/${docId}`);

    // Send: mint the link; the status pill flips to Sent.
    await page.getByRole("button", { name: nextCta.sendForSignature }).click();
    await expect(page.locator("input[readonly]")).toBeVisible();
    await expect(page.getByText(/^(sent|enviado)$/i).first()).toBeVisible();

    // Stage 2: job page now says get it signed, milestone dot 3 is current.
    await page.goto(`/jobs/${jobId}`);
    await expect(page.getByRole("button", { name: nextCta.getItSigned })).toBeVisible();
    await expect(page.locator('[aria-current="step"]')).toHaveText("3");
  } finally {
    // Each step independently best-effort: a failed delete must not mask the
    // real test failure or abort the remaining cleanup (shared account).
    const cleanup = async (gotoUrl: string, doneUrl: RegExp) => {
      try {
        await page.goto(gotoUrl);
        await page.getByRole("button", { name: /delete|eliminar/i }).click({ timeout: 10_000 });
        await page.waitForURL(doneUrl, { timeout: 10_000 });
      } catch {
        // Leave it for the next run's investigation; don't mask the test error.
      }
    };
    if (docId) await cleanup(`/documents/${docId}`, /\/jobs\//);
    if (jobId) await cleanup(`/jobs/${jobId}/edit`, /\/jobs$/);
    if (customerId) await cleanup(`/customers/${customerId}/edit`, /\/customers$/);
  }
});
