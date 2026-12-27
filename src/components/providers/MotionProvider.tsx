"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

/** Drops transform and layout animation for people who ask for reduced motion; fades stay. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
