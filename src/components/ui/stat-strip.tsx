import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatItem = {
  label: string;
  value: ReactNode;
  /** Short context, e.g. "of 18" or "last hour". */
  hint?: ReactNode;
  tone?: "default" | "success" | "warning" | "danger";
};

const TONE: Record<NonNullable<StatItem["tone"]>, string> = {
  default: "text-content",
  success: "text-emerald-700 dark:text-emerald-300",
  warning: "text-amber-700 dark:text-amber-300",
  danger: "text-rose-700 dark:text-rose-300",
};

/**
 * Page-level numbers in one surface, separated by hairlines. Use it instead of
 * a row of icon cards: the figures line up and read as a single summary.
 */
export function StatStrip({
  items,
  className,
}: {
  items: StatItem[];
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "a8s-glass-card m-0 grid grid-cols-2 overflow-hidden rounded-2xl sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none",
        className,
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="-ml-px -mt-px grid min-w-0 content-start gap-1 border-l border-t border-(--app-border) px-5 py-4"
        >
          <dt className="truncate text-xs font-medium text-(--app-text-muted)">
            {item.label}
          </dt>
          <dd className="m-0 flex min-w-0 flex-wrap items-baseline gap-x-1.5">
            <span
              className={cn(
                "text-xl font-semibold leading-tight tabular-nums",
                TONE[item.tone ?? "default"],
              )}
            >
              {item.value}
            </span>
            {item.hint ? (
              <span className="text-xs tabular-nums text-(--app-text-muted)">
                {item.hint}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
