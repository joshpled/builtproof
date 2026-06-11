/* Pure math for the dashboard count-up animation (hook lives in
   components/animated-stat.tsx; this part is unit-testable). */

export const COUNT_UP_MS = 800;

export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/** Animated value at `elapsed` ms toward `target`, integer-safe. */
export function countUpValue(elapsed: number, target: number): number {
  return Math.round(target * easeOutCubic(elapsed / COUNT_UP_MS));
}
