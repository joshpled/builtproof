/* Shared fake data for the landing-page demos (hero mockup + guided tour).
   Proper nouns and cents only — every translatable string lives in the
   dictionaries (marketing.mockup.* / marketing.tour.*), keyed from here.
   PR3's live demo account seeds the same personas for continuity. */

export const demoCustomer = "Maria Gonzalez";
export const demoCompany = "Rivera Home Services";
export const demoDocNumber = "1042";

/** Line items for the demo proposal; `key` indexes marketing.mockup. */
export const demoLines = [
  { key: "line1", cents: 45000 },
  { key: "line2", cents: 168000 },
  { key: "line3", cents: 62000 },
] as const;

export const demoSubtotalCents = demoLines.reduce((s, l) => s + l.cents, 0);
export const demoTaxCents = 13750;
export const demoTotalCents = demoSubtotalCents + demoTaxCents;

/** Hand-drawn signature squiggle shared by the hero mockup and tour screens. */
export const DEMO_SIGNATURE_PATH =
  "M10 42 C 30 12, 44 50, 62 34 S 96 14, 112 34 S 150 52, 170 26";

/** Dashboard numbers for the guided tour's first screen. */
export const demoDashboard = {
  openJobs: 4,
  outstandingCents: 312500,
  collectedMonthCents: 845000,
} as const;
