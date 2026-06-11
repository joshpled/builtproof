import { describe, it, expect } from "vitest";
import {
  MOCKUP_STEPS,
  SCENES,
  STATIC_STEP_INDEX,
  nextIndex,
  stepAt,
} from "./mockup-script";

describe("mockup script", () => {
  it("has positive durations on every step", () => {
    for (const step of MOCKUP_STEPS) expect(step.ms).toBeGreaterThan(0);
  });

  it("keeps scenes contiguous and in SCENES order", () => {
    const order = MOCKUP_STEPS.map((s) => s.scene).filter(
      (scene, i, all) => i === 0 || scene !== all[i - 1]
    );
    expect(order).toEqual([...SCENES]);
  });

  it("phases start at 0 and increase by 1 within each scene", () => {
    let prev: { scene: string; phase: number } | null = null;
    for (const step of MOCKUP_STEPS) {
      if (!prev || prev.scene !== step.scene) expect(step.phase).toBe(0);
      else expect(step.phase).toBe(prev.phase + 1);
      prev = step;
    }
  });

  it("nextIndex wraps back to the start", () => {
    expect(nextIndex(MOCKUP_STEPS.length - 1)).toBe(0);
    expect(nextIndex(0)).toBe(1);
  });

  it("stepAt tolerates out-of-range and negative indices", () => {
    expect(stepAt(MOCKUP_STEPS.length)).toEqual(MOCKUP_STEPS[0]);
    expect(stepAt(-1)).toEqual(MOCKUP_STEPS[MOCKUP_STEPS.length - 1]);
  });

  it("static fallback frame shows the finished proposal", () => {
    const step = stepAt(STATIC_STEP_INDEX);
    expect(step.scene).toBe("proposal");
    expect(step.phase).toBe(4);
  });
});
