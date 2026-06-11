import { describe, expect, it } from "vitest";
import { safeNextPath } from "./site-url";

describe("safeNextPath", () => {
  it("allows same-origin paths", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/jobs/123")).toBe("/jobs/123");
    expect(safeNextPath("/dashboard?tab=foo")).toBe("/dashboard?tab=foo");
  });

  it("falls back when missing", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
    expect(safeNextPath(null, "/login")).toBe("/login");
  });

  it("rejects protocol-relative and absolute URLs", () => {
    expect(safeNextPath("//evil.com")).toBe("/dashboard");
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.com")).toBe("/dashboard");
  });

  it("rejects control-character bypasses", () => {
    expect(safeNextPath("/\t/evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\n//evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\r/evil.com")).toBe("/dashboard");
  });

  it("rejects values that don't start with a slash", () => {
    expect(safeNextPath("dashboard")).toBe("/dashboard");
    expect(safeNextPath("evil.com")).toBe("/dashboard");
  });
});
