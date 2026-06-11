import { describe, it, expect } from "vitest";
import { DEMO_EMAIL, isDemoEmail } from "./demo";

describe("isDemoEmail", () => {
  it("matches the demo address, any casing or padding", () => {
    expect(isDemoEmail(DEMO_EMAIL)).toBe(true);
    expect(isDemoEmail("Demo@Builtproof.test")).toBe(true);
    expect(isDemoEmail("  demo@builtproof.test  ")).toBe(true);
  });

  it("rejects everything else", () => {
    expect(isDemoEmail("josh@builtproof.test")).toBe(false);
    expect(isDemoEmail("demo@builtproof.test.evil.com")).toBe(false);
    expect(isDemoEmail("")).toBe(false);
    expect(isDemoEmail(null)).toBe(false);
    expect(isDemoEmail(undefined)).toBe(false);
  });
});
