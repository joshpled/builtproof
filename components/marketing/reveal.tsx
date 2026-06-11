"use client";

import { m } from "motion/react";

/* Scroll-into-view entrance used across the landing sections. Server sections
   stay server components and wrap their content in this thin client shell.
   Reduced motion is handled by MotionConfig in motion-provider — no branching
   here, so server and client render identical markup. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 24,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.21, 0.6, 0.35, 1] }}
    >
      {children}
    </m.div>
  );
}
