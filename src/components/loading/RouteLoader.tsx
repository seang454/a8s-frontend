"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type RouteLoaderProps = {
  title?: string;
  description?: string;
};

/** The shape of a page while its code loads, so nothing jumps when it arrives. */
export function RouteLoader({ title, description }: RouteLoaderProps) {
  const { t } = useDashboardI18n();

  return (
    <div role="status" className="grid w-full grid-cols-1 gap-6">
      <span className="sr-only">
        {description ? t(description) : title ? t(title) : t("Loading")}
      </span>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid grid-cols-1 gap-2.5">
          <Skeleton className="h-6 w-56 max-w-full" />
          <Skeleton className="h-3.5 w-80 max-w-full" />
        </div>
        <Skeleton className="h-9 w-32 rounded-full" />
      </div>
      <div className="a8s-glass-card grid gap-6 rounded-2xl p-6">
        {["w-3/4", "w-2/3", "w-4/5", "w-1/2"].map((width) => (
          <div key={width} className="flex items-center gap-4">
            <Skeleton className="size-9 shrink-0 rounded-xl" />
            <div className="grid flex-1 gap-2">
              <Skeleton className={`h-3.5 ${width}`} />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
