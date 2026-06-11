import { describe, expect, it } from "vitest";
import { errMsg, plural, t } from "./t";

describe("t", () => {
  it("replaces a single placeholder", () => {
    expect(t("Hi {name}", { name: "Josh" })).toBe("Hi Josh");
  });

  it("replaces multiple and repeated placeholders", () => {
    expect(t("{a} + {a} = {b}", { a: 1, b: 2 })).toBe("1 + 1 = 2");
  });

  it("stringifies numeric values", () => {
    expect(t("{count} jobs", { count: 0 })).toBe("0 jobs");
  });

  it("leaves unknown placeholders verbatim", () => {
    expect(t("Hi {name}", {})).toBe("Hi {name}");
  });

  it("returns the template unchanged when it has no placeholders", () => {
    expect(t("plain", { name: "x" })).toBe("plain");
  });
});

describe("plural", () => {
  const forms = { one: "{count} job", other: "{count} jobs" };

  it("uses the 'one' form for exactly 1", () => {
    expect(plural(1, forms)).toBe("1 job");
  });

  it("uses the 'other' form for 0 and many", () => {
    expect(plural(0, forms)).toBe("0 jobs");
    expect(plural(5, forms)).toBe("5 jobs");
  });
});

describe("errMsg", () => {
  const errors = { generic: "Something went wrong", invalid_pin: "Bad PIN" };

  it("returns the message for a known code", () => {
    expect(errMsg(errors, "invalid_pin")).toBe("Bad PIN");
  });

  it("falls back to generic for unknown codes", () => {
    expect(errMsg(errors, "stale_code")).toBe("Something went wrong");
  });

  it("falls back to generic when code is undefined", () => {
    expect(errMsg(errors, undefined)).toBe("Something went wrong");
  });
});
