"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * The highlight behind the selected tab, filter or nav item. Render it inside
 * the active item only: motion matches `layoutId` and glides it from the
 * previous one with transforms. The parent needs `relative isolate`.
 */
export function ActivePill({
  layoutId,
  className,
  radius = 9999,
}: {
  layoutId: string;
  className?: string;
  radius?: number;
}) {
  // Unique per tab, stable across re-renders: a new selection glides, while an
  // unrelated re-render (live data, filtering) never re-measures the pill.
  const instance = useId();

  return (
    <motion.span
      aria-hidden="true"
      layoutId={layoutId}
      layoutDependency={instance}
      initial={false}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      style={{ borderRadius: radius }}
      className={cn("pointer-events-none absolute inset-0 -z-10 bg-primary", className)}
    />
  );
}
