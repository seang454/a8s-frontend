"use client";

import { useEffect, useRef } from "react";
import { useMotionValue, useSpring } from "motion/react";

export function NumberTicker({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, {
    damping: 32,
    stiffness: 140,
  });

  useEffect(() => {
    motionValue.set(Number.isFinite(value) ? value : 0);
  }, [motionValue, value]);

  useEffect(() => {
    return springValue.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = Math.round(latest).toLocaleString();
      }
    });
  }, [springValue]);

  return (
    <span ref={ref} className={className}>
      {Math.round(Number.isFinite(value) ? value : 0).toLocaleString()}
    </span>
  );
}
