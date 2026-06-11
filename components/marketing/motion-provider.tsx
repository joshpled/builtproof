"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";

/* One LazyMotion context for the whole marketing tree: every island uses the
   slim `m.` components and shares the ~21 KB domAnimation feature bundle.
   `strict` throws if a full `motion.` component sneaks in.
   reducedMotion="user" disables transform animations for prefers-reduced-motion
   visitors centrally — components keep identical SSR/client markup instead of
   branching on useReducedMotion (which is null on the server and would
   hydration-mismatch). */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
