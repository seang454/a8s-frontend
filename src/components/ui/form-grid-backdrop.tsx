"use client";

import { cn } from "@/lib/utils";

export function FormGridBackdrop({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit] bg-white dark:bg-[#1b1e23]",
        className,
      )}
    >
      <div className="a8s-form-glow-shift" />
      <div
        className="a8s-dot-grid-surface absolute inset-0 opacity-90"
        style={{
          backgroundSize: "18px 18px",
        }}
      />
    </div>
  );
}
