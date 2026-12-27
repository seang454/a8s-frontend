"use client";

import { useId, type ReactNode } from "react";
import { ActivePill } from "@/components/ui/active-pill";
import { cn } from "@/lib/utils";

export type SegmentedOption<Value extends string> = {
  value: Value;
  label: ReactNode;
  count?: number;
  disabled?: boolean;
};

/** One choice out of a few: filters, view modes, simple preferences. */
export function SegmentedControl<Value extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  /** Accessible name of the group. */
  label: string;
  value: Value;
  options: ReadonlyArray<SegmentedOption<Value>>;
  onChange: (value: Value) => void;
  className?: string;
}) {
  const id = useId();

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "a8s-dropdown-scroll inline-flex h-9 max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-(--app-surface-strong) p-[3px]",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative isolate inline-flex h-full shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-transparent px-3.5 text-[13px] font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
              active
                ? "text-(--pill-active-fg)"
                : "text-(--app-text-muted) hover:text-(--app-text)",
            )}
          >
            {active ? (
              <ActivePill layoutId={id} className="bg-(--pill-active-bg)" />
            ) : null}
            {option.label}
            {option.count === undefined ? null : (
              <span className="tabular-nums opacity-70">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
