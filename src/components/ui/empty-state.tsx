import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * What a list, table or page shows when there is nothing in it: what belongs
 * here, and the one action that fills it. `tone="danger"` is for load failures.
 * It has no surface of its own unless `framed`, so it never nests a card.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = "default",
  framed = false,
  compact = false,
  className,
}: {
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  tone?: "default" | "danger";
  framed?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "px-6 py-8" : "px-6 py-14",
        framed && "a8s-glass-card rounded-2xl",
        className,
      )}
    >
      {Icon ? (
        <span
          className={cn(
            "mb-4 inline-flex size-11 items-center justify-center rounded-full",
            tone === "danger"
              ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "bg-(--app-surface-strong) text-(--app-text-soft)",
          )}
        >
          <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
      ) : null}
      <p className="m-0 text-[15px] font-semibold text-content">{title}</p>
      {description ? (
        <p className="m-0 mt-1 max-w-[46ch] text-[13px] leading-relaxed text-(--app-text-muted)">
          {description}
        </p>
      ) : null}
      {action ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
        </div>
      ) : null}
    </div>
  );
}
