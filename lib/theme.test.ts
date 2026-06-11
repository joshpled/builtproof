import { describe, it, expect } from "vitest";
import { isTheme, resolveTheme } from "./theme";

describe("isTheme", () => {
  it("accepts known themes", () => {
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("light")).toBe(true);
  });

  it("rejects everything else", () => {
    expect(isTheme("blue")).toBe(false);
    expect(isTheme("")).toBe(false);
    expect(isTheme(null)).toBe(false);
    expect(isTheme(undefined)).toBe(false);
    expect(isTheme(1)).toBe(false);
  });
});

describe("resolveTheme", () => {
  it("prefers the cookie over the profile", () => {
    expect(resolveTheme("light", "dark")).toBe("light");
  });

  it("falls back to the profile when the cookie is missing/invalid", () => {
    expect(resolveTheme(undefined, "light")).toBe("light");
    expect(resolveTheme("bogus", "light")).toBe("light");
  });

  it("defaults to dark when neither is set", () => {
    expect(resolveTheme(undefined, undefined)).toBe("dark");
    expect(resolveTheme(null, "bogus")).toBe("dark");
  });
});
