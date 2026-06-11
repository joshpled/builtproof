import { describe, it, expect } from "vitest";
import { COUNT_UP_MS, countUpValue, easeOutCubic } from "./count-up";

describe("count-up math", () => {
  it("starts at 0 and lands exactly on the target", () => {
    expect(countUpValue(0, 4250)).toBe(0);
    expect(countUpValue(COUNT_UP_MS, 4250)).toBe(4250);
    expect(countUpValue(COUNT_UP_MS * 2, 4250)).toBe(4250);
  });

  it("is monotonically non-decreasing for positive targets", () => {
    let prev = -1;
    for (let ms = 0; ms <= COUNT_UP_MS; ms += 40) {
      const v = countUpValue(ms, 312500);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });

  it("clamps easing outside [0,1]", () => {
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
  });

  it("handles a zero target", () => {
    expect(countUpValue(400, 0)).toBe(0);
  });
});
