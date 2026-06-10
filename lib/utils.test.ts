import { describe, expect, it } from "vitest";
import { formatCurrency, formatDate } from "./utils";

describe("formatCurrency", () => {
  it("formats cents as USD in English", () => {
    expect(formatCurrency(123456, "en")).toBe("$1,234.56");
  });

  it("keeps USD formatting in Spanish (es-US)", () => {
    expect(formatCurrency(123456, "es")).toBe("$1,234.56");
  });

  it("defaults to English", () => {
    expect(formatCurrency(0)).toBe("$0.00");
  });

  it("handles negative amounts", () => {
    expect(formatCurrency(-500, "en")).toBe("-$5.00");
  });
});

describe("formatDate", () => {
  it("returns an em dash for null/undefined", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
  });

  // ICU output varies slightly across Node versions, so assert loosely.
  it("renders English month names", () => {
    expect(formatDate("2026-06-15T12:00:00Z", "en")).toMatch(/Jun/i);
  });

  it("renders Spanish month names", () => {
    expect(formatDate("2026-06-15T12:00:00Z", "es")).toMatch(/jun/i);
  });

  it("includes the year", () => {
    expect(formatDate("2026-06-15T12:00:00Z", "en")).toContain("2026");
  });
});
