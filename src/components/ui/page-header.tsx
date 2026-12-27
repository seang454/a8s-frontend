import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Title, one line of purpose, and the page's actions on the right edge. */
export function PageHeader({
  title,
  description,
  meta,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** A count or status that belongs beside the title. */
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-wrap items-start justify-between gap-x-8 gap-y-4",
        className,
      )}
    >
      <div className="grid min-w-0 flex-[1_1_380px] gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="m-0 text-xl font-semibold leading-tight tracking-[-0.01em] text-content">
            {title}
          </h2>
          {meta}
        </div>
        {description ? (
          <p className="m-0 max-w-[72ch] text-[13.5px] leading-relaxed text-(--app-text-muted)">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </header>
  );
}
