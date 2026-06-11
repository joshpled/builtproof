/* Scene script for the hero phone mockup — a pure, unit-testable state
   machine. The component just holds an index and advances it on a timer;
   everything about WHAT plays and for HOW LONG lives here. */

export type MockupScene = "proposal" | "sign" | "paid";

export interface MockupStep {
  scene: MockupScene;
  /** Monotonic within a scene; the component reveals UI as phase grows. */
  phase: number;
  /** How long this step stays on screen. */
  ms: number;
}

export const MOCKUP_STEPS: readonly MockupStep[] = [
  { scene: "proposal", phase: 0, ms: 1100 }, // empty proposal header
  { scene: "proposal", phase: 1, ms: 750 }, // + line 1
  { scene: "proposal", phase: 2, ms: 750 }, // + line 2
  { scene: "proposal", phase: 3, ms: 1100 }, // + line 3, totals settle
  { scene: "proposal", phase: 4, ms: 1500 }, // send → status flips to Sent
  { scene: "sign", phase: 0, ms: 1000 }, // customer's signing page
  { scene: "sign", phase: 1, ms: 1400 }, // signature stroke draws
  { scene: "sign", phase: 2, ms: 1500 }, // Signed badge stamps
  { scene: "paid", phase: 0, ms: 1000 }, // invoice view
  { scene: "paid", phase: 1, ms: 1900 }, // payment lands → Paid
];

/** The frame shown to reduced-motion users and as the SSR first paint. */
export const STATIC_STEP_INDEX = 4;

export function stepAt(index: number): MockupStep {
  return MOCKUP_STEPS[((index % MOCKUP_STEPS.length) + MOCKUP_STEPS.length) % MOCKUP_STEPS.length];
}

export function nextIndex(index: number): number {
  return (index + 1) % MOCKUP_STEPS.length;
}

export const SCENES: readonly MockupScene[] = ["proposal", "sign", "paid"];
